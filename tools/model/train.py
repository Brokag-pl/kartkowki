"""Uczy sieć na plikach z synth.py i zapisuje src/model.js (wagi int8). Wymaga jax.
Użycie: python3 tools/model/train.py dane1.npz [dane2.npz ...]"""
import sys,json,base64,time,numpy as np,cv2,jax,jax.numpy as jnp
from pathlib import Path
from jax import lax
def norm(X):
    X=X.astype(np.float32);p=np.percentile(X.reshape(len(X),-1),80,axis=1)[:,None,None]
    return np.clip((p-X)/np.maximum(p,40)*1.4,0,1).astype(np.float32)
def aug(X,rng):
    out=np.empty_like(X)
    for i,x in enumerate(X):
        M=cv2.getRotationMatrix2D((19.5,19.5),rng.uniform(-8,8),rng.uniform(.9,1.1));M[:,2]+=rng.uniform(-1.8,1.8,2)
        y=cv2.warpAffine(x,M,(40,40),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        if rng.random()<.3:y=cv2.GaussianBlur(y,(0,0),rng.uniform(.3,1.1))
        if rng.random()<.5:y=y[::-1]
        g=rng.uniform(.5,1.15);b=rng.uniform(0,60)
        y=np.clip(y.astype(np.float32)*g+b+rng.standard_normal(y.shape)*rng.uniform(0,7),0,255)
        out[i]=y
    return out
CH=[(1,8,5,2),(8,16,3,1),(16,32,3,1),(32,32,3,1)]
def init(k):
    P=[]
    for a,b,s,_ in CH:
        k,q=jax.random.split(k);P.append((jax.random.normal(q,(b,a,s,s))*np.sqrt(2/(a*s*s)),jnp.zeros(b)))
    for a,b in((800,48),(48,4)):
        k,q=jax.random.split(k);P.append((jax.random.normal(q,(a,b))*np.sqrt(2/a),jnp.zeros(b)))
    return P
def net(P,x,key=None):
    x=x[:,None]
    for n,((w,b),(_,_,s,st)) in enumerate(zip(P[:4],CH)):
        x=lax.conv_general_dilated(x,w,(st,st),[(s//2,s//2)]*2)+b[None,:,None,None];x=jax.nn.relu(x)
        if n in(1,2):x=lax.reduce_window(x,-jnp.inf,lax.max,(1,1,2,2),(1,1,2,2),'VALID')
    x=x.reshape(len(x),-1)
    w,b=P[4];x=jax.nn.relu(x@w+b)
    if key is not None:x=x*jax.random.bernoulli(key,.75,x.shape)/.75
    w,b=P[5];return x@w+b
@jax.jit
def step(P,m,v,t,x,y,key,lr):
    def loss(P):return -jnp.mean(jax.nn.log_softmax(net(P,x,key))[jnp.arange(len(y)),y])
    l,g=jax.value_and_grad(loss)(P)
    m=jax.tree.map(lambda a,b:.9*a+.1*b,m,g);v=jax.tree.map(lambda a,b:.99*a+.01*b*b,v,g)
    P=jax.tree.map(lambda p,a,b:p-lr*(a/(1-.9**t))/(jnp.sqrt(b/(1-.99**t))+1e-8)-lr*.02*p,P,m,v)
    return P,m,v,l
pred=jax.jit(lambda P,x:jax.nn.softmax(net(P,x)))
def prob(P,X):
    x=norm(X);return np.concatenate([np.asarray(pred(P,x[i:i+512])) for i in range(0,len(x),512)])
def train(X,Y,epochs,P=None,lr0=3e-3,seed=0,verbose=False):
    rng=np.random.default_rng(seed);P=P or init(jax.random.PRNGKey(seed))
    m=jax.tree.map(jnp.zeros_like,P);v=jax.tree.map(jnp.zeros_like,P);t=0;key=jax.random.PRNGKey(seed+1);B=256
    for e in range(epochs):
        t0=time.time();idx=rng.permutation(len(X));L=0;n=0
        Xa=norm(aug(X,rng))
        for i in range(0,len(idx)-B+1,B):
            j=idx[i:i+B];t+=1;key,k=jax.random.split(key)
            lr=lr0*.5*(1+np.cos(np.pi*e/epochs))+1e-5
            P,m,v,l=step(P,m,v,t,Xa[j],Y[j],k,lr);L+=l;n+=1
        if verbose:print('epoka',e,float(L/n),round(time.time()-t0),'s',flush=True)
    return P
def export(P):
    blob=b'';S=[]
    for w,b in P:
        for a in(np.asarray(w),np.asarray(b)):
            s=float(np.abs(a).max())/127 or 1.0;blob+=np.round(a/s).astype(np.int8).tobytes();S.append(float(f'{s:.6g}'))
    (Path(__file__).resolve().parents[2]/'src'/'model.js').write_text('''/* Mała sieć oceniająca jedno kółko: puste, zamalowane, skreślone, częściowe. Wagi int8.
   Uczona wyłącznie na symulowanych kartkach (tools/model/). Nie edytować ręcznie. */
"use strict";
const NET_W={s:%s,d:"%s"};
if(typeof module!=="undefined")module.exports=NET_W;
'''%(json.dumps(S),base64.b64encode(blob).decode()))
if __name__=='__main__':
    D=[np.load(f) for f in sys.argv[1:]]
    export(train(np.concatenate([d['X'] for d in D]),np.concatenate([d['Y'] for d in D]),12,verbose=True))
