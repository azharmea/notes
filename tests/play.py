# Play Store-এর শর্ত: দাম লুকানো, ওয়েব থেকে অ্যাকাউন্ট মোছা, প্রাইভেসি। tests/dev.sh চলা অবস্থায়
import sys
from playwright.sync_api import sync_playwright
V='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m,flush=True)
    if not c: bad.append(m)
UA='Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 IlmDaftarApp/2.0.18'
APP="window.__c=[];window.IlmApp=new Proxy({},{get:(t,k)=>k==='info'?()=>'{\"store\":STORE}':k==='then'?undefined:(...a)=>{__c.push([k,...a]);return ''},has:()=>true});"
PLAN='{"freeMB":50,"paidMB":5000,"plans":[{"id":"y1","months":12,"price":500}],"methods":[{"id":"bkash","to":"01700000000"}],"mine":[{"plan":"y1","months":12,"price":500,"method":"bkash","trx":"ABCD1234","status":"pending","note":"","created":1}],"used":1000,"quota":52428800,"paidUntil":0}'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(js='',ua=None,path=''):
        c=b.new_context(viewport={'width':393,'height':851},has_touch=True,is_mobile=True,service_workers='block',**({'user_agent':ua} if ua else {})); c.add_init_script(js); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/api/plan',lambda r:r.fulfill(status=200,content_type='application/json',body=PLAN)); g.goto(V+path); return g
    names=iter(['play.one','play.two','play.three'])
    def join(g):
        n=next(names); g.goto(V); g.wait_for_selector('.row'); g.wait_for_timeout(700)
        if g.locator('dialog[open]').count()==0: g.click('[aria-label="মেনু"]'); g.wait_for_timeout(500); g.click('.who')
        g.wait_for_selector('dialog[open] input'); g.click('dialog[open] .wide2'); g.wait_for_timeout(400); f=g.locator('dialog[open] input'); f.nth(0).fill(n); f.nth(1).fill('dirgho-pass-12'); g.click('dialog[open] .acts .main'); g.wait_for_timeout(2500); g.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); g.wait_for_timeout(400)
        return n,g.evaluate("fetch('/api/me').then(r=>r.json()).then(r=>!!r.me)")
    for store in (False,True):
        g=dev(APP.replace('STORE','true' if store else 'false'),UA); g.wait_for_selector('.row'); g.evaluate("localStorage.removeItem('ilm-vault-seen')"); g.click('.q-vault'); g.wait_for_timeout(500); x=g.inner_text('.vlt'); ok(('পেইড' in x or 'ফ্রি' in x)!=store,f'store={store}: ভল্টের দামের কথা'); g.click('.vlt .main'); g.wait_for_timeout(300); k=[c[0] for c in g.evaluate('__c') if c[0] in ('vault','openUrl')]; ok(k==(['openUrl'] if store else ['vault']),f'store={store}: ভল্ট খোলে {k}')
        n,s=join(g); ok(s,f'অ্যাকাউন্ট {s}'); g.click('[aria-label="মেনু"]') if not g.locator('.who').is_visible() else 0; g.wait_for_timeout(500); g.click('.who'); g.wait_for_timeout(700); g.click('text=প্ল্যান ও স্টোরেজ'); g.wait_for_timeout(800); x=g.inner_text('dialog[open] >> nth=-1'); m=[w for w in ('bKash','বিকাশ','01700000000','ABCD1234','৫০০','পেইড') if w in x]; ok(bool(m)!=store,f'store={store}: প্ল্যানের পাতায় দাম {m}'); ok('ফ্রি প্ল্যান' in x and g.locator('.meter').count()==1,'জায়গার হিসাব থাকে')
    g=dev(path='delete-account'); x=g.inner_text('main'); ok(all(w in x for w in ('৩০ দিন','পাকা নোট','Delete my account','حذف حسابي')),'মোছার পাতা তিন ভাষায়'); g.screenshot(path='/tmp/s/del.png',full_page=True); g.click('.go >> nth=0'); g.wait_for_selector('dialog[open]'); ok('লগইন' in g.inner_text('dialog[open]') and 'delete-account' not in g.url,'আগে লগইন চায়')
    g.evaluate("document.querySelector('dialog[open]').close()"); n,s=join(g); g.goto(V+'?delete-account=1'); g.wait_for_selector('dialog[open] input[type=password]'); ok('মোছো' in g.inner_text('dialog[open]'),'লগইন থাকলে সোজা মোছার ঘর'); g.fill('dialog[open] input[type=password]','dirgho-pass-12'); g.click('dialog[open] button[type=submit], dialog[open] .main'); g.wait_for_timeout(2500)
    r=g.evaluate("n=>fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:n,password:'dirgho-pass-12'})}).then(r=>r.status)",n); ok(r>=400,f'মোছার পর ঢোকা যায় না {r}')
    g.goto(V+'privacy'); x=g.inner_text('main'); ok(all(w in x for w in ('হিসাব ও দলিলের ছবি','ভল্ট','Amanah Vault')) and g.locator('a[href="/delete-account"]').count()==2,'প্রাইভেসিতে নতুন কথা'); b.close()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:2])); print('RESULT',len(bad)); sys.exit(bool(bad))
