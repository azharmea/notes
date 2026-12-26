import json,random,subprocess,requests,numpy as np,concurrent.futures as cf
Q=json.load(open('static/quran-2.json'))['a']; S=requests.Session(); random.seed(5)
OURS={'muallim':'Husary_Muallim_128kbps','husary':'Husary_128kbps','minshawi':'Minshawy_Murattal_128kbps','afasy':'Alafasy_128kbps','sudais':'Abdurrahmaan_As-Sudais_64kbps','shuraym':'Saood_ash-Shuraym_128kbps','basit':'Abdul_Basit_Murattal_64kbps','shatri':'Abu_Bakr_Ash-Shaatree_128kbps','rifai':'Hani_Rifai_64kbps','basitm':'Abdul_Basit_Mujawwad_128kbps','minshawim':'Minshawy_Mujawwad_64kbps','tablawi':'Mohammad_al_Tablaway_128kbps'}
ALT={'husary':'Husary_64kbps','sudais':'Abdurrahmaan_As-Sudais_192kbps','rifai':'Hani_Rifai_192kbps','minshawim':'Minshawy_Mujawwad_192kbps'}
def pcm(f,s,v):
    for _ in range(3):
        try:
            r=S.get(f'https://everyayah.com/data/{f}/{s:03}{v:03}.mp3',timeout=60); r.raise_for_status()
            return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','1','-ar','8000','-f','f32le','-'],input=r.content,capture_output=True).stdout,np.float32)
        except Exception as e: err=e
    return np.zeros(0,np.float32)
from scipy.signal import correlate
al=[(s+1,v+1) for s in range(114) for v in range(len(Q[s]))]
def env(x): n=len(x)//80; return np.abs(x[:n*80]).reshape(n,80).mean(1)
def one(a):
    k,s,v=a; x=pcm(OURS[k],s,v); seg=json.load(open(f'static/seg/{k}/{s}.json'))[v-1]; last=sum(seg)/100 if seg else -1; d=len(x)/8000; off=None; dd=None
    if k in ALT:
        y=pcm(ALT[k],s,v); dd=len(y)/8000-d
        if len(x)>8000 and len(y)>8000: A,B=env(x),env(y); A=A-A.mean(); B=B-B.mean(); c=correlate(A,B,'full'); i=int(c.argmax())-(len(B)-1); off=i/100
    return k,s,v,d,last,dd,off
J=[(k,s,v) for k in OURS for s,v in random.sample(al,60 if k in ALT else 40)]
R=[]
with cf.ThreadPoolExecutor(8) as p: R=list(p.map(one,J))
for k in OURS:
    r=[x for x in R if x[0]==k]; bad=[(x[1],x[2],round(x[3],2),round(x[4],2)) for x in r if x[4]>x[3]]; tail=[x[3]-x[4] for x in r]
    print('@',k,'n',len(r),'last>dur',bad[:5],'tail med',round(float(np.median(tail)),2),end=' ')
    if k in ALT: o=[x[6] for x in r if x[6] is not None]; dd=[x[5] for x in r]; print('dur diff med/max',round(float(np.median(dd)),3),round(max(map(abs,dd)),3),'offset med',round(float(np.median(o)),3),'range',min(o),max(o),'far',[(x[1],x[2],x[6]) for x in r if x[6] is not None and abs(x[6])>.15][:8],end='')
    print(flush=True)
W=lambda t:t.replace('۞','').strip().split()
PAIR={(15,7),(27,20),(36,22),(37,164),(41,47)}; JOIN={(2,181),(8,6),(13,37),(37,130)}
def hd(a):
    s,v,w=a
    for _ in range(3):
        try: r=S.head(f'https://audio.qurancdn.com/wbw/{s:03}_{v:03}_{w:03}.mp3',timeout=20); return a,r.status_code,int(r.headers.get('content-length',0)),r.headers.get('content-type')
        except Exception as e: pass
    return a,-1,0,''
T=[]
for s,v in random.sample(al,900):
    c=len(W(Q[s-1][v-1])); T+=[(s,v,random.randint(1,c)),(s,v,c)]
with cf.ThreadPoolExecutor(8) as p: H=list(p.map(hd,set(T)))
print('@wbw n',len(H),'bad',[h for h in H if h[1]!=200][:20],len([h for h in H if h[1]!=200]),'size med/max',int(np.median([h[2] for h in H])),max(h[2] for h in H),H[0])
with cf.ThreadPoolExecutor(8) as p:
    for s,v in sorted(PAIR|JOIN|{(1,1),(2,1),(10,1),(112,1)}):
        c=len(W(Q[s-1][v-1])); print('@edge',s,v,'ours',c,[ (w,h[1]) for w in (c-1,c,c+1,c+2) if w>0 for h in [hd((s,v,w))]])
r=S.get('https://audio.qurancdn.com/wbw/001_001_001.mp3',timeout=20); print('@hdr',{k:v for k,v in r.headers.items() if k.lower() in('content-type','cache-control','access-control-allow-origin','server')})
