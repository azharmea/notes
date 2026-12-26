import urllib.request,json,os,time
os.makedirs('out',exist_ok=True)
def g(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ilm-daftar'}),timeout=60).read().decode()
        except Exception as e: err=e; time.sleep(3)
    print('@ERR',u,err); return ''
l=json.loads(g('https://quranenc.com/api/v1/translations/list/en?localization=en') or '{}'); print('@LIST',json.dumps(l)[:3000])
for k in ('english_rwwad','english_saheeh'):
    D={}
    for s in range(1,115):
        x=json.loads(g(f'https://quranenc.com/api/v1/translation/sura/{k}/{s}') or '{}'); D[s]=[[y['aya'],y['translation'],y.get('footnotes')] for y in x.get('result',[])]
    print('@N',k,sum(map(len,D.values()))); json.dump(D,open(f'out/{k}.json','w'),ensure_ascii=False)
open('out/terms.html','w').write(g('https://quranenc.com/en/home/about')+'\n=====\n'+g('https://quranenc.com/en/home')+'\n====\n'+g('https://quranenc.com/en/home/api'))
