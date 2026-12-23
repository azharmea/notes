from playwright.sync_api import sync_playwright
s=open('src/logo.svg').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); 
    for n,z,k,r in(('icon-192',192,.68,42),('icon-512',512,.68,112),('icon-mask',512,.54,0)):
        g=b.new_page(viewport={'width':z,'height':z}); g.set_content(f'<body style="margin:0;background:none"><div style="width:{z}px;height:{z}px;border-radius:{r}px;background:#1d2a73;display:grid;place-items:center"><div style="width:{z*k}px;height:{z*k}px">{s}</div></div>'); g.screenshot(path=f'static/{n}.png',omit_background=True)
