"""Złe i niejednoznaczne zaznaczenia: czy cokolwiek błędnego przechodzi bez pytania nauczyciela."""
import collections,pickle,random,sys
from multiprocessing import Pool
from common import *
from atlas_decode import Decoder
KIND=['full','cross','two','faint','half','erased','crossed_out','tick','dot','outside_ring','blank']
def mark(im,x,ys,k,rnd,kind,a):
    X=lambda j:100+j*33.2;ink=rnd.choice([(20,20,20),(110,40,25)]);P=lambda x,y:(int(x*k),int(y*k))
    y=ys
    if kind=='full':blob(im,X(a),y,k,rnd)
    elif kind=='cross':blob(im,X(a),y,k,rnd,'x')
    elif kind=='two':blob(im,X(a),y,k,rnd);blob(im,X((a+1)%3),y,k,rnd)
    elif kind in('faint','erased'):
        o=im.copy();blob(o,X(a),y,k,rnd);t=rnd.uniform(.2,.42) if kind=='faint' else rnd.uniform(.12,.25);cv2.addWeighted(o,t,im,1-t,0,im)
        if kind=='erased':blob(im,X((a+1)%3),y,k,rnd)
    elif kind=='half':cv2.ellipse(im,P(X(a),y),(int(2.3*k),int(2.3*k)),rnd.uniform(0,360),0,180,ink,-1,cv2.LINE_AA)
    elif kind=='crossed_out':
        blob(im,X(a),y,k,rnd);r=rnd.uniform(4,5.5);[cv2.line(im,P(X(a)-r,y-r*.75*s),P(X(a)+r,y+r*.75*s),ink,max(2,int(.6*k)),cv2.LINE_AA) for s in(-1,1)]
        if rnd.random()<.6:blob(im,X((a+1)%3),y,k,rnd)
    elif kind=='tick':cv2.polylines(im,[np.array([P(X(a)-1.5,y),P(X(a)-.3,y+1.5),P(X(a)+2.6,y-2.6)])],False,ink,max(2,int(.55*k)),cv2.LINE_AA)
    elif kind=='dot':cv2.circle(im,P(X(a),y),int(rnd.uniform(.5,1.1)*k),ink,-1,cv2.LINE_AA)
    elif kind=='outside_ring':cv2.ellipse(im,P(X(a),y),(int(3.6*k),int(3.3*k)),0,0,360,ink,max(2,int(.5*k)),cv2.LINE_AA)
def job(a):
    seed,N=a;rnd=random.Random(seed);C=pickle.load(open(OUT/'cards.pkl','rb'));d=Decoder();res=collections.Counter();bad=[]
    for i in range(N):
        c=rnd.choice(C);im=c['img'].copy();k=im.shape[1]/210;num=rnd.randint(1,39);blob(im,DIG(num//10),39.9,k,rnd);blob(im,DIG(num%10),49.3,k,rnd);T=[]
        for y in c['info']['rows']:
            kd='full' if rnd.random()<.5 else rnd.choice(KIND);an=rnd.randint(0,2);mark(im,0,y,k,rnd,kd,an);T.append((kd,an))
        r=d.photo(photo(im,rnd,1500,2000)) if i%2 else d.frame(photo(im,rnd,720,1280))
        if not r['ok']:res['nieodczytane']+=1;continue
        res['karty']+=1
        if r['number']!=num:res['numer: '+('do sprawdzenia' if r['numberDoubt'] else 'CICHY BŁĄD')]+=1
        for j,(kd,an) in enumerate(T):
            w=r['why'][j];e='pewne' if w=='ok' else 'puste (do potwierdzenia)' if w=='blank' else 'do decyzji';res[(kd,e)]+=1
            if w=='ok' and kd in('full','half','dot','tick','cross','faint') and r['answers'][j]!=an:res['CICHY BŁĄD']+=1;bad.append((seed,i,j,kd))
            if w=='ok' and kd=='crossed_out' and r['answers'][j]!=(an+1)%3:res['CICHY BŁĄD']+=1;bad.append((seed,i,j,kd))
            if w=='ok' and kd in('two','blank','outside_ring'):res['CICHE ZGADYWANIE '+kd]+=1;bad.append((seed,i,j,kd))
            if w=='ok' and kd=='erased' and r['answers'][j]!=(an+1)%3:res['CICHY BŁĄD']+=1
    d.close();return res,bad
if __name__=='__main__':
    N=int(sys.argv[1]) if len(sys.argv)>1 else 400
    if not(OUT/'cards.pkl').exists():
        import make_cards;make_cards.make()
    with Pool(2) as p:R=p.map(job,[(s,N//8) for s in range(8)])
    t=sum((r[0] for r in R),collections.Counter())
    for kd in KIND:print(f'{kd:13}',{e:t[(kd,e)] for e in('pewne','puste (do potwierdzenia)','do decyzji') if t[(kd,e)]})
    print({k:v for k,v in t.items() if isinstance(k,str)});print([b for r in R for b in r[1]][:12]);sys.exit(any('CICH' in k for k in t if isinstance(k,str)))
