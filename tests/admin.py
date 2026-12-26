import json,time,sqlite3,glob,re,subprocess,os,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def db(q,*a):
    for f in glob.glob('.wrangler/test/**/*.sqlite',recursive=True):
        c=sqlite3.connect(f)
        try: r=c.execute(q,a).fetchall(); c.commit(); return r
        except sqlite3.OperationalError: pass
        finally: c.close()
def code(to): return re.search(r'\d{6}',json.loads(db('SELECT v FROM settings WHERE k=?','mail:'+to)[0][0])['subject']).group()
IDB="""([s])=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const a=q.result.transaction(s).objectStore(s).getAll();a.onsuccess=()=>{q.result.close();r(a.result.map(x=>JSON.parse(JSON.stringify(x))))}}})"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(mobile=False):
        c=b.new_context(**({'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True,'user_agent':'Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile'} if mobile else {'viewport':{'width':1440,'height':860}})); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_INTERNET' not in m.text else None); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(500); return c,g
    rt=lambda g:[x.strip() for x in g.locator('.row strong').all_inner_texts()]
    def until(f,s=14):
        t=time.time()
        while time.time()-t<s:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.2)
        return False
    def new(g,t,b): g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type(t); g.keyboard.press('Enter'); g.keyboard.type(b); g.wait_for_timeout(600)
    def login(g,u,pw):
        g.click('.who'); g.wait_for_selector('dialog input'); g.locator('dialog input').nth(0).fill(u); g.locator('dialog input').nth(1).fill(pw); g.click('dialog .acts .main'); g.wait_for_timeout(900)
    # মালিকের আসল ঘটনা: কম্পিউটারে যাচাই ছাড়া অ্যাকাউন্ট, পাসওয়ার্ড ভুলে গেছে, ফোনে /admin
    A='/admin'; pc=dev()[1]; pc.goto(U); pc.wait_for_selector('.row'); pc.click('.who'); pc.wait_for_selector('dialog input'); pc.click('text=নতুন খুলুন'); pc.wait_for_timeout(500)
    for i,v in enumerate(('malik.1','bhulegesi1','boss@test.dev')): pc.locator('dialog input').nth(i).fill(v)
    pc.click('dialog .acts .main'); pc.wait_for_timeout(1500); pc.keyboard.press('Escape'); pc.wait_for_timeout(400); new(pc,'দোকানের হিসাব','লেখা'); pc.wait_for_timeout(5000)
    db('DELETE FROM limits'); ph=dev(True)[1]; ph.goto(U+'admin'); ph.wait_for_selector('dialog input'); ok('অ্যাডমিন লগইন' in ph.inner_text('dialog') and '?' not in ph.url,'/admin চাপলে লগইনের পর্দা'); ph.screenshot(path='/tmp/s/a1.png')
    ph.click('dialog button:text-is("ভুলে গেছি")'); ph.wait_for_timeout(500); ph.locator('dialog input').first.fill('boss@test.dev'); ph.click('dialog .acts .main'); ph.wait_for_timeout(1500)
    ph.locator('dialog input').nth(0).fill(code('boss@test.dev')); ph.locator('dialog input').nth(1).fill('notunpass1'); ph.click('dialog .acts .main'); ph.wait_for_timeout(2500); ph.screenshot(path='/tmp/s/a2.png'); print('   ',repr(ph.inner_text('dialog') if ph.locator('dialog').count() else 'no dialog')[:500], db('SELECT username,email,email_ok,used FROM users'))
    ok(until(lambda:'প্ল্যান ও পেমেন্ট নম্বর' in ph.inner_text('dialog')),'কোড আর নতুন পাসওয়ার্ড দিলেই অ্যাডমিন পাতা খোলে'); ph.screenshot(path='/tmp/s/a2.png'); ph.keyboard.press('Escape'); ok(until(lambda:'দোকানের হিসাব' in rt(ph)),'কম্পিউটারের নোট ফোনে আসে')
    # সবাইকে খবর: অ্যাডমিন লেখেন, অন্য মানুষ অ্যাপ খুলে উপরে দেখে, দেখলে আর আসে না
    lok=dev(True)[1]; lok.goto(U); lok.wait_for_selector('.row'); lok.wait_for_timeout(1200); ph.goto(U+'admin'); ph.wait_for_selector('#kh-tbn'); ph.click('#kh-go'); ok('দুটোই' in ph.inner_text('.khpub .err'),'ফাঁকা খবর যায় না'); ph.fill('#kh-tbn','আয়াতের কার্ড এসেছে'); ph.fill('#kh-bbn','যেকোনো আয়াতে শেয়ার চাপুন।'); ok('আয়াতের কার্ড' in ph.inner_text('.kprev'),'ফোনে যেমন দেখাবে তার নমুনা'); ph.locator('.khpub').screenshot(path='/tmp/s/khs.png'); ph.click('#kh-go'); ph.wait_for_timeout(400); ok(not db('SELECT * FROM khobor'),'সম্মতির আগে যায় না'); ph.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:'পাঠানো হয়েছে' in ph.inner_text('.khpub .sy') and ph.locator('.olds .pay').count()==1),'পাঠানো হলো')
    lok.reload(); ok(until(lambda:'আয়াতের কার্ড এসেছে' in lok.inner_text('.kcard')),'অন্যের অ্যাপে খবর আসে'); lok.screenshot(path='/tmp/s/khlok.png'); lok.click('.kcard button'); ok(until(lambda:lok.locator('.kcard').count()==0),'দেখেছি চাপলে সরে '+str(lok.locator('.kcard').all_inner_texts())); lok.reload(); lok.wait_for_selector('.row'); lok.wait_for_timeout(1500); ok('আয়াতের কার্ড' not in lok.inner_text('#list'),'আবার আসে না'); lok.click('[aria-label="মেনু"]'); lok.wait_for_timeout(400); lok.click('#side >> text=খবর'); ok(until(lambda:'যেকোনো আয়াতে' in lok.inner_text('.klist')),'মেনুতে পুরনো খবর থাকে')
    notun=dev(True)[1]; notun.goto(U); notun.wait_for_selector('.row'); notun.wait_for_timeout(1500); ok(notun.locator('.kcard').count()==0,'নতুন মানুষকে পুরনো খবর দেখায় না'); ph.keyboard.press('Escape')
    # একজনের আলাদা সীমা
    ph.goto(U+'admin'); ph.wait_for_selector('.devs button'); ph.locator('.devs button',has_text='সীমা').first.click(); ph.wait_for_selector('dialog input[inputmode=numeric]'); ph.fill('dialog input[inputmode=numeric]','৫০০'); ph.screenshot(path='/tmp/s/room.png'); ph.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:'৫০০ MB (আলাদা সীমা)' in ph.inner_text('.devs')),'আলাদা সীমা বসে ও দেখায়'); ok(db("SELECT room FROM users WHERE username='malik.1'")[0][0]==500,'সার্ভারে সীমা ৫০০')
    new(pc,'লগআউটের পরের লেখা','হারাবে না'); pc.wait_for_timeout(4000); ok('দোকানের হিসাব' in rt(pc) and 'লগআউটের পরের লেখা' in rt(pc),'কম্পিউটারে নোট মোছে না')
    pc.goto(U+'admin'); pc.wait_for_selector('dialog input'); pc.locator('dialog input').nth(0).fill('boss@test.dev'); pc.locator('dialog input').nth(1).fill('notunpass1'); pc.click('dialog .acts .main'); ok(until(lambda:'প্ল্যান ও পেমেন্ট নম্বর' in pc.inner_text('dialog')),'কম্পিউটারেও নতুন পাসওয়ার্ডে সোজা অ্যাডমিন'); pc.keyboard.press('Escape')
    ph.goto(U+'admin'); ok(until(lambda:'প্ল্যান ও পেমেন্ট নম্বর' in ph.inner_text('dialog')),'লগইন থাকলে কিছু চায় না'); ph.keyboard.press('Escape'); ok(until(lambda:'লগআউটের পরের লেখা' in rt(ph)),'বের হয়ে থাকার সময়ের লেখাও মেলে')
    # লগইন আছে, যাচাই নেই
    db("UPDATE users SET email_ok=0"); db('DELETE FROM limits'); pc.goto(U+'admin'); pc.wait_for_selector('dialog input'); pc.wait_for_timeout(800); pc.locator('dialog input').first.fill(code('boss@test.dev')); pc.click('dialog .acts .main'); ok(until(lambda:'প্ল্যান ও পেমেন্ট নম্বর' in pc.inner_text('dialog')),'যাচাই না থাকলে সরাসরি কোড চায়, তারপর অ্যাডমিন')
    # সাধারণ লোক
    x=dev()[1]; x.goto(U); x.wait_for_selector('.row'); x.click('.who'); x.wait_for_selector('dialog input'); x.click('text=নতুন খুলুন'); x.wait_for_timeout(500); x.locator('dialog input').nth(0).fill('onnolok'); x.locator('dialog input').nth(1).fill('onno12345'); x.click('dialog .acts .main'); x.wait_for_timeout(1500); x.goto(U+'admin'); ok(until(lambda:'অ্যাডমিন অ্যাকাউন্ট নয়' in x.inner_text('dialog')) and 'পেমেন্ট নম্বর' not in x.inner_text('body'),'অন্য কেউ অ্যাডমিন পাতা পায় না')
    b.close()
print('ERR',errs[:4]); print('FAILED',bad); raise SystemExit(1 if bad else 0)
