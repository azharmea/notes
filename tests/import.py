import json,subprocess,time,zipfile
from playwright.sync_api import sync_playwright
bad=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
K=lambda **k:json.dumps({'color':'DEFAULT','isTrashed':False,'isPinned':False,'isArchived':False,'userEditedTimestampUsec':1700000000000000,'createdTimestampUsec':1600000000000000,**k},ensure_ascii=False)
z=zipfile.ZipFile('/tmp/keep.zip','w'); P='Takeout/Keep/'
z.writestr(P+'দরস.json',K(title='দরসের কথা',textContent='প্রথম লাইন\nالعلم نور\n\nশেষ লাইন',labels=[{'name':'হাদিস'}],isPinned=True,color='GREEN',annotations=[{'url':'https://example.com/a','title':'সাইট'},{'url':'javascript:alert(1)','title':'x'}]))
z.writestr(P+'list.json',K(title='বাজার',listContent=[{'text':'চাল','isChecked':True},{'text':'ডাল','isChecked':False}],isArchived=True))
z.writestr(P+'pic.json',K(title='ছবিসহ',textContent='',attachments=[{'filePath':'abc.jpeg','mimetype':'image/jpeg'}])); z.write('static/icon-512.png',P+'abc.jpg')
z.writestr(P+'gone.json',K(title='মোছা',textContent='x',isTrashed=True)); z.writestr(P+'xss.json',K(title='<img src=x onerror=alert(1)>',textContent='<script>alert(1)</script>')); z.writestr(P+'bad.json','{oops'); z.writestr(P+'Labels.txt','হাদিস'); z.writestr('Takeout/other.json','{"a":1}'); z.writestr(P+'দরস.html','<html>')
for i in range(300): z.writestr(P+f'n{i}.json',K(title=f'নোট {i}',textContent='লেখা '*50,createdTimestampUsec=1600000000000000+i*1000000))
z.close(); open('/tmp/সাধারণ.txt','w').write('এক\nদুই'); open('/tmp/junk.pdf','w').write('x')
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); errs=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1440,'height':860}); g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:(bad.append('XSS'),d.dismiss())); g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.wait_for_timeout(500); g.screenshot(path='/tmp/s/n1.png')
    def bring(files):
        g.click('.setb:not(.who)'); g.click('dialog >> text=নোট আনো >> nth=-1'); g.wait_for_selector('.steps'); g.screenshot(path='/tmp/s/n2.png'); g.set_input_files('dialog input[type=file]',files)
    t=time.time(); bring(['/tmp/keep.zip','/tmp/সাধারণ.txt']); g.wait_for_selector('.toast'); m=g.inner_text('.toast'); ok('৩০৫' in m,'imported: '+m+f' ({time.time()-t:.1f}s)'); g.screenshot(path='/tmp/s/n3.png')
    def note(q):
        g.fill('#q',q); g.wait_for_timeout(500); g.click('.row >> nth=0'); g.wait_for_timeout(500); return g.locator('.prose')
    n=note('দরসের কথা'); ok('العلم نور' in n.inner_text() and n.locator('p[dir=rtl]').count()==2 and g.locator('#meta >> text=#হাদিস').count()==1 and n.locator('a').count()==1 and n.locator('a').get_attribute('href')=='https://example.com/a','text, label, safe link only'); ok('২০২৩' in g.inner_text('#meta time'),'original date kept')
    n=note('বাজার'); ok(n.locator('li[data-checked=true]').count()==1 and n.locator('li').count()==2 and 'আর্কাইভ' in g.inner_text('#meta'),'checklist'); n=note('ছবিসহ'); g.wait_for_timeout(400); ok(n.locator('img').evaluate('e=>e.naturalWidth')==512,'image'); ok('<script>' in note('onerror').inner_text(),'html stays text'); g.fill('#q','মোছা'); g.wait_for_timeout(500); ok(not any('মোছা'==x for x in g.locator('.row strong').all_inner_texts()),'trashed skipped'); g.fill('#q','')
    g.wait_for_timeout(300); bring(['/tmp/keep.zip']); g.wait_for_timeout(2500); ok('এসেছে: ০' in g.inner_text('.toast') and '৩০৪' in g.inner_text('.toast'),'second time no duplicates'); bring(['/tmp/junk.pdf']); g.wait_for_timeout(600); ok('পাওয়া যায়নি' in g.inner_text('dialog'),'wrong file explained'); print('ERRS',errs)
finally: srv.kill()
print('FAILED',bad)
