# নোটে "=" লিখলে উত্তর বসে কি না: সাধারণ কীবোর্ড, ফোনের কীবোর্ড (composition), Undo, আবার হিসাব, সেভ
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); c=b.new_context(viewport={'width':412,'height':750},device_scale_factor=2,has_touch=True,is_mobile=True); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
    g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); g.click('#new'); g.wait_for_selector('#title:focus'); g.keyboard.type('হিসাব'); g.keyboard.press('Enter'); K=g.keyboard; cd=c.new_cdp_session(g)
    L=lambda:g.locator('.prose p').last.inner_text().replace('\n',''); nl=lambda:K.press('Enter')
    K.type('1+2+8+2+2='); ok(L()=='1+2+8+2+2=15','আপনার ছবির হিসাব '+L()); K.type(' টাকা'); ok(L()=='1+2+8+2+2=15 টাকা','উত্তরের পর লেখা চলে'); nl()
    K.type('১২০×৩+৫০='); ok(L()=='১২০×৩+৫০=৪১০','বাংলা সংখ্যা '+L()); K.press('Backspace'); ok(L()=='১২০×৩+৫০=','Backspace দিলে শুধু উত্তর সরে '+L()); K.press('Enter'); ok(g.locator('.prose p').count()==3 and g.locator('.prose p').nth(1).inner_text()=='১২০×৩+৫০=','সরানোর পর Enter-এ ফেরে না')
    K.type('চাল ৫০০+১৫% ='); ok(L()=='চাল ৫০০+১৫% = ৫৭৫','শতকরা '+L()); nl(); K.type('a = 5, নাম='); ok(L()=='a = 5, নাম=','সাধারণ লেখায় হাত দেয় না'); nl()
    K.type('5+3='); [K.press('ArrowLeft') for _ in range(2)]; K.press('Backspace'); K.type('9'); K.press('Delete'); K.type('='); ok(L()=='5+9=14','সংখ্যা বদলে আবার = দিলে নতুন উত্তর '+L()); K.press('End'); nl()
    # ফোনের কীবোর্ড: লেখা জমা হয়ে একবারে বসে
    cd.send('Input.imeSetComposition',{'text':'7+6','selectionStart':3,'selectionEnd':3}); cd.send('Input.insertText',{'text':'7+6='}); g.wait_for_timeout(200); ok(L()=='7+6=13','composition শেষে = '+L()); nl()
    cd.send('Input.insertText',{'text':'8'}); cd.send('Input.insertText',{'text':'*'}); cd.send('Input.insertText',{'text':'2'}); cd.send('Input.insertText',{'text':'='}); g.wait_for_timeout(200); ok(L()=='8*2=16','একটি একটি করে '+L()); nl()
    K.type('٥+٣='); ok(L()=='٥+٣=٨','আরবি সংখ্যা '+L()); K.press('Control+z'); g.wait_for_timeout(100); ok(L()in('٥+٣=','٥+٣'),'Undo '+L()); K.press('Control+y'); nl()
    g.screenshot(path='/tmp/s/calc.png'); g.wait_for_timeout(900); g.go_back(); g.wait_for_timeout(500); g.reload(); g.wait_for_selector('.row'); g.click('.row >> text=হিসাব'); g.wait_for_selector('.prose'); g.wait_for_timeout(400); T=g.inner_text('.prose'); ok('1+2+8+2+2=15 টাকা' in T and '8*2=16' in T,'উত্তরসহ সেভ থাকে'); ok(not errs,'কনসোলে ত্রুটি নেই '+str(errs[:3])); b.close()
finally: srv.kill()
print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
