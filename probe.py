
import re,subprocess,requests,sys,numpy as np
src=open('src/qari.js').read(); K=re.findall(r"\['([a-z]+)', '([^']+)', '",src); K=[x for i,x in enumerate(K) if i%8==int(sys.argv[1])]
EX={'qatami':[97,114,82,83],'banna':[108,103,101,89],'maher':[16,9],'suesy':[80,74],'husary':[103,97],'basitm':[103,97],'abdulkareem':[103,97],'budair':[109],'minshawim':[64],'neana':[102],'bukhatir':[84],'juhany':[4]}
from transformers import WhisperProcessor,WhisperForConditionalGeneration
import torch
N='tarteel-ai/whisper-base-ar-quran'; P=WhisperProcessor.from_pretrained(N); M=WhisperForConditionalGeneration.from_pretrained(N).eval(); S=requests.Session()
for k,f in K:
    for s in [1,24,36,112]+EX.get(k,[]):
        try:
            b=S.get(f'https://everyayah.com/data/{f}/{s:03}001.mp3',timeout=60).content; o=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-t','29','-ac','1','-ar','16000','-f','f32le','-'],input=b,capture_output=True).stdout,np.float32)
            with torch.no_grad(): t=P.batch_decode(M.generate(P(o,sampling_rate=16000,return_tensors='pt').input_features,max_new_tokens=80),skip_special_tokens=True)[0]
            q=''
            if s==1:
                e=subprocess.run(['ffmpeg','-i','-','-af','silencedetect=noise=-32dB:d=0.25','-f','null','-'],input=b,capture_output=True).stderr.decode(); q=' sil '+' '.join(re.findall(r'silence_(?:start|end): ([0-9.]+)',e))
            print('@',k,s,round(len(o)/16000,2),t[:90],q,flush=True)
        except Exception as e: print('@',k,s,'ERR',str(e)[:80],flush=True)
