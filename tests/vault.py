# ভল্টের দরজা: ব্রাউজারে আলাদা ট্যাব, অ্যাপে আলাদা জানালা; প্রথমবার সাবধানবাণী। tests/dev.sh চলা অবস্থায়
import sys
from playwright.sync_api import sync_playwright
V='http://localhost:8788/'; bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m,flush=True)
    if not c: bad.append(m)
OPEN="window.__o=[];window.open=(...a)=>{__o.push(a);return null};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    def dev(w=393,h=851,js='',ua=None):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,timezone_id='Asia/Riyadh',**({'user_agent':ua} if ua else {})); c.add_init_script(OPEN+js); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto(V); g.wait_for_selector('.row'); g.wait_for_timeout(900); return g
    g=dev(); g.screenshot(path='/tmp/s/v1.png'); g.click('.q-vault'); g.wait_for_timeout(500); x=g.inner_text('.vlt'); ok(all(s in x for s in ('আলাদা অ্যাকাউন্ট','রিকভারি কী','অ্যাপ মুছলেই','১০টি')),'প্রথমবার চারটি কথা জানায়'); g.screenshot(path='/tmp/s/v2.png'); ok(g.evaluate('__o')==[],'না জানিয়ে খোলে না')
    g.click('.vlt .main'); g.wait_for_timeout(300); o=g.evaluate('__o'); ok(o==[['https://amanah.ilmchat.com/','_blank','noopener,noreferrer']],'ব্রাউজারে আলাদা ট্যাবে, সম্পর্ক ছাড়া '+str(o)); g.click('.q-vault'); g.wait_for_timeout(300); ok(len(g.evaluate('__o'))==2 and g.locator('.vlt').count()==0,'পরের বার সোজা খোলে'); ok(g.locator('iframe').count()==0,'কোনো iframe নেই')
    g.click('[aria-label="মেনু"]'); g.wait_for_timeout(400); g.click('.n-vault'); g.wait_for_timeout(300); ok(len(g.evaluate('__o'))==3,'পাশের মেনু থেকেও')
    for w in (320,360,412):
        for l in ('bn','en','ar'):
            g=dev(w,700); 
            if l!='bn': g.click('#dock [data-k="3"]'); g.wait_for_timeout(300); g.click('.sets >> text='+{'en':'English','ar':'العربية'}[l]); g.wait_for_timeout(400); g.click('#dock [data-k="0"]'); g.wait_for_timeout(500)
            r=g.evaluate("[...document.querySelectorAll('.mq')].map(e=>{const s=e.querySelector('span'),R=document.createRange();R.selectNodeContents(s);const t=R.getBoundingClientRect(),b=e.getBoundingClientRect();return [Math.round(t.left),Math.round(t.right),Math.round(t.height),Math.round(b.top)]})"); z=sorted(r); ok(len(r)==6 and z[0][0]>=0 and z[-1][1]<=w and all(z[i][1]+2<=z[i+1][0] for i in range(5)) and len({x[3] for x in r})==1,f'{w} {l}: ছয় বোতাম এক সারিতে, লেখা গায়ে লাগে না {z if 0 else ""}'); g.screenshot(path=f'/tmp/s/v-{w}-{l}.png') if w==320 else 0; g.context.close()
    APP="window.__c=[];window.IlmApp=new Proxy({},{get:(t,k)=>k==='info'?()=>'{}':k==='then'?undefined:OLD&&k==='vault'?undefined:(...a)=>{__c.push([k,...a]);return ''},has:()=>true});"; UA='Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 IlmDaftarApp/2.0.17'
    g=dev(js="localStorage.setItem('ilm-vault-seen','1');const OLD=false;"+APP,ua=UA); g.evaluate('__c.length=0'); g.click('.q-vault'); g.wait_for_timeout(300); k=[x for x in g.evaluate('__c') if x[0]=='vault']; ok(len(k)==1 and k[0][1:3]==['ফিরে যাও','আমানাহ ভল্ট'] and g.evaluate('__o')==[],'নতুন অ্যাপে নিজের জানালা '+str(k))
    g=dev(js="localStorage.setItem('ilm-vault-seen','1');const OLD=true;"+APP,ua=UA); g.click('.q-vault'); g.wait_for_timeout(400); ok(len(g.evaluate('__o'))==1 and 'নতুন সংস্করণ' in g.inner_text('#toasts'),'পুরনো অ্যাপে বুঝিয়ে ব্রাউজারে'); b.close()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:2])); print('RESULT',len(bad)); sys.exit(bool(bad))
