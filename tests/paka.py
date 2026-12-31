# পাকা নোট: দুই ফোনে পুরো পথ। tests/dev.sh চলা অবস্থায়
import time,sqlite3,glob,re,json
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def db(q,*a):
    for f in glob.glob('.wrangler/test/**/*.sqlite',recursive=True):
        c=sqlite3.connect(f)
        if not c.execute("SELECT 1 FROM sqlite_master WHERE name='paka'").fetchone(): c.close(); continue
        try: r=c.execute(q,a).fetchall(); c.commit(); return r
        except sqlite3.OperationalError as e:
            if 'no such table' not in str(e): raise
        finally: c.close()
def until(f,s=14):
    t=time.time()
    while time.time()-t<s:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(.15)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(**k):
        c=b.new_context(**{'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True,**k}); c.add_init_script("window.__chokh=1"); c.grant_permissions(['clipboard-read','clipboard-write']); c.add_init_script("delete Navigator.prototype.share"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); return c,g
    def signup(g,u):
        g.click('text=নতুন খুলুন'); g.wait_for_timeout(500); g.locator('dialog input').nth(0).fill(u); g.locator('dialog input').nth(1).fill('sonar1234'); g.click('dialog .acts .main >> visible=true')
    ca,a=dev(); a.goto(U); a.wait_for_selector('.row'); a.click('[aria-label="মেনু"] >> visible=true'); a.wait_for_timeout(400); a.click('.nav >> text=পাকা নোট'); a.wait_for_selector('dialog input'); ok('দুজনকে চেনার জন্য' in a.inner_text('dialog'),'লগইন ছাড়া কারণসহ লগইনের ঘর'); signup(a,'azhar'); ok(until(lambda:a.locator('.pkin').count()==1),'লগইনের পর পাকা নোটের পাতা'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/p1.png')
    a.click('.pkgo .main'); a.wait_for_selector('#pk-other'); a.fill('#pk-other','করিম'); a.fill('#pk-me','আজহার'); a.fill('#pk-title','দোকানের হিসাব'); D=a.locator('dialog').last; D.locator('.acts .main').click(); ok('টিক দিন' in D.locator('.err').inner_text() and not db('SELECT 1 FROM paka'),'দায়িত্ব না মানলে খোলে না'); a.screenshot(path='/tmp/s/p2.png'); a.check('#pk-agree'); D.locator('.acts .main').click(); a.wait_for_selector('.csheet .clink'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/p3.png'); a.click('.csheet .clink'); a.wait_for_timeout(200); inv=a.evaluate('navigator.clipboard.readText()'); ok(re.match(r'https://notes\.ilmchat\.com/p-\w{24}$',inv),'আমন্ত্রণের লিঙ্ক '+inv[:36]); a.click('.csheet header .ib'); a.wait_for_timeout(300)
    def write(g,k,amt,note):
        g.click(f'.pk-{k}'); g.wait_for_selector('.pkfm'); 
        if amt: g.fill('#pk-amt',amt)
        g.fill('#pk-note',note); g.locator('.pkfm .acts .main').click()
    a.click('.pk-gave'); a.wait_for_selector('#pk-amt'); a.locator('.pkfm .acts .main').click(); ok('সঠিক অঙ্ক' in a.inner_text('.pkfm .err'),'ফাঁকা অঙ্ক নয়'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    a.click('.pk-gave'); a.wait_for_selector('#pk-amt'); a.fill('#pk-amt','১৫০০'); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/p11.png'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    write(a,'gave','১,৫০০','চালের দাম'); a.wait_for_selector('.pkcf'); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/p4.png'); ok('আর কাটা যাবে না' in a.inner_text('.pkcf') and '১,৫০০' in a.inner_text('.pkcf') and db('SELECT COUNT(*) FROM paka_log')[0][0]==1,'সেভের আগে অনুমতি চায়'); a.locator('.pkcf .plain').click(); a.wait_for_timeout(300); ok(db('SELECT COUNT(*) FROM paka_log')[0][0]==1,'"আবার দেখি" চাপলে সেভ হয় না'); a.locator('.pkfm .acts .main').click(); a.click('#pk-yes'); ok(until(lambda:a.locator('.pke.wait').count()==1) and '১,৫০০' in a.inner_text('.pke'),'পাকা সেভ'); ok('সমান' in a.inner_text('.pkhd'),'না মানা পর্যন্ত হিসাবে নেই')
    # নেট গেলে লেখা হারায় না, দুবারও বসে না
    write(a,'got','২০০.৫০','ফেরত'); a.wait_for_selector('#pk-yes'); ca.set_offline(True); a.click('#pk-yes'); a.wait_for_timeout(900); ok(a.locator('.pkcf').count()==1 and a.locator('.toast').count()==1,'নেট না থাকলে জানায়, ঘর খোলা থাকে'); ca.set_offline(False); a.click('#pk-yes'); ok(until(lambda:a.locator('.pke').count()==2) and db('SELECT COUNT(*) FROM paka_log')[0][0]==3,'নেট এলে একবারই বসে')
    # বন্ধু লিঙ্ক দিয়ে ঢোকে
    cb,g=dev(); g.goto(U+inv.split('/')[-1]); g.wait_for_selector('dialog input'); signup(g,'karim'); g.wait_for_selector('#pk-me'); ok('আজহার এই খাতা খুলেছেন' in g.inner_text('dialog >> nth=-1') and '১,৫০০' not in g.inner_text('body'),'আমন্ত্রণের ঘর, অঙ্ক ছাড়া'); g.wait_for_timeout(400); g.screenshot(path='/tmp/s/p5.png'); g.check('#pk-agree'); g.locator('dialog >> nth=-1').locator('.acts .main').click(); ok(until(lambda:'উত্তর বাকি: ২' in g.inner_text('.pkk')),'ঢুকেই দুটি উত্তর বাকি'); g.wait_for_timeout(500); g.screenshot(path='/tmp/s/p6.png')
    def yes(x): x.wait_for_timeout(250); x.locator('dialog').last.locator('.acts .main,.acts .danger').last.click()
    g.locator('.pke:has-text("চালের দাম") .pka .main').click(); yes(g); ok(until(lambda:'আপনি দেবেন' in g.inner_text('.pkhd') and '১,৫০০' in g.inner_text('.pkhd')),'মানলে হিসাবে ধরা'); g.locator('.pke:has-text("ফেরত") .rd').click(); g.wait_for_selector('dialog input[maxlength="200"]'); g.fill('dialog input[maxlength="200"]','আমি দিইনি'); yes(g); ok(until(lambda:g.locator('.pke.no').count()==1),'আপত্তি')
    ok(until(lambda:'আপনি পাবেন' in a.inner_text('.pkhd') and 'আমি দিইনি' in a.inner_text('.pkk')),'অন্য ফোনে নিজে থেকেই আসে')
    # সংশোধন
    a.locator('.pke:has-text("চালের দাম") .pka .plain').click(); a.wait_for_selector('#pk-amt'); ok(a.input_value('#pk-amt')=='1500','আগের অঙ্ক বসানো'); a.fill('#pk-amt','1200'); a.fill('#pk-note','চালের ঠিক দাম'); a.locator('.pkfm .acts .main').click(); a.click('#pk-yes'); ok(until(lambda:a.locator('.pke').count()==3) and '১,৫০০' in a.inner_text('.pkhd'),'মানার আগে আগের অঙ্ক'); until(lambda:g.locator('.pke.wait').count()==1); g.locator('.pke.wait .pka .main').click(); yes(g); ok(until(lambda:'১,২০০' in g.inner_text('.pkhd')),'মানার পর নতুন অঙ্ক'); g.locator('.pko summary').first.click(); ok('১,৫০০' in g.locator('.pkx').first.inner_text(),'পুরনো লেখা দেখা যায়'); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/p7.png')
    # বাইরের লিঙ্ক
    g.click('.pkone > header [aria-label="আরও"]'); g.click('.menu >> text=সবাইকে দেখানোর লিঙ্ক'); g.wait_for_selector('.csheet .clink'); ok(re.match(r'notes\.ilmchat\.com/\w{8}$',g.inner_text('.csheet .clink')),'বাইরের লিঙ্ক'); g.click('.csheet header .ib'); g.wait_for_timeout(300)
    g.click('.pksl'); g.wait_for_selector('.pkcode'); s1=g.inner_text('.pkcode code'); g.keyboard.press('Escape'); until(lambda:'১,২০০' in a.inner_text('.pkhd > strong')); a.wait_for_timeout(300); a.click('.pksl'); a.wait_for_selector('.pkcode'); ok(until(lambda:a.inner_text('.pkcode code')==s1),'দুই ফোনে একই ছাপ'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    # সার্ভারে গোপনে হাত: পাহারা খুলে অঙ্ক বদল
    trig=db("SELECT sql FROM sqlite_master WHERE name='paka_text_upd'")[0][0]; db('DROP TRIGGER paka_text_upd'); orig=db('SELECT data FROM paka_text WHERE n=2')[0][0]; db('UPDATE paka_text SET data=REPLACE(data,?,?) WHERE n=2','150000','950000'); a.reload(); a.wait_for_selector('.row'); a.click('[aria-label="মেনু"] >> visible=true'); a.wait_for_timeout(400); a.click('.nav >> text=পাকা নোট'); a.click('.pkb'); ok(until(lambda:'শিকল ভাঙা' in a.inner_text('.pkbad')) and a.locator('.pk-gave').is_disabled() and '৯,৫০০' not in a.inner_text('.pkk'),'কেউ সার্ভারে অঙ্ক বদলালে ফোন ধরে ফেলে ও লেখা থামায়'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/p8.png'); db('UPDATE paka_text SET data=? WHERE n=2',orig); db(trig); a.click('.pkone > header > .ib >> nth=-1'); a.wait_for_timeout(400); a.click('.pkb'); ok(until(lambda:a.locator('.pkbad').count()==0 and a.locator('.pksl').count()==1),'আসল লেখা ফিরলে আবার ঠিক')
    # নেট ছাড়া পড়া
    a.wait_for_timeout(800); ca.set_offline(True); a.click('.pkone > header > .ib >> nth=-1'); a.wait_for_timeout(400); a.click('.pkb'); ok(until(lambda:'নেট নেই' in a.inner_text('.pkk')) and '১,২০০' in a.inner_text('.pkhd'),'নেট ছাড়াও পড়া যায়'); ca.set_offline(False)
    # সরানো, বন্ধ করা, আরবি
    a.click('.pkone > header > .ib >> nth=-1'); a.wait_for_timeout(400); a.click('.pkb'); a.wait_for_timeout(1200); a.locator('.pke:has-text("ফেরত") .pkt .ib').click(); a.click('.menu >> text=দুজনে মিলে সরাই'); yes(a); ok(until(lambda:'রাজি?' in g.inner_text('.pkk')),'সরানোর প্রশ্ন অন্যজনের কাছে'); g.locator('.pkq .danger').click(); ok(until(lambda:'দুজনের সম্মতিতে সরানো' in a.inner_text('.pkk') and 'আমি দিইনি' not in a.inner_text('.pkk')),'দুজন রাজি হলে লেখা সরে, দাগ থাকে')
    g.click('.pkone > header [aria-label="আরও"]'); g.click('.menu >> text=হিসাব চুকে গেছে'); yes(g); ok(until(lambda:'খাতা বন্ধ করবেন?' in a.inner_text('.pkk')),'বন্ধের প্রশ্ন'); a.locator('.pkcta .plain').click(); a.wait_for_timeout(600)
    write(a,'word','','কাল দেখা হবে'); a.click('#pk-yes'); ok(until(lambda:'কাল দেখা হবে' in g.inner_text('.pkk')),'টাকা ছাড়া কথাও পাকা হয়')
    # ছোট পর্দা, আরবি, অন্ধকার, বড় পর্দা
    st=ca.storage_state()
    ok(g.evaluate("[...document.querySelectorAll('.pkone *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length")==0,'কিছু পর্দার বাইরে নয়'); g.set_viewport_size({'width':320,'height':600}); g.wait_for_timeout(300); ok(g.evaluate("[...document.querySelectorAll('.pkone *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).length")==0,'৩২০-তেও'); g.screenshot(path='/tmp/s/p9.png'); g.set_viewport_size({'width':390,'height':844})
    g.evaluate("document.documentElement.dataset.theme='dark'"); g.evaluate("document.querySelector('.pkk').scrollTop=0"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/p10.png')
    g.evaluate("document.documentElement.dataset.theme='light'"); g.goto(U); g.wait_for_selector('.row'); ok(until(lambda:'উত্তর বাকি: ১' in g.inner_text('#list')),'শুরুর পাতায় মনে করায়'); g.screenshot(path='/tmp/s/p12.png'); g.click('.pkn1'); g.wait_for_selector('.pkb'); g.wait_for_timeout(500); g.screenshot(path='/tmp/s/p13.png')
    w=ca.new_page(); w.set_viewport_size({'width':1280,'height':800}); w.goto(U); w.wait_for_selector('.row'); w.wait_for_timeout(900); w.screenshot(path='/tmp/s/p14.png')
    b.close()
print('ERR',errs[:4]); ok(not errs,'কনসোলে ভুল নেই'); print('FAILED',bad); raise SystemExit(1 if bad else 0)
