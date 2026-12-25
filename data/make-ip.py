# উপমহাদেশের মুসহাফ: হাফেজি ১৫ সারি (কুদরতউল্লাহ, ৬১০ পাতা) ও তাজ কোম্পানি ১৬ সারি (৫৪৮ পাতা) → static/ip/ip-1.json
# গঠন: QUL (Tarteel), CC BY 4.0। লেখা ও হরফ: QuranWBW / QUL, সদকায়ে জারিয়া (বিক্রি বা বদল নয়)।
# python3 data/make-ip.py <github Mohammmed-Waleed/mushaf> <github chandraokta/al-kalam-pwa>
# দুটি আলাদা কপি শব্দে শব্দে, আর প্রতি আয়াতের মূল অক্ষর মদিনার হাফস পাঠের সাথে মেলানো হয়; না মিললে থামে।
import json,gzip,re,sys,unicodedata as U
A=json.load(open(sys.argv[1]+'/data/pages.json')); L=lambda n:json.load(gzip.open(f'{sys.argv[2]}/data/{n}.json.gz'))['pages']; B=L('layout-indopak'); C=L('layout-indopak-16')
Q=json.load(open('static/quran-2.json')); N=[len(s) for s in Q['a']]; assert sum(N)==6236
words={}; p15=[]; order=[]
for p in A:
    rows=[]
    for l in p:
        if l['t']!='w': rows.append('h' if l['t']=='s' else 'b'); continue
        if not l['w']: continue
        rows.append(-len(l['w']) if l['c'] else len(l['w']))
        for k,t in l['w']: s,v,w=map(int,k.split(':')); order.append((s,v,w)); words[(s,v,w)]=re.sub(r'\s+',' ',t.strip())
    p15.append(rows)
want=[]; T=[]
for s in range(114):
    T.append([])
    for v in range(N[s]):
        n=0
        while (s+1,v+1,n+1) in words: n+=1; want.append((s+1,v+1,n))
        assert n>1,(s+1,v+1); x=[words[(s+1,v+1,i+1)] for i in range(n)]; assert not any('|' in y for y in x); T[-1].append('|'.join(x))
assert order==want and len(want)==len(words)==83668
def other(P,n):
    out=[]; seq=[]
    for i in range(1,n+1):
        r=[]
        for l in P[str(i)]:
            if l['kind']=='surah': r.append('h')
            elif l['kind']=='bismillah': r.append('b')
            elif l['words']:
                r.append(len(l['words']))
                for k,w,t,e in l['words']: s,v=map(int,k.split(':')); seq.append((s,v,w)); assert re.sub(r'\s','',t)==re.sub(r'\s','',words[(s,v,w)]),(k,w)
        out.append(r)
    assert seq==want; return out
b15=other(B,610); p16=other(C,548); assert [[abs(x) if type(x)==int else x for x in r] for r in p15]==b15
def sk(s):
    s=U.normalize('NFD',s)
    for a,b in zip('یىکہھۃٱۀ','ييكههةاه'): s=s.replace(a,b)
    return ''.join(c for c in s if c in 'بتثجحخدذرزسشصضطظعغفقكلمنهة')
LIG={'\uf664':'نث','\uf665':'نث','\uf658':'ليتلطف','\uf666':'','\uf667':'','\uf668':'','\uf669':'','\uf65e':''}; bad=[]
for s in range(114):
    for v in range(N[s]):
        if sk(T[s][v])!=sk(Q['a'][s][v]): bad.append((s+1,v+1))
KNOWN=[(2,178),(3,36),(3,195),(4,124),(13,8),(16,58),(16,97),(18,19),(35,11),(40,40),(41,47),(49,13),(53,21),(53,27),(53,37),(53,45),(65,4),(72,16),(73,20),(75,39),(80,3),(92,3)] # জোড়া অক্ষরে লেখা শব্দ (الأنثى, وليتلطف…) চোখে মেলানো; ৭২:১৬ বানানের রীতি (أن لو / ألّو)
assert bad==KNOWN,set(bad)^set(KNOWN)
def starts(P):
    i=0; o=[]
    for r in P: o.append(want[i][:2]); assert want[i][2]==1 or P is p16; i+=sum(abs(x) for x in r if type(x)==int)
    assert i==len(want); return o
S=starts(p15); J=[(1,1),(2,142),(2,253),(3,92),(4,24),(4,148),(5,83),(6,111),(7,88),(8,41),(9,94),(11,6),(12,53),(15,2),(17,1),(18,75),(21,1),(23,1),(25,21),(27,60),(29,45),(33,31),(36,22),(39,32),(41,47),(46,1),(51,31),(58,1),(67,1),(78,1)]
assert all(j in S for j in J); assert [S.index(j)+1 for j in J]==[1]+[2+20*k for k in range(1,29)]+[586] # প্রতি পারা ২০ পাতা, পাতার মাথায় শুরু
assert sum(r.count('h') for r in p15)==sum(r.count('h') for r in p16)==114 and sum(r.count('b') for r in p15)==112
o=json.dumps({'t':T,'j':J,'e':{'ip15':p15,'ip16':p16}},ensure_ascii=False,separators=(',',':')); open('static/ip/ip-1.json','w').write(o); print('ঠিক আছে',len(o.encode())/1e6,'MB',set(len(r) for r in p15),set(len(r) for r in p16))
