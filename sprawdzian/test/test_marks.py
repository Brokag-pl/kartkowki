#!/usr/bin/env python3
"""Trudne zaznaczenia: skreślenia, krzyżyki, dwa pola, blady ołówek. Żadne nie może dać cichego błędu:
albo dobra odpowiedź, albo pytanie do nauczyciela. Uruchom: python3 test/test_marks.py"""
import random,sys
from pathlib import Path
import cv2,numpy as np
sys.argv=[sys.argv[0],'0']
exec(compile((Path(__file__).parent/'test_sprawdzian.py').read_text().split('with sync_playwright() as p:')[0],'common','exec'))
from playwright.sync_api import sync_playwright
def px(v): return int(round(v*S))
def line(img,x1,y1,x2,y2,w=.55,c=40): cv2.line(img,(px(x1),px(y1)),(px(x2),px(y2)),c,px(w),cv2.LINE_AA)
def fillbox(img,x,y,c=35,r=2.2): cv2.rectangle(img,(px(x-r),px(y-r)),(px(x+r),px(y+r)),c,-1)
# (nazwa, co narysować w rzędzie, dozwolona pewna odpowiedź albo None = musi zapytać)
CASES={
 'dwa pola':(lambda m,xs,y:(fillbox(m,xs[0],y),fillbox(m,xs[2],y)),None),
 'otoczone i nowe':(lambda m,xs,y:(fillbox(m,xs[0],y),cv2.circle(m,(px(xs[0]),px(y)),px(3.7),40,px(.5),cv2.LINE_AA),fillbox(m,xs[2],y)),None),
 'przekreślone i nowe':(lambda m,xs,y:(fillbox(m,xs[0],y),line(m,xs[0]-4,y-4,xs[0]+4,y+4),line(m,xs[0]-4,y+4,xs[0]+4,y-4),fillbox(m,xs[2],y)),None),
 'krzyżyk w polu':(lambda m,xs,y:(line(m,xs[2]-2,y-2,xs[2]+2,y+2),line(m,xs[2]-2,y+2,xs[2]+2,y-2)),(None,2)),
 'ptaszek':(lambda m,xs,y:(line(m,xs[2]-1.6,y,xs[2]-.3,y+1.5),line(m,xs[2]-.3,y+1.5,xs[2]+2,y-2)),(None,2)),
 'kropka':(lambda m,xs,y:cv2.circle(m,(px(xs[2]),px(y)),px(.9),40,-1),None),
 'ołówek':(lambda m,xs,y:fillbox(m,xs[2],y,140),(None,2)),
 'niedbale':(lambda m,xs,y:fillbox(m,xs[2]+.4,y+.3,50,2.7),(None,2)),
 'czyste':(lambda m,xs,y:fillbox(m,xs[2],y),(None,2)),
}
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page();pg.goto((H/'index.html').as_uri())
    names=list(CASES);res={n:[0,0,0] for n in names}  # dobrze, pytanie, cichy błąd
    for n in range(24):
        rng=random.Random(n);sheet={'id':100+n,'group':0,'groups':1,'tasks':[{'t':'z','pts':1}]*36}
        img=raster(pg,pg.evaluate('(s)=>toSVG(sheetPenA4(s,"Próba",{number:5,answers:{},open:{}}))',sheet))
        L=pg.evaluate('(s)=>layout(s)',sheet);which=[names[(i+n)%len(names)] for i in range(36)]
        for q,name in zip(L['closed'],which): CASES[name][0](img,q['xs'],q['y'])
        r=decode(pg,photo(img,rng,.8));assert r['ok'],n
        for i,name in enumerate(which):
            want=CASES[name][1];why=r['why'][str(i)];got=r['answers'][str(i)]
            if why not in('ok','blank'): res[name][1]+=1
            elif want and why=='ok' and got==want[1]: res[name][0]+=1
            else: res[name][2]+=1;(name,why,got)
    br.close()
for k,v in res.items(): print(f'{k:22s} dobrze {v[0]:3d}  pytanie {v[1]:3d}  cichy błąd {v[2]:3d}')
assert sum(v[2] for v in res.values())==0
