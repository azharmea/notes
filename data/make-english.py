# ইংরেজি অনুবাদ (শুধু খোঁজার জন্য): QuranEnc.com, Rowwad Translation Center, V1.0.22 → static/quran-en-1.json, লেখা হুবহু।
# শর্ত: বদল নয়, প্রকাশক, উৎস ও ভার্সন লিখতে হবে, নতুন ভার্সন এলে হালনাগাদ। চালানো: python3 data/make-english.py <api থেকে নামানো {সূরা: [[আয়াত, লেখা, টীকা]]}>
import json, sys
D = json.load(open(sys.argv[1])); Q = json.load(open('static/quran-2.json'))['a']; out = [[x[1] for x in D[str(s + 1)]] for s in range(114)]
assert all(len(out[s]) == len(Q[s]) and all(out[s]) for s in range(114)) and all([int(x[0]) for x in D[str(s + 1)]] == list(range(1, len(Q[s]) + 1)) for s in range(114))
json.dump(out, open('static/quran-en-1.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('ok', sum(map(len, out)))
