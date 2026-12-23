# অনেক নোটে তালিকা, পাশের মেনু ও লম্বা নোট স্ক্রল হয় কি না (মাউসের চাকা, ফোন, দুই ভাষা)
import subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
ADD="""()=>new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const t=q.result.transaction(['notes','folders'],'readwrite'),s=t.objectStore('notes'),f=t.objectStore('folders');for(let i=0;i<40;i++)f.put({id:'f'+i,name:'ফোল্ডার '+i,order:i,rev:1});for(let i=0;i<200;i++){const long=i==199?60:1,c=Array.from({length:long},(_,k)=>({type:'paragraph',content:[{type:'text',text:'লেখা '+k+' কিছু কথা'}]}));s.put({id:'n'+i,title:i==199?'লম্বা নোট':'নোট '+i,doc:{type:'doc',content:c},enc:null,text:'লেখা',cites:[],assets:[],folder:null,tags:[],color:0,pin:false,created:1,updated:Date.now()-(200-i)*864e5,rev:1,deleted:0})}t.oncomplete=()=>{q.result.close();r()}}})"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,o in (('১৪৪০',dict(viewport={'width':1440,'height':860})),('১৯২০',dict(viewport={'width':1920,'height':953})),('ট্যাবলেট',dict(viewport={'width':900,'height':700})),('ফোন',dict(viewport={'width':390,'height':844},is_mobile=True,has_touch=True))):
        g=b.new_context(**o).new_page(); g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.evaluate(ADD); g.reload(); g.wait_for_selector('.row >> nth=20'); vh=o['viewport']['height']
        H=lambda s:g.evaluate("s=>{const e=document.querySelector(s);return [e.clientHeight,e.scrollHeight,e.scrollTop,Math.round(e.getBoundingClientRect().bottom)]}",s)
        x=H('#list'); ok(x[0]<vh and x[1]>x[0] and x[3]<=vh+1,name+f' তালিকা পর্দার ভেতরে {x}')
        def wheel(s,dy=600):
            r=g.locator(s).bounding_box(); g.mouse.move(r['x']+r['width']/2,min(r['y']+200,vh-100)); g.mouse.wheel(0,dy); g.wait_for_timeout(250); return H(s)[2]
        if name!='ফোন': ok(wheel('#list')>100,name+' চাকায় তালিকা নামে')
        for _ in range(8): g.evaluate("()=>{const l=document.querySelector('#list');l.scrollTop=l.scrollHeight}"); g.wait_for_timeout(120)
        ok(g.locator('#list .row').count()==201,name+f" শেষ নোট পর্যন্ত যায় {g.locator('#list .row').count()}")
        if name in('১৪৪০','১৯২০'): y=H('#side nav'); ok(y[1]>y[0],name+f' পাশের মেনু {y}'); ok(wheel('#side nav')>100,name+' মেনু নামে'); ok(g.locator('.setb').last.bounding_box()['y']<vh,name+' সেটিংস দেখা যায়')
        g.evaluate("document.querySelector('#list').scrollTop=0"); g.click('.row:has-text("লম্বা নোট")'); g.wait_for_selector('.prose p >> nth=50'); y=H('#scroll'); ok(y[0]<vh and y[1]>y[0],name+f' লম্বা নোট {y}')
        if name!='ফোন': ok(wheel('#scroll')>100,name+' চাকায় নোট নামে')
        ok(g.locator('#tools').bounding_box()['y']<vh,name+' টুলবার দেখা যায়')
        if name=='১৯২০': g.screenshot(path='/tmp/s/scr.png')
    b.close()
finally: srv.kill()
print('FAILED',bad); sys.exit(1 if bad else 0)
