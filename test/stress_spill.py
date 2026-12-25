"""Plamy wystające poza kółko (mają przechodzić) i krótkie skreślenia pełnego kółka bez nowej odpowiedzi (nie mogą przejść). python3 stress_spill.py N"""
import collections,math,sys
from multiprocessing import Pool
import cv2,numpy as np
import stress
from atlas_decode import Decoder
_mark=stress.mark
def mark(im,k,y,a,kind,r):
    X=stress.OX(a);col=r.choice(stress.INK+stress.PENCIL[:1])
    P=lambda pts:np.array([[px*k*8,py*k*8] for px,py in pts],np.int32)
    if kind=='spill':   # gruba plama wychodząca w górę, w dół albo w prawo
        stress.fillmark(im,k,X,y,r,col);t=r.choice([0,math.pi/2,-math.pi/2])+r.uniform(-.4,.4);R=r.uniform(2,3.6)
        cv2.fillPoly(im,[P([(X+math.cos(t+d)*q,y+math.sin(t+d)*q) for d,q in((-1.2,2.4),(-.3,R+.7),(.3,R+.7),(1.2,2.4),(math.pi,1))])],col,cv2.LINE_AA,3);return{a},a
    if kind=='strike_short':
        stress.fillmark(im,k,X,y,r,col);e=r.uniform(-1.6,1.6);stress.stroke(im,k,[(X-r.uniform(3.6,5),y+e),(X+r.uniform(3.6,9),y-e*r.uniform(0,1))],col,r.uniform(.35,1));return set(),None
    if kind=='cross_short':
        stress.fillmark(im,k,X,y,r,col);s=r.uniform(2.8,3.8)
        for q in(-1,1):stress.stroke(im,k,[(X-s,y-s*.8*q),(X+s,y+s*.8*q)],col,r.uniform(.4,1))
        return set(),None
    return _mark(im,k,y,a,kind,r)
stress.mark=mark;stress.MARKS+=["spill","strike_short","cross_short"]
KINDS=['spill','strike_short','cross_short'];D=['none','none','tilt','defocus','motion','noise','jpeg','shadow_soft','small','curl']
def f(i):
    global d
    try:d
    except NameError:d=Decoder()
    kd=KINDS[i%3];im,t=stress.gen(int(sys.argv[2] if len(sys.argv)>2 else 800000)+i,D[i//3%10],kd);r=d.photo(im);o=collections.Counter()
    if r['ok']:
        for w,a,(k,al,_) in zip(r['why'],r['answers'],t['rows']):
            if k in KINDS:o[(k,('SILENT' if a not in al else 'ok') if w=='ok' else 'asked')]+=1
    return o
if __name__=='__main__':
    with Pool(2) as p:R=p.map(f,range(int(sys.argv[1]) if len(sys.argv)>1 else 1200))
    t=sum(R,collections.Counter());print({k:v for k,v in sorted(t.items())});sys.exit(any(k[1]=='SILENT' for k in t))
