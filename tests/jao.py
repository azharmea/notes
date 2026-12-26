# "কোথায় যাবেন": পৃষ্ঠা, পারা, সূরা বাছা; বাংলা, ইংরেজি, আরবিতে লিখে খোঁজা; মুসহাফ, আয়াত ধরে, শুধু কুরআন ও সূচি থেকে
import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1.5); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((393,851),(320,568),(1280,800)):
      n=f'{w}: '; c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,**(dict(has_touch=True,is_mobile=True) if w<500 else {})); c.add_init_script("localStorage.setItem('ilm-word-hint','1');localStorage.setItem('ilm-sf-hint','1')"); g=c.new_page(); W=g.wait_for_timeout; en=[]
      g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None); g.on('request',lambda r:en.append(1) if 'quran-en' in r.url else None)
      pg=lambda:g.get_attribute('.mp','data-p'); op=lambda:(g.click('.mfab'),W(350),g.click('.mgo'),g.wait_for_selector('.jao'),W(250)); q=lambda t:(g.fill('#jao-q',t),W(420)); first=lambda:g.locator('.jaol .sura').first.inner_text(); OV="[...document.querySelectorAll('.jaod *')].every(e=>{const r=e.getBoundingClientRect();return !r.width||r.left>=-1&&r.right<=innerWidth+1})"
      g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(400); g.click('#dock >> text=কুরআন' if w<500 else '#side >> text=কুরআন'); g.wait_for_selector('.avc'); W(500)
      # সূচি: পাতা ট্যাব ও খোঁজা
      g.click('.qtab >> text=পাতা'); W(400); ok(g.locator('.pgs [data-p]').count()==604 and g.evaluate("[...document.querySelectorAll('.pgs [data-p]')].every((e,i)=>+e.dataset.p===i+1)"),n+'৬০৪ পাতা ক্রমে'); g.screenshot(path=f'/tmp/s/ja{w}.png'); g.click('.pgs [data-p="300"]'); g.wait_for_selector('.mp'); W(400); ok(pg()=='300',n+'সূচি থেকে পাতা ৩০০ '+str(pg()))
      # মুসহাফ থেকে
      op(); ok(g.get_attribute('.jaol .pgs [aria-current]','data-p')=='300' and g.evaluate("(()=>{const a=document.querySelector('.jaol .pgs [aria-current]').getBoundingClientRect(),b=document.querySelector('.jaol').getBoundingClientRect();return a.top>=b.top&&a.bottom<=b.bottom})()") and g.evaluate(OV),n+'এখনকার পাতা চোখের সামনে'); g.screenshot(path=f'/tmp/s/jb{w}.png'); g.click('.jaol [data-p="77"]'); W(500); ok(pg()=='77' and g.locator('.jao').count()==0,n+'পাতা বাছা')
      op(); g.click('[data-j=juz]'); W(200); g.screenshot(path=f'/tmp/s/jc{w}.png'); g.click('.jaol .sura >> nth=29'); W(500); ok(pg()=='582',n+'পারা ৩০ '+pg()); op(); g.click('[data-j=sura]'); W(200); g.click('.jaol .sura >> nth=17'); W(500); ok(pg()=='293',n+'সূরা কাহফ '+pg())
      for t,want in (('পৃষ্ঠা ৫০','50'),('page 120','120'),('صفحة ٢٠٠','200'),('জুজ ৩০','582'),('juz 2','22'),('الجزء ٣','42'),('2:255','42')): op(); q(t); g.press('#jao-q','Enter'); W(500); ok(pg()==want,n+t+' -> '+str(pg()))
      op(); q('5'); T=g.locator('.jaol .sura').all_inner_texts(); ok('পাতা ৫' in T[0] and 'পারা ৫' in T[1] and 'মায়েদা' in T[2],n+'শুধু নম্বরে তিনটিই'); q('ধৈর্য ও সালাত'); ok('বাকারা' in g.inner_text('.jaol') and g.locator('.jaol mark').count()>0 and not en,n+'বাংলা শব্দ'); g.screenshot(path=f'/tmp/s/jd{w}.png'); q('الصابرين'); ok(g.locator('.jaol .vr').count()>3,n+'আরবি শব্দ'); q('neither drowsiness nor sleep'); W(900); ok('বাকারা ২৫৫' in first() and 'Neither drowsiness' in first() and en and 'Rowwad' in g.inner_text('.jaol'),n+'ইংরেজি শব্দ '+first()[:20]); ok(g.evaluate(OV),n+'উপচায় না'); g.screenshot(path=f'/tmp/s/je{w}.png'); g.locator('.jaol .sura').first.click(); W(500); ok(pg()=='42' and g.locator('.mg .hit').count()>40,n+'আয়াতটি রঙিন'); W(4200); ok(g.locator('.mg .hit').count()==0,n+'তারপর রং যায়')
      op(); q('ঝঝঝঝ'); ok('পৃষ্ঠা ৫০' in g.inner_text('.jaol'),n+'না পেলে বুঝিয়ে বলে'); g.keyboard.press('Escape'); W(250); ok(g.locator('.jao').count()==0 and g.locator('.mp').count()==1,n+'বন্ধ করলে মুসহাফ থাকে'); g.click('.mp .mn'); W(300); ok(g.locator('.jao').count()==1,n+'পাতার নম্বরে চাপলেও খোলে'); g.keyboard.press('Escape'); W(250)
      # আয়াত ধরে
      g.click('.mfab'); W(350); g.click('[data-v=aya]'); g.wait_for_selector('.avx .avt'); W(500); op(); q('পৃষ্ঠা ৩০০'); g.locator('.jaol .sura').first.click(); W(900); k=g.evaluate("(()=>{const e=document.querySelector('.ayw'),y=e.getBoundingClientRect().top;return [...e.querySelectorAll('.avx')].find(x=>x.getBoundingClientRect().bottom>y+30).dataset.k})()"); ok(k=='17:53',n+'আয়াত ধরে পাতা ৩০০ '+k); g.go_back(); W(500)
      # শুধু কুরআন
      g.click('.sfcard'); g.wait_for_selector('.sfp.cur'); W(500); g.mouse.click(w//2,h//2); W(400); g.screenshot(path=f'/tmp/s/jf{w}.png'); g.click('.sfgo'); g.wait_for_selector('.jao'); W(250); q('পৃষ্ঠা ৪৪০'); g.press('#jao-q','Enter'); W(500); ok(g.get_attribute('.sfp.cur','data-p')=='440',n+'শুধু কুরআনে পাতা'); g.mouse.click(w//2,h//2); W(350); g.click('.sfgo'); W(300); g.keyboard.press('Escape'); W(250); ok(g.locator('#safha').count()==1 and g.locator('.jao').count()==0,n+'Escape শুধু ঘরটি বন্ধ করে'); g.go_back(); W(500)
      # সূচির খোঁজার ঘর
      (g.click('.sbtn') if w<500 else None); W(250); s=g.locator('#q'); s.fill('জুজ ৫'); W(500); L=g.locator('#list .sura'); ok(L.count()==1 and 'পারা ৫' in L.first.inner_text(),n+'সূচিতে জুজ ৫'); s.fill('straight path'); W(1200); ok(g.locator('#list .vb[lang=en]').count()>3,n+'সূচিতে ইংরেজি'); s.fill(''); c.close()
    b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:3])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
