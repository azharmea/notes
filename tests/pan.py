# মুসহাফের সব বোতাম এক ঘরে: ঘরের জিনিসে চাপতে গেলে আগে গোল বোতাম খোলে, পাতায় চাপতে গেলে ঘর বন্ধ করে
IN=('.tplay','.tgear','.bnb','.wbb','.mkb','.tfo','.mexit','#mu-','#ti-','[data-m=','.mnav','.mpan','[aria-label="পরের পাতা"]','[aria-label="আগের পাতা"]','সব ঢাকো','সব দেখাও','প্রথম শব্দ রাখো','.seg >> text=হিফজ','.seg >> text=শোনা')
OUT=('.mg','[data-k=','.wba','.mbig','.mp')
def wrap(g):
    def go(s):
        if g.locator('.mfab').count()==0 or g.locator('dialog[open]').count(): return
        o=g.locator('.mus.pan').count()>0; i=any(x in s for x in IN)
        if i and not o: g.locator('.mfab').click(); g.wait_for_timeout(330)
        elif not i and o and any(s.startswith(x) for x in OUT): g.locator('.mveil').click(position={'x':5,'y':5}); g.wait_for_timeout(330)
    for f in ('click','tap','fill','select_option','press'):
        def mk(k): return lambda s,*a,**w:(go(s),k(s,*a,**w))[1]
        setattr(g,f,mk(getattr(g,f)))
    g.pan=lambda on=True: go('.mpan') if on else go('.mg')
    return g
