"""Local, offline test of the actual interactive player and the film API."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile
import sys
root = Path(__file__).parent.resolve()
url = (root/'index.html').as_uri()
out = Path(sys.argv[1]) if len(sys.argv)>1 else Path(tempfile.mkdtemp())
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    for channel in ("chrome", "msedge", None):
        try:
            browser = p.chromium.launch(headless=True, channel=channel, args=["--enable-gpu"])
            break
        except Exception:
            if channel is None:
                raise
    for w,h,mobile in [(1440,810,False),(390,844,True),(844,390,True)]:
        errors=[]
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,offline=True)
        page.on('pageerror',lambda msg: errors.append(str(msg)))
        page.on('request',lambda r:errors.append(r.url[:70]) if r.url.startswith('http') else None)
        # Test the fixed-camera deep link as well as the default fly-through.
        start_wide = h > w
        page.goto(url + ('?wide=1' if start_wide else ''))
        page.wait_for_function('window.ready === true',timeout=30000)
        page.wait_for_function("document.querySelector('#far').hasAttribute('aria-pressed')")
        assert page.get_attribute('#far', 'aria-pressed') == str(start_wide).lower()
        page.wait_for_function('parseFloat(document.querySelector("#scrub").value)>.18',timeout=6000)
        if mobile:
            # Users tap to reveal auto-hidden controls.
            page.touchscreen.tap(w // 2, h // 2)
        else:
            page.mouse.move(w//2,h//2)
        page.click('#play')
        assert page.get_attribute('#play','aria-label')=='播放'
        page.locator('#scrub').fill('10.2')
        page.wait_for_function('document.querySelector("#clock b").textContent==="00:10"')
        page.screenshot(type="jpeg",quality=94,path=out/f'{w}.jpg',scale='css')
        page.click('#far')
        assert page.get_attribute('#far','aria-pressed')=='true'
        page.mouse.move(w*.36,h*.45)
        page.mouse.down()
        page.mouse.move(w*.47,h*.49,steps=7)
        page.mouse.up()
        page.click('#home',timeout=2500)
        page.locator('#scrub').fill('26.4')
        page.wait_for_function('document.querySelector("#clock b").textContent==="00:26"')
        page.screenshot(type="jpeg",quality=94,path=out/f'wide-{w}.jpg',scale='css')
        page.click('#gold')
        assert page.get_attribute('#gold','aria-pressed')=='true'
        page.wait_for_function("document.querySelector('.nav').scrollWidth <= document.querySelector('.nav').clientWidth + 1")
        page.screenshot(type="jpeg",quality=94,path=out/f'dragon-{w}.jpg',scale='css')
        page.click('#flight')
        assert page.get_attribute('#flight','aria-pressed')=='true'
        page.click('#music')
        page.click('#speed')
        page.click('#play')
        page.wait_for_function('parseFloat(document.querySelector("#scrub").value)>26.65',timeout=6000)
        assert page.get_attribute('#music','aria-label')=='静音'
        page.click('#again')
        assert float(page.locator('#scrub').input_value())<1.
        print(w, 'window, stage, controls',page.evaluate("""()=>[innerWidth,innerHeight,document.querySelector('#scene').width,document.querySelector('#scene').height,document.querySelector('.nav').scrollWidth,document.querySelector('.nav').clientWidth]"""),'errors',errors,flush=True)
        assert not errors
        page.close()
    # Capture mode has no playback clock. Seeking back to a given time must
    # reproduce the same rendered frame, including the seeded falling sparks.
    page=browser.new_page(viewport={'width':960,'height':540},offline=True)
    page.goto(url+'?capture=1&wide=1')
    page.wait_for_function('window.ready === true',timeout=30000)
    assert page.evaluate("""() => {
        const canvas = document.querySelector('#scene');
        const at = t => {window.render(t); return canvas.toDataURL()};
        const before = at(4.15), falling = at(10.8);
        return before !== falling && at(11.5) !== falling && at(10.8) === falling;
    }""")
    page.close()
    browser.close()
print("All checks passed", out)
