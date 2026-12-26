"""Symulowane kartki z opisanymi kółkami (E puste, F zamalowane, X skreślone, P częściowe).
Użycie (z katalogu repozytorium, po build.py): python3 tools/model/synth.py ILE ZIARNO wynik.npz"""
import sys,math,random,json,struct,subprocess,base64,numpy as np,cv2
from pathlib import Path
from multiprocessing import Pool
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE.parents[1]/'test'))
import stress
from atlas_decode import Decoder
from stress import stroke,fillmark,OX
class Dumper(Decoder):
    def __init__(s):s.p=subprocess.Popen(['node',str(HERE/'dump.js')],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def pats(r):return [[np.frombuffer(base64.b64decode(x),np.uint8).reshape(40,40) for x in row] for row in r['dump']['pats']]
LOG=[]
def spiral(im,k,x,y,r,col):
    R=r.uniform(1.8,2.8);a0=r.uniform(0,6);n=r.uniform(2,4.5);p=[]
    for i in range(int(40*n)):
        t=i/(40*n);rr=R*(1-t*r.uniform(.7,1))+.15;a=a0+t*n*6.283;p.append((x+rr*math.cos(a)+r.uniform(-.15,.15),y+rr*math.sin(a)+r.uniform(-.15,.15)))
    stroke(im,k,p,col,r.uniform(.4,1.1))
def fill(im,k,x,y,r,col):
    s=r.choice(['zig','zig','spiral','spiral','disc','blob','part','pencil'])
    x+=r.uniform(-.4,.4);y+=r.uniform(-.4,.4)
    if s=='zig':fillmark(im,k,x,y,r,col)
    elif s=='spiral':spiral(im,k,x,y,r,col)
    elif s=='disc':cv2.ellipse(im,(int(x*k),int(y*k)),(int(r.uniform(2.4,3.6)*k),int(r.uniform(2.4,3.6)*k)),r.uniform(0,180),0,360,col,-1,cv2.LINE_AA)
    elif s=='blob':cv2.ellipse(im,(int(x*k),int(y*k)),(int(r.uniform(1.7,2.7)*k),int(r.uniform(1.6,2.7)*k)),r.uniform(0,180),0,360,col,-1,cv2.LINE_AA)
    elif s=='part':cv2.ellipse(im,(int((x+r.uniform(-.7,.7))*k),int((y+r.uniform(-.7,.7))*k)),(int(r.uniform(1.4,2.2)*k),int(r.uniform(1,2)*k)),r.uniform(0,180),0,360,col,-1,cv2.LINE_AA)
    else:fillmark(im,k,x,y,r,r.choice(stress.PENCIL[:2]))
def dot(im,k,x,y,r,col):
    cv2.circle(im,(int((x+r.uniform(-.6,.6))*k),int((y+r.uniform(-.6,.6))*k)),max(1,int(r.uniform(.3,1.05)*k)),col,-1,cv2.LINE_AA)
def cancel(im,k,x,y,r,col):
    pre=r.random()
    if pre<.8:fill(im,k,x,y,r,col)
    elif pre<.9:dot(im,k,x,y,r,col)
    s=r.choice(['x','x','x','x','strike','scrawl'])
    w=r.uniform(.35,1.6);L=r.uniform(3.4,6)
    x+=r.uniform(-.8,.8);y+=r.uniform(-.8,.8)
    if s=='x':
        for q in(-1,1):
            sl=r.uniform(.6,1.4);stroke(im,k,[(x-L*r.uniform(.7,1.1),y-L*sl*.7*q),(x+L*r.uniform(.7,1.1),y+L*sl*.7*q)],col,w)
    elif s=='strike':
        a=r.uniform(-1.2,1.2);stroke(im,k,[(x-L*1.2*math.cos(a),y-L*1.2*math.sin(a)),(x+L*1.2*math.cos(a),y+L*1.2*math.sin(a))],col,max(w,.7))
    else:
        for i in range(r.randint(3,6)):
            a=r.uniform(0,3.14);stroke(im,k,[(x-L*.8*math.cos(a),y-L*.8*math.sin(a)),(x+L*.8*math.cos(a),y+L*.8*math.sin(a))],col,r.uniform(.4,1))
def mark(im,k,y,a,kind,r):
    col=r.choice(stress.INK);lab=['E','E','E'];o=[0,1,2];r.shuffle(o);p=r.random()
    def F(j):fill(im,k,OX(j),y,r,col);lab[j]='F'
    def X(j):cancel(im,k,OX(j),y,r,col);lab[j]='X'
    if p<.40:F(o[0])
    elif p<.70:X(o[0]);F(o[1]);
    elif p<.76:X(o[0]);X(o[1]);F(o[2])
    elif p<.80:X(o[0])
    elif p<.87:F(o[0]);F(o[1])
    elif p<.93:dot(im,k,OX(o[0]),y,r,col);lab[o[0]]='P'
    LOG.append(''.join(lab));return set(),None
stress.mark=mark;stress.MARKS=['m']
C=stress.load()
DISTS=['none','none','none','tilt','rot','upside','shadow_soft','shadow_hard','defocus','motion','noise','jpeg','lowlight','curl','fold','toner','combo','lens','small']
def one(seed):
    global D
    D=globals().get('D') or Dumper();r=random.Random(seed*7+1)
    LOG.clear()
    im,t=stress.gen(seed,r.choice(DISTS),'many_odd',C)
    res=D.photo(im) if seed%3 else D.frame(im,1600)
    if not res['ok'] or res['num']!=t['p']['num'] or res['ver']!=t['p']['ver'] or len(res['answers'])!=len(LOG):return None
    P=pats(res);labs=[]
    nd,nu=t['num']//10,t['num']%10
    if t['nk']=='full':labs=[''.join('F' if i==nd else 'E' for i in range(4)),''.join('F' if i==nu else 'E' for i in range(10))]
    else:labs=[None,None]
    labs+=LOG
    labs+=[''.join('F' if i==int(m*2) else 'E' for i in range(5)) for m in t['open']]
    X=[];Y=[]
    for row,l in zip(P,labs):
        if l is None:continue
        for pt,c in zip(row,l):
            if c=='E' and r.random()>.3:continue
            X.append(pt);Y.append('EFXP'.index(c))
    return np.stack(X),np.array(Y,np.uint8)
if __name__=='__main__':
    n,s0,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
    with Pool(4) as p:R=[x for x in p.map(one,range(s0,s0+n),chunksize=8) if x]
    np.savez(out,X=np.concatenate([x[0] for x in R]),Y=np.concatenate([x[1] for x in R]))
    print(len(R),'kartek',np.bincount(np.concatenate([x[1] for x in R])))
