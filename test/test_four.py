"""4 odpowiedzi i wielokrotny wybór: układanie, kod w ramce i odczyt symulowanych zdjęć (także poprawki dużym X).
Cichy błąd = rząd uznany za pewny, a inny niż zaznaczył uczeń."""
import base64,collections,random,sys
from common import *
from playwright.sync_api import sync_playwright
from atlas_decode import Decoder
MODES=[(4,0),(3,1),(4,1)]
LAY=[(10,5,1),(5,5,0),(20,0,1),(14,3,0),(10,0,1),(8,2,1)]
def cross(im,x,y,k,rnd):
    ink=rnd.choice([(20,20,20),(110,40,25)]);r=rnd.uniform(4,5.5);P=lambda a,b:(int(a*k),int(b*k))
    for s in(-1,1):cv2.line(im,P(x-r,y-r*.75*s),P(x+r,y+r*.75*s),ink,max(2,int(.6*k)),cv2.LINE_AA)
def main(N):
    rnd=random.Random(int(sys.argv[2]) if len(sys.argv)>2 else 5);bad=[];res=collections.defaultdict(collections.Counter)
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_context().new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(FILE);cards=[]
        for i,(n,o,ex) in enumerate(LAY):
            for K,m in MODES:
                info=pg.evaluate(COMPOSE,[n,o,bool(ex),i*71+K+m,'mix',K,m]);assert info[0]['end']<=279.4
                q=pg.evaluate('()=>({two:_Q.closed.every(q=>q.also&&q.also.length===1),none:_Q.closed.every(q=>!q.also),len:_Q.closed.every(q=>1+(q.also||[]).length+q.wrong.length===(_Q.k||3))})')
                assert q['len'] and (q['two'] if m else q['none']),(K,m,q)
                for v in(0,1):
                    key=info[v]['p']['key'];assert all(bin(x).count('1')==2 for x in key) if m else all(0<=x<K for x in key),key
                    assert pg.evaluate('p=>same(decode(encode(p)),p)',info[v]['p']),info[v]['p']
                cards.append((K,m,info,rasters(pg)))
        b.close()
    d=Decoder()
    for i in range(N):
        K,m,info,im=cards[i%len(cards)];v=rnd.randint(0,1);a=im[v].copy();P=info[v]['p'];k=a.shape[1]/210
        num,ans,op=fill(a,info[v],rnd);kind='zwykłe'
        if i%4==3: # poprawka: uczeń zamalował złe kółko, skreślił je i zamalował inne
            kind='poprawka X'
            for j,y in enumerate(info[v]['rows']):
                if rnd.random()<.6:continue
                marked=[x for x in range(K) if ans[j]>0 and ans[j]>>x&1] if m else ([ans[j]] if ans[j]>=0 else [])
                free=[x for x in range(K) if x not in marked]
                if not free:continue
                x=rnd.choice(free);blob(a,OPTX(x,K),y,k,rnd);cross(a,OPTX(x,K),y,k,rnd)
        ph=photo(a,rnd,1500,2000) if i%2 else photo(a,rnd,720,1280);r=d.photo(ph) if i%2 else d.frame(ph)
        t=res[(K,m,kind)];t['zdjęć']+=1
        if not r['ok']:t['nieodczytane']+=1;continue
        if r['key']!=P['key'] or r['ver']!=v or r['num']!=P['num'] or r.get('k',3)!=K or r.get('m',0)!=m:t['ZŁY KOD']+=1;bad.append((i,K,m,'kod'));continue
        if r['number']!=num and not r['numberDoubt']:t['CICHY BŁĄD']+=1;bad.append((i,K,m,'numer'))
        for j,(x,y) in enumerate(zip(ans,r['answers'])):
            w=r['why'][j];t['rzędów']+=1;t['pewne' if w=='ok' else 'puste' if w=='blank' else 'do decyzji']+=1
            if w in('ok','blank') and x!=y:t['CICHY BŁĄD']+=1;bad.append((i,K,m,kind,j,x,y))
        t['otwarte źle']+=sum(x!=y and x is not None for x,y in zip(r['open'],op))
    d.close()
    for key,t in sorted(res.items()):print(f'k={key[0]} wielokrotny={key[1]} {key[2]:10}',dict(t))
    T=sum(res.values(),collections.Counter());print('RAZEM',dict(T));print(bad[:20]);print('błędy strony:',errs)
    return bool(errs) or T['CICHY BŁĄD']>0 or T['ZŁY KOD']>0 or T['nieodczytane']>T['zdjęć']*.05
if __name__=='__main__':sys.exit(main(int(sys.argv[1]) if len(sys.argv)>1 else 360))
