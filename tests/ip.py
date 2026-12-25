# হাফেজি (১৫ সারি) ও তাজ (১৬ সারি) মুসহাফ: বাছা, পাতা, তিলাওয়াত, হিফজ, নেট ছাড়া, মদিনায় ফেরা
import subprocess,time,os,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs'],env={**os.environ,'EDS':'1'}); time.sleep(1); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
D=json.load(open('static/ip/ip-1.json'))
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True); c.add_init_script("localStorage.setItem('ilm-bn-hint','1')"); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else 0); W=g.wait_for_timeout
    g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(600); g.click('#dock [data-k="2"]'); g.wait_for_selector('.eds'); ok(g.locator('.ed').count()==3 and g.locator('.ed-mad[aria-pressed=true]').count()==1,'তিনটি মুসহাফ, শুরুতে মদিনা')
    g.click('.ed-ip15'); g.wait_for_selector('.ed-ip15[aria-pressed=true]'); ok('হাফেজি' in g.inner_text('.mkit'),'কার্ডে নাম বদলায়'); ok('পাতা ৫৮৬' in g.locator('.sura',has_text='নাবা').first.inner_text(),'সূচিতে হাফেজির পাতা নম্বর')
    g.click('.qtab >> text=পারা'); ok('আলে ইমরান ৯২' in g.locator('.sura').nth(3).inner_text() and 'পাতা ৬২' in g.locator('.sura').nth(3).inner_text(),'৪র্থ পারা ৯২ আয়াত, পাতা ৬২: '+g.locator('.sura').nth(3).inner_text().replace('\n',' ')); g.locator('.sura').nth(3).click(); g.wait_for_selector('.mp.ip15'); W(300)
    pg=lambda:g.get_attribute('.mp','data-p'); ok(pg()=='62' and '٤' in g.inner_text('.mt'),'পারা ৪ খোলে পাতা ৬২'); ok(g.locator('.ml').count()==15,'১৫ সারি')
    words=[w for w in g.locator('.mp [data-k="2:91"]').all_text_contents()]; ok('|'.join(words)==D['t'][2][91],'লেখা হুবহু')
    g.locator('.mp [data-k="2:92"]').first.click(); W(500); ok(g.locator('.mp .on').count()>0,'আয়াতে চাপ দিলে তিলাওয়াত'); g.click('.tplay'); W(200)
    g.click('.seg >> text=হিফজ'); W(200); ok(g.locator('.tw.hid').count()>50 and g.locator('.tn.hid').count()==0,'হিফজে শব্দ ঢাকে, আয়াতের চিহ্ন নয়'); g.click('.thide button >> nth=2'); W(100); ok(g.locator('.tw.hid').count()==0,'সব দেখাও'); g.click('.seg >> text=শোনা')
    g.keyboard.press('ArrowLeft'); W(500); ok(pg()=='63','পরের পাতা'); g.click('.bnb'); W(300); ok('সূরা আলে ইমরান' in g.inner_text('.mbl'),'বাংলা অর্থ'); g.click('.bnb')
    # একই আয়াত, অন্য মুসহাফ
    first=g.locator('.mp [data-k]').first.get_attribute('data-k'); g.click('.tgear'); g.select_option('#mu-e','ip16'); g.wait_for_selector('.mp.ip16'); W(300); ok(g.locator(f'.mp [data-k="{first}"]').count()>0 and g.locator('.ml').count()==16,'তাজ ১৬ সারি, একই আয়াত '+first)
    g.click('.tgear'); g.fill('#mu-p','5'); g.keyboard.press('Enter'); W(500); k=g.locator('.mp [data-k]').first.get_attribute('data-k'); s,v=map(int,k.split(':')); n=g.locator(f'.mp [data-k="{k}"]').count(); ok(n<len(D['t'][s][v].split('|')),'তাজে আয়াত পাতার মাঝে ভাগ হয়'); g.evaluate("window.pp=[];new MutationObserver(()=>{const e=document.querySelector('.mp');if(e&&pp.at(-1)!==e.dataset.p)pp.push(e.dataset.p)}).observe(document.querySelector('.pgbox'),{childList:true})"); g.locator(f'.mp [data-k="{k}"]').first.click(); W(900); ok(g.evaluate('pp')[:1]==['4'],'ভাগ হওয়া আয়াত শুরু থেকে শোনায় '+str(g.evaluate('pp'))); g.click('.tplay'); W(200)
    # নেট ছাড়া
    g.evaluate("navigator.serviceWorker?.ready"); W(1500); c.set_offline(True); g.reload(); g.wait_for_selector('.row'); W(400); ok('তাজ' in g.inner_text('.mkit'),'বাছাই মনে থাকে'); g.click('.mkit'); g.wait_for_selector('.mp.ip16'); ok(True,'নেট ছাড়াও খোলে'); c.set_offline(False)
    g.click('.tgear'); g.select_option('#mu-e','mad'); W(900); ok(g.locator('.mp.ip').count()==0 and g.locator('.mp').count()==1,'মদিনায় ফেরে')
    g.close(); c.close(); srv.kill(); srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1)
    c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(500); g.click('#dock [data-k="2"]'); g.wait_for_selector('.suras'); ok(g.locator('.eds').count()==0,'চালু না করলে সাধারণ মানুষ দেখে না'); b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:4])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
