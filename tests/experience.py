"""Regression tests for onboarding, appearance and reminder flows with an Android bridge stub."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    opts = {"executable_path":os.environ["CHROME"]} if os.getenv("CHROME") else {}
    browser = pw.chromium.launch(args=['--disable-gpu'], **opts)
    errors = []
    for w,h in [(320,568),(390,844),(600,900)]:
        p = browser.new_page(viewport=dict(width=w,height=h), is_mobile=True, has_touch=True)
        p.set_default_timeout(4500)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.add_init_script("""window.calls=[];window.Device={
          alertsEnabled:()=>false, read:()=>localStorage.getItem('test'),
          save:s=>{localStorage.setItem('test',s);return true},
          action:(k,v)=>calls.push([k,JSON.parse(v)])}""")
        p.goto((root/'app/src/main/assets/index.html').as_uri())
        def click(name):
            p.locator('[data-do="'+name+'"]:visible').first.click()
        def width():
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.title())
        def theme():
            return p.evaluate('document.documentElement.dataset.theme')
        def snap(name):
            width()
            if os.getenv("SHOTS") and w==390:
                p.wait_for_timeout(320)
                p.screenshot(path=os.path.join(os.environ['SHOTS'],name+'.png'))
        width()
        click('next')
        width()
        assert p.evaluate('goBack()')
        click('next')
        click('next')
        click('mode:dark')
        width()
        click('finish')
        p.reload()
        assert theme()=='dark' and p.is_hidden('#welcome')
        click('prefs')
        snap('settings')
        click('testAlert')
        assert p.evaluate('calls.at(-1)[1].test')
        p.select_option('#defaultLead','30')
        assert p.evaluate('calls.at(-1)[0]')=='alerts'
        p.evaluate("receive('alerts','off')")
        assert 'off' in p.inner_text('#permission')
        click('enable')
        p.evaluate("receive('alerts','on')")
        assert 'allowed' in p.inner_text('#permission')
        click('mode:system')
        p.emulate_media(color_scheme='light')
        p.wait_for_selector('html[data-theme=light]')
        p.emulate_media(color_scheme='dark')
        p.wait_for_selector('html[data-theme=dark]')
        click('close')
        click('paste')
        p.fill('#source','Tomorrow 5-9pm $20/hr 1 hour unpaid break')
        click('parse')
        click('use:0')
        p.fill('#trip','25')
        assert '$60.00' in p.inner_text('#score')
        click('review')
        click('commit')
        assert p.input_value('#shiftLead')=='30'
        assert '4:05 PM' in p.inner_text('#alarmTime')
        p.select_option('#shiftLead','15')
        assert '4:20 PM' in p.inner_text('#alarmTime')
        snap('reminder')
        uid=p.evaluate('state.records[0].uid')
        click('edit:'+uid)
        p.fill('#start','18:00')
        click('review')
        click('commit')
        assert '5:20 PM' in p.inner_text('#alarmTime')
        p.reload()
        p.evaluate("uid=>receive('shift',uid)",uid)
        assert p.input_value('#shiftLead')=='15'
        p.select_option('#shiftLead','-1')
        assert p.evaluate('state.records[0].lead')==-1
        click('delete:'+uid)
        click('remove:'+uid)
        assert p.evaluate('state.records.length')==0
        assert p.evaluate('calls.at(-1)[0]')=='clearAlert'
        click('tab:2')
        width()
        click('tab:3')
        width()
        click('prefs')
        click('tour')
        click('finish')
        assert p.is_hidden('#welcome')
        print('Passed for',w,h,flush=True)
        p.close()
    browser.close()
    assert not errors,errors
