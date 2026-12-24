# APK-র বোতাম: Android-এ দেখা যায়, নামে; iPhone-এ দেখা যায় না (static/ilm-daftar.apk থাকলে)
import sys,subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]
def ok(c,m): print('ok  ' if c else 'FAIL',m); c or bad.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for os_,ua in(('A','Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'),('I','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Safari/604')):
        c=b.new_context(viewport={'width':412,'height':860},user_agent=ua,has_touch=True,is_mobile=True,device_scale_factor=2,accept_downloads=True); g=c.new_page(); g.goto('http://localhost:8123/'); g.wait_for_selector('.instb'); g.wait_for_timeout(900); g.evaluate("window.dispatchEvent(new Event('x'))"); g.click('.instb'); g.wait_for_timeout(600); n=g.locator('.apk a').count()
        if os_=='A':
            g.screenshot(path='/tmp/s/apk.png')
            if n:
                with g.expect_download() as d: g.click('.apk a')
                ok(d.value.suggested_filename=='ilm-daftar.apk','Android-এ APK নামে')
            else: ok(False,'Android-এ বোতাম আছে')
        else: ok(n==0,'iPhone-এ APK দেখায় না')
    b.close()
srv.kill(); sys.exit(bool(bad))
