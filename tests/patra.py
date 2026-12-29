# নোটের নম্বর, মোশন, ঘর টেনে বন্ধ, আয়াতের লিঙ্ক ও কার্ড
import subprocess,time
from playwright.sync_api import sync_playwright
bad=[]; errs=[]
def till(g,js,s=8):
    t=time.time()
    while time.time()-t<s:
        if g.evaluate(js): return
        g.wait_for_timeout(40)
    raise Exception('till '+js)
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1.5); U='http://localhost:8123/'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(mobile,**k):
        c=b.new_context(**({'viewport':{'width':390,'height':800},'has_touch':True,'is_mobile':True} if mobile else {'viewport':{'width':1440,'height':860}}),**k); c.grant_permissions(['clipboard-read','clipboard-write']); c.add_init_script("localStorage.setItem('ilm-tila-hint','1');localStorage.setItem('ilm-word-hint','1')"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); return c,g
    for mode in ('phone','desk','calm'):
        c,g=dev(mode!='desk',**({'reduced_motion':'reduce'} if mode=='calm' else {})); W=g.wait_for_timeout; g.goto(U); g.wait_for_selector('.row'); W(400)
        ok(g.locator('.rno').count()==0,mode+': হাত না দেওয়া স্বাগতম নোটে নম্বর নেই')
        back=lambda:(g.go_back(),W(600)) if mode!='desk' else None
        g.click('#new'); g.wait_for_selector('#title:focus'); back()
        if mode!='desk': ok(g.locator('.row').count()==1,mode+': খালি নোট থাকে না, নম্বরও খরচ হয় না')
        for a in ('এক নম্বর','দুই নম্বর','তিন নম্বর'):
            g.click('#new'); g.wait_for_selector('#title:focus'); till(g,"document.querySelector('#title').value===''"); g.keyboard.type(a); W(900); back()
        W(400); no=lambda:{r.locator('.rt strong').inner_text():r.locator('.rno b').inner_text() for r in g.locator('.row.hasno').all()}
        ok(no()=={'এক নম্বর':'১','দুই নম্বর':'২','তিন নম্বর':'৩'},mode+': তৈরির ক্রমে নম্বর '+str(no()))
        g.locator('.row:has-text("এক নম্বর")').click(); till(g,"document.querySelector('#title')?.value==='এক নম্বর'"); W(600); ok(g.inner_text('.mno')=='নোট ১',mode+': নোটের ভেতরেও নম্বর'); g.click('#title'); g.keyboard.press('End'); g.keyboard.type(' বদল'); W(900); back()
        ok(no()['এক নম্বর বদল']=='১',mode+': বদলালে নম্বর একই'); ok(g.evaluate("document.querySelectorAll('[style*=view-transition-name]').length")==0,mode+': মোশনের চিহ্ন পড়ে থাকে না')
        if mode=='phone': g.click('.sbtn')
        if mode!='calm':
            g.fill('#q','নোট ২'); W(400); ok(g.locator('.row .rt strong').first.inner_text()=='দুই নম্বর',mode+': "নোট ২" খুঁজলে সেটিই আগে'); g.fill('#q',''); W(300)
        if mode=='phone': g.click('.sback'); W(300)
        g.reload(); g.wait_for_selector('.row.hasno'); W(500); ok(no()['দুই নম্বর']=='২',mode+': আবার খুললেও একই')
        g.evaluate("()=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const s=q.result.transaction('notes','readwrite');s.objectStore('notes').put({id:'faka',title:'',doc:{type:'doc',content:[{type:'paragraph'}]},enc:null,text:'',cites:[],assets:[],folder:null,tags:[],color:0,pin:false,created:Date.now()-9e6,updated:Date.now()-9e6,rev:1,deleted:0});s.oncomplete=()=>{q.result.close();r()}}})"); g.reload(); g.wait_for_selector('.row.hasno'); W(500); ok(no().get('নোট ৪')=='৪',mode+': পুরনো ফাঁকা নোটও নম্বর পায়, নামও "নোট ৪"'); g.evaluate("()=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const s=q.result.transaction('notes','readwrite');s.objectStore('notes').delete('faka');s.oncomplete=()=>{q.result.close();r()}}})"); g.reload(); g.wait_for_selector('.row.hasno'); W(400)
        if mode=='phone':
            for i in range(6): g.locator('.row').nth(i%3+1).click(); g.wait_for_selector('.reading #title'); g.go_back(); g.wait_for_selector('.row.hasno',state='visible')
            W(700); ok(g.locator('.row').count()==4 and g.locator('#title').count()==0 or not g.locator('#page').is_visible(),'দ্রুত খোলা-বন্ধে আটকায় না')
            for k in ('হিসাব','কুরআন','সেটিংস','নোট'): g.click(f'#dock >> text={k}')
            W(700); ok(g.locator('.row.hasno').count()==3,'দ্রুত ভাগ বদলে শেষেরটিই থাকে')
            g.click('.only-drawer >> visible=true'); W(500); cd=c.new_cdp_session(g)
            def drag(x,y,dx,dy):
                cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
                for i in range(1,9): cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*i/8,'y':y+dy*i/8}]}); W(16)
                cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); W(500)
            drag(250,300,-190,4); ok('drawer' not in (g.get_attribute('body','class') or ''),'মেনু টেনে বন্ধ')
            g.click('header [aria-label="মেনু"]'); W(500); ok(g.locator('#side').bounding_box()['x']==0,'আবার খুললে ঠিক জায়গায়'); g.click('.drawer .veil',position={'x':380,'y':400},force=True); W(400); g.click('#who button'); W(500); r=g.locator('dialog header').bounding_box(); drag(r['x']+90,r['y']+20,3,240); ok(g.locator('dialog[open]').count()==0 and g.locator('.bye').count()==0,'ঘর নিচে টেনে বন্ধ')
        c.close()
    c,g=dev(True); W=g.wait_for_timeout; g.goto(U+'2.255'); g.wait_for_selector('#tilabox .avx'); ok(g.url==U and '২৫৫' in g.inner_text('#tilawat header'),'লিঙ্কে আয়াত খোলে')
    g.click('#tilabox [aria-label="শেয়ার"]'); g.wait_for_selector('.csend:not([disabled])',timeout=20000); ok(g.inner_text('.clink')=='notes.ilmchat.com/2.255','কার্ডের ঘরে লিঙ্ক'); g.click('.clink'); W(200); ok(g.evaluate('navigator.clipboard.readText()')=='https://notes.ilmchat.com/2.255','লিঙ্ক কপি')
    z=lambda:g.evaluate("(i=>[i.naturalWidth,i.naturalHeight])(document.querySelector('.cpic img'))"); ok(z()[0]==1080 and z()[1]>=1350,'কার্ড আঁকা'); g.click('[data-l=sobuj]'); W(100); g.wait_for_selector('.csend:not([disabled])'); ok(g.get_attribute('[data-l=sobuj]','aria-pressed')=='true','সাজ বদল')
    g.click('.csm:has-text("লেখা কপি")'); W(200); ok(g.evaluate('navigator.clipboard.readText()').endswith('https://notes.ilmchat.com/2.255'),'লেখার সঙ্গে লিঙ্ক যায়')
    g.goto(U+'2.282'); g.wait_for_selector('#tilabox .avx'); g.click('#tilabox [aria-label="শেয়ার"]'); g.wait_for_selector('.csend:not([disabled])',timeout=20000); ok(z()[1]>2200,'সবচেয়ে লম্বা আয়াতও পুরো, কাটা নয়')
    g.goto(U+'2.255-257'); g.wait_for_selector('#tilabox .avx'); ok(g.locator('#tilabox .avx').count()==3,'কয়েক আয়াতের লিঙ্ক'); g.goto(U+'2.999'); g.wait_for_selector('.toast'); ok('নেই' in g.inner_text('.toast') and g.locator('#tilabox').count()==0,'ভুল নম্বর'); c.close()
finally: srv.kill()
ok(not errs,'কোনো ভুল নেই '+str(errs[:3])); print('BAD',bad); raise SystemExit(1 if bad else 0)
