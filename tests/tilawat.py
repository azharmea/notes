# আয়াতে চাপ, শোনা, মশক, হিফজ; কম্পিউটার ও ফোনে। আওয়াজ নকল (tests/serve.mjs)
import subprocess,time,sys,json
from playwright.sync_api import sync_playwright
bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=user-gesture-required'])
    for phone in (0,1):
        c=b.new_context(**({'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True} if phone else {'viewport':{'width':1280,'height':860}})); q=c.new_page(); req=[]
        q.on('pageerror',lambda e:errs.append(str(e))); q.on('console',lambda m:errs.append(m.text) if m.type=='error' and '404' not in m.text else None); q.on('request',lambda r:req.append(r.url.split('/tilawat/')[-1]) if '/tilawat/' in r.url else None)
        n='ফোন: ' if phone else 'কম্পিউটার: '; tap=(lambda s:q.tap(s)) if phone else (lambda s:q.click(s))
        q.goto('http://localhost:8123/'); q.wait_for_selector('.row'); q.click('#new'); q.wait_for_selector('#title:focus'); q.keyboard.type('হিফজ'); q.click('.ayb1'); q.fill('#ayq','বাকারা ২৫৫'); q.wait_for_timeout(600); q.click('.ay .main >> nth=0'); q.wait_for_timeout(500); ok('আয়াতে চাপ দিলে' in q.inner_text('#toasts'),n+'প্রথমবার জানিয়ে দেয়')
        q.click('.ayb1'); q.fill('#ayq','ইখলাস ১'); q.wait_for_timeout(500); q.click('.ay .plain >> nth=0'); q.click('.ay .plain >> nth=0'); q.click('.ay .main >> nth=0'); q.wait_for_timeout(600); doc=q.inner_text('.prose'); q.evaluate('document.activeElement.blur()')
        q.locator('.prose blockquote').first.scroll_into_view_if_needed(); tap('.prose blockquote >> nth=0'); q.wait_for_selector('#tilawat'); ok('বাকারা, আয়াত ২৫৫' in q.inner_text('#tilawat header') and not req,n+'আয়াতে চাপ দিলে পাতা ওঠে, নিজে থেকে বাজে না')
        if phone: ok(not q.evaluate("document.activeElement.closest('.prose')"),n+'কীবোর্ড ওঠে না')
        q.click('.tchip'); q.click('.tplay'); q.wait_for_timeout(350); ok(req[:1]==['husary/002255.mp3'],n+'সঠিক আয়াতের আওয়াজ '+str(req)); q.wait_for_timeout(1200); ok(q.get_attribute('.tplay','aria-label')=='চালাও',n+'শেষে থামে')
        ok(q.locator('#ti-q optgroup').count()==4 and q.locator('#ti-q optgroup option').count()>=40 and q.locator('#ti-q option').first.get_attribute('value')=='muallim',n+'৪ ভাগে সব কারি, মশকের আগে'); q.select_option('#ti-q','afasy'); q.select_option('#ti-n','3'); q.click('.tplay'); q.wait_for_timeout(300); s=q.inner_text('.tsay'); ok(s=='১/৩' and 'afasy/002255.mp3' in req,n+'কারি ও বারবার '+s); q.wait_for_timeout(1300); ok(q.inner_text('.tsay') in('২/৩','৩/৩'),n+'দ্বিতীয়বার বাজে'); q.click('.tplay'); q.wait_for_timeout(200); ok(q.get_attribute('.tplay','aria-label')=='চালাও',n+'থামানো যায়'); q.select_option('#ti-n','1')
        q.screenshot(path=f'/tmp/s/t{phone}a.png'); q.click('[data-m=hifz]'); W=q.locator('.tw').count(); ok(W>40 and q.locator('.tw.hid').count()==W,n+f'হিফজে সব ঢাকে ({W} শব্দ)'); tap('.tw >> nth=3'); q.wait_for_timeout(100); ok(q.locator('.tw.hid').count()==W-1 and not q.evaluate("document.querySelectorAll('.tw')[3].classList.contains('hid')"),n+'আঙুল দিলে একটি শব্দ দেখা যায়'); tap('.tw >> nth=3'); q.wait_for_timeout(100); ok(q.locator('.tw.hid').count()==W,n+'আবার দিলে ঢাকে')
        q.click('text=প্রথম শব্দ রাখো'); ok(q.locator('.tw.hid').count()==W-1,n+'প্রথম শব্দ থাকে'); q.click('text=সব দেখাও'); 
        B=[q.locator(f'.tw >> nth={i}').bounding_box() for i in (0,2)]
        if not phone: q.mouse.move(B[0]['x']+B[0]['width']/2,B[0]['y']+30); q.mouse.down(); q.mouse.move(B[1]['x']+4,B[1]['y']+30,steps=14); q.mouse.up(); ok(q.locator('.tw.hid').count()==3,n+f"টেনে নিলে একসাথে মোছে ({q.locator('.tw.hid').count()})")
        q.screenshot(path=f'/tmp/s/t{phone}b.png')
        q.click('#tilawat header .ib'); ok(q.locator('#tilawat').count()==0 and q.inner_text('.prose')==doc,n+'নোটের লেখা অক্ষত'); q.locator('.prose blockquote').nth(1).scroll_into_view_if_needed(); tap('.prose blockquote >> nth=1'); q.wait_for_selector('.tprev'); k=q.locator('.ta').count(); req.clear(); q.click('.tchip'); q.select_option('#ti-q','husary'); q.click('.tplay'); q.wait_for_timeout(2600); ok(k==3 and req==['husary/112001.mp3','husary/112002.mp3','husary/112003.mp3'],n+'কয়েক আয়াত পরপর বাজে '+str(req))
        q.click('.tchip'); q.screenshot(path=f'/tmp/s/t{phone}d.png'); req.clear(); q.click('.ta >> nth=1'); q.wait_for_timeout(350); q.screenshot(path=f'/tmp/s/t{phone}e.png'); ok(q.locator('.ta.on').count()==1 and '﴿٢﴾' in q.inner_text('.ta.on'),n+'আয়াতে চাপ দিলে সেখান থেকে বাজে'); q.click('.tplay'); q.wait_for_timeout(100); q.click('.tplay') if q.get_attribute('.tplay','aria-label')!='চালাও' and False else None; q.click('[data-m=hear]')
        q.click('[data-m=mashq]'); q.click('.tplay') if q.get_attribute('.tplay','aria-label')=='চালাও' else None; q.wait_for_timeout(900); ok(q.inner_text('.tsay')=='এবার আপনি পড়ুন',n+'মশকে পড়ার সময় দেয়'); q.screenshot(path=f'/tmp/s/t{phone}c.png'); ok(q.evaluate('document.documentElement.scrollWidth')<=(390 if phone else 1280),n+'উপচায় না')
        r0=len(req); c.set_offline(True); q.click('[data-m=hear]'); q.click('.tplay') if q.get_attribute('.tplay','aria-label')=='চালাও' else None; q.wait_for_timeout(500); ok('নেই' not in q.inner_text('.tsay') and len(req)==r0,n+'শোনা আয়াত নেট ছাড়াও বাজে'); q.wait_for_timeout(2500); q.click('.tchip'); q.select_option('#ti-q','basit'); q.click('.tplay'); q.wait_for_timeout(600); ok('নেট লাগবে' in q.inner_text('.tsay'),n+'না থাকলে বুঝিয়ে বলে'); c.set_offline(False)
        if phone: q.go_back(); q.wait_for_timeout(500); ok(q.locator('#tilawat').count()==0 and q.locator('#prose .prose').is_visible(),n+'পেছনে চাপলে আগে তিলাওয়াত বন্ধ হয়, নোট থাকে'); q.locator('.prose blockquote').nth(1).scroll_into_view_if_needed(); q.tap('.prose blockquote >> nth=1'); q.wait_for_selector('#tilawat'); q.mouse.click(195,30); q.wait_for_timeout(200); ok(q.locator('#tilawat').count()==0,n+'বাইরে চাপলে বন্ধ'); q.go_back(); q.wait_for_timeout(600); ok(q.locator('.row').first.is_visible(),n+'তারপর নোট বন্ধ')
        else:
            q.keyboard.press('Escape'); ok(q.locator('#tilawat').count()==0,n+'Escape'); q.click('.row >> text=ইলম দফতরে স্বাগতম'); q.wait_for_timeout(500); q.click('.prose blockquote') if q.locator('.prose blockquote').count() else None; q.wait_for_timeout(500); ok(q.locator('#tilawat').count()==0,n+'আংশিক আয়াতে আন্দাজে কিছু বাজে না')
        c.close()
    b.close()
    # সব আয়াত নিজের জায়গাতেই মেলে কি না
finally: srv.kill()
ok(not [e for e in errs if 'ERR_INTERNET' not in e],'কনসোল পরিষ্কার '+' | '.join(errs[:3])); print('FAILED',bad); sys.exit(1 if bad else 0)
