# আয়াত খোঁজা ও বসানো: নম্বর, নাম, বাংলা অর্থের অংশ; বসা আরবি ডাটার সাথে হুবহু
import subprocess,time,sys,json
from playwright.sync_api import sync_playwright
D=json.load(open('static/quran-1.json')); bad=[]
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,hh in ((1280,860),(390,780)):
        q=b.new_page(viewport={'width':w,'height':hh},has_touch=w<500); q.goto('http://localhost:8123/'); q.wait_for_selector('.row'); q.wait_for_timeout(900)
        if w<500: q.click('#new'); q.wait_for_selector('#title:focus'); q.click(':is(.ayb1,.q-ay):visible')
        else: q.screenshot(path=f'/tmp/s/h{w}.png'); q.click('.q-ayah')
        for s,want in (('সূরা বাকারা 255 নম্বর আয়াত দাও','বাকারা, আয়াত ২৫৫'),('ইখলাস ১','ইখলাস, আয়াত ১'),('নিশ্চয় কষ্টের সাথেই স্বস্তি','শারহ|ইনশিরাহ'),('36:58','ইয়াসিন, আয়াত ৫৮|ইয়াসীন, আয়াত ৫৮|ইয়াসীন')):
            q.fill('#ayq',s); q.wait_for_timeout(500); t=q.inner_text('.ayt >> nth=0'); c=any(x in t for x in want.split('|')); print('ok  ' if c else 'FAIL',w,s,'→',t); c or bad.append(s)
        q.fill('#ayq','1.1-1.7'); q.wait_for_timeout(500); c='আয়াত ১-৭' in q.inner_text('.ayt >> nth=0'); q.fill('#ayq','36'); q.wait_for_timeout(500); c=c and 'পুরো সূরা' in q.inner_text('.ayt >> nth=0'); q.screenshot(path=f'/tmp/s/w{w}.png'); q.click('.ay .main >> nth=0'); q.wait_for_timeout(1500); n=q.locator('.prose blockquote').count(); T=q.locator('.prose blockquote').nth(8).inner_text(); print('ok  ' if c and n>=9 and '﴿٨٣﴾' in T else 'FAIL',w,'১.১-১.৭ ও পুরো ইয়াসীন বসে',n); (c and n>=9 and '﴿٨٣﴾' in T) or bad.append('whole'); q.keyboard.press('Control+z'); q.wait_for_timeout(300); (q.click(':is(.ayb1,.q-ay):visible'))
        q.fill('#ayq','বাকারা ২৫৫'); q.wait_for_timeout(500); q.click('.ay .main >> nth=0'); q.wait_for_timeout(700); flat=json.dumps(D,ensure_ascii=False); body=q.inner_text('.prose blockquote'); import re; ar=re.split('﴿',body)[0].strip(); c=len(ar)>200 and ar in flat; print('ok  ' if c else 'FAIL',w,'আয়াতুল কুরসি হুবহু বসে'); c or bad.append('put')
        if w<500: q.screenshot(path='/tmp/s/h390.png'); (q.click('.q-ins'),q.click('.i-scan')); q.wait_for_timeout(600); q.screenshot(path='/tmp/s/scanm.png'); o=q.evaluate('document.documentElement.scrollWidth'); print('ok  ' if o<=w else 'FAIL','ফোনে আড়াআড়ি উপচায় না'); o<=w or bad.append('over')
        q.close()
    b.close()
finally: srv.kill()
print('FAILED',bad); sys.exit(1 if bad else 0)
