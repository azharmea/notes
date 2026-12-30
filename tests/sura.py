# কুরআনের সূচি: ১১৪ সূরা, ৩০ পারা, খোঁজা, ঠিক পাতা খোলে কি না (পাতার নম্বর ছাপা মুসহাফ থেকে)
import subprocess,time,os
from playwright.sync_api import sync_playwright
from pan import wrap
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
JP=[1]+[22+20*i for i in range(29)]; JP[6]=121; JP[10]=201
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,hh in ((412,750),(1280,800)):
        n=f'{w}: '; o=dict(has_touch=True,is_mobile=True) if w<500 else {}; c=b.new_context(viewport={'width':w,'height':hh},device_scale_factor=2 if w<500 else 1,**o); g=wrap(c.new_page()); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
        g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(600); g.click('#dock >> text=কুরআন' if w<500 else '#side >> text=কুরআন'); g.wait_for_selector('.suras .sura'); g.wait_for_timeout(1100); g.screenshot(path=f'/tmp/s/q{w}-0.png')
        R=g.locator('.suras .sura'); ok(R.count()==114,n+'১১৪ সূরা'); ok(g.locator('.eds,.ed').count()==0 and g.locator('.mkit').inner_text().startswith('মদিনা মুসহাফ'),n+'শুধু মদিনা মুসহাফ'); ok(g.locator('.suras .sno').all_inner_texts()[-1]=='১১৪',n+'শেষ সূরা')
        pg=lambda:int(g.locator('.mp').get_attribute('data-p'))
        def out():
            g.go_back(); g.wait_for_timeout(350); ok(not g.locator('.mp').is_visible() and g.locator('#list').is_visible(),n+'ফিরলে সূচিতেই')
        for s,want in ((1,1),(2,2),(18,293),(36,440),(55,531),(67,562),(112,604),(114,604)):
            R.nth(s-1).click(); g.wait_for_selector('.mp'); g.wait_for_timeout(350); ok(pg()==want,n+f'সূরা {s} -> পাতা {pg()}')
            if s==114:
                g.click('.tplay'); g.wait_for_timeout(350); k=g.locator('.mg .on').first.get_attribute('data-k'); ok(k.startswith('113:'),n+f'তিলাওয়াত সূরা নাস থেকেই ({k})')
            out()
        ok(g.locator('.sura[aria-current]').count()>=1 or g.locator('.mkit').inner_text().find('৬০৪')>=0,n+'শেষ জায়গা মনে আছে')
        g.click('.qtab >> text=পারা'); g.wait_for_timeout(600); ok(R.count()==30,n+'৩০ পারা'); g.screenshot(path=f'/tmp/s/q{w}-1.png')
        for j in (1,2,7,11,15,30):
            R.nth(j-1).click(); g.wait_for_selector('.mp'); g.wait_for_timeout(300); ok(pg()==JP[j-1],n+f'পারা {j} -> পাতা {pg()}'); out()
        for q,want,first in (('২:২৫৫',42,'২৫৫'),('ইয়াসীন',440,'ইয়া'),('কষ্টের সাথে স্বস্তি',597,'ইনশিরাহ'),('الحي القيوم',None,'')):
            (g.click('.sbtn') if g.locator('.sbtn').is_visible() else None); g.fill('#q',q); g.wait_for_timeout(450); x=g.locator('#list .sura'); ok(x.count()>0,n+'খোঁজা '+q+' '+x.first.inner_text().split('\n')[0]); g.screenshot(path=f'/tmp/s/q{w}-2.png')
            if want: x.first.click(); g.wait_for_selector('.mp'); g.wait_for_timeout(400); ok(pg()==want,n+f'{q} -> পাতা {pg()}'); (q!='২:২৫৫' or ok(g.locator('.mg .sel').count()>40,n+'আয়াতটি চেনা যায়')); g.screenshot(path=f'/tmp/s/q{w}-3.png'); out()
        g.fill('#q','ঢঢঢঢঢঢ'); g.wait_for_timeout(300); ok(g.locator('.none').count()==1,n+'না পেলে বলে'); g.fill('#q',''); g.wait_for_timeout(300)
        ok(g.evaluate('document.documentElement.scrollWidth')<=w,n+'আড়াআড়ি উপচায় না'); g.click('#new'); g.wait_for_selector('#title:focus'); ok(True,n+'এখান থেকেও নতুন নোট'); c.close()
    # তথ্য না নামলে
    c=b.new_context(viewport={'width':412,'height':750},service_workers='block'); g=wrap(c.new_page()); g.route('**/quran-2.json',lambda r:r.abort()); g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.click('#dock >> text=কুরআন'); g.wait_for_timeout(600); ok(g.locator('.none .main').count()==1,'নেট না থাকলে জানায়'); g.unroute('**/quran-2.json'); g.click('.none .main'); g.wait_for_selector('.suras'); ok(True,'আবার চাপলে আসে')
    ok(not errs,'কনসোলে ত্রুটি নেই '+str(errs[:3])); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
