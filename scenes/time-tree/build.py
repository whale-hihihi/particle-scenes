"""Build the offline player. Only Python's standard library is needed."""
import base64
from pathlib import Path

ROOT = Path(__file__).parent.resolve()
SRC = ROOT / "src"
SCRIPTS = ("tree", "particles", "sky", "pulse", "close", "stage", "player")


def build():
    html = (SRC / "shell.html").read_text(encoding="utf-8")
    replacements = {
        "<!--license-->": "<!--\n" + (ROOT.parents[1] / "LICENSE").read_text(encoding="utf-8") + "-->",
        "<!--ui-->": (SRC / "ui.html").read_text(encoding="utf-8"),
    }
    for name in SCRIPTS:
        replacements[f"/*{name}*/"] = (SRC / f"{name}.js").read_text(encoding="utf-8")
    score = (ROOT / "sound" / "score.mp3").read_bytes()
    replacements["/*score*/"] = base64.b64encode(score).decode("ascii")
    for marker, content in replacements.items():
        if html.count(marker) != 1:
            raise ValueError(f"Expected exactly one {marker} in the template")
        html = html.replace(marker, content)
    (ROOT / "index.html").write_bytes(html.encode("utf-8"))


if __name__ == "__main__":
    build()
