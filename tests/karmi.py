# কর্মচারীর খাতা: মালিক ও কর্মচারীর দুই ফোনে পুরো পথ। tests/dev.sh চলা অবস্থায়
import time,sqlite3,glob,re,json
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def db(q,*a):
    for f in glob.glob('.wrangler/test/**/*.sqlite',recursive=True):
        c=sqlite3.connect(f)
        if not c.execute("SELECT 1 FROM sqlite_master WHERE name='paka'").fetchone(): c.close(); continue
        try: r=c.execute(q,a).fetchall(); c.commit(); return r
        except sqlite3.OperationalError as e:
            if 'no such table' not in str(e): raise
        finally: c.close()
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
        c=b.new_context(**{'viewport':{'width':390,'height':844},'device_scale_factor':2,'has_touch':True,'is_mobile':True,**k}); c.add_init_script("window.__chokh=1"); c.grant_permissions(['clipboard-read','clipboard-write']); c.add_init_script("delete Navigator.prototype.share"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); return c,g
    def signup(g,u):
        g.click('text=নতুন খুলুন'); g.wait_for_timeout(500); g.locator('dialog input').nth(0).fill(u); g.locator('dialog input').nth(1).fill('sonar1234'); g.click('dialog .acts .main >> visible=true')
    fine=lambda x:x.evaluate("[...document.querySelectorAll('dialog *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).map(e=>e.className+e.textContent.slice(0,30)).slice(0,3)")
    def yes(x): x.wait_for_timeout(250); x.locator('dialog').last.locator('.acts .main,.acts .danger').last.click()
    import datetime as T
    t0=T.date.today(); pm=(t0.replace(day=1)-T.timedelta(days=1)); P=lambda d:pm.replace(day=d).isoformat()
    ca,a=dev(); a.goto(U); a.wait_for_selector('.row'); a.click('[aria-label="মেনু"] >> visible=true'); a.wait_for_timeout(400); a.click('.nav >> text=পাকা নোট'); a.wait_for_selector('dialog input'); signup(a,'malik'); a.wait_for_selector('.pkst'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/k1.png')
    a.click('.pkst'); a.wait_for_selector('#pk-rot'); a.fill('#pk-other','রাজু'); a.fill('#pk-me','বাকালা ইয়ারমুক'); a.select_option('#pk-cur','SR'); a.fill('#pk-rot','abc'); a.check('#pk-agree'); D=a.locator('dialog').last; D.locator('.acts .main').click(); ok('দরের অঙ্ক' in D.locator('.err').inner_text(),'ভুল দর ধরে'); a.fill('#pk-rot','১০'); a.fill('#pk-rdel','2'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/k2.png'); D.locator('.acts .main').click(); a.wait_for_selector('.csheet .clink'); a.click('.csheet .clink'); a.wait_for_timeout(200); inv=a.evaluate('navigator.clipboard.readText()'); a.click('.csheet header .ib'); a.wait_for_timeout(400); ok('পাওনা নেই' in a.inner_text('.pkhd') and '১০' in a.inner_text('.pkhd'),'মালিকের পাতা, দরসহ')
    cb,g=dev(); g.goto(U+inv.split('/')[-1]); g.wait_for_selector('dialog input'); signup(g,'raju'); g.wait_for_selector('#pk-me'); ok('ওভারটাইম ও ডেলিভারির খাতা' in g.locator('dialog').last.inner_text(),'ডাকে বলে কীসের খাতা'); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/k3.png'); g.check('#pk-agree'); g.locator('dialog').last.locator('.acts .main').click(); g.wait_for_selector('.pk-ot')
    def ot(x,d,f,t,n=''):
        x.click('.pk-ot'); x.wait_for_selector('#pk-from'); x.fill('#pk-day',d); x.fill('#pk-from',f); x.fill('#pk-to',t); x.fill('#pk-note',n); x.locator('.pkfm .acts .main').click()
    def dl(x,d,c):
        x.click('.pk-del'); x.wait_for_selector('#pk-cnt'); x.fill('#pk-day',d); x.fill('#pk-cnt',c)
    shut=lambda x:(x.keyboard.press('Escape'),x.wait_for_timeout(350))
    ot(g,P(10),'23:00','01:30','মাল নামানো'); g.wait_for_selector('.pkcf'); g.wait_for_timeout(400); g.screenshot(path='/tmp/s/k5.png'); x=g.inner_text('.pkcf'); ok('২ ঘণ্টা ৩০ মিনিট' in x and '২৫' in x,'সেভের আগে ঘণ্টা ও টাকা'); shut(g); g.screenshot(path='/tmp/s/k4.png'); ok('পরের দিন ভোরে' in g.inner_text('.pktip'),'রাত পেরোলে জানায়'); g.locator('.pkfm .acts .main').click(); g.click('#pk-yes'); ok(until(lambda:g.locator('.pke.wait').count()==1),'কর্মচারীর লেখা সেভ, ওই মাসের পাতাতেই'); g.wait_for_timeout(400)
    ok('দিন পরে লেখা' in g.inner_text('.pke'),'দেরির দাগ'); ot(g,P(11),'01:00','02:00'); ok('আগেই লেখা আছে' in g.inner_text('.pkfm .err'),'একই সময় দুবার আটকায়'); shut(g)
    g.click('.pk-ot'); g.wait_for_selector('#pk-from'); g.fill('#pk-day',t0.isoformat()); g.fill('#pk-from','23:58'); g.fill('#pk-to','23:59'); g.locator('.pkfm .acts .main').click(); ok('এখনো আসেনি' in g.inner_text('.pkfm .err'),'আগামীর কাজ আগে লেখা যায় না'); shut(g)
    dl(g,P(12),'১২'); g.locator('.pkfm .acts .main').click(); g.click('#pk-yes'); until(lambda:g.locator('.pke.wait').count()==2); g.wait_for_timeout(400); dl(g,P(12),'0'); ok('১২টি ডেলিভারি লেখা আছে' in g.inner_text('.pktip'),'একই দিনে আগের সংখ্যা মনে করায়'); g.locator('.pkfm .acts .main').click(); ok('১ থেকে ৫০০' in g.inner_text('.pkfm .err'),'শূন্য নয়'); g.fill('#pk-cnt','3'); g.locator('.pkfm .acts .main').click(); g.click('#pk-yes'); until(lambda:g.locator('.pke.wait').count()==3); g.wait_for_timeout(500); g.screenshot(path='/tmp/s/k6.png')
    ok(until(lambda:'সব মেনে নিলাম (৩)' in a.inner_text('.pkk')),'মালিকের কাছে নিজে থেকেই আসে, সব মানার বোতাম'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/k7.png'); a.click('.pkall'); yes(a); ok(until(lambda:'কর্মচারীর পাওনা' in a.inner_text('.pkhd') and '৫৫' in a.inner_text('.pkhd')),'২৫ + ৩০ = ৫৫')
    ok(until(lambda:'আপনার পাওনা' in g.inner_text('.pkhd')),'কর্মচারীও দেখে'); a.click('.pkmn .ib >> nth=0'); a.wait_for_timeout(300); ok('২ ঘণ্টা ৩০ মিনিট' in a.inner_text('.pkst3') and '১৫' in a.inner_text('.pkst3'),'মাসের মোট'); a.screenshot(path='/tmp/s/k8.png'); a.click('.pkmc'); yes(a); ok(until(lambda:'বন্ধ করতে চান' in g.inner_text('.pkk')),'মাস বন্ধের প্রশ্ন'); g.evaluate("document.querySelector('.pkk').scrollTop=0"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/k9.png'); g.locator('.pkcta .main').click(); ok(until(lambda:'দুজনেই মেনেছেন' in g.inner_text('.pkmd')),'মাস বন্ধ'); ot(g,P(20),'10:00','11:00'); ok('মাসের হিসাব বন্ধ' in g.inner_text('.pkfm .err'),'বন্ধ মাসে লেখা যায় না'); shut(g)
    until(lambda:'দুজনেই মেনেছেন' in a.inner_text('.pkk')); a.click('.pk-pay'); a.wait_for_selector('#pk-amt'); a.fill('#pk-amt','55'); a.locator('.pkfm .acts .main').click(); ok('বাকালা ইয়ারমুক টাকা দিয়েছেন' in a.inner_text('.pkcf'),'টাকা দেওয়ার কথা স্পষ্ট'); a.click('#pk-yes'); ok(until(lambda:g.locator('.pke.wait .pka .main').count()==1),'কর্মচারীর কাছে টাকার প্রশ্ন'); g.wait_for_timeout(300); g.locator('.pke.wait .pka .main').click(); yes(g); ok(until(lambda:'পাওনা নেই' in g.inner_text('.pkhd') and 'পাওনা নেই' in a.inner_text('.pkhd')),'টাকা বুঝে পেলে পাওনা শেষ')
    # অন্যান্য: বেতন যোগ, মাল কাটা, শুধু লেখা
    say=lambda x:x.locator('.pkfm .err').inner_text(); nxt=lambda x:x.locator('.pkfm .acts .main').click()
    a.wait_for_timeout(300); ok(a.locator('.pkbar button').all_inner_texts()==['ওভারটাইম','ডেলিভারি','অন্যান্য','টাকা দিলাম'] and g.locator('.pkbar .pk-oth').count()==1,'দুজনেরই অন্যান্য বোতাম'); a.click('.pk-oth'); a.wait_for_selector('#pk-what'); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/o1.png'); ok(not fine(a),'ফরম পর্দায় ধরে '+str(fine(a)))
    nxt(a); ok('কী বাবদ' in say(a),'বাবদ ছাড়া নয়'); a.fill('#pk-what','ঈদের উপহার'); nxt(a); ok('একটি বাছুন' in say(a),'দিক না বাছলে নয়'); a.click('.pkpk >> text=বেতন'); ok(a.input_value('#pk-what')=='বেতন' and a.locator('[data-sg=add][aria-pressed=true]').count()==1,'এক চাপে বাবদ ও দিক'); nxt(a); ok(say(a)!='','অঙ্ক ছাড়া নয়')
    a.fill('#pk-amt','১৫০০'); a.fill('#pk-note','ডিসেম্বর'); a.wait_for_timeout(200); a.screenshot(path='/tmp/s/o2.png'); nxt(a); a.wait_for_selector('#pk-yes'); a.wait_for_timeout(300); x=a.inner_text('.pkcf'); ok('১,৫০০' in x and 'বেতন' in x and 'রাজু-এর পাওনায় যোগ' in x,'সেভের আগে পরিষ্কার লেখা '+x[:90]); a.screenshot(path='/tmp/s/o3.png'); a.click('#pk-yes')
    ok(until(lambda:g.locator('.pke.wait .pka .main').count()==1) and 'পাওনা নেই' in g.inner_text('.pkhd'),'কর্মচারীর কাছে যায়, না মানলে গোনা নয়'); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/o4.png'); g.locator('.pke.wait .pka .main').click(); yes(g); ok(until(lambda:'১,৫০০' in g.inner_text('.pkhd') and '১,৫০০' in a.inner_text('.pkhd')),'মানলে দুজনের পাওনাই বাড়ে')
    g.wait_for_timeout(400); g.click('.pk-oth'); g.wait_for_selector('#pk-what'); g.click('.pkpk >> text=দোকান থেকে মাল'); g.fill('#pk-amt','100'); nxt(g); g.wait_for_selector('#pk-yes'); ok('পাওনা থেকে কাটা' in g.inner_text('.pkcf'),'কাটার কথা স্পষ্ট'); g.click('#pk-yes'); ok(until(lambda:a.locator('.pke.wait .pka .main').count()==1),'কর্মচারীর লেখা মালিকের কাছে আসে'); a.wait_for_timeout(300); a.locator('.pke.wait .pka .main').click(); yes(a); ok(until(lambda:'১,৪০০' in a.inner_text('.pkhd') and '১,৪০০' in g.inner_text('.pkhd') and 'অন্যান্য + SR ১,৪০০' in a.inner_text('.pkmr')),'কাটা গেলে কমে, মাসের ঘরে আলাদা লাইন '+a.inner_text('.pkmo')); a.wait_for_timeout(400); a.screenshot(path='/tmp/s/o5.png')
    g.wait_for_timeout(300); g.click('.pk-oth'); g.wait_for_selector('#pk-what'); g.click('.pkpk >> text=ছুটি'); ok(not g.is_visible('#pk-amt'),'শুধু লেখায় টাকার ঘর নেই'); g.fill('#pk-note','শুক্রবার আসব না'); g.wait_for_timeout(200); g.screenshot(path='/tmp/s/o6.png'); nxt(g); g.wait_for_selector('#pk-yes'); ok('ছুটি: শুক্রবার আসব না' in g.inner_text('.pkcf') and 'SR' not in g.inner_text('.pkcf'),'শুধু লেখার নিশ্চিতি'); g.click('#pk-yes'); ok(until(lambda:'ছুটি: শুক্রবার আসব না' in a.inner_text('.pkk')),'মালিক পড়েন')
    g.wait_for_timeout(500); a.wait_for_timeout(300); g.locator('.pke.wait').first.wait_for(); a.locator('.pke.wait .pka .main').click(); yes(a); until(lambda:a.locator('.pke.wait').count()==0)
    for wd in (320,360): a.set_viewport_size({'width':wd,'height':640}); a.wait_for_timeout(250); a.click('.pk-oth'); a.wait_for_selector('#pk-what'); a.wait_for_timeout(300); ok(not fine(a),f'অন্যান্য {wd}-তেও '+str(fine(a))); a.screenshot(path=f'/tmp/s/o7-{wd}.png'); shut(a)
    a.set_viewport_size({'width':390,'height':844}); a.evaluate("document.documentElement.dataset.theme='dark'"); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/o8.png'); a.evaluate("delete document.documentElement.dataset.theme")
    a.wait_for_timeout(300); a.click('.pkone > header [aria-label="আরও"]'); m=a.inner_text('.menu'); ok('দর বদলান' in m and 'সবাইকে দেখানোর লিঙ্ক' not in m,'মালিকের মেনু, বাইরের লিঙ্ক নেই'); a.click('.menu >> text=দর বদলান'); ok(a.input_value('#pk-rot')=='10','আগের দর বসানো'); a.fill('#pk-rot','15'); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/k10.png'); a.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:'১৫' in g.inner_text('.pkhd')) and '১০' in g.inner_text('.pkhd') and 'থেকে নতুন দর' in g.inner_text('.pkhd'),'নতুন দর কর্মচারী দেখে, আজ পুরনোটাই চলে')
    g.click('.pkone > header [aria-label="আরও"]'); m=g.inner_text('.menu'); ok('দর বদলান' not in m,'কর্মচারীর মেনুতে দর নেই'); g.click('.menu >> text=বাইরের লিঙ্ক খুলি'); yes(g); g.wait_for_selector('.csheet .clink'); ok(True,'কর্মচারী লিঙ্ক খোলে'); g.click('.csheet header .ib'); g.wait_for_timeout(300)
    ok(not fine(g) and not fine(a),'কিছু পর্দার বাইরে নয় '+str(fine(g)+fine(a)))
    for wd in (320,360): g.set_viewport_size({'width':wd,'height':640}); g.wait_for_timeout(250); ok(not fine(g),f'{wd}-তেও '+str(fine(g)))
    g.evaluate("document.querySelector('.pkk').scrollTop=0"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/k11.png'); g.set_viewport_size({'width':390,'height':844}); g.evaluate("document.documentElement.dataset.theme='dark'"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/k12.png')
    # দ্বিতীয় কর্মচারী: মালিকের পাতায় সবার মোট
    a.click('.pkone > header > .ib >> nth=-1'); a.wait_for_timeout(400); a.click('.pkst'); a.wait_for_selector('#pk-rot'); a.fill('#pk-other','সুমন'); a.fill('#pk-me','বাকালা'); a.check('#pk-agree'); a.locator('dialog').last.locator('.acts .main').click(); a.wait_for_selector('.csheet .clink'); a.click('.csheet header .ib'); a.wait_for_timeout(400); a.click('.pkone > header > .ib >> nth=-1'); ok(until(lambda:'মাসে সবার মোট' in a.inner_text('.pks')) and a.locator('.pkb').count()==2,'মালিক এক পাতায় সবারটা'); a.wait_for_timeout(500); a.screenshot(path='/tmp/s/k13.png'); ok(not fine(a),'তালিকাও ঠিক '+str(fine(a)))
    # আগের ও পরের জের: উপর-নিচে মেলে, উপরেরটি বড় অঙ্কের সমান, দুই ফোনে এক
    JQ="[...document.querySelectorAll('.pkj')].map(e=>[...e.querySelectorAll('b')].map(b=>b.textContent))"; j=g.evaluate(JQ); ok(len(j)>1 and all(j[i][0]==j[i+1][1] for i in range(len(j)-1)) and j[0][1]==g.inner_text('.pkhd > strong'),'জের উপর থেকে নিচ পর্যন্ত মেলে '+str(j)); print('ok   জের',j)
    # আগের মাসের শেষ জের আর এ মাসের শুরুর জের এক (আগের মাস বন্ধ, তাতে নতুন লেখা যায় না)
    a.locator('.pkb',has_text='রাজু').click(); a.wait_for_selector('.pkj')
    until(lambda:a.locator('.pke.wait').count()==0 and g.locator('.pke.wait').count()==0); top=lambda x:x.evaluate(JQ); nav=lambda x,i:(x.locator('.pkmo .pkmn .ib').nth(i).click(),x.wait_for_timeout(250))
    until(lambda:top(a)[:1] and top(a)[0][1]==a.inner_text('.pkhd > strong')); g.wait_for_timeout(1500); ng=g.locator('.pkmo .pkmn .ib').nth(1)
    while ng.is_enabled(): nav(g,1)
    now=top(g); nav(g,0); was=top(g); nav(g,1); ok(now and was and was[0][1]==now[-1][0] and now[0][1]==g.inner_text('.pkhd > strong'),'আগের মাসের শেষ জের = এ মাসের শুরুর জের '+str(was)+str(now)); ok(top(a)==now,'দুই ফোনে একই জের'); a.click('.pkone > header > .ib >> nth=-1'); a.wait_for_timeout(400)
    g.evaluate("document.querySelector('.pkj').scrollIntoView({block:'center'})"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/j1.png')
    # চোখ, একতরফা যোগফল, মোট লেনদেন
    g.evaluate("delete document.documentElement.dataset.theme"); g.wait_for_timeout(200); dl(g,t0.isoformat(),'7'); g.locator('.pkfm .acts .main').click(); g.click('#pk-yes'); ok(until(lambda:'সব মানলে হবে' in g.inner_text('.pkif') and '১,৪১৪' in g.inner_text('.pkif') and '১,৪০০' in g.inner_text('.pkhd > strong')),'সব মানলে কত, আলাদা ও আবছা '+g.inner_text('.pkhd')); g.wait_for_timeout(300)
    x=g.inner_text('.pkto'); ok('মোট পাওনা হয়েছে' in x and 'মোট টাকা দেওয়া হয়েছে' in x and 'SR ৫৫' in x and '− SR' not in x,'মোট লেনদেন '+x.replace(chr(10),' | ')); g.click('.pkto >> text=শুরু থেকে'); ok('প্রথম দিন থেকে' in g.inner_text('.pkto') and 'SR ৫৫' in g.inner_text('.pkto'),'শুরু থেকে'); g.click('.pkto >> text=২ বছর'); g.evaluate("document.querySelector('.pkk').scrollTop=0"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/c1.png'); g.locator('.pkto').scroll_into_view_if_needed(); g.evaluate("document.querySelector('.pkk').scrollTop+=380"); g.wait_for_timeout(300); g.screenshot(path='/tmp/s/c5.png'); ok(not fine(g),'পর্দায় ধরে')
    A=a.locator('.pkb',has_text='রাজু'); A.click(); a.wait_for_selector('.pke.wait .pka .main'); a.wait_for_timeout(500); a.locator('.pkone .chokh').click(); a.wait_for_timeout(200); x=a.inner_text('.pkk'); import re as Q
    ok(a.locator('.pke.wait .pkj').count()==0 and 'মানার পর জের বসবে' in a.inner_text('.pke.wait') and set(sum(a.evaluate(JQ),[]))=={'SR ••••'},'একতরফায় জের নেই, চোখ বন্ধে জেরও ঢাকা'); ok('SR ••••' in x and not Q.search(r'SR [০-৯]',x) and not Q.search(r'[০-৯]+টি ডেলিভারি|[০-৯]+ (ঘণ্টা|মিনিট)',x),'চোখ বন্ধে খাতার কোথাও অঙ্ক নেই '+str(Q.findall(r'.{0,20}SR [০-৯].{0,10}',x)[:3])); a.evaluate("document.querySelector('.pkk').scrollTop=0"); a.wait_for_timeout(200); a.screenshot(path='/tmp/s/c2.png')
    a.locator('.pke.wait .pka .main').click(); a.wait_for_timeout(400); x=a.locator('dialog').last.inner_text(); ok('৭টি ডেলিভারি' in x and 'SR ১৪' in x,'মানার আগে অঙ্ক দেখায় '+x[:80].replace(chr(10),' ')); a.screenshot(path='/tmp/s/c3.png'); yes(a); ok(until(lambda:a.locator('.pkif').count()==0 and a.locator('.pke.wait').count()==0),'মানলে আবছা লাইন যায়')
    for _ in range(2): dl(g,t0.isoformat(),'2'); g.locator('.pkfm .acts .main').click(); g.click('#pk-yes'); g.wait_for_timeout(900)
    until(lambda:a.locator('.pkall').count()==1); a.click('.pkall'); a.wait_for_timeout(400); ok('আগে চোখে চেপে' in a.inner_text('.pkone') and a.locator('.pke.wait').count()==2,'না দেখে সব মানা যায় না'); a.click('text=দেখান'); a.wait_for_timeout(300); ok('SR ১,৪' in a.inner_text('.pkhd'),'দেখান চাপলে খোলে'); a.click('.pkhd > strong'); a.wait_for_timeout(150); ok('SR ••••' in a.inner_text('.pkhd > strong'),'অঙ্কে চাপলেও ঢাকে')
    a.click('.pkone > header > .ib >> nth=-1'); a.wait_for_timeout(500); x=a.inner_text('.pks'); ok('••••' in x and not Q.search(r'SR [০-৯]',x),'তালিকাতেও ঢাকা'); a.screenshot(path='/tmp/s/c4.png')
    a.locator('.pks .chokh').click(); a.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); a.wait_for_timeout(200); ok(not Q.search(r'SR [০-৯]',a.inner_text('.pks')),'অ্যাপ থেকে বেরোলে নিজে ঢাকে')
    b.close()
print('ERR',errs[:4]); ok(not errs,'কনসোলে ভুল নেই'); print('FAILED',bad); raise SystemExit(1 if bad else 0)
