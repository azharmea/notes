# মুসহাফে বাংলা অর্থ (চাপ ধরে রাখা ও বাংলা মোড), ইনস্টল বোতাম, রোজেট
import subprocess,time
from playwright.sync_api import sync_playwright
from pan import wrap
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
UA='Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,hh in ((412,750),(360,620),(1280,800)):
        n=f'{w}: '; o=dict(has_touch=True,is_mobile=True,user_agent=UA) if w<500 else {}; c=b.new_context(viewport={'width':w,'height':hh},device_scale_factor=2 if w<500 else 1,permissions=['clipboard-read','clipboard-write'],**o); g=wrap(c.new_page()); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
        g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(1300)
        if w<500:
            g.screenshot(path=f'/tmp/s/m{w}-0.png'); ok(g.locator('.instb').is_visible(),n+'ইনস্টল বোতাম'); B=[g.locator(s).bounding_box() for s in ('[aria-label="মেনু"]','#ltitle','.instb','#who button')]; ok(all(x['x']+x['width']<=y['x']+1 for x,y in zip(B,B[1:])) and g.locator('#ltitle').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),n+'মাথার বোতাম গায়ে গায়ে লাগে না')
            g.click('.instb'); g.wait_for_timeout(300); ok('Install app' in g.inner_text('dialog'),n+'প্রস্তাব না এলে ধাপ দেখায়'); g.keyboard.press('Escape'); g.wait_for_timeout(200)
            g.evaluate("()=>{const e=new Event('beforeinstallprompt',{cancelable:true}); e.prompt=()=>{window.__asked=1}; e.userChoice=Promise.resolve({outcome:'accepted'}); dispatchEvent(e)}"); g.click('.instb'); g.wait_for_timeout(300); ok(g.evaluate('window.__asked')==1 and g.locator('.instb').count()==0,n+'এক চাপে ইনস্টল, তারপর বোতাম যায়')
        else: ok(g.locator('.instb').count()==0,n+'কম্পিউটারে বোতাম নেই')
        g.click('#dock >> text=কুরআন' if w<500 else '#side >> text=কুরআন'); g.wait_for_selector('.suras .sura'); g.wait_for_timeout(700); g.locator('.suras .sura').nth(1).click(); g.wait_for_selector('.mp'); g.wait_for_timeout(600); ok('চাপ ধরে' in g.inner_text('#toasts'),n+'একবার শেখায়')
        full=g.locator('.mg').bounding_box()['height']
        x=g.locator('.mg [data-k="1:2"]').nth(2).bounding_box(); g.mouse.move(x['x']+x['width']/2,x['y']+x['height']/2); g.mouse.down(); g.wait_for_timeout(650); ok(g.locator('dialog').count()==1,n+'চাপ ধরে রাখলে অর্থ'); g.screenshot(path=f'/tmp/s/m{w}-1.png'); g.mouse.up(); g.wait_for_timeout(200)
        T=g.inner_text('dialog'); ok('সালাত' in T and 'ঈমান' in T,n+'সঠিক আয়াতের অর্থ (২:৩)'); ok(g.locator('dialog').count()==1 and g.locator('.mg .on').count()==0,n+'ছাড়লে বন্ধ হয় না, বাজেও না')
        g.click('dialog >> text=কপি'); g.wait_for_timeout(200); ok('﴿٣﴾' in g.evaluate('navigator.clipboard.readText()'),n+'কপি'); g.click('dialog .main'); g.wait_for_timeout(200); ok(g.locator('.mg .on').first.get_attribute('data-k')=='1:2',n+'সেখান থেকে শোনা'); g.click('.tplay'); g.wait_for_timeout(200)
        g.click('.bnb'); g.wait_for_timeout(900); ok(g.locator('.mbl [data-k]').count()==5,n+'পাতার পাঁচ আয়াতের অর্থ'); on=g.locator('.mbl .on'); ok(on.count()==1 and g.evaluate("()=>{const a=document.querySelector('.mbl .on').getBoundingClientRect(),b=document.querySelector('.mbn').getBoundingClientRect();return a.top>=b.top-2&&a.top<b.bottom-20}"),n+'চলতি আয়াতের অর্থ চোখের সামনে'); ok(g.locator('.mg').bounding_box()['height']>full*.6,n+'পাতা দেখা যায়')
        g.click('[aria-label="পরের পাতা"]'); g.wait_for_timeout(700); ok(g.locator('.mbl [data-k]').first.get_attribute('data-k')=='1:5',n+'পাতা বদলালে অর্থও বদলায়'); g.screenshot(path=f'/tmp/s/m{w}-2.png')
        ok(g.evaluate("[...document.querySelectorAll('.ml')].every(e=>e.scrollWidth<=e.clientWidth+1)"),n+'সারি উপচায় না'); f=g.locator('.mbar').bounding_box(); ok(f['y']+f['height']<=hh+.5 and g.evaluate('document.documentElement.scrollWidth')<=w,n+'নিচের বোতাম পর্দার ভেতরে')
        g.click('.tplay'); g.wait_for_timeout(1500); k=g.locator('.mg .on').first.get_attribute('data-k'); ok(g.locator('.mbl .on').get_attribute('data-k')==k and k!='1:5',n+f'তিলাওয়াতের সাথে অর্থ এগোয় ({k})'); g.click('.tplay')
        B=lambda:g.locator('.mbn').bounding_box()
        def pull(d):
            r=g.locator('.mgrip').bounding_box(); X=r['x']+r['width']/2; Y=r['y']+12; g.mouse.move(X,Y); g.mouse.down(); g.mouse.move(X,Y+d,steps=8); g.mouse.up(); g.wait_for_timeout(500)
        FIT="[...document.querySelectorAll('.ml')].every(e=>e.scrollWidth<=e.clientWidth+1)"; ok(g.locator('.mbig').count()==0 and g.evaluate("(()=>{const a=document.querySelector('.mbl button').getBoundingClientRect(),b=document.querySelector('.mbn').getBoundingClientRect();return a.left-b.left<12&&b.right-a.right<24})()"),n+'বাংলা লেখা পুরো চওড়া'); b0=B()['height']; pull(-120); ok(abs(B()['height']-b0-120)<4 and g.evaluate(FIT) and g.locator('.mg').is_visible(),n+f"টেনে বড় {b0:.0f}->{B()['height']:.0f}"); g.screenshot(path=f'/tmp/s/m{w}-5.png'); pull(500); ok(B()['height']==90 and g.evaluate(FIT),n+'টেনে ছোট, একেবারে হারায় না'); pull(-hh); ok(g.locator('.mbn.big').count()==1 and g.locator('.mg').is_hidden(),n+'উপরে টানলে পুরো পর্দা'); pull(hh-330); ok(g.locator('.mbn.big').count()==0 and g.locator('.mg').is_visible() and g.evaluate(FIT),n+f"আবার নামানো {B()['height']:.0f}"); pull(B()['height']-136); b1=B()['height']; ok(abs(b1-136)<4,n+'আগের মাপ')
        g.click('.mgrip'); g.wait_for_timeout(700); ok(g.locator('.mbn').bounding_box()['height']>hh*.6 and g.locator('.mbl q').first.is_visible() and g.locator('.mg').is_hidden(),n+'বড় করলে আরবি-বাংলা একসাথে'); g.screenshot(path=f'/tmp/s/m{w}-3.png'); g.click('.mgrip'); g.wait_for_timeout(500); ok(g.evaluate("[...document.querySelectorAll('.ml')].every(e=>e.scrollWidth<=e.clientWidth+1)") and g.locator('.mg').bounding_box()['height']>full*.6,n+'ছোট করলে পাতা আগের মতো')
        g.keyboard.press('Escape'); g.wait_for_timeout(200); g.reload(); g.wait_for_selector('.row'); g.wait_for_timeout(500)
        g.click('#dock >> text=কুরআন' if w<500 else '#side >> text=কুরআন'); g.wait_for_selector('.mkit >> visible=true'); g.wait_for_timeout(900); g.click('#list .mkit'); g.wait_for_selector('.mp'); g.wait_for_timeout(500); ok(g.locator('.mbn').is_visible() and g.locator('.mp').get_attribute('data-p')=='3',n+'বাংলা মোড ও পাতা মনে থাকে'); ok(abs(g.locator('.mbn').bounding_box()['height']-b1)<2,n+'ঘরের মাপও মনে থাকে'); g.click('#tilawat .seg >> text=হিফজ'); g.wait_for_timeout(500); g.locator('.mveil').click(position={'x':5,'y':5}); g.wait_for_timeout(350); u=g.locator('.mdock').bounding_box(); v=g.locator('.mbn').bounding_box(); ok(v['y']+v['height']<=u['y']+1,n+'হিফজের বোতাম অর্থ ঢাকে না'); g.screenshot(path=f'/tmp/s/m{w}-4.png'); g.click('.bnb'); g.wait_for_timeout(300); ok(g.locator('.mbn').is_hidden(),n+'আবার চাপলে বন্ধ'); c.close()
    ok(not errs,'কনসোলে ত্রুটি নেই '+str(errs[:3])); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
