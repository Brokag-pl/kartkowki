"""Odczyt syntetycznych zdjęć kart: wszystkie układy, obroty, światło, szum, bazgroły na ramce."""
import base64,random,sys,time,collections
from common import *
from playwright.sync_api import sync_playwright
LAY=[(10,5,1),(10,5,0),(5,5,1),(5,5,0),(20,0,1),(20,0,0),(10,0,1),(5,0,1),(14,3,1),(18,1,1),(8,2,0),(16,2,1),(12,4,1),(7,0,1)]
RUN='''async([b,forced])=>{const im=await createImageBitmap(await(await new Response(Uint8Array.from(atob(b),c=>c.charCodeAt(0)))).blob());let r;for(const m of[1800,2600,1300]){const k=Math.min(1,m/Math.max(im.width,im.height));r=await decodeSrc(im,Math.round(im.width*k),Math.round(im.height*k),forced);if(r.ok||k===1)break}return r}'''
def main(N):
    rnd=random.Random(int(sys.argv[2]) if len(sys.argv)>2 else 11);res=collections.defaultdict(lambda:[0,0,0,0]);bad=[];ms=[]
    with sync_playwright() as p:
        b=p.chromium.launch();c=b.new_context();pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(FILE);cards=[]
        for i,(n,o,ex) in enumerate(LAY):
            info=pg.evaluate(COMPOSE,[n,o,bool(ex),i*71+1,'mix']);cards.append((info,rasters(pg)))
        kinds=['zwykłe','zwykłe','bazgroły 1 bok','bazgroły 2 boki','bazgroły 3 boki','obrót 90/180/270','obrót dowolny','wideo 1280']
        for i in range(N):
            info,im=cards[i%len(LAY)];v=i//len(LAY)%2;kind=kinds[(i//len(LAY)+i)%len(kinds)];a=im[v].copy();num,ans,op=fill(a,info[v],rnd)
            if 'bazgroły' in kind:
                for s in rnd.sample(range(4),int(kind.split()[1])):scribble(a,rnd,s)
            ph=photo(a,rnd,*( (720,1280) if 'wideo' in kind else (1500,2000)),rot=rnd.choice([90,180,270]) if '90' in kind else rnd.uniform(0,360) if 'dowolny' in kind else None)
            if i<4:cv2.imwrite(str(OUT/f'photo{i}.jpg'),ph)
            r=pg.evaluate(RUN,[base64.b64encode(cv2.imencode('.jpg',ph,[1,92])[1]).decode(),None]);ms.append(r['ms']);t=res[kind];t[0]+=1
            if not r['ok']:t[3]+=1;bad.append((i,kind,'nieodczytane',bool(r['corners'])));cv2.imwrite(str(OUT/f'fail{i}.jpg'),ph);continue
            idok=r['key']==info[v]['p']['key'] and r['ver']==v and r['num']==info[v]['p']['num']
            wrong=(r['number']!=num and not r['numberDoubt'])+sum(x!=y and not d for x,y,d in zip(r['answers'],ans,r['doubt']))+sum(x!=y and x is not None for x,y in zip(r['open'],op))
            clean=idok and not wrong and r['number']==num and r['answers']==ans and r['open']==op
            if clean:t[1]+=1
            elif idok and not wrong:t[2]+=1;bad.append((i,kind,'do potwierdzenia',sum(r['doubt'])))
            else:t[3]+=1;bad.append((i,kind,'BŁĄD',idok,wrong,num,r['number'],[(k,x,y) for k,(x,y) in enumerate(zip(ans,r['answers'])) if x!=y],[(x,y) for x,y in zip(op,r['open']) if x!=y]));cv2.imwrite(str(OUT/f'fail{i}.jpg'),ph)
        for k,t in res.items():print(f'{k:20} prób {t[0]:3}  bezbłędnie {t[1]:3}  do potwierdzenia {t[2]}  źle/brak {t[3]}')
        T=[sum(x) for x in zip(*res.values())];print('RAZEM',T);[print(' ',x) for x in bad[:25]]
        ms.sort();print('czas dekodowania ms: mediana %.0f, p95 %.0f'%(ms[len(ms)//2],ms[int(len(ms)*.95)]));print('błędy strony:',errs);b.close()
        return T,errs
if __name__=='__main__':
    T,e=main(int(sys.argv[1]) if len(sys.argv)>1 else 128);sys.exit(bool(e) or T[1]+T[2]<T[0]*.95)
