# আয়াতের নতুন সাজ, পড়ার পর্দা, এক চাপে PDF ও টেক্সট
import subprocess,time,os,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]; os.makedirs('/tmp/s',exist_ok=True)
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
T=lambda s,*m:{'type':'text','text':s,**({'marks':[{'type':x} for x in m]} if m else {})}; Pp=lambda *a:{'type':'paragraph','content':list(a)}
cite={'type':'cite','attrs':{'book':'সহীহ বুখারী','author':'ইমাম বুখারী','vol':'১','page':'৩','pub':'','note':'হাদিস ১'}}
LONG='ইলম অর্জন করা প্রত্যেক মুসলিমের উপর ফরজ। যে ব্যক্তি ইলমের পথে চলে, আল্লাহ তার জন্য জান্নাতের পথ সহজ করে দেন। '
extra=[{'type':'heading','attrs':{'level':2},'content':[T('নিয়তের হাদিস')]},{'type':'blockquote','content':[Pp(T('إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ'),cite)]},Pp(T('অর্থ: সব কাজ নিয়তের উপর নির্ভর করে।')),Pp(T('এটি '),T('গুরুত্বপূর্ণ','bold'),T(' কথা, '),T('মনে রাখবেন','highlight'),T('। '+LONG*3)),
 {'type':'taskList','content':[{'type':'taskItem','attrs':{'checked':True},'content':[Pp(T('মুখস্থ করা'))]},{'type':'taskItem','attrs':{'checked':False},'content':[Pp(T('শেখানো'))]}]},{'type':'orderedList','content':[{'type':'listItem','content':[Pp(T('প্রথম শিক্ষা'))]},{'type':'listItem','content':[Pp(T('দ্বিতীয় শিক্ষা'))]}]},
 {'type':'table','content':[{'type':'tableRow','content':[{'type':'tableHeader','content':[Pp(T('পণ্য'))]},{'type':'tableHeader','content':[Pp(T('দাম'))]}]},{'type':'tableRow','content':[{'type':'tableCell','content':[Pp(T('চাল'))]},{'type':'tableCell','content':[Pp(T('৫০০'))]}]}]}]+[Pp(T(LONG*5)) for _ in range(9)]+[{'type':'heading','attrs':{'level':2},'content':[T('শেষ কথা')]},Pp(T('আল্লাহ কবুল করুন।'))]
PUT="""(x)=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const t=q.result.transaction('notes','readwrite'),s=t.objectStore('notes'),a=s.getAll();a.onsuccess=()=>{const n=a.result.find(n=>n.title==='আয়াত পরীক্ষা');n.doc.content.push(...x);n.updated++;s.put(n)};t.oncomplete=()=>{q.result.close();r()}}})"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,hh in ((412,750),(1280,800)):
        n=f'{w}: '; o=dict(has_touch=True,is_mobile=True) if w<500 else {}; c=b.new_context(viewport={'width':w,'height':hh},device_scale_factor=2 if w<500 else 1,accept_downloads=True,permissions=['clipboard-read','clipboard-write'],**o); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
        g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('আয়াত পরীক্ষা')
        for q in ('2:55-57','112:1','2:255'): g.click(':is(.ayb1,.q-ay):visible'); g.fill('#ayq',q); g.wait_for_timeout(700); g.click('.ay .main >> nth=0'); g.wait_for_timeout(500)
        g.wait_for_timeout(1000); g.evaluate(PUT,extra); g.reload(); g.wait_for_selector('.row'); g.click('.row >> text=আয়াত পরীক্ষা'); g.wait_for_selector('.ayq'); g.wait_for_timeout(700)
        ok(g.locator('.prose .ayq').count()==3 and g.locator('.prose .aym').count()==3,n+'তিন আয়াত, তিন অর্থ; হাদিস আলাদা সাজেই'); ok(g.evaluate("document.fonts.check('20px \"Q Hafs\"')"),n+'মুসহাফের হরফ'); ok(g.locator('.ayq').first.get_attribute('data-ref')=='সূরা বাকারা, আয়াত ৫৫-৫৭',n+'সূরার নাম উপরে')
        z=g.evaluate("()=>{const q=document.querySelector('.ayq'),m=document.querySelector('.aym'),a=q.getBoundingClientRect(),b=m.getBoundingClientRect();return [Math.abs(a.bottom-b.top),getComputedStyle(q.querySelector('p')).fontSize,document.documentElement.scrollWidth]}"); ok(z[0]<1.5 and z[2]<=w,n+f'আয়াত ও অর্থ এক কার্ডে {z}'); ok('﴿٥٥﴾' in g.evaluate("document.querySelector('.ayq').textContent"),n+'মূল লেখা অক্ষত'); g.screenshot(path=f'/tmp/s/r{w}-0.png')
        g.click('.bar [aria-label="পড়ো"]'); g.wait_for_selector('#reader'); g.wait_for_timeout(700); ok(g.locator('#reader .ayq').count()==3 and g.locator('#reader .rdc p').count()==4,n+'পড়ার পর্দা, তথ্যসূত্রসহ'); r=g.locator('#reader').bounding_box(); ok(r['width']==w and r['height']==hh,n+'পুরো ডিসপ্লে'); g.screenshot(path=f'/tmp/s/r{w}-1.png')
        a=float(g.evaluate("parseFloat(getComputedStyle(document.querySelector('#reader .prose')).fontSize)")); g.click('[aria-label="অক্ষর বড়"]'); g.click('[aria-label="অক্ষর বড়"]'); ok(g.evaluate("parseFloat(getComputedStyle(document.querySelector('#reader .prose')).fontSize)")==a+3,n+'অক্ষর বড় হয়'); g.click('.rdt[data-t=cream]'); g.evaluate("document.querySelector('.rdscr').scrollTop=500"); g.wait_for_timeout(500); ok(g.locator('.rdh').bounding_box()['y']<-20,n+'নামলে বোতাম সরে'); g.screenshot(path=f'/tmp/s/r{w}-2.png'); g.evaluate("document.querySelector('.rdscr').scrollTop=300"); g.wait_for_timeout(450); ok(g.locator('.rdh').bounding_box()['y']>=-1,n+'উঠলে ফেরে'); g.click('.rdt[data-t=dark]'); g.evaluate("document.querySelector('.rdscr').scrollTop=0"); g.wait_for_timeout(400); g.screenshot(path=f'/tmp/s/r{w}-3.png')
        g.locator('#reader .ayq').first.click(); g.wait_for_selector('.mp'); g.wait_for_timeout(400); k=g.locator('.mg .sel').first.get_attribute('data-k'); ok(k=='1:54',n+'আয়াতে চাপ দিলে মুসহাফের সেই আয়াত '+str(k)); g.go_back(); g.wait_for_timeout(400); ok(g.locator('.mp').count()==0 and g.locator('#reader').count()==1,n+'পেছনে গেলে পড়াতেই'); g.click('.rdt[data-t=white]')
        g.click('#reader [aria-label="নামাও"]'); g.wait_for_timeout(300); g.screenshot(path=f'/tmp/s/r{w}-4.png'); t0=time.time()
        with g.expect_download(timeout=60000) as d: g.click('.s-pdf')
        f=f'/tmp/s/note{w}.pdf'; d.value.save_as(f); ok(d.value.suggested_filename=='আয়াত পরীক্ষা.pdf',n+'PDF নামল '+d.value.suggested_filename+f' {time.time()-t0:.1f}s {os.path.getsize(f)//1024}KB'); I=subprocess.run(['pdfinfo',f],capture_output=True,text=True); pages=int(re.search(r'Pages:\s+(\d+)',I.stdout)[1]); ok('A4' in I.stdout and pages>=3 and not I.stderr.strip(),n+f'PDF ঠিক, {pages} পাতা {I.stderr[:100]}')
        g.wait_for_timeout(300); g.click('#reader [aria-label="নামাও"]')
        with g.expect_download() as d: g.click('.s-txt')
        d.value.save_as('/tmp/s/n.txt'); x=open('/tmp/s/n.txt',encoding='utf-8-sig').read(); ok(all(s in x for s in ('আয়াত পরীক্ষা','﴿٥٥﴾','অর্থ: ','☑ মুখস্থ করা','☐ শেখানো','১. প্রথম শিক্ষা','চাল\t৫০০','তথ্যসূত্র:','সহীহ বুখারী')),n+'টেক্সট ফাইল পূর্ণ'); w==412 and print(x[:900])
        g.go_back(); g.wait_for_timeout(400); ok(g.locator('#reader').count()==0 and g.locator('#title').is_visible(),n+'পেছনে গেলে নোটে'); g.click('.bar [aria-label="আরও"]'); g.wait_for_timeout(250); m=g.inner_text('.menu'); ok(('ভার্সন' in m or 'ইতিহাস' in m or 'আগের' in m) if w<500 else True,n+'ফোনে বাকি কাজ আরও-তে '+m.replace('\n','|')); g.keyboard.press('Escape'); c.close()
    # সব আয়াতের সব হরফ এই ফন্টে আছে
    c=b.new_context(viewport={'width':412,'height':750},service_workers='block'); g=c.new_page(); g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('খালি নোট'); g.keyboard.press('Enter'); g.keyboard.type('এক লাইন'); g.click('.bar [aria-label="নামাও"]')
    with g.expect_download(timeout=30000) as d: g.click('.s-pdf')
    d.value.save_as('/tmp/s/one.pdf'); ok('Pages:           1' in subprocess.run(['pdfinfo','/tmp/s/one.pdf'],capture_output=True,text=True).stdout,'ছোট নোট এক পাতার PDF')
    ok(not errs,'কনসোলে ত্রুটি নেই '+str(errs[:3])); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
