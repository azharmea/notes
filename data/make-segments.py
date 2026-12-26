# শব্দের সময়: quran-align (Collin Fair, CC BY 4.0), EveryAyah-এর ফাইল ধরে মাপা। static/seg/<কারি>-1.json বানায় (ডেটা বদলালে নম্বর বাড়াতে হবে, ডিভাইসে জমা থাকে)।
# প্রতি আয়াত: আমাদের লেখার প্রতি শব্দ শুরুর সময়, সেন্টিসেকেন্ডে, আগেরটি থেকে পার্থক্য হিসেবে। যে শব্দ আলাদা করা যায়নি তার পার্থক্য ০ (আগেরটির সঙ্গেই রঙিন হয়)।
# চালানো: python3 data/make-segments.py <খোলা ডেটার ফোল্ডার>
import json, re, sys, os
D = sys.argv[1]; Q = json.load(open('static/quran-2.json'))['a']
K = {'muallim': 'Husary_Muallim_128kbps', 'husary': 'Husary_64kbps', 'minshawi': 'Minshawy_Murattal_128kbps', 'afasy': 'Alafasy_128kbps', 'sudais': 'Abdurrahmaan_As-Sudais_192kbps', 'shuraym': 'Saood_ash-Shuraym_128kbps', 'basit': 'Abdul_Basit_Murattal_64kbps', 'shatri': 'Abu_Bakr_Ash-Shaatree_128kbps', 'rifai': 'Hani_Rifai_192kbps', 'basitm': 'Abdul_Basit_Mujawwad_128kbps', 'minshawim': 'Minshawy_Mujawwad_192kbps', 'tablawi': 'Mohammad_al_Tablaway_128kbps'}
PAIR = {(15, 7): 0, (27, 20): 3, (36, 22): 0, (37, 164): 0, (41, 47): 24}  # আমাদের যা এক শব্দ, তাদের দুই (wbw.js-এর PAIR)
words = lambda t: t.replace('۞', '').strip().split()
def load(p):
    t = open(p, encoding='utf-8', errors='replace').read(); return json.loads(t[t.index('[{') if '[{' in t else re.search(r'\[\s*\{\s*"', t).start():])
stat = {}
for k, f in K.items():
    J = {(x['surah'], x['ayah']): x.get('segments') for x in load(f'{D}/{f}.json')}; none = 0; odd = {}; lost = 0; full = []; os.makedirs('static/seg', exist_ok=True)
    for s in range(114):
        out = []
        for v, t in enumerate(Q[s]):
            c = len(words(t)); S = J.get((s + 1, v + 1)) or []; m = max([b for _, b, _, _ in S] or [0])
            z = PAIR.get((s + 1, v + 1), -1 if m <= c else 0); n = 1 if (s + 1, v + 1) in PAIR else max(0, m - c)  # সূরার শুরুর হরফ (الٓر) কোথাও কোথাও ভেঙে গোনা
            if z >= 0 and (v == 0 or (s + 1, v + 1) in PAIR): g = lambda i: i if i <= z else max(z, i - n); S = [[g(a), max(g(a) + 1, g(b)), x, y] for a, b, x, y in S]; m = max([b for _, b, _, _ in S] or [0])
            if m > c: odd[(s + 1, v + 1)] = (c, m); S = []
            if not S: none += 1; out.append(0); continue
            T = [None] * c
            for a, b, x, _ in S:
                for i in range(a, b):
                    if T[i] is None: T[i] = round(x / 10)
            lost += T.count(None); p = next(x for x in T if x is not None); q = []
            for x in T:
                x = p if x is None or x < p else x; q.append(x); p = x
            out.append([q[0]] + [q[i] - q[i - 1] for i in range(1, c)])
        full.append(out)
    json.dump(full, open(f'static/seg/{k}-1.json', 'w'), separators=(',', ':'))
    stat[k] = (none, lost, odd); print(k, 'ফাঁকা আয়াত', none, 'অনির্ণীত শব্দ', lost, 'অমিল', odd)
