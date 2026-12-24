# ছবি, স্ক্যান করা PDF ও আসল লেখার PDF থেকে লেখা; নমুনাগুলো এখানেই বানানো হয়
import subprocess,time,sys,os,io
from playwright.sync_api import sync_playwright
from PIL import Image,ImageFilter
import numpy as np
BN="জ্ঞান অর্জন করা প্রত্যেক মুসলিমের ওপর ফরজ। ইমাম শাফেয়ী রহিমাহুল্লাহ বলেছেন, জ্ঞান অন্বেষণ নফল সালাতের চেয়ে উত্তম। তাই ছাত্রের প্রথম কাজ হলো নিয়ত ঠিক করা, তারপর উস্তাদের কাছে ধৈর্য ধরে বসা। পরদিন সকালে আমরা মাদ্রাসায় গিয়ে দেখলাম, ছোট ছোট ছেলেরা বারান্দায় সারি বেঁধে বসে আছে।"
AR="طلب العلم فريضة على كل مسلم. قال الإمام الشافعي رحمه الله: طلب العلم أفضل من صلاة النافلة. فأول ما يبدأ به الطالب إصلاح النية ثم الصبر عند الشيخ."
EN="Seeking knowledge is an obligation upon every Muslim. The first task of a student is to correct the intention."
D='/tmp/scan'; os.makedirs(D,exist_ok=True); bad=[]; errs=[]; out=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
def wer(a,b):
    a,b=a.split(),b.split(); p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        r=[i]
        for j,y in enumerate(b,1): r.append(min(p[j]+1,r[j-1]+1,p[j-1]+(x!=y)))
        p=r
    return p[-1]/len(a)
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':900,'height':640}); g.goto('http://localhost:8123/privacy.html'); g.evaluate("document.head.insertAdjacentHTML('beforeend','<link rel=stylesheet href=/style.css>')")
    for n,t,f,d in (('bn',BN,'"Q Text"','ltr'),('ar',AR,'"Q Arab"','rtl'),('en',EN,'"Q Text"','ltr')):
        g.evaluate("([t,f,d])=>{document.documentElement.style.cssText='background:#fff';document.body.style.cssText='background:#fff;color:#111;overflow:visible;padding:34px';document.body.innerHTML='';const p=document.createElement('p');p.dir=d;p.style.cssText=`font:400 25px/1.9 ${f};margin:0`;p.textContent=t;document.body.append(p)}",[t,f,d]); g.wait_for_timeout(700); g.screenshot(path=f'{D}/{n}.png')
        im=Image.open(f'{D}/{n}.png').convert('L').rotate(2.1,fillcolor=228,resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(.7)); a=np.asarray(im).astype(float); w=a.shape[1]; Image.fromarray((a*(0.7+.3*np.linspace(0,1,w))+np.random.default_rng(2).normal(0,9,a.shape)).clip(0,255).astype('uint8')).save(f'{D}/{n}.jpg',quality=72)
        if n!='bn': pass
        g.emulate_media(media='screen'); g.pdf(path=f'{D}/{n}-text.pdf',format='A5')
    Image.open(f'{D}/bn.jpg').convert('RGB').save(f'{D}/bn-scan.pdf',resolution=150)
    c=b.new_context(viewport={'width':1280,'height':860}); q=c.new_page(); q.on('pageerror',lambda e:errs.append(str(e))); q.on('console',lambda m:errs.append(m.text) if m.type in('error',) and 'Parameter not found' not in m.text else (print('   ',m.text[:160]) if 'scan' in m.text else None)); q.on('request',lambda r:out.append(r.url) if not r.url.startswith(('http://localhost:8123','blob:','data:')) else None)
    q.goto('http://localhost:8123/'); q.wait_for_selector('.home .unwan'); q.click('.q-file'); q.wait_for_selector('.scanbox .seg')
    def run(file,lang,truth,limit,name):
        q.click(f'.scanbox .seg button >> nth={["bn","ar","en"].index(lang)}'); q.wait_for_timeout(100); t0=time.time(); q.evaluate("document.querySelector('#scan-out').hidden=true"); q.set_input_files('#scan-file',file)
        try: q.wait_for_selector('#scan-out:visible',timeout=60000)
        except Exception: ok(False,name+' '+q.inner_text('.scanbox')); return ''
        v=q.input_value('#scan-out'); e=wer(truth,v); (e>limit and print('    ',v[:200]));ok(e<=limit,f'{name}: শব্দ ভুল {e*100:.0f}%, {time.time()-t0:.1f} সেকেন্ড'); return v
    run(f'{D}/bn.jpg','bn',BN,.15,'বাংলা ছবি (বাঁকা, ছায়া, দানা)'); q.screenshot(path='/tmp/s/scan1.png'); run(f'{D}/bn-scan.pdf','bn',BN,.2,'স্ক্যান করা বাংলা PDF'); run(f'{D}/bn-text.pdf','bn',BN,.1,'লেখা-PDF বাংলা'); run(f'{D}/en-text.pdf','en',EN,.02,'লেখা-PDF ইংরেজি'); run(f'{D}/ar.jpg','ar',AR,.2,'আরবি ছবি'); run(f'{D}/ar-text.pdf','ar',AR,.15,'লেখা-PDF আরবি')
    for k in range(4):  # পড়ার মাঝপথে বারবার ভাষা বদল
        q.set_input_files('#scan-file',f'{D}/bn.jpg'); q.wait_for_timeout(120*k)
        for z in (1,0,2,1): q.click(f'.scanbox .seg button >> nth={z}'); q.wait_for_timeout(70*k)
    q.click('.scanbox .seg button >> nth=0'); q.wait_for_selector('#scan-out:visible',timeout=60000); e=wer(BN,q.input_value('#scan-out')); ok(e<.15,f'বারবার ভাষা বদলেও শেষ বাছাইয়ের ফল আসে ({e*100:.0f}%)'); q.wait_for_timeout(1500); ws=[x.url.split('/')[-1] for x in q.workers]; ok(len(ws)<=1,f'যন্ত্র একটাই থাকে {ws}')
    run(f'{D}/en.png','en',EN,.05,'ইংরেজি স্ক্রিনশট'); q.check('#scan-keep'); q.click('.scanbox .acts >> nth=-1 >> .main'); q.wait_for_timeout(900); ok('Seeking knowledge' in q.inner_text('.prose') and q.locator('.prose img').count()==1,'নোটে লেখা ও ছবি বসে')
    open(f'{D}/x.txt','w').write('x'); open(f'{D}/bad.pdf','w').write('not a pdf'); q.click('.tools [aria-label="ছবি বা PDF থেকে লেখা"]'); q.set_input_files('#scan-file',f'{D}/bad.pdf'); q.wait_for_selector('.scanbox .err:not(:empty)'); ok(True,'ভাঙা ফাইলে বুঝিয়ে বলে: '+q.inner_text('.scanbox .err'))
    ok(not out,'কিছুই বাইরে যায়নি '+str(out[:3])); ok(not errs,'কনসোল পরিষ্কার '+' | '.join(errs[:3])); b.close()
finally: srv.kill()
print('FAILED',bad); sys.exit(1 if bad else 0)
