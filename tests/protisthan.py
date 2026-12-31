# প্রতিষ্ঠান, কাস্টমার/সাপ্লায়ার/পার্সন, পুরনো ফোনের সুরক্ষা, তাগাদা, বিবরণীর PDF (অ্যাপে ও লিঙ্কে)। tests/dev.sh চলা অবস্থায়
import time,json,subprocess,urllib.parse,random
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; V='http://localhost:8788'; bad=[]; errs=[]; WHO='prot%d'%random.randrange(10**6)
def ok(c,m):
    print('ok  ' if c else 'FAIL',m,flush=True)
    if not c: bad.append(m)
def until(f,s=15):
    t=time.time()
    while time.time()-t<s:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(.15)
    return False
KV="(async()=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});return new Promise(k=>{const r=d.transaction('kv').objectStore('kv').get('hisab');r.onsuccess=()=>k(r.result||{})})})()"
def pages(f):
    o=subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout; return int(o.split('Pages:')[1].split()[0]) if 'Pages:' in o else 0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(w=390,h=844,lang=None,dark=False,**k):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=w<900,is_mobile=w<900,timezone_id='Asia/Riyadh',color_scheme='dark' if dark else 'light',accept_downloads=True,**k); c.add_init_script("window.__chokh=1"); c.add_init_script("delete Navigator.prototype.share;delete Navigator.prototype.canShare;window.open=u=>{window.__open=u}"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'net::' not in m.text and 'status of' not in m.text else None); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(400)
        if lang:
            g.evaluate("async([l,dk])=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const t=d.transaction('kv','readwrite'),s=t.objectStore('kv'),q=s.get('prefs');q.onsuccess=()=>s.put({...q.result,lang:l,...(dk&&{theme:'dark'})},'prefs');await new Promise(k=>t.oncomplete=k)}",[lang,dark]); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(400)
        return c,g
    fine=lambda x:x.evaluate("[...document.querySelectorAll('dialog *,#list *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('svg')}).map(e=>e.className+e.textContent.slice(0,30)).slice(0,3)")
    shot=lambda g,n:(g.wait_for_timeout(450),g.screenshot(path=f'/tmp/pr-{n}.png'))
    def add(g,ty,name,tel=''):
        g.click('.pk-new'); g.click(f'.hsadd [data-t="{ty}"]'); g.wait_for_selector('#hs-name'); g.fill('#hs-name',name); g.fill('#hs-tel',tel); g.click('dialog:last-of-type .acts .main'); g.wait_for_selector('.hsone')
    def put(g,side,amt,what='',day=None):
        (g.locator('dialog >> nth=-1') if g.locator('dialog').count() else g.locator('#list')).locator(f'.pk-{side}').click(); g.wait_for_selector('#hs-amt'); g.fill('#hs-amt',amt); g.fill('#hs-what',what)
        if day: g.fill('#hs-day',day)
        g.click('#hs-go'); g.wait_for_selector('#hs-amt',state='detached'); g.wait_for_timeout(150)
    def back(g): g.click('.hsone > header .ib:last-child'); g.wait_for_selector('.hsone',state='detached'); g.wait_for_timeout(200)
    now=lambda g:g.inner_text('.hsreel [aria-selected=true]').strip()
    def org(g,n): g.wait_for_selector('.hsreel'); g.wait_for_timeout(150); g.evaluate('n=>{document.querySelector(".hsreel").scrollTop=n*30}',n); g.wait_for_selector(f'.hsreel div:nth-child({n+1})[aria-selected=true]'); g.wait_for_timeout(200)
    def pen(g): g.click('.hsorg .ib'); g.click('.hso[aria-current] .ib'); g.wait_for_selector('#hs-firm')
    def many(g):
        g.click('.hsorg .ib'); g.wait_for_selector('.hsos'); k=g.locator('.hso').count(); g.keyboard.press('Escape'); g.wait_for_selector('.hsos',state='detached'); return k
    def firm(g,n): g.click('.hsorg .ib'); g.click('.hsnew'); g.wait_for_selector('#hs-firm'); g.fill('#hs-firm',n); g.click('dialog:last-of-type .acts .main'); g.wait_for_selector('#hs-firm',state='detached'); g.wait_for_timeout(250)
    names=lambda g:sorted(g.locator('.pkb .pkn strong').all_inner_texts())
    ca,a=dev(); a.click('#dock [data-k="1"]'); a.wait_for_selector('.hsorg'); shot(a,'empty'); ok([x.strip() for x in a.locator('.pk-new').all_inner_texts()]==['কাস্টমার যোগ করুন'],'একটিই বোতাম'); a.click('.pk-new'); shot(a,'add'); ok([x.split('\n')[0] for x in a.locator('.hsadd button').all_inner_texts()]==['কাস্টমার','সাপ্লায়ার','পার্সন'],'চাপলে তিনটি পথ'); a.keyboard.press('Escape'); a.wait_for_timeout(300); ok(many(a)==1 and a.locator('.hsty').count()==0,'শুরুতে শুধু ব্যক্তিগত')
    add(a,'','আম্মা'); put(a,'gave','100'); ok('পার্সন' not in a.inner_text('.pkhd'),'প্রতিষ্ঠান ও ধরন না থাকলে বাড়তি কথা নেই'); back(a)
    firm(a,'আল বারাকাহ স্টোর'); ok(now(a)=='আল বারাকাহ স্টোর' and a.locator('.pkb').count()==0,'নতুন প্রতিষ্ঠান বাছা হয়, খালি')
    a.click('.pk-new'); a.click('.hsadd [data-t=c]'); a.wait_for_selector('#hs-name'); shot(a,'form'); ok(a.inner_text('dialog:last-of-type header h2')=='নতুন কাস্টমার' and a.inner_text('.hsat').strip()=='আল বারাকাহ স্টোর' and a.locator('#hs-org').count()==0,'ফর্মে ধরন ও প্রতিষ্ঠান দেখা যায়'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    add(a,'c','করিম স্টোর','0501234567'); put(a,'gave','1500','চাল ২ বস্তা','2026-11-10'); put(a,'got','500','নগদ','2026-11-20'); put(a,'gave','250.50','তেল'); shot(a,'cust'); ok('কাস্টমার' in a.inner_text('.hswh') and 'আল বারাকাহ স্টোর' in a.inner_text('.hswh'),'খাতার মাথায় প্রতিষ্ঠান ও ধরন'); ok(fine(a)==[],'খাতায় কিছু বাইরে যায় না '+str(fine(a)))
    ok('তাগাদা' in a.inner_text('.hsact [data-k=wa]'),'পাওনা থাকলে তাগাদার বোতাম'); a.click('.hsact [data-k=wa]'); m=urllib.parse.unquote(a.evaluate('window.__open')); ok('১,২৫০.৫০' in m and 'আল বারাকাহ স্টোর' in m and '966501234567' in m,'তাগাদায় ঠিক অঙ্ক, প্রতিষ্ঠানের নাম, ঠিক নম্বর')
    back(a); add(a,'s','মদিনা ট্রেডার্স'); put(a,'got','4000','মাল'); back(a); shot(a,'list'); ok(fine(a)==[],'তালিকায় কিছু বাইরে যায় না '+str(fine(a)))
    ok(names(a)==['করিম স্টোর','মদিনা ট্রেডার্স'] and '১,২৫০.৫০' in a.inner_text('.hssum') and '৪,০০০' in a.inner_text('.hssum') and '১০০' not in a.inner_text('.hssum .get'),'শুধু এই প্রতিষ্ঠানের মানুষ ও যোগফল')
    a.click('.hsty [data-t=c]'); ok(names(a)==['করিম স্টোর'] and '৪,০০০' not in a.inner_text('.hssum'),'শুধু কাস্টমার'); ok(a.locator('.hsty [data-t=""]').count()==0,'যে ধরনের কেউ নেই তার বোতামও নেই'); a.click('.hsty [data-t=all]'); ok(a.locator('.hsfind .ib').is_hidden(),'খালি খোঁজার ঘরে ✕ নেই'); a.fill('.hsq','আম্মা'); ok(until(lambda:a.locator('.pkb').count()==0),'অন্য প্রতিষ্ঠানের কেউ খোঁজায় আসে না'); a.fill('.hsq','করিম'); ok(a.locator('.hsfind .ib').is_visible() and a.locator('.pkb').count()==1,'লিখলে ✕ আসে'); a.click('.hsfind .ib')
    # দিনের খাতা আলাদা
    a.click('.hstab [data-k=d]'); put(a,'got','900'); ok('৯০০' in a.inner_text('.hsmo'),'প্রতিষ্ঠানের আয়'); org(a,0); ok('৯০০' not in a.inner_text('.hsmo'),'ব্যক্তিগত দিনের খাতায় আসে না'); put(a,'gave','33'); a.click('.hsr'); a.wait_for_selector('.hsd'); a.click('dialog:last-of-type .acts .main'); a.fill('#hs-amt','44'); a.click('#hs-go'); a.wait_for_selector('#hs-amt',state='detached'); ok(until(lambda:'৪৪' in a.inner_text('.hsmo')),'সংশোধন নিজের খাতায়ই'); org(a,1); ok('৯০০' in a.inner_text('.hsmo') and '৪৪' not in a.inner_text('.hsmo'),'প্রতিষ্ঠানেরটি আগের মতোই'); shot(a,'daily'); a.click('.hstab [data-k=k]'); ok(a.locator('.hsorg').is_hidden(),'পাকা খাতায় প্রতিষ্ঠানের সারি নেই'); a.click('.hstab [data-k=p]')
    ok(names(a)==['করিম স্টোর','মদিনা ট্রেডার্স'],'মানুষে ফিরলে একই প্রতিষ্ঠান'); a.reload(); a.wait_for_selector('#dock'); a.wait_for_timeout(500)
    if not a.locator('.hsorg').count(): a.click('#dock [data-k="1"]')
    ok(until(lambda:names(a)==['করিম স্টোর','মদিনা ট্রেডার্স']),'আবার খুললেও শেষ প্রতিষ্ঠান')
    # সরানো
    firm(a,'দোকান ২'); org(a,1); a.click('.pkb >> text=মদিনা'); a.click('.hsact [data-k=more]'); a.click('.menu button >> nth=0'); a.wait_for_selector('#hs-org'); a.select_option('#hs-org',label='দোকান ২'); a.click('dialog:last-of-type .hschips [data-v=c]'); a.click('dialog:last-of-type .acts .main'); a.wait_for_timeout(400); back(a); ok(names(a)==['করিম স্টোর'],'সরানোর পর আগেরটিতে নেই'); org(a,2); ok(names(a)==['মদিনা ট্রেডার্স'] and a.locator('.hsty').count()==0,'নতুন প্রতিষ্ঠানে, নতুন ধরনে')
    pen(a); shot(a,'firm'); a.click('dialog:last-of-type .rd'); ok('এখনো হিসাব আছে' in a.inner_text('dialog:last-of-type .err'),'হিসাব থাকলে প্রতিষ্ঠান মোছা যায় না'); a.keyboard.press('Escape'); a.wait_for_timeout(300); firm(a,'ভুল'); pen(a); a.click('dialog:last-of-type .rd'); a.click('dialog:last-of-type .acts .danger'); ok(until(lambda:a.locator('dialog').count()==0 and many(a)==3),'খালি প্রতিষ্ঠান মোছা যায়')
    # PDF
    org(a,1); a.click('.pkb'); a.click('.hsact [data-k=pdf]'); a.wait_for_selector('#hs-pdf'); shot(a,'paper'); ok(fine(a)==[],'PDF-এর ঘরে কিছু বাইরে যায় না '+str(fine(a))); ok(a.locator('#hs-by').count()==0,'প্রতিষ্ঠান থাকলে নাম চায় না')
    for l in ('bn','en','ar'):
        if not a.locator('#hs-pdf').count(): a.click('.hsact [data-k=pdf]')
        a.click('.hspaper .hschips [data-v=all]'); a.click(f'.hspaper .hschips [data-v={l}]')
        with a.expect_download(timeout=30000) as d: a.click('#hs-pdf')
        f=f'/tmp/pr-{l}.pdf'; d.value.save_as(f); ok(pages(f)==1 and 'করিম স্টোর' in d.value.suggested_filename,f'{l} PDF নামে: '+d.value.suggested_filename); a.wait_for_timeout(300)
    a.click('.hsact [data-k=pdf]'); a.click('.hspaper .hschips [data-v=now]')
    with a.expect_download(timeout=30000) as d: a.click('#hs-pdf')
    d.value.save_as('/tmp/pr-month.pdf'); a.wait_for_timeout(300); a.click('.hsact [data-k=pdf]'); a.click('.hspaper .hschips [data-v=own]'); a.fill('#hs-from','2026-12-20'); a.fill('#hs-to','2026-12-01'); a.click('#hs-pdf'); ok('শুরুর তারিখ' in a.inner_text('.hspaper .err'),'উল্টো তারিখ নেয় না'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    # লিঙ্ক, ভেতরে PDF
    a.click('.hsact [data-k=link]'); a.click('text=নতুন খুলুন'); a.wait_for_timeout(500); a.locator('dialog input >> visible=true').nth(0).fill(WHO); a.locator('dialog input >> visible=true').nth(1).fill('sonar1234'); a.click('dialog .acts .main >> visible=true'); a.wait_for_selector('#hs-link',timeout=15000); ok(a.locator('#hs-who').count()==0,'প্রতিষ্ঠানের লিঙ্কে নাম চায় না'); a.click('#hs-link'); a.wait_for_selector('.hslink .clink',timeout=15000); lid=a.inner_text('.hslink .clink').strip().split('/')[1]; a.keyboard.press('Escape'); a.wait_for_timeout(300)
    cx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,accept_downloads=True); x=cx.new_page(); x.on('pageerror',lambda e:errs.append('page '+str(e))); x.on('console',lambda m:errs.append('page '+m.text) if m.type=='error' else None); x.goto(V+'/'+lid); ok('আল বারাকাহ স্টোর পাবেন করিম স্টোর-এর কাছে' in x.inner_text('main') and x.locator('script').count()==0,'লিঙ্কে প্রতিষ্ঠানের নাম, পাতায় কোনো কোড নেই'); x.screenshot(path='/tmp/pr-pub.png'); x.click('.hpdf a'); x.wait_for_selector('.go'); x.wait_for_timeout(300); x.screenshot(path='/tmp/pr-st.png'); ok('১,২৫০.৫০' in x.inner_text('.sum'),'PDF-এর পাতায় ঠিক বাকি'); ok(x.evaluate('document.documentElement.scrollWidth<=innerWidth'),'পাতা আঁটে')
    with x.expect_download(timeout=30000) as d: x.click('.go')
    d.value.save_as('/tmp/pr-link.pdf'); ok(pages('/tmp/pr-link.pdf')==1,'কাস্টমার নিজেও PDF নামান'); j=x.request.get(V+'/api/hisab/open?id='+lid).json(); ok(set(j)=={'who','name','cur','lang','lines'} and '0501234567' not in json.dumps(j),'ফোন নম্বর বা নিজের কথা যায় না'); x.goto(V+'/statement?id=zzzz'); ok(until(lambda:'পাওয়া গেল না' in x.inner_text('main')),'ভুল লিঙ্কে স্পষ্ট কথা'); errs[:]=[e for e in errs if '404' not in e]
    # নাম বদলালে লিঙ্কেও
    back(a); pen(a); a.fill('#hs-firm','বারাকাহ ট্রেডিং'); a.click('dialog:last-of-type .acts .main'); ok(until(lambda:(x.goto(V+'/'+lid),'বারাকাহ ট্রেডিং পাবেন' in x.inner_text('main'))[1],30),'প্রতিষ্ঠানের নাম বদলালে লিঙ্কেও বদলায়')
    # পুরনো ফোন: প্রতিষ্ঠান চেনে না, নাম বদলে পাঠায়
    book=a.evaluate(f"{KV}.then(v=>Object.entries(v).find(([,b])=>b.name==='করিম স্টোর'))"); r=a.evaluate("""async id=>{const p=await (await fetch('/api/pull?v=3&since=0')).json(),x=p.items.find(i=>i.id===id),{org,ty,tu,...h}=x.data.hisab;h.name='করিম স্টোর ২';h.mu=Date.now();return (await fetch('/api/push',{method:'POST',headers:{'content-type':'application/json','x-app':'1'},body:JSON.stringify({items:[{kind:'hisab',id,base:x.rev,data:{hisab:h}}]})})).json()}""",book[0]); ok(r['out'][0]['status']=='ok','পুরনো ফোনের লেখা ওঠে')
    q=a.evaluate("async id=>(await (await fetch('/api/pull?v=3&since=0')).json()).items.find(i=>i.id===id).data.hisab",book[0]); ok(q['name']=='করিম স্টোর ২' and q['org']==book[1]['org'] and q['ty']=='c','পুরনো ফোন থেকে লিখলেও প্রতিষ্ঠান ও ধরন থাকে')
    # দ্বিতীয় ফোন
    cb,c=dev(); c.click('#dock [data-k="1"]'); add(c,'c','এই ফোনের'); c.click('.hsact [data-k=link]'); c.wait_for_timeout(500); c.locator('dialog input >> visible=true').nth(0).fill(WHO); c.locator('dialog input >> visible=true').nth(1).fill('sonar1234'); c.click('dialog .acts .main >> visible=true'); c.wait_for_selector('#hs-who',timeout=15000); c.keyboard.press('Escape'); c.wait_for_timeout(300); back(c); ok(until(lambda:many(c)==3),'অন্য ফোনে সব প্রতিষ্ঠান আসে'); ok(names(c)==['আম্মা','এই ফোনের'],'ব্যক্তিগত আলাদা থাকে '+str(names(c))); org(c,1); ok(until(lambda:names(c)==['করিম স্টোর ২']),'প্রতিষ্ঠানের কাস্টমারও')
    # পুরনো অ্যাপ হালনাগাদের পর: এখানকার খাতায় প্রতিষ্ঠান নেই, একবার নতুন করে আনে
    c.goto(V+'/privacy.html'); c.wait_for_timeout(400)
    c.evaluate("""async()=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const t=d.transaction('kv','readwrite'),s=t.objectStore('kv'),q=s.get('hisab');q.onsuccess=()=>{const v=q.result;for(const k in v){if(v[k].k==='o')delete v[k];else{delete v[k].org;delete v[k].ty;delete v[k].tu}}s.put(v,'hisab')};const z=s.getAllKeys();z.onsuccess=()=>{for(const k of z.result){const g=s.get(k);g.onsuccess=()=>{if(g.result&&g.result.hs===3){g.result.hs=1;s.put(g.result,k)}}}};await new Promise(k=>t.oncomplete=k);d.close()}"""); ok(not any(v['k']=='o' or 'org' in v for v in c.evaluate(KV).values()),'পুরনো অ্যাপের অবস্থা'); c.goto(U); c.wait_for_selector('#dock'); c.wait_for_timeout(1500)
    if not c.locator('.hsorg').count(): c.click('#dock [data-k="1"]')
    ok(until(lambda:many(c)==3 and names(c)==['করিম স্টোর ২']),'হালনাগাদের পর প্রতিষ্ঠান ফিরে আসে, কিছু মেশে না')
    # বড় খাতা: পাতা ভাঙা
    a.evaluate("""async()=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const t=d.transaction('kv','readwrite'),s=t.objectStore('kv'),q=s.get('hisab');q.onsuccess=()=>{const v=q.result,u=Date.now(),L={};for(let i=0;i<120;i++)L['q'+i]={d:i%3?1:-1,a:(i+1)*1234567,n:i%7?'মাল '+i:'লম্বা বিবরণ, যেখানে কয়েক সারি লাগে: চাল, ডাল, তেল, নুন, চিনি, আটা আর সঙ্গে গাড়ি ভাড়া ও শ্রমিকের মজুরি '+i,day:'2026-10-'+String(1+i%28).padStart(2,'0'),at:u+i,u};v.boro={k:'p',name:'বড় খাতা',tel:'',cur:'SR',note:'',due:'',del:0,made:u,mu:u,rev:1,lines:L};s.put(v,'hisab')};await new Promise(k=>t.oncomplete=k)}"""); a.reload(); a.wait_for_selector('#dock'); a.wait_for_timeout(500)
    if not a.locator('.hsorg').count(): a.click('#dock [data-k="1"]')
    org(a,0); a.click('.pkb >> text=বড় খাতা'); a.click('.hsact [data-k=pdf]'); a.fill('#hs-by','আজহারুল ইসলাম')
    with a.expect_download(timeout=90000) as d: a.click('#hs-pdf')
    d.value.save_as('/tmp/pr-big.pdf'); ok(3<=pages('/tmp/pr-big.pdf')<=8,'১২০ লেনদেনের PDF: %d পাতা'%pages('/tmp/pr-big.pdf'))
    # মাপ
    for w_,l,dk in ((320,'bn',0),(320,'en',0),(390,'ar',0),(390,'en',1),(1280,'bn',0)):
        cc,g=dev(w_,844,l,bool(dk)); g.click('#dock [data-k="1"]' if w_<700 else '.q-hisab >> visible=true'); g.wait_for_selector('.hsorg'); firm(g,'Al Barakah Trading and Contracting Establishment'); add(g,'c','Abdullah Al Mamun Chowdhury'); put(g,'gave','1234567890.55'); f1=fine(g); shot(g,f'{w_}{l}b'); g.click('.hsact [data-k=pdf]'); g.wait_for_timeout(300); f2=fine(g); shot(g,f'{w_}{l}p'); g.keyboard.press('Escape'); g.wait_for_timeout(300); back(g); f3=fine(g); shot(g,f'{w_}{l}a'); g.click('.pk-new'); g.wait_for_timeout(300); f5=fine(g); shot(g,f'{w_}{l}q'); g.click('.hsadd [data-t=s]'); g.wait_for_timeout(300); f4=fine(g); g.keyboard.press('Escape'); g.wait_for_timeout(300); g.click('.hsorg .ib'); g.wait_for_timeout(300); f6=fine(g); shot(g,f'{w_}{l}o'); ok([f1,f2,f3,f4,f5,f6]==[[]]*6,f'{w_} চওড়া, {l}: কিছু বাইরে যায় না '+str([f1,f2,f3,f4,f5,f6])); cc.close()
    # অনেক প্রতিষ্ঠান: তালিকা আঙুলে স্ক্রল হয়, পেছনের পাতা নয়; যোগের বোতাম সবসময় সামনে
    cc,g=dev(); g.click('#dock [data-k="1"]')
    for i in range(9): firm(g,f'প্রতিষ্ঠান নম্বর {i+1}')
    # বাক্সের ভেতরেই আঙুলে ঘোরে
    r=g.locator('.hsreel').bounding_box(); s=cc.new_cdp_session(g); ST=lambda:g.evaluate("document.querySelector('.hsreel').scrollTop"); ok(r['height']<=56 and now(g)=='প্রতিষ্ঠান নম্বর 9','বাক্স ছোট, শেষটি বাছা')
    def drag(dy,hold=None,x=180):
        y=r['y']+28; s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for i in range(1,11): s.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+dy*i/10}]}); g.wait_for_timeout(16)
        if hold: hold()
        s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); g.wait_for_timeout(1300)
    org(g,0); drag(-60); n1=now(g); ok(n1!='ব্যক্তিগত' and g.locator('dialog').count()==0 and ST()%30==0,'আঙুলে ঘোরালে প্রতিষ্ঠান বদলায়, জানালা খোলে না: '+n1)
    st=[]; drag(-70,lambda:(st.append(ST()),g.evaluate("dispatchEvent(new Event('ilm-hisab'))"),g.wait_for_timeout(500),st.append(ST()))); ok(abs(st[0]-st[1])<2 and st[0]>0,'আঙুল রাখা অবস্থায় সিঙ্ক এলেও ছেঁড়ে না '+str(st)); n2=now(g); ok(n2!=n1,'আবার ঘোরালে আরও এগোয়: '+n2); shot(g,'reel'); drag(400); drag(400); ok(now(g)=='ব্যক্তিগত','উল্টো টানে শুরুতে')
    g.locator('.hsreel div >> nth=1').click(position={'x':30,'y':3},force=True); ok(until(lambda:now(g)=='প্রতিষ্ঠান নম্বর 1'),'নিচের আবছা নামে চাপলেও যায়'); g.focus('.hsreel'); g.keyboard.press('ArrowDown'); ok(until(lambda:now(g)=='প্রতিষ্ঠান নম্বর 2'),'তীর চিহ্নেও'); g.reload(); g.wait_for_selector('#dock'); g.wait_for_timeout(500)
    if not g.locator('.hsorg').count(): g.click('#dock [data-k="1"]')
    g.wait_for_timeout(400); ok(now(g)=='প্রতিষ্ঠান নম্বর 2' and ST()==60,'আবার খুললে চাকা ঠিক জায়গায়'); g.click('.hstab [data-k=k]'); g.click('.hstab [data-k=p]'); g.wait_for_timeout(300); ok(ST()==60,'পাকা খাতা ঘুরে এলেও'); org(g,9)
    g.click('.hsorg .ib'); g.wait_for_timeout(400); r=g.locator('.hsos').bounding_box(); s=cc.new_cdp_session(g); T=lambda:g.evaluate("document.querySelector('.hsos').scrollTop"); ok(T()>0 and g.locator('.hso[aria-current]').is_visible(),'খোলার সময় বাছাটি চোখের সামনে'); g.evaluate("document.querySelector('.hsos').scrollTop=0"); y=r['y']+r['height']-30
    s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':180,'y':y}]})
    for i in range(1,11): s.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':180,'y':y-i*18}]}); g.wait_for_timeout(16)
    s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); g.wait_for_timeout(700); shot(g,'scroll'); ok(T()>100,'আঙুলে তালিকা স্ক্রল হয় %d'%T()); q=T(); g.evaluate("dispatchEvent(new Event('ilm-hisab'))"); g.wait_for_timeout(400); ok(T()==q,'সিঙ্ক হলেও জায়গা থেকে সরে না'); n=g.locator('.hsnew').bounding_box(); ok(n['y']+n['height']<844 and g.locator('.hso').count()==10,'যোগের বোতাম সামনেই'); cc.close()
    ok(not errs,'কোনো JS ভুল নেই '+str(errs[:3])); b.close()
print('RESULT',len(bad)); raise SystemExit(bool(bad))
