
import re,subprocess,requests,sys,numpy as np,concurrent.futures as cf
src=open('src/qari.js').read(); K=re.findall(r"\['([a-z]+)', '([^']+)', '",src); me=int(sys.argv[1])
OFF={}
MQ=[2,3,7,10,11,12,13,14,15,19,20,26,27,28,29,30,31,32,36,38,40,41,42,43,44,45,46,50,68]
J=[(k,f,s,0,c) for k,f in K if k in('banna','parhizgar') for s in MQ+[21,58,112,1,55,67] for c in (4.6,)]
from transformers import WhisperProcessor,WhisperForConditionalGeneration
import torch
N='tarteel-ai/whisper-base-ar-quran'; P=WhisperProcessor.from_pretrained(N); M=WhisperForConditionalGeneration.from_pretrained(N).eval(); S=requests.Session()
def get(j):
    k,f,s,o,c=j
    for _ in range(3):
        try:
            b=S.get(f'https://everyayah.com/data/{f}/{s:03}001.mp3',timeout=60); b.raise_for_status(); x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ac','1','-ar','16000','-f','f32le','-'],input=b.content,capture_output=True).stdout,np.float32); return j,x[int(o*16000):int(min(c,29)*16000)],len(x)/16000
        except Exception as e: err=e
    return j,None,str(err)
bare=lambda t:re.sub('[\u064b-\u065f\u0670]','',t).replace('\u0671','\u0627')
with cf.ThreadPoolExecutor(4) as ex:
    for (k,f,s,o,c),x,l in ex.map(get,J):
        if x is None or len(x)<1600: print('@ERR',k,s,l,flush=True); continue
        with torch.no_grad(): t=P.batch_decode(M.generate(P(x,sampling_rate=16000,return_tensors='pt').input_features,max_new_tokens=40),skip_special_tokens=True)[0]
        t=re.sub(r'<[^>]*>','',t)
        print('@SEG',k,s,round(l,1),t[:80],flush=True)
print('@DONE',me,len(J))
