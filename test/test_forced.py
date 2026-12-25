"""Ramka całkiem zamazana, test i wersja wybrane ręcznie: czy odpowiedzi nadal czytają się poprawnie."""
import collections,sys
from common import *
from atlas_decode import Decoder
import make_cards
C=make_cards.make();d=Decoder();c=collections.Counter();N=int(sys.argv[1]) if len(sys.argv)>1 else 200;ms=[]
for i in range(N):
    rnd=random.Random(900+i);x=C[i%16];im=x['img'].copy();n,a,o=fill(im,x['info'],rnd);k=im.shape[1]/210;z=lambda v:v+rnd.uniform(-2.6,2.6)
    for s in range(4):
        for j in range(3):cv2.polylines(im,[np.array([[(21+168*q/90)*k,z(10)*k] if s==0 else [z(200)*k,(21+255*q/90)*k] if s==1 else [(21+168*q/90)*k,z(287)*k] if s==2 else [z(10)*k,(21+255*q/90)*k] for q in range(91)],np.int32)],False,(40,40,40),int(k))
    ph=photo(im,rnd,1500,2000);r0=d.photo(ph)
    if r0['ok']:c['odczytane mimo zniszczenia']+=1;c['zły test']+=r0['key']!=x['info']['p']['key']
    r=d.photo(ph,{k:v for k,v in x['info']['p'].items()});ms.append(r['ms'])
    if not r['ok']:c['ręcznie: nieodczytane']+=1;continue
    c['ręcznie: odczytane']+=1
    for w,p,q in zip(r['why'],r['answers'],a):c['rząd '+('do decyzji' if w not in('ok','blank') else 'dobrze' if p==q else 'CICHY BŁĄD')]+=1
print(dict(c),'mediana ms',sorted(ms)[len(ms)//2]);d.close();sys.exit(c['rząd CICHY BŁĄD']>0 or c['zły test']>0)
