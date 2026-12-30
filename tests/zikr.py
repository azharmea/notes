# যিক্‌রের পাতা (notes.ilmchat.com/zikr) ও অ্যাপের ভেতরের একই পাতা। tests/dev.sh চলা অবস্থায়
import re,sys,json,subprocess,time
from playwright.sync_api import sync_playwright
V='http://localhost:8788'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
subprocess.run('ffmpeg -y -loglevel error -f lavfi -i "sine=frequency=300:duration=30" -ar 44100 -b:a 64k /tmp/z30.mp3',shell=True); MP=open('/tmp/z30.mp3','rb').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    def dev(at='2026-12-30T05:30:00Z',w=393,h=851,**k):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=w<500,is_mobile=w<500,timezone_id='Asia/Riyadh',permissions=['clipboard-read','clipboard-write'],**k); c.add_init_script("delete Navigator.prototype.share"); c.clock.install(time=at) if at else None; g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' and 'net::' not in m.text and 'status of' not in m.text else None); g.req=[]; c.route('**/api/tilawat/**',lambda r:(g.req.append(r.request.url.split('rifai/')[1]),r.fulfill(body=MP,content_type='audio/mpeg'))); return c,g
    c,g=dev(); g.goto(V+'/zikr'); g.wait_for_selector('.big'); W=lambda n:(g.clock.run_for(n),g.wait_for_timeout(60)); T=lambda s:g.inner_text(s)
    ok(g.locator('.big').first.get_attribute('data-k')=='m' and 'এখন সময়' in T('.big.m') and 'এখন সময়' not in T('.big.e'),'সকালে সকালের কার্ড আগে'); ok(g.locator('#seo').count()==0 and 'আজহারুল ইসলাম' in T('.home footer'),'সংকলকের নাম'); g.screenshot(path='/tmp/s/zk1.png')
    raw=g.request.get(V+'/zikr').text(); ok(raw.count('<h3>')==36 and 'og:image' in raw and 'اَصْبَحْنَا' in raw,'Google-এর জন্য লেখা পাতাতেই আছে')
    # গোনা
    g.click('.big.m'); g.wait_for_selector('.zk'); ok(T('h2')=='আয়াতুল কুরসী' and T('.sec b')=='১/১৮' and g.url.endswith('#m-1'),'প্রথম যিক্‌র'); g.click('.cnt'); W(500); ok(T('h2')=='সূরা আল-ইখলাস','একবারেরটি চাপলেই পরেরটি')
    g.click('.cnt'); W(50); g.click('.cnt'); W(50); ok(T('.cnt').replace('\n','')=='২/৩' and T('h2')=='সূরা আল-ইখলাস','২/৩'); g.reload(); g.wait_for_selector('.zk'); ok(T('.cnt').replace('\n','')=='২/৩','বন্ধ করে খুললেও গোনা থাকে'); g.click('.cnt'); W(100); ok(g.locator('.cnt.ok').count()==1,'তিনবারে পূর্ণ'); W(800); ok(T('h2')=='সূরা আল-ফালাক','তারপর নিজেই পরেরটি')
    for _ in range(3): g.keyboard.press(' '); W(30)
    W(800); ok(T('h2')=='সূরা আন-নাস','কিবোর্ডেও গোনা যায়'); g.go_back(); g.wait_for_selector('.home'); ok('১৮টির মধ্যে ৩টি পড়েছেন' in T('.big.m'),'সূচিতে অগ্রগতি')
    g.evaluate("()=>{const z=JSON.parse(localStorage.zikr);for(let i=0;i<17;i++)z.done['m'+i]=100;z.done.m17=98;localStorage.zikr=JSON.stringify(z)}"); g.reload(); g.wait_for_selector('.big'); g.click('.big.m'); ok(T('h2').startswith('সুবহা-নাল্লা-হি') and '৯৮' in T('.cnt'),'যেখানে বাকি সেখান থেকেই'); g.click('.cnt'); W(30); g.click('.cnt'); W(900); ok(T('.fin h2')=='আলহামদুলিল্লাহ','শেষ হলে আলহামদুলিল্লাহ'); g.screenshot(path='/tmp/s/zk2.png'); g.go_back(); g.wait_for_selector('.home'); ok('আজ পড়া হয়েছে' in T('.big.m') and 'এখন সময়' not in T('.big.m'),'পড়া হয়েছে লেখা'); c.close()
    for t,k,m in (('2026-12-30T13:30:00Z','e','আসরের পর বিকালেরটি আগে'),('2026-12-30T22:30:00Z','e','রাত দেড়টাতেও বিকালেরটি')):
        c,g=dev(t); g.add_init_script("if(!localStorage.zikr)localStorage.zikr=JSON.stringify({day:'2026-12-30',done:{e0:1}})"); g.goto(V+'/zikr'); g.wait_for_selector('.big'); ok(g.locator('.big').first.get_attribute('data-k')==k and '১৬টির মধ্যে ১টি' in T('.big.e'),m); c.close()
    c,g=dev('2026-12-31T04:30:00Z'); g.add_init_script("if(!localStorage.zikr)localStorage.zikr=JSON.stringify({day:'2026-12-30',done:{m0:1}})"); g.goto(V+'/zikr'); g.wait_for_selector('.big'); ok('১৮টি যিক্‌র' in T('.big.m'),'পরদিন নতুন করে শুরু'); c.close()
    # সকাল-বিকালের আলাদা রূপ, শব্দে শব্দে, আওয়াজ
    c,g=dev(None); g.goto(V+'/zikr#e-7'); g.wait_for_selector('.zk'); ok('ٱلۡمَصِيرُ' in T('.ar') and 'আমসাইনা' in T('h2'),'বিকালের রূপ'); ok(g.locator('.ply').count()==1 and 'islamhouse.com' in T('.cr'),'বিকালের দোয়ারও আওয়াজ, সূত্র লেখা'); g.goto(V+'/zikr#e-6'); g.reload(); g.wait_for_selector('.zk'); ok(g.locator('.ply').count()==0 and 'রেকর্ডে নেই' in T('.cr'),'রেকর্ডে না থাকলে বোতাম নেই, কারণ লেখা'); g.goto(V+'/zikr#m-7'); g.reload(); g.wait_for_selector('.zk'); ok('شُورُ' in T('.ar'),'সকালের রূপ')
    g.goto(V+'/zikr#m-2'); g.reload(); g.wait_for_selector('.ply'); g.click('.ply'); g.wait_for_timeout(700); ok(T('.ply').strip()=='থামান' and g.req[0]=='001001.mp3','আগে বিসমিল্লাহ'); ok('হানি আর-রিফাই' in T('.cr'),'ক্বারীর নাম'); g.click('.ply'); g.wait_for_timeout(100); ok(T('.ply').strip()=='শুনুন','থামে')
    g.click('.w >> nth=0'); g.wait_for_timeout(400); a=g.locator('.w.on').evaluate_all('x=>x.map(e=>e.dataset.i)'); g.wait_for_timeout(2300); ok(a==['0','1'] and g.locator('.w.on').count()==0,'সময় আলাদা না থাকলে দুই শব্দ একসঙ্গে, তারপর থামে '+str(a)); g.click('.w >> nth=2'); g.wait_for_timeout(300); a=g.locator('.w.on').evaluate_all('x=>x.map(e=>e.dataset.i)'); g.wait_for_timeout(1200); ok(a==['2'] and g.locator('.w.on').count()==0,'পরের শব্দ একাই')
    g.goto(V+'/zikr#m-1'); g.reload(); g.wait_for_selector('.ply'); g.req.clear(); g.click('.ply'); seen=set()
    for _ in range(60): g.wait_for_timeout(100); seen|=set(g.locator('.w.on').evaluate_all('x=>x.map(e=>+e.dataset.i)'))
    ok(g.req==['002255.mp3'] and seen and sorted(seen)==list(range(min(seen),max(seen)+1)) and max(seen)>=2,'বাজার সঙ্গে শব্দ রঙিন '+str(sorted(seen))); g.click('.seg button >> nth=1'); g.wait_for_selector('.wc'); ok(g.locator('.wc').count()==50 and g.locator('.w').count()==0,'শব্দে শব্দে ৫০ ঘর'); g.click('.wc >> nth=5'); g.wait_for_timeout(250); a=g.locator('.wc.on').evaluate_all('x=>x.map(e=>e.dataset.i)'); g.wait_for_timeout(2500); ok(a==['5'] and g.locator('.wc.on').count()==0,'এক শব্দে চাপলে শুধু সেটি, তারপর থামে')
    g.reload(); g.wait_for_selector('.wc'); ok(True,'শব্দে শব্দের পছন্দ মনে থাকে'); g.click('[aria-label=তালিকা]'); g.click('.in li button >> nth=14'); g.wait_for_timeout(300); ok(T('h2')=='চারটি ভারী কালেমা' and g.locator('.sht').count()==0,'তালিকা থেকে যাওয়া'); g.go_back(); g.wait_for_selector('.home'); ok(True,'পেছনে গেলে সূচি')
    g.click('.gear'); g.click('.ths [data-v=dark]'); ok(g.locator('.z').get_attribute('data-th')=='dark','কালো পাতা'); g.click('.set .pill >> nth=0'); g.wait_for_selector('.set .pill:has-text("ফোনে আছে")'); ok(len(g.evaluate("caches.open('zikr-awaz').then(c=>c.keys()).then(k=>k.map(x=>x.url))"))==18,'সব আওয়াজ ফোনে'); g.go_back(); g.wait_for_timeout(200); g.screenshot(path='/tmp/s/zk3.png')
    g.click('.home .pill'); g.wait_for_timeout(200); ok('notes.ilmchat.com/zikr' in g.evaluate('navigator.clipboard.readText()'),'পাঠানোর লেখা')
    # দোয়ার রেকর্ড: আসল ফাইল, ঠিক জায়গা থেকে শুরু, ঠিক জায়গায় শেষ; ফোনে না থাকলে শুধু দরকারি অংশ আসে
    k,q=dev(None); rg=[]; q.on('request',lambda r:rg.append(r.headers.get('range')) if '/api/zikr/' in r.url else None); q.add_init_script("const p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.AU=this;return p.call(this)}")
    q.goto(V+'/zikr#m-13'); q.wait_for_selector('.ply'); q.click('.ply'); seen=set(); t0=[]
    for _ in range(145):
        q.wait_for_timeout(100); x=q.evaluate("[AU.currentTime,AU.paused,document.querySelector('#zikr').shadowRoot.querySelector('.sec b').textContent]")
        if x[2]!='১৩/১৮': break
        t0.append(x); seen|=set(q.locator('.w.on').evaluate_all('x=>x.map(e=>+e.dataset.i)'))
        if x[1] and x[0]>460 and q.inner_text('.ply').strip()=='শুনুন': break
    v=[x[0] for x in t0 if x[0]>1]; ok(v and 456<=v[0]<458.5 and 467<=v[-1]<467.6,'রদ্বীতু: শুরু ও শেষ ঠিক %.2f-%.2f'%(v[0],v[-1])); ok(seen==set(range(7)),'সাতটি শব্দই রঙিন হয় '+str(seen)); r_=q.request.get(V+'/api/zikr/hisn-027.mp3',headers={'Range':'bytes=3000000-3000099'}); ok(rg[0]=='bytes=0-' and r_.status==206 and r_.headers['content-range']=='bytes 3000000-3000099/5235926' and len(r_.body())==100,'পুরো ফাইলের অপেক্ষা নয়, টুকরো করে আসে')
    for _ in range(50):
        if q.evaluate("caches.open('zikr-awaz').then(c=>c.keys()).then(k=>k.some(x=>x.url.includes('hisn')))"): break
        q.wait_for_timeout(200)
    else: ok(False,'শোনার পরে ফোনে থাকে')
    n=len(rg); q.goto(V+'/zikr#e-7'); q.reload(); q.wait_for_selector('.ply'); q.click('.ply'); q.wait_for_timeout(1500); x=q.evaluate('AU.currentTime'); ok(242.6<=x<245 and len(rg)==n,'বিকালের শব্দ, ফোন থেকেই %.2f'%x); q.click('.ply'); q.click('.w >> nth=10'); q.wait_for_timeout(500); a=q.evaluate('AU.currentTime'); q.wait_for_timeout(1600); ok(249<=a<250.3 and q.evaluate('AU.paused') and q.evaluate('AU.currentTime')<250.5,'শেষ শব্দ আলাদা বাজে ও থামে'); k.close()
    # অফলাইন
    g.evaluate("navigator.serviceWorker.ready"); g.wait_for_timeout(1500); g.reload(); g.wait_for_selector('.big'); g.req.clear(); c.set_offline(True); g.reload(); g.wait_for_selector('.big',timeout=8000); g.goto(V+'/zikr#m-1'); g.reload(); g.wait_for_selector('.ply'); g.click('.ply'); g.wait_for_timeout(1500); ok(g.locator('.on').count()==1 and not g.req,'নেট ছাড়া পাতা, হরফ ও আওয়াজ'); ok(g.evaluate("document.fonts.check('20px \"Q Hafs\"','قل')"),'আরবি হরফও'); c.set_offline(False); c.close()
    # এক পাতায় আরবি ও অর্থ, থিম, আকার, ধরন
    SH="document.querySelector('#zikr').shadowRoot"; miss=[]; mn=[]
    c,g=dev(None,393,800)
    for k,n in (('m',18),('e',16),('d',2)):
        g.goto(V+f'/zikr#{k}-1'); g.reload(); g.wait_for_selector('.zk'); g.wait_for_timeout(350)
        for i in range(1,n+1):
            r=g.evaluate("()=>{const s="+SH+",q=x=>s.querySelector(x).getBoundingClientRect();return [q('.mn').bottom,q('.bar').top,parseFloat(getComputedStyle(s.querySelector('.ar p:last-child')).fontSize),s.querySelector('h2').textContent]}"); mn.append(r[2])
            if r[0]>r[1]+15: miss.append((k,i,r[3],round(r[0]-r[1])))
            if i<n: g.keyboard.press('ArrowRight'); g.wait_for_timeout(40)
    print('এক পাতায় ধরেনি',miss); ok(len(miss)<=2 and min(mn)>=23,'আরবি ও পুরো অর্থ এক পাতায়, হরফ অন্তত ২৩ '+str((len(miss),min(mn),max(mn))))
    g.goto(V+'/zikr#m-5'); g.reload(); g.wait_for_selector('.zk'); g.wait_for_timeout(300); FF=lambda:float(g.evaluate(SH+".querySelector('.ar').style.getPropertyValue('--f')")[:-2]); f0=FF(); g.click('.aa'); g.click('.lk .seg >> nth=0 >> button >> nth=3'); f1=FF(); ok(f1>f0,'Aa থেকে লেখা সঙ্গে সঙ্গে বড় %s %s'%(f0,f1)); g.click('.lk .seg >> nth=0 >> button >> nth=1')
    for t in ('light','kagoj','sobuj','rat','dark'):
        g.click(f'.ths [data-v={t}]'); g.wait_for_timeout(60); ok(g.locator('.z').get_attribute('data-th')==t,'থিম '+t)
        cr=g.evaluate("()=>{const c=getComputedStyle("+SH+".querySelector('.z')),L=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},F=k=>{let h=c.getPropertyValue(k).trim();return L(h.length<5?'#'+[...h.slice(1)].map(x=>x+x).join(''):h)},R=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);return Math.min(R(F('--dim'),F('--bg')),R(F('--dim'),F('--soft')))}"); ok(cr>=4.3,t+' পড়ার মতো রঙের তফাত %.1f'%cr); g.screenshot(path=f'/tmp/s/zth-{t}.png')
    g.click('.lk .seg >> nth=1 >> button >> nth=1'); g.wait_for_timeout(100); ok('اَللّٰهُمَّ' in T('.ar') and g.locator('.z').get_attribute('data-sc')=='n','নূরানী ধরনও আছে'); g.go_back(); g.wait_for_timeout(300); ok(g.locator('.lk').count()==0 and g.locator('.zk').count()==1,'পেছনে চাপলে শুধু জানালা বন্ধ'); g.screenshot(path='/tmp/s/z-nurani.png'); g.reload(); g.wait_for_selector('.zk'); ok('اَللّٰهُمَّ' in T('.ar') and g.locator('.z').get_attribute('data-th')=='dark','পছন্দ মনে থাকে'); c.close()
    c,g=dev(None,393,800)
    for i in (1,2,5,6,10,13,15): g.goto(V+f'/zikr#m-{i}'); g.reload(); g.wait_for_selector('.zk'); g.wait_for_timeout(350); g.screenshot(path=f'/tmp/s/zp{i}.png')
    g.click('.seg button >> nth=1'); g.wait_for_timeout(200); g.screenshot(path='/tmp/s/zpw.png'); g.click('.aa'); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/zpa.png'); c.close()
    # ডানে-বামে টানা, আর একটানা আওয়াজ
    c,g=dev(None); cdp=c.new_cdp_session(g); g.goto(V+'/zikr#m-1'); g.wait_for_selector('.zk'); ok('বাঁ দিকে টানুন' in T('.tst'),'প্রথমবার একবার বলে দেয়'); ok(g.evaluate("(()=>{const s=document.querySelector('#zikr').shadowRoot;return [...s.querySelectorAll('.nb')].every(b=>b.getBoundingClientRect().width<=1)&&s.querySelector('.cnt').getBoundingClientRect().width>70})()"),'ফোনে নিচে শুধু গোনার বোতাম')
    def drag(x0,x1,y0=400,y1=400,slow=12):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y0}]})
        for q_ in range(1,slow+1): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*q_/slow,'y':y0+(y1-y0)*q_/slow}]}); g.wait_for_timeout(16)
        if drag.shot: g.screenshot(path='/tmp/s/z-drag.png'); drag.shot=False
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); g.wait_for_timeout(520)
    drag.shot=True; drag(320,80); ok(T('.sec b')=='২/১৮','বাঁ দিকে টানলে পরেরটি'); drag(80,320); ok(T('.sec b')=='১/১৮','ডান দিকে টানলে আগেরটি'); drag(80,320); ok(T('.sec b')=='১/১৮' and g.evaluate("document.querySelector('#zikr').shadowRoot.querySelector('main').style.transform")=='','প্রথমটিতে আগে কিছু নেই, পাতা জায়গায় ফেরে'); drag(220,180,slow=30); ok(T('.sec b')=='১/১৮','অল্প টানলে বদলায় না'); drag(200,170,600,250); ok(T('.sec b')=='১/১৮' and g.evaluate("document.querySelector('#zikr').shadowRoot.querySelector('.z').scrollTop")>100,'ওপর-নিচের স্ক্রল আগের মতো')
    g.goto(V+'/zikr#m-18'); g.reload(); g.wait_for_selector('.zk'); drag(320,80); ok(g.locator('.fin').count()==1,'শেষেরটির পরে শেষের পাতা'); drag(80,320); ok(T('.sec b')=='১৮/১৮','সেখান থেকেও ফেরা যায়'); c.close()
    c,g=dev(None); g.add_init_script("const o=HTMLMediaElement.prototype.play;window.N=[];HTMLMediaElement.prototype.play=function(){if(!this.src.startsWith('data:'))N.push(document.querySelector('#zikr').shadowRoot.querySelector('.sec b')?.textContent);const r=o.call(this);this.playbackRate=16;return r}"); g.goto(V+'/zikr#e-4'); g.wait_for_selector('.ply'); g.evaluate("localStorage.zikr=JSON.stringify({...JSON.parse(localStorage.zikr),done:{}})"); g.click('.ply'); got=[]; t0=time.time()
    while time.time()-t0<100:
        x=T('.sec b') if g.locator('.sec b').count() else '-'; 
        if not got or got[-1]!=x: got.append(x)
        if x=='৯/১৬': break
        g.wait_for_timeout(100)
    N=g.evaluate('N'); d=json.loads(g.evaluate('localStorage.zikr'))['done']; ok(got==['৪/১৬','৫/১৬','৬/১৬','৭/১৬','৮/১৬','৯/১৬'],'একটানা নিজেই পরেরটিতে যায় '+str(got)); ok(d.get('e3')==3 and d.get('e4')==1 and d.get('e6')==1 and 'e5' not in d and 'e7' not in d,'তিনবারেরটি তিনবার বাজে ও গোনে; আওয়াজ নেই এমনটি না-পড়া থাকে '+str(d)); ok(N.count('৪/১৬')==21 and '৬/১৬' not in N,'বারের সংখ্যা ঠিক '+str(N.count('৪/১৬')))
    g.wait_for_selector('.ply[aria-pressed=true]'); g.click('.ply'); g.wait_for_timeout(1500); x=T('.sec b'); g.wait_for_timeout(3000); ok(T('.sec b')==x and T('.ply').strip()=='শুনুন','থামালে থামেই থাকে'); g.click('.ply'); g.wait_for_timeout(400); g.keyboard.press('ArrowRight'); g.wait_for_timeout(500); ok(T('.sec b')=='১০/১৬' and T('.ply').strip()=='থামান','শোনার মধ্যে সামনে গেলে সেটি বাজে'); g.click('.w >> nth=1'); g.wait_for_timeout(2500); ok(T('.sec b')=='১০/১৬' and T('.ply').strip()=='শুনুন','এক শব্দে চাপলে টানা শোনা থামে'); g.go_back(); g.wait_for_timeout(1500); ok(g.locator('.home').count()==1 and g.evaluate('N.length')==g.evaluate('new Promise(r=>setTimeout(()=>r(N.length),1500))'),'বাইরে গেলে আওয়াজ থামে'); c.close()
    # মাপ
    for w,h in ((320,568),(393,851),(768,1024),(1280,800)):
        for z in (1,1.36):
            c,g=dev(None,w,h); g.add_init_script("localStorage.zikr=JSON.stringify({z:%s,w:%s})"%(z,'true' if w!=393 else 'false')); wide=[]
            for k,n in (('m',18),('e',16),('d',2)):
                for i in range(1,n+1):
                    if i==1 and k=='m': g.goto(V+'/zikr#m-1'); g.wait_for_selector('.zk')
                    r=g.evaluate("()=>{const z=document.querySelector('#zikr').shadowRoot.querySelector('.z'),R=[...z.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&!e.closest('svg')&&(r.right>innerWidth+1||r.left<-1)});return R.slice(0,2).map(e=>e.className+':'+e.textContent.slice(0,20))}"); r and wide.append((k,i,r)); 
                    if i==n: g.goto(V+'/zikr#'+{'m':'e-1','e':'d-1','d':'m-1'}[k]); g.reload(); g.wait_for_selector('.zk')
                    else: g.keyboard.press('ArrowRight')
            ok(not wide,f'{w} মাপ {z}: কিছু বাইরে যায় না {wide[:2]}'); c.close()
    # অ্যাপের ভেতরে
    c,g=dev('2026-12-30T05:30:00Z'); g.goto(V+'/'); g.wait_for_selector('.row'); g.wait_for_selector('.zkc'); W(800); g.screenshot(path='/tmp/s/zk4.png'); ok('সকালের যিক্‌র' in T('.zkc') and '১৮টি' in T('.zkc'),'শুরুর পাতায় কার্ড'); g.click('.zkc'); g.wait_for_selector('#zikr .zk'); ok(T('#zikr h2')=='আয়াতুল কুরসী' and '#' not in g.url,'কার্ডে চাপলে সোজা যিক্‌র'); g.click('.cnt'); W(500); g.go_back(); g.wait_for_selector('#zikr .home'); g.go_back(); W(300); ok(g.locator('#zikr').count()==0 and g.locator('.row').first.is_visible() and '১৮টির মধ্যে ১টি' in T('.zkc'),'পেছনে সূচি, তারপর অ্যাপ; কার্ডে অগ্রগতি')
    g.click('.top [aria-label="মেনু"]'); W(400); g.click('#side >> text=যিক্‌র'); g.wait_for_selector('#zikr .home'); g.click('#zikr [aria-label=বন্ধ]'); W(300); ok(g.locator('#zikr').count()==0,'মেনু থেকে খোলা, ✕ দিয়ে বন্ধ'); g.click('#dock [data-k="2"]'); W(600); ok('সকালের যিক্‌র' in T('.zkc'),'কুরআনের পাতাতেও আছে'); c.close()
    c,g=dev('2026-12-30T10:00:00Z'); g.goto(V+'/'); g.wait_for_selector('.row'); W(1500); ok(g.locator('.zkc').count()==0,'দুপুরে শুরুর পাতায় নেই'); g.click('#dock [data-k="2"]'); W(600); ok('সকাল ও বিকালের' in T('.zkc'),'তবে কুরআনের পাতায় সবসময়'); c.close()
    c,g=dev('2026-12-30T05:30:00Z',user_agent='Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile IlmDaftarApp/2.0.14'); c.add_init_script("window.__c=[];window.IlmApp=new Proxy({info(){return '{\"notif\":true}'},schedule(x){__c.push(['s',JSON.parse(x).items.length])},openUrl(u){__c.push(['u',u])}},{get:(o,k)=>o[k]||(()=>null),has:()=>true})"); g.goto(V+'/'); g.wait_for_selector('.zkc'); g.click('.zkc'); g.wait_for_selector('#zikr .zk'); g.click('[aria-label="এই যিক্‌রটি পাঠান"]'); ok(any(x[0]=='u' and x[1].startswith('https://wa.me/?text=') and '%23m-1' in x[1] for x in g.evaluate('__c')),'অ্যাপ থেকে WhatsApp'); g.go_back(); g.click('#zikr .gear'); g.click('#zikr [role=switch]'); W(200); ok(g.evaluate('__c').__str__().count("['s', 180]")>=1 or g.evaluate('__c')[-1][1]>=178,'মনে করানো চালু '+str(g.evaluate('__c')[-1])); g.click('#zikr [role=switch]'); W(100); ok(g.evaluate('__c')[-1]==['s',0],'বন্ধও হয়'); c.close()
    b.close()
print('ERR',errs[:5]); ok(not errs,'কনসোলে ভুল নেই'); print('RESULT',len(bad)); sys.exit(1 if bad else 0)
