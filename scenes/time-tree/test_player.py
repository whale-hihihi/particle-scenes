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
        page.goto(url)
        page.wait_for_function('window.ready === true',timeout=30000)
        page.wait_for_function('parseFloat(document.querySelector("#scrub").value)>.18',timeout=6000)
        if mobile:
            # Users tap to reveal auto-hidden controls.
            page.touchscreen.tap(w // 2, h // 2)
        else:
            page.mouse.move(w//2,h//2)
        page.click('#play')
        assert page.get_attribute('#play','aria-label')=='播放'
        page.locator('#scrub').fill('5.15')
        page.wait_for_function('document.querySelector("#clock b").textContent==="00:05"')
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
        page.click('#flight')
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
    browser.close()
print("All checks passed", out)
