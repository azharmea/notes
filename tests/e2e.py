import re,json,zipfile,subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1)
bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m); 
    if not c: bad.append(m)
os.makedirs('/tmp/s',exist_ok=True)
IDB="""([s])=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const a=q.result.transaction(s).objectStore(s).getAll();a.onsuccess=()=>{q.result.close();r(a.result.map(x=>JSON.parse(JSON.stringify(x))))}}})"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=b.new_context(viewport={'width':1440,'height':860},accept_downloads=True,permissions=['clipboard-read','clipboard-write']); g=c.new_page()
    watch=lambda g:(g.on('pageerror',lambda e:errs.append(str(e))),g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None))
    watch(g)
    g.goto('http://localhost:8123/'); g.wait_for_selector('.home .unwan'); ok(g.locator('.home .cover').count()==1,'home page with shelf'); g.click('.row >> nth=0'); g.wait_for_selector('.prose'); g.wait_for_timeout(900); g.screenshot(path='/tmp/s/1.png')
    rows=lambda:g.locator('.row').count()
    rt=lambda:[x.strip() for x in g.locator('.row strong').all_inner_texts()]
    ok(rows()==1,'seed'); ok(g.locator('.prose blockquote').get_attribute('dir')=='rtl','rtl quote'); ok(g.locator('.src').count()==1,'hashiya')
    g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('নিয়ত নিয়ে দরস'); g.keyboard.press('Enter'); g.keyboard.type('আজকের দরসের মূল কথা। '); g.keyboard.press('Enter'); g.keyboard.type('إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ')
    g.wait_for_timeout(900); ps=g.locator('.prose p'); ok(ps.nth(0).get_attribute('dir')=='ltr' and ps.nth(1).get_attribute('dir')=='rtl','auto direction'); ok(g.locator('#status').inner_text()=='সেভ হয়েছে','saved')
    g.click('.bar [aria-label="কিতাবের উৎস"]'); f=g.locator('dialog input'); f.nth(0).fill('রিয়াদুস সালিহীন'); f.nth(1).fill('ইমাম নববী'); f.nth(2).fill('১'); f.nth(3).fill('২৫'); g.click('dialog .main'); g.wait_for_timeout(700)
    ok(g.locator('.prose .cite').count()==1 and 'রিয়াদুস' in g.locator('.src').inner_text(),'cite added')
    g.keyboard.press('Enter'); g.click('.tools [aria-label="চেকলিস্ট"]'); g.keyboard.type('মুখস্থ করা'); g.keyboard.press('Enter'); g.keyboard.type('শরাহ পড়া'); g.locator('.prose input[type=checkbox]').first.click(); g.wait_for_timeout(700)
    ok(g.locator('.prose li[data-checked=true]').count()==1,'checklist')
    g.keyboard.press('Control+End'); g.locator('.prose').click(position={'x':5,'y':5}); g.keyboard.press('Control+End'); g.keyboard.press('Enter'); g.keyboard.press('Enter'); g.click('.tools [aria-label="টেবিল"]'); g.keyboard.type('শব্দ'); g.keyboard.press('Tab'); g.keyboard.type('অর্থ'); g.wait_for_timeout(300)
    ok(g.locator('.prose table').count()==1 and g.locator('#ttable').is_visible(),'table'); g.click('#ttable >> text=+ সারি'); ok(g.locator('.prose tr').count()==4,'row added')
    g.set_input_files('.tools input[type=file]','static/icon-512.png'); g.wait_for_timeout(900); ok(g.locator('.prose img').evaluate('e=>e.naturalWidth')==512,'image')
    g.locator('#tagin').fill('হাদিস'); g.keyboard.press('Enter'); g.wait_for_timeout(500); ok('হাদিস' in g.locator('#side').inner_text(),'tag')
    g.screenshot(path='/tmp/s/2.png')
    g.locator('#title').focus(); g.keyboard.press('Home'); g.keyboard.type('বন্ধ'); ok(g.input_value('#title')=='বন্ধনিয়ত নিয়ে দরস','conjunct before a letter in title'); [g.keyboard.press('Backspace') for _ in range(4)]; g.fill('#title','নিয়ত নিয়ে দরস'); g.wait_for_timeout(600)
    # search
    for q,w in(('الاعمال','নিয়ত নিয়ে দরস'),('রিয়াদুস ছালিহীন','নিয়ত নিয়ে দরস'),('زدني','ইলম দফতরে স্বাগতম'),('নিওত','নিয়ত নিয়ে দরস')):
        g.fill('#q',q); g.wait_for_timeout(300); [g.wait_for_timeout(200) for _ in range(15) if w not in rt()]; ok(w in rt(),'search '+q)
    g.fill('#q','الاعمال'); g.wait_for_timeout(300); ok(g.locator('.row mark').count()>0,'highlight'); g.screenshot(path='/tmp/s/3.png'); g.fill('#q',''); g.wait_for_timeout(300)
    # exports
    def sv(k): g.click('.bar [aria-label="নামাও"]'); g.click('.s-'+k)
    def more(t): g.click('.bar [aria-label="আরও"]'); g.click(f'.menu >> text={t}')
    with g.expect_download() as d: sv('doc')
    d.value.save_as('/tmp/s/a.docx'); x=zipfile.ZipFile('/tmp/s/a.docx').read('word/document.xml').decode(); ok(all(s in x for s in('নিয়ত','الْأَعْمَالُ','w:bidi','w:tbl>','a:blip','☑')),'docx '+d.value.suggested_filename)
    g.evaluate("window.print=()=>{window.__p=document.querySelector('#print').innerText};0"); sv('print'); g.wait_for_timeout(700); ok('রিয়াদুস' in g.evaluate('window.__p'),'print view'); g.pdf(path='/tmp/s/a.pdf'); g.evaluate("dispatchEvent(new Event('afterprint'))")
    sv('copy'); g.wait_for_timeout(200); ok('রিয়াদুস' in g.evaluate('navigator.clipboard.readText()'),'copy')
    # versions: wipe text -> restore
    g.locator('.prose').click(position={'x':5,'y':5}); before=g.evaluate(IDB,['versions']); g.keyboard.press('Control+a'); g.keyboard.press('Delete'); g.wait_for_timeout(900)
    g.click('.bar [aria-label="আগের ভার্সন"]'); g.wait_for_timeout(500); g.screenshot(path='/tmp/s/4.png'); ok(g.locator('.vlist button').count()>=1 and 'الْأَعْمَالُ' in g.locator('.vprev').inner_text(),'version kept after wipe'); g.click('dialog .acts .main'); g.wait_for_timeout(900); ok('الْأَعْمَالُ' in g.locator('.prose').inner_text() and g.locator('.prose img').count()==1,'version restored')
    # draft on abrupt close
    g.locator('.prose p').first.click(); g.keyboard.press('Home'); g.keyboard.type('হঠাৎবন্ধ '); g.reload(); g.wait_for_selector('.row'); g.wait_for_timeout(700); ok('হঠাৎবন্ধ' in json.dumps(g.evaluate(IDB,['notes']),ensure_ascii=False),'text typed right before reload survives')
    # secret
    g.click('.row >> text=নিয়ত নিয়ে দরস'); g.wait_for_timeout(500); more('গোপন করো'); f=g.locator('dialog input'); f.nth(0).fill('short'); f.nth(1).fill('short'); g.click('dialog .main'); ok('৮' in g.locator('dialog .err').inner_text(),'short password refused')
    f.nth(0).fill('sonar-bangla-1'); f.nth(1).fill('sonar-bangla-1'); g.click('dialog .main'); g.wait_for_selector('.code'); code=g.inner_text('.code'); g.click('dialog .main'); g.wait_for_timeout(1500)
    dump=json.dumps([g.evaluate(IDB,[s]) for s in('notes','versions','assets','kv')],ensure_ascii=False); ok('الْأَعْمَالُ' not in dump and 'নিয়ত নিয়ে' not in dump and 'رِيَاض' not in dump and len(g.evaluate(IDB,['assets']))==0 and not g.evaluate("localStorage.getItem('qalam-draft')"),'no plaintext left on disk')
    ok('الْأَعْمَالُ' in g.locator('.prose').inner_text() and g.locator('.prose img').count()==1,'secret readable when open'); g.locator('.prose p').first.click(); g.keyboard.press('Home'); g.keyboard.type('গুপ্তকথা '); g.wait_for_timeout(900)
    g.fill('#q','গুপ্তকথা'); g.wait_for_timeout(300); ok(rows()==0,'secret not in search'); g.fill('#q',''); g.wait_for_timeout(200)
    with g.expect_download() as d: g.click('.setb:not(.who)'); g.click('dialog >> text=ব্যাকআপ নামাও')
    d.value.save_as('/tmp/s/b.json'); B=open('/tmp/s/b.json').read(); ok('গুপ্তকথা' not in B and len(json.loads(B)['notes'])==2,'backup has secret encrypted')
    g.reload(); g.wait_for_selector('.row'); g.wait_for_timeout(600); ok('গোপন নোট' in rt(),'locked title hidden'); g.click('.row >> text=গোপন নোট'); g.fill('dialog input','wrong-pass'); g.click('dialog .main'); g.wait_for_timeout(900); ok('মেলেনি' in g.locator('dialog .err').inner_text(),'wrong password')
    g.click('dialog >> text=ভুলে গেছি'); f=g.locator('dialog input'); f.nth(0).fill(code); f.nth(1).fill('notun-pass-9'); f.nth(2).fill('notun-pass-9'); g.click('dialog .main'); g.wait_for_timeout(2000); ok('গুপ্তকথা' in g.locator('.prose').inner_text(),'recovery code + unlock')
    more('গোপন থেকে সরাও'); g.wait_for_timeout(900); ok(g.locator('.prose img').count()==1 and len(g.evaluate(IDB,['assets']))==1,'back to normal with image')
    # folder, trash
    g.click('[aria-label="নতুন ফোল্ডার"]'); g.fill('dialog input','দরস'); g.click('dialog .main'); g.wait_for_timeout(300); more('ফোল্ডার'); g.click('.opts >> text=দরস'); g.wait_for_timeout(400); g.click('#side >> text=দরস'); g.wait_for_timeout(300); ok(rows()==1,'folder filter')
    g.click('#side >> text=কিতাব'); g.wait_for_timeout(300); ok(rows()==2,'books view'); g.screenshot(path='/tmp/s/5.png'); g.click('.row >> text=রিয়াদুস'); g.wait_for_timeout(300); ok(rows()==1,'book notes')
    more('মোছো'); g.wait_for_timeout(600); g.click('#side >> text=ট্র্যাশ'); g.wait_for_timeout(300); ok(rows()==1,'trash'); g.click('.row'); g.wait_for_timeout(400); ok(g.locator('.prose').get_attribute('contenteditable')=='false','trash read-only'); g.click('.bar >> text=ফিরিয়ে আনো'); g.wait_for_timeout(600); ok(rows()==0,'recovered')
    g.click('.setb:not(.who)'); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/6.png'); g.click('.seg >> text=العربية'); g.wait_for_timeout(700); g.click('.seg >> text=داكن'); g.wait_for_timeout(700); g.keyboard.press('Escape'); g.click('#side .nav:not(.dro) >> nth=0'); g.click('.row >> nth=0'); g.wait_for_timeout(600); g.screenshot(path='/tmp/s/7.png'); ok(g.evaluate('document.dir')=='rtl','arabic ui')
    # two tabs conflict
    g2=c.new_page(); watch(g2); g2.goto('http://localhost:8123/'); g2.click('.row >> nth=0'); g2.wait_for_selector('.prose'); g2.wait_for_timeout(500)
    g.evaluate("0"); g2.locator('.prose p').first.click(); g2.keyboard.type('ট্যাবদুই '); g2.wait_for_timeout(900); ok('ট্যাবদুই' in json.dumps(g.evaluate(IDB,['notes']),ensure_ascii=False),'tab 2 saved'); g2.close()
    # offline
    g.wait_for_timeout(1500); g.reload(); g.wait_for_selector('.row'); g.wait_for_timeout(1000); srv.kill(); time.sleep(.5); g.reload(); g.wait_for_selector('.row',timeout=8000); ok(True,'offline load'); globals()['srv']=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1)
    # restore on a clean phone
    m=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True); h=m.new_page(); watch(h); h.goto('http://localhost:8123/'); h.wait_for_selector('.row'); h.wait_for_timeout(500)
    h.click('[aria-label="মেনু"]'); h.wait_for_timeout(300); h.screenshot(path='/tmp/s/m1.png'); h.click('.setb:not(.who)')
    with h.expect_file_chooser() as fc: h.click('.sets >> text=ব্যাকআপ থেকে ফেরাও')
    fc.value.set_files('/tmp/s/b.json'); h.wait_for_timeout(1200); ok(h.locator('.row').count()==2,'restore on clean device, no duplicate welcome'); h.screenshot(path='/tmp/s/m2.png')
    h.click('.row >> text=গোপন নোট'); h.fill('dialog input','sonar-bangla-1'); h.click('dialog .main'); h.wait_for_timeout(1500); ok('গুপ্তকথা' in h.locator('.prose').inner_text(),'restored secret opens with its password'); h.screenshot(path='/tmp/s/m3.png')
    ok(h.evaluate('document.documentElement.scrollWidth')<=390,'no sideways overflow'); h.go_back(); h.wait_for_timeout(500); ok(h.locator('#list').is_visible(),'phone back button closes note')
    # pin
    h.click('[aria-label="মেনু"]'); h.click('.setb:not(.who)'); h.click('.sets >> text=পিন চালু করো'); f=h.locator('dialog input'); f.nth(0).fill('১২৩৪'); f.nth(1).fill('১২৩৪'); h.click('dialog .main'); h.wait_for_selector('.code'); pc=h.inner_text('.code'); h.click('dialog .main'); h.wait_for_timeout(120); h.reload(); h.wait_for_selector('dialog'); ok(h.locator('.row').count()==0,'pin gate hides notes'); h.fill('dialog input','9999'); h.click('dialog .main'); h.wait_for_timeout(900); ok(h.locator('dialog .err').inner_text()!='','bad pin'); h.fill('dialog input','1234'); h.click('dialog .main'); h.wait_for_selector('.row'); ok(True,'pin opens (either digits)')
    # bad backup, xss
    evil={'app':'qalam','format':1,'notes':[{'id':'e1','title':'<img src=x onerror=alert(1)>','doc':{'type':'doc','content':[{'type':'paragraph','content':[{'type':'text','text':'x','marks':[{'type':'link','attrs':{'href':'javascript:alert(1)'}}]}]},{'type':'image','attrs':{'src':'https://evil.test/a.png'}}]},'updated':9e12,'rev':1},{'id':'e2','doc':{'type':'nope'}}]}
    json.dump(evil,open('/tmp/s/e.json','w')); h.on('dialog',lambda d:(bad.append('XSS'),d.dismiss())); h.click('[aria-label="মেনু"]'); h.click('.setb:not(.who)')
    with h.expect_file_chooser() as fc: h.click('.sets >> text=ব্যাকআপ থেকে ফেরাও')
    fc.value.set_files('/tmp/s/e.json'); h.wait_for_timeout(900); h.click('.row >> text=onerror'); h.wait_for_timeout(700); ok(not (h.locator('.prose a').count() and (h.locator('.prose a').get_attribute('href') or '').startswith('javascript')),'hostile backup is inert')
    print('ERRS',[e for e in errs if 'Failed to load' not in e][:8]); b.close()
finally: srv.kill()
print('FAILED',bad)
