# ফোনের শুরুর পাতা: সাজ, নিচের সারি, নড়াচড়া, আয়াতের শব্দ অক্ষত থাকে কি না
import subprocess,time,os,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]; os.makedirs('/tmp/s',exist_ok=True)
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,hh,dark in ((412,750,0),(360,600,1)):
        n=f'{w}: '; c=b.new_context(viewport={'width':w,'height':hh},device_scale_factor=2,has_touch=True,is_mobile=True,color_scheme='dark' if dark else 'light'); c.add_init_script("window.__chokh=1"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
        g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(260); g.screenshot(path=f'/tmp/s/home{w}-anim.png'); g.wait_for_timeout(1100); g.screenshot(path=f'/tmp/s/home{w}-0.png')
        back=lambda:(g.go_back(),g.wait_for_timeout(450))
        for q in ('2:55-57','2:255','112:1-4'):
            g.click('#new'); g.wait_for_selector('#title:focus'); g.click(':is(.ayb1,.q-ay):visible'); g.fill('#ayq',q); g.wait_for_timeout(700); g.click('.ay .main >> nth=0'); g.wait_for_timeout(700); back()
        g.click('.mq.q-tpl'); g.click('[data-t=dars]'); g.wait_for_selector('#title'); g.wait_for_timeout(700); ok('দরস' in g.input_value('#title'),n+'এক চাপে দরসের খাতা'); g.click('.dotb'); g.click('.menu >> text=ট্যাগ'); g.locator('#tagin').fill('হাদিস'); g.keyboard.press('Enter'); g.wait_for_timeout(600); back(); g.wait_for_timeout(900)
        g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('মাল'); g.keyboard.press('Enter')
        for x in ('সেলসম্যান: Mokbul vai','কোম্পানি ও ফোন:','পণ্য kinder 3*5=','পণ্য','পণ্য','আগের বাকি','বাকি থাকল='): g.keyboard.type(x); g.keyboard.press('Enter')
        g.wait_for_timeout(700); back(); g.wait_for_timeout(700); r=g.locator('.row:has-text("মাল")').first; x=r.locator('.rx').inner_text(); ok('Mokbul vai' in x and 'kinder' in x and 'কোম্পানি' not in x and x.count('পণ্য')==1,n+'সারাংশে শুধু ভরা লাইন: '+x)
        ok(g.evaluate("[...document.querySelectorAll('.row:not(.cover)')].every(r=>{const s=innerWidth<760,t=r.querySelector(s?'.rt':'.rm').getBoundingClientRect(),x=r.querySelector('.rx').getBoundingClientRect();return r.offsetHeight<(s?72:150)&&(!x.width||Math.abs(x.left-t.left)<1.5)})"),n+'সব লেখা এক কিনারায়, সারি ছোট')
        ok(g.evaluate('document.documentElement.scrollWidth')<=w,n+'আড়াআড়ি উপচায় না'); g.screenshot(path=f'/tmp/s/home{w}-1.png')
        full=re.sub(r'\s+',' ',g.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const a=q.result.transaction('notes').objectStore('notes').getAll();a.onsuccess=()=>{q.result.close();r(a.result.map(x=>x.text).join(' '))}}})""")).split(' ')
        broken=[x for t in g.locator('.row .as[class], .row .rx').all_inner_texts() for x in t.replace('…','').split() if x not in full and '﴿'+x+'﴾' not in full]; ok(not broken,n+f'কার্ডে ভাঙা শব্দ নেই {broken[:4]}')
        d=g.locator('#dock').bounding_box(); l=g.locator('#list').bounding_box(); a=g.locator('#new').bounding_box(); ok(abs(l['y']+l['height']-d['y'])<1.5 and d['y']+d['height']<=hh+.5,n+'নিচের সারি তালিকা ঢাকে না'); ok(abs(a['x']+a['width']/2-w/2)<1,n+'নতুন নোটের বোতাম মাঝখানে')
        ok(all(x['height']>=44 for x in (e.bounding_box() for e in g.locator('#dock button,.mq,.mkit').all())),n+'চাপার জায়গা বড়')
        g.evaluate("document.querySelector('#list').scrollTop=260"); g.wait_for_timeout(500); g.screenshot(path=f'/tmp/s/home{w}-2.png'); ok(g.locator('.top').bounding_box()['height']<=70 and g.locator('#pane header').bounding_box()['height']<=70,n+'নামলেও উপরের সারি এক মাপে'); g.wait_for_timeout(300); s=g.evaluate("document.querySelector('#list').scrollTop"); ok(s>=min(200,g.evaluate("(e=>e.scrollHeight-e.clientHeight)(document.querySelector('#list'))")-2),n+f'তালিকা লাফায় না {s}')
        ok(g.locator('#new').is_visible() and g.locator('.sbtn').is_visible(),n+'খোঁজা ও নতুন নোট তখনও হাতের কাছে')
        g.evaluate("document.querySelector('#list').scrollTop=0"); g.wait_for_timeout(450); ok(g.locator('#pane header').bounding_box()['height']>60,n+'উপরে ফিরলে আবার পুরো')
        g.click('.mq.q-kitab'); g.wait_for_timeout(700); ok(g.locator('.row.cover').count()>=1 and g.inner_text('#ltitle')=='কিতাব',n+'কিতাব ভাগ'); g.click('#dock >> text=হিসাব'); g.wait_for_timeout(600); ok(g.locator('#list .hstab').count()==1 and g.locator('dialog').count()==0 and g.locator('#dock').get_attribute('data-at')=='1' and g.locator('.pk-new').first.bounding_box()['y']+g.locator('.pk-new').first.bounding_box()['height']<=g.locator('#new').bounding_box()['y']+1,n+'হিসাব পাতা, জানালা নয়'); g.click('#dock >> text=সেটিংস'); g.wait_for_timeout(600); ok(g.locator('#list > .sets').count()==1 and g.inner_text('#ltitle')=='সেটিংস' and g.locator('dialog').count()==0,n+'সেটিংস পাতা'); g.screenshot(path=f'/tmp/s/home{w}-3.png')
        g.click('.top [aria-label="মেনু"]'); g.wait_for_timeout(400); g.click('#side >> text=গোপন'); g.wait_for_timeout(600); ok(g.inner_text('#ltitle')=='গোপন' and g.locator('.none').count()==1,n+'গোপন ভাগ'); g.click('#dock >> text=নোট'); g.wait_for_timeout(600)
        g.click('.pill >> text=#হাদিস'); g.wait_for_timeout(500); ok(g.locator('.row').count()==1 and g.locator('.pill[aria-pressed=true]').inner_text()=='#হাদিস',n+'ট্যাগে চাপ'); g.click('.pill >> nth=0'); g.wait_for_timeout(500)
        g.click('.sbtn'); ok(g.evaluate("document.activeElement.id")=='q',n+'খোঁজায় চাপলেই লেখা যায়'); g.fill('#q','আয়াত'); g.wait_for_timeout(400); ok(g.locator('#dock').is_visible() and g.locator('.mtop').count()==0,n+'খোঁজার সময় শুধু ফল'); g.screenshot(path=f'/tmp/s/home{w}-4.png'); g.click('.sback'); g.wait_for_timeout(350); ok(g.locator('#q').is_hidden() and g.input_value('#q')=='' and g.locator('.mkit').is_visible(),n+'ফিরলে খোঁজা মুছে যায়'); g.wait_for_timeout(300)
        g.click('.mkit'); g.wait_for_selector('.mp'); g.wait_for_timeout(300); back(); ok(g.locator('.mp').count()==0 and g.locator('#list').is_visible(),n+'মুসহাফ খোলে ও ফেরে')
        g.click('#who button'); g.wait_for_timeout(500); ok(g.locator('dialog').count()==1,n+'অ্যাকাউন্ট'); g.keyboard.press('Escape'); g.wait_for_timeout(300)
        g.click('[aria-label="মেনু"]'); g.wait_for_timeout(500); g.screenshot(path=f'/tmp/s/home{w}-5.png'); T=g.inner_text('#side'); ok(all(x in T for x in ('নতুন নোট','খোঁজো','সব নোট','কিতাব','কুরআন','গোপন','টেমপ্লেট','ট্র্যাশ','ফোল্ডার','সাম্প্রতিক','সেটিংস','লগইন')) and all(e.bounding_box()['height']>=42 for e in g.locator('#side .nav').all()),n+'মেনুতে সব অপশন'); g.click('.drec .nav >> nth=0'); g.wait_for_selector('#title'); g.wait_for_timeout(400); ok(not g.evaluate("document.body.classList.contains('drawer')"),n+'সাম্প্রতিক নোট খোলে'); back(); g.click('[aria-label="মেনু"]'); g.wait_for_timeout(400); g.click('.setb:not(.who)'); g.click('.sets >> text=العربية'); g.wait_for_timeout(500); g.wait_for_timeout(700); g.screenshot(path=f'/tmp/s/home{w}-6.png'); ok(g.evaluate('document.documentElement.scrollWidth')<=w,n+'আরবিতেও উপচায় না'); c.close()
    c=b.new_context(viewport={'width':1280,'height':800}); g=c.new_page(); g.goto('http://localhost:8123/'); g.wait_for_selector('.unwan'); g.wait_for_timeout(900); ok(g.locator('#dock').is_hidden() and g.locator('.mtop').count()==0 and g.locator('#new').is_visible(),'বড় পর্দা আগের মতোই'); g.screenshot(path='/tmp/s/home-desk.png')
    ok(not errs,'কনসোলে ত্রুটি নেই '+str(errs[:3])); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
