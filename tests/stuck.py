# ফাইল না এলে বা জমা মিশে গেলে অ্যাপ নিজে ঠিক হয় কি না, আর নোট থাকে কি না
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); U='http://localhost:8123/'
    c=b.new_context(viewport={'width':412,'height':750},service_workers='block'); g=c.new_page(); n=[0]
    def cut(r):
        n[0]+=1; r.abort() if n[0]==1 else r.continue_()
    g.route('**/app-*.js',cut); g.goto(U); g.wait_for_selector('.row',timeout=9000); ok(n[0]==2,'ফাইল একবার না এলে নিজেই আবার খোলে'); c.close()
    c=b.new_context(viewport={'width':412,'height':750}); g=c.new_page(); g.goto(U); g.wait_for_selector('.row'); g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('আমার জরুরি নোট'); g.wait_for_timeout(900)
    g.wait_for_function("async()=>{const k=(await caches.keys()).find(x=>x.startsWith('qalam-'));return k&&(await (await caches.open(k)).keys()).length>15}")
    g.reload(); g.wait_for_selector('.row'); g.wait_for_timeout(500)
    g.evaluate("async()=>{const k=(await caches.keys()).find(x=>x.startsWith('qalam-')),c=await caches.open(k);const t=await (await c.match('./')).text();await c.put('./',new Response(t.replace(/app-[A-Z0-9]+\\.js/,'app-OLD.js'),{headers:{'content-type':'text/html'}}))}")
    g.goto(U); g.wait_for_timeout(500); ok(g.locator('.splash').count()==1,'(মেশানো জমা বানানো গেছে)'); g.wait_for_selector('.row',timeout=15000); ok('আমার জরুরি নোট' in g.inner_text('#list'),'মেশানো জমা নিজে সারে, নোট অক্ষত'); c.close(); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
