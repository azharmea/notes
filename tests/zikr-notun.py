# যিক্‌রের পাতা: নতুন সংস্করণ বসার সময়ও খোলা পাতা সাদা হয় না। চালানো: python3 tests/zikr-notun.py <আগের বিল্ড> <নতুন বিল্ড>
import sys,re,threading,functools,http.server,os
from playwright.sync_api import sync_playwright
A,B=sys.argv[1:3]; now=[A]; bad=0
def ok(c,m):
    global bad; print('ok  ' if c else 'FAIL',m); bad+=not c
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): p=p.split('?')[0]; return os.path.join(now[0],(p+'.html' if p=='/zikr' else p).lstrip('/'))
    def end_headers(s): s.send_header('cache-control','no-store'); super().end_headers()
    def log_message(*a): pass
v=http.server.ThreadingHTTPServer(('127.0.0.1',8799),H); threading.Thread(target=v.serve_forever,daemon=True).start(); U='http://localhost:8799/zikr'
js=lambda d:re.search(r'src="/(zikr-[\w]+\.js)"',open(d+'/zikr.html').read())[1]
assert js(A)!=js(B),'দুই বিল্ড একই'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':393,'height':800}); g=c.new_page(); g.goto(U); g.wait_for_selector('.big'); g.evaluate('navigator.serviceWorker.ready'); g.wait_for_timeout(1200)
    now[0]=B; g.goto(U+'?2'); g.wait_for_selector('.big',timeout=6000); ok(True,'আপডেটের পর প্রথমবারেই পাতা আসে'); g.wait_for_timeout(2500)
    r=g.evaluate("u=>fetch(u).then(r=>r.status)",'/'+js(A)); ok(r==200,'নতুনটি বসার পরও আগের পাতার ফাইল পাওয়া যায় %s'%r)
    g.goto(U+'?3'); g.wait_for_selector('.big'); ok(js(B) in g.content(),'পরেরবার নতুন সংস্করণ')
    # কোড একেবারে না এলেও লেখা দেখা যায়
    c2=b.new_context(); h=c2.new_page(); c2.route('**/zikr-*.js',lambda r:r.abort()); h.goto(U); h.wait_for_timeout(5400); ok(h.evaluate("getComputedStyle(document.getElementById('seo')).opacity")=='1','কোড না এলেও লেখাগুলো পড়া যায়'); b.close()
print('RESULT',bad); sys.exit(bool(bad))
