from playwright.sync_api import sync_playwright
s=open('src/logo.svg').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); 
    for n,z,k,r in(('icon-192',192,.6,42),('icon-512',512,.6,112),('icon-mask',512,.54,0)):
        f='' if not r else f'<i style="position:absolute;inset:{z*.055}px;border:{z*.009}px solid #d9b45f;border-radius:{r*.76}px"></i>'; g=b.new_page(viewport={'width':z,'height':z}); g.set_content(f'<body style="margin:0;background:none"><div style="width:{z}px;height:{z}px;border-radius:{r}px;background:#141e56;display:grid;position:relative;place-items:center">{f}<div style="width:{z*k}px;height:{z*k}px">{s}</div></div>'); g.screenshot(path=f'static/{n}.png',omit_background=True)
