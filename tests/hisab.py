# হিসাব: মানুষের খাতা, দিনের খাতা, দুই ফোন, লিঙ্ক, "আমার হিসাব" থেকে আনা। tests/dev.sh চলা অবস্থায়
import time,sqlite3,glob,re,json,tempfile
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; V='http://localhost:8788'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m,flush=True)
    if not c: bad.append(m)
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
        c=b.new_context(**{'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True,'timezone_id':'Asia/Riyadh',**k}); c.grant_permissions(['clipboard-read','clipboard-write']); c.add_init_script("delete Navigator.prototype.share;window.open=u=>{window.__open=u}"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'net::' not in m.text and 'status of' not in m.text else None); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(500); return c,g
    fine=lambda x:x.evaluate("[...document.querySelectorAll('dialog *,#list *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('svg')}).map(e=>e.className+e.textContent.slice(0,30)).slice(0,3)")
    shot=lambda g,n:(g.wait_for_timeout(450),g.screenshot(path=f'/tmp/hs-{n}.png'))
    def add(g,name,tel='',cur=None):
        g.click('.pk-new'); g.fill('#hs-name',name); g.fill('#hs-tel',tel)
        if cur: g.select_option('#hs-cur',cur)
        g.click('dialog:last-of-type .acts .main'); g.wait_for_selector('.hsone')
    def put(g,side,amt,what=''):
        (g.locator('dialog >> nth=-1') if g.locator('dialog').count() else g.locator('#list')).locator(f'.pk-{side}').click(); g.wait_for_selector('#hs-amt'); g.fill('#hs-amt',amt); g.fill('#hs-what',what); g.click('#hs-go'); g.wait_for_selector('#hs-amt',state='detached'); g.wait_for_timeout(150)
    head=lambda g:g.inner_text('.hsone .pkhd strong')
    ca,a=dev(); shot(a,'home'); a.click('#dock [data-k="1"]'); a.wait_for_selector('.hstab'); shot(a,'empty'); ok('লেনদেন' in a.inner_text('.hsno'),'ফাঁকা হিসাবে কী করতে হবে বলা আছে')
    add(a,'রহিম ভাই','0501234567'); shot(a,'one0'); a.click('.pk-gave'); a.wait_for_selector('#hs-amt'); a.click('#hs-go'); ok(until(lambda:'অঙ্ক' in a.inner_text('.hsform .err')),'টাকা ছাড়া লেখা হয় না'); a.fill('#hs-amt','২০০'); a.click('.hsplus'); a.keyboard.type('৫০'); ok('২৫০' in a.inner_text('.pktip'),'যোগের ফল লেখার সময়ই দেখায়'); a.fill('#hs-amt','500'); a.fill('#hs-what','বাজারের টাকা'); a.click('.hschips [data-v]:nth-child(2)'); shot(a,'form'); ok(fine(a)==[],'ফর্মে কিছু বাইরে যায় না '+str(fine(a))); a.click('#hs-go'); a.wait_for_timeout(400)
    ok('৫০০' in head(a) and 'আপনাকে দেবে' in a.inner_text('.hsone .pkhd'),'৫০০ দিলাম: রহিম আমাকে দেবে'); ok('১৫ দিন' in a.inner_text('.hsdue'),'ফেরতের তারিখ বসে'); put(a,'got','200','ফেরত'); ok('৩০০' in head(a),'২০০ পেলাম: বাকি ৩০০'); a.click('.toast button'); ok(until(lambda:'৫০০' in head(a)),'"ফেরাও" চাপলে লেখা ওঠে যায়'); put(a,'got','200.50','ফেরত'); ok('২৯৯.৫০' in head(a),'পয়সাসহ ঠিক'); shot(a,'one'); ok(fine(a)==[],'খাতায় কিছু বাইরে যায় না '+str(fine(a)))
    a.click('.hsr >> nth=0'); a.wait_for_selector('.hsd'); a.click('dialog:last-of-type .acts .main'); a.wait_for_selector('#hs-amt'); ok(a.input_value('#hs-amt')=='200.5','সংশোধনে আগের অঙ্ক থাকে'); a.fill('#hs-amt','300'); a.click('#hs-go'); ok(until(lambda:'২০০' in head(a)),'সংশোধনের পর নতুন বাকি')
    a.click('.hsact [data-k=wa]'); u=a.evaluate('window.__open'); ok(u.startswith('https://wa.me/966501234567?text=') and '%E0%A7%A8%E0%A7%A6%E0%A7%A6' in u,'WhatsApp ঠিক নম্বরে, ঠিক অঙ্কে খোলে')
    # পুরো শোধ হলে তারিখ যায়
    put(a,'got','200'); ok('সমান' in a.inner_text('.hsone .pkhd') and a.locator('.hsdue').count()==0,'শোধ হলে হিসাব সমান, তারিখও যায়'); put(a,'got','50','ধার নিলাম'); ok('আপনার কাছে পাবে' in a.inner_text('.hsone .pkhd'),'বেশি পেলে উল্টো দেনা'); put(a,'gave','1050','নতুন ধার')
    a.click('.hsone > header .ib'); a.wait_for_timeout(400); add(a,'দোকান','','৳'); put(a,'got','750','বাকি মাল'); a.click('.hsone > header .ib'); a.wait_for_timeout(400); shot(a,'list'); s=a.inner_text('.hssum'); ok('SR ১,০০০' in s and '৳ ৭৫০' in s,'তালিকার মাথায় দুই মুদ্রা আলাদা যোগ'); ok(fine(a)==[],'তালিকায় কিছু বাইরে যায় না '+str(fine(a)))
    # দিনের খাতা
    a.click('.hstab [data-k=d]'); a.click('.pk-got'); a.fill('#hs-amt','5000'); a.click('.hschips [data-v=salary]'); shot(a,'dform'); a.click('#hs-go'); a.wait_for_selector('#hs-amt',state='detached')
    for v,c in (('120','bazar'),('35','food'),('60','jatra')): a.click('.pk-gave'); a.fill('#hs-amt',v); a.click(f'.hschips [data-v={c}]'); a.click('#hs-go'); a.wait_for_selector('#hs-amt',state='detached')
    a.wait_for_timeout(300); s=a.inner_text('.hsmo'); ok('SR ৫,০০০' in s and '২১৫' in s and '৪,৭৮৫' in s,'আয়, খরচ, হাতে থাকল ঠিক'); ok('বাজার' in a.locator('.hscat > div').first.inner_text(),'কোথায় গেল: বেশিটা আগে'); shot(a,'daily'); ok(fine(a)==[],'দিনের খাতায় কিছু বাইরে যায় না '+str(fine(a)))
    a.click('.hstab [data-k=k]'); shot(a,'seal'); a.click('.hstab [data-k=p]')
    # লিঙ্ক: লগইন চায়, তারপর
    a.click('.pkb >> text=রহিম ভাই'); a.wait_for_selector('.hsone'); a.click('.hsact [data-k=link]'); a.click('text=নতুন খুলুন'); a.wait_for_timeout(500); a.locator('dialog input >> visible=true').nth(0).fill('azhar'); a.locator('dialog input >> visible=true').nth(1).fill('sonar1234'); a.click('dialog .acts .main >> visible=true'); a.wait_for_selector('#hs-who',timeout=15000); a.fill('#hs-who','আজহার'); shot(a,'link0'); a.click('#hs-link'); a.wait_for_selector('.hslink .clink',timeout=15000); shot(a,'link'); ok(fine(a)==[],'লিঙ্কের পাতায় কিছু বাইরে যায় না '+str(fine(a)))
    url=V+'/'+a.inner_text('.hslink .clink').strip().split('/')[1]; cx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2); x=cx.new_page(); x.goto(url); t=x.inner_text('main'); ok('SR ১,০০০' in t and 'আজহার পাবেন রহিম ভাই-এর কাছে' in t and '0501234567' not in t,'লিঙ্কে লগইন ছাড়াই ঠিক হিসাব, নম্বর নেই'); x.screenshot(path='/tmp/hs-pub.png'); ok(x.evaluate('document.documentElement.scrollWidth<=innerWidth'),'বাইরের পাতা আঁটে')
    a.keyboard.press('Escape'); a.wait_for_timeout(300); put(a,'gave','111','আরও'); ok(until(lambda:(x.reload(),'১,১১১' in x.inner_text('main'))[1]),'নতুন লেখা নিজে থেকেই লিঙ্কে'); a.click('.hsact [data-k=wa]'); ok('notes.ilmchat.com%2F' in a.evaluate('window.__open'),'WhatsApp-এর কথার সঙ্গে লিঙ্কও যায়')
    # দ্বিতীয় ফোন, একসাথে নেট ছাড়া লেখা
    cb,c=dev(); c.click('#dock [data-k="1"]'); add(c,'শুধু এই ফোনে'); put(c,'gave','10'); c.keyboard.press('Escape'); c.wait_for_timeout(400)
    c.evaluate("0"); c.click('#dock [data-k="1"]'); c.click('.pkb'); c.wait_for_selector('.hsone'); c.click('.hsact [data-k=link]'); c.wait_for_timeout(500); c.locator('dialog input >> visible=true').nth(0).fill('azhar'); c.locator('dialog input >> visible=true').nth(1).fill('sonar1234'); c.click('dialog .acts .main >> visible=true'); c.wait_for_selector('#hs-who',timeout=15000); c.keyboard.press('Escape'); c.wait_for_timeout(300); c.click('.hsone > header .ib'); ok(until(lambda:c.locator('.pkb').count()==3),'দ্বিতীয় ফোনে লগইন করলে সব মানুষ, এই ফোনের জনও থাকে'); ok(until(lambda:'১,১১১' in c.inner_text('.pkl')),'টাকাও ঠিক')
    c.click('.pkb >> text=রহিম ভাই'); c.wait_for_selector('.hsone'); ca.set_offline(True); cb.set_offline(True); put(a,'gave','1','ফোন ১'); put(c,'gave','2','ফোন ২'); ok('১,১১২' in head(a) and '১,১১৩' in head(c),'নেট ছাড়াও লেখা যায়'); ca.set_offline(False); cb.set_offline(False); ok(until(lambda:'১,১১৪' in head(a) and '১,১১৪' in head(c),40),'নেট এলে দুই ফোনের লেখাই থাকে: ১,১১৪')
    # মোছা, ফেরানো
    a.click('.hsact [data-k=more]'); a.click('.menu .red'); a.click('dialog:last-of-type .acts .danger'); ok(until(lambda:a.locator('.hsone').count()==0),'খাতা সরে'); ok(until(lambda:c.locator('.hsone').count()==0,30),'অন্য ফোনেও'); ok(until(lambda:(x.goto(url),x.locator('.bal').count()==0)[1]),'লিঙ্কও বন্ধ'); a.click('.pkh summary'); a.click('.hsbin button'); ok(until(lambda:a.locator('.pkb').count()==3),'ফিরিয়ে আনা যায়'); ok(until(lambda:(x.goto(url),x.locator('.bal').count()==1)[1]),'লিঙ্কও ফেরে')
    # আমার হিসাব
    f=tempfile.NamedTemporaryFile('w',suffix='.azcb.json',delete=False); T=1765000000000; json.dump({'app':'azcb','v':1,'exportedAt':T+9e8,'book':{'currency':'SAR'},'parties':[{'id':f'P{i}','name':f'পুরনো {i}','phone':'','currency':'SAR','createdAt':T} for i in range(12)],'txns':[{'id':f'T{i}','partyId':f'P{i%12}','type':'gave' if i%3 else 'got','amount':i+.25,'ts':T+i*6e7,'note':f'লেখা {i}'} for i in range(600)]},f); f.close()
    want=sum((i+.25)*(1 if i%3 else -1) for i in range(600)); a.click('.hsim'); a.set_input_files('#hs-file',f.name); a.wait_for_selector('#hs-bring'); shot(a,'bring'); s=a.inner_text('.hsbring'); ok('null' not in s and '১২ জন' in s and '৬০০টি' in s,'তোলার আগে কতজন ও কত লেনদেন দেখায়'); a.click('#hs-bring'); ok(until(lambda:a.locator('.pkb').count()==15),'১২ জন এসেছে'); shot(a,'list2')
    tot=lambda:a.evaluate("(async()=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const v=await new Promise(k=>{const r=d.transaction('kv').objectStore('kv').get('hisab');r.onsuccess=()=>k(r.result)});return Object.entries(v).filter(x=>x[0].startsWith('az-')).reduce((t,[,b])=>t+Object.values(b.lines).reduce((s,l)=>l.x?s:s+l.d*l.a,0),0)})()")
    ok(tot()==round(want*100),f'৬০০ লেনদেনের যোগফল পয়সা পর্যন্ত মেলে ({want})'); a.click('.hsim'); a.set_input_files('#hs-file',f.name); a.click('#hs-bring'); a.wait_for_timeout(700); ok(a.locator('.pkb').count()==15 and tot()==round(want*100),'আবার দিলেও দ্বিগুণ হয় না'); ok(until(lambda:c.locator('.pkb').count()==15,30),'অন্য ফোনেও পৌঁছায়')
    a.fill('.hsq','পুরনো ১১'.replace('১১','11')); ok(until(lambda:a.locator('.pkb').count()==1),'নাম দিয়ে খোঁজা যায়')
    # কন্ট্যাক্ট: কম্পিউটারে বোতাম নেই, Chrome-এ ব্রাউজারের তালিকা, অ্যাপে ফোনেরটি
    if a.locator('.hsone').count(): a.keyboard.press('Escape'); a.wait_for_timeout(300)
    if not a.locator('.hstab').count(): a.click('#dock [data-k="1"]')
    a.evaluate("Object.defineProperty(navigator,'contacts',{value:undefined,configurable:true})"); a.click('.pk-new'); a.wait_for_selector('#hs-name'); ok(a.locator('.hspick').count()==0,'যেখানে সুবিধা নেই সেখানে বোতামও নেই'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    a.evaluate("Object.defineProperty(navigator,'contacts',{value:{select:async()=>window.__c||[]},configurable:true})"); a.click('.pk-new'); a.wait_for_selector('.hspick'); a.wait_for_timeout(400); a.screenshot(path='/tmp/hs-who.png'); ok(a.evaluate("getComputedStyle(document.querySelector('#hs-cur')).width.slice(0,-2)>250"),'মুদ্রার ঘর অন্যগুলোর মতোই'); a.fill('#hs-name','হাতে লেখা'); a.click('.hspick'); a.wait_for_timeout(200); ok(a.input_value('#hs-name')=='হাতে লেখা','কাউকে না বাছলে লেখা যেমন ছিল তেমনই')
    a.evaluate("window.__c=[{name:['সালমান \"বড়\" <b>'],tel:['(05) 1111-2222;9']}]"); a.click('.hspick'); ok(until(lambda:a.input_value('#hs-name')=='সালমান "বড়" <b>' and a.input_value('#hs-tel')=='05 1111-2222'),'বাছা নাম ও নম্বর বসে '+a.input_value('#hs-tel')); a.click('dialog:last-of-type .acts .main'); a.wait_for_selector('.hsone'); ok('সালমান' in a.inner_text('.hsone header h2'),'সেই নামে খাতা খোলে')
    ap=b.new_context(viewport={'width':390,'height':844},user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140 Mobile IlmDaftarApp/2.0.14'); ap.add_init_script("window.IlmApp=new Proxy({contact(){setTimeout(()=>dispatchEvent(new CustomEvent('ilm-app',{detail:{k:'contact',v:window.__v}})),50)}},{get:(t,k)=>k in t?t[k]:k==='info'?()=>JSON.stringify({code:114,store:true}):['update','full','pushToken','clear','news'].includes(k)?undefined:()=>''})"); g=ap.new_page(); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(600); g.click('#dock [data-k="1"]'); g.click('.pk-new'); g.evaluate("window.__v={name:'আম্মা',tel:'+880 1711-000000'}"); g.click('.hspick'); ok(until(lambda:g.input_value('#hs-name')=='আম্মা' and g.input_value('#hs-tel')=='+880 1711-000000'),'অ্যাপে ফোনের তালিকা থেকেও বসে'); g.evaluate('window.__v=null'); g.click('.hspick'); g.wait_for_timeout(200); ok(g.input_value('#hs-name')=='আম্মা','অ্যাপে পেছনে গেলে কিছু বদলায় না'); g.evaluate("window.__v={no:1}"); g.click('.hspick'); ok(until(lambda:'আনা গেল না' in g.inner_text('#toasts')),'না পারলে কারণ বলে')
    # সরু, আরবি, ইংরেজি, গাঢ়, কম্পিউটার
    for w_,l in ((320,'bn'),(390,'ar'),(390,'en'),(1280,'bn')):
        cc,g=dev(viewport={'width':w_,'height':844},is_mobile=w_<900,color_scheme='dark' if l=='en' else 'light')
        g.evaluate("""async([l,dk])=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const t=d.transaction('kv','readwrite'),s=t.objectStore('kv');const g=s.get('prefs');g.onsuccess=()=>s.put({...g.result,lang:l,...(dk&&{theme:'dark'})},'prefs');const u=Date.now();s.put({x1:{k:'p',name:'আবদুল্লাহ আল মামুন চৌধুরী',tel:'',cur:'OMR',note:'',due:'2026-12-01',del:0,made:u,mu:u,rev:1,lines:{a:{d:1,a:123456789012,n:'বড় অঙ্ক',day:'2026-12-01',at:u,u}}}},'hisab');await new Promise(k=>t.oncomplete=k)}""",[l,l=='en']); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(500)
        g.click('#dock [data-k="1"]' if w_<700 else '.q-hisab >> visible=true'); g.wait_for_selector('.pkb'); f1=fine(g); shot(g,f'{w_}{l}a'); g.click('.hstab [data-k=d]'); f2=fine(g); g.click('.hstab [data-k=k]'); f3=fine(g); g.click('.hstab [data-k=p]'); g.click('.pkb'); g.wait_for_selector('.hsone'); g.wait_for_timeout(400); f4=fine(g); shot(g,f'{w_}{l}b'); g.click('.hsone .pk-gave'); g.wait_for_timeout(300); f5=fine(g); shot(g,f'{w_}{l}c'); ok([f1,f2,f3,f4,f5]==[[]]*5,f'{w_} চওড়া, {l}: কিছু বাইরে যায় না '+str([f1,f2,f3,f4,f5]))
    a.keyboard.press('Escape'); a.wait_for_timeout(400)
    if not a.locator('.hstab').count(): a.click('#dock [data-k="1"]')
    a.click('.hstab [data-k=k]'); a.click('.hsk'); ok(until(lambda:a.locator('.pkst').is_visible()),'হিসাবের ভেতর থেকে পাকা খাতা খোলে'); a.click('dialog:last-of-type > header .ib'); a.wait_for_timeout(400); ok(a.locator('.hstab').is_visible(),'বন্ধ করলে হিসাবেই ফেরে')
    ok(not errs,'কোনো JS ভুল নেই '+str(errs[:3])); b.close()
print('RESULT',len(bad)); raise SystemExit(bool(bad))
