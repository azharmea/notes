# ৬,২৩৬ আয়াতের প্রতিটি অক্ষর আমাদের ফন্টেই আঁকা হয় কি না (বাক্স বা অন্য ফন্ট এলে ধরা পড়ে)
import subprocess,time,json,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]
q=json.load(open('static/quran-1.json')); ar=str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩')
vs=[(i+1,j+1,v+' ﴿'+str(j+1).translate(ar)+'﴾') for i,s in enumerate(q['a']) for j,v in enumerate(s)]
if len(sys.argv)>1: vs=[(0,i,x) for i,x in enumerate(sys.argv[1:])]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':900,'height':900}); g.goto('http://localhost:8123/privacy.html'); g.evaluate("document.head.insertAdjacentHTML('beforeend','<link rel=stylesheet href=/style.css>')"); g.wait_for_timeout(500)
    g.evaluate("document.body.innerHTML='<p class=aya>ا</p><p class=aya>ۡ</p>'"); g.wait_for_timeout(700)
    g.evaluate("v=>{document.body.innerHTML='';for(const x of v){const p=document.createElement('p');p.className='aya';p.dir='rtl';p.textContent=x[2];document.body.append(p)}}",vs); g.wait_for_timeout(1500)
    c=g.context.new_cdp_session(g); c.send('DOM.enable'); c.send('CSS.enable'); d=c.send('DOM.getDocument')['root']['nodeId']; ids=c.send('DOM.querySelectorAll',{'nodeId':d,'selector':'.aya'})['nodeIds']
    for (s,v,x),n in zip(vs,ids):
        f=c.send('CSS.getPlatformFontsForNode',{'nodeId':n})['fonts']; o=[(y['familyName'],y['glyphCount']) for y in f if not y['isCustomFont']]
        if o: bad.append((s,v,o))
    b.close()
srv.kill(); print('আয়াত',len(vs),'ব্যর্থ',len(bad),bad[:12]); sys.exit(1 if bad else 0)
