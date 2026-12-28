# অ্যাপ থেকে শেয়ার, তারপর লগইন ছাড়া পাঠক: tests/dev.sh ও tests/share-serve.mjs চালু রেখে
import json,time,sqlite3,glob,re,os,sys
from playwright.sync_api import sync_playwright
bad=[]; errs=[]; os.makedirs('/tmp/s',exist_ok=True); V='http://localhost:8791'
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def mail(to):
    for f in glob.glob('.wrangler/test/**/*.sqlite',recursive=True):
        c=sqlite3.connect(f)
        try: return json.loads(c.execute('SELECT v FROM settings WHERE k=?',('mail:'+to,)).fetchone()[0])
        except sqlite3.OperationalError: pass
        finally: c.close()
T=lambda s:{'type':'text','text':s}; Pp=lambda *c:{'type':'paragraph','content':list(c)}; C=lambda **a:{'type':'cite','attrs':{**dict.fromkeys(['book','author','vol','page','pub','note'],''),**a}}
DOC=[Pp(T('প্রতিটি কাজের মূল্য তার নিয়তে। ইমাম নববী রহিমাহুল্লাহ এই হাদিস দিয়েই তাঁর সংকলন শুরু করেছেন, যাতে পাঠক প্রথম পাতাতেই নিজের উদ্দেশ্য ঠিক করে নেন।'),C(book='রিয়াদুস সালিহীন',author='ইমাম নববী',vol='১',page='৩')),
 {'type':'blockquote','content':[Pp(T('قُلۡ هُوَ ٱللَّهُ أَحَدٌ ﴿١﴾'),{'type':'cite','attrs':{'book':'আল-কুরআনুল কারীম','author':'','vol':'','page':'','pub':'','note':'সূরা ইখলাস, আয়াত ১'}})]},Pp(T('অর্থ: বলুন, তিনি আল্লাহ্‌, এক-অদ্বিতীয়')),
 {'type':'blockquote','content':[Pp(T('إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى'))]},
 Pp(T('অর্থ: কাজের ফল নিয়তের ওপর, আর মানুষ তা-ই পাবে যা সে নিয়ত করেছে।'),C(book='সহিহ বুখারি',author='ইমাম বুখারি',page='১',note='হাদিস ১')),
 {'type':'heading','attrs':{'level':2},'content':[T('দরস থেকে যা নিলাম')]},
 {'type':'bulletList','content':[{'type':'listItem','content':[Pp(T('কাজ শুরুর আগে এক মুহূর্ত থেমে নিয়ত দেখা'))]},{'type':'listItem','content':[Pp(T('মাঝপথে নিয়ত বদলে গেলে আবার ঠিক করা'))]}]},
 {'type':'taskList','content':[{'type':'taskItem','attrs':{'checked':True},'content':[Pp(T('হাদিসটি মুখস্থ করা'))]},{'type':'taskItem','attrs':{'checked':False},'content':[Pp(T('ব্যাখ্যা আবার পড়া'))]}]},
 {'type':'table','content':[{'type':'tableRow','content':[{'type':'tableHeader','content':[Pp(T('শব্দ'))]},{'type':'tableHeader','content':[Pp(T('অর্থ'))]}]},{'type':'tableRow','content':[{'type':'tableCell','content':[Pp(T('نية'))]},{'type':'tableCell','content':[Pp(T('সংকল্প'))]}]}]},
 {'type':'horizontalRule'},Pp(T('In English the same line is often rendered as “actions are by intentions”.'))]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    watch=lambda g:(g.on('pageerror',lambda e:errs.append(str(e))),g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load reso' not in m.text else None))
    c=b.new_context(viewport={'width':1440,'height':860},permissions=['clipboard-read','clipboard-write']); g=c.new_page(); watch(g); g.goto('http://localhost:8788/'); g.wait_for_selector('.home .unwan')
    g.click('.row >> nth=0'); g.wait_for_selector('#prose .prose'); g.click('.bar [aria-label=শেয়ার]'); ok('অ্যাকাউন্ট' in g.inner_text('.dlg'),'লগইন ছাড়া বুঝিয়ে বলে'); g.keyboard.press('Escape')
    g.click('.who'); g.click('.wide2'); g.fill('[autocomplete=username]','azharul'); g.fill('[autocomplete=new-password]','password12'); g.fill('[type=email]','boss@test.dev'); g.click('.dlg .main'); g.wait_for_selector('[inputmode=numeric]'); g.keyboard.press('Escape'); g.wait_for_timeout(500)
    g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('নিয়তের হাদিস: দরসের নোট'); g.keyboard.press('Enter'); g.keyboard.type('খসড়া'); g.wait_for_timeout(700)
    g.click('.bar [aria-label=শেয়ার]'); g.wait_for_selector('.dlg .main'); ok('যাচাই' in g.inner_text('.dlg'),'ইমেইল যাচাই চায়'); g.click('.dlg .main'); g.wait_for_timeout(500)
    if not g.locator('[inputmode=numeric]').count(): pass
    g.keyboard.press('Escape'); code=re.search(r'\d{6}',mail('boss@test.dev')['subject']).group(); g.evaluate("c=>fetch('/api/verify',{method:'POST',headers:{'content-type':'application/json','x-app':'1'},body:JSON.stringify({code:c})}).then(r=>r.status)",code)
    # হাত না দেওয়া স্বাগতম নোটও শেয়ার করা যায়
    g.reload(); g.wait_for_selector('.row'); g.click('.row >> text=ইলম দফতরে স্বাগতম'); g.wait_for_selector('#prose .prose'); g.wait_for_timeout(500); g.click('.bar [aria-label=শেয়ার]'); g.wait_for_selector('.ways'); g.fill('#sh-name','আজহার'); g.click('.dlg .acts .main >> nth=-1'); g.wait_for_timeout(2500); ok(g.locator('.linkbox').count()==1,'স্বাগতম নোট শেয়ার হয় '+g.inner_text('.dlg .err')[:80]); g.click('.way >> nth=0'); g.click('.dlg .acts .main >> nth=-1'); g.wait_for_timeout(900); g.keyboard.press('Escape')
    # বড় নোটটি সরাসরি ডাটাবেসে নয়, অ্যাপের পথেই: paste
    g.evaluate("""d=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const t=q.result.transaction('notes','readwrite'),s=t.objectStore('notes'),a=s.getAll();a.onsuccess=()=>{const n=a.result.find(x=>x.title.startsWith('নিয়তের'));n.doc={type:'doc',content:d};n.rev++;n.text='x';n.tags=['দরস'];s.put(n)};t.oncomplete=()=>{q.result.close();r()}}})""",DOC); g.reload(); g.wait_for_selector('.row'); g.click('.row:has-text("নিয়তের")'); g.wait_for_selector('.src'); g.click('.prose p >> nth=0'); g.keyboard.press('End'); g.keyboard.type(' '); g.wait_for_timeout(700)
    g.click('.bar [aria-label=শেয়ার]'); g.wait_for_selector('.ways'); g.screenshot(path='/tmp/s/sh1.png'); ok(g.locator('#sh-slug').is_hidden(),'লিংকে ঠিকানার ঘর নেই')
    g.fill('#sh-name','আজহারুল ইসলাম'); g.click('.way >> nth=2'); ok(g.input_value('#sh-slug').startswith('niyoter-hadis'),'ঠিকানা নিজে বসে: '+g.input_value('#sh-slug')); g.fill('#sh-bio','কিতাব ও দরসের নোট লিখি।'); g.screenshot(path='/tmp/s/sh2.png'); g.click('.dlg .acts .main >> nth=-1'); g.wait_for_selector('.linkbox',timeout=15000); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/sh3.png')
    g.click('.linkbox .main'); g.wait_for_timeout(200); u=g.evaluate('navigator.clipboard.readText()'); ok(u.startswith('https://ilmdaftar.pages.dev/@azharul/niyoter'),'লিংক কপি '+u); path=u.split('pages.dev')[1]; g.keyboard.press('Escape')
    g.click('.prose p >> nth=0'); g.keyboard.press('Home'); g.keyboard.type('পরেরলেখা '); g.wait_for_timeout(2500); g.click('.bar [aria-label=শেয়ার]'); g.wait_for_selector('.share .note'); ok('আগের লেখাই' in g.inner_text('.share'),'বদলালে জানায়'); g.keyboard.press('Escape')
    for name,vp,scheme,mob in(('v-desk',(1440,900),'light',0),('v-dark',(1440,900),'dark',0),('v-phone',(390,844),'light',1)):
        k=b.new_context(viewport={'width':vp[0],'height':vp[1]},color_scheme=scheme,**({'is_mobile':True,'device_scale_factor':2} if mob else {})); q=k.new_page(); watch(q); q.goto(V+path); q.wait_for_timeout(500); q.screenshot(path=f'/tmp/s/{name}.png',full_page=True); ok(q.evaluate('document.documentElement.scrollWidth<=innerWidth'),name+' আড়াআড়ি সরে না'); ok('পরেরলেখা' not in q.inner_text('main') and 'দরসের নোট' in q.inner_text('h1'),name+' প্রকাশিত লেখা')
        q.goto(V+'/@azharul'); q.wait_for_timeout(300); q.screenshot(path=f'/tmp/s/{name}-a.png')
    q.goto(V+'/zzzzzzzzzz'); q.screenshot(path='/tmp/s/v-404.png'); q.goto(V+path); q.click('.rep a'); q.wait_for_selector('form'); q.screenshot(path='/tmp/s/v-rep.png'); q.click('form label >> nth=1'); q.click('form button'); q.wait_for_selector('.ok'); ok(True,'ফোন থেকে অভিযোগ')
    g.click('.who'); g.click('.acct button:has-text("আমার পাতা")'); g.wait_for_selector('.share .devs'); g.screenshot(path='/tmp/s/sh4.png'); g.keyboard.press('Escape'); g.click('.who'); g.click('.acct button:has-text("অ্যাডমিন")'); g.click('.hub [data-k=reports]'); g.wait_for_selector('.pay >> text=ভুল উদ্ধৃতি'); g.locator('.pay').first.scroll_into_view_if_needed(); g.screenshot(path='/tmp/s/sh5.png'); g.keyboard.press('Escape')
    g.click('.bar [aria-label=শেয়ার]'); g.wait_for_selector('.ways'); g.click('.way >> nth=0'); g.click('.dlg .danger'); g.wait_for_timeout(800); q.goto(V+path); ok('পাওয়া যায়নি' in q.inner_text('main'),'বন্ধ করলে লিংক মরে')
    # অপেক্ষায় থাকা নতুন সংস্করণ
    m=b.new_context(viewport={'width':390,'height':844},is_mobile=True); z=m.new_page(); watch(z); z.goto('http://localhost:8788/'); z.wait_for_selector('.row'); z.click('.row >> nth=0'); z.wait_for_selector('.bar'); z.wait_for_timeout(500); z.screenshot(path='/tmp/s/sh6.png'); ok(z.evaluate('document.documentElement.scrollWidth<=innerWidth'),'ফোনে উপরের সারি ধরে')
    b.close()
ok(not errs,'কনসোলে ভুল নেই '+' | '.join(errs[:4])); print('FAILED',bad); sys.exit(1 if bad else 0)
