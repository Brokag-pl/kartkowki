"""Celowany test przekreśleń (najsłabszy punkt znaleziony w kampanii). python3 stress_strike.py N"""
import sys,collections;
import stress
from multiprocessing import Pool
from atlas_decode import Decoder
K=['clean','clean','strike_only','crossed_only','strike_new','crossed_new','stray_line'];D=['none','motion','defocus','noise','motion','jpeg','motion','shadow_soft','small','defocus']
def f(i):
    global d
    try:d
    except NameError:d=Decoder()
    kd=K[i%7];im,t=stress.gen(int(sys.argv[2] if len(sys.argv)>2 else 700000)+i,D[i//7%10],kd);r=d.photo(im);s,c=stress.judge(t,r);o=collections.Counter()
    if r['ok']:
        for w,a,(k,al,_) in zip(r['why'],r['answers'],t['rows']):o[(k,('SILENT' if a not in al else 'ok') if w=='ok' else w)]+=1
    else:o['unread']+=1
    if c:print('S',i,t['parts'],c[:1],flush=True)
    o['silent:'+str(c)]+=bool(c);return o,r['ms']
if __name__=='__main__':
    with Pool(2) as p:R=p.map(f,range(int(sys.argv[1])))
    t=sum((x[0] for x in R),collections.Counter());print({k:v for k,v in sorted(t.items(),key=str)});print('ms',sorted(x[1] for x in R)[len(R)//2])
