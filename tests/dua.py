# দৈনন্দিন দোয়ার অধ্যায়গুলো। tests/dev.sh চলা অবস্থায়
import re,sys
from playwright.sync_api import sync_playwright
V='http://localhost:8788'; bad=[]; errs=[]; CH={'gh':13,'jg':3,'wd':5,'gr':6,'sl':8,'kh':5,'sf':3,'bp':7}
def ok(c,m):
    print('ok  ' if c else 'FAIL',m,flush=True)
    if not c: bad.append(m)
WIDE="()=>{const z=document.querySelector('#zikr').shadowRoot.querySelector('.z'),R=[...z.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&!e.closest('svg')&&(r.right>innerWidth+1||r.left<-1)});return R.slice(0,2).map(e=>e.className+':'+e.textContent.slice(0,20))}"
FIT="()=>{const s=document.querySelector('#zikr').shadowRoot,q=x=>s.querySelector(x).getBoundingClientRect();return [q('.mn').bottom-q('.bar').top,parseFloat(getComputedStyle(s.querySelector('.ar p:last-child')).fontSize),s.querySelector('h2').textContent]}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    def dev(w=393,h=800,ww=None,**z):
        if ww: z['w']=ww
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=w<500,is_mobile=w<500,timezone_id='Asia/Riyadh'); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); c.add_init_script("if(!localStorage.zikr)localStorage.zikr=JSON.stringify({hint:1,%s})"%','.join(f'{k}:{v}' for k,v in z.items())); return c,g
    c,g=dev(); g.goto(V+'/zikr'); g.wait_for_selector('.big'); g.wait_for_timeout(400); ok(all(g.locator(f'.rows [data-r={k}]').count()==1 for k in CH),'সূচিতে আটটি অধ্যায়'); g.screenshot(path='/tmp/s/du-home.png',full_page=False); g.evaluate("document.querySelector('#zikr').shadowRoot.querySelector('.hh').scrollIntoView()"); g.screenshot(path='/tmp/s/du-home2.png')
    g.click('[data-r=gh]'); g.wait_for_selector('.zk'); ok(g.inner_text('h2')=='আয়াতুল কুরসী' and 'পাহারাদার' in g.inner_text('.fz') and 'বুখারী ২৩১১' in g.inner_text('.src') and g.locator('.pre').count()==0 and g.locator('.ply').count()==1,'ঘুমের আয়াতুল কুরসী: এ জায়গার কথা, সূত্র ও আওয়াজ'); g.go_back(); g.wait_for_selector('.home')
    tall=[]; small=99
    for k,n in CH.items():
        g.goto(V+f'/zikr#{k}-1'); g.reload(); g.wait_for_selector('.zk'); g.wait_for_timeout(300)
        for i in range(1,n+1):
            r=g.evaluate(FIT); small=min(small,r[1]); r[0]>15 and tall.append((k,i,r[2],round(r[0])))
            if (k,i) in (('gh',5),('gh',13),('gr',3),('sf',1),('bp',4),('wd',2)): g.screenshot(path=f'/tmp/s/du-{k}{i}.png')
            if i<n: g.keyboard.press('ArrowRight'); g.wait_for_timeout(50)
    print('এক পাতায় ধরেনি',tall); ok(len(tall)<=1 and small>=23,'আরবি ও অর্থ এক পাতায়, হরফ অন্তত %.1f'%small)
    g.goto(V+'/zikr#gh-10'); g.reload(); g.wait_for_selector('.zk'); ok(g.inner_text('.ttl small')=='৩৩ বার' and g.locator('.seg').count()==0 and g.locator('.ply').count()==0 and 'যাচাই এখনো বাকি' in g.inner_text('.nt'),'তাসবীহ ৩৩ বার; শব্দার্থ ও আওয়াজ নেই, যাচাই বাকি লেখা আছে')
    for _ in range(33): g.click('.cnt')
    g.wait_for_timeout(900); ok(g.inner_text('.sec b')=='১১/১৩','৩৩ বার পূর্ণ হলে পরেরটি'); g.goto(V+'/zikr#jg-3'); g.reload(); g.wait_for_selector('.zk'); g.click('.cnt'); g.wait_for_selector('.fin'); ok('অধ্যায়' in g.inner_text('.fin p'),'অধ্যায়ের শেষ পাতা'); c.close()
    c,g=dev(**{'w':393},ww='true'); g.goto(V+'/zikr#sf-3'); g.wait_for_selector('.zk'); ok(g.locator('.wc').count()>5 and 'মুসলিম ২৭০৮' in g.inner_text('.src') and g.locator('.ttl small').count()==0,'সফরে কালিমাতুল্লাহ একবার, শব্দে শব্দে আছে'); g.keyboard.press('ArrowLeft'); g.wait_for_timeout(150); ok(g.locator('.ar').count()==1 and g.locator('.wc').count()==0,'শব্দার্থ না থাকলে পুরো দোয়াই দেখায়'); c.close()
    c,g=dev(sc="'n'"); g.goto(V+'/zikr#kh-3'); g.wait_for_selector('.zk'); ok('الْحَمْدُ' in g.inner_text('.ar'),'নূরানী ধরনে সাধারণ বানান'); g.screenshot(path='/tmp/s/du-n.png'); c.close()
    for w,h,z in ((320,568,1),(320,568,1.36),(393,800,1.36),(1280,800,1)):
        c,g=dev(w,h,z=z); wide=[]
        for k,n in CH.items():
            g.goto(V+f'/zikr#{k}-1'); g.reload(); g.wait_for_selector('.zk')
            for i in range(1,n+1):
                r=g.evaluate(WIDE); r and wide.append((k,i,r))
                if i<n: g.keyboard.press('ArrowRight')
        g.goto(V+'/zikr'); g.reload(); g.wait_for_selector('.big'); r=g.evaluate(WIDE); r and wide.append(('home',r)); ok(not wide,f'{w} মাপ {z}: কিছু বাইরে যায় না {wide[:2]}'); c.close()
    b.close()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:2])); print('RESULT',len(bad)); sys.exit(bool(bad))
