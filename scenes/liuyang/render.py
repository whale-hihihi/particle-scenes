"""Offline renderer for the eight WebGL scenes under players/.

    python render.py --scene 03 --samples 0,3,8,11,15,18,21,22 --sheet preview.jpg
    python render.py --still 11.5 --out frame.png
    python render.py --score --start 10 --duration 3 --out excerpt.mp4
    python render.py --score --out show.mp4

Requires Playwright and Chrome, Edge or Playwright Chromium. Install Pillow for
contact sheets, or FFmpeg with libx264 for video. Video frames use a temporary
localhost connection. The renderer does not require internet access.
"""

import argparse
import base64
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import math
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import threading
import time

from playwright.sync_api import sync_playwright


PAGE = Path(__file__).resolve().parent / "players/03.html"
SCORE = PAGE.parent.parent / "sound" / "03.wav"
LENGTH = 24


def arguments():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--width", type=int, default=1920)
    parser.add_argument("--height", type=int, default=1080)
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--start", type=float, default=0, help="first frame in seconds, for video only")
    parser.add_argument("--duration", type=float, help="clip length in seconds (default: to 24 s)")
    angles = parser.add_mutually_exclusive_group()
    angles.add_argument("--air", action="store_true", help="aerial camera")
    angles.add_argument("--wide", action="store_true", help="fixed audience camera")
    parser.add_argument("--score", action="store_true", help="include the matching WAV or MP3 at the same time offset")
    parser.add_argument("--out", type=Path, help="MP4 or still PNG filename")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--still", type=float, metavar="SECONDS", help="single lossless PNG")
    mode.add_argument("--samples", help="comma-separated times in seconds for a contact sheet")
    parser.add_argument("--sheet", type=Path, help="contact sheet filename (.jpg or .png)")
    parser.add_argument("--thumb", type=int, default=480, help="thumbnail width for --samples")
    parser.add_argument("--cols", type=int, default=3, help="columns for --samples")
    global PAGE, SCORE
    parser.add_argument('--scene', default='03', choices=[f'{j:02}' for j in range(3,11)])
    args = parser.parse_args()
    PAGE=PAGE.with_name(args.scene+'.html')
    SCORE=SCORE.with_name(args.scene+'.wav')
    if not SCORE.exists():
        SCORE=SCORE.with_suffix('.mp3')
    args.query = "?capture=1" + ("&air=1" if args.air else "&wide=1" if args.wide else "")
    if not (0 <= args.start < LENGTH):
        parser.error("--start must be between 0 and 24 seconds, excluding 24")
    if args.duration is None:
        args.duration = LENGTH - args.start
    if args.start and (args.samples is not None or args.still is not None):
        parser.error("--start applies to video only; --samples and --still use absolute times")
    if min(args.width, args.height, args.fps, args.thumb, args.cols) <= 0 or not (0 < args.duration < math.inf):
        parser.error("All dimensions, fps, duration and columns must be positive")
    if args.sheet is not None and args.samples is None:
        parser.error("Supply --samples with --sheet")
    if args.samples is not None:
        if args.out:
            parser.error("Use --sheet for the contact sheet filename")
        try:
            args.samples = [float(t) for t in args.samples.split(",")]
        except ValueError:
            parser.error("Use comma-separated seconds, e.g. --samples 0,1.5,8,12")
        times = args.samples
        args.out = args.sheet or Path("preview.jpg")
        extensions = (".jpg", ".jpeg", ".png")
    elif args.still is not None:
        times = [args.still]
        args.out = args.out or Path("frame.png")
        extensions = (".png",)
    else:
        times = []
        if args.width % 2 or args.height % 2 or round(args.duration * args.fps) < 1:
            parser.error("Video needs even dimensions and at least one frame")
        if args.score and (not SCORE.is_file() or args.start + args.duration > LENGTH + 1e-8):
            parser.error("--score requires a matching WAV or MP3 and a clip inside the 24 s score")
        args.out = args.out or Path("show.mp4")
        extensions = (".mp4",)
    if any(not (0 <= t < math.inf) for t in times):
        parser.error("Timestamps must be finite and non-negative")
    if args.out.suffix.lower() not in extensions:
        parser.error("Expected a filename ending in " + " or ".join(extensions))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    return args


def contact_sheet(args, frame):
    from PIL import Image, ImageDraw, ImageFont

    w = min(args.thumb, args.width)
    h = max(1, round(w * args.height / args.width))
    columns = min(args.cols, len(args.samples))
    rows = math.ceil(len(args.samples) / columns)
    sheet = Image.new("RGB", (w * columns, (h + 24) * rows), "#0b101a")
    labels = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()
    for i, seconds in enumerate(args.samples):
        x, y = (i % columns) * w, (i // columns) * (h + 24)
        with Image.open(BytesIO(frame(seconds))) as source:
            sheet.paste(source.resize((w, h), Image.Resampling.LANCZOS), (x, y))
        labels.text((x + 8, y + h + 6), f"{seconds:05.2f} s", fill="#e1e7f4", font=font)
        print(f"{i+1}/{len(args.samples)}   {seconds:g}s", flush=True)
    sheet.save(args.out, quality=95, subsampling=0)


@contextmanager
def receiver(args, pipe, total, compressed=False):
    """Serve only this self-contained scene and accept ordered JPEG frames or Annex B batches."""
    html = PAGE.read_bytes()
    route = "/" + secrets.token_urlsafe(24)
    count = 0
    start = None

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        disable_nagle_algorithm = True

        def log_message(self, *values):
            pass

        def do_GET(self):
            if self.headers.get("Host") != host or self.path != route + args.query:
                return self.send_error(404)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; "
                             "style-src 'unsafe-inline'; img-src data:; media-src data: blob:; connect-src 'self'")
            self.end_headers()
            self.wfile.write(html)

        def do_POST(self):
            nonlocal count, start
            if (self.headers.get("Host") != host or self.headers.get("Origin") != origin
                    or self.path != route or self.headers.get("Content-Type") != ("application/octet-stream" if compressed else "image/jpeg")):
                return self.send_error(403)
            if count >= total or self.headers.get("Frame") != str(count):
                return self.send_error(409)
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return self.send_error(400)
            if not 0 < length <= args.width * args.height * (16 if compressed else 4) + 4096:
                return self.send_error(413)
            data = self.rfile.read(length)
            if len(data) != length or (not compressed and not data.startswith(b"\xff\xd8")):
                return self.send_error(400)
            if start is None:
                start = time.monotonic()
            try:
                pipe.write(data)
            except (OSError, ValueError):
                return self.send_error(500)
            count += 1
            if count % args.fps == 0 or count == total:
                elapsed = max(0.001, time.monotonic() - start)
                unit = 'batches/s' if compressed else 'fps'
                print(f"{count}/{total}   {count / elapsed:.1f} {unit}   ETA {elapsed * (total-count) / count:.0f}s",
                      flush=True)
            self.send_response(204)
            self.end_headers()

    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        host = f"127.0.0.1:{server.server_port}"
        origin = "http://" + host
        thread = threading.Thread(target=server.serve_forever, args=(0.1,), daemon=True)
        thread.start()
        try:
            yield origin + route + args.query
            if count != total:
                raise RuntimeError(f"Received {count} of {total} frames")
        finally:
            server.shutdown()
            thread.join()


# Keep the last upload in flight while WebGL renders the next frame. Only one
# request is outstanding, so FFmpeg sees strict frame order and bounded memory.
STREAM = """async (canvas, [start, fps, total]) => {
    let pending = Promise.resolve();
    const gl = canvas.getContext("webgl2");
    for (let i = 0; i < total; i++) {
        await window.render(start + i / fps);
        if (gl && gl.isContextLost()) throw Error("WebGL context lost at frame " + i);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.98));
        if (!blob) throw Error("Could not encode frame " + i);
        await pending;
        pending = fetch(location.pathname, {
            method: "POST", headers: {Frame: String(i)}, body: blob,
        }).then(response => {
            if (!response.ok) throw Error("Frame " + i + " upload failed: " + response.status);
        });
    }
    await pending;
}"""


def video(args, load, errors):
    total = round(args.fps * args.duration)
    # Encode to a separate file so a cancelled render cannot spoil the previous movie.
    with tempfile.TemporaryDirectory(dir=args.out.parent) as scratch:
        temp = Path(scratch) / "frames.mp4"
        cmd = ["ffmpeg", "-nostdin", "-loglevel", "error", "-f", "image2pipe",
               "-framerate", str(args.fps), "-c:v", "mjpeg", "-i", "pipe:0"]
        if args.score:
            cmd += ["-ss", str(args.start), "-t", f"{total / args.fps:.9f}", "-i", str(SCORE),
                    "-c:a", "aac", "-b:a", "256k"]
        else:
            cmd += ["-an"]
        filters = "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p"
        if args.start == 0 and args.duration == LENGTH:
            filters += ",fade=in:st=0:d=0.12,fade=out:st=23.48:d=0.52"
        cmd += [
            "-vf", filters,
            "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-colorspace", "bt709",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(temp),
        ]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
            with receiver(args, encoder.stdin, total) as url:
                canvas = load(url)
                canvas.evaluate(STREAM, [args.start, args.fps, total])
                if errors:
                    raise RuntimeError(errors)
            encoder.stdin.close()
            if encoder.wait() != 0:
                raise RuntimeError("FFmpeg failed")
        temp.replace(args.out)


def main():
    args = arguments()
    started = time.monotonic()
    with sync_playwright() as p:
        flags = ["--enable-gpu"]
        if sys.platform == "win32":
            flags.append("--use-angle=d3d11")
        for channel in ("chrome", "msedge", None):
            try:
                browser = p.chromium.launch(channel=channel, headless=True, args=flags)
                break
            except Exception:
                if channel is None:
                    raise
        preview = args.samples is not None or args.still is not None
        page = browser.new_page(viewport={"width": args.width, "height": args.height},
                                device_scale_factor=1, offline=preview)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def load(url):
            page.goto(url)
            if errors:
                raise RuntimeError(errors)
            page.wait_for_function("window.ready === true && typeof window.render === 'function'", timeout=90000)
            canvas = page.query_selector("canvas#scene")
            if not canvas:
                raise RuntimeError("Missing canvas#scene")
            size = canvas.evaluate("c => [c.width, c.height]")
            if size != [args.width, args.height]:
                raise RuntimeError(f"Capture canvas is {size}, expected {[args.width, args.height]}")
            print(f"Canvas {args.width}x{args.height} ready after {time.monotonic()-started:.1f}s", flush=True)
            return canvas

        def frame(t):
            data = canvas.evaluate("""async (c, [t, png]) => {
                await window.render(t);
                const url = png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.975);
                return url.slice(url.indexOf(',') + 1);
            }""", [t, args.still is not None])
            if errors or not data:
                raise RuntimeError(f"Frame failed at {t:g}s: {errors}")
            return base64.b64decode(data)

        if preview:
            canvas = load(PAGE.as_uri() + args.query)
        if args.samples is not None:
            contact_sheet(args, frame)
        elif args.still is not None:
            args.out.write_bytes(frame(args.still))
        else:
            video(args, load, errors)
        browser.close()
    print(f"Saved {args.out} in {time.monotonic()-started:.1f}s")


if __name__ == "__main__":
    main()
