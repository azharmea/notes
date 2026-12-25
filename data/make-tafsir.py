# QuranEnc.com-এর আসল কপি (API থেকে নামানো) → static/tf/{mk,zk}/<সূরা>.json, আর অনুবাদ হুবহু করে static/quran-2.json
# python3 data/make-tafsir.py <qe ফোল্ডার: bengali_mokhtasar/ bengali_zakaria/> <পুরনো quran json>
# শর্ত (quranenc.com): লেখা বদলানো যাবে না, উৎস ও ভার্সন লিখতে হবে। মুখতাসার V1.0.0, যাকারিয়া V1.1.1
import json,re,os,sys
D=sys.argv[1]; Q=json.load(open(sys.argv[2])); N=[len(s) for s in Q['a']]; norm=lambda t:re.sub(r'[\s,;:।\-–—.!?|‘’“”"\'\u200c\u200d]|</?b>','',t); n=0
for k,o in (('bengali_mokhtasar','mk'),('bengali_zakaria','zk')):
    os.makedirs(f'static/tf/{o}',exist_ok=True)
    for s in range(1,115):
        r=json.load(open(f'{D}/{k}/{s}.json'))['result']; assert [(int(x['sura']),int(x['aya'])) for x in r]==[(s,i+1) for i in range(N[s-1])]
        if o=='mk': out=[x['translation'] for x in r]
        else:
            out=[[x['translation'],x['footnotes'] or ''] for x in r]
            for i,x in enumerate(r):
                assert not re.search(r'<(?!/?b>)',x['translation']+(x['footnotes'] or ''))
                t=re.sub(r'\s+',' ',re.sub(r'\s*\[\u200c?[০-৯0-9,\s]+।?(\]|(?=।))','',re.sub(r'</?b>','',x['translation']))).strip(); assert norm(t)==norm(Q['b'][s-1][i]),(s,i+1,t); Q['b'][s-1][i]=t; n+=1
        json.dump(out,open(f'static/tf/{o}/{s}.json','w'),ensure_ascii=False,separators=(',',':'))
assert n==6236; json.dump(Q,open('static/quran-2.json','w'),ensure_ascii=False,separators=(',',':')); print('ঠিক আছে',n)
