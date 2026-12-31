# টাকার হিসাবে ভরসা: উপরের সংখ্যা বদলালে মোট নিজে বদলায়, বাদ পড়া লাইন দেখায়, ভুল উত্তর ধরে, নিজের লেখায় হাত দেয় না
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':412,'height':750},device_scale_factor=2,has_touch=True,is_mobile=True); c.add_init_script("window.__chokh=1"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
    K=g.keyboard; cd=c.new_cdp_session(g); P=lambda:[x.replace('\n','') for x in g.locator('.prose p').all_inner_texts()]
    def new(t,ls):
        g.click('#new'); g.wait_for_selector('#title:focus'); K.type(t); K.press('Enter')
        for i,x in enumerate(ls): (i and K.press('Enter')); K.type(x)
        g.wait_for_timeout(80)
    def at(i,off): # i নম্বর অনুচ্ছেদের off জায়গায় কার্সর
        g.evaluate("([i,o])=>{const p=document.querySelectorAll('.prose p')[i],w=document.createTreeWalker(p,4);let n;while(n=w.nextNode()){if(o<=n.length)break;o-=n.length}document.querySelector('.prose').focus();getSelection().collapse(n,o)}",[i,off]); g.wait_for_timeout(60)
    back=lambda:(g.go_back(),g.wait_for_timeout(500))
    g.goto('http://localhost:8123/'); g.wait_for_selector('.row')
    new('ছবির নোট',['Azhar oneplus 2 plus 5 plus equal','Azhar 4+1+-1+4=','Imam 4+2+1+5+6+8=','','Total=']); T=P(); ok(T[-1]=='Total=34','আপনার নোট, মুখে বলা লাইন বাদে '+T[-1])
    at(2,len('Imam 4+2+1+5+6+8=26')); K.type('+120='); g.wait_for_timeout(80); T=P(); ok(T[2]=='Imam 4+2+1+5+6+8=26+120=146' and T[-1]=='Total=154','ইমামের লাইনে ১২০ যোগ করতেই মোট নিজে ১৫৪ '+T[-1])
    n=g.locator('.calcn').inner_text(); ok('8 + 146' in n and '১ লাইন ধরা হয়নি' in n,'কী যোগ হলো দেখায়: '+n); ok(g.locator('.calcs').count()>=1,'বাদ পড়া লাইনে দাগ'); g.screenshot(path='/tmp/s/l1.png')
    at(2,len('Imam 4')); K.type('0'); g.wait_for_timeout(120); T=P(); ok(T[2]=='Imam 40+2+1+5+6+8=62+120=182' and T[-1]=='Total=190','মাঝের সংখ্যা বদলালে শিকলের সব উত্তর বদলায় '+T[2]+' | '+T[-1])
    K.type('5'); g.wait_for_timeout(80); ok(g.evaluate("getSelection().anchorNode.textContent.slice(0,getSelection().anchorOffset)")=='Imam 405','কার্সর নড়ে না'); K.press('Backspace'); g.wait_for_timeout(80); ok(P()[-1]=='Total=190','মুছলেও ঠিক '+P()[-1])
    for _ in range(12):
        if P()[2].startswith('Imam 4+'): break
        K.press('Control+z'); g.wait_for_timeout(80)
    T=P(); ok(T[2]=='Imam 4+2+1+5+6+8=26+120=146' and T[-1]=='Total=154','Undo-তে উত্তরও ফেরে '+T[2]+' '+T[-1])
    at(1,len('Azhar 4')); K.type('+'); g.wait_for_timeout(80); ok(P()[1]=='Azhar 4++1+-1+4=8','লেখার মাঝপথে উত্তর নড়ে না'); K.type('6'); g.wait_for_timeout(100); T=P(); ok(T[1]=='Azhar 4+6+1+-1+4=14' and T[-1]=='Total=160','অঙ্ক পুরো হলেই নতুন উত্তর '+T[-1])
    # ফোনের কীবোর্ডে লেখা চলার সময়
    at(1,len('Azhar 4+6')); cd.send('Input.imeSetComposition',{'text':'5','selectionStart':1,'selectionEnd':1}); g.wait_for_timeout(80); cd.send('Input.imeSetComposition',{'text':'50','selectionStart':2,'selectionEnd':2}); g.wait_for_timeout(80); cd.send('Input.insertText',{'text':'50'}); g.wait_for_timeout(250); T=P(); ok(T[1]=='Azhar 4+650+1+-1+4=658' and T[-1]=='Total=804','কীবোর্ডের জমানো লেখাতেও ঠিক, সংখ্যা দুবার বসে না '+T[1]+' '+T[-1])
    g.wait_for_timeout(900); back()
    new('ভুল ধরা',['চাল - ৫০০','ডাল ১২০ টাকা','তেল ৫ কেজি','মোট=']); ok(P()[-1]=='মোট=৬২০','কেজি যোগ হয় না '+P()[-1]); K.press('Enter'); K.type('নোট'); K.press('Enter'); g.wait_for_timeout(80)
    at(3,len('মোট=৬২০')); K.press('Backspace'); K.type('৫'); at(4,1); g.wait_for_timeout(120); w=g.locator('.calcn.bad'); ok(P()[3]=='মোট=৬২৫' and w.count()==1 and '৬২০' in w.inner_text(),'হাতে লেখা ভুল উত্তর নিজে মোছে না, সতর্ক করে'); g.screenshot(path='/tmp/s/l2.png'); w.click(); g.wait_for_timeout(120); ok(P()[3]=='মোট=৬২০' and g.locator('.calcn.bad').count()==0,'চাপ দিলে ঠিক হয় '+P()[3]); at(0,len('চাল - ৫০০')); K.type('০'); g.wait_for_timeout(100); ok(P()[3]=='মোট=৫১২০','ঠিক করার পর আবার নিজে চলে '+P()[3]); g.wait_for_timeout(900); back()
    g.reload(); g.wait_for_selector('.row'); g.click('.row >> text=ভুল ধরা'); g.wait_for_selector('.calcn'); g.wait_for_timeout(300); at(1,len('ডাল ১')); K.type('১'); g.wait_for_timeout(100); ok(P()[3]=='মোট=৬১১০' or P()[3]=='মোট=৬১২০','আবার খুললেও চলে '+P()[1]+' '+P()[3]); g.wait_for_timeout(900)
    raw=g.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const a=q.result.transaction('notes').objectStore('notes').getAll();a.onsuccess=()=>{q.result.close();r(JSON.stringify(a.result))}}})"""); ok('ধরা হয়নি' not in raw and 'calcn' not in raw,'দাগ বা টীকা নোটে সেভ হয় না'); back()
    # আগের সংস্করণের ভুল উত্তর: শুধু খুললে বদলায় না, লাল দাগ দেয়
    g.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const t=q.result.transaction('notes','readwrite'),s=t.objectStore('notes'),a=s.getAll();a.onsuccess=()=>{const n=a.result.find(x=>x.title==='ভুল ধরা');n.doc={type:'doc',content:['Azhar - 1+2+3+9=13','x 10/3=3.33','কথা'].map(x=>({type:'paragraph',content:[{type:'text',text:x}]}))};n.title='পুরনো';s.put(n)};t.oncomplete=()=>{q.result.close();r()}}})"""); g.reload(); g.wait_for_selector('.row'); g.click('.row >> text=পুরনো'); g.wait_for_selector('.calcn.bad'); T=P(); ok(T[0].startswith('Azhar - 1+2+3+9=13') and g.locator('.calcn.bad').count()==1 and '15' in g.locator('.calcn.bad').inner_text(),'পুরনো ভুল উত্তর ধরে, ৩.৩৩ ধরে না '+str(T))
    ok(not errs,'কনসোলে ত্রুটি নেই '+str(errs[:3])); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
