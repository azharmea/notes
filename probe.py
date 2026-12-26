import re,json,random,subprocess,requests,numpy as np,concurrent.futures as cf,difflib
from transformers import WhisperProcessor,WhisperForConditionalGeneration
import torch
Q=json.load(open('static/quran-2.json'))['a']; random.seed(9)
PAIR={14006:0,26019:3,35021:0,36163:0,40046:24}; JOIN={1180:2,7005:3,12036:7,36129:2}
def files(s,v,i):
    k=s*1000+v
    if k in PAIR: p=PAIR[k]; return [i+1,i+2] if i==p else [i+(2 if i>p else 1)]
    return [i+(0 if k in JOIN and i>JOIN[k] else 1)]
W=lambda s,v:Q[s][v].replace('۞','').split()
J=[(k//1000,k%1000,i,1) for k in {**PAIR,**JOIN} for i in range(len(W(k//1000,k%1000)))]
al=[(s,v) for s in range(114) for v in range(len(Q[s])) if len(W(s,v))>5]
for s,v in random.sample(al,220): c=len(W(s,v)); J+=[(s,v,i,0) for i in {random.randrange(c),c-1}]
N='tarteel-ai/whisper-base-ar-quran'; P=WhisperProcessor.from_pretrained(N); M=WhisperForConditionalGeneration.from_pretrained(N).eval(); S=requests.Session()
bare=lambda t:re.sub('[^\u0621-\u064a]','',re.sub('[أإآٱ]','ا',re.sub('[\u064b-\u065f\u0670\u06d6-\u06ed]','',t)).replace('ة','ه').replace('ى','ي'))
def get(j):
    s,v,i,_=j; X=[]
    for w in files(s,v,i):
        r=S.get(f'https://audio.qurancdn.com/wbw/{s+1:03}_{v+1:03}_{w:03}.mp3',timeout=60); X.append(np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','1','-ar','16000','-f','f32le','-'],input=r.content,capture_output=True).stdout,np.float32))
    return j,np.concatenate(X)
sim=lambda a,b:difflib.SequenceMatcher(None,a,b).ratio(); good=[];n=0
with cf.ThreadPoolExecutor(4) as ex:
    for (s,v,i,e),x in ex.map(get,J):
        with torch.no_grad(): t=bare(P.batch_decode(M.generate(P(x,sampling_rate=16000,return_tensors='pt').input_features,max_new_tokens=24),skip_special_tokens=True)[0])
        L=[bare(w) for w in W(s,v)]; R=[sim(t,w) for w in L]; g=R[i]; n+=1; good.append(g)
        if e: print('@E',s+1,v+1,i,round(g,2),L[i],'|',t,flush=True)
        elif g<.55: print('@LOW',s+1,v+1,i,round(g,2),L[i],'|',t,'| best',int(np.argmax(R)),flush=True)
print('@SUM',n,'median',np.median(good),'>=.55',sum(g>=.55 for g in good))
