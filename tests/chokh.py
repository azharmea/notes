# চোখ: হিসাব পাতা শুরুতে ঢাকা, চাপলে খোলে। tests/dev.sh চলা অবস্থায় (লগইন লাগে না)
import re,sys
from playwright.sync_api import sync_playwright
U='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
N=lambda x:re.search(r'(SR|৳) ?[০-৯]',x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,timezone_id='Asia/Riyadh'); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto(U); g.wait_for_selector('.row'); g.wait_for_timeout(900)
    g.click('#dock >> text=হিসাব'); g.wait_for_selector('.hspage .chokh'); g.click('.pk-new'); g.wait_for_timeout(400); g.click('[data-t=c] >> visible=true >> nth=-1'); g.wait_for_selector('#hs-name'); g.fill('#hs-name','করিম'); g.locator('dialog .acts .main').last.click(); g.wait_for_selector('.hsone .pk-gave'); g.wait_for_timeout(400)
    g.locator('.hsone .pk-gave').click(); g.wait_for_selector('#hs-amt'); g.fill('#hs-amt','500'); g.locator('dialog').last.locator('.acts .main').click(); g.wait_for_selector('.hsr'); g.wait_for_timeout(500); x=g.inner_text('.hsone'); ok('SR ••••' in x and not N(x),'একজনের খাতা শুরুতেই ঢাকা'); g.screenshot(path='/tmp/s/h1.png')
    g.locator('.hsone .chokh').click(); x=g.inner_text('.hsone'); ok('SR ৫০০' in x,'চোখে চাপলে দেখায়'); g.locator('.hsone .chokh').click(); g.locator('.hsone > header .ib').last.click(); g.wait_for_timeout(400); x=g.inner_text('.hspage'); ok('••••' in x and not N(x),'পাতাও ঢাকা'); g.screenshot(path='/tmp/s/h2.png')
    g.locator('.hspage .chokh').click(); g.wait_for_timeout(200); ok('SR ৫০০' in g.inner_text('.hspage'),'পাতায় খোলে'); g.click('.hstab [data-k=d]'); g.wait_for_timeout(200); g.locator('.hspage .chokh').click(); ok('••••' in g.inner_text('.hsmo') and not N(g.inner_text('.hspage')),'দিনের খাতাও'); ok('কিছু লেখা নেই' in g.inner_text('.hspage') and 'ডকুমেন্ট' not in g.inner_text('.hspage'),'খালি দিনের খাতার কথা ঠিক'); g.screenshot(path='/tmp/s/h3.png')
    g.set_viewport_size({'width':320,'height':640}); g.wait_for_timeout(300); ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'৩২০-তেও আঁটে'); g.reload(); g.wait_for_selector('#dock'); g.wait_for_timeout(900); g.click('#dock >> text=হিসাব'); g.wait_for_timeout(500); ok(not N(g.inner_text('.hspage')),'আবার খুললে ঢাকাই'); b.close()
print('ERR',errs); print('FAILED',bad); sys.exit(1 if bad or errs else 0)
