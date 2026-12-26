#!/usr/bin/env python3
"""Zadania z podręczników (jawny JSON spoza repozytorium) -> server-books/src/data.json, zaszyfrowane hasłem do bazy.
ATLAS_PASS=... python3 tools/books.py zadania.json [kolejne.json]"""
import base64,gzip,hashlib,json,os,sys
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
R=Path(__file__).resolve().parent.parent
src=[q for f in sys.argv[1:] for q in json.loads(Path(f).read_text('utf8'))]
NAMES={'SP':('Środki językowe – matura podstawowa','B1'),'SR':('Środki językowe – matura rozszerzona','B2'),
       'SL':('Słownictwo – Człowiek (próbka)','B1'),'GT':('Gramatyka – test 600 zdań','B1')}
# sekcja pliku -> (nazwa na liście, poddział decydujący o nagłówku na kartce)
SUB={'Słowotwórstwo':'Transformacje i słowotwórstwo','Transformacje ze słowem kluczem':'Transformacje i słowotwórstwo','Parafrazy':'Transformacje i słowotwórstwo'}
books={};out=[]
for code,(name,level) in NAMES.items():
    units=[]
    for q in [x for x in src if x['book']==code]+[x for x in src if x['book']=='TR' and code in('SP','SR')]: # transformacje należą do obu poziomów matury
        s=q['section']
        if s not in units: units.append(s)
        sub=SUB.get(s,'Transformacje i słowotwórstwo' if s=='Parafrazy zdań' and q['open'] else s)
        i=q['id'] if q['book']==code else f"{code.lower()}-{q['id']}"
        out.append({k:v for k,v in q.items() if k not in('book','section','fits')}|{'id':i,'family':q['id'],'topic':f'{code}{units.index(s)+1:02d}','sub':sub,'level':level,'hint':''})
    books[code]={'name':name,'level':level,'units':units}
p=os.environ.get('ATLAS_PASS','').strip()
if len(p)<8: sys.exit('Ustaw ATLAS_PASS (hasło do bazy). Nic nie zapisano.')
salt=bytes.fromhex((R/'src/salt.txt').read_text().strip());key=hashlib.pbkdf2_hmac('sha256',p.encode(),salt,700000,32)
e=lambda b:base64.b64encode(b).decode();iv=os.urandom(12)
ct=AESGCM(key).encrypt(iv,gzip.compress(json.dumps({'books':books,'q':out},ensure_ascii=False).encode(),9,mtime=0),None)
auth=hashlib.sha256(hashlib.sha256(('books|'+e(key)).encode()).hexdigest().encode()).hexdigest()
(R/'server-books/src/data.json').write_text(json.dumps({'auth':auth,'iv':e(iv),'ct':e(ct)}))
print(f'{len(out)} pozycji, {len(ct)//1024} KB')
