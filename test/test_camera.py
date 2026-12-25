"""Kamera na żywo: nagranie y4m podstawione jako aparat w Chromium (tło, karta 3, tło, karta 12, w pętli)."""
import csv,http.server,os,random,re,subprocess,sys,threading
import openpyxl
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];PASS=os.environ['ATLAS_PASS'].strip()
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c or x else '',flush=True)
errs=[]
def newpage(ctx,url=FILE):
    pg=ctx.new_page();pg.set_default_timeout(9000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);pg.on('request',lambda r:errs.append('SIEĆ '+r.url) if r.url.startswith('http') and 'localhost' not in r.url else None);pg.goto(url);pg.wait_for_selector('#app .btn');return pg
PH={'viewport':{'width':390,'height':844},'device_scale_factor':2,'accept_downloads':True,'locale':'pl-PL','has_touch':True,'is_mobile':True}
def shot(pg,n,full=False):pg.wait_for_timeout(120);pg.screenshot(path=str(OUT/f's-{n}.png'),full_page=bool(full))
B=lambda pg,t,exact=False:pg.get_by_role('button',name=t,exact=exact).first
R_=lambda pg,t:pg.get_by_role('radio',name=t).first
C_=lambda pg,t:pg.get_by_role('checkbox',name=t).first
LAYOUT='''()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push(['szerokość',document.documentElement.scrollWidth]);document.querySelectorAll('#app .btn,#app .opt,#app input:not([type=range]),#app select,#dlgs .btn').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;if(r.height<56)o.push(['niski',e.textContent.slice(0,30),r.height]);if(e.tagName!=='INPUT'&&e.scrollWidth>e.clientWidth+1)o.push(['ucięty',e.textContent.slice(0,30)])});document.querySelectorAll('#app *').forEach(e=>{if([...e.childNodes].some(n=>n.nodeType==3&&n.data.trim())&&!e.closest('svg')&&parseFloat(getComputedStyle(e).fontSize)<18)o.push(['mały',e.textContent.slice(0,30)])});return o}'''
def lay(pg,n):r=pg.evaluate(LAYOUT);T('wygląd: '+n,not r,r or '')
def dl(pg,f,name):
    with pg.expect_download() as d:f()
    p=OUT/name;d.value.save_as(p);return p,d.value.suggested_filename
def files(pg,click,path):
    with pg.expect_file_chooser() as c:click()
    c.value.set_files(str(path))
def until(pg,js,sec=10): # CSP aplikacji blokuje eval, więc bez wait_for_function
    for _ in range(int(sec*10)):
        if pg.evaluate(js):return
        pg.wait_for_timeout(100)
    raise TimeoutError(js)
with sync_playwright() as p:
    S="Object.values(D.ses)[0].res"
    # --- kamera na żywo: tło / karta 3 / tło / karta 12, w pętli
    k0=p.chromium.launch();q0=newpage(k0.new_context());inf=q0.evaluate(COMPOSE,[10,0,True,9,'B2']);cards=rasters(q0);k0.close();W,HH=1080,1920;fps=8;fr=[];exp={}
    from atlas_decode import Decoder
    dd=Decoder();sd=0
    for v,num in((0,3),(1,12)):
        while True: # karta zamalowana starannie, czyli bez miejsc do sprawdzenia
            sd+=1;r=random.Random(sd);a=cards[v].copy();f0=fill(a,inf[v],r,num);seg=[photo(a,random.Random(50+i),W,HH,hard=.5,cover=.9) for i in range(3)]
            if all(dd.frame(s,l)['verdict']['auto'] for s in seg for l in(1280,1600,1920)):break
        exp[num]=f0[1];blank=np.full((HH,W,3),(80,100,120),np.uint8);fr+=[blank]*10+[seg[0]]+[seg[1]]*12+[seg[2]]*12
    with open(OUT/'cam.y4m','wb') as fh:
        fh.write(f'YUV4MPEG2 W{W} H{HH} F{fps}:1 Ip A1:1 C420jpeg\n'.encode())
        for x in fr:fh.write(b'FRAME\n'+cv2.cvtColor(x,cv2.COLOR_BGR2YUV_I420).tobytes())
    k=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',f'--use-file-for-fake-video-capture={OUT/"cam.y4m"}']);cc=k.new_context(**PH,permissions=['camera']);g=newpage(cc)
    g.evaluate("window._v=0;window._s=0;navigator.vibrate=()=>{_v++;return true};const pt=playTone;playTone=(a,b)=>{_s++;pt(a,b)};window._p=[];const tp=ImageCapture.prototype.takePhoto;ImageCapture.prototype.takePhoto=function(o){_p.push({...o});return tp.call(this,o)};0");B(g,'Skanuj').click();g.fill('#nn','Na żywo');B(g,'Zacznij').click();g.wait_for_timeout(600);shot(g,'camera');lay(g,'aparat');g.get_by_text('Wynik zapisany').wait_for(timeout=40000);first=g.evaluate(S);T('kamera: karta zapisana sama i poprawnie',all(first[n]['answers']==exp[int(n)] for n in first),list(first));T('dźwięk i wibracja po odczycie',g.evaluate('[_v,_s]')==[1,1]);T('czysta kartka: zapis bez pełnego zdjęcia',g.evaluate('_p.length')==0,g.evaluate('_p'))
    B(g,'Skanuj następną').click();g.wait_for_timeout(500);T('ta sama karta nie zapisuje się drugi raz',g.evaluate(f"Object.keys({S}).length")==1 and g.evaluate("cur.name")=='camera',g.locator('#ht').text_content())
    until(g,f"Object.keys({S}).length===2",60);r=g.evaluate(S);T('kamera: druga karta',all(r[str(n)]['answers']==exp[n] for n in exp));st=g.evaluate("({n:STATS.n,ms:STATS.ms.slice().sort((a,b)=>a-b),rt:STATS.rt.slice().sort((a,b)=>a-b)})");print('   klatki',st['n'],'; dekodowanie w workerze: mediana %.0f ms, max %.0f; cała klatka mediana %.0f ms'%(st['ms'][len(st['ms'])//2],st['ms'][-1],st['rt'][len(st['rt'])//2]))
    z=g.evaluate("async()=>{const z={ok:true,num:0,uid:0,ver:0,key:[],why:['multi'],answers:[-1],open:[],owhy:[],number:1,numberDoubt:false,crops:{}};const C=ImageCapture.prototype;C.getPhotoCapabilities=async()=>({imageWidth:{max:8000},imageHeight:{max:6000}});_p.length=0;await still(z,null,()=>true);return{p:_p,s:STATS.photo}}")
    T('wątpliwa kartka: pełne zdjęcie z podanym rozmiarem',z['p'] and z['p'][0].get('imageWidth')==4032 and z['p'][0].get('imageHeight')==3024 and z['s'] and z['s']['w']>0,z)
    B(g,'Zakończ i pokaż').click();g.wait_for_timeout(600);n1=g.evaluate('STATS.n');g.wait_for_timeout(700);T('po wyjściu aparat i pętla stoją',g.evaluate('STATS.n')==n1 and g.evaluate('stream===null&&wk===null'));k.close();(OUT/'cam.y4m').unlink()
    # --- ostre zdjęcie przy wątpliwym podglądzie: łączenie dwóch odczytów
    k2=p.chromium.launch();m=newpage(k2.new_context())
    R=lambda why,ans,num=5:dict(why=why,answers=ans,open=[],number=num,numberDoubt=False,crops={})
    J=lambda v,f:(lambda o:(o['why'],o['answers'],o['numberDoubt']))(m.evaluate('([a,b])=>merge(a,b)',[v,f]))
    T('zdjęcie rozstrzyga rząd wątpliwy w podglądzie',J(R(['faint'],[-1]),R(['ok'],[1]))==(['ok'],[1],False))
    T('dwa pewne, różne odczyty: decyduje nauczyciel',J(R(['ok','blank','ok'],[0,-1,2]),R(['ok','ok','blank'],[1,2,-1]))==(['faint']*3,[-1]*3,False))
    T('przekreślenie widoczne tylko na zdjęciu zostaje do decyzji',J(R(['ok'],[0]),R(['stray'],[-1]))==(['stray'],[-1],False))
    T('różne numery z dziennika: do wpisania',J(R(['ok'],[0],5),R(['ok'],[0],6))[2] is True)
    N=lambda **k:m.evaluate('r=>needPhoto(r)',dict(dict(why=['ok'],open=[],owhy=[],numberDoubt=False),**k))
    T('kiedy robić pełne zdjęcie',[N(),N(why=['blank']),N(why=['faint']),N(numberDoubt=True),N(open=[None],owhy=['blank']),N(open=[None],owhy=['multi'])]==[False,True,True,True,False,True])
    T('pełne zdjęcie: rozmiary dostępne',m.evaluate('PHOTO_SIZES.length')==3);k2.close()
T('brak błędów strony i ruchu w sieci',not errs,errs[:8] or '');print(f'\n{len(ok)} OK, {len(bad)} błędów:',bad);sys.exit(bool(bad))
