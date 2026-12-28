# অ্যাডমিন দলের পাতা, ফোনে। tests/dev.sh চলা অবস্থায়
import json,re,glob,sqlite3
import time
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def until(f,s=12):
    t=time.time()
    while time.time()-t<s:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(.15)
    return False

def db(q,*a):
    for f in glob.glob('.wrangler/test/**/*.sqlite',recursive=True):
        c=sqlite3.connect(f)
        try: r=c.execute(q,a).fetchall(); c.commit(); return r
        except sqlite3.OperationalError: pass
        finally: c.close()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(u,mail,w=390):
        c=b.new_context(viewport={'width':w,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto(U); g.wait_for_selector('.row')
        g.evaluate("([u,m])=>fetch('/api/signup',{method:'POST',headers:{'content-type':'application/json','x-app':'1'},body:JSON.stringify({username:u,password:'sonar1234',email:m})}).then(r=>r.json())",[u,mail]); db('UPDATE users SET email_ok=1 WHERE email=?',mail); return g
    def page(g):
        g.goto(U+'admin'); g.wait_for_selector('dialog .sets',timeout=15000); g.wait_for_timeout(700)
    wide=lambda g:g.evaluate("[...document.querySelectorAll('dialog *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('svg')).map(e=>e.className+':'+e.textContent.slice(0,30)).slice(0,3)")
    db('DELETE FROM limits'); a=dev('prodhan','boss@test.dev'); h=dev('sohokari','help.sohokari@test.dev',360)
    page(a); a.click('.hub [data-k=team]'); a.wait_for_timeout(500); ok(a.locator('.team').count()==1 and 'boss@test.dev' in a.inner_text('.team'),'প্রধান দলের অংশ দেখেন'); a.fill('#tm-email','bhul'); a.click('#tm-go'); ok('ঠিক করে' in a.inner_text('.team .err'),'ভুল ইমেইল ধরে')
    a.fill('#tm-email','help.sohokari@test.dev'); a.check('#tm-mail'); a.locator('.team').scroll_into_view_if_needed(); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/m1.png'); a.click('#tm-go'); a.wait_for_timeout(500); t=a.locator('dialog').last.inner_text(); ok('help.sohokari@test.dev' in t and 'সহকারী' in t,'যোগের আগে ইমেইল আবার দেখায়'); a.screenshot(path='/tmp/s/m2.png'); a.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:'ইমেইল পান' in a.locator('.team .devs').first.inner_text()),'তালিকায় এল')
    a.fill('#tm-email','nai@test.dev'); a.click('.team .plans button:has-text("পূর্ণ")'); ok('দল বদলাতে পারবেন না' in a.inner_text('.team'),'ক্ষমতার কথা বদলায়'); a.click('#tm-go'); a.wait_for_timeout(400); a.locator('dialog').last.locator('.acts .main').click(); ok(until(lambda:'অ্যাকাউন্ট এখনো নেই' in a.inner_text('.team')),'অ্যাকাউন্ট না থাকলে জানায়')
    a.click('.team summary'); a.wait_for_timeout(300); a.locator('.team').evaluate("e=>e.scrollIntoView()"); a.wait_for_timeout(300); a.screenshot(path='/tmp/s/m3.png'); ok('অ্যাডমিন যোগ বা বদল: nai@test.dev, পূর্ণ অ্যাডমিন' in a.inner_text('.team details'),'কে কী করেছেন'); ok(not wide(a),'পর্দার বাইরে কিছু নয় '+str(wide(a)))
    page(h); x=h.inner_text('dialog'); ok('সহকারী' in x and 'পেমেন্ট' in x and 'অভিযোগ' in x and h.locator('.hub button').count()==2 and h.locator('.stats').count()==0,'সহকারীর পাতায় শুধু তার কাজ'); h.screenshot(path='/tmp/s/m4.png'); ok(not wide(h),'সহকারীর পাতাও ঠিক')
    a.locator('.team .devs').first.locator('div',has_text='help.sohokari').locator('button',has_text='বাদ').click(); a.wait_for_timeout(400); a.locator('dialog').last.locator('.acts button').last.click(); ok(until(lambda:'help.sohokari' not in a.locator('.team .devs').first.inner_text()),'বাদ গেল'); ok(h.evaluate("fetch('/api/admin').then(r=>r.status)")==404,'বাদ দিলে খোলা পাতা থেকেও ক্ষমতা যায়')
    b.close()
print('ERR',errs[:4]); ok(not errs,'কনসোলে ভুল নেই'); print('FAILED',bad); raise SystemExit(1 if bad else 0)
