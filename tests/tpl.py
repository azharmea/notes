# টেমপ্লেট: ফুল স্ক্রিন তালিকা, তিন ভাষা, কপি আলাদা নোট, নিজে বসা মোট, নিয়মের কার্ড, আমার টেমপ্লেট
import subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['node','tests/serve.mjs']); time.sleep(1); bad=[]; errs=[]; os.makedirs('/tmp/s',exist_ok=True)
def ok(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: bad.append(m)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,vp,mob in (('ফোন',(390,800),True),('কম্পিউটার',(1360,850),False)):
      c=b.new_context(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=2 if mob else 1,has_touch=mob,is_mobile=mob); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else 0); K=g.keyboard; n=name+': '
      shot=lambda f:g.screenshot(path=f"/tmp/s/tpl-{'m' if mob else 'd'}-{f}.png"); W=g.wait_for_timeout
      g.goto('http://localhost:8123/'); g.wait_for_selector('.row'); W(400); T='.mq.q-tpl' if mob else '.qk.q-tpl'
      rows=g.locator('.row').count(); g.click(T); g.wait_for_selector('.dlg.full'); W(400); r=g.locator('.dlg.full').bounding_box(); ok(r['x']==0 and r['y']==0 and abs(r['width']-vp[0])<2 and abs(r['height']-vp[1])<2,n+f'ফুল স্ক্রিন {r}'); ok(g.locator('.tcard').count()==13,n+'১৩টি টেমপ্লেট'); shot('list')
      ok(g.evaluate("[...document.querySelectorAll('.tcard strong span,.tcard small')].every(e=>e.scrollWidth<=e.clientWidth+1)") and g.evaluate("document.querySelector('.dlg.full .dbody').scrollWidth<=innerWidth"),n+'কিছু কাটা নেই')
      g.click('.tlang [lang=ar]'); ok('حساب اليوم' in g.locator('[data-t=daily]').inner_text() and g.evaluate("document.querySelector('.tbox').dir")=='rtl',n+'আরবি'); W(200); shot('ar'); g.click('.tlang [lang=en]'); ok('Daily accounts' in g.locator('[data-t=daily]').inner_text(),n+'ইংরেজি'); g.click('.tlang [lang=bn]')
      g.click('[data-t=daily]'); g.wait_for_selector('.rule'); W(700); tt=g.input_value('#title'); ok(tt.startswith('প্রতিদিনের হিসাব, '),n+'শিরোনামে তারিখ: '+tt); ok(g.locator('.rule[open]').count()==1 and g.locator('.rule li').count()==5,n+'নিয়মের কার্ড খোলা'); shot('daily')
      L=lambda s:g.locator('.prose p',has_text=s)
      def put(s,v,i=0):
          e=L(s).nth(i); e.scroll_into_view_if_needed(); e.click(); K.press('End'); K.type(v); W(60)
      tx=lambda s,i=0:L(s).nth(i).inner_text().strip()
      put('বেতন','৫০০০'); ok(tx('মোট আয়')=='মোট আয়=৫০০০',n+'টাকা লিখতেই মোট বসে: '+tx('মোট আয়')); ok(tx('হাতে থাকল')=='হাতে থাকল=৫০০০',n+'হাতে থাকল: '+tx('হাতে থাকল'))
      put('বিক্রি','১২০০'); put('বাজার','৩০০'); put('যাতায়াত','১০০'); put('আগের জের','৫০০'); ok((tx('মোট আয়'),tx('মোট খরচ'),tx('হাতে থাকল'))==('মোট আয়=৬২০০','মোট খরচ=৪০০','হাতে থাকল=৬৩০০'),n+'যোগ-বিয়োগ '+tx('হাতে থাকল'))
      e=L('বাজার').first; e.click(); K.press('End'); [K.press('Backspace') for _ in range(3)]; W(80); ok(tx('মোট খরচ')=='মোট খরচ=১০০' and tx('হাতে থাকল')=='হাতে থাকল=৬৬০০',n+'টাকা মুছলে মোটও বদলায়'); K.type('৩০০'); W(60)
      e=L('যাতায়াত').first; e.click(); K.press('End'); K.press('Enter'); K.type('অচেনা ২ কেজি ৫০ করে'); W(100); ok(g.locator('.calcn b').count()>=1,n+'বোঝা না গেলে জানায়'); K.press('Control+z'); W(100)
      while 'অচেনা' in g.locator('.prose').inner_text(): K.press('Control+z'); W(50)
      ok(tx('মোট খরচ')=='মোট খরচ=৪০০',n+'ফিরিয়ে নিলে আগের মোট '+tx('মোট খরচ')); shot('filled')
      body=g.locator('.prose').inner_text(); ok('নিয়ম' not in body and 'বুঝেছি' not in body,n+'কার্ড নোটের লেখায় নেই'); g.locator('.rule .plain').click(); ok(g.locator('.rule[open]').count()==0,n+'বুঝেছি চাপলে ছোট'); W(700)
      # আসলটি অক্ষত, নোট আলাদা
      if mob: g.click('.bar [aria-label="ফিরে যাও"]') if g.locator('.bar [aria-label="ফিরে যাও"]').count() else g.go_back()
      W(600); ok(g.locator('.row').count()==rows+1,n+'আলাদা নোট হলো'); 
      if mob: g.click(T)
      else: g.click('#side >> text=টেমপ্লেট')
      g.wait_for_selector('.dlg.full'); g.click('[data-t=daily]'); W(800); ok('৫০০০' not in g.locator('.prose').inner_text() and tx('মোট আয়')=='মোট আয়=',n+'আসল টেমপ্লেট খালি আছে'); ok(g.locator('.rule').count()==1 and g.locator('.rule[open]').count()==0,n+'কার্ড ছোটই থাকে')
      if mob: g.go_back(); W(500)
      # মাল ক্রয়, খালি নোটের পরামর্শ থেকে
      g.click('#new'); g.wait_for_selector('#title:focus'); ok(g.locator('.starters').is_visible(),n+'খালি নোটে টেমপ্লেটের পথ'); shot('fresh'); k=g.evaluate("new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const a=q.result.transaction('notes').objectStore('notes').count();a.onsuccess=()=>r(a.result)}})")
      g.click('.starters >> text=মাল ক্রয়'); W(800); ok(g.input_value('#title').startswith('মাল ক্রয়'),n+'একই খালি নোটে বসে'); ok(g.evaluate("new Promise(r=>{const q=indexedDB.open('qalam');q.onsuccess=()=>{const a=q.result.transaction('notes').objectStore('notes').count();a.onsuccess=()=>r(a.result)}})")==k,n+'বাড়তি খালি নোট পড়ে থাকে না')
      put('পণ্য','বিস্কুট ১০x১২০='); ok('=১২০০' in tx('পণ্য'),n+'গুণ '+tx('পণ্য')); put('নগদ দিলাম','৭০০'); ok(tx('বাকি থাকল')=='বাকি থাকল=৫০০',n+'বাকি '+tx('বাকি থাকল')); put('পণ্য','চিনি ৮০০',3); put('নগদ দিলাম','৮০০',1); ok(tx('বাকি থাকল',1)=='বাকি থাকল=০' and tx('সব মিলিয়ে ক্রয়')=='সব মিলিয়ে ক্রয়=২০০০' and tx('সব মিলিয়ে নগদ')=='সব মিলিয়ে নগদ=১৫০০' and tx('সব মিলিয়ে বাকি')=='সব মিলিয়ে বাকি=৫০০',n+'সব সেলসম্যান মিলিয়ে '+tx('সব মিলিয়ে বাকি')); shot('buy')
      g.reload(); g.wait_for_selector('.row'); W(500); g.locator('.row',has_text='মাল ক্রয়').first.click(); W(600); ok(tx('সব মিলিয়ে বাকি')=='সব মিলিয়ে বাকি=৫০০',n+'পাতা নতুন করলেও থাকে'); ok(g.locator('.rule').count()==1,n+'কার্ডও থাকে'); put('নগদ দিলাম','০'); ok(tx('বাকি থাকল')=='বাকি থাকল=-৫৮০০',n+'বদলালে সব নতুন '+tx('বাকি থাকল')); K.press('Backspace'); W(600)
      # আমার টেমপ্লেট
      g.click('.bar [aria-label="আরও"]') if g.locator('.bar [aria-label="আরও"]').count() else g.click('.dotb'); g.click('text=টেমপ্লেট বানান'); W(400); g.click('.toast button'); g.wait_for_selector('.tcard.own'); ok(g.locator('.tcard.own').count()==1,n+'আমার টেমপ্লেট'); g.locator('.tcard.own').scroll_into_view_if_needed(); shot('own'); before=g.evaluate("document.querySelectorAll('.row').length"); g.click('.tcard.own .tuse'); W(800); ok('বিস্কুট' in g.locator('.prose').inner_text(),n+'নিজেরটা থেকে নতুন নোট')
      if mob: g.go_back(); W(500)
      ok(g.locator('.row').count()==rows+4 if not mob else g.locator('.row').count()>=rows+4,n+f'তালিকায় টেমপ্লেট মেশে না {g.locator(".row").count()} {rows}')
      c.close()
    b.close()
finally: srv.kill()
ok(not errs,'কনসোলে ভুল নেই '+str(errs[:4])); print('BAD',bad) if bad else print('সব ঠিক'); raise SystemExit(bool(bad))
