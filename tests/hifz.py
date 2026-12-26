# হিফজ ও খতমের পর্দা, মুসহাফের "মুখস্থ হলো"/"পড়লাম", তাফসির (হুবহু), ফুল স্ক্রিন
import subprocess,time,os,json
from playwright.sync_api import sync_playwright
from pan import wrap
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,vp,mob in (('ফোন',(390,844),True),('কম্পিউটার',(1360,850),False)):
      c=b.new_context(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=2 if mob else 1,has_touch=mob,is_mobile=mob); c.add_init_script("localStorage.setItem('ilm-word-hint','1')"); g=wrap(c.new_page()); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else 0); W=g.wait_for_timeout; n=name+': '; S=lambda f:g.screenshot(path=f"/tmp/s/hf-{'m' if mob else 'd'}-{f}.png")
      g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(500); g.click('#dock [data-k="2"]' if mob else '#side >> text=কুরআন'); g.wait_for_selector('.hfc:not(.avc)'); S('tab'); g.click('.hfc:not(.avc)'); g.wait_for_selector('.hfs'); W(400); S('start')
      r=g.locator('.dlg.full').bounding_box(); ok(r['width']==vp[0] and r['height']==vp[1],n+'ফুল স্ক্রিন'); ok(g.locator('.hfm button').count()==30,n+'৩০ পারা')
      g.click('text=আমপারা থেকে'); g.wait_for_selector('.hfr'); ok('৫৮২' in g.inner_text('.hfr'),n+'সবক পাতা ৫৮২ '+g.inner_text('.hfr').replace('\n',' ')); g.click('.hfo'); g.wait_for_selector('.mp'); W(500); ok(g.get_attribute('.mp','data-p')=='582' and g.locator('.tw.hid').count()>20,n+'হিফজ মোডে সেই পাতা'); ok(g.locator('.mpan button >> visible=true').count()==0 and g.locator('.mfab').is_visible(),n+'ঘর লুকানো, নিচে এক সারি'); g.pan(); W(200); ok(g.locator('.mkb').is_visible() and 'মুখস্থ হলো' in g.inner_text('.mkb'),n+'মুখস্থ হলো বোতাম'); S('mark')
      g.click('.mkb'); W(300); ok('মুখস্থের তালিকায়' in g.inner_text('#toasts'),n+'লেখা হলো'); g.click('#tilawat [aria-label="বন্ধ"]') if g.locator('#tilawat [aria-label="বন্ধ"]').count() else g.go_back(); W(500); g.click('.hfc:not(.avc)'); g.wait_for_selector('.hfn'); ok('১' in g.locator('.hfn strong').first.inner_text() and g.locator('.hfd').count()==1,n+'১ পাতা মুখস্থ, আজকের কাজ শেষ')
      # আগে থেকে মুখস্থ পারা
      g.locator('.hfm button').nth(0).click(); g.click('.opts >> text=পুরো পারা মুখস্থ আছে'); W(500); ok(g.locator('.hfm button').nth(0).get_attribute('style')=='--f: 100%;' or '100%' in g.locator('.hfm button').nth(0).get_attribute('style'),n+'পারা ১ পূর্ণ'); ok('২২' in g.locator('.hfn strong').first.inner_text(),n+'মোট পাতা '+g.locator('.hfn strong').first.inner_text()); k=g.locator('.hfr').count(); ok(k>=1,n+f'মনজিল এলো {k}'); S('today'); g.locator('.hfr >> text=আটকেছি').first.click(); W(300); ok(g.locator('.hfr').count()==k-1 or g.locator('.hfd').count()==1,n+'দেখা হলে তালিকা থেকে সরে')
      # খতম
      g.click('.tlang >> text=খতম'); g.click('.khs >> text=৩০ দিন'); g.wait_for_selector('.khb'); ok('পাতা ১ থেকে ২১' in g.inner_text('.hfb'),n+'আজ পাতা ১-২১'); S('khatm'); g.click('text=পড়া শুরু'); g.wait_for_selector('.mp'); W(400); g.pan(); W(200); ok('পড়লাম' in g.inner_text('.mkb'),n+'পড়লাম বোতাম'); g.click('.mkb'); W(700); ok(g.get_attribute('.mp','data-p')=='2',n+'পরের পাতা নিজে'); g.click('.mkb'); W(500); g.click('#tilawat [aria-label="বন্ধ"]') if g.locator('#tilawat [aria-label="বন্ধ"]').count() else g.go_back(); W(500); g.click('.hfc:not(.avc)'); W(400); 
      if g.locator('.khb').count()==0: g.click('.tlang >> text=খতম')
      ok('পাতা ৩ থেকে ২১' in g.inner_text('.hfb'),n+'হিসাব এগোল'); g.reload(); g.wait_for_selector('.row'); W(500); g.click('#dock [data-k="2"]' if mob else '#side >> text=কুরআন'); g.click('.hfc:not(.avc)'); W(400); g.click('.tlang >> text=খতম'); ok('পাতা ৩ থেকে ২১' in g.inner_text('.hfb'),n+'মনে থাকে'); g.keyboard.press('Escape'); W(300)
      # তাফসির
      g.click('.mkit'); g.wait_for_selector('.mp'); W(400); e=g.locator('.mp .tw').nth(1); x=e.bounding_box(); g.mouse.move(x['x']+5,x['y']+5); g.mouse.down(); W(650); g.mouse.up(); g.wait_for_selector('.mean'); g.click('.mean >> text=তাফসির'); g.wait_for_selector('.tft p:not(.dim)'); ttl=g.inner_text('.dlg.full h2'); D=json.load(open('static/tf/mk/2.json')) if 'বাকারা' in ttl else json.load(open('static/tf/mk/1.json')); body=lambda:''.join(g.locator('.tft').inner_text().split()); ok(any(''.join(z.split())==body() for z in D),n+'মুখতাসার হুবহু: '+ttl); S('tafsir')
      
      for k,tx in (('ik','ইবনে কাসীর'),('ab','আহসানুল বায়ান'),('fm','ফাতহুল মাজীদ')):
        g.click(f'.tfk >> text={tx}'); g.wait_for_selector(f'.tf-{k} p:not(.dim)'); W(200); T=g.inner_text('.tft'); ok(f'{k} ' in T and '{বন্ধনী} "উদ্ধৃতি" \\ শেষ' in T and '<' not in T and g.locator('.tft .tfar').count()==1 and g.locator('.tft [class="arabic uthmani"]').count()==0 and 'Quran Foundation' in g.inner_text('.tfs'),n+tx+': '+T[:40].replace('\n',' ')); ok(g.locator('.tfm').is_visible()==(k!='ab'),n+'একসঙ্গে কয় আয়াত তা লেখা'); ok(g.evaluate("document.querySelector('.dlg.full .dbody').scrollWidth<=innerWidth"),n+'উপচায় না')
      g.click('.tfk >> text=যাকারিয়া'); W(600); ok('QuranEnc.com, সংস্করণ 1.1.1' in g.inner_text('.tfs'),n+'উৎস ও ভার্সন লেখা'); S('zak'); g.click('.tfx'); W(500); ok(g.inner_text('.dlg.full h2')!=ttl,n+'পরের আয়াত '+g.inner_text('.dlg.full h2')); g.keyboard.press('Escape'); W(200); ok(g.locator('.mp').count()==1,n+'মুসহাফেই ফেরে')
      g.pan(); W(200); u=g.evaluate('history.length'); g.go_back(); W(400); ok(g.locator('.mus.pan').count()==0 and g.locator('.mp').count()==1,n+'পেছনের বোতাম আগে ঘর বন্ধ করে'); g.pan(); W(200); g.keyboard.press('Escape'); W(300); ok(g.locator('.mus.pan').count()==0 and g.locator('.mp').count()==1,n+'Escape-ও'); g.click('.tfo'); g.wait_for_selector('.tfk'); W(300); ok('আয়াত' in g.inner_text('.dlg.full h2'),n+'ঘর থেকে তাফসির'); g.keyboard.press('Escape'); W(300); g.go_back(); W(500); ok(g.locator('.mp').count()==0,n+'তারপর পেছনে গেলে কুরআন বন্ধ'); c.close()
    b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:4])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
