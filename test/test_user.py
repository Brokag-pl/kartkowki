"""Użytkowanie poprawne i błędne, ekran telefonu 390x844. ATLAS_PASS jak w build.py."""
import http.server,json,os,re,sys,threading
import cv2,numpy as np
from common import *
import stress
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[];PASS=os.environ['ATLAS_PASS'].strip();SH=OUT/'user';SH.mkdir(exist_ok=True)
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c else '',flush=True)
PH={'viewport':{'width':390,'height':844},'device_scale_factor':2,'accept_downloads':True,'locale':'pl-PL','has_touch':True,'is_mobile':True}
def page(cx,url=FILE):
    g=cx.new_page();g.set_default_timeout(12000);g.on('pageerror',lambda e:errs.append(str(e)));g.goto(url);g.wait_for_selector('#app .btn');return g
B=lambda g,t:g.get_by_role('button',name=t).first
def shot(g,n,full=False):g.wait_for_timeout(450);g.screenshot(path=str(SH/f'{n}.png'),full_page=full)
seen=lambda g,t:g.get_by_text(re.compile(t)).first.is_visible()
def wait(g,t,ms=20000):g.get_by_text(re.compile(t)).first.wait_for(timeout=ms)
def send(g,im,name='u.jpg'):
    cv2.imwrite(str(OUT/name),im)
    with g.expect_file_chooser() as c:B(g,'Z galerii').click()
    c.value.set_files(str(OUT/name))
def upload(g,b,data,name):
    (OUT/name).write_bytes(data)
    with g.expect_file_chooser() as c:B(g,b).click()
    c.value.set_files(str(OUT/name))
def fake(g,seq): # podstawia obraz zamiast kamery: aplikacja dostaje strumień z canvas
    g.evaluate('''async u=>{const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});const I=[];for(const x of u)I.push(await load(x));const c=document.createElement("canvas");c.width=1080;c.height=1920;const x=c.getContext("2d");window._k=0;const d=()=>{const i=I[_k];if(i&&c.width!==i.width){c.width=i.width;c.height=i.height}x.fillStyle="#555";x.fillRect(0,0,c.width,c.height);if(i)x.drawImage(i,0,0)};setInterval(d,60);d();navigator.mediaDevices.getUserMedia=async()=>c.captureStream(15)}''',seq)
def durl(im):import base64;return'data:image/jpeg;base64,'+base64.b64encode(cv2.imencode('.jpg',im,[1,85])[1]).decode()
def cardof(g,args):
    info=g.evaluate(COMPOSE,args);g.evaluate('keepQuiz(_Q)');im=rasters(g,8);return[{'info':info[v],'img':cv2.imencode('.png',im[v])[1]} for v in(0,1)]
from atlas_decode import Decoder
dd=Decoder()
def clean(card,num,ans,dist='none',size=None,**k): # zdjęcie bez miejsc spornych
    for s in range(1,400):
        im,t=stress.gen(s,dist,'clean',[card],size,dict(num=num,ans=ans,**k));r=dd.photo(im)
        if r['ok'] and r['verdict']['auto'] and all(dd.frame(im,l)['ok'] and dd.frame(im,l)['verdict']['auto'] for l in(1280,1600,1920)):return im
    raise SystemExit('brak czystego zdjęcia')
def main():
  with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-fake-device-for-media-stream']);cx=br.new_context(**PH);g=page(cx)
    # 1. skanowanie, zanim cokolwiek przygotowano
    B(g,'Skanuj').click();B(g,'Zacznij').click();wait(g,'Brak zgody na aparat|Nie udało się włączyć');T('odmowa aparatu: co zrobić',seen(g,'Zezwól na aparat|użyj „Z galerii”'));shot(g,'brak-zgody')
    pc=page(br.new_context(**PH));c1=cardof(pc,[10,0,True,5,'B2']);c2=cardof(pc,[10,0,True,6,'B1']);co=cardof(pc,[5,5,True,7,'mix'])
    key=c1[0]['info']['p']['key'];S="Object.values(D.ses)[0].res"
    a1=clean(c1[0],7,key);send(g,a1);wait(g,'Wynik zapisany');B(g,'Wynik zapisany').click();T('kartka nieznanego testu: ocena z ramki 10/10',seen(g,r'10/10') and seen(g,'Ocena pochodzi z klucza w ramce'));B(g,'Skanuj następną').click()
    # 2. ten sam uczeń drugi raz
    g.wait_for_timeout(300);send(g,a1);wait(g,'Uczeń nr 7 ma już wynik');shot(g,'drugi-raz');B(g,'Zostaw stary').click();T('ponowny skan niczego nie zmienia',g.evaluate(f'Object.keys({S}).length')==1)
    other=[(k+1)%3 for k in key];a2=clean(c1[0],7,other);send(g,a2);wait(g,'Uczeń nr 7 ma już wynik');T('dialog mówi o innym uczniu',seen(g,'kartka innego ucznia'));B(g,'Zmień numer').click();g.get_by_label('Numer z dziennika').fill('45');g.wait_for_timeout(700);T('numer 45 odrzucony',B(g,'Zostało do ustawienia').is_disabled());g.get_by_label('Numer z dziennika').fill('8');g.wait_for_timeout(700)
    b=g.get_by_role('button',name=re.compile('Zatwierdź|Zgadza'));b.first.click();wait(g,'Wynik zapisany');T('nr 8 zapisany, nr 7 bez zmian',g.evaluate(f'score({S}[8]).c===0&&score({S}[7]).c===10'))
    # 3. cofanie i usuwanie
    B(g,'Wynik zapisany').click();B(g,'Cofnij zapis').click();g.wait_for_timeout(200);T('cofnięty zapis',g.evaluate(f'!{S}[8]'));B(g,'Przywróć').click();T('przywrócony',g.evaluate(f'!!{S}[8]'))
    # 4. inny test na tej samej liście
    send(g,clean(c2[1],9,c2[1]['info']['p']['key']));wait(g,'To kartka z innego testu');shot(g,'inny-test');B(g,'Nie zapisuj').click();T('inny test: nic nie zapisano',g.evaluate(f'!{S}[9]'))
    # 5. dwie kartki, śmieci, pusty plik, brak kartki
    two=np.hstack([cv2.resize(a1,(900,1200)),cv2.resize(clean(c1[1],11,key),(900,1200))]);send(g,two);wait(g,'dwie kartki');shot(g,'dwie-kartki');T('dwie kartki: nic nie zapisano',g.evaluate(f'!{S}[11]'));B(g,'Rozumiem').click()
    (OUT/'u.jpg').write_bytes(b'to nie jest obraz')
    with g.expect_file_chooser() as c:B(g,'Z galerii').click()
    c.value.set_files(str(OUT/'u.jpg'));wait(g,'Nie udało się otworzyć zdjęcia');T('uszkodzone zdjęcie: komunikat',True);B(g,'Rozumiem').click()
    send(g,np.full((1600,1200,3),200,np.uint8));wait(g,'Nie rozpoznałem kartki');T('zdjęcie bez kartki: wskazówka i „nic nie zapisano”',seen(g,'Nic nie zostało zapisane'));shot(g,'brak-kartki');B(g,'Spróbuj').click()
    # 6. klucz w ramce inny niż znany
    send(g,a1);wait(g,'ma już wynik');B(g,'Zostaw').click();g.evaluate("const s=Object.values(D.ses)[0],k=Object.keys(s.keys)[0];window._ok=s.keys[k];s.keys[k]={...s.keys[k],key:s.keys[k].key.map(x=>(x+1)%3)};0");send(g,a1);wait(g,'Kod w ramce nie zgadza');T('niezgodny klucz: zatrzymane',True);B(g,'Rozumiem').click();g.evaluate("const s=Object.values(D.ses)[0],k=Object.keys(s.keys)[0];s.keys[k]=_ok;0")
    # 7. przeładowanie w trakcie sprawdzania i „wstecz”
    c0=cv2.imdecode(co[0]['img'],1);k=c0.shape[1]/210;blob(c0,DIG(8),49.3,k,__import__('random').Random(1));im,_=stress.gen(5,'none','clean',[{**co[0],'img':cv2.imencode('.png',c0)[1]}],None,dict(num=12,ans=co[0]['info']['p']['key'],open=[4,3,2,1,0]));send(g,im);wait(g,'Karta odczytana|To kartka z innego');g.evaluate('go("home")');wait(g,'Ostatnia karta nie została zapisana');B(g,'Wróć do niej').click();T('powrót do niezapisanej kartki',seen(g,'Karta odczytana'));g.reload();g.wait_for_selector('.act');T('przeładowanie: dane całe, ekran główny',g.evaluate(f'Object.keys({S}).length')==2)
    # 8. pełna pamięć przy zapisie wyniku
    B(g,'Skanuj').click();B(g,'Zacznij').click();g.evaluate("window._si=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('x','QuotaExceededError')};0");send(g,clean(c1[1],20,key));wait(g,'Wynik NIE został zapisany');shot(g,'pelna-pamiec');T('pełna pamięć: wynik nie udaje zapisanego',g.evaluate(f'!{S}[20]'));B(g,'Rozumiem').click();T('po błędzie skaner działa dalej',g.evaluate('cur.name==="camera"&&camOn'));g.evaluate("Storage.prototype.setItem=_si;alarm('');0")
    # 9. kopia: zepsute pliki
    g.evaluate('go("settings")')
    for n,d in(('pusty.json',b''),('urwany.json',b'{"app":"atlas","v":1,"data":{"own"'),('inny.json',b'[1,2]'),('proto.json',b'{"app":"atlas","v":1,"data":{"own":{},"hid":{},"sets":{},"quiz":{},"ses":{"x":{"id":"x","name":"n","t":1,"res":{"5":{"number":5,"answers":[9]}}}},"set":{}}}')):
        upload(g,'Wczytaj kopię',d,n);wait(g,'To nie jest poprawna kopia');T('zepsuta kopia odrzucona: '+n,seen(g,'Niczego nie zmieniono'));B(g,'Rozumiem').click()
    with g.expect_download() as d:B(g,'Zapisz kopię').click()
    d.value.save_as(OUT/'kop.json');h=page(br.new_context(**PH));h.evaluate('go("settings")')
    for _ in(1,2):upload(h,'Wczytaj kopię',(OUT/'kop.json').read_bytes(),'kop.json');B(h,'Wczytaj').click() if False else h.locator('#dlgs .btn').first.click();h.wait_for_timeout(300)
    T('kopia wczytana dwa razy = bez podwojeń',h.evaluate(f'Object.keys(D.ses).length===1&&Object.keys({S}).length===2'))
    # 10. import zadań
    h.evaluate('IM=null;go("import")');upload(h,'Otwórz plik',b'\x89PNG\r\n\x1a\n\0\0\0\0abc','obraz.xlsx');wait(h,'Nie udało się otworzyć|Nie ma tu żadnych');T('zły plik importu: komunikat',True);shot(h,'zly-import');B(h,'Rozumiem').click();upload(h,'Otwórz plik','a;b\nx;y\n'.encode(),'zle.csv');h.wait_for_timeout(500);T('bzdurny csv: tylko podgląd, nic nie zapisane bez zgody',h.evaluate('Object.keys(D.own).length===0')and seen(h,'Podgląd'))
    # 11. kamera na żywo: ta sama kartka, potem inny uczeń z tym samym numerem
    L=(1080,1920);n1=clean(c1[0],3,key,size=L);n2=clean(c1[0],3,other,size=L);q=page(br.new_context(**PH));fake(q,[durl(n1),durl(n2),durl(cv2.resize(two,(1920,1280)))])
    B(q,'Skanuj').click();q.fill('#nn','Na żywo');B(q,'Zacznij').click();wait(q,'Wynik zapisany');wait(q,r'już zapisana \(uczeń nr 3\)');T('kamera: ta sama kartka rozpoznana',True);shot(q,'juz-zapisana');q.evaluate('_k=1;0');wait(q,'Uczeń nr 3 ma już wynik');T('kamera: inny uczeń z tym samym numerem NIE ginie po cichu',True);q.locator('#dlgs .btn').first.click()
    q.evaluate('_k=2;0');wait(q,'Widzę dwie kartki');T('kamera: dwie kartki w kadrze',True);shot(q,'kamera-dwie')
    # 12. PWA: hasło, przeładowanie, offline
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k):super().__init__(*a,directory=str(DIST/'pwa'),**k)
        def log_message(s,*a):pass
    srv=http.server.ThreadingHTTPServer(('localhost',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();U=f'http://localhost:{srv.server_port}/';w=br.new_context(**PH);z=page(w,U);B(z,'Otwórz').click();T('puste hasło: komunikat',seen(z,'Najpierw wpisz hasło'));z.fill('#pw','kot-pies-dom-las');B(z,'Otwórz').click();wait(z,'To hasło nie pasuje');shot(z,'zle-haslo')
    z.fill('#pw',PASS);z.evaluate('tryUnlock()');wait(z,'Przygotuj kartkówkę');z.evaluate('navigator.serviceWorker.ready.then(r=>new Promise(f=>{const k=()=>navigator.serviceWorker.controller?f():setTimeout(k,50);k()}))');srv.shutdown();srv.server_close();w.set_offline(True);z.reload();z.wait_for_selector('.act');B(z,'Skanuj').click();B(z,'Zacznij').click();send(z,a1);wait(z,'Wynik zapisany');T('offline: skan i zapis działają',True)
    br.close()
  T('brak błędów JavaScript',not errs,errs[:5]);print(f'{len(ok)} OK, {len(bad)} błędów',bad);return bool(bad)
if __name__=='__main__':sys.exit(main())
