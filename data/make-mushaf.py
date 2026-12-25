# মদিনা মুসহাফ (১৪৪১ হি.) ৬০৪ পাতার গঠন বানায় ও মেলায় → static/mushaf-1.json
# চাই /tmp/m/q4 (npm quran-qcf4@1.1.0) ও /tmp/m/tl (npm @tlawat/mushaf-fonts-qpc-v4@1.20260912.0), খোলা অবস্থায়; pip fonttools brotli
# দুটি স্বাধীন উৎসের প্রতিটি শব্দের চওড়া মেলানো হয়। QUL-এর পাতা ৩৫১-এ ২৪:১৯-এর একটি শব্দ নেই আর পাতা ১৬১-এর ফাইল নষ্ট, তাই এই দুটি quran-qcf4 থেকে
import json,statistics,collections
from fontTools.ttLib import TTFont
D=json.load(open('/home/claude/notes/static/quran-2.json')); pages=[];FQ={}; ALT={161:'QCF4_Hafs_13',351:'QCF4_Hafs_27'}; A=[[0]*len(s) for s in D['a']]; R=[]; q27=TTFont('/tmp/m/q4/package/fonts-woff2/QCF4_Hafs_27_W.woff2'); rub=[]
for p in range(1,605):
    j=json.load(open(f'/tmp/m/q4/package/pages/{p:03d}.json')); lines=[];first=None;ws=[]
    for l in j['lines']:
        t=l['words'][0]['type']
        if t=='surah_header': lines.append('h'); continue
        if t=='bismillah': lines.append('b'); continue
        k=[w for w in l['words'] if w['type'] in('word','end','quarter')]; assert len(k)==len(l['words']),(p,l['line']); lines.append(len(k)); ws+=k
    first=list(map(int,ws[0]['verse_key'].split(':')))
    prev=None
    for w in ws:
        s,v=map(int,w['verse_key'].split(':')); A[s-1][v-1]+=1
        if w['type']=='quarter':
            rub.append((s,v)); assert prev!=(s,v),(p,s,v)
        prev=(s,v)
    if p in ALT:
        base=[w['code'] for w in ws]; assert {w['font'] for w in ws}=={ALT[p]}; F=TTFont(f'/tmp/m/q4/package/fonts-woff2/{ALT[p]}_W.woff2'); cm=F.getBestCmap(); W=[F['hmtx'][cm[x]][0]/F['head'].unitsPerEm for x in base]; z=[]
    else:
        f=TTFont(f'/tmp/m/tl/package/fonts/p{p}.woff2',lazy=True); cm=f.getBestCmap(); base=0; z=[];W=[]
        for x in range(0xfc41,max(cm)+1):
            a=f['hmtx'][cm[x]][0] if x in cm else None
            if a is None: z.append(-(x-0xfc41))
            elif a<60: z.append(x-0xfc41)
            else: W.append(a/2500)
        assert len(W)==len(ws),p
        r=[]
        for a,w in zip(W,ws):
            fn=w['font']
            if fn not in FQ: F=TTFont(f'/tmp/m/q4/package/fonts-woff2/{fn}_W.woff2'); u=F['head'].unitsPerEm; FQ[fn]={c:F['hmtx'][g][0]/u for c,g in F.getBestCmap().items()}
            r.append(a/FQ[fn][w['code']])
        assert all(.78<x<1.27 for x in r),(p,min(r),max(r))
    i=0
    for n in lines:
        if isinstance(n,int): R.append((sum(W[i:i+n]),p,n)); i+=n
    pages.append([*first,lines,z,*( [base] if base else [])])
print('rub',len(rub)); assert sum(map(sum,A))==77448+6236+199
full=[r for r in R if r[1]>2]; m=statistics.median(r[0] for r in full); print('median',m, 'max',max(full)); h=collections.Counter(round(r[0]/m,2) for r in full); print(sorted(h.items())[:40]); print(sorted(h.items())[-8:]); 
i=0
for P in pages: # ছোট সারি মাঝখানে বসে: ঋণাত্মক
    for k,n in enumerate(P[2]):
        if isinstance(n,int):
            if R[i][0]<m*.93 or R[i][1]<=2: P[2][k]=-n
            i+=1
json.dump({'p':pages,'n':A},open('/home/claude/notes/static/mushaf-1.json','w'),separators=(',',':'))
