"""Offline renderer for the WebGL scene in index.html.

    python render.py --samples 0,3,8,11,15,21,26,31 --sheet preview.jpg
    python render.py --still 11.5 --out frame.png
    python render.py --score --out time-tree.mp4

Requires Playwright and Chrome, Edge or Playwright Chromium. Install Pillow for
contact sheets, or FFmpeg with libx264 for video. Use --score to include audio.
"""

import argparse
import base64
from io import BytesIO
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import time

from playwright.sync_api import sync_playwright


PAGE = Path(__file__).resolve().with_name("index.html")


def arguments():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--width", type=int, default=1920)
    parser.add_argument("--height", type=int, default=1080)
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--duration", type=float, default=32)
    parser.add_argument("--score", action="store_true", help="Include the original 32 s score and fade to black")
    parser.add_argument("--out", type=Path, help="MP4 or still PNG filename")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--still", type=float, metavar="SECONDS", help="single lossless PNG")
    mode.add_argument("--samples", help="comma-separated times in seconds for a contact sheet")
    parser.add_argument("--sheet", type=Path, help="contact sheet filename (.jpg or .png)")
    parser.add_argument("--thumb", type=int, default=480, help="thumbnail width for --samples")
    parser.add_argument("--cols", type=int, default=3, help="columns for --samples")
    args = parser.parse_args()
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
        args.out = args.out or Path("time-tree.mp4")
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


def video(args, frame):
    total = round(args.fps * args.duration)
    # Encode to a separate file so a cancelled render cannot spoil the previous movie.
    with tempfile.TemporaryDirectory(dir=args.out.parent) as scratch:
        temp = Path(scratch) / "frames.mp4"
        cmd = [
            "ffmpeg", "-nostdin", "-loglevel", "error", "-f", "image2pipe",
            "-framerate", str(args.fps), "-c:v", "mjpeg", "-i", "pipe:0", "-an",
            "-vf", "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
            "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-colorspace", "bt709",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", str(temp),
        ]
        if args.score:
            sound = PAGE.parent / "sound" / "score.wav"
            if not sound.is_file() or args.duration != 32:
                raise ValueError("Use the supplied 32 s score.wav with --duration 32")
            pos = cmd.index("-an")
            cmd[pos:pos+1] = ["-i", str(sound), "-c:a", "aac", "-b:a", "256k"]
            cmd[cmd.index("-vf")+1] += ",fade=in:st=0:d=0.58,fade=out:st=30.65:d=1.32"
        start = time.monotonic()
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
            for index in range(total):
                encoder.stdin.write(frame(index / args.fps))
                done = index + 1
                if done % args.fps == 0 or done == total:
                    elapsed = time.monotonic() - start
                    print(f"{done}/{total}   {done / elapsed:.1f} fps   ETA {elapsed * (total-done) / done:.0f}s", flush=True)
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
        page = browser.new_page(viewport={"width": args.width, "height": args.height},
                                device_scale_factor=1, offline=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(PAGE.as_uri() + "?capture=1")
        page.wait_for_function("window.ready === true && typeof window.render === 'function'", timeout=90000)
        canvas = page.query_selector("canvas#scene")
        if not canvas:
            raise RuntimeError("Missing canvas#scene")
        size = canvas.evaluate("c => [c.width, c.height]")
        if size != [args.width, args.height]:
            raise RuntimeError(f"Capture canvas is {size}, expected {[args.width, args.height]}")
        print(f"Canvas {args.width}x{args.height} ready after {time.monotonic()-started:.1f}s", flush=True)

        def frame(t):
            data = canvas.evaluate("""async (c, [t, png]) => {
                await window.render(t);
                const url = png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.975);
                return url.slice(url.indexOf(',') + 1);
            }""", [t, args.still is not None])
            if errors or not data:
                raise RuntimeError(f"Frame failed at {t:g}s: {errors}")
            return base64.b64decode(data)

        if args.samples is not None:
            contact_sheet(args, frame)
        elif args.still is not None:
            args.out.write_bytes(frame(args.still))
        else:
            video(args, frame)
        browser.close()
    print(f"Saved {args.out} in {time.monotonic()-started:.1f}s")


if __name__ == "__main__":
    main()
