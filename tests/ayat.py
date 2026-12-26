# "আয়াত ধরে" পড়া: লেখা হুবহু, টানা, তিলাওয়াত, বুকমার্ক, নোটে নেওয়া, দেখার ধরন বদল; আর সূরার শুরুতে বিসমিল্লাহ
import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1.5); bad=[]; errs=[]; Q=json.load(open('static/quran-2.json'))
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
OVER="()=>{const B=document.querySelector('.ayw').getBoundingClientRect();return [...document.querySelectorAll('.ayw *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<B.left-1||r.right>B.right+1)}).length}"
TOP="()=>{const e=document.querySelector('.ayw'),y=e.getBoundingClientRect().top;return [...e.querySelectorAll('.avx')].find(x=>x.getBoundingClientRect().bottom>y+30).dataset.k}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in ((393,851),(320,568),(1280,800)):
      n=f'{w}: '; c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,**(dict(has_touch=True,is_mobile=True) if w<500 else {})); c.grant_permissions(['clipboard-read','clipboard-write'],origin='http://localhost:8123'); c.add_init_script("localStorage.setItem('ilm-word-hint','1')"); g=c.new_page(); W=g.wait_for_timeout; req=[]
      g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None); g.on('request',lambda r:req.append(r.url[-10:-4]) if '/tilawat/' in r.url else None)
      idx=lambda:(g.click('#dock >> text=কুরআন' if w<500 else '#side >> text=কুরআন'),g.wait_for_selector('.avc'),W(500)); on=lambda:g.evaluate("document.querySelector('.avx.on')?.dataset.k"); pan=lambda:(g.click('.mfab'),W(350))
      g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(400); idx(); g.click('.avc'); g.wait_for_selector('.avx .avt'); W(500); ok(g.evaluate(OVER)==0 and g.locator('.avx').count()==7 and g.locator('.avbs').count()==0,n+'ফাতিহা, আলাদা বিসমিল্লাহ ছাড়া')
      # বাকারা: লম্বা সূরা
      pan(); g.click('.tgear'); t=time.time(); g.select_option('#mu-s','1'); g.wait_for_selector('.avx[data-k="1:0"] .avt'); t=time.time()-t; ok(t<2.5,n+f'বাকারা দ্রুত খোলে {t:.2f}'); W(2500); ok(g.locator('.avx.wait').count()==0,n+'পেছনে সব আয়াত ভরে'); ok(g.evaluate(TOP)=='1:0' and g.evaluate("document.querySelector('.ayw').scrollTop")==0,n+'ভরার সময় জায়গা নড়ে না'); ok(g.evaluate(OVER)==0,n+'কিছু বাইরে নয়'); ok(g.inner_text('.avbs')==Q['a'][0][0],n+'উপরে বিসমিল্লাহ')
      T=g.evaluate("[...document.querySelectorAll('.avx .avb')].map(e=>e.textContent)"); ok(T==Q['b'][1],n+'২৮৬ আয়াতের অনুবাদ হুবহু'); g.click('.wbb'); W(2500); A=g.evaluate("[...document.querySelectorAll('.ava')].map(e=>{const c=e.cloneNode(true);c.lastElementChild.remove();return c.textContent.trim()})"); ok(A==Q['a'][1] and g.locator('.ayw .wbc').count()==0,n+'শব্দার্থ বন্ধে আরবি হুবহু'); g.click('.wbb'); W(600)
      # পারা ধরে মাঝখানে যাওয়া: ২:১৪২
      pan(); g.click('.tgear'); g.select_option('#mu-j','2'); W(2600); ok(g.evaluate(TOP)=='1:141',n+'পারা ২ ঠিক ২:১৪২-এ '+str(g.evaluate(TOP))); ok(g.locator('.avx.wait').count()==0,n+'উপর-নিচ সব ভরা')
      g.click('.bnb:not(.wbb)'); W(2000); ok(g.locator('.avb').count()==0 and g.evaluate(TOP)=='1:141',n+'বাংলা বন্ধ, একই জায়গায়'); g.click('.bnb:not(.wbb)'); W(600)
      pan(); g.click('.avz button >> nth=1'); g.click('.avz button >> nth=1'); W(300); g.locator('.mveil').click(position={'x':5,'y':5}); W(400); ok(g.evaluate(TOP)=='1:141' and g.evaluate(OVER)==0,n+'হরফ বড় করলেও জায়গা ও মাপ ঠিক'); g.screenshot(path=f'/tmp/s/av{w}.png')
      # তিলাওয়াত
      req.clear(); g.click('.avx[data-k="1:142"] .avp'); W(350); ok(req[:1]==['002143'] and on()=='1:142',n+'ঐ আয়াত থেকেই বাজে '+str(req)); W(900); ok(on() in('1:143','1:144'),n+'পরের আয়াতে যায়'); g.click('.tplay'); W(200)
      g.click('.avend .plain >> nth=1') ; W(600); ok(g.evaluate(TOP)=='2:0',n+'শেষের বোতামে পরের সূরা'); ok(g.input_value('#mu-s')=='2',n+'তালিকাতেও সেই সূরা'); req.clear(); g.click('.tplay'); W(1300); ok(req[:2] in(['001001','003001'],['001001','003002']) or req[:3]==['001001','003001','003002'],n+'সূরার শুরুতে বিসমিল্লাহ '+str(req[:4])); g.click('.tplay'); W(200)
      # বিসমিল্লাহ: নাস→শেষ, তাওবা, ফাতিহা
      def surah(i,ms):
        pan(); g.click('.tgear'); g.select_option('#mu-s',str(i)); W(700); req.clear(); g.click('.tplay'); W(ms); r=list(req); 
        if g.get_attribute('.tplay','aria-label')=='থামাও': g.click('.tplay')
        W(150); return r
      c2=lambda:g.evaluate("caches.delete('ilm-tilawat')"); c2(); ok(surah(8,500)[:1]==['009001'],n+'তাওবায় বিসমিল্লাহ নেই'); c2(); r=surah(0,900); ok(r.count('001001')==1,n+'ফাতিহায় একবারই '+str(r)); c2(); r=surah(111,4200); ok(r[:5]==['001001','112001','112002','112003','112004'] and '113001' in r and r.count('113001')==1,n+'ইখলাস শেষে ফালাক '+str(r)); ok((on() or '').startswith('112:') or g.evaluate(TOP).startswith('112:'),n+'পর্দাও ফালাকে')
      # যাঁর ফাইলেই বিসমিল্লাহ আছে তাঁর বেলায় আলাদা করে নয়; আউযুবিল্লাহ পেরিয়ে শুরু
      for who,want in (('banna',['112001']),('basfar',['001001'])):
        pan(); g.click('.tgear'); g.select_option('#ti-q',who); g.locator('.mveil').click(position={'x':5,'y':5}); W(350); r=surah(111,900); ok(r[:1]==want and (who=='banna' or '112001' in r),n+who+' '+str(r))
      pan(); g.click('.tgear'); g.select_option('#ti-q','husary'); g.locator('.mveil').click(position={'x':5,'y':5}); W(350)
      # বুকমার্ক, কপি, তাফসির
      pan(); g.click('.tgear'); g.select_option('#mu-s','111'); W(700); e='.avx[data-k="111:1"] '; g.click(e+'.avm'); W(300); ok(g.get_attribute(e+'.avm','aria-pressed')=='true',n+'বুকমার্ক'); g.click(e+'[aria-label="আয়াত ও অর্থ কপি"]'); W(200); x=g.evaluate('navigator.clipboard.readText()'); ok(Q['a'][111][1] in x and Q['b'][111][1] in x and '﴿٢﴾' in x,n+'কপি'); g.click(e+'.avtf'); g.wait_for_selector('.tfk'); W(300); ok('২' in g.inner_text('.dlg.full h2'),n+'সেই আয়াতের তাফসির'); g.keyboard.press('Escape'); W(300)
      # দেখার ধরন বদল, হিফজ
      pan(); g.click('[data-v=page]'); g.wait_for_selector('.mp'); W(400); ok(g.get_attribute('.mp','data-p')=='604' and g.locator('.ayw').count()==0,n+'পাতায় ফেরা'); pan(); g.click('[data-v=aya]'); g.wait_for_selector('.ayw'); W(500); pan(); g.click('[data-m=hifz]'); g.wait_for_selector('.mp'); W(400); ok(g.locator('.tw.hid').count()>20,n+'হিফজে ছাপা পাতা'); g.locator('.mveil').click(position={'x':5,'y':5}) if g.locator('.mus.pan').count() else 0; W(350); pan(); g.click('[data-m=hear]'); g.wait_for_selector('.ayw .avt'); W(300); ok(True,n+'শোনায় ফিরলে আবার আয়াত ধরে')
      g.locator('.mveil').click(position={'x':5,'y':5}) if g.locator('.mus.pan').count() else 0; W(350); g.go_back(); W(500); ok(g.locator('.ayw').count()==0,n+'পেছনে গেলে বন্ধ'); g.click('.qtab >> text=বুকমার্ক'); W(500); ok(g.locator('.suras .vr').count()==1 and 'ইখলাস' in g.inner_text('.suras .vr'),n+'সূচিতে বুকমার্ক'); g.reload(); g.wait_for_selector('.row'); W(500); idx(); g.click('.qtab >> text=বুকমার্ক'); W(400); g.click('.suras .vr'); g.wait_for_selector('.ayw .avt'); W(600); ok(g.locator('.avx.sel').get_attribute('data-k')=='111:1',n+'বুকমার্ক থেকে ঠিক আয়াত, মনে থাকে')
      # নোটে নেওয়া
      g.click('.avx[data-k="111:1"] >> text=নোটে নিন'); g.wait_for_selector('.prose blockquote'); W(500); ok(g.locator('#tilawat').count()==0 and Q['a'][111][1] in g.inner_text('.prose blockquote') and Q['b'][111][1] in g.inner_text('.prose'),n+'নতুন নোটে আয়াত ও অর্থ'); ok('ইখলাস' in g.input_value('#title'),n+'শিরোনাম'); c.close()
    b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:3])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
