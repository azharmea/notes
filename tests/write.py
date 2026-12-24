# লেখার পাতা ফোনে: সাদা কাগজ, কীবোর্ড খোলা ও বন্ধ, "বসাও", "সাজাও"
import sys,os,subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
def ok(c,m): print('ok  ' if c else 'FAIL',m); c or bad.append(m)
os.makedirs('/tmp/s',exist_ok=True)
VIS="(s)=>[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().width>0).length"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,hh,dark in((360,740,0),(412,860,0),(412,860,1)):
        c=b.new_context(viewport={'width':w,'height':hh},device_scale_factor=2,has_touch=True,is_mobile=True,color_scheme='dark' if dark else 'light'); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        n=f'{w}{" রাত" if dark else ""}: '; shot=lambda k: g.screenshot(path=f'/tmp/s/w-{k}-{w}{"d" if dark else ""}.png')
        g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(900); g.click('#new'); g.wait_for_selector('#title:focus'); g.wait_for_timeout(600)
        ok(g.evaluate(VIS,'.bar .ib')<=2 and g.evaluate(VIS,'.tools button,.tools select')==5 and g.evaluate(VIS,'.meta')==0,n+'খালি পাতায় শুধু ফেরা, আরও আর পাঁচটি বোতাম'); shot('empty')
        g.set_viewport_size({'width':w,'height':hh-320}); g.wait_for_timeout(400)
        ok(g.evaluate("document.body.classList.contains('kb')") and g.evaluate(VIS,'.bar .ib')==1 and g.locator('.donb').is_visible(),n+'কীবোর্ড খুললে উপরে শুধু ফেরা ও হয়েছে'); shot('kb')
        g.keyboard.type('আজকের দরস'); g.keyboard.press('Enter'); g.keyboard.type('নিয়ত ঠিক করা সবার আগে'); g.keyboard.press('Enter'); g.wait_for_timeout(700)
        x=g.evaluate("(()=>{const r=document.querySelector('.tools').getBoundingClientRect();return [r.bottom-innerHeight,document.documentElement.scrollWidth-innerWidth,Math.min(...[...document.querySelectorAll('.tqb')].map(e=>e.getBoundingClientRect().height))]})()"); ok(abs(x[0])<2 and x[1]<=0 and x[2]>=44,n+f'বোতাম কীবোর্ডের ঠিক উপরে, উপচায় না {x}')
        g.click('.q-fmt'); g.wait_for_timeout(300); foc=g.evaluate("!!document.activeElement.closest('.prose')"); g.click('.tfull [aria-label^="মোটা"], .tfull [aria-label^="গাঢ়"], .tfull [aria-label^="বোল্ড"]'); g.keyboard.type('গুরুত্বপূর্ণ'); ok(foc and g.locator('.prose strong').count()==1,n+'সাজাও: কীবোর্ড খোলা থাকে, মোটা লেখা হয়'); shot('fmt'); g.click('.q-fmt')
        g.keyboard.press('Enter'); g.click('.q-todo'); g.keyboard.type('পড়া মুখস্থ'); ok(g.locator('.prose input[type=checkbox]').count()==1,n+'চেকলিস্ট')
        g.click('.q-undo'); g.wait_for_timeout(100)
        g.click('.donb'); g.set_viewport_size({'width':w,'height':hh}); g.wait_for_timeout(700); ok(g.evaluate(VIS,'.bar .ib')==5 and not g.locator('.donb').is_visible() and 'হয়েছে' not in g.inner_text('#status'),n+'লেখা শেষে পড়ো, নামাও, শেয়ার ফিরে আসে'); shot('done')
        g.click('.q-ins'); g.wait_for_timeout(500); ok(g.locator('.insg .mq').count()==7,n+'বসাও: সাতটি জিনিস'); shot('ins'); g.click('.i-hr'); g.wait_for_timeout(300); ok(g.locator('.prose hr').count()==1,n+'ভাগরেখা বসে')
        g.click('.dotb'); g.click('.menu >> text=ট্যাগ'); g.wait_for_timeout(200); g.locator('#tagin').fill('ফিকহ'); g.keyboard.press('Enter'); g.wait_for_timeout(500); ok('ফিকহ' in g.inner_text('#meta'),n+'ট্যাগ মেনু থেকে'); 
        g.click('.dotb'); g.wait_for_timeout(300); shot('menu'); g.keyboard.press('Escape'); W=g.evaluate("getComputedStyle(document.querySelector('#page')).backgroundColor"); g.click('.dotb'); g.locator('.swatches button').nth(3).click(); g.wait_for_timeout(500); shot('color'); ok(g.evaluate("getComputedStyle(document.querySelector('#page')).backgroundColor")!=W,n+'নোটের রঙ পুরো পাতায় লাগে')
        g.click('.q-ay'); g.fill('#ayq','1.2'); g.wait_for_timeout(700); g.click('.ay .main >> nth=0'); g.wait_for_timeout(800); ok(g.locator('.prose blockquote').count()>=1,n+'আয়াত বসে'); shot('ayah'); c.close()
    c=b.new_context(viewport={'width':1280,'height':800}); g=c.new_page(); g.goto('http://localhost:8123/'); g.wait_for_selector('.unwan'); g.click('#new'); g.wait_for_selector('#title:focus'); g.wait_for_timeout(500); ok(not g.locator('.tq').is_visible() and g.evaluate(VIS,'.tfull button')>12,'বড় পর্দায় পুরো টুলবার'); g.screenshot(path='/tmp/s/w-desk.png'); b.close()
ok(not errs,'ভুল নেই '+str(errs[:3])); srv.kill(); sys.exit(bool(bad))
