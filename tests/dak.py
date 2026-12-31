# ডাকের পাতা-অংশ: নকল Android সেতু দিয়ে। tests/dev.sh চলা অবস্থায়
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
FAKE="""(()=>{const say=(k,v)=>setTimeout(()=>dispatchEvent(new CustomEvent('ilm-app',{detail:{k,v}})),60);const L=window.__calls=[];let notif=NOTIF;const o={info:()=>JSON.stringify({code:111,name:'2.0.11',notif,exact:true,battery:false,push:PUSH,store:false}),askNotif(){notif=true;L.push('ask');say('notif',true)},pushToken(){L.push('token');say('token','TOK'.padEnd(60,'x')+Math.floor(performance.timeOrigin%1e6))},update(){L.push('update');say('apk',10);setTimeout(()=>say('apk',55),700);setTimeout(()=>say('apk','allow'),1500)},link:()=>'',pending:()=>''};window.IlmApp=new Proxy(o,{get:(t,k)=>k in t?t[k]:(k==='news'||k==='clear'||k==='schedule'||k==='bars'||k==='full'||k==='autostart'||k==='askBattery'||k==='openUrl')?(...a)=>{L.push(k)}:undefined})})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(notif='false',push='true',w=390,apk=True):
        c=b.new_context(viewport={'width':w,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile IlmDaftarApp/2.0.11',service_workers='block'); c.add_init_script("window.__chokh=1"); c.add_init_script(FAKE.replace('NOTIF',notif).replace('PUSH',push)); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        g.route('**/apk.json',lambda r:r.fulfill(json={'code':115,'name':'2.0.15','sha':'x','size':9} if apk else {'code':111,'sha':'x'})); return c,g
    def signup(g,u):
        g.click('text=নতুন খুলুন'); g.wait_for_timeout(500); g.locator('dialog input').nth(0).fill(u); g.locator('dialog input').nth(1).fill('sonar1234'); g.click('dialog .acts .main >> visible=true')
    c,a=dev(); a.goto(U); a.wait_for_selector('.row'); ok(until(lambda:a.locator('.upc').count()==1),'নতুন সংস্করণের কার্ড'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/d1.png'); a.click('.upc .go'); ok(until(lambda:'৫৫%' in a.inner_text('.upc')),'কত নামল দেখায়'); a.screenshot(path='/tmp/s/d2.png'); ok(until(lambda:'অনুমতি' in a.inner_text('.upc')) and a.locator('.upc .go').is_enabled(),'প্রথমবারের অনুমতি বুঝিয়ে বলে')
    a.click('[aria-label="মেনু"] >> visible=true'); a.wait_for_timeout(400); a.click('.nav >> text=পাকা নোট'); a.wait_for_selector('dialog input'); signup(a,'dmalik'); a.wait_for_selector('.pkst'); a.click('.pkst'); a.wait_for_selector('#pk-other'); a.fill('#pk-other','রাজু'); a.fill('#pk-me','দোকান'); a.check('#pk-agree'); a.locator('dialog').last.locator('.acts .main').click(); a.wait_for_selector('.csheet .clink'); inv=a.inner_text('.csheet .clink').strip(); a.click('.csheet header .ib'); a.wait_for_selector('.pkk .pkbell'); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/d3.png')
    a.click('.pkk .pkbell .main'); ok(until(lambda:a.locator('.pkk .pkbell').count()==0) and 'ask' in a.evaluate('__calls') and until(lambda:'token' in a.evaluate('__calls')),'চালু করলে অনুমতি নেয় ও ঠিকানা জানায়')
    st=a.evaluate("fetch('/api/paka').then(r=>r.json())"); bid=st['list'][0]['id']
    # অন্যজন লেখে, অ্যাপ খোলা অন্য পাতায়
    c2,g=dev('true','true',apk=False); g.goto(U+inv.split('/')[-1]); g.wait_for_selector('dialog input'); signup(g,'draju'); g.wait_for_selector('#pk-me'); g.check('#pk-agree'); g.locator('dialog').last.locator('.acts .main').click(); g.wait_for_selector('.pk-word'); ok(g.locator('.pkbell').count()==0,'অনুমতি থাকলে আর জিজ্ঞেস করে না'); g.click('.pk-word'); g.fill('#pk-note','কাল আসব'); g.locator('.pkfm .acts .main').click(); g.click('#pk-yes'); g.wait_for_selector('.pke')
    fire=lambda x:x.evaluate("b=>dispatchEvent(new CustomEvent('ilm-app',{detail:{k:'dak',v:{book:b,t:'রাজু',b:'আপনাকে বার্তা পাঠিয়েছেন'}}}))",bid)
    n=a.locator('.toast').count(); fire(a); ok(until(lambda:'কাল আসব' in a.inner_text('.pkk'),4),'ওই খাতা খোলা থাকলে সঙ্গে সঙ্গে আসে')
    a.click('.pkone > header [aria-label="আরও"]'); a.click('.menu >> text=এই খাতার নোটিফিকেশন বন্ধ'); ok(until(lambda:'বন্ধ হলো' in a.inner_text('body')),'খাতা ধরে বন্ধ'); a.wait_for_timeout(300); a.click('.pkone > header [aria-label="আরও"]'); a.click('.menu >> text=এই খাতার নোটিফিকেশন চালু'); a.wait_for_timeout(500)
    while a.locator('dialog[open]').count(): a.locator('dialog[open]').last.locator('header .ib').last.click(); a.wait_for_timeout(400)
    fire(a); ok(until(lambda:'রাজু: আপনাকে বার্তা' in a.inner_text('body')),'অন্য পাতায় থাকলে উপরে জানায়'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/d4.png'); a.click('text=খুলুন >> visible=true'); ok(until(lambda:a.locator('.pkone').count()==1),'চাপলে ওই খাতাই খোলে')
    while a.locator('dialog[open]').count(): a.locator('dialog[open]').last.locator('header .ib').last.click(); a.wait_for_timeout(400)
    a.click('.top [aria-label="মেনু"]'); a.wait_for_timeout(400); a.locator('text=সেটিংস >> visible=true').first.click(); a.wait_for_selector('text=পরীক্ষা করে দেখুন'); a.locator('text=দেরিতে আসে?').scroll_into_view_if_needed(); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/d5.png'); a.click('text=দেরিতে আসে?'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/d6.png'); a.click('text=অটোস্টার্ট খুলুন'); ok('autostart' in a.evaluate('__calls'),'অটোস্টার্টের বোতাম')
    ok(a.evaluate("[...document.querySelectorAll('dialog *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).length")==0,'পর্দার বাইরে কিছু নয়')
    c3,o=dev('false','false',apk=False); o.goto(U); o.wait_for_selector('.row'); o.wait_for_timeout(800); ok(o.locator('.upc,.pkbell').count()==0,'চাবি বসানোর আগে নতুন কিছু চায় না')
    b.close()
print('ERR',errs[:4]); ok(not errs,'কনসোলে ভুল নেই'); print('FAILED',bad); raise SystemExit(1 if bad else 0)
