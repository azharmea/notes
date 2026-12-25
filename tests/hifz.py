# হিফজ ও খতমের পর্দা, মুসহাফের "মুখস্থ হলো"/"পড়লাম", তাফসির (হুবহু), ফুল স্ক্রিন
import subprocess,time,os,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,vp,mob in (('ফোন',(390,844),True),('কম্পিউটার',(1360,850),False)):
      c=b.new_context(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=2 if mob else 1,has_touch=mob,is_mobile=mob); c.add_init_script("localStorage.setItem('ilm-bn-hint','1')"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else 0); W=g.wait_for_timeout; n=name+': '; S=lambda f:g.screenshot(path=f"/tmp/s/hf-{'m' if mob else 'd'}-{f}.png")
      g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(500); g.click('#dock [data-k="2"]' if mob else '#side >> text=কুরআন'); g.wait_for_selector('.hfc'); S('tab'); g.click('.hfc'); g.wait_for_selector('.hfs'); W(400); S('start')
      r=g.locator('.dlg.full').bounding_box(); ok(r['width']==vp[0] and r['height']==vp[1],n+'ফুল স্ক্রিন'); ok(g.locator('.hfm button').count()==30,n+'৩০ পারা')
      g.click('text=আমপারা থেকে'); g.wait_for_selector('.hfr'); ok('৫৮২' in g.inner_text('.hfr'),n+'সবক পাতা ৫৮২ '+g.inner_text('.hfr').replace('\n',' ')); g.click('.hfo'); g.wait_for_selector('.mp'); W(500); ok(g.get_attribute('.mp','data-p')=='582' and g.locator('.tw.hid').count()>20,n+'হিফজ মোডে সেই পাতা'); ok(g.locator('.mkb').is_visible() and 'মুখস্থ হলো' in g.inner_text('.mkb'),n+'মুখস্থ হলো বোতাম'); Z,A,B,C,D_=[g.locator(x).bounding_box() for x in ('.bnb:not(.wbb)','.tplay','.mkb','#tilawat footer > .ib >> nth=0','#tilawat footer > .ib >> nth=1')]; ok(Z['x']+Z['width']<=A['x']+.5 and A['x']+A['width']<=B['x']+.5 and B['x']+B['width']<=max(C['x'],D_['x'])+.5,n+'বোতাম একটির উপর আরেকটি নয়'); S('mark')
      g.click('.mkb'); W(300); ok('মুখস্থের তালিকায়' in g.inner_text('#toasts'),n+'লেখা হলো'); g.click('#tilawat [aria-label="বন্ধ"]') if g.locator('#tilawat [aria-label="বন্ধ"]').count() else g.go_back(); W(500); g.click('.hfc'); g.wait_for_selector('.hfn'); ok('১' in g.locator('.hfn strong').first.inner_text() and g.locator('.hfd').count()==1,n+'১ পাতা মুখস্থ, আজকের কাজ শেষ')
      # আগে থেকে মুখস্থ পারা
      g.locator('.hfm button').nth(0).click(); g.click('.opts >> text=পুরো পারা মুখস্থ আছে'); W(500); ok(g.locator('.hfm button').nth(0).get_attribute('style')=='--f: 100%;' or '100%' in g.locator('.hfm button').nth(0).get_attribute('style'),n+'পারা ১ পূর্ণ'); ok('২২' in g.locator('.hfn strong').first.inner_text(),n+'মোট পাতা '+g.locator('.hfn strong').first.inner_text()); k=g.locator('.hfr').count(); ok(k>=1,n+f'মনজিল এলো {k}'); S('today'); g.locator('.hfr >> text=আটকেছি').first.click(); W(300); ok(g.locator('.hfr').count()==k-1 or g.locator('.hfd').count()==1,n+'দেখা হলে তালিকা থেকে সরে')
      # খতম
      g.click('.tlang >> text=খতম'); g.click('.khs >> text=৩০ দিন'); g.wait_for_selector('.khb'); ok('পাতা ১ থেকে ২১' in g.inner_text('.hfb'),n+'আজ পাতা ১-২১'); S('khatm'); g.click('text=পড়া শুরু'); g.wait_for_selector('.mp'); W(400); ok('পড়লাম' in g.inner_text('.mkb'),n+'পড়লাম বোতাম'); g.click('.mkb'); W(700); ok(g.get_attribute('.mp','data-p')=='2',n+'পরের পাতা নিজে'); g.click('.mkb'); W(500); g.click('#tilawat [aria-label="বন্ধ"]') if g.locator('#tilawat [aria-label="বন্ধ"]').count() else g.go_back(); W(500); g.click('.hfc'); W(400); 
      if g.locator('.khb').count()==0: g.click('.tlang >> text=খতম')
      ok('পাতা ৩ থেকে ২১' in g.inner_text('.hfb'),n+'হিসাব এগোল'); g.reload(); g.wait_for_selector('.row'); W(500); g.click('#dock [data-k="2"]' if mob else '#side >> text=কুরআন'); g.click('.hfc'); W(400); g.click('.tlang >> text=খতম'); ok('পাতা ৩ থেকে ২১' in g.inner_text('.hfb'),n+'মনে থাকে'); g.keyboard.press('Escape'); W(300)
      # তাফসির
      g.click('.mkit'); g.wait_for_selector('.mp'); W(400); e=g.locator('.mp .tw').nth(1); x=e.bounding_box(); g.mouse.move(x['x']+5,x['y']+5); g.mouse.down(); W(650); g.mouse.up(); g.wait_for_selector('.mean'); g.click('.mean >> text=তাফসির'); g.wait_for_selector('.tft p:not(.dim)'); ttl=g.inner_text('.dlg.full h2'); D=json.load(open('static/tf/mk/2.json')) if 'বাকারা' in ttl else json.load(open('static/tf/mk/1.json')); body=lambda:''.join(g.locator('.tft').inner_text().split()); ok(any(''.join(z.split())==body() for z in D),n+'মুখতাসার হুবহু: '+ttl); S('tafsir')
      g.click('.tlang >> text=যাকারিয়া'); W(600); ok('QuranEnc.com, সংস্করণ 1.1.1' in g.inner_text('.tfs'),n+'উৎস ও ভার্সন লেখা'); S('zak'); g.click('.tfx'); W(500); ok(g.inner_text('.dlg.full h2')!=ttl,n+'পরের আয়াত '+g.inner_text('.dlg.full h2')); g.keyboard.press('Escape'); W(200); ok(g.locator('.mp').count()==1,n+'মুসহাফেই ফেরে'); c.close()
    b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:4])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
