"""Exercise the shared gallery, deep links and WebGL controls without a network."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def run(browser, root):
    errors = []
    page = browser.new_page(
        viewport={"width": 1360, "height": 850}, offline=True, reduced_motion="reduce"
    )
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
    page.set_default_timeout(20000)
    page.goto((root / "scenes/liuyang/index.html").as_uri())
    page.locator(".tile").first.wait_for()
    page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
    links = page.locator(".tile")
    n = links.count()
    assert n >= 10
    assert page.locator("h1").text_content() == "世界之树"
    assert page.locator("#preview").evaluate("v=>v.paused")
    page.locator(".motion").click()
    page.wait_for_function("document.querySelector('#preview').currentTime > .25")
    page.locator(".motion").click()
    assert page.locator("#preview").evaluate("v=>v.paused")
    for width in [320, 390, 768, 1024, 1280, 1920]:
        page.set_viewport_size({"width":width, "height":830})
        for layout in ("list", "grid"):
            page.locator(f'[data-layout="{layout}"]').click()
            assert page.evaluate("document.body.scrollWidth <= innerWidth"), width
            assert page.locator(".tiles").evaluate("e=>e.classList.contains('list')") == (layout == "list")
    page.set_viewport_size({"width":390, "height":844})
    for panel in ("notes","downloads","trailer","support"):
        page.locator(f'[data-dialog="{panel}"]').click()
        assert page.locator(f"#{panel}").is_visible()
        if panel == "trailer":
            page.wait_for_function("document.querySelector('#trailer video').currentTime>.1")
        if panel == "support":
            assert page.locator("#support img").evaluate("img=>img.naturalWidth") > 800
        page.locator(f"#{panel} .dismiss").click()
    print("Responsive layouts, preview, trailer and dialogs OK", flush=True)
    page.locator(".pager [data-step='1']").click()
    assert page.locator("h1").text_content() == "天空之门的眼泪"
    page.locator(".enter").click()
    page.locator("iframe").wait_for()
    assert page.url.endswith("#scene-02")
    page.locator("#theatre [data-step='-1']").click()
    assert page.url.endswith("#scene-01")
    page.go_back()
    page.locator("iframe").wait_for(state="detached")
    assert not errors, errors
    page.set_viewport_size({"width":970, "height":585})
    for j in range(n):
        links.nth(j).click()
        frame = page.frame_locator("#theatre iframe")
        frame.locator("#scrub").wait_for()
        name = frame.locator("h1").text_content()
        assert name in page.locator(".now").inner_text(), name
        frame.locator("#play").click()
        if j >= 2:
            for mode in ("far", "gold", "flight"):
                frame.locator("#"+mode).click()
                assert frame.locator("#"+mode).get_attribute("aria-pressed") == "true"
            frame.locator("#speed").click()
            assert frame.locator("#speed").inner_text() == "0.5×"
            frame.locator("#scrub").fill("17.35")
            assert frame.locator("#scene").evaluate("""c=>{
              window.render(17.35);
              const gl=c.getContext('webgl2');
              return gl.getError()===gl.NO_ERROR && !gl.isContextLost()
            }""")
        assert frame.locator("#err").text_content() == ""
        page.locator("#theatre .dismiss").click()
        page.wait_for_function("!location.hash.startsWith('#scene-')")
        page.locator("iframe").wait_for(state="detached")
        print("OK", j + 1, name, flush=True)
    page.goto((root / "index.html").as_uri() + "#scene-03")
    page.frame_locator("iframe").locator("#scrub").wait_for()
    assert "蓝色流星雨" in page.locator(".now").text_content()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT, help="extracted gallery root")
    parser.add_argument("--web", action="store_true", help="kept for compatibility")
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome", headless=True, args=["--enable-gpu", "--mute-audio"]
        )
        try:
            run(browser, args.root.resolve())
        finally:
            browser.close()
