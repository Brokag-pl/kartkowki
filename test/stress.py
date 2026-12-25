"""Niezależna kampania testowa: własne zniekształcenia (nie korzysta z photo()/blob() z common.py). Każde zdjęcie da się odtworzyć: gen(seed).
Użycie: python3 stress.py N [seed0] [--json plik]. Kończy się błędem, gdy cokolwiek błędnego przeszło bez pytania nauczyciela."""
import collections,json,math,pickle,random,sys,time
from multiprocessing import Pool
from pathlib import Path
import cv2,numpy as np
from atlas_decode import Decoder
OUT=Path(__file__).resolve().parent/'out';CP=OUT/'stress_cards.pkl';cv2.setNumThreads(1)
OX=lambda j:100+33.2*j;DX=lambda d:127+7.3*d;PXX=lambda m:154.5+9.2*m
def cards():
    from common import FILE,COMPOSE,rasters
    from playwright.sync_api import sync_playwright
    o=[]
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_context().new_page();pg.goto(FILE)
        for i,(n,op,ex) in enumerate([(10,5,1),(5,5,0),(20,0,1),(20,0,0),(10,0,1),(5,0,1),(10,5,0),(5,5,1)]):
            info=pg.evaluate(COMPOSE,[n,op,bool(ex),i*127+3,'mix']);im=rasters(pg,8.0)
            for v in(0,1):o.append({'info':info[v],'img':cv2.imencode('.png',im[v])[1]})
        b.close()
    pickle.dump(o,open(CP,'wb'))
# ---------- długopis i ołówek
INK=[(25,22,20),(140,55,25),(95,35,20),(30,30,150)];PENCIL=[(95,95,98),(120,120,122),(140,140,142)]
def stroke(im,k,pts,col,w):cv2.polylines(im,[np.array([[x*k*8,y*k*8] for x,y in pts],np.int32)],False,col,max(1,round(w*k)),cv2.LINE_AA,3)
def fillmark(im,k,x,y,r,col):
    """zygzak w kółku, jak ręką: niepełne pokrycie, wychodzi poza obwód"""
    cx,cy=x+r.uniform(-.5,.5),y+r.uniform(-.5,.5);R=r.uniform(1.95,2.7);a=r.uniform(0,3.14);p=[];n=r.randint(7,11);ca,sa=math.cos(a),math.sin(a)
    for i in range(n+1):
        t=-R+2*R*i/n;h=math.sqrt(max(0,R*R-t*t))*r.uniform(.85,1.12)*(1 if i%2 else -1);p.append((cx+t*ca-h*sa,cy+t*sa+h*ca))
    stroke(im,k,p,col,r.uniform(.5,.9));stroke(im,k,[(cx+R*.93*math.cos(t),cy+R*.93*math.sin(t)) for t in np.linspace(0,6.4,20)],col,.55)
def mix(im,f,t):o=im.copy();f(o);cv2.addWeighted(o,t,im,1-t,0,im)
MARKS=['pencil','light_pencil','cross','tick','two','three','circled','circled_text','erased_new','erased_only','crossed_new','strike_new','crossed_only','strike_only','overfill_new','between','dot','half','blank','row_scribble','underline','stray_line','small_fill']
def mark(im,k,y,a,kind,r):
    """rysuje i zwraca (dozwolone pewne odczyty, zamiar ucznia)"""
    col=r.choice(INK);X=OX(a);b=(a+r.choice([1,2]))%3;Y=OX(b)
    if kind=='full':fillmark(im,k,X,y,r,col);return{a},a
    if kind=='pencil':fillmark(im,k,X,y,r,r.choice(PENCIL[:2]));return{a},a
    if kind=='light_pencil':mix(im,lambda o:fillmark(o,k,X,y,r,PENCIL[2]),r.uniform(.35,.8));return{a},a
    if kind=='small_fill':cv2.circle(im,(int(X*k),int(y*k)),int(r.uniform(1.2,1.9)*k),col,-1,cv2.LINE_AA);return{a},a
    if kind=='cross':
        s=r.uniform(1.3,2.6);w=r.uniform(.3,.7)
        for q in(-1,1):stroke(im,k,[(X-s,y-s*q),(X+s,y+s*q)],col,w)
        return{a},a
    if kind=='tick':stroke(im,k,[(X-1.8,y-.2),(X-.4,y+1.7),(X+r.uniform(2,4),y-r.uniform(2.5,4))],col,r.uniform(.35,.7));return{a},a
    if kind in('two','three'):
        for j in(a,b) if kind=='two' else(0,1,2):fillmark(im,k,OX(j),y,r,col)
        return set(),None
    if kind=='circled':cv2.ellipse(im,(int(X*k),int(y*k)),(int(r.uniform(3,4.4)*k),int(r.uniform(3,4)*k)),r.uniform(-20,20),0,r.uniform(300,360),col,max(2,int(.5*k)),cv2.LINE_AA);return{a},a
    if kind=='circled_text':cv2.ellipse(im,(int((X+12)*k),int(y*k)),(int(15*k),int(3.6*k)),0,0,350,col,max(2,int(.5*k)),cv2.LINE_AA);return{a},a
    if kind in('erased_new','erased_only'):
        mix(im,lambda o:fillmark(o,k,X,y,r,PENCIL[0]),r.uniform(.08,.4));cv2.circle(im,(int(X*k),int(y*k)),0,col,1)
        if kind=='erased_new':fillmark(im,k,Y,y,r,PENCIL[0]);return{b},b
        return set(),None
    if kind.startswith(('crossed','strike','overfill')):
        fillmark(im,k,X,y,r,col)
        if kind[0]=='c':
            s=r.uniform(3.2,5.5)
            for q in(-1,1):stroke(im,k,[(X-s,y-s*.7*q),(X+s,y+s*.7*q)],col,r.uniform(.35,.8))
        elif kind[0]=='s':e=r.uniform(-1.2,1.2);stroke(im,k,[(X-r.uniform(3.8,6),y+e),(X+r.uniform(3.8,14),y+e*r.uniform(-1,1))],col,r.uniform(.3,.8))
        else:cv2.ellipse(im,(int(X*k),int(y*k)),(int(4*k),int(3.7*k)),0,0,360,col,-1,cv2.LINE_AA)
        if kind.endswith('new'):fillmark(im,k,Y,y,r,col);return{b},b
        return set(),None
    if kind=='between':fillmark(im,k,X+r.choice([-1,1])*r.uniform(5,16),y,r,col);return set(),None
    if kind=='dot':cv2.circle(im,(int(X*k),int(y*k)),max(1,int(r.uniform(.3,1)*k)),col,-1,cv2.LINE_AA);return{a},a
    if kind=='half':cv2.ellipse(im,(int(X*k),int(y*k)),(int(2.4*k),int(2.4*k)),r.uniform(0,360),0,180,col,-1,cv2.LINE_AA);return{a},a
    if kind=='row_scribble':fillmark(im,k,X,y,r,col);stroke(im,k,[(96+i*1.1,y+r.uniform(-2.6,2.6)) for i in range(r.randint(20,88))],col,r.uniform(.3,.8));return{a},a
    if kind=='underline':fillmark(im,k,X,y,r,col);stroke(im,k,[(Y-3,y+3.6),(Y+24,y+3.4)],col,.45);return{a},a
    if kind=='stray_line':fillmark(im,k,X,y,r,col);x=r.uniform(96,180);stroke(im,k,[(x,y-6),(x+r.uniform(-12,12),y+6)],col,.4);return{a},a
    return set(),None # blank
# ---------- papier, światło, obiektyw
def smooth(R,h,w,n):return cv2.resize(cv2.GaussianBlur(R.random((n+3,n+3)).astype(np.float32),(0,0),1),(w,h),interpolation=cv2.INTER_CUBIC)
def desk(R,r,W,H):
    k=r.choice(['wood','dark','grey','checker','white','text']);b=np.zeros((H,W,3),np.uint8)
    if k=='checker':
        s=r.randint(28,90);g=((np.add.outer(np.arange(H)//s,np.arange(W)//s)%2)*150+50).astype(np.uint8);return cv2.merge([g,g,g])
    b[:]={'wood':(70,105,150),'dark':(45,45,50),'grey':(150,150,150),'white':(222,224,226),'text':(215,215,215)}[k];n=smooth(R,H,W,60 if k=='wood' else 12);b=cv2.convertScaleAbs(b*(.8+.4*n[...,None]))
    if k=='text':
        for _ in range(60):x,y=r.randint(0,W),r.randint(0,H);cv2.rectangle(b,(x,y),(x+r.randint(10,60),y+r.randint(8,30)),(25,25,25),-1)
    return b
def place(img,r,W,H,tilt,rot,cover,shift=(0,0)):
    """kamera otworkowa: kartka 148,5x210 mm obrócona w 3D"""
    h,w=img.shape[:2];ax,ay=[math.radians(r.uniform(-tilt,tilt)) for _ in(0,1)];az=math.radians(rot);cx,sx,cy,sy,cz,sz=math.cos(ax),math.sin(ax),math.cos(ay),math.sin(ay),math.cos(az),math.sin(az)
    M=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
    P=np.array([[-.707,-1,0],[.707,-1,0],[.707,1,0],[-.707,1,0]])@M.T;D=r.uniform(3.2,5);q=P[:,:2]*D/(D+P[:,2:]);lo,hi=q.min(0),q.max(0);s=min(W/(hi-lo)[0],H/(hi-lo)[1])*cover;q=(q-(lo+hi)/2)*s+[W/2+shift[0]*W,H/2+shift[1]*H]
    A=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(q));sc=s*2/h
    if sc<.75:img=cv2.GaussianBlur(img,(0,0),.42/sc)
    return cv2.warpPerspective(img,A,(W,H)),cv2.warpPerspective(np.full((h,w),255,np.uint8),A,(W,H)),q
DIST=['none','tilt','rot','upside','shadow_hard','shadow_soft','glare','defocus','motion','noise','jpeg','lowlight','moire','fold','curl','crumple','stain','blot','corner_cut','corner_finger','scribble1','scribble2','scribble3','torn_edge','lens','small','toner','partial','two_cards','combo']
def gen(seed,dist=None,mk=None,C=None,size=None,plan=None):
    """plan: {num,ans,open,kinds:{rząd:rodzaj}} zamiast losowych odpowiedzi"""
    plan=plan or {}
    r=random.Random(seed);R=np.random.default_rng(seed);C=C or load();c=r.choice(C);info=c['info'];im=cv2.imdecode(c['img'],1);h0,w0=im.shape[:2];k=w0/210
    dist=dist or r.choice(DIST);D={dist};
    if dist=='combo':D=set(r.sample(['tilt','rot','shadow_hard','shadow_soft','glare','defocus','motion','noise','jpeg','lowlight','fold','curl','stain','scribble1','lens','toner'],r.randint(2,4)))
    if 'toner' in D: # zużyty toner: szary druk i pasy
        im=cv2.convertScaleAbs(im,alpha=.72,beta=70)
        for _ in range(r.randint(1,3)):x=r.randint(0,w0-1);w=r.randint(3,16);im[:,x:x+w]=cv2.convertScaleAbs(im[:,x:x+w],alpha=.4,beta=150)
    # --- odpowiedzi
    num=plan.get('num') or r.randint(1,39);ci=r.choice(INK+PENCIL[:1]);nk='full' if plan or r.random()<.93 else r.choice(['two','blank','crossed_new','crossed_alone','tens_blank'])
    fillmark(im,k,DX(num//10),39.9,r,ci) if nk not in('blank','tens_blank') else 0
    if nk!='blank':fillmark(im,k,DX(num%10),49.3,r,ci)
    okn={num}
    if nk in('two','crossed_new'):
        o=(num%10+r.randint(1,9))%10;fillmark(im,k,DX(o),49.3,r,ci);okn=set()
        if nk=='crossed_new':[stroke(im,k,[(DX(o)-3,49.3-2.6*q),(DX(o)+3,49.3+2.6*q)],ci,.6) for q in(-1,1)];okn={num}
    if nk=='crossed_alone':[stroke(im,k,[(DX(num%10)-3.4,49.3-2.6*q),(DX(num%10)+3.4,49.3+2.6*q)],ci,.6) for q in(-1,1)];okn=set()
    if nk=='blank':okn=set()
    mode=mk or r.choices(['clean','one_odd','some_odd','many_odd'],[45,25,20,10])[0];rows=info['rows'];n=len(rows)
    odd={'clean':0,'one_odd':1,'some_odd':min(n,3),'many_odd':n}.get(mode,n);oi=set(r.sample(range(n),odd));T=[]
    for i,y in enumerate(rows):
        a=r.randint(0,2);a=plan.get('ans',{i:a})[i];kd=plan['kinds'].get(i,'full') if 'kinds' in plan else ('full' if i not in oi else mk if mk and mk in MARKS else r.choice(MARKS));al,it=mark(im,k,y,a,kd,r);T.append((kd,sorted(al),it))
    op=[]
    for j,y in enumerate(info['orows']):
        m=plan['open'][j] if 'open' in plan else r.randint(0,4);op.append(m/2);fillmark(im,k,PXX(m),y,r,ci);x=30
        stroke(im,k,[(x+t*1.3,y+1-1.6*abs(math.sin(t*1.7+y))) for t in range(r.randint(15,70))],r.choice(INK),.4)
    # --- to, co dzieje się z papierem
    for q in('scribble1','scribble2','scribble3'):
        if q in D:
            for s in r.sample(range(4),int(q[-1])):
                f=r.uniform(.25,.95);a=r.uniform(0,1-f);am=r.uniform(1.5,4);p=[]
                for i in range(int(130*f)):
                    t=a+f*i/(130*f);o=r.uniform(-am,am);p.append([(20+170*t,10+o),(200+o,20+257*t),(20+170*t,287+o),(10+o,20+257*t)][s])
                stroke(im,k,p,r.choice(INK),r.uniform(.4,1.5))
    if 'blot' in D:
        for _ in range(r.randint(1,4)):cv2.ellipse(im,(r.randint(0,w0),r.randint(0,h0)),(r.randint(10,60),r.randint(10,60)),r.uniform(0,180),0,360,r.choice(INK),-1,cv2.LINE_AA)
    if 'stain' in D:
        m=np.ones((h0,w0,3),np.float32)
        for _ in range(r.randint(1,3)):p=(r.randint(0,w0),r.randint(0,h0));R0=r.randint(100,330);t=np.array([.45,.62,.78])*r.uniform(.75,1.15);cv2.circle(m,p,R0,tuple(np.minimum(1,t*1.25).tolist()),-1);cv2.circle(m,p,R0,tuple(np.minimum(1,t).tolist()),r.randint(8,30))
        im=(im*cv2.GaussianBlur(m,(0,0),3)).astype(np.uint8)
    if D&{'fold','crumple'}:
        yy,xx=np.mgrid[0:h0,0:w0].astype(np.float32);dx=np.zeros_like(xx);dy=np.zeros_like(xx);sh=np.ones_like(xx)
        for _ in range(1 if 'fold' in D else 6):
            a=r.uniform(0,math.pi);nx,ny=math.cos(a),math.sin(a);d=(xx-r.uniform(.2,.8)*w0)*nx+(yy-r.uniform(.2,.8)*h0)*ny;b=r.uniform(-1,1)*(.02 if 'fold' in D else .006);dx+=np.maximum(d,0)*b*nx;dy+=np.maximum(d,0)*b*ny;sh*=np.where(d>0,1,r.uniform(.72,.95));sh-=.35*np.exp(-(d/r.uniform(2,5))**2)
        im=(cv2.remap(im,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*sh[...,None]).clip(0,255).astype(np.uint8)
    if 'curl' in D:
        yy,xx=np.mgrid[0:h0,0:w0].astype(np.float32);a=r.uniform(.006,.022)*w0;f=r.uniform(.8,2);p=r.uniform(0,3);im=cv2.remap(im,xx+a*np.sin(yy/h0*3.14*f+p),yy+a*np.sin(xx/w0*3.14*f+p+1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    if 'torn_edge' in D:
        s=r.randint(0,3);p=[[0,0],[w0,0]]+[[w0-i*w0/20,r.uniform(.01,.045)*h0] for i in range(21)];z=np.full((h0,w0),255,np.uint8);cv2.fillPoly(z,[np.array(p,np.int32)],0);z=cv2.resize(np.rot90(z,s),(w0,h0));im[z==0]=(70,75,85)
    # --- scena
    W,H=(1500,2000) if size is None else size;bg=desk(R,r,W,H)
    rot=r.uniform(-4,4);tilt=8;cover=r.uniform(.8,.95)
    if 'rot' in D:rot=r.uniform(-180,180);cover=r.uniform(.85,.97)
    if 'upside' in D:rot=180+r.uniform(-9,9)
    if 'tilt' in D:tilt=r.uniform(20,42)
    if 'small' in D:cover=r.uniform(.4,.62)
    sf=(0,0)
    if 'partial' in D:sf=(r.choice([-1,1])*r.uniform(.03,.14),r.uniform(-.08,.08))
    if 'two_cards' in D:
        W,H=H,W;bg=desk(R,r,W,H);e=r.choice(C);j=cv2.imdecode(e['img'],1);n2=r.randint(1,39);fillmark(j,k,DX(n2//10),39.9,r,ci);fillmark(j,k,DX(n2%10),49.3,r,ci);A2=[]
        for y in e['info']['rows']:a=r.randint(0,2);fillmark(j,k,OX(a),y,r,ci);A2.append(a)
        g=r.uniform(.225,.26);f,m,_=place(j,r,W,H,5,r.uniform(-3,3),r.uniform(.8,.95),(g,0));bg=np.where(m[...,None]>127,f,bg);sf=(-g,0);second=(e['info']['p']['num'],e['info']['p']['ver'],n2,A2,e['info']['p']['key'])
    f,m,q=place(im,r,W,H,tilt,rot,cover,sf);f=np.where(m[...,None]>127,f,bg)
    if 'corner_finger' in D:
        x,y=q[r.randint(0,3)];v=np.array([W/2-x,H/2-y]);v/=np.hypot(*v);p=(int(x+v[0]*r.uniform(-10,70)),int(y+v[1]*r.uniform(-10,70)));a=math.degrees(math.atan2(v[1],v[0]));cv2.ellipse(f,(int(p[0]-v[0]*150),int(p[1]-v[1]*150)),(210,62),a,0,360,(120,150,205),-1,cv2.LINE_AA)
    if 'corner_cut' in D:x,y=q[r.randint(0,3)];s=r.uniform(20,130);cv2.circle(f,(int(x),int(y)),int(s),(90,90,95),-1)
    if 'lens' in D:
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32);u=(xx-W/2)/W;v=(yy-H/2)/W;b=r.uniform(-.09,.09);s=1+b*(u*u+v*v);f=cv2.remap(f,u*s*W+W/2,v*s*W+H/2,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    L=np.full((H//4,W//4),1.,np.float32);g=smooth(R,H//4,W//4,2);L*=.72+.36*g
    if 'shadow_hard' in D:
        for _ in range(r.randint(1,3)):a=r.uniform(0,6.28);p=np.array([[r.uniform(0,W/4),r.uniform(0,H/4)] for _ in range(4)],np.int32);z=np.ones_like(L);cv2.fillPoly(z,[cv2.convexHull(p)],r.uniform(.35,.65));L*=cv2.GaussianBlur(z,(0,0),r.uniform(.4,2))
    if 'shadow_soft' in D:z=np.ones_like(L);cv2.circle(z,(r.randint(0,W//4),r.randint(0,H//4)),r.randint(80,260),r.uniform(.3,.6),-1);L*=cv2.GaussianBlur(z,(0,0),r.uniform(8,40))
    if 'lowlight' in D:L*=r.uniform(.12,.32)
    f=f.astype(np.float32)*cv2.resize(L,(W,H))[...,None]*np.array([r.uniform(.85,1),1,r.uniform(.88,1.03)],np.float32)
    if 'glare' in D:
        z=np.zeros_like(L)
        for _ in range(r.randint(1,3)):cv2.ellipse(z,(r.randint(0,W//4),r.randint(0,H//4)),(r.randint(20,110),r.randint(12,60)),r.uniform(0,180),0,360,r.uniform(80,330),-1)
        f+=cv2.resize(cv2.GaussianBlur(z,(0,0),r.uniform(4,22)),(W,H))[...,None]
    if 'moire' in D:yy,xx=np.mgrid[0:H,0:W].astype(np.float32);f*=(1+r.uniform(.05,.16)*np.sin(xx*r.uniform(.05,1.5)+yy*r.uniform(-.4,.4))*np.sin(yy*r.uniform(.05,1.5)))[...,None]
    f=np.minimum(f,255)
    if 'defocus' in D:
        s=int(r.uniform(4,12))|1;z=np.zeros((s,s),np.float32);cv2.circle(z,(s//2,s//2),s//2,1,-1);f=cv2.filter2D(f,-1,z/z.sum())
    else:f=cv2.GaussianBlur(f,(0,0),r.uniform(.5,1.1))
    if 'motion' in D:
        s=r.randint(6,24);z=np.zeros((s,s),np.float32);a=r.uniform(0,3.14);cv2.line(z,(int(s/2-s/2*math.cos(a)),int(s/2-s/2*math.sin(a))),(int(s/2+s/2*math.cos(a)),int(s/2+s/2*math.sin(a))),1);f=cv2.filter2D(f,-1,z/z.sum())
    ns=r.uniform(12,34) if 'noise' in D else r.uniform(6,14) if 'lowlight' in D else r.uniform(1,5);f+=R.standard_normal((H,W,1),np.float32)*ns
    if 'lowlight' in D and r.random()<.6:f=f*r.uniform(1.5,3.2)
    f=cv2.imdecode(cv2.imencode('.jpg',f.clip(0,255).astype(np.uint8),[1,r.randint(12,35) if 'jpeg' in D else r.randint(55,92)])[1],1)
    return f,dict(seed=seed,dist=dist,parts=sorted(D),mode=mode,nk=nk,num=num,okn=sorted(okn),rows=T,open=op,p=info['p'],second=locals().get('second'),card=info)
def judge(t,r):
    """status karty i lista cichych błędów"""
    if not r['ok']:return'unread',[]
    p=t['p'];S=[]
    def one(num,ver,key,okn,al,op):
        s=[]
        if (r['num'],r['ver'])!=(num,ver) or r['key']!=key:return['zły test, wersja lub klucz']
        if not r['numberDoubt'] and r['number'] not in okn:s.append('numer z dziennika')
        for i,(w,a) in enumerate(zip(r['why'],r['answers'])):
            if w=='ok' and a not in al[i][1]:s.append('odpowiedź: '+al[i][0]+('' if al[i][1] else ' (zgadnięte)'))
        for o,x in zip(r['open'],op):
            if o is not None and o!=x:s.append('punkty otwarte')
        return s
    S=one(p['num'],p['ver'],p['key'],t['okn'],t['rows'],t['open'])
    if S and t['second']:
        n,v,k2,a,key=t['second'];S2=one(n,v,key,[k2],[('full',[x]) for x in a],[None]*5)
        if len(S2)<len(S):S=S2
    if S:return'SILENT',S
    if r.get('two'):return'two_noticed',[]
    if t['second'] and (r['num'],r['ver'])==(t['second'][0],t['second'][1]):return'correct_second',[]
    v=[x for x in r['verdict']['review'] if x!='open' or any(z is None for z in r['open'])]
    return('flagged' if v else'correct'),[]
_C=None
def load():
    global _C
    if _C is None:
        if not CP.exists():raise SystemExit('najpierw: python3 -c "import stress;stress.cards()"')
        _C=pickle.load(open(CP,'rb'))
    return _C
_d=None
def work(seed):
    global _d
    _d=_d or Decoder();im,t=gen(seed);r=_d.photo(im) if seed%5<3 else _d.frame(im,1280 if seed%5==3 else 1600);s,c=judge(t,r)
    M=collections.Counter()
    if r['ok'] and s not in('correct_second','two_noticed') and not(t['second'] and r['num']!=t['p']['num']):
        for w,a,(kd,al,it) in zip(r['why'],r['answers'],t['rows']):
            M[kd+'|'+('SILENT' if w=='ok' and a not in al else 'read' if w=='ok' else 'blank' if w=='blank' else 'asked')]+=1
            if kd=='full':M['why:'+w+(':none' if t['dist']=='none' else '')]+=1
    return seed,t['dist'],t['mode'],s,c,dict(M),r.get('why') if not r['ok'] else None,r.get('ms')
def run(N,s0=0):
    if not CP.exists():cards()
    t0=time.time();S=collections.Counter();by=collections.defaultdict(collections.Counter);cause=collections.Counter();M=collections.Counter();sil=[];unread=[]
    with Pool(2) as p:
        for i,(seed,d,m,s,c,mm,w,ms) in enumerate(p.imap_unordered(work,range(s0,s0+N),8)):
            S[s]+=1;by[d][s]+=1;M.update(mm)
            for x in set(c):cause[x]+=1
            if c:sil.append((seed,d,c))
            if s=='unread':unread.append((seed,d,w))
            if (i+1)%1000==0:print(i+1,dict(S),round(time.time()-t0),'s',flush=True)
    return dict(photos=N,seed0=s0,summary=dict(S),silent_causes=dict(cause),by_distortion={d:dict(by[d]) for d in DIST},marks={k:{x:M[k+'|'+x] for x in('read','asked','blank','SILENT')} for k in ['full']+MARKS},full_why={k:v for k,v in M.items() if k.startswith('why:')},silent=sorted(sil),unread=sorted(unread))
if __name__=='__main__':
    N=int(sys.argv[1]);s0=int(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2].isdigit() else 0;o=run(N,s0)
    if '--json' in sys.argv:Path(sys.argv[sys.argv.index('--json')+1]).write_text(json.dumps(o,ensure_ascii=False,indent=1))
    print(json.dumps({k:v for k,v in o.items() if k!='unread'},ensure_ascii=False));sys.exit(bool(o['summary'].get('SILENT')))
