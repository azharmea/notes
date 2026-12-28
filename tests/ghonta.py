# ঘণ্টা, নোটিফিকেশনের ইতিহাস ও অ্যাডমিনের ঘর-সাজানো পাতা। tests/dev.sh চলা অবস্থায়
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
    db('DELETE FROM limits'); a=dev('prodhan','boss@test.dev'); g=dev('raju','raju@test.dev'); m=dev('dokan','dokan@test.dev',320)
    for z in (g,m): z.goto(U+'admin'); z.wait_for_selector('dialog',timeout=15000); z.wait_for_timeout(500); z.keyboard.press('Escape'); z.wait_for_timeout(500)
    anon=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True).new_page(); anon.on('pageerror',lambda e:errs.append(str(e))); anon.goto(U); anon.wait_for_selector('.row'); anon.wait_for_timeout(900); ok(anon.locator('#bell').is_visible() and badge(anon)=='','ঘণ্টা দেখা যায়, নতুন কিছু না থাকলে সংখ্যা নেই'); anon.click('#bell'); ok(until(lambda:'এখনো কোনো নোটিফিকেশন আসেনি' in anon.inner_text('.ghlist')),'ফাঁকা অবস্থায় বুঝিয়ে বলে'); anon.click('.ghseg button:nth-child(4)'); ok('লগইন' in anon.inner_text('.ghlist'),'"আমার" ভাগে লগইনের কথা'); anon.wait_for_timeout(300); anon.screenshot(path='/tmp/s/g1.png'); anon.keyboard.press('Escape')
    bid=api(m,'paka/open',{'key':'abcdefgh12345678abcdefgh','title':'','me':'বাকালা ইয়ারমুক','other':'রাজু','cur':'SR','lang':'bn','terms':True,'type':'staff','ot':1000,'del':200})['book']; g_=api(g,'paka/join',{'t':bid['invite'],'name':'রাজু','terms':True})
    import datetime as T,uuid; D=(T.date.today()-T.timedelta(days=1)).isoformat(); K=lambda:str(uuid.uuid4())
    for x in ({'k':'ot','day':D,'from':'10:00','to':'12:00'},{'k':'del','day':D,'cnt':12},{'k':'word','note':'কাল আসব','day':''}): r=api(g,'paka/add',{'id':bid['id'],'key':K(),'kind':'new','ref':0,'data':x})
    api(m,'paka/add',{'id':bid['id'],'key':K(),'kind':'ok','ref':3,'data':None}); api(m,'paka/add',{'id':bid['id'],'key':K(),'kind':'no','ref':4,'data':{'why':'সংখ্যা মেলেনি'}})
    api(a,'admin/khobor',{'t':{'bn':'আয়াতের কার্ড এসেছে','ar':'بطاقة الآية','en':'Ayah cards'},'b':{'bn':'যেকোনো আয়াতে শেয়ার চেপে সুন্দর কার্ড বানান, বন্ধুদের পাঠান।','ar':'شارك أي آية','en':'Share any ayah as a card.'},'link':'https://notes.ilmchat.com/2.255'}); rid=db('SELECT id FROM users WHERE username=?','raju')[0][0]
    db("UPDATE ping SET at=at-90000000 WHERE kind IN ('join','ot')")
    m.goto(U); ok(until(lambda:badge(m)=='৫' and '৫টি নতুন' in m.get_attribute('#bell','aria-label')),'মালিকের ঘণ্টায় ৫ (৪টি খাতার, ১টি ঘোষণা): '+badge(m)); m.wait_for_timeout(1200); m.screenshot(path='/tmp/s/g2.png'); ok(m.evaluate("document.querySelector('#pane header').scrollWidth<=innerWidth&&(b=>b.scrollWidth<=b.clientWidth+1)(document.querySelector('.ntop'))"),'৩২০ মাপেও মাথার সারি আঁটে')
    m.click('#bell'); ok(until(lambda:m.locator('.gh').count()==5),'সব ইতিহাস এক তালিকায়'); x=m.inner_text('.ghlist'); ok('আজ' in x and 'গতকাল' in x and 'রাজু' in x and 'আয়াতের কার্ড' in x and m.locator('.gh.new').count()==5,'দিন ধরে ভাগ, নতুনের দাগ'); m.wait_for_timeout(500); ok(not wide(m),'৩২০-তে কিছু বাইরে নয় '+str(wide(m))); m.screenshot(path='/tmp/s/g3.png')
    m.keyboard.press('Escape'); m.wait_for_timeout(500); ok(badge(m)=='','দেখলে সংখ্যা চলে যায়'); m.reload(); m.wait_for_selector('.row'); m.wait_for_timeout(1500); ok(badge(m)=='','আবার খুললেও ফেরে না'); m.click('#bell'); m.wait_for_timeout(900); ok(m.locator('.gh').count()==5 and m.locator('.gh.new').count()==0,'ইতিহাস থেকে যায়'); m.click('.ghseg button:nth-child(3)'); ok(m.locator('.gh').count()==1,'শুধু ঘোষণা'); m.click('.ghseg button:nth-child(4)'); ok(m.locator('.gh').count()==4,'শুধু আমার'); m.locator('button.gh').first.click(); ok(until(lambda:m.locator('.pkone').count()==1),'চাপলে ওই খাতা খোলে')
    # অ্যাডমিন: ঘর, একজনকে বার্তা, পুরনো পেমেন্ট
    api(a,'admin/settings',{'freeMB':100,'paidMB':1000,'bkash':'01700000000','nagad':'','bank':'','m1':'50','m6':'','y1':'500','y2':'','life':''})
    for t in ('AAA111','BBB222','CCC333'): api(g,'pay',{'plan':'m1','method':'bkash','trx':t,'sender':'01711111111'})
    P=api(a,'admin')['payments']; api(a,'admin/decide',{'id':[p for p in P if p['trx']=='AAA111'][0]['id'],'ok':True}); api(a,'admin/decide',{'id':[p for p in P if p['trx']=='BBB222'][0]['id'],'ok':False,'note':'টাকা আসেনি'})
    page(a); ok(a.locator('.hub button').count()==7 and '১টি অপেক্ষায়' in a.inner_text('.hub [data-k=pay]') and a.inner_text('.hub [data-k=pay] b')=='১','সাত ঘর, অপেক্ষার সংখ্যা'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/g4.png'); ok(not wide(a),'ঘর আঁটে '+str(wide(a)))
    a.click('.hub [data-k=pay]'); ok(until(lambda:'বাতিল' in a.inner_text('.adm') and 'AAA111' in a.inner_text('.adm') and 'টাকা আসেনি' in a.inner_text('.adm')),'পুরনো পেমেন্ট'); a.fill('#pd-q','AAA'); ok(until(lambda:'BBB222' not in a.inner_text('.adm')),'খোঁজা'); a.fill('#pd-q',''); a.wait_for_timeout(700); a.screenshot(path='/tmp/s/g5.png'); a.click('.hubback'); ok(a.locator('.hub').count()==1,'ফেরত')
    a.click('.hub [data-k=users]'); a.wait_for_selector('.usrs button'); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/g6.png'); a.fill('#ad-q','raju'); ok(until(lambda:a.locator('.usrs>div').count()==1),'সদস্য খোঁজা'); a.click('.usrs button:has-text("বার্তা")'); a.fill('#ms-text','আপনার মেয়াদ এক মাস বাড়ানো হয়েছে।'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/g7.png'); a.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:'ঘণ্টায় দেখবেন' in a.inner_text('body')),'ফোনে চালু না থাকলে সত্যিটা বলে')
    for k in ('set','news','team','reports'): a.click('.hubback'); a.click(f'.hub [data-k={k}]'); a.wait_for_timeout(350); ok(not wide(a),f'{k} পাতাও আঁটে '+str(wide(a)))
    a.click('.hubback'); a.click('.hub [data-k=set]'); a.fill('#ad-bkash','01999999999'); a.click('.adm .acts .main'); a.wait_for_selector('.hub'); a.click('.hub [data-k=set]'); ok(a.input_value('#ad-bkash')=='01999999999','সেভের পর নতুনটাই দেখায়')
    g.goto(U); ok(until(lambda:badge(g)=='৪'),'কর্মচারী: মানা, আপত্তি, বার্তা, ঘোষণা: '+badge(g)); g.click('#bell'); ok(until(lambda:'ইলম দফতর থেকে' in g.inner_text('.ghlist') and 'মেয়াদ এক মাস' in g.inner_text('.ghlist')),'অ্যাডমিনের বার্তা তাঁর ইতিহাসে'); g.wait_for_timeout(500); g.screenshot(path='/tmp/s/g8.png'); g.keyboard.press('Escape'); g.evaluate("document.documentElement.dataset.theme='dark'"); g.click('#bell'); g.wait_for_timeout(700); g.screenshot(path='/tmp/s/g9.png')
    # লগআউটে আগেরজনের ইতিহাস যায়
    api(g,'logout',{}); g.goto(U); g.wait_for_timeout(1500)
    pc=b.new_context(viewport={'width':1440,'height':860}).new_page(); pc.on('pageerror',lambda e:errs.append(str(e))); pc.goto(U); pc.wait_for_selector('.row'); pc.wait_for_timeout(900); pc.click('#bell'); pc.wait_for_timeout(800); pc.screenshot(path='/tmp/s/g10.png'); ok(pc.locator('.gh').count()==1,'কম্পিউটারেও')
    b.close()
print('ERR',errs[:4]); ok(not errs,'কনসোলে ভুল নেই'); print('FAILED',bad); raise SystemExit(1 if bad else 0)
