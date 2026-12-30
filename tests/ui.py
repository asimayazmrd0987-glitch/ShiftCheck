"""Browser smoke test for the same bundled UI as the Android app. Bridge events are simulated."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    opts={"executable_path":os.environ["CHROME"]} if os.getenv("CHROME") else {}
    browser=pw.chromium.launch(args=["--disable-gpu"], **opts)
    p=browser.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    p.set_default_timeout(5000)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.add_init_script("""window.Device={read:()=>localStorage.getItem('fake'),save:s=>{localStorage.setItem('fake',s);return true},action:(k,v)=>window.last=[k,JSON.parse(v)]}""")
    p.goto((root/'app/src/main/assets/index.html').as_uri())
    def click(name):
        p.locator('[data-do="'+name+'"]').first.click()
    def snap(name):
        p.wait_for_timeout(310)
        if os.getenv("SHOTS"):
            p.screenshot(path=os.path.join(os.environ["SHOTS"],name+'.png'))
    snap('welcome')
    click('next')
    click('next')
    click('mode:dark')
    snap('tour')
    click('finish')
    snap('dark')
    click('prefs')
    click('mode:light')
    click('close')
    def width():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for w in (320,360,390,600):
        p.set_viewport_size({"width":w,"height":844})
        width()
    p.set_viewport_size(dict(width=390,height=844))
    assert '$63.00' in p.inner_text('#score'),errors
    snap('offer')
    click('review')
    assert '5:15 PM' in p.input_value('#reply')
    snap('review')
    click('copy')
    assert p.evaluate('window.last[0]')=='copy'
    click('commit')
    p.locator('[data-do^="export:"]').click()
    assert p.evaluate('last[1].end-last[1].start')==225*60000
    click('close')
    click('tab:2')
    assert '$63.00' in p.inner_text('main')
    snap('report')
    p.reload()
    assert 'Timing conflict' in p.inner_text('#score')
    click('tab:3')
    click('newJob')
    p.fill('#name','City Cafe')
    click('profile:')
    assert 'City Cafe' in p.inner_text('main')
    click('tab:0')
    click('scan')
    assert p.evaluate('last[0]')=='scan'
    p.evaluate('window.receive("text","Tomorrow 9:00 AM to 2:00 PM, $22/hr 30 min break")')
    snap('scan')
    click('use:0')
    assert p.input_value('#rate')=='22'
    assert p.input_value('#pause')=='30'
    assert '$99.00' in p.inner_text('#score')
    click('busy')
    p.evaluate("window.receive('calendar',[last[1].key,[result.s*60000,(result.s+60)*60000]])")
    assert 'Partial shift' in p.inner_text('#score')
    click('uncal')
    click('tab:1')
    p.locator('[data-do^="item:"]').first.click()
    p.locator('[data-do^="edit:"]').click()
    p.fill('#rate','24')
    click('review')
    click('commit')
    assert '$78.00' in p.inner_text('#sheet')
    p.locator('[data-do^="delete:"]').click()
    p.locator('[data-do^="remove:"]').click()
    assert 'No shifts' in p.inner_text('main')
    click('tab:3')
    click('erase')
    click('eraseAll')
    click('paste')
    p.fill('#source','Tomorrow 5:00 PM – 9:00 PM, $20/hr, 15 min unpaid break')
    click('parse')
    click('use:0')
    assert '$75.00' in p.inner_text('#score'), errors
    assert not p.is_checked('#limit')
    assert p.input_value('#cost')=='0'
    p.fill('#min','24')
    click('review')
    assert '$25.60' in p.input_value('#reply')
    click('close')
    click('busy')
    p.evaluate("window.receive('calendar',[last[1].key,[result.s*60000,result.e*60000]])")
    click('review')
    assert p.locator('[data-do="commit"]').count()==0
    assert 'can’t cover' in p.input_value('#reply')
    click('close')
    click('uncal')
    click('paste')
    p.fill('#source','unknown date or time')
    click('parse')
    assert 'No clear shift' in p.inner_text('#detected')
    click('close')
    click('paste')
    p.fill('#source','Tomorrow 5-9pm $20/hr or Friday 9-5pm $30/hr')
    click('parse')
    assert 'Keep just one' in p.inner_text('#detected')
    assert p.locator('[data-do^="use:"]').count()==0
    p.fill('#source','Tomorrow 5-9pm $20/hr one-hour unpaid break')
    click('parse')
    click('use:0')
    assert p.input_value('#pause')=='60'
    assert '$60.00' in p.inner_text('#score')
    assert not errors,errors
    print("UI flows passed")
    browser.close()
