"""Bundle the public gallery with the players it actually links to."""
import json
import os
from pathlib import Path
import re
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "particle-scenes-web.zip"


def assets():
    yield from ["index.html", "LICENSE", "gallery/style.css", "gallery/app.js",
                "gallery/scenes.js", "gallery/bloom.svg", "gallery/douyin.jpg",
                "gallery/film/trailer.mp4", "scenes/liuyang/index.html"]
    source = (ROOT / "gallery/scenes.js").read_text(encoding="utf-8")
    films = json.loads(source.split("=", 1)[1].strip().rstrip(";"))
    for entry in films:
        player = entry["path"]
        if not player.startswith("scenes/") or not player.endswith(".html"):
            raise ValueError(player)
        yield player
        key = entry["id"]
        if not re.fullmatch("[0-9]{2,}", key):
            raise ValueError(key)
        yield f"gallery/film/{key}.mp4"
        yield f"scenes/liuyang/covers/{key}.jpg"


if __name__ == "__main__":
    paths = list(assets())
    if len(set(paths)) != len(paths):
        raise ValueError("Duplicate player path or preview number")
    with tempfile.TemporaryDirectory(dir=ROOT) as directory:
        bundle = Path(directory) / TARGET.name
        with ZipFile(bundle, "w", compression=ZIP_DEFLATED, compresslevel=3) as z:
            for name in paths:
                path = (ROOT / name).resolve()
                if path.relative_to(ROOT).as_posix() != name or not path.is_file():
                    raise ValueError(name)
                z.write(path, "particle-scenes/" + name)
        with ZipFile(bundle) as z:
            if z.testzip() is not None:
                raise ValueError("ZIP integrity check failed")
        os.replace(bundle, TARGET)
    print(TARGET.name, len(paths), "files,", TARGET.stat().st_size, "bytes")
