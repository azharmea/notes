import re,json,subprocess,requests,numpy as np,concurrent.futures as cf
Q=json.load(open('static/quran-2.json'))['a']; src=open('src/qari.js').read(); K=re.findall(r"\['([a-z]+)', '([^']+)', '",src); S=requests.Session()
def size(a):
    k,f,s,v=a
    for _ in range(3):
        try:
            r=S.head(f'https://everyayah.com/data/{f}/{s:03}{v:03}.mp3',timeout=20); return a,(int(r.headers.get('content-length',0)) if r.ok else -r.status_code)
        except Exception as e: pass
    return a,-1
jobs=[(k,f,s,1) for k,f in K for s in range(1,115)]
with cf.ThreadPoolExecutor(8) as p: Z={(a[0],a[2]):z for a,z in p.map(size,jobs)}
L=np.array([len(re.findall('[\u0621-\u064a\u0671]',Q[s][0])) for s in range(114)])
muq={2,3,7,10,11,12,13,14,15,19,20,26,27,28,29,30,31,32,36,38,40,41,42,43,44,45,46,50,68}
todo=[]
for k,f in K:
    z=np.array([Z[k,s] for s in range(1,115)],float); bad=[s+1 for s in range(114) if z[s]<=0]; idx=[s for s in range(114) if s!=0 and s+1 not in muq and z[s]>0]
    b=np.median((z[idx])/(L[idx]+3)); r={s+1:z[s]/(b*(L[s]+3)) for s in idx}; out=sorted([s for s in r if r[s]>1.7],key=lambda s:-r[s])[:6]
    print('@',k,'basmala/ikhlas size',round(z[0]/z[111],2),'missing',bad,'out',[(s,round(r[s],2)) for s in out],flush=True)
    todo+=[(k,f,s) for s in dict.fromkeys([1,9,36,78,103,108,112]+out)]
from transformers import pipeline
A=pipeline('automatic-speech-recognition',model='tarteel-ai/whisper-base-ar-quran',device=-1)
def get(a):
    k,f,s=a
    try: b=S.get(f'https://everyayah.com/data/{f}/{s:03}001.mp3',timeout=60).content; o=subprocess.run(['ffmpeg','-v','error','-i','-','-t','28','-ac','1','-ar','16000','-f','f32le','-'],input=b,capture_output=True).stdout; return a,np.frombuffer(o,np.float32)
    except Exception as e: return a,None
R={}
with cf.ThreadPoolExecutor(6) as p:
    for a,x in p.map(get,todo):
        if x is None or len(x)<800: R[a]=(0,'NOAUDIO'); continue
        try: t=A({'raw':x,'sampling_rate':16000})['text']
        except Exception as e: t='ERR '+str(e)[:50]
        R[a]=(len(x)/16000,t)
for k,f in K:
    one=R[k,f,1]; bis=[s for (a,_,s),(d,t) in R.items() if a==k and s!=1 and re.search('بسم|الرحمن الرحيم',re.sub('[\u064b-\u065f\u0670]','',t).replace('ٱ','ا'))]
    print('#',k,round(one[0],1),one[1],'| basmala in:',bis,[(s,R[k,f,s][1][:70]) for s in bis[:3]],flush=True)
    print('  ',[(s,round(R[k,f,s][0],1),R[k,f,s][1][:60]) for s in (103,112)])
