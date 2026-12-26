import io,json,random,math
import numpy as np,cv2
from pathlib import Path
HERE=Path(__file__).resolve().parent;DIST=HERE.parent/'dist';FILE=(DIST/'atlas.html').as_uri();OUT=HERE/'out';OUT.mkdir(exist_ok=True)
COMPOSE='''([n,o,ex,num,level,k,m])=>{const q=live(),subs=[...new Set(q.map(x=>x.topic+"|"+x.sub))];const Q=compose({n,o,ex,num,level:level||"mix",subs,title:"Grammar test – kartkówka z gramatyki",setId:"",k:k||3,m:!!m});if(Q.err)throw Error(JSON.stringify(Q.err));window._Q=Q;
 return[0,1].map(v=>{const p=payloadOf(Q,v),L=layoutOf(p);return{p,rows:L.rows.map(r=>r.c),orows:L.orows.map(r=>r.by),end:L.end}})}'''
def rasters(pg,sc=6.0):
    """obie wersje karty jako obrazy (jednostka karty = sc*0.7071 px na mm A5)"""
    out=[];cx=pg.context.browser.new_context()
    for v in(0,1):
        svg=pg.evaluate('v=>toSVG(onePen(_Q,v))',v)
        q=cx.new_page();q.set_viewport_size({'width':round(148.5*sc),'height':round(210*sc)})
        q.set_content('<style>body{margin:0}svg{display:block}</style>'+svg.replace('<svg ',f'<svg width="{round(148.5*sc)}" height="{round(210*sc)}" ',1))
        out.append(cv2.imdecode(np.frombuffer(q.screenshot(),np.uint8),1));q.close()
    cx.close();return out
def blob(im,x,y,k,rnd,kind='full'):
    """odręczne zamalowanie kółka; k = px na jednostkę karty"""
    ink=rnd.choice([(20,20,20),(110,40,25),(70,70,70),(60,30,30)]);c=(x*k+rnd.uniform(-.35,.35)*k,y*k+rnd.uniform(-.35,.35)*k)
    if kind=='full':
        r=rnd.uniform(2.1,2.8);pts=np.array([[c[0]+math.cos(t)*k*r*rnd.uniform(.88,1.1),c[1]+math.sin(t)*k*r*rnd.uniform(.88,1.1)]for t in np.linspace(0,6.28,16)[:-1]]);cv2.fillPoly(im,[pts.astype(np.int32)],ink,cv2.LINE_AA)
    else:
        for s in(-1,1):cv2.line(im,(int(c[0]-1.6*k),int(c[1]-1.6*k*s)),(int(c[0]+1.6*k),int(c[1]+1.6*k*s)),ink,max(1,int(.45*k)),cv2.LINE_AA)
DIG=lambda d:127+d*7.3
OPTX=lambda j,K=3:80.8+j*29.8 if K==4 else 100+j*33.2
def fill(im,info,rnd,number=None,open_=True):
    k=im.shape[1]/210;n=info['p']['n'];K=info['p'].get('k',3);multi=info['p'].get('m');number=number or rnd.randint(1,35);ans=[rnd.randint(-1,K-1) if rnd.random()<.15 else rnd.randint(0,K-1) for _ in range(n)]
    if multi: # odpowiedź to maska; zwykle dwa kółka, czasem żadnego, jedno albo trzy
        ans=[sum(1<<j for j in rnd.sample(range(K),2 if rnd.random()<.85 else rnd.choice([1,3]))) if rnd.random()<.93 else -1 for _ in range(n)]
    blob(im,DIG(number//10),39.9,k,rnd);blob(im,DIG(number%10),49.3,k,rnd)
    for y,a in zip(info['rows'],ans):
        for j in([] if a<0 else [j for j in range(K) if a>>j&1] if multi else [a]):blob(im,OPTX(j,K),y,k,rnd)
    op=[]
    for y in info['orows']:
        o=rnd.randint(0,4) if open_ else None;op.append(None if o is None else o/2)
        if o is not None:blob(im,154.5+o*9.2,y,k,rnd)
        pts=np.array([[ (30+t*1.3)*k,(y+1-1.6*abs(math.sin(t*1.7+y)))*k] for t in range(int(rnd.uniform(20,70)))],np.int32);cv2.polylines(im,[pts],False,(120,50,30),max(1,int(.4*k)),cv2.LINE_AA)
    return number,ans,op
def scribble(im,rnd,side):
    """bazgroły po fragmencie ramki: ok. 1/3 wybranego boku"""
    k=im.shape[1]/210;a=rnd.uniform(.05,.6);L=.33;pts=[]
    for i in range(60):
        t=a+L*i/60;o=rnd.uniform(-3,3);x,y=[(20+170*t,10+o),(200+o,20+256*t),(20+170*t,287+o),(10+o,20+256*t)][side];pts.append([x*k,y*k])
    cv2.polylines(im,[np.array(pts,np.int32)],False,rnd.choice([(30,30,30),(130,50,30)]),max(2,int(rnd.uniform(.6,1.6)*k)),cv2.LINE_AA)
def photo(im,rnd,W=1200,H=1600,rot=None,hard=1.0,cover=None):
    """symulacja zdjęcia: wygięcie, perspektywa, obrót, tło, nierówne światło, rozmycie, szum, JPEG"""
    h,w=im.shape[:2]
    amp=rnd.uniform(0,.006)*w*hard;yy,xx=np.mgrid[0:h,0:w].astype(np.float32);im=cv2.remap(im,xx+amp*np.sin(yy/h*3.1),yy+amp*np.sin(xx/w*3.1+1),cv2.INTER_LINEAR,borderValue=(255,255,255))
    cover=cover or rnd.uniform(.74,.94);s=min(W/w,H/h)*cover;cx,cy=W/2+rnd.uniform(-.02,.02)*W,H/2+rnd.uniform(-.02,.02)*H;th=math.radians(rnd.uniform(-7,7) if rot is None else rot)
    if rot is not None:s=min(W/(abs(w*math.cos(th))+abs(h*math.sin(th))),H/(abs(h*math.cos(th))+abs(w*math.sin(th))))*cover
    j=.035*w*s*hard;q=[]
    for x,y in((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)):q.append([cx+s*(x*math.cos(th)-y*math.sin(th))+rnd.uniform(-j,j),cy+s*(x*math.sin(th)+y*math.cos(th))+rnd.uniform(-j,j)])
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(q))
    bg=np.full((H,W,3),rnd.choice([(60,85,120),(150,155,160),(60,60,65),(110,140,170)]),np.uint8);r=np.random.default_rng(rnd.randint(0,10**9));g=cv2.resize(r.integers(0,40,(H//40,8,3),np.uint8),(W,H));bg=cv2.add(bg,g)
    if rnd.random()<.4:cv2.rectangle(bg,(0,0),(int(W*.05),int(H*.05)),(10,10,10),-1)
    warped=cv2.warpPerspective(im,M,(W,H),flags=cv2.INTER_AREA,borderValue=0);m=cv2.warpPerspective(np.full((h,w),255,np.uint8),M,(W,H));f=np.where(m[...,None]>128,warped,bg).astype(np.float32)
    a=rnd.uniform(0,6.28);gx,gy=np.meshgrid(np.linspace(-1,1,W),np.linspace(-1,1,H));f*=np.clip(rnd.uniform(.62,.95)+rnd.uniform(.05,.28)*(gx*math.cos(a)+gy*math.sin(a)),.25,1.1)[...,None].astype(np.float32)
    if rnd.random()<.35: # miękki cień dłoni/telefonu
        sh=np.ones((H,W),np.float32);cv2.circle(sh,(rnd.randint(0,W),rnd.randint(0,H)),int(W*.4),rnd.uniform(.55,.75),-1);f*=cv2.resize(cv2.GaussianBlur(cv2.resize(sh,(W//4,H//4)),(0,0),18),(W,H))[...,None]
    f=cv2.GaussianBlur(f,(0,0),rnd.uniform(.5,1.35)*hard)+r.normal(0,rnd.uniform(3,9),f.shape)
    return cv2.imdecode(cv2.imencode('.jpg',np.clip(f,0,255).astype(np.uint8),[1,rnd.randint(68,90)])[1],1)
