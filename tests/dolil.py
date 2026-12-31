# লেনদেনের কাগজ (ছবি, পেস্ট, PDF) আর সব জায়গায় দিন/মাস/সাল। tests/dev.sh চলা অবস্থায়
import time,json,re,random,io
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; V='http://localhost:8788'; bad=[]; errs=[]; WHO='dol%d'%random.randrange(10**6)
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
im=Image.new('RGB',(900,3600),'white'); d=ImageDraw.Draw(im)
for i in range(60): d.text((40,40+i*58),f'INVOICE line {i}   2000 SAR',fill='black')
b_=io.BytesIO(); im.save(b_,'PNG'); PNG=b_.getvalue(); open('/tmp/chalan.png','wb').write(PNG); open('/tmp/not.pdf','wb').write(b'hello'); open('/tmp/big.pdf','wb').write(b'%PDF-1.4'+b'0'*11_000_000); open('/tmp/a.txt','w').write('x')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    q=b.new_page(); q.set_content('<h1>Invoice 2000 SAR</h1><p style="page-break-after:always">1</p><h1>2</h1>'); q.pdf(path='/tmp/chalan.pdf'); q.close()
    def dev(w=392,h=851,lang=None,**k):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=w<900,is_mobile=w<900,timezone_id='Asia/Riyadh',locale='en-US',accept_downloads=True,**k); c.add_init_script("window.__chokh=1"); c.add_init_script("delete Navigator.prototype.share;delete Navigator.prototype.canShare"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'net::' not in m.text and 'status of' not in m.text else None); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(400)
        if lang:
            g.evaluate("async l=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});const t=d.transaction('kv','readwrite'),s=t.objectStore('kv'),q=s.get('prefs');q.onsuccess=()=>s.put({...q.result,lang:l},'prefs');await new Promise(k=>t.oncomplete=k)}",lang); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(400)
        g.click('#dock [data-k="1"]' if w<700 else '.q-hisab >> visible=true'); g.wait_for_selector('.hsorg'); return c,g
    def add(g,n): g.click('.pk-new'); g.click('.hsadd [data-t="c"]'); g.fill('#hs-name',n); g.click('dialog:last-of-type .acts .main'); g.wait_for_selector('.hsone')
    side=lambda g,s:(g.click(f'.hsone .pk-{s}'),g.wait_for_selector('#hs-amt'))
    save=lambda g:(g.click('#hs-go'),g.wait_for_selector('#hs-amt',state='detached'),g.wait_for_timeout(250))
    tiles=lambda g:g.locator('.dl .dlw:not(.wait)').count()
    fine=lambda x:x.evaluate("[...document.querySelectorAll('dialog:last-of-type *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)&&!e.closest('svg')&&!e.closest('.dlv')}).map(e=>e.className+e.textContent.slice(0,30)).slice(0,3)")
    c,g=dev(permissions=['clipboard-read','clipboard-write']); add(g,'করিম স্টোর'); side(g,'got'); g.fill('#hs-amt','2000'); g.fill('#hs-what','নগদ')
    ok(g.inner_text('.dbx b')==g.evaluate("(()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return `${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`.replace(/\\d/g,x=>'০১২৩৪৫৬৭৮৯'[x])})()"),'তারিখের ঘর দিন/মাস/সাল: '+g.inner_text('.dbx b')); g.fill('#hs-day','2026-03-09'); ok(g.inner_text('.dbx b')=='০৯/০৩/২০২৬','তারিখ বদলালে লেখাও বদলায়')
    g.set_input_files('#dl-file',['/tmp/chalan.png','/tmp/chalan.pdf']); ok(until(lambda:tiles(g)==2),'ছবি ও PDF একসঙ্গে')
    g.evaluate("async()=>{const c=document.createElement('canvas');c.width=600;c.height=300;const x=c.getContext('2d');x.fillStyle='#fa0';x.fillRect(0,0,600,300);const b=await new Promise(r=>c.toBlob(r,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':b})])}"); g.click('#dl-p'); ok(until(lambda:tiles(g)==3),'কপি করা ছবি পেস্ট বোতামে')
    P="k=>{const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(k),c=>c.charCodeAt(0))],'a.png',{type:'image/png'}));document.querySelector('#hs-what').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"
    import base64; s_=io.BytesIO(); Image.new('RGB',(50,50),'blue').save(s_,'PNG'); g.evaluate(P,base64.b64encode(s_.getvalue()).decode()); ok(until(lambda:tiles(g)==4),'লেখার ঘরে Ctrl+V দিলেও'); g.screenshot(path='/tmp/dl-form.png'); ok(fine(g)==[],'ফর্মে কিছু বাইরে যায় না '+str(fine(g)))
    for f,m in (('/tmp/not.pdf','শুধু ছবি আর PDF'),('/tmp/big.pdf','১০ MB'),('/tmp/a.txt','শুধু ছবি আর PDF')): g.set_input_files('#dl-file',f); ok(until(lambda:m in g.inner_text('.dler')) and tiles(g)==4,'ভুল ফাইল নেয় না: '+f)
    g.set_input_files('#dl-file',['/tmp/chalan.pdf']*3); ok(until(lambda:tiles(g)==6) and 'সর্বোচ্চ' in g.inner_text('.dler'),'ছয়টির বেশি নয়')
    for _ in range(4): g.click('.dlx >> nth=2'); g.wait_for_timeout(60)
    ok(tiles(g)==2,'সরানো যায়'); g.set_viewport_size({'width':392,'height':500}); g.wait_for_timeout(300); r=g.locator('#hs-go').bounding_box(); ok(r['y']+r['height']<=500 and g.evaluate("(()=>{const r=document.querySelector('#hs-go').getBoundingClientRect();return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#hs-go')})()"),'কীবোর্ড উঠলেও সেভের বোতাম দেখা যায়'); g.screenshot(path='/tmp/dl-kb.png'); g.set_viewport_size({'width':392,'height':851}); save(g)
    ok('২' in g.inner_text('.hsr .hsclip') and 'সোমবার, ০৯/০৩/২০২৬' in g.inner_text('.hsone'),'তালিকায় কাগজের চিহ্ন ও তারিখ'); g.screenshot(path='/tmp/dl-row.png'); g.click('.hsr'); g.wait_for_selector('.dls img'); g.wait_for_timeout(300); g.screenshot(path='/tmp/dl-det.png'); g.click('.dls .dlf >> nth=0'); ok(until(lambda:g.evaluate("(()=>{const i=document.querySelector('.dlv img');return i&&i.naturalWidth>=900&&i.naturalHeight>=3500})()")),'লম্বা রসিদ পুরো মাপে থাকে, লেখা পড়া যায়'); g.wait_for_timeout(300); g.screenshot(path='/tmp/dl-img.png'); g.click('.dlsee header .ib:last-child'); g.wait_for_timeout(350)
    g.click('.dls .dlf >> nth=1'); ok(until(lambda:g.locator('.dlv canvas').count()==2),'PDF ভেতরেই খোলে, দুই পাতা'); g.wait_for_timeout(300); g.screenshot(path='/tmp/dl-pdf.png')
    with g.expect_download() as d_: g.click('.dla .plain')
    ok(d_.value.suggested_filename=='chalan.pdf' and open(d_.value.path(),'rb').read()==open('/tmp/chalan.pdf','rb').read(),'নামালে হুবহু মূল PDF'); g.click('.dlsee header .ib:last-child'); g.wait_for_timeout(350)
    # সংশোধনে কাগজ থাকে, সরানো যায়
    g.click('dialog:last-of-type .acts .main'); g.wait_for_selector('#hs-amt'); ok(tiles(g)==2,'সংশোধনে আগের কাগজ'); g.fill('#hs-amt','2100'); save(g); ok('২' in g.inner_text('.hsclip') and '২,১০০' in g.inner_text('.hsr'),'অঙ্ক বদলালেও কাগজ থাকে')
    # লগইন, লিঙ্ক, দ্বিতীয় ফোন
    g.click('.hsact [data-k=link]'); g.click('text=নতুন খুলুন'); g.wait_for_timeout(400); g.locator('dialog input >> visible=true').nth(0).fill(WHO); g.locator('dialog input >> visible=true').nth(1).fill('sonar1234'); g.click('dialog .acts .main >> visible=true'); g.wait_for_selector('#hs-who',timeout=15000); g.fill('#hs-who','আজহার'); g.click('#hs-link'); g.wait_for_selector('.hslink .clink',timeout=15000); lid=g.inner_text('.hslink .clink').strip().split('/')[1]; g.keyboard.press('Escape'); g.wait_for_timeout(1500)
    j=g.request.get(V+'/api/hisab/open?id='+lid).text(); pg=g.request.get(V+'/'+lid).text(); ok('"f"' not in j and '"fu"' not in j and 'application/pdf' not in j+pg and 'chalan' not in j+pg,'লিঙ্কে কাগজ যায় না'); ok('০৯/০৩/২০২৬' in pg,'লিঙ্কের পাতায়ও দিন/মাস/সাল')
    c2,k=dev(); add(k,'অন্য'); k.click('.hsact [data-k=link]'); k.wait_for_timeout(400); k.locator('dialog input >> visible=true').nth(0).fill(WHO); k.locator('dialog input >> visible=true').nth(1).fill('sonar1234'); k.click('dialog .acts .main >> visible=true'); k.wait_for_selector('#hs-who',timeout=15000); k.keyboard.press('Escape'); k.wait_for_timeout(300); k.click('.hsone > header .ib:last-child'); k.wait_for_timeout(300); ok(until(lambda:k.locator('.pkb').count()==2),'অন্য ফোনে খাতা আসে'); k.click('.pkb >> text=করিম'); k.click('.hsr'); ok(until(lambda:k.locator('.dls img').count()==1),'অন্য ফোনে ছবি আসে'); k.click('.dls .dlf >> nth=1'); ok(until(lambda:k.locator('.dlv canvas').count()==2),'অন্য ফোনে PDF-ও খোলে'); k.click('.dlsee header .ib:last-child'); k.wait_for_timeout(300)
    # পুরনো অ্যাপ: কাগজ ছাড়া লেখা পাঠায়
    r=g.evaluate("""async()=>{const p=await (await fetch('/api/pull?v=3&since=0')).json(),x=p.items.find(i=>i.data?.hisab?.name==='করিম স্টোর'),h=x.data.hisab;for(const l of Object.values(h.lines)){delete l.f;delete l.fu;l.a=230000;l.u=Date.now()}const o=await (await fetch('/api/push',{method:'POST',headers:{'content-type':'application/json','x-app':'1'},body:JSON.stringify({items:[{kind:'hisab',id:x.id,base:x.rev,data:{hisab:h}}]})})).json();const q=(await (await fetch('/api/pull?v=3&since=0')).json()).items.find(i=>i.id===x.id).data.hisab;return [o.out[0].status,Object.values(q.lines)[0]]}"""); ok(r[0]=='ok' and r[1]['a']==230000 and len(r[1]['f'])==2,'পুরনো ফোন থেকে লিখলেও কাগজ থাকে')
    ok(until(lambda:'২,৩০০' in g.inner_text('.hsr') and '২' in g.inner_text('.hsclip')),'নতুন ফোনেও দুটোই ঠিক'); ok(g.evaluate("async()=>(await fetch('/api/asset/zz1?note=x',{method:'POST',headers:{'content-type':'application/pdf','x-app':'1'},body:'<script>'})).status")==400,'PDF নয় এমন কিছু সার্ভার নেয় না')
    # রাতের পরিষ্কার: লেনদেনে থাকা কাগজ থাকে, নতুন ওঠা অব্যবহৃতটিও ৩০ দিন থাকে, পুরনো অনাথটি যায়
    import sqlite3,glob
    def sql(x,*a):
        for f in glob.glob('.wrangler/test/v3/d1/**/*.sqlite',recursive=True):
            z=sqlite3.connect(f,timeout=10)
            try: r=z.execute(x,a).fetchall(); z.commit(); return r
            except sqlite3.OperationalError as e: assert 'no such table' in str(e),e
            finally: z.close()
    n0=len(sql("SELECT id FROM assets")); u_,n_=sql("SELECT user,note FROM assets LIMIT 1")[0]; cols=[x[1] for x in sql("PRAGMA table_info(assets)")]; sql(f"INSERT INTO assets({','.join(cols)}) SELECT {','.join(chr(39)+'orphan'+chr(39) if c=='id' else c for c in cols)} FROM assets LIMIT 1")
    fresh=g.evaluate("async([n,k])=>(await fetch('/api/asset/fresh1?note='+n,{method:'POST',headers:{'content-type':'image/png','x-app':'1'},body:Uint8Array.from(atob(k),c=>c.charCodeAt(0))})).status",[n_,base64.b64encode(s_.getvalue()).decode()]); g.request.get(V+'/cdn-cgi/handler/scheduled?cron=17+1+*+*+*'); ids=[x[0] for x in sql("SELECT id FROM assets")]
    ok(fresh==200 and 'orphan' not in ids and 'fresh1' in ids and len(ids)==n0+1,'রাতের পরিষ্কার শুধু অনাথ পুরনো কাগজ মোছে '+str((fresh,n0,len(ids))))
    # ব্যাকআপ
    bk=g.evaluate("""async()=>{const d=await new Promise(k=>{const r=indexedDB.open('qalam');r.onsuccess=()=>k(r.result)});return new Promise(k=>{const r=d.transaction('assets').objectStore('assets').getAll();r.onsuccess=()=>k(r.result.map(a=>[a.blob.type,a.up]))})}"""); ok(sorted(x[0] for x in bk)==['application/pdf','image/webp'] and all(x[1]==1 for x in bk),'শুধু রাখা কাগজই জমা, সব সার্ভারে উঠেছে '+str(bk))
    g.click('.hsone > header .ib:last-child'); g.wait_for_timeout(300); g.click('#dock >> text=সেটিংস'); g.wait_for_timeout(400)
    with g.expect_download() as d_: g.click('text=ব্যাকআপ নামাও')
    d_.value.save_as('/tmp/dl-back.json'); c3,z=dev(); z.click('#dock >> text=সেটিংস'); z.wait_for_timeout(400)
    with z.expect_file_chooser() as fc: z.click('text=ব্যাকআপ থেকে ফেরাও')
    fc.value.set_files('/tmp/dl-back.json'); z.wait_for_timeout(2000); z.click('#dock [data-k="1"]'); z.click('.pkb >> text=করিম'); z.click('.hsr'); z.wait_for_timeout(500); z.click('.dls .dlf >> nth=1'); ok(until(lambda:z.locator('.dlv canvas').count()==2),'ব্যাকআপ থেকে PDF ফেরে'); c3.close()
    # দিনের খাতা
    k.keyboard.press('Escape'); k.wait_for_timeout(300); k.click('.hsone > header .ib:last-child'); k.wait_for_timeout(300); k.click('.hstab [data-k=d]'); k.click('#list .pk-gave'); k.fill('#hs-amt','50'); k.set_input_files('#dl-file','/tmp/chalan.png'); until(lambda:tiles(k)==1); save(k); ok(until(lambda:k.locator('.hsclip').count()==1),'প্রতিদিনের খাতায়ও')
    for w_,l in ((320,'bn'),(320,'en'),(392,'ar'),(1280,'bn')):
        cc,x=dev(w_,844,l); add(x,'A'); side(x,'gave'); x.fill('#hs-amt','5'); x.set_input_files('#dl-file',['/tmp/chalan.png','/tmp/chalan.pdf']); until(lambda:tiles(x)==2); x.wait_for_timeout(300); x.screenshot(path=f'/tmp/dl-{w_}{l}.png'); ok(fine(x)==[],f'{w_} {l}: কিছু বাইরে যায় না '+str(fine(x))); cc.close()
    ok(not errs,'কোনো JS ভুল নেই '+str(errs[:3])); b.close()
print('RESULT',len(bad)); raise SystemExit(bool(bad))
