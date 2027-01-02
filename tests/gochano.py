# গোছানো চেহারা: শুধু ফোনে, বদলানো ও মনে রাখা যায়, পড়ার লেখা ছোঁয় না। tests/dev.sh চলা অবস্থায়
import sys
from playwright.sync_api import sync_playwright
V='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m,flush=True)
    if not c: bad.append(m)
FS="s=>[...document.querySelectorAll(s)].slice(0,40).map(e=>getComputedStyle(e).fontSize)"
LOOK="v=>{document.documentElement.dataset.look=v}"
def both(g,s): g.evaluate(LOOK,'roomy'); a=g.evaluate(FS,s); g.evaluate(LOOK,'snug'); return a,g.evaluate(FS,s)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':393,'height':851},device_scale_factor=2,has_touch=True,is_mobile=True,timezone_id='Asia/Riyadh'); g=c.new_page(); g.clock.set_system_time('2027-01-02T04:30:00Z'); # সকাল, যিক্‌রের কার্ড থাকে
    g.on('pageerror',lambda e:errs.append(str(e))); g.goto(V); g.wait_for_selector('.row'); g.wait_for_timeout(900)
    ok(g.evaluate("document.documentElement.dataset.look")=='snug','শুরুতে গোছানো'); m=g.locator('.mtop>.mkit').bounding_box(); z=g.locator('.mtop>.zkc').bounding_box(); ok(abs(m['y']-z['y'])<2 and m['x']+m['width']<=z['x'],'দুই কার্ড পাশাপাশি'); ok(g.locator('.row').first.bounding_box()['height']<70,'নোটের সারি ছোট')
    for i in range(3):
        g.click('.newb'); g.wait_for_selector('#title'); g.wait_for_timeout(300); g.fill('#title','নোট নমুনা '+str(i)); g.locator('.prose').click(); g.keyboard.type('এক লাইনের লেখা যা অনেক লম্বা হলে কেটে যায়, পুরো সারি ভেঙে দুই লাইন হয় না কখনো'); g.wait_for_timeout(700)
        if i<2: g.go_back(); g.wait_for_timeout(400)
    for s in ('.prose p','#title'): x=both(g,s); ok(x[0] and x[0]==x[1],'নোটের লেখা একই মাপ '+s+' '+str(x[1][:1]))
    g.go_back(); g.wait_for_timeout(500); H=g.evaluate("[...document.querySelectorAll('.row')].map(e=>Math.round(e.getBoundingClientRect().height))"); ok(min(H)>=44 and max(H)<70,'সারি আঙুলের মাপে, দুই লাইনে '+str(H)); ok(g.evaluate("[...document.querySelectorAll('.row')].every(e=>{const t=e.querySelector('.rt').getBoundingClientRect(),m=e.querySelector('.rm').getBoundingClientRect();return t.right<=m.left+1})"),'নাম আর সময় একটির ওপর আরেকটি নয়')
    g.click('#dock [data-k="2"]'); g.wait_for_selector('.suras .sura'); g.wait_for_timeout(500); Y=g.evaluate("[...document.querySelectorAll('.qgrid>*')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.height)]})"); ok(len(Y)==4 and Y[0][1]==Y[1][1] and Y[2][1]==Y[3][1] and min(y[2] for y in Y)>=44,'কুরআনের চার কার্ড দুই সারিতে '+str(Y)); g.click('.avc'); g.wait_for_selector('.avx'); g.wait_for_timeout(700)
    x=both(g,'#tilabox [lang=ar],#tilabox .avx p,#tilabox .avx q,#tilabox .avx span'); ok(len(x[0])>20 and x[0]==x[1],'আয়াত ও অনুবাদের মাপ একই '+str(sorted(set(x[1])))); g.go_back(); g.wait_for_timeout(500)
    g.click('#dock [data-k="3"]'); g.wait_for_timeout(500); g.click('.sets >> text=আরামদায়ক'); g.wait_for_timeout(600); ok(g.evaluate("document.documentElement.dataset.look")=='roomy','আরামদায়ক করা যায়'); g.reload(); g.wait_for_selector('.row'); g.wait_for_timeout(700); ok(g.evaluate("document.documentElement.dataset.look")=='roomy' and g.locator('.row').first.bounding_box()['height']>90,'আবার খুললেও মনে থাকে, আগের বড় চেহারাই'); g.screenshot(path='/tmp/s/roomy.png')
    for s in ('button,strong,small,h2,h3,p,input',):
        g.evaluate(LOOK,'snug'); n=g.evaluate(FS.replace('.slice(0,40)',''),s); u=sorted({float(v[:-2]) for v in n}); ok(min(u)>=11.5,'সবচেয়ে ছোট লেখা ১১.৫ '+str(u))
    c.close(); c=b.new_context(viewport={'width':1280,'height':800}); g=c.new_page(); g.goto(V); g.wait_for_selector('.row'); g.wait_for_timeout(700); J="()=>[...document.querySelectorAll('body *')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join()}).join('|')"; g.evaluate(LOOK,'roomy'); g.wait_for_timeout(500); x=g.evaluate(J); g.evaluate(LOOK,'snug'); g.wait_for_timeout(500); ok(x==g.evaluate(J),'কম্পিউটারে কিছুই নড়ে না'); b.close()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:2])); print('RESULT',len(bad)); sys.exit(bool(bad))
