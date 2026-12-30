# শুধু কুরআন: পুরো পর্দা, টানা, বার, মনে রাখা, নেট ছাড়া, আর ৬০৪ পাতার প্রতিটি সারি মাপে আঁটে কি না
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]; net=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
JUMP="n=>{const e=document.getElementById('sf-p');e.value=n;e.dispatchEvent(new Event('change'))}"
MEAS="""()=>{let gaps=0,wide=0,over=[],tight=[],tall=[],small=1;const pg=document.getElementById('sf-p'),W=innerWidth,H=innerHeight;for(let n=2;n<=605;n+=3){pg.value=Math.min(604,n);pg.dispatchEvent(new Event('change'));for(const e of document.querySelectorAll('.sfp[data-p]')){const L=[...e.querySelectorAll('.sfl:not(.sfh)')],B=e.querySelector('.sfg').getBoundingClientRect(),max=Math.max(...L.map(r=>parseFloat(getComputedStyle(r).fontSize)));
for(const [i,r] of L.entries()){const kids=[...r.firstChild.children],b=kids.map(x=>x.getBoundingClientRect()),p=e.dataset.p+':'+i,f=parseFloat(getComputedStyle(r).fontSize);small=Math.min(small,f/max);if(b.some(x=>x.left<B.left-1||x.right>B.right+1))over.push(p);for(let k=1;k<b.length;k++){const q=b[k-1].left-b[k].right;if(q<f*.13)tight.push(p);if(!r.classList.contains('sfc')){gaps++;if(q>f*.5)wide++}}if(r.getBoundingClientRect().height<f*1.45)tall.push(p)}
const g=e.querySelector('.sfg');if(H>560&&g.scrollHeight>g.clientHeight+1&&L.length>8)tall.push('g'+e.dataset.p)}}return {over:over.slice(0,9),tight:tight.slice(0,9),tall:tall.slice(0,9),small,wide:wide/gaps}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('request',lambda r:'/api/mushaf' in r.url and net.append(r.url)); W=g.wait_for_timeout
    g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(500); g.click('#dock [data-k="2"]'); g.wait_for_selector('.sfcard'); g.click('.sfcard'); g.wait_for_selector('.sfp.cur'); W(300)
    pg=lambda:int(g.get_attribute('.sfp.cur','data-p')); bar=lambda:g.locator('#safha.bar').count()==1
    ok(pg()==1 and bar(),'প্রথমবার পাতা ১, বারটি একবার চেনায়'); W(3600); ok(not bar(),'বার নিজে চলে যায়')
    ok(g.evaluate("(()=>{const r=document.getElementById('safha').getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight&&[[5,5],[innerWidth-5,innerHeight-5],[195,420]].every(([x,y])=>document.elementFromPoint(x,y).closest('#safha'))})()"),'পুরো পর্দা, নিচে-উপরে অ্যাপের কিছু নেই'); ok(not g.evaluate('!!document.fullscreenElement') and g.locator('.sfback').is_visible(),'ফোনের বার থাকে, ফেরার বোতাম আছে')
    g.mouse.click(195,420); W(350); ok(bar(),'এক চাপে বার আসে'); g.mouse.click(195,420); W(350); ok(not bar(),'আরেক চাপে যায়')
    def swipe(a,z):
        g.mouse.move(a,420); g.mouse.down(); g.mouse.move((a+z)/2,422,steps=4); g.mouse.move(z,424,steps=4); g.mouse.up(); W(480)
    swipe(80,330); ok(pg()==2,'ডানে টানলে পরের পাতা'); swipe(80,330); swipe(330,80); ok(pg()==2,'বাঁয়ে টানলে আগের'); swipe(200,225); ok(pg()==2 or pg()==3,'হালকা টান'); 
    g.evaluate(JUMP,1); swipe(330,60); ok(pg()==1,'প্রথম পাতার আগে যায় না'); g.evaluate(JUMP,604); swipe(60,330); ok(pg()==604,'শেষ পাতার পরে যায় না')
    g.mouse.click(195,420); W(300); g.select_option('#sf-s','35'); W(300); ok(pg()==440 and g.input_value('#sf-s')=='35','সূরা ইয়াসীন, পাতা ৪৪০'); g.select_option('#sf-s','113'); W(200); ok(pg()==604 and g.input_value('#sf-s')=='113','সূরা নাস')
    g.evaluate(JUMP,293); g.keyboard.press('ArrowLeft'); W(450); ok(pg()==294,'কীবোর্ড'); g.go_back(); W(400); ok(g.locator('#safha').count()==0 and g.locator('.sfcard').is_visible() and not g.evaluate('!!document.fullscreenElement'),'ফিরলে কুরআনের সূচি'); ok('২৯৪' in g.inner_text('.sfcard'),'কার্ডে শেষ পাতা')
    g.evaluate("navigator.serviceWorker?.ready"); W(1500); c.set_offline(True); g.reload(); g.wait_for_selector('.row'); W(500); g.click('#dock [data-k="2"]'); g.click('.sfcard'); g.wait_for_selector('.sfp.cur'); W(300); ok(pg()==294 and g.locator('.sfp.cur .sfl').count()==15,'নেট ছাড়া শেষ পাতা থেকেই'); g.evaluate(JUMP,77); ok(pg()==77,'নেট ছাড়া অন্য পাতাও'); c.set_offline(False)
    ok(not net,'পাতাভিত্তিক হরফ লাগেনি')
    g.keyboard.press('Escape'); W(400); ok(g.locator('#safha').count()==0,'Escape'); g.click('.mkit'); g.wait_for_selector('.mp'); ok(True,'আগের মদিনা মুসহাফও খোলে'); g.go_back(); W(300); g.click('.sfcard'); g.wait_for_selector('.sfp.cur')
    for w,h in ((390,844),(360,640),(320,568),(412,915),(844,390),(820,1180),(1366,768)):
        g.set_viewport_size({'width':w,'height':h}); W(250); r=g.evaluate(MEAS); ok(not(r['over'] or r['tight'] or r['tall']) and r['small']>.7 and r['wide']<.04,f'{w}x{h}: ৬০৪ পাতা {r}'); ok('data:image/svg' in g.evaluate("getComputedStyle(document.querySelector('.sfp.cur .sfk')).backgroundImage") or h<560,'ফ্রেম আঁকা'); g.evaluate(JUMP,50); g.evaluate("document.getElementById('safha').classList.remove('bar')"); W(400); g.screenshot(path=f'/tmp/s/sf{w}.png')
    g.set_viewport_size({'width':390,'height':844}); g.evaluate("document.documentElement.dataset.theme='dark'"); g.evaluate('dispatchEvent(new Event("resize"))'); g.evaluate(JUMP,50); g.evaluate("document.getElementById('safha').classList.remove('bar')"); W(400); g.screenshot(path='/tmp/s/sfdark.png'); g.evaluate("document.documentElement.dataset.theme=''"); g.evaluate('dispatchEvent(new Event("resize"))'); g.evaluate(JUMP,1); g.evaluate("document.getElementById('safha').classList.remove('bar')"); W(400); g.screenshot(path='/tmp/s/sfone.png')
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:3])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
