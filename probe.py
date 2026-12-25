
import re,subprocess,requests,sys,numpy as np,concurrent.futures as cf
src=open('src/qari.js').read(); K=re.findall(r"\['([a-z]+)', '([^']+)', '",src); me=int(sys.argv[1])
OFF={'basfar':[0,7.35],'jaber':[0,7.15],'mansoori':[0,11.1],'parhizgar':[0,5.3],'banna':[0,5.3],'husarym':[3.85],'minshawim':[4.1]}
CUT={'basfar':6.9,'jaber':6.5,'mansoori':9,'parhizgar':4.5,'banna':5.2}
J=[(k,f,s,0,12) for k,f in K for s in range(2,115)]+[(k,f,1,o,(CUT.get(k,99) if o==0 else 99)) for k,f in K if k in OFF for o in OFF[k]]
J=[j for i,j in enumerate(J) if i%20==me]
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
        if s==1: print('@ONE',k,o,round(l,1),t,flush=True)
        elif '\u0628\u0633\u0645' in bare(t) or '\u0627\u0639\u0648\u0630 \u0628\u0627\u0644\u0644\u0647' in bare(t) or '\u0627\u0644\u0631\u062d\u0645\u0646 \u0627\u0644\u0631\u062d\u064a\u0645' in bare(t): print('@HAS',k,s,round(l,1),t[:70],flush=True)
print('@DONE',me,len(J))
