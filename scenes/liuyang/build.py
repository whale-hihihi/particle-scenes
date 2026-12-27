"""Build offline scene pages. Run python build.py 03 or python build.py."""
from pathlib import Path
import sys
import base64

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
TITLES = {
    "03": ("蓝色流星雨", "BLUE METEORS"),
    "04": ("七彩祥云", "IRIDESCENCE"),
    "05": ("烟花光塔", "TOWER OF LIGHT"),
    "06": ("一船星河梦", "STARRY VOYAGE"),
    "07": ("地球之心", "HEART OF EARTH"),
    "08": ("伞雨烟桥", "BENEATH THE RAIN"),
    "09": ("月光瀑布", "MOONFALL"),
    "10": ("万马奔腾", "GOLDEN TIDE"),
}


def build(key):
    title, subtitle = TITLES[key]
    html = (SRC / "shell.html").read_text(encoding="utf-8")
    html = html.replace("<!--license-->", "<!--\n" + (ROOT / "LICENSE").read_text(encoding="utf-8") + "-->")
    html = html.replace("<!--ui-->", (SRC / "ui.html").read_text(encoding="utf-8"))
    html = html.replace("{title}", title).replace("{subtitle}", subtitle)
    for name in ("world", "optics", "sky", "fire", "ensemble", "stage", "player"):
        html = html.replace("/*"+name+"*/", (SRC / (name+".js")).read_text(encoding="utf-8"))
    files = (["whale"] if key == "03" else []) + [key]
    code = "\n".join((SRC / (s+".js")).read_text(encoding="utf-8") for s in files)
    html = html.replace("/*script*/", code)
    score = ROOT / "sound" / (key + ".mp3")
    audio = base64.b64encode(score.read_bytes()).decode("ascii") if score.exists() else ""
    html = html.replace("/*score*/", audio)
    out = ROOT / "players" / (key + ".html")
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(html.encode("utf-8"))
    print(key, title, len(html), "bytes", "" if audio else "(silent)")


if __name__ == "__main__":
    for key in sys.argv[1:] or TITLES:
        build(key)
