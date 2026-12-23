# WhatsApp ও ফেসবুকের কার্ডের ছবি: python3 share/og.py
import pathlib
from playwright.sync_api import sync_playwright
s=open('src/logo.svg').read(); css=open('public/style.css').read().split(':root')[0].replace('url(fonts/',f'url(file://{pathlib.Path("public/fonts").resolve()}/')
open('/tmp/og.html','w').write(f'''<meta charset=utf-8><style>{css}body{{margin:0;width:1200px;height:630px;background:#141e56;color:#fff;display:grid;place-items:center;position:relative}}
body::before{{content:"";position:absolute;inset:34px;border:3px solid #d9b45f;outline:1.5px solid rgba(217,180,95,.45);outline-offset:-13px;border-radius:4px}}main{{display:flex;align-items:center;gap:64px}}svg{{width:230px;height:230px}}h1{{font:400 112px/1.25 "Q Head";margin:0}}p{{margin:0;font:400 44px/1.5 "Q Head";color:#e3c37c}}</style><main>{s}<div><h1>ইলম দফতর</h1><p>ইলমের নোটখাতা</p><p dir=rtl style="text-align:left;font-size:50px">دفتر العلم</p></div></main>''')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1200,'height':630}); g.goto('file:///tmp/og.html'); g.wait_for_timeout(500); g.screenshot(path='share/og.png')
