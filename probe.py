
import re,subprocess,requests,sys,numpy as np,concurrent.futures as cf
src=open('src/qari.js').read(); K=re.findall(r"\['([a-z]+)', '([^']+)', '",src); me=int(sys.argv[1])
CUT={'abbad': 5.38, 'abdulkareem': 2.7, 'afasy': 6, 'ajamy': 2.94, 'akhdar': 5.65, 'alaqimy': 3.42, 'alili': 5.96, 'ayman': 6.28, 'ayyoub': 6.2, 'banna': 4, 'basfar': 4.3, 'basit': 3.93, 'basitm': 5.2, 'budair': 3, 'bukhatir': 3.4, 'dussary': 3.3, 'ghamidi': 4.9, 'hudhaify': 6.6, 'husary': 4.5, 'husarym': 5, 'jaber': 5.3, 'jibreel': 4.3, 'juhany': 3.27, 'maher': 3.5, 'mansoori': 5.2, 'matroud': 6.5, 'minshawi': 4.3, 'minshawim': 8, 'muallim': 4.1, 'neana': 4.4, 'parhizgar': 4.5, 'qahtani': 3.4, 'qasim': 3.5, 'qatami': 3.3, 'rifai': 3.9, 'salamah': 3.5, 'shatri': 5.8, 'shuraym': 2.7, 'sudais': 3, 'suesy': 4.2, 'tablawi': 5.1, 'tunaiji': 4.3, 'yassin': 3.4}
J=[(k,f,s,0,max(2.6,min(6.5,CUT[k]+.1))) for k,f in K for s in range(2,115)]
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
        with torch.no_grad(): t=P.batch_decode(M.generate(P(x,sampling_rate=16000,return_tensors='pt').input_features,max_new_tokens=16),skip_special_tokens=True)[0]
        t=re.sub(r'<[^>]*>','',t)
        print('@SEG',k,s,round(l,1),bare(t)[:60],flush=True)
print('@DONE',me,len(J))
