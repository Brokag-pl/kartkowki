#!/usr/bin/env python3
"""Cała droga w przeglądarce (nowy test -> klucz -> karta -> zdjęcie -> wynik -> Excel) oraz odczyt
symulowanych zdjęć: perspektywa, obrót, cień, szum, wygięcie. Wymaga: playwright, opencv, numpy.
Uruchom po build.py:  python3 test/test_sprawdzian.py [liczba_zdjęć]"""
import base64,json,random,sys,tempfile
from pathlib import Path
import cv2,numpy as np
from playwright.sync_api import sync_playwright
H=Path(__file__).resolve().parent.parent
N=int(sys.argv[1]) if len(sys.argv)>1 else 60
tmp=Path(tempfile.mkdtemp())
S=5.9055  # px/mm przy 150 dpi

def raster(pg,svg):
    png=pg.evaluate("""async([svg,w,h])=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await i.decode();
      const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0,w,h);return c.toDataURL('image/png').split(',')[1]}""",[svg,int(210*S),int(297*S)])
    return cv2.imdecode(np.frombuffer(base64.b64decode(png),np.uint8),0)

def photo(img,rng,hard=1.0):
    h,w=img.shape
    # wygięcie kartki
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    a=rng.uniform(-1.3,1.3)*S*hard;b=rng.uniform(-1.3,1.3)*S*hard
    img=cv2.remap(img,xx+a*np.sin(np.pi*yy/h).astype(np.float32),yy+b*np.sin(np.pi*xx/w).astype(np.float32),cv2.INTER_LINEAR,borderValue=255)
    W,Hh=1700,2200
    k=rng.uniform(.82,.94)*min(W/w,Hh/h);cx,cy=W/2,Hh/2
    j=lambda:rng.uniform(-60,60)*hard
    dst=np.float32([[cx-w*k/2+j(),cy-h*k/2+j()],[cx+w*k/2+j(),cy-h*k/2+j()],[cx+w*k/2+j(),cy+h*k/2+j()],[cx-w*k/2+j(),cy+h*k/2+j()]])
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),dst)
    bg=int(rng.uniform(60,170))
    out=cv2.warpPerspective(img,M,(W,Hh),borderValue=bg,flags=cv2.INTER_AREA)
    gx=np.linspace(rng.uniform(.65,1),rng.uniform(.65,1),W,dtype=np.float32);gy=np.linspace(1,rng.uniform(.7,1),Hh,dtype=np.float32)
    f=out.astype(np.float32)*gx[None,:]*gy[:,None]
    f=cv2.GaussianBlur(f,(0,0),rng.uniform(.5,1.3))
    f+=np.random.default_rng(rng.randrange(1<<30)).normal(0,rng.uniform(2,7),f.shape).astype(np.float32)
    out=np.clip(f,0,255).astype(np.uint8)
    rot=rng.choice([0,0,0,1,2,3])
    return np.rot90(out,rot).copy()

def decode(pg,img):
    ok,buf=cv2.imencode('.png',img)
    return pg.evaluate("""async(b)=>{const bm=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob()).catch(()=>null)||null;return bm}""",'') if False else pg.evaluate("""async(b)=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();
      const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);
      const d=x.getImageData(0,0,c.width,c.height).data;const r=readSheet(toGray(d,c.width,c.height),c.width,c.height);delete r.crops;return r}""",base64.b64encode(buf).decode())

with sync_playwright() as p:
    br=p.chromium.launch();ctx=br.new_context(viewport={'width':390,'height':844},accept_downloads=True);pg=ctx.new_page()
    errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('console',lambda m:m.type=='error' and errors.append(m.text))
    pg.goto((H/'index.html').as_uri())
    # --- interfejs ---
    pg.click('text=+ Nowy test');pg.fill('input >> nth=0','Ułamki i procenty');pg.fill('input >> nth=1','8');pg.click('text=Dalej')
    pg.click('[aria-label="Rodzaj zadania 7"] >> text=Otwarte');pg.click('[aria-label="Rodzaj zadania 8"] >> text=Otwarte')
    for i,l in enumerate('ABCDAB'): pg.click(f'[aria-label="Poprawna odpowiedź, zadanie {i+1}, grupa A"] >> text={l}')
    pg.click('[aria-label="Punkty za zadanie 1: więcej"]');pg.click('[aria-label="Punkty za zadanie 8: więcej"]')
    pg.click('text=Ustaw punkty dla kilku');pg.fill('details input >> nth=0','2');pg.fill('details input >> nth=1','3');pg.click('[aria-label="Punkty: mniej"]');pg.click('text=Ustaw te punkty');pg.click('text=Rozumiem')
    T=pg.evaluate('Object.values(D.tests)[0]')
    assert [t['pts'] for t in T['tasks']]==[1.5,.5,.5,1,1,1,2,2.5],T['tasks']
    pg.screenshot(path=str(tmp/'edit.png'))
    pg.click('text=Gotowe');pg.screenshot(path=str(tmp/'test.png'));pg.click('text=Karta odpowiedzi do druku')
    with pg.expect_download() as d: pg.click('text=Zapisz jako PDF')
    d.value.save_as(str(tmp/'karta.pdf'));pg.click('text=Rozumiem')
    fill={'number':17,'answers':{'0':0,'1':1,'2':2,'3':0,'4':0},'open':{'6':1.5,'7':2.5}}
    img=raster(pg,pg.evaluate('([f])=>{const T=Object.values(D.tests)[0];return toSVG(sheetPenA4(sheetOf(T,0),title(T),f))}',[fill]))
    cv2.imwrite(str(tmp/'clean.png'),img)
    rng=random.Random(5);shot=photo(img,rng,.7);cv2.imwrite(str(tmp/'photo.jpg'),shot)
    pg.click('text=‹ Wróć');pg.click('text=Sprawdź karty');pg.fill('input >> nth=0','6b')
    with pg.expect_file_chooser() as fc: pg.click('text=Zrób zdjęcie karty')
    fc.value.set_files(str(tmp/'photo.jpg'));pg.wait_for_selector('.sc',timeout=60000)
    pg.screenshot(path=str(tmp/'review.png'))
    assert pg.input_value('input >> nth=0')=='17'
    pg.click('text=Zapisz (puste: 6)')
    pg.click('text=Wyniki (1)');pg.screenshot(path=str(tmp/'results.png'))
    with pg.expect_download() as d: pg.click('text=Zapisz do Excela')
    csv=Path(d.value.path()).read_text('utf-8-sig').strip().splitlines();pg.click('text=Rozumiem')
    # 1: A dobrze 1,5; 2: B 0,5; 3: C 0,5; 4: A źle; 5: A 1; 6 puste; 7: 1,5; 8: 2,5 => 7,5 z 10
    assert csv[1].split(';')==['6b','17','1,5','0,5','0,5','0','1','0','1,5','2,5','7,5','10','75','4'],csv
    print('interfejs: OK')
    # --- losowe zdjęcia ---
    stat=dict(cards=0,unread=0,fields=0,asked=0,wrong=0)
    for n in range(N):
        rng=random.Random(1000+n);nt=rng.randint(3,50);nopen=rng.randint(0,min(10,nt));nopen=max(nopen,nt-40)
        kinds=['o']*nopen+['z']*(nt-nopen);rng.shuffle(kinds)
        sheet={'id':rng.randint(1,65535),'group':rng.randint(0,1),'groups':2,'tasks':[{'t':k,'pts':(rng.randint(1,12)/2 if k=='o' else 1)} for k in kinds]}
        fill={'number':rng.randint(1,39),'answers':{},'open':{}}
        for i,t in enumerate(sheet['tasks']):
            if t['t']=='z': fill['answers'][str(i)]=rng.choice([0,1,2,3,-1] if rng.random()<.15 else [0,1,2,3])
            else: fill['open'][str(i)]=rng.randint(0,int(t['pts']*2))/2
        img=raster(pg,pg.evaluate('([s,f])=>toSVG(sheetPenA4(s,"Test próbny",f))',[sheet,fill]))
        r=decode(pg,photo(img,rng));stat['cards']+=1
        if not r['ok'] or r['id']!=sheet['id'] or r['group']!=sheet['group'] or [t['t'] for t in r['tasks']]!=kinds: stat['unread']+=1;continue
        if r['numberDoubt']: stat['asked']+=1
        elif r['number']!=fill['number']: stat['wrong']+=1
        for kind in('answers','open'):
            for i,v in fill[kind].items():
                stat['fields']+=1;why=r['why'][i]
                if why=='ok':
                    if r[kind][i]!=v: stat['wrong']+=1
                elif why=='blank':
                    if v!=-1: stat['wrong']+=1
                else: stat['asked']+=1
    print('zdjęcia:',stat)
    assert not errors,errors
    assert stat['wrong']==0 and stat['unread']<=N*.05,stat
    br.close()
print('OK; zrzuty w',tmp)
