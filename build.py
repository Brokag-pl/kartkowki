#!/usr/bin/env python3
"""Buduje dist/atlas.html (baza otwarta, tylko prywatnie) i dist/pwa/ (baza zaszyfrowana, można publikować) z src/ oraz bank/bank.json i bank/open.json (jeśli istnieje).
Uruchom po każdej zmianie banku:  ATLAS_PASS="$(cat plik-z-haslem)" python3 build.py
Gdy zmienił się tylko kod:  ATLAS_KEEP=1 python3 build.py"""
import base64,gzip,hashlib,io,json,os,sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
R=Path(__file__).resolve().parent;SRC=R/'src';BANK=R/'bank';OUT=R/'dist'
FD=Path('/usr/share/fonts/truetype/liberation')
rd=lambda n:(SRC/n).read_text('utf8')
load=lambda n:json.loads((BANK/n).read_text('utf8')) if (BANK/n).exists() else []

# bank -> zwarte wiersze
topics=[];subs=[]
def ix(l,v):
    if v not in l:l.append(v)
    return l.index(v)
def common(q):
    r=q.get('ref') or {};f=q.get('family') or q['id']
    return [q['id'],0 if f==q['id'] else f,ix(topics,q['topic']),ix(subs,q.get('sub') or ''),0 if q['level']=='B1' else 1,q['q'],q.get('hint') or '',[r.get('part'),r.get('ex'),r.get('page')] if r else 0]
closed=load('bank.json')+load('matura.json');multi=load('multi.json');open_=load('open.json')+load('matura_open.json');OT=['polish_phrase','verb_form','translation']
for q in closed: assert len(q['wrong']) in(2,3),q['id']
for q in multi: assert len(q['correct'])==2 and len(q['wrong'])==2,q['id']
bank={'c':[common(q)+[q['correct'],*q['wrong']] for q in closed],'m':[common(q)+[q['correct'],q['wrong']] for q in multi],'o':[common(q)+[OT.index(q['type']),q['answers']] for q in open_]}
bank={'t':topics,'s':subs,**bank}
bankjs=json.dumps(bank,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')

# czcionka: podzbiór Liberation Sans (licencja OFL)
cps=set(range(0x20,0x7f))|set(range(0xa0,0x180))|set(map(ord,'–—‘’‚“”„•…€→′″−×÷≤≥≠'))
font={};ttf={};chars=None
for k,n in(('r','Regular'),('b','Bold')):
    f=TTFont(FD/f'LiberationSans-{n}.ttf');o=subset.Options();o.layout_features=[];o.hinting=False;o.name_IDs=[];o.notdef_outline=True
    s=subset.Subsetter(o);s.populate(unicodes=cps);s.subset(f);b=io.BytesIO();f.save(b);cm=f.getBestCmap();u=f['head'].unitsPerEm
    cs=sorted(c for c in cm if c!=0xad);assert chars in(None,cs);chars=cs
    font[k]={'g':[f.getGlyphID(cm[c]) for c in cs],'w':[round(f['hmtx'][cm[c]][0]*1000/u,2) for c in cs]};ttf[k]=base64.b64encode(b.getvalue()).decode()
font['chars']=''.join(map(chr,chars))

icon=lambda n:(SRC/'icons'/n).read_bytes()
datau=lambda n:'data:image/png;base64,'+base64.b64encode(icon(n)).decode()

def locked():
    """gzip + AES-256-GCM, klucz: PBKDF2-SHA256 z hasła. Sól jest jawna i stała, żeby aktualizacja nie pytała o hasło drugi raz."""
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    p=os.environ.get('ATLAS_PASS','').strip()
    if len(p)<8: sys.exit('Ustaw zmienną ATLAS_PASS (hasło do bazy, min. 8 znaków). Nic nie zbudowano.')
    assert p==p.lower() and p.isascii() and ' ' not in p,'hasło: małe litery i cyfry bez polskich znaków i spacji'
    sf=SRC/'salt.txt'
    if not sf.exists(): sf.write_text(os.urandom(16).hex())
    salt=bytes.fromhex(sf.read_text().strip());it=700000;iv=os.urandom(12);e=lambda x:base64.b64encode(x).decode()
    ct=AESGCM(hashlib.pbkdf2_hmac('sha256',p.encode(),salt,it,32)).encrypt(iv,gzip.compress(bankjs.encode(),9,mtime=0),None)
    return json.dumps({'enc':1,'it':it,'salt':e(salt),'iv':e(iv),'ct':e(ct)})

def published():
    """ATLAS_KEEP=1: baza się nie zmieniła, więc zaszyfrowaną zostawiamy tę z opublikowanego index.html (hasło niepotrzebne)."""
    h=(R/'index.html').read_text('utf8');m='<script type="application/json" id="bank">';i=h.index(m)+len(m)
    return h[i:h.index('</script>',i)]

# adres serwera synchronizacji (server/); pusty = funkcja ukryta
SYNC=os.environ.get('ATLAS_SYNC_URL',(R/'server/url.txt').read_text().strip() if (R/'server/url.txt').exists() else '').rstrip('/')
# adres serwera z zadaniami z podręczników (server-books/); pusty = nic się nie pobiera
BOOKS=os.environ.get('ATLAS_BOOKS_URL',(R/'server-books/url.txt').read_text().strip() if (R/'server-books/url.txt').exists() else '').rstrip('/')
def page(pwa):
    head='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">' if pwa else '<link rel="icon" href="data:image/png;base64,'+base64.b64encode(icon('icon-64.png')).decode()+'">'
    h=rd('index.tpl.html')
    for k,v in{'BOOKSSRC':BOOKS,'BOOKSJS':rd('books.js'),'FILESJS':rd('files.js'),'BOOKS':BOOKS,'SYNCSRC':SYNC,'SYNC':SYNC,'QR':rd('vendor/qrcode.js'),'SYNCJS':rd('sync.js'),'SELF':"'self'" if pwa else '','HEAD':head,'CSS':rd('app.css'),'FONT':json.dumps(font,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'),'PWA':'true' if pwa else 'false','READER':rd('model.js')+rd('reader.js'),'DRAW':rd('draw.js'),'DATA':rd('data.js'),'SOUND':rd('sound.js'),'APP':rd('app.js'),'TTFR':ttf['r'],'TTFB':ttf['b'],'LOGO':'icon-192.png' if pwa else datau('icon-192.png'),'BANK':(published() if os.environ.get('ATLAS_KEEP') else locked()) if pwa else bankjs}.items():
        h=h.replace(f'__{k}__',v)
    return h
P=page(True);ver=hashlib.sha256(P.encode()).hexdigest()[:10]
(OUT/'pwa').mkdir(parents=True,exist_ok=True)
(OUT/'atlas.html').write_text(page(False).replace('__VER__',ver),'utf8')
(OUT/'pwa/index.html').write_text(P.replace('__VER__',ver),'utf8')
(OUT/'pwa/sw.js').write_text(rd('sw.js').replace('__VER__',ver),'utf8')
for n in('icon-192.png','icon-512.png','icon-maskable-512.png'):(OUT/'pwa'/n).write_bytes(icon(n))
for n in('pdfjs.min.js','pdfjs.worker.min.js'):(OUT/'pwa'/n).write_bytes((SRC/'vendor'/n).read_bytes())
(OUT/'pwa/robots.txt').write_text('User-agent: *\nDisallow: /\n')
(OUT/'pwa/.nojekyll').write_text('')
(OUT/'pwa/manifest.webmanifest').write_text(json.dumps({'id':'./','name':'Kartkówka 2.0','short_name':'Kartkówka 2.0','lang':'pl','start_url':'./','scope':'./','display':'standalone','background_color':'#f6f7f9','theme_color':'#174a9c','icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png'},{'src':'icon-maskable-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},ensure_ascii=False,indent=1),'utf8')
print(f'wersja {ver}: {len(closed)} zamkniętych, {len(multi)} wielokrotnego wyboru, {len(open_)} otwartych, {len(topics)} działów, {len(subs)} poddziałów; plik {(OUT/"atlas.html").stat().st_size//1024} KB')
# kontrola: żadne pytanie ani odpowiedź z banku nie może być jawnie w wersji do publikacji
pub='\n'.join((OUT/'pwa'/n).read_text('utf8') for n in('index.html','sw.js','manifest.webmanifest'))
leak=[q['id'] for q in closed+multi+open_ if q['q'] in pub or (len(q.get('hint') or '')>15 and q['hint'] in pub)]
if leak: (OUT/'pwa/index.html').unlink();sys.exit(f'WYCIEK jawnych zadań: {leak[:5]}')
print('wersja do publikacji: bank zaszyfrowany, brak jawnych zadań')
