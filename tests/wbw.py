# শব্দার্থ: বোতাম, পাতা জুড়ে শব্দ-অর্থ, টানা, তিলাওয়াতের দাগ, চাপ ধরে রাখা, হিফজ, খতমের বোতাম, নেট ছাড়া, সার্ভার না দিলে
import subprocess,time,os
from playwright.sync_api import sync_playwright
from pan import wrap
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1.5); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
OVER="()=>{const B=document.querySelector('.mwb').getBoundingClientRect();return [...document.querySelectorAll('.mwb .wbc,.mwb .wbn')].filter(e=>{const r=e.getBoundingClientRect();return r.left<B.left-1||r.right>B.right+1}).length}"
FOOT="()=>{const R=[...document.querySelectorAll('.mbar button,.mdock .mkb')].filter(e=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden').map(e=>e.getBoundingClientRect());return R.some((a,i)=>R.some((b,j)=>j>i&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))||R.some(r=>r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1)}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((390,844),(320,568),(1280,800)):
        n=f'{w}: '; c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,**(dict(has_touch=True,is_mobile=True) if w<500 else {})); c.add_init_script("localStorage.setItem('ilm-word-hint','1')"); g=wrap(c.new_page()); W=g.wait_for_timeout; g.on('pageerror',lambda e:errs.append(str(e)))
        g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(500); g.click('#dock >> text=কুরআন' if w<500 else '#side >> text=কুরআন'); g.wait_for_selector('.sura'); g.locator('.sura').nth(1).click(); g.wait_for_selector('.mp'); W(400)
        g.pan(False); W(330); ok(not g.evaluate(FOOT),n+'নিচের বোতাম আলাদা আলাদা'); g.click('.wbb'); g.wait_for_selector('.mwb'); W(300); ok(g.locator('.mp').count()==0 and g.get_attribute('.wbb','aria-pressed')=='true',n+'শব্দার্থ চালু'); ok(g.locator('.wbc').first.inner_text().split('\n')[-1]=='অর্থ 2:1:1',n+'প্রথম শব্দের অর্থ'); ok(g.locator('.wba').count()==5 and g.evaluate(OVER)==0,n+'পাতা ২-এর ৫ আয়াত, কিছু বাইরে নয়')
        g.click('.mbar button >> nth=0'); W(500); ok(g.get_attribute('.mwb','data-p')=='3',n+'পরের পাতা'); g.click('.tgear'); g.fill('#mu-p','27'); g.keyboard.press('Enter'); W(500); x=g.locator('.wbc[data-k="1:180"]').all_inner_texts(); ok(len(x)==13 and x[2].split('\n')[-1]=='অর্থ 2:181:3' and x[-1].split('\n')[-1]=='অর্থ 2:181:13',n+'২:১৮১ জোড়া শব্দ'); ok(g.evaluate(OVER)==0,n+'লম্বা পাতাতেও বাইরে নয়'); g.screenshot(path=f'/tmp/s/wb{w}.png')
        g.locator('.wba').nth(2).locator('.wbc').first.click(); W(200); ok(g.locator('.mwb .hear').count()==1 and g.locator('.mwb .on').count()==0,n+'শব্দে চাপলে শুধু শব্দ'); W(600); g.locator('.wba').nth(2).locator('.wbn').click(); W(350); k=g.locator('.mwb .wbc.on').first.get_attribute('data-k'); ok(k==g.locator('.wba').nth(2).locator('.wbc').first.get_attribute('data-k'),n+'নম্বরে চাপ দিলে সেই আয়াত তিলাওয়াত'); g.click('.tplay'); W(200)
        g.click('.seg >> text=হিফজ'); W(500); ok(g.locator('.mwb').count()==0 and g.locator('.tw.hid').count()>20 and not g.locator('.wbb').is_visible(),n+'হিফজে আসল পাতা'); g.pan(False); W(330); ok(not g.evaluate(FOOT),n+'হিফজের বোতাম'); g.click('.seg >> text=শোনা'); W(500); ok(g.locator('.mwb').count()==1,n+'শোনায় ফিরলে শব্দার্থ')
        g.click('.wbb'); W(500); ok(g.locator('.mp').count()==1 and g.locator('.mwb').count()==0,n+'বন্ধ করলে মুসহাফ')
        # চাপ ধরে রাখা: ১৪২ আয়াত ۞ দিয়ে শুরু, পাতা ২২
        g.click('.tgear'); g.fill('#mu-p','22'); g.keyboard.press('Enter'); W(500); e=g.locator('.mp [data-k="1:141"]').nth(3); r=e.bounding_box(); g.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2); g.mouse.down(); W(650); g.mouse.up(); g.wait_for_selector('.wbl .wbc'); ok(g.locator('.wbl .wbc').count()==21 and g.locator('.wbl .hit').inner_text().split('\n')[-1]=='অর্থ 2:142:3' and g.locator('.wb1').inner_text().split('\n')[-1]=='অর্থ 2:142:3',n+'চাপ ধরে রাখলে ঠিক সেই শব্দটি রঙিন'); g.screenshot(path=f'/tmp/s/wbh{w}.png'); g.keyboard.press('Escape'); W(400)
        if w==390:
            g.click('.wbb'); g.wait_for_selector('.mwb'); g.evaluate("navigator.serviceWorker?.ready"); W(1500); c.set_offline(True); g.reload(); g.wait_for_selector('.row'); W(400); g.click('#dock >> text=কুরআন'); g.click('.mkit'); g.wait_for_selector('.mwb'); ok(g.get_attribute('.mwb','data-p')=='22','নেট ছাড়াও চলে, বাছাই মনে থাকে'); c.set_offline(False)
            g.evaluate("document.documentElement.dataset.theme='dark'"); W(200); g.screenshot(path='/tmp/s/wbdark.png'); g.go_back(); W(300)
            g.evaluate("localStorage.setItem('ilm-wbw-at','1')"); g.reload(); g.wait_for_selector('.row'); g.click('#dock >> text=কুরআন'); g.click('.mkit'); g.wait_for_selector('.mwb'); W(800); ok(g.evaluate("+localStorage.getItem('ilm-wbw-at')>1e12"),'সপ্তাহ পেরোলে নিজে মিলিয়ে নেয়')
        c.close()
    srv.kill(); srv=subprocess.Popen(['node','tests/serve.mjs'],env={**os.environ,'NOWBW':'1'}); time.sleep(1.5); c=b.new_context(viewport={'width':390,'height':844}); g=wrap(c.new_page()); g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(400); g.click('#dock >> text=কুরআন'); g.click('.mkit'); g.wait_for_selector('.mp'); g.click('.wbb'); g.wait_for_timeout(900); ok(g.locator('.mp').count()==1 and g.get_attribute('.wbb','aria-pressed')=='false','সার্ভার না দিলে মুসহাফই থাকে, জানায়'); b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:3])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
