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
    c1,a=dev(); new(a,'লগইনের আগের নোট','এই লেখা অ্যাকাউন্ট খোলার আগের')
    a.set_input_files('.tools input[type=file]','static/icon-512.png'); a.wait_for_timeout(900)
    a.click('.who'); a.wait_for_selector('dialog .google'); a.screenshot(path='/tmp/s/L1.png'); a.click('dialog .wide2'); f=a.locator('dialog input'); f.nth(0).fill('Umar_Test'); f.nth(1).fill('sonar1234'); f.nth(2).fill('u@test.dev'); a.screenshot(path='/tmp/s/L2.png'); a.click('dialog .acts .main')
    a.wait_for_selector('dialog input[inputmode=numeric]'); a.fill('dialog input',''.join(chr(0x9e6+int(x)) for x in code('u@test.dev'))); a.click('dialog .acts .main'); a.wait_for_timeout(600)
    ok(until(lambda:'সিঙ্ক হয়েছে' in a.inner_text('.who')),'signup, verify with Bangla digits, synced')
    c2,g=dev(); login(g,'umar_test','sonar1234'); ok(until(lambda:'লগইনের আগের নোট' in rt(g)),'old local notes reach device 2')
    g.click('.row >> text=লগইনের আগের নোট'); ok(until(lambda:g.locator('.prose img').evaluate('e=>e.naturalWidth')==512),'image reaches device 2')
    # হিফজের হিসাব দুই ডিভাইসে মেলে, কিছু চাপা পড়ে না
    def hf(x,j):
        x.click('#side >> text=কুরআন'); x.wait_for_selector('.hfc:not(.avc)'); x.click('.hfc:not(.avc)'); x.wait_for_selector('.hfm'); x.locator('.hfm button').nth(j).click(); x.click('.opts >> text=পুরো পারা মুখস্থ আছে'); x.wait_for_timeout(500); x.keyboard.press('Escape')
    fl=lambda x,j:'100%' in (x.locator('.hfm button').nth(j).get_attribute('style') or '')
    a.click('#side >> text=কুরআন'); a.wait_for_selector('.hfc:not(.avc)'); a.click('.hfc:not(.avc)'); a.wait_for_selector('.hfm'); a.keyboard.press('Escape'); c1.set_offline(True); hf(a,0); hf(g,29); g.wait_for_timeout(2500); c1.set_offline(False); a.evaluate("dispatchEvent(new Event('online'))"); a.click('.hfc:not(.avc)'); g.click('.hfc:not(.avc)'); ok(until(lambda:fl(a,0) and fl(a,29),30),'hifz: device 1 has both juz'); ok(until(lambda:fl(g,0) and fl(g,29),30),'hifz: device 2 has both juz'); [x.keyboard.press('Escape') for x in (a,g)]; [x.click('#side >> text=সব নোট') for x in (a,g)]; a.wait_for_timeout(500)
    # নোটের নম্বর: দুই ডিভাইসে একই; নেট ছাড়া একসাথে লিখলে পরেরটা নতুন নম্বর পায়, আগেরটা বদলায় না
    nos=lambda x:{r.locator('.rt strong').inner_text():r.locator('.rno b').inner_text() for r in x.locator('.row.hasno').all()}
    a.click('#side >> text=সব নোট'); g.click('#side >> text=সব নোট'); ok(until(lambda:nos(a)==nos(g)=={'লগইনের আগের নোট':'১'}),'number agrees on both '+str((nos(a),nos(g))))
    c1.set_offline(True); c2.set_offline(True); new(a,'ফোনের নতুন','ক'); new(g,'পিসির নতুন','খ'); ok(nos(a)['ফোনের নতুন']==nos(g)['পিসির নতুন']=='২','offline both take 2'); c1.set_offline(False); a.evaluate("dispatchEvent(new Event('online'))"); a.wait_for_timeout(3500); c2.set_offline(False); g.evaluate("dispatchEvent(new Event('online'))")
    ok(until(lambda:nos(a)==nos(g) and nos(a)['ফোনের নতুন']=='২' and nos(a)['পিসির নতুন']=='৩',30),'same number resolved '+str((nos(a),nos(g)))); a.wait_for_timeout(1500); r0=db("SELECT rev FROM items WHERE kind='nos'")[0][0]; a.wait_for_timeout(6000); ok(db("SELECT rev FROM items WHERE kind='nos'")[0][0]==r0,'numbers settle, no ping-pong')
    # টেমপ্লেটের নোট ও নিজের টেমপ্লেট অন্য ডিভাইসে
    a.click('.qk.q-tpl') if a.locator('.qk.q-tpl').is_visible() else a.click('#side >> text=টেমপ্লেট'); a.click('[data-t=buy]'); a.wait_for_timeout(900); a.click('.dotb'); a.click('text=টেমপ্লেট বানান'); a.wait_for_timeout(500)
    ok(until(lambda:any(x.startswith('মাল ক্রয়') for x in rt(g))),'template note reaches device 2'); g.wait_for_timeout(1500); ok(sum(x.startswith('মাল ক্রয়') for x in rt(g))==1,'own template is not in the list'); g.locator('.row',has_text='মাল ক্রয়').first.click(); g.wait_for_timeout(500); ok(g.locator('.rule').count()==1,'rule card on device 2'); g.click('#side >> text=টেমপ্লেট'); ok(until(lambda:g.locator('.tcard.own').count()==1),'own template reaches device 2'); g.keyboard.press('Escape'); g.wait_for_timeout(300); g.click('.row >> text=লগইনের আগের নোট'); g.wait_for_timeout(500)
    # live edit
    a.click('.row >> text=লগইনের আগের নোট'); a.wait_for_timeout(300); a.locator('.prose p').first.click(); a.keyboard.press('End'); t0=time.time(); a.keyboard.type(' সরাসরি বদল'); ok(until(lambda:'সরাসরি বদল' in g.locator('.prose').inner_text()),f'live edit shows on open note'); print('     sec',round(time.time()-t0,1))
    # conflict offline both
    c1.set_offline(True); c2.set_offline(True); a.locator('.prose p').first.click(); a.keyboard.press('End'); a.keyboard.type(' ফোনেরকথা'); a.wait_for_timeout(700); g.locator('.prose p').first.click(); g.keyboard.press('End'); g.keyboard.type(' পিসিরকথা'); g.wait_for_timeout(700)
    ok(until(lambda:'অফলাইন' in a.inner_text('.who')),'offline state shown'); c1.set_offline(False); ok(until(lambda:'সিঙ্ক হয়েছে' in a.inner_text('.who'),40),'back online'); c2.set_offline(False); ok(until(lambda:'সিঙ্ক হয়েছে' in g.inner_text('.who'),40),'2 online'); a.wait_for_timeout(6000)
    whole=json.dumps([x.evaluate(IDB,[s]) for x in (a,g) for s in ('notes','versions')],ensure_ascii=False); same=a.locator('.prose').inner_text()==g.locator('.prose').inner_text(); ok('ফোনেরকথা' in whole and 'পিসিরকথা' in whole and same,'conflict: both texts kept, devices agree')
    # secret flow
    g.locator('.bar [aria-label="আরও"]').click(); g.click('.menu >> text=গোপন করো'); f=g.locator('dialog input'); f.nth(0).fill('gopon-1234'); f.nth(1).fill('gopon-1234'); g.click('dialog .main'); g.wait_for_selector('.code'); g.click('dialog .main'); g.wait_for_timeout(1500); ok(until(lambda:'গোপন নোট' in rt(a)),'secret reaches device 1 locked')
    until(lambda:'সিঙ্ক হয়েছে' in g.inner_text('.who')); srv=json.dumps(db('SELECT data FROM items'),ensure_ascii=False); loc=json.dumps([a.evaluate(IDB,[s]) for s in('notes','versions','assets')],ensure_ascii=False); ok('সরাসরি' not in srv and 'সরাসরি' not in loc and 'u0' not in 'x' and db('SELECT COUNT(*) FROM assets')[0][0]==0,'no plaintext of secret on server or device 1')
    a.click('.row >> text=গোপন নোট'); a.fill('dialog input','gopon-1234'); a.click('dialog .main'); ok(until(lambda:'সরাসরি বদল' in a.locator('.prose').inner_text()),'device 1 opens secret with same password')
    # third device: own offline vault, then login -> join
    c3,h=dev(True); h.click('#new'); h.wait_for_selector('#title:focus'); h.keyboard.type('আলাদা গোপন'); h.wait_for_timeout(600); h.click('.bar [aria-label="আরও"]'); h.click('.menu >> text=গোপন করো'); f=h.locator('dialog input'); f.nth(0).fill('onno-pass-9'); f.nth(1).fill('onno-pass-9'); h.click('dialog .main'); h.wait_for_selector('.code'); h.click('dialog .main'); h.wait_for_timeout(1200); h.go_back(); h.wait_for_timeout(500)
    h.click('[aria-label="মেনু"]'); h.wait_for_timeout(300); login(h,'u@test.dev','sonar1234'); h.wait_for_timeout(2500); h.screenshot(path='/tmp/s/L3.png'); ok(rt(h).count('গোপন নোট')==2,'phone has both secrets')
    h.click('.row >> text=গোপন নোট'); h.wait_for_selector('dialog'); ok('মেলানো' in h.inner_text('dialog'),'asks to match two passwords'); f=h.locator('dialog input'); f.nth(0).fill('onno-pass-9'); f.nth(1).fill('gopon-1234'); h.click('dialog .main'); h.wait_for_timeout(3000); ok(h.locator('.prose').count()==1,'joined'); ok(until(lambda:'আলাদা গোপন' in rt(g) or 'আলাদা গোপন' in rt(a),20),'phone secret readable on PC with one password'); h.go_back(); h.wait_for_timeout(500)
    # চুপচাপ অবস্থায় সিঙ্ক হালকা: নোট পড়ে না
    until(lambda:'সিঙ্ক হয়েছে' in g.inner_text('.who')); g.wait_for_timeout(6000); g.evaluate("()=>{window.__n=0;const o=IDBObjectStore.prototype.getAll;IDBObjectStore.prototype.getAll=function(){window.__n++;return o.apply(this,arguments)}}"); reqs=[]; g.on('request',lambda r:'/api/' in r.url and reqs.append(r.url)); g.wait_for_timeout(11500); ok(g.evaluate('window.__n')==0 and 1<=len(reqs)<=4,f"idle sync reads no notes ({len(reqs)} small requests)")
    # delete forever propagates; folder
    new(a,'মুছব','x'); ok(until(lambda:'মুছব' in rt(g)),'new note arrives'); a.locator('.bar [aria-label="আরও"]').click(); a.click('.menu >> text=মোছো'); ok(until(lambda:'মুছব' not in rt(g)),'trash syncs'); a.click('#side >> text=ট্র্যাশ'); a.click('text=ট্র্যাশ খালি করো'); a.click('dialog .danger'); ok(until(lambda:not any(n['title']=='মুছব' for n in g.evaluate(IDB,['notes']))),'delete forever syncs'); a.click('#side .nav:not(.dro) >> nth=0')
    a.click('[aria-label="নতুন ফোল্ডার"]'); a.fill('dialog input','সিঙ্ক ফোল্ডার'); a.click('dialog .main'); ok(until(lambda:'সিঙ্ক ফোল্ডার' in g.inner_text('#side')),'folder syncs')
    # payment + admin
    db("INSERT OR REPLACE INTO settings (k,v) VALUES ('main',?)",json.dumps({'freeMB':100,'paidMB':10240,'bkash':'01700-000000 (Personal Retail)','nagad':'01800-000000','bank':'','plans':[{'id':'m1','months':1,'price':'৳৯৯'},{'id':'y1','months':12,'price':'৳৯৯৯'}]}))
    db("UPDATE users SET email='boss@test.dev' WHERE username='umar_test'") if not db("SELECT 1 FROM users WHERE email='boss@test.dev' AND email_ok=1") else db("DELETE FROM users WHERE email='boss@test.dev'") or db("UPDATE users SET email='boss@test.dev' WHERE username='umar_test'")
    a.click('.who'); a.wait_for_timeout(600); a.keyboard.press('Escape'); a.click('.who'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/L4.png'); a.click('.acct >> text=প্ল্যান'); a.wait_for_selector('#trx'); a.fill('#trx','8N7A6B5C4D'); a.fill('#snd','01712345678'); a.screenshot(path='/tmp/s/L5.png'); a.click('dialog >> text=জমা দাও'); a.wait_for_timeout(600)
    a.click('.who'); a.click('.acct >> text=অ্যাডমিন'); a.click('.hub [data-k=pay]'); a.wait_for_selector('.pay'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/L6.png'); a.click('.pay .main'); a.wait_for_timeout(900); ok(db("SELECT paid_until FROM users WHERE username='umar_test'")[0][0]>time.time()*1000+300*864e5,'admin approves payment in app'); a.keyboard.press('Escape')
    # remote logout of phone wipes it
    a.click('.who'); a.click('.acct >> text=ডিভাইস'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/L7.png'); a.locator('.devs >> text=Android').locator('xpath=ancestor::div[1]').locator('button').click(); a.click('dialog .danger'); a.wait_for_timeout(500); a.keyboard.press('Escape'); ok(until(lambda:rt(h)==['ইলম দফতরে স্বাগতম'],40),'lost phone wiped remotely')
    # sign out clears
    g.click('.who'); g.click('.acct >> text=লগআউট'); g.wait_for_selector('dialog >> text=এই ডিভাইস থেকে'); g.locator('dialog .acts button').last.click(); ok(until(lambda:rt(g)==['ইলম দফতরে স্বাগতম']),'sign out clears device'); login(g,'umar_test','sonar1234'); ok(until(lambda:len(rt(g))>=3),'sign in brings everything back')
    # offline app start with account
    g.wait_for_timeout(1500); c2.set_offline(True); g.reload(); ok(until(lambda:len(rt(g))>=3),'offline start works'); c2.set_offline(False)
    print('ERRS',errs[:6]); b.close()
print('FAILED',bad)
