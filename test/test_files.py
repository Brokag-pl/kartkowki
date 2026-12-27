"""Moje pliki: import jako osobna pozycja, tylko w plikach albo też w działach, kartkówka z pliku, okładka z PDF i zdjęcia, usuwanie.
Przed testem: ATLAS_PASS=… python3 build.py (test otwiera dist/pwa przez lokalny serwer). Zmienna COVER_PDF może wskazać dodatkową książkę."""
import functools,http.server,os,threading
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[]
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c else '',flush=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('localhost',0),functools.partial(H,directory=str(DIST/'pwa')));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://localhost:{srv.server_address[1]}/'
B=lambda pg,t:pg.get_by_role('button',name=t).first
C=lambda pg,t:pg.get_by_role('checkbox',name=t).first
def pick(pg,name,path):
    with pg.expect_file_chooser() as c:B(pg,name).click()
    c.value.set_files(str(path))
def until(pg,js,sec=30):
    for _ in range(sec*10):
        if pg.evaluate(js):return
        pg.wait_for_timeout(100)
    raise TimeoutError(js)
shot=lambda pg,n:pg.screenshot(path=str(OUT/f'f-{n}.png'),full_page=True)
rows=lambda pre,n,extra='':'\n'.join(f'{pre} {chr(97+i)*2} ___ zz.\tone{i}\ttwo{i}\tbad{i}{extra}' for i in range(n))
with sync_playwright() as p:
    br=p.chromium.launch()
    mk=br.new_page()
    page=lambda t,bg:f'<div style="height:900px;background:{bg};font:60px sans-serif;page-break-after:always">{t}</div>'
    def pdf(name,pages):
        mk.set_content('<style>body{margin:0;-webkit-print-color-adjust:exact}</style>'+''.join(pages));mk.pdf(path=str(OUT/name),print_background=True)
    pdf('book.pdf',[page('OKLADKA','#1b6fb0'),page('spis','#fff'),page('unit 1','#fff')])
    pdf('blank.pdf',[page('','#fff'),page('spis tresci i tekst','#fff'),page('KOLOR','#b0301b')])
    (OUT/'bad.pdf').write_bytes(b'%PDF-1.4 zepsute')
    mk.set_content('<body style="background:#2a7;margin:0;height:400px"><h1>zdjecie</h1>');mk.screenshot(path=str(OUT/'photo.png'));mk.close()
    cx=br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='pl-PL',is_mobile=True,has_touch=True)
    pg=cx.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.fill('#pw',os.environ['ATLAS_PASS']);B(pg,'Otwórz').click();pg.get_by_role('button',name='Przygotuj kartkówkę').wait_for()
    def imp(text,title):
        pg.evaluate('IM=null;go("import")');pg.get_by_label('Miejsce na wklejone').fill(text);B(pg,'Sprawdź wklejone').click();pg.fill('#imname',title)
    B(pg,'Przygotuj kartkówkę').click();B(pg,'Dalej').click();T('bez plików nie ma pozycji',pg.get_by_text('Moje pliki').count()==0);pg.evaluate('go("home")')
    n0=pg.evaluate('live().filter(q=>!q.only).length')
    # okładka z PDF
    imp(rows('Alpha',12),'Słówka unit 3');pick(pg,'Okładka z pliku PDF',OUT/'book.pdf');until(pg,'!IM.busy&&IM.pages.length===3')
    T('okładka: strona 1 zaznaczona',pg.evaluate('IM.cover===IM.pages[0]&&IM.cover.startsWith("data:image/jpeg")'));shot(pg,'import')
    pg.get_by_role('button',name='Strona 3').click();T('można wybrać inną stronę',pg.evaluate('IM.cover===IM.pages[2]'));pg.get_by_role('button',name='Strona 1').click()
    B(pg,'Dodaj 12 zadań').click()
    T('tylko w Moich plikach',pg.evaluate('live().filter(q=>!q.only).length')==n0 and pg.evaluate('myFiles().map(f=>[f.name,f.ids.length,!!f.cover])')==[['Słówka unit 3',12,True]])
    T('okładka jest mała',pg.evaluate('myFiles()[0].cover.length')<30000,pg.evaluate('myFiles()[0].cover.length'))
    imp(rows('Beta',6),'Sprawdzian 2b');pick(pg,'Okładka z pliku PDF',OUT/'blank.pdf');until(pg,'!IM.busy&&IM.pages.length===3')
    T('pusta pierwsza strona: wybiera kolorową',pg.evaluate('IM.cover===IM.pages[2]'))
    pick(pg,'Okładka z pliku PDF',OUT/'bad.pdf');pg.get_by_text('Nie udało się odczytać PDF').wait_for();B(pg,'Rozumiem').click();T('zepsuty PDF: komunikat, poprzednia okładka zostaje',pg.evaluate('!!IM.cover&&!IM.busy'))
    pick(pg,'Okładka ze zdjęcia',OUT/'photo.png');until(pg,'IM.cover.length>100&&IM.pages.length===0');T('okładka ze zdjęcia',True)
    B(pg,'Bez okładki').click();pg.get_by_role('radio',name='Także w działach').click();B(pg,'Dodaj 6 zadań').click()
    T('także w działach',pg.evaluate('live().filter(q=>!q.only).length')==n0+6 and pg.evaluate('myFiles().map(f=>f.ids.length)')==[6,12])
    T('dawne wybory i wzór bez zadań tylko z plików',pg.evaluate('!poolFor({level:"mix",subs:[...new Set(live().map(q=>q.topic+"|"+(q.sub||"")))]}).some(q=>q.only)'))
    # ten sam plik drugi raz
    pg.evaluate('IM=null;go("import")');pg.get_by_label('Miejsce na wklejone').fill(rows('Alpha',12));B(pg,'Sprawdź wklejone').click()
    T('drugi raz to samo: nie ma czego dodać',B(pg,'Zapisz w „Moich plikach”').is_disabled() and pg.get_by_text('Nie ma czego dodać').is_visible())
    # kartkówka z pliku
    pg.evaluate('PR=null;go("prep")');B(pg,'Dalej').click();before=pg.evaluate('PR.subs.length')
    T('„Moje pliki” są na początku listy',pg.evaluate("document.querySelector('#app .top .opt').textContent.includes('Moje pliki')"))
    pg.get_by_role('button',name='Pokaż: Moje pliki').click();C(pg,'Słówka unit 3').click()
    T('zaznaczenie pliku odznacza działy',pg.evaluate('PR.subs.length')==0 and before>0);shot(pg,'lista')
    T('żaden tekst i przycisk się nie ucina',pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    B(pg,'Dalej: podgląd').click();pg.get_by_text('Za mało zadań').wait_for();B(pg,'Dobierz otwarte').click();pg.get_by_text('Kartkówka gotowa').wait_for()
    T('zamknięte tylko z pliku',pg.evaluate('draft.closed.length===10&&draft.closed.every(q=>q.q.startsWith("Alpha"))'))
    T('działy zapamiętane bez zmian',pg.evaluate('D.set.prep.subs.length')==before)
    # mniejsza kartkówka z małego pliku
    pg.evaluate('PR=null;go("prep")');B(pg,'Dalej').click();C(pg,'Sprawdzian 2b').click();B(pg,'Dalej: podgląd').click();B(pg,'Mniejsza kartkówka').click();pg.get_by_text('Kartkówka gotowa').wait_for()
    T('mniejsza kartkówka: 6 zamkniętych, 0 otwartych',pg.evaluate('[draft.closed.length,draft.open.length]')==[6,0])
    # plik i dział razem: bez powtórzeń
    r=pg.evaluate('''()=>{const f=myFiles().find(f=>f.name==="Sprawdzian 2b"),q=allQ().get(f.ids[0]),p={level:"mix",subs:[q.topic+"|"+(q.sub||"")],files:[f.id]},a=poolFor(p).map(x=>x.id);return[a.length,new Set(a).size,f.ids.every(i=>a.includes(i))]}''');T('plik i dział: każde zadanie raz',r[0]==r[1] and r[2],r)
    # zmiana i usuwanie
    pg.evaluate('keepQuiz(draft);go("base")');shot(pg,'baza');B(pg,'Zmień plik Słówka unit 3').click();pg.get_by_label('Nazwa').fill('Unit 3');pg.get_by_role('radio',name='Także w działach').click();shot(pg,'edycja');B(pg,'Zapisz').click()
    T('zmiana nazwy i miejsca',pg.evaluate('myFiles().some(f=>f.name==="Unit 3")&&!Object.values(D.own).some(q=>q.only)'))
    T('kopia zapasowa z plikami poprawna',pg.evaluate('validBackup(JSON.parse(JSON.stringify({app:"atlas",v:1,data:D})))'))
    T('obca okładka w kopii odrzucona',pg.evaluate('(()=>{const o=JSON.parse(JSON.stringify({app:"atlas",v:1,data:D}));Object.values(o.data.files)[0].cover="x\\" onerror=\\"1";return !validBackup(o)})()'))
    quiz=pg.evaluate('JSON.stringify(quizzes())')
    B(pg,'Usuń plik Sprawdzian 2b').click();B(pg,'Tak, usuń').click()
    T('usunięty z plików i z bazy, kartkówka bez zmian',pg.evaluate('myFiles().length===1&&!live().some(q=>q.q.startsWith("Beta"))') and pg.evaluate('JSON.stringify(quizzes())')==quiz)
    pg.reload();pg.wait_for_selector('#app .btn');T('po ponownym otwarciu pliki i okładka są',pg.evaluate('myFiles().length===1&&!!myFiles()[0].cover'))
    # bez internetu: czytnik PDF z pamięci aplikacji
    until(pg,'!!navigator.serviceWorker.controller');srv.shutdown();cx.set_offline(True);pg.reload();pg.wait_for_selector('#app .btn')
    imp(rows('Gamma',5),'Offline');pick(pg,'Okładka z pliku PDF',OUT/'book.pdf');until(pg,'!IM.busy&&IM.pages.length===3');T('okładka z PDF bez internetu',True)
    if os.environ.get('COVER_PDF'):
        pick(pg,'Okładka z pliku PDF',os.environ['COVER_PDF']);until(pg,'!IM.busy&&IM.pages.length===9',90);pg.wait_for_timeout(300);shot(pg,'ksiazka')
    errs=[e for e in errs if not e.startswith('Failed to load resource')];T('bez błędów na stronie',not errs,errs) # serwery sync i podręczników są w teście niedostępne
    br.close()
print(f'{len(ok)}/{len(ok)+len(bad)}');raise SystemExit(bool(bad))
