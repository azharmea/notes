# ইলমের বাক্স: পাঠ লেখা, হাদিসের ঘর, পাঠানো, পড়ার পাতা, ঘণ্টার ট্যাব। tests/dev.sh চলা অবস্থায়
import json,re,glob,sqlite3
import time
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def until(f,s=12):
    t=time.time()
    while time.time()-t<s:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(.15)
    return False

def db(q,*a):
    for f in glob.glob('.wrangler/test/**/*.sqlite',recursive=True):
        c=sqlite3.connect(f)
        try: r=c.execute(q,a).fetchall(); c.commit(); return r
        except sqlite3.OperationalError: pass
        finally: c.close()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(u,mail,w=390):
        c=b.new_context(viewport={'width':w,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto(U); g.wait_for_selector('.row')
        g.evaluate("([u,m])=>fetch('/api/signup',{method:'POST',headers:{'content-type':'application/json','x-app':'1'},body:JSON.stringify({username:u,password:'sonar1234',email:m})}).then(r=>r.json())",[u,mail]); db('UPDATE users SET email_ok=1 WHERE email=?',mail); return g
    def page(g):
        g.goto(U+'admin'); g.wait_for_selector('dialog .sets',timeout=15000); g.wait_for_timeout(700)
    wide=lambda g:g.evaluate("[...document.querySelectorAll('dialog *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).map(e=>e.className+':'+e.textContent.slice(0,30)).slice(0,3)")

    api=lambda g,p,b=None:g.evaluate("([p,b])=>fetch('/api/'+p,b?{method:'POST',headers:{'content-type':'application/json','x-app':'1'},body:JSON.stringify(b)}:{}).then(r=>r.json())",[p,b])
    badge=lambda g:g.inner_text('#bell b')
    db('DELETE FROM limits'); a=dev('prodhan','boss@test.dev')
    anon=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True).new_page(); anon.on('pageerror',lambda e:errs.append(str(e))); anon.goto(U); anon.wait_for_selector('.row'); anon.wait_for_timeout(1200)
    shot=lambda g,n:g.screenshot(path=f'/tmp/il-{n}.png')
    # লেখা
    page(a); a.click('.hub [data-k=ilm]'); a.wait_for_timeout(500); shot(a,'desk'); a.click('.ilnew'); a.wait_for_selector('.ilgo'); a.wait_for_timeout(700); ok(a.locator('dialog[open]').count()==0,'"পাঠ লেখা শুরু" চাপলে পুরো পর্দার লেখার পাতা'); ok(a.locator('.bar').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),'বারে সব আঁটে'); shot(a,'write0')
    a.click('.ilgo'); a.wait_for_selector('.illist'); ok('শিরোনাম' in a.inner_text('.illist'),'খালি পাঠ পাঠানো যায় না, কারণ বলে'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    a.fill('#title','যিক্‌রের ফযীলত'); a.click('#prose .prose'); a.keyboard.insert_text('দুনিয়ার ব্যস্ততায় অন্তর শক্ত হয়ে যায়। যিক্‌র সেই অন্তরকে আবার নরম করে, আর বান্দাকে তার রবের কাছে নিয়ে যায়।'); a.keyboard.press('Enter')
    a.locator('.tq button').first.click(); a.wait_for_selector('.insg'); shot(a,'ins'); a.click('.insg .i-ayah'); a.wait_for_selector('#ayq'); a.fill('#ayq','2:152'); a.wait_for_selector('.ayx .main'); a.wait_for_timeout(500); a.locator('.ayx .main').first.click(); a.wait_for_selector('#prose .ayq')
    a.keyboard.press('Control+End'); a.locator('.tq button').first.click(); a.wait_for_selector('.insg'); a.click('.insg .i-hadis'); a.wait_for_selector('#hd-ar'); a.fill('#hd-tr','যে তার রবকে স্মরণ করে আর যে করে না, তাদের দৃষ্টান্ত জীবিত ও মৃতের মতো।'); a.click('.hdform .main'); a.wait_for_timeout(200); ok('উৎস' in a.inner_text('.hdform .err'),'কিতাবের নাম ছাড়া হাদিস বসে না')
    a.fill('#hd-ar','مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لَا يَذْكُرُ رَبَّهُ مَثَلُ الْحَيِّ وَالْمَيِّتِ'); a.fill('#hd-who','আবু মূসা আশআরী (রাঃ) থেকে বর্ণিত'); a.fill('#hd-book','সহীহ বুখারী'); a.fill('#hd-no','6407'); a.click('.hdform .seg button:nth-child(2)'); shot(a,'hadis'); a.click('.hdform .main'); a.wait_for_selector('#prose .hdq'); ok(a.get_attribute('#prose .hdq','data-ref')=='সহীহ বুখারী, হাদিস ৬৪০৭, সহীহ','হাদিসের ঘর উৎসসহ বসে '+str(a.get_attribute('#prose .hdq','data-ref')))
    a.keyboard.press('Control+End'); a.wait_for_timeout(500); a.keyboard.type('## '); a.keyboard.insert_text('কীভাবে শুরু করবেন'); a.keyboard.press('Enter'); a.keyboard.insert_text('ফজরের পর দশ মিনিট রাখুন। প্রথমে অল্প, কিন্তু প্রতিদিন। '*6); a.wait_for_timeout(1500); a.evaluate("document.activeElement.blur();document.querySelector('#scroll').scrollTop=0"); a.wait_for_timeout(500); shot(a,'write1')
    # উৎস ছাড়া উদ্ধৃতি আটকায়
    n0=a.evaluate("document.querySelectorAll('#prose blockquote').length"); ok(n0==2,'একটি আয়াত ও একটি হাদিসের ঘর')
    a.click('.ilgo'); a.wait_for_selector('#il-ex'); a.wait_for_timeout(400); ok(a.input_value('#il-ex').startswith('দুনিয়ার ব্যস্ততায়'),'নোটিফিকেশনের লেখা নিজে বসে'); ok(not wide(a),'পাঠানোর পাতায় কিছু বাইরে যায় না'); shot(a,'send')
    a.click('.ilpv'); a.wait_for_selector('#reader.lesson'); a.wait_for_timeout(900); ok('শুধু আপনার' in a.inner_text('.ilpeek'),'পাঠানোর আগে পুরো পাতা দেখা যায়'); a.keyboard.press('Escape'); a.wait_for_selector('#il-ex'); ok(True,'দেখা শেষে আবার পাঠানোর পাতায় ফেরে')
    a.click('.ilsend .seg button:nth-child(2)'); a.wait_for_timeout(200); ok(a.locator('#il-due').is_visible() and 'বেঁধে' in a.inner_text('#il-go'),'সময় বাঁধার ঘর'); shot(a,'due'); a.click('.ilsend .seg button:nth-child(1)')
    a.click('#il-go'); a.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:a.locator('.ilgo').inner_text().strip()=='সংশোধন'),'পাঠানোর পর বোতামটি "সংশোধন" হয়')
    ok(until(lambda:len(api(anon,'ilm')['list'])==1),'পাঠ সবার তালিকায়')
    # পাঠক
    anon.reload(); anon.wait_for_selector('.kilm',timeout=15000); anon.wait_for_timeout(600); shot(anon,'home'); ok(badge(anon)=='১','ঘণ্টায় ১'); anon.click('#bell'); anon.wait_for_selector('.ghilm'); anon.wait_for_timeout(500); shot(anon,'bell'); anon.click('.ghseg button:nth-child(2)'); anon.wait_for_timeout(700); ok(anon.locator('.ghilm').count()==1 and 'মিনিটের' in anon.inner_text('.ghilm'),'ইলম ট্যাবে পাঠ, কত মিনিটের তাসহ'); ok(not wide(anon),'চারটি ট্যাব আঁটে'); shot(anon,'tab')
    anon.click('.ghilm'); anon.wait_for_selector('#reader.lesson'); anon.wait_for_timeout(1200); shot(anon,'read'); ok(anon.locator('#reader .ayq').count()==1 and anon.locator('#reader .hdq').count()==1 and anon.inner_text('.ilhead h1')=='যিক্‌রের ফযীলত','পাঠের পাতায় শিরোনাম, আয়াত ও হাদিসের ঘর')
    f0=anon.evaluate("getComputedStyle(document.querySelector('#reader .prose')).fontSize"); anon.click('.rda.big'); anon.wait_for_timeout(200); ok(anon.evaluate("getComputedStyle(document.querySelector('#reader .prose')).fontSize")!=f0,'অক্ষর বড় হয়'); anon.click('.rda:not(.big)')
    anon.evaluate("document.querySelector('.rdscr').scrollTop=600"); anon.wait_for_timeout(500); shot(anon,'read2'); anon.evaluate("document.querySelector('.rdscr').scrollTop=99999"); anon.wait_for_timeout(500); shot(anon,'read3'); anon.evaluate("document.querySelector('.rdscr').scrollTop=0;document.querySelector('.rdt[data-t=dark]').click()"); anon.wait_for_timeout(500); shot(anon,'dark'); anon.evaluate("document.querySelector('.rdscr').scrollTop=600"); anon.wait_for_timeout(500); shot(anon,'dark2'); anon.evaluate("document.querySelector('.rdt[data-t=white]').click()")
    anon.evaluate("document.querySelector('.ilend .main').click()"); ok(until(lambda:'রাখা হয়েছে' in anon.inner_text('.ilend .main')),'নিজের নোটে রাখা যায়, লগইন ছাড়াই'); anon.keyboard.press('Escape'); ok(until(lambda:'যিক্‌রের ফযীলত' in anon.inner_text('#list')),'নোটের তালিকায় পাঠটি')
    # লিঙ্ক দিয়ে, নেট ছাড়া
    i=api(anon,'ilm')['list'][0]['id']; anon.goto(U+f'ilm-{i}'); anon.wait_for_selector('#reader.lesson',timeout=15000); ok(True,'WhatsApp-এর লিঙ্কে সোজা পাঠ খোলে'); anon.wait_for_timeout(500); anon.go_back(); ok(until(lambda:anon.locator('#reader').count()==0),'ফোনের পেছনের বোতামে পাঠ বন্ধ')
    anon.goto(U+'ilm-999'); ok(until(lambda:'নেই' in anon.inner_text('#toasts')),'না থাকা পাঠের কথা বলে'); 
    # সংশোধন
    a.click('#prose .prose p >> nth=0'); a.keyboard.press('End'); a.keyboard.insert_text(' নতুন কথা।'); a.wait_for_timeout(1200); a.evaluate('document.activeElement.blur()'); a.wait_for_timeout(300); a.click('.ilgo'); a.wait_for_selector('#il-go'); ok('সংশোধন' in a.inner_text('#il-go') and a.locator('.ilsend .seg').count()==0,'সংশোধনে নতুন ডাকের কথা নেই'); a.click('#il-go'); ok(until(lambda:'নতুন কথা' in json.dumps(api(anon,f'ilm/one?id={i}'),ensure_ascii=False)),'সংশোধন প্রকাশ হয়')
    page(a); a.click('.hub [data-k=ilm]'); a.wait_for_selector('.ildesk .pay'); a.wait_for_timeout(300); shot(a,'desk2'); ok('সংশোধিত' in a.inner_text('.ildesk'),'অ্যাডমিনের তালিকায় পাঠ'); a.locator('.ildesk .pay .main').first.click(); a.wait_for_selector('.ilgo'); ok(a.input_value('#title')=='যিক্‌রের ফযীলত' and db("SELECT COUNT(*) FROM items WHERE kind='note' AND gone=0")[0][0]<=3,'সংশোধনে আগের নোটটিই খোলে, নতুন কপি হয় না')
    # সরু ফোন, আরবি, ইংরেজি, কম্পিউটার
    for w,l in ((320,'bn'),(390,'ar'),(1280,'en')):
        c=b.new_context(viewport={'width':w,'height':844},device_scale_factor=1.5,locale='ar' if l=='ar' else 'en'); q=c.new_page(); q.on('pageerror',lambda e:errs.append(str(e))); q.goto(U); q.wait_for_selector('.row'); q.wait_for_timeout(500)
        if l!='bn': q.evaluate("async l=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const t=d.transaction('kv','readwrite');const g=t.objectStore('kv').get('prefs');g.onsuccess=()=>t.objectStore('kv').put({...g.result,lang:l},'prefs');await new Promise(k=>t.oncomplete=k)}",l)
        q.goto(U+f'ilm-{i}'); q.wait_for_selector('#reader.lesson'); q.wait_for_timeout(900); shot(q,f'w{w}'); ok(q.evaluate("(()=>{const s=document.querySelector('.rdscr');return s.scrollWidth<=s.clientWidth+1&&document.querySelector('.rdh').scrollWidth<=innerWidth})()"),f'{w} চওড়ায় ({l}) কিছু কাটে না'); q.evaluate("document.querySelector('.rdscr').scrollTop=500"); q.wait_for_timeout(400); shot(q,f'w{w}b')
        q.keyboard.press('Escape'); q.wait_for_timeout(400); q.click('#bell'); q.wait_for_timeout(600); ok(not wide(q),f'ঘণ্টা {w} চওড়ায় আঁটে'); shot(q,f'b{w}')
    ok(not errs,'কোনো JS ভুল নেই '+str(errs[:2])); b.close()
print('RESULT',len(bad)); raise SystemExit(bool(bad))
