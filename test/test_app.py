"""Przejście przez aplikację klikaniem: przygotowanie, PDF, druk, baza, import, zestawy, skan ze zdjęcia, poprawki, kopia, hasło, offline PWA, kamera na żywo.
Hasło do bazy: zmienna ATLAS_PASS (jak w build.py)."""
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
LAYOUT='''()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push(['szerokość',document.documentElement.scrollWidth]);document.querySelectorAll('#app .btn,#app .opt,#app input:not([type=range]),#app select,#dlgs .btn').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;if(r.height<56)o.push(['niski',e.textContent.slice(0,30),r.height]);if(e.tagName!=='INPUT'&&e.scrollWidth>e.clientWidth+1)o.push(['ucięty',e.textContent.slice(0,30)])});document.querySelectorAll('#app *').forEach(e=>{if([...e.childNodes].some(n=>n.nodeType==3&&n.data.trim())&&!e.closest('svg,.cov')&&parseFloat(getComputedStyle(e).fontSize)<18)o.push(['mały',e.textContent.slice(0,30)])});return o}'''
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
    br=p.chromium.launch();rnd=random.Random(3);cx=br.new_context(**PH);pg=newpage(cx)
    T('nazwa',pg.title()=='Kartkówka 2.0');shot(pg,'home');lay(pg,'start')
    B(pg,'Przygotuj kartkówkę').click();shot(pg,'prep',1);lay(pg,'krok 1');T('bez ręcznego numeru testu',pg.locator('#pnum').count()==0 and pg.evaluate('PR.num')==1);T('przyciski −/+ wyśrodkowane, czytelne',pg.evaluate("[...document.querySelectorAll('.numr .btn')].every(e=>e.textContent.trim().length===1)"))
    V=lambda:pg.evaluate('[PR.n,PR.o]')
    def ile(n):
        x=pg.get_by_role('button',name=n)
        while x.is_enabled():x.click()
    ile('Więcej zadań: zamknięte')
    T('5 otwartych: najwyżej 10 zamkniętych',V()==[10,5] and pg.get_by_role('button',name='Więcej zadań: zamknięte').is_disabled(),V())
    ile('Mniej zadań: otwarte');ile('Więcej zadań: zamknięte')
    T('bez otwartych: do 20 zamkniętych',V()==[20,0],V());pg.get_by_role('button',name='Więcej zadań: otwarte').click();pg.get_by_role('button',name='Więcej zadań: otwarte').click();pg.get_by_role('button',name='Więcej zadań: otwarte').click()
    T('dodanie otwartych zmniejsza zamknięte',V()==[14,3] and pg.get_by_text('Razem: 20 pkt').count()==1,V());shot(pg,'liczby',1);lay(pg,'liczby zadań')
    for i in range(2):pg.get_by_role('button',name='Więcej zadań: otwarte').click()
    T('wracamy do 10 i 5',V()==[10,5],V())
    B(pg,'Dalej').click();shot(pg,'topics');pg.get_by_label('Pokaż szczegóły: Czasy teraźniejsze i przeszłe').click();shot(pg,'subs',1);lay(pg,'działy')
    B(pg,'Odznacz wszystko').click();B(pg,'Dalej').click();T('blokada bez działów',pg.get_by_text('Za mało zadań').is_visible());shot(pg,'za-malo');B(pg,'Wróć i wybierz').click()
    C_(pg,'Past Perfect Continuous').click();B(pg,'Dalej').click();T('jeden czas B2: pyta o otwarte',pg.get_by_text('Potrzeba 5 zadań otwartych').is_visible());B(pg,'Dobierz otwarte').click();pg.get_by_text('Kartkówka gotowa').wait_for()
    q=pg.evaluate('()=>({c:draft.closed.map(q=>[q.sub,q.family]),n:draft.extra})');T('tylko wybrany czas, różne rodziny',{x[0] for x in q['c']}=={'Past Perfect Continuous'} and len({x[1] for x in q['c']})==10)
    shot(pg,'ready');lay(pg,'gotowa');B(pg,'Obejrzyj').click();shot(pg,'view');B(pg,'Klucz').click();shot(pg,'viewkey');pg.go_back()
    B(pg,'Pokaż źródła').click();T('źródła 15',pg.locator('.q .src').count()==15);shot(pg,'src');pg.go_back()
    B(pg,'Drukuj lub zapisz').click();shot(pg,'druk');f,n=dl(pg,lambda:B(pg,'Zapisz kartki').click(),'k.pdf')
    T('PDF kartki',re.fullmatch(r'\d{4}-\d\d-\d\d \d\d-\d\d nr 1 [^/]+\.pdf',n) and re.search(r'Pages:\s+1\n',subprocess.run(['pdfinfo',f],capture_output=True,text=True).stdout) and not subprocess.run(['qpdf','--check',f],capture_output=True).returncode)
    B(pg,'Drukuj lub zapisz').click();f,n=dl(pg,lambda:B(pg,'Zapisz klucz').click(),'kl.pdf');t=subprocess.run(['pdftotext',f,'-'],capture_output=True,text=True).stdout;T('PDF klucza z wzorami','przykładowe poprawne odpowiedzi' in t)
    pg.evaluate("window.print=()=>{window._p=$('print').innerHTML.length};0");B(pg,'Drukuj lub zapisz').click();B(pg,'Drukuj od razu').click();until(pg,'window._p>1000');pg.pdf(path=str(OUT/'print.pdf'),prefer_css_page_size=True,print_background=True);T('wydruk z przeglądarki: 1 strona A4 poziomo',re.search(r'Pages:\s+1\n[\s\S]*841\.\d+ x 59',subprocess.run(['pdfinfo',OUT/'print.pdf'],capture_output=True,text=True).stdout))
    pg.evaluate("$('print').innerHTML=''")
    B(pg,'Wylosuj inne').click();pg.wait_for_timeout(300);B(pg,'Dobierz otwarte').click();pg.wait_for_timeout(200);T('po druku nowy numer',pg.evaluate('draft.num')==2)
    r=pg.evaluate('''()=>{let fam=0,rep=0;const seen=new Set();const save=D.quiz;D.quiz={};const subs=[...new Set(live().map(x=>x.topic+"|"+x.sub))];for(let i=1;i<=40;i++){const Q=compose({n:10,o:0,ex:true,num:i,level:"mix",subs,title:"x",setId:""}),a=[...Q.closed,...Q.open];if(new Set(a.map(q=>q.family)).size<a.length)fam++;a.forEach(q=>{if(seen.has(q.id))rep++;seen.add(q.id)});D.quiz[Q.id]=Q}D.quiz=save;return[fam,rep]}''');T('40 kartkówek: 0 wspólnych rodzin, 0 powtórek',r==[0,0],r)
    r=pg.evaluate('''()=>{let bad=0;const subs=[...new Set(live().map(x=>x.topic+"|"+x.sub))];for(let o=0;o<=5;o++)for(let n=5;n<=maxClosed(o);n++)for(const ex of[true,false])for(let i=0;i<2;i++){const Q=compose({n,o,ex,num:1+i,level:"mix",subs,title:"x",setId:""});for(const v of[0,1]){const P=payloadOf(Q,v);if(layoutOf(P).end>279.4||!same(decode(encode(P)),P))bad++}}return bad}''');T('wszystkie liczby zadań: mieszczą się, kod odwracalny',r==0,r)
    pg.evaluate('PR=null;go("topics")');B(pg,'Podręczniki').click();T('lista podręczników',B(pg,'Oxford matura podstawowa').is_visible() and B(pg,'Oxford matura rozszerzona').is_visible());shot(pg,'ksiazki',1);lay(pg,'podręczniki')
    B(pg,'Oxford matura podstawowa').click();C_(pg,'Unit 1 ').click();T('unity podręcznika',pg.evaluate("PR.book==='PP'&&PR.level==='B1'&&PR.subs.includes('PP01|Słownictwo')"));shot(pg,'unity',1);lay(pg,'unity')
    B(pg,'Inny podręcznik').click();B(pg,'Oxford matura podstawowa').click();T('ten sam podręcznik: wybór zostaje',pg.evaluate("PR.subs.length>0"))
    B(pg,'Inny podręcznik').click();B(pg,'Oxford matura rozszerzona').click();T('inny podręcznik: czysty wybór',pg.evaluate("PR.book==='PR'&&PR.level==='B2'&&PR.subs.length===0"))
    B(pg,'Gramatyka',True).click();T('powrót do gramatyki',pg.evaluate("PR.book===''&&!PR.pick") and pg.get_by_text('Co ma być na kartkówce?').is_visible())
    # --- baza i import
    pg.evaluate('go("home")');B(pg,'Baza zadań').click();shot(pg,'base');lay(pg,'baza');B(pg,'Dodaj zadanie').click();B(pg,'Zapisz zadanie').click();T('walidacja pustego',pg.locator('.warn.err').is_visible());shot(pg,'qedit',1);lay(pg,'edytor')
    pg.get_by_label('Pytanie').fill('My gran ___ zzjam every autumn.');pg.get_by_label('Poprawna odpowiedź').fill('makes');pg.get_by_label('Błędna odpowiedź 1').fill('make');pg.get_by_label('Błędna odpowiedź 2').fill('making');B(pg,'Zapisz zadanie').click();T('dodane zadanie',pg.evaluate('Object.keys(D.own).length')==1)
    qid=pg.evaluate("live().find(q=>!q.open).id");pg.get_by_label('Szukaj').fill(pg.evaluate("id=>allQ().get(id).q.replace('___','')",qid)[:12]);pg.wait_for_timeout(500);pg.evaluate("id=>go('qedit',{id})",qid);pg.get_by_label('Pytanie').fill('Qwerty is ___ keyboard.');B(pg,'Zapisz zadanie').click();T('edycja zadania z bazy',pg.evaluate("id=>allQ().get(id).q",qid)=='Qwerty is ___ keyboard.')
    pg.get_by_label('Szukaj').fill('Qwerty');pg.wait_for_timeout(500);B(pg,'Usuń').click();T('usunięte',pg.evaluate("isHid",qid) if False else pg.evaluate("id=>isHid(id)",qid));pg.get_by_label('Pokaż').select_option('h');B(pg,'Przywróć').click();T('przywrócone',not pg.evaluate("id=>isHid(id)",qid));pg.get_by_label('Pokaż').select_option('');pg.get_by_label('Szukaj').fill('');pg.wait_for_timeout(500)
    B(pg,'Dodaj wiele').click();f,n=dl(pg,lambda:B(pg,'Pobierz wzór').click(),'wzor.xlsx');wb=openpyxl.load_workbook(f);ws=wb['Zadania'];T('wzór otwiera się w Excelu (openpyxl)',wb.sheetnames==['Instrukcja','Zadania','Przykłady','Działy'] and ws['A1'].value=='Pytanie' and ws['F1'].value=='Poddział' and ws.max_row==1 and len(ws.data_validations.dataValidation)==3 and wb['Działy'].max_row>20)
    for row in wb['Przykłady'].iter_rows(min_row=2,values_only=True):ws.append(row)
    wb.save(OUT/'w.xlsx');files(pg,lambda:B(pg,'Otwórz plik').click(),OUT/'w.xlsx');pg.wait_for_selector('#imres');T('wypełniony wzór wczytuje się bez błędów',pg.evaluate('IM.res.length===7&&!IM.res.some(r=>r.err.length)'),pg.evaluate('IM.res.map(r=>r.err)'))
    wb=openpyxl.Workbook();s=wb.active
    for row in(['Pytanie','Poprawna odpowiedź','Błędna 1','Błędna 2','Dział','Poziom'],['Zażółć ___ gęślą jaźń.','cat','dog','cow','Przyimki','B1'],['I ___ tea.','drink','drinks','','Przyimki','B2'],['She ___ (śpiewać) now.','is singing',None,None,'Present Continuous','B2'],['I ___ zzmilk.','like','likes','liking','Nowy dział','C1'],['Zażółć ___ gęślą jaźń.','cat','dog','cow','Przyimki','B1'],['My gran ___ zzjam every autumn.','makes','make','making','',''],['I have ___ zzapples.',3,4,5,'Nowy dział','B1']):s.append(row)
    wb.save(OUT/'i.xlsx');files(pg,lambda:B(pg,'Otwórz plik').click(),OUT/'i.xlsx');pg.get_by_text('i.xlsx').wait_for();r=pg.evaluate("IM.res.map(r=>[r.row,r.err.length,r.dup,r.q.topic,r.q.sub,r.q.open])");T('xlsx: 3 dobre, 2 błędy, 2 powtórki',[bool(x[1]) for x in r]==[0,1,0,1,0,0,0] and [x[2] for x in r]==[False]*4+[True,True,False] and r[2][3:]==['present and past tenses','Present Continuous',True],r);shot(pg,'import',1);lay(pg,'import')
    r=pg.evaluate('''()=>{const f=rows=>rowsToQuestions(rows,{topic:"present and past tenses",sub:"",level:"B1"},resolveTopic,[]).map(x=>[x.err.length,x.q.topic,x.q.sub,x.q.level]);return[f([["A ___ zz.","a","b","c","Przyimki","czas","B2"]]),f([["A ___ zz.","a","b","c","Przyimki","B2","","","czas"]]),f([["A ___ zz.","a","b","c","","czas"]])]}''');T('wklejanie bez nagłówka: nowa i stara kolejność, sam poddział',r==[[[0,'prepositions','time','B2']]]*2+[[[0,'prepositions','time','B1']]],r)
    n0=pg.evaluate('Object.keys(D.own).length');B(pg,'Dodaj 3 zadania').click();T('import zapisany',pg.evaluate("Object.keys(JSON.parse(localStorage['kk2-own'])).length")==n0+3)
    B(pg,'Dodaj wiele').click();pg.get_by_label('Miejsce na wklejone').fill('We ___ zzhappy.\tare\tis\tam\n"He said ""hi"" and ___."\tleft\tleave\tleaving\nHe ___ (GO) out.\twent; has gone\n\t\t\t\nBad ___ row\tx\tx\ty\n');B(pg,'Sprawdź wklejone').click();r=pg.evaluate("IM.res.map(r=>[r.err.length,r.q.q,r.q.answers])");T('wklejanie z Excela',len(r)==4 and [bool(x[0]) for x in r]==[0,0,0,1] and r[1][1]=='He said "hi" and ___.' and r[2][2]==['went','has gone'],r);pg.go_back()
    (OUT/'c.csv').write_bytes('pytanie;poprawna;błędna 1;błędna 2\r\nMój ___ żółw;a;b;c\r\n'.encode('cp1250'));B(pg,'Dodaj wiele').click();files(pg,lambda:B(pg,'Otwórz plik').click(),OUT/'c.csv');until(pg,"IM.name==='c.csv'&&!!IM.res");T('csv windows-1250',pg.evaluate('IM.res[0].q.q')=='Mój ___ żółw' and not pg.evaluate('IM.res[0].err.length'));(OUT/'z.xlsx').write_bytes(b'PK\x03\x04zepsute');files(pg,lambda:B(pg,'Otwórz plik').click(),OUT/'z.xlsx');pg.get_by_text('Nie udało się otworzyć pliku').wait_for();T('zepsuty xlsx: komunikat',True);B(pg,'Rozumiem').click()
    # --- usuwanie zadań wczytanych razem
    pg.evaluate('go("base")');n=pg.evaluate('myFiles().map(g=>g.ids.length)');T('wczytane z Excela: jeden plik z nazwą',n==[4] and pg.evaluate('myFiles()[0].name')=='i',n) # 3 nowe i 1, które już było w bazie;shot(pg,'importy',1)
    B(pg,'Usuń plik').click();shot(pg,'importy-pytanie');B(pg,'Nie, zostaw').click();T('rezygnacja: nic nie ginie',pg.evaluate('myFiles().length')==1)
    B(pg,'Usuń plik').click();B(pg,'Tak, usuń').click();T('plik usunięty',pg.evaluate('myFiles().length===0&&Object.keys(D.own).filter(id=>isHid(id)).length===3'));B(pg,'Cofnij').click();T('plik przywrócony',pg.evaluate('myFiles()[0].ids.length')==4)
    pg.evaluate('const t=Date.now();D.files={};for(const q of Object.values(D.own))if(q.imp){delete q.imp;delete q.impName}');T('starszy import (bez nazwy) też jest plikiem',pg.evaluate('myFiles().map(g=>g.ids.length)')==[3])
    # --- własny zestaw
    pg.evaluate('PR=null;go("prep")');B(pg,'Utwórz własny').click();pg.get_by_label('Nazwa zestawu').fill('Przed maturą')
    for i in range(0,28,3):pg.locator('.opt').nth(i).click()
    shot(pg,'setedit');lay(pg,'zestaw');B(pg,'Zapisz zestaw').click();T('zestaw wybrany w przygotowaniu',pg.evaluate('PR.setId!==""&&PR.n>=5'));B(pg,'Dalej').click();pg.get_by_text('Kartkówka gotowa').wait_for();T('kartka z zestawu',pg.evaluate('draft.closed.every(q=>Object.values(D.sets)[0].ids.includes(q.id))'))
    r=pg.evaluate('''()=>{const Q=quizzes().find(q=>q.num===1),a=toSVG(onePen(Q,0)),k=payloadOf(Q,0).key;for(const c of Q.closed)saveQ({...allQ().get(c.id),q:"Changed ___.",correct:"zz"});loadAll();QC=null;const Z=quizzes().find(q=>q.num===1);const r=toSVG(onePen(Z,0))===a&&same(payloadOf(Z,0).key,k);for(const c of Q.closed)delete D.own[c.id];put("own",D.own);QC=null;return r}''');T('stara kartka bez zmian po edycji bazy',r)
    # --- usuwanie zestawu z listy
    pg.evaluate('PR=null;go("prep")');X=lambda:pg.get_by_role('button',name='Usuń zestaw Przed maturą');shot(pg,'zestawy',1);lay(pg,'lista zestawów')
    pg.get_by_role('radio',name='Mój zestaw').click();n0=pg.evaluate('quizzes().length');X().click();shot(pg,'zestaw-pytanie');B(pg,'Nie, zostaw').click();T('rezygnacja: zestaw jest',pg.evaluate('Object.keys(D.sets).length')==1)
    X().click();B(pg,'Tak, usuń').click();T('zestaw usunięty, wybór wraca do działów',pg.evaluate("Object.keys(D.sets).length===0&&PR.setId===''&&localStorage['kk2-sets']==='{}'") and pg.evaluate('quizzes().length')==n0);B(pg,'Cofnij').click();T('zestaw przywrócony',pg.evaluate('Object.keys(D.sets).length')==1)
    pg.get_by_role('radio',name='Mój zestaw').click();B(pg,'Zmień ten zestaw').click();B(pg,'Usuń ten zestaw').click();B(pg,'Tak, usuń').click();pg.wait_for_timeout(200);T('usunięcie z ekranu zestawu',pg.evaluate("cur.name==='prep'&&!Object.keys(D.sets).length"))
    # --- skan ze zdjęcia na telefonie, który nie zna testu
    info=pg.evaluate(COMPOSE,[10,5,True,7,'B2']);pg.evaluate('keepQuiz(_Q)');im=rasters(pg)
    ph=br.new_context(**PH);t=newpage(ph);B(t,'Skanuj').click();shot(t,'scan');lay(t,'skan');t.fill('#nn','2 TI – czasy');B(t,'Zacznij').click();t.get_by_text(re.compile('Nie udało się włączyć|Brak zgody|niedostępny')).wait_for();T('brak kamery: komunikat',True);shot(t,'cam-brak')
    def scan(v,num,edit=None,open_=True,full=True):
        a=im[v].copy();r=fill(a,info[v],rnd,num,open_)
        while full and -1 in r[1]:a=im[v].copy();r=fill(a,info[v],rnd,num,open_)
        if edit:edit(a,r)
        cv2.imwrite(str(OUT/'ph.jpg'),photo(a,rnd,1500,2000,hard=.7));files(t,lambda:B(t,'Z galerii').click(),OUT/'ph.jpg');return r
    def settle(r,keep=()): # rozstrzygnij ewentualne ostrożne flagi zgodnie z prawdą
        for i in t.evaluate('pend.marks'):
            if i not in keep:t.get_by_role('group',name=f'Odpowiedź w zadaniu {i+1}',exact=True).get_by_role('button',name='ABC'[r[1][i]],exact=True).click()
        for i,x in enumerate(t.evaluate('pend.open')):
            if x is None and r[2][i] is not None:t.get_by_role('group',name=f'Punkty za zadanie {11+i}').get_by_role('button',name=PTS[int(r[2][i]*2)],exact=True).click()
    PTS=["0","0,5","1","1,5","2"];rec=t.get_by_text('Karta odczytana').first;S="Object.values(D.ses)[0].res"
    def nopts(a,r,i=4): # punkty za ostatnie zadanie nie zamalowane: kartka musi od razu trafić do nauczyciela
        k=a.shape[1]/210;y=info[0]['orows'][i];cv2.rectangle(a,(int(150*k),int((y-3)*k)),(int(195*k),int((y+3)*k)),(255,255,255),-1)
        for m in range(5):cv2.circle(a,(int((154.5+9.2*m)*k),int(y*k)),int(2.6*k),(70,70,70),max(1,int(.35*k)),cv2.LINE_AA)
        r[2][i]=None;blob(a,DIG(9),49.3,k,rnd) # dwa numery: od razu ekran sprawdzania
    r=scan(0,14,nopts);rec.wait_for(timeout=15000);pts=t.evaluate('pend.open');T('punkty otwarte wstępnie z kartki, bez błędów',all(x is None or x==y for x,y in zip(pts,r[2])),pts);shot(t,'review',1);lay(t,'punkty');settle(r);t.get_by_role('group',name='Punkty za zadanie 15').get_by_role('button',name='1',exact=True).click();r[2][4]=1;t.get_by_label('Numer z dziennika').fill('14');t.wait_for_timeout(700);B(t,'Zatwierdź').click();t.get_by_text('Wynik zapisany').wait_for();T('po zapisie od razu aparat',t.evaluate('cur.name')=='camera');shot(t,'po-zapisie');lay(t,'po zapisie');exp=sum(x==y for x,y in zip(r[1],info[0]['p']['key']))+sum(r[2]);T('wynik bez znajomości testu',t.evaluate(f"score({S}[14]).pts")==exp,exp);B(t,'Wynik zapisany').click();shot(t,'result',1);lay(t,'wynik')
    B(t,'Skanuj następną').click();r=scan(1,5,None,False);rec.wait_for(timeout=15000);T('brak punktów: trzeba ustawić',B(t,'Zostało do ustawienia: ').is_disabled());shot(t,'review-puste')
    for i in range(5):t.get_by_role('group',name=f'Punkty za zadanie {11+i}').get_by_role('button',name='1,5',exact=True).click()
    settle(r);B(t,'Zatwierdź').click();t.get_by_text('Wynik zapisany: nr 5,').wait_for();T('punkty ręczne 7,5',t.evaluate(f"score({S}[5]).o")==7.5)
    def dbl(a,r):
        k=a.shape[1]/210;[blob(a,100+j*33.2,info[0]['rows'][3],k,rnd) for j in(0,1,2)];blob(a,DIG(2),49.3,k,rnd);blob(a,DIG(8),49.3,k,rnd);cv2.rectangle(a,(int(97*k),int((info[0]['rows'][5]-3)*k)),(int(178*k),int((info[0]['rows'][5]+3)*k)),(255,255,255),-1)
        for j in range(3):cv2.circle(a,(int((100+j*33.2)*k),int(info[0]['rows'][5]*k)),int(2.6*k),(70,70,70),max(1,int(.35*k)),cv2.LINE_AA)
    r=scan(0,8,dbl);t.get_by_text('sprawdź wątpliwe').wait_for(timeout=15000);T('trzy kółka i dwa numery: nic nie zgadnięte',t.evaluate('pend.number===0&&pend.answers[3]===null&&pend.marks.includes(3)&&pend.blanks.includes(5)'));T('wycinki kartki widoczne',t.locator('img.cr').count()>=2);T('zapis zablokowany do decyzji',B(t,'Zostało do ustawienia').is_disabled());shot(t,'watpliwe',1);lay(t,'wątpliwe')
    t.get_by_label('Numer z dziennika').fill('14');t.wait_for_timeout(700);t.get_by_role('group',name='Odpowiedź w zadaniu 4',exact=True).get_by_role('button',name='B',exact=True).click();settle(r,(3,));B(t,'Zatwierdź').click();T('nadpisanie pyta',t.get_by_text('Uczeń nr 14 ma już wynik').is_visible());shot(t,'nadpis');B(t,'Zmień numer').click();t.get_by_label('Numer z dziennika').fill('8');t.wait_for_timeout(700);B(t,'Zatwierdź').click();t.get_by_text('Wynik zapisany: nr 8,').wait_for()
    B(t,'Wynik zapisany').click();B(t,'Popraw numer').click();shot(t,'edit');lay(t,'poprawianie');t.get_by_role('button',name='Większy numer').click();t.get_by_role('group',name='Wersja').get_by_role('button',name='B',exact=True).click();B(t,'Zapisz:').click();t.wait_for_timeout(200);T('ręczna zmiana numeru i wersji',t.evaluate(f"!{S}[8]&&{S}[9].p.ver===1"))
    B(t,'Skanuj następną').click();t.wait_for_timeout(200);cv2.imwrite(str(OUT/'ciemne.jpg'),np.full((1600,1200,3),25,np.uint8));files(t,lambda:B(t,'Z galerii').click(),OUT/'ciemne.jpg');t.get_by_text('Zdjęcie jest za ciemne').wait_for(timeout=20000);T('za ciemno: konkretna wskazówka',True);shot(t,'ciemno');B(t,'Pokaż, co mogę').click();shot(t,'pomoc-skan',1);lay(t,'pomoc');B(t,'Spróbuj jeszcze raz').click()
    # --- wątpliwa kartka z pewnym numerem czeka na koniec, czysta zapisuje się sama
    t.wait_for_timeout(200)
    def two(a,r):
        k=a.shape[1]/210;y=info[0]['rows'][2];[blob(a,100+j*33.2,y,k,rnd) for j in(0,1,2)]
    r2=scan(0,23,two);t.get_by_text('odłożona do sprawdzenia').wait_for(timeout=15000);T('wątpliwa kartka odłożona, aparat działa dalej',t.evaluate(f"cur.name==='camera'&&!{S}[23]&&Object.values(D.ses)[0].todo.length===1"));shot(t,'odlozona');lay(t,'odłożona')
    r3=scan(0,24);t.get_by_text('Wynik zapisany: nr 24,').wait_for(timeout=15000);T('czysta kartka z punktami zapisana bez pytania',t.evaluate(f"{S}[24].open.every(x=>x!==null)&&score({S}[24]).o")==sum(r3[2]))
    T('kopia zapasowa bez odłożonych',t.evaluate("JSON.stringify(D,(k,v)=>k==='todo'?undefined:v).includes('todo')")==False)
    B(t,'Zakończ i sprawdź (1)').click();t.get_by_text('Sprawdzanie odłożonych').wait_for();shot(t,'sprawdzanie',1);lay(t,'sprawdzanie');T('wycinek odłożonej kartki zachowany',t.locator('img.cr').count()>=1)
    B(t,'Sprawdzę później').click();t.get_by_text('Do sprawdzenia: 1.').wait_for();T('odłożona widoczna na liście',True);lay(t,'lista z odłożoną');t.reload();t.wait_for_selector('#app .btn');T('odłożona przetrwała zamknięcie',t.evaluate("Object.values(D.ses)[0].todo.length")==1)
    t.evaluate('go("session",{id:Object.keys(D.ses)[0]})');B(t,'Sprawdź odłożone').click();t.get_by_role('group',name='Odpowiedź w zadaniu 3',exact=True).get_by_role('button',name='A',exact=True).click();settle(r2,(2,));B(t,'Zatwierdź').click();t.get_by_text('Wszystkie kartki sprawdzone').wait_for();T('odłożona zapisana po sprawdzeniu',t.evaluate(f"{S}[23].answers[2]===0&&!Object.values(D.ses)[0].todo.length&&cur.name==='session'"))
    t.evaluate(f"const s=Object.values(D.ses)[0];delete s.res[23];delete s.res[24];saveSes(s);sid=s.id;go('camera')");t.get_by_text(re.compile('Nie udało się włączyć|Brak zgody|niedostępny')).wait_for()
    def ruin(a,r):
        k=a.shape[1]/210;z=lambda c:c+rnd.uniform(-2.6,2.6)
        for s in range(4):
            for j in range(3):cv2.polylines(a,[np.array([[(21+168*i/90)*k,z(10)*k] if s==0 else [z(200)*k,(21+255*i/90)*k] if s==1 else [(21+168*i/90)*k,z(287)*k] if s==2 else [z(10)*k,(21+255*i/90)*k] for i in range(91)],np.int32)],False,(40,40,40),int(1*k))
    r=scan(0,21,ruin);t.get_by_text('Nie rozpoznałem kartki').wait_for(timeout=20000);B(t,'Pokaż, co mogę').click();B(t,'Ramka zniszczona').click();shot(t,'manual');lay(t,'ręczny wybór');B(t,'Skanuj ten test').click();files(t,lambda:B(t,'Z galerii').click(),OUT/'ph.jpg');rec.wait_for(timeout=15000);a=t.evaluate('pend.answers');T('zniszczona ramka + ręczny wybór: odpowiedzi',all(x==y or x is None for x,y in zip(a,r[1])) and a.count(None)<4 and t.evaluate('pend.number') in(0,21) and t.evaluate('pend.nd'),a);settle(r);t.get_by_label('Numer z dziennika').fill('21');t.wait_for_timeout(700);B(t,'Zatwierdź').click();t.get_by_text('Wynik zapisany: nr 21,').wait_for();B(t,'Zakończ').click();shot(t,'session',1);lay(t,'lista')
    f,n=dl(t,lambda:B(t,'Zapisz do Excela').click(),'w.csv');c=list(csv.reader(open(f,encoding='utf-8-sig'),delimiter=';'));T('CSV',len(c)==5 and c[0][0]=='Nr' and [x[0] for x in c[1:]]==['5','9','14','21'],n);f,n=dl(t,lambda:B(t,'Zapisz PDF').click(),'w.pdf');T('PDF wyników','2 TI – czasy' in subprocess.run(['pdftotext',f,'-'],capture_output=True,text=True).stdout)
    B(t,'Uczeń nr 9').click();B(t,'Usuń ten wynik').click();shot(t,'usun');B(t,'Tak, usuń').click();t.wait_for_timeout(300);T('usunięty',t.evaluate(f"!{S}[9]"));B(t,'Cofnij').click();T('cofnięte',t.evaluate(f"!!{S}[9]"));B(t,'Usuń listę').click();B(t,'Tak, do kosza').click();t.wait_for_timeout(300);B(t,'Cofnij').click();T('lista przywrócona',t.evaluate("Object.keys(JSON.parse(localStorage['kk2-ses:'+Object.keys(D.ses)[0]]).res).length")==4)
    # --- ustawienia, dźwięk, kopia
    t.evaluate('go("home")');t.evaluate('go("settings")');t.evaluate("window._v=[];navigator.vibrate=x=>{_v.push(x);return true};0");shot(t,'settings',1);lay(t,'ustawienia')
    R_(t,'uWu').click();T('uWu wybrane',t.evaluate('D.set.tone')=='uwu');R_(t,'Bicie serca').click();T('wzór wibracji',t.evaluate('_v.length')==1)
    a=t.evaluate('''async()=>{const o={};for(const n in TONES){const c=new OfflineAudioContext(1,44100*1.3,44100),g=c.createGain();g.connect(c.destination);const d=synth(c,g,n,0);const b=(await c.startRendering()).getChannelData(0);let m=0,e=0;for(const x of b){m=Math.max(m,Math.abs(x));e+=x*x}o[n]=[+m.toFixed(2),+Math.sqrt(e/b.length).toFixed(3),d];if(n==="uwu")window._u=Array.from(b)}return o}''');T('dźwięki słyszalne, bez przesteru',all(.1<v[0]<=1.1 for v in a.values()),a);np.save(OUT/'uwu.npy',np.array(t.evaluate('_u'),np.float32))
    t.get_by_label('Podnieś próg oceny 2').click();T('próg 41',t.evaluate('D.set.grades[0]')==41);dl(t,lambda:B(t,'Zapisz kopię').click(),'kopia.json');dl(pg,lambda:(pg.evaluate('go("settings")'),B(pg,'Zapisz kopię').click()),'kopia-pc.json')
    c3=br.new_context(**PH);z=newpage(c3);z.evaluate('go("settings")')
    for f in('kopia.json','kopia-pc.json'):files(z,lambda:B(z,'Wczytaj kopię').click(),OUT/f);z.get_by_role('button',name='Wczytaj razem z').click();z.wait_for_timeout(300)
    r=z.evaluate("[Object.keys(D.ses).length,Object.keys(Object.values(D.ses)[0].res).length,Object.keys(D.own).length,Object.keys(D.quiz).length]");T('kopia przeniesiona i scalona',r==[1,4,pg.evaluate('Object.keys(D.own).length'),pg.evaluate('Object.keys(D.quiz).length')],r)
    (OUT/'zla.json').write_text('{"app":"atlas","v":1,"data":{"own":{"x":{"q":"<img src=x onerror=alert(1)>"}},"hid":{},"sets":{},"quiz":{},"ses":{},"set":{}}}');files(z,lambda:B(z,'Wczytaj kopię').click(),OUT/'zla.json');z.get_by_text('To nie jest poprawna kopia').wait_for();T('zła kopia odrzucona',True);B(z,'Rozumiem').click();z.reload();z.wait_for_selector('#app .btn');T('dane po ponownym otwarciu',z.evaluate('Object.keys(D.ses).length')==1);z.evaluate('go("session",{id:Object.keys(D.ses)[0]})');z.get_by_role('button',name='Uczeń nr 14').click();z.get_by_text('Szczegóły błędów').click();shot(z,'wynik-znany',1)
    z.evaluate("Storage.prototype.setItem=()=>{throw new DOMException('x','QuotaExceededError')};0");z.evaluate('D.set.text=2;saveSet()');T('pełna pamięć: widoczny alarm',z.locator('#alarm').is_visible());z.evaluate('$("alarm").hidden=true;applyText()')
    for s in('home','prep','topics','settings','base','help'):z.evaluate('s=>go(s)',s);lay(z,'A++ '+s);shot(z,'xx-'+s,s!='home')
    # --- PWA: hasło, offline
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k):super().__init__(*a,directory=str(DIST/'pwa'),**k)
        def log_message(s,*a):pass
    srv=http.server.ThreadingHTTPServer(('localhost',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();U=f'http://localhost:{srv.server_port}/'
    w=br.new_context(**PH);g=newpage(w,U);T('PWA prosi o hasło',g.get_by_text('Wpisz hasło do bazy').is_visible());shot(g,'haslo');lay(g,'hasło');g.fill('#pw','zle haslo tu');B(g,'Otwórz').click();g.get_by_text('To hasło nie pasuje').wait_for();T('złe hasło: jasny komunikat',True);shot(g,'haslo-zle');C_(g,'Pokaż hasło').click();T('podgląd hasła',g.get_attribute('#pw','type')=='text')
    g.fill('#pw','  '+PASS.replace('-',' ').title()+' ');ms=g.evaluate("async()=>{const t=performance.now();await tryUnlock();return Math.round(performance.now()-t)}");T('hasło (spacje, wielkie litery) otwiera bazę',g.evaluate('live().length')>2900,f'{ms} ms');T('hasła nie ma w pamięci urządzenia',PASS not in g.evaluate('JSON.stringify(localStorage)'))
    g.evaluate('navigator.serviceWorker.ready.then(r=>new Promise(f=>{const k=()=>navigator.serviceWorker.controller?f():setTimeout(k,50);k()}))');inst=w.new_cdp_session(g).send('Page.getInstallabilityErrors')['installabilityErrors'];T('PWA instalowalna',[e for e in inst if e['errorId']!='in-incognito']==[],inst or '')
    srv.shutdown();srv.server_close();w.set_offline(True);g.goto(U);g.wait_for_selector('#app .btn');T('PWA offline, bez ponownego hasła',g.get_by_text('Przygotuj kartkówkę').is_visible() and g.evaluate('live().length')>2900);B(g,'Przygotuj').click();B(g,'Dalej').click();B(g,'Dalej').click();g.get_by_text('Kartkówka gotowa').wait_for();T('PWA offline układa kartkówkę',True)
    v=g.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd");cd=w.new_cdp_session(g);cd.send('Emulation.setCPUThrottlingRate',{'rate':4});g.goto(U);g.wait_for_selector('.act');print('   start aplikacji przy 4x wolniejszym procesorze: %.0f ms do ekranu głównego'%g.evaluate('performance.now()'));br.close()
T('brak błędów strony i ruchu w sieci',not errs,errs[:8] or '');print(f'\n{len(ok)} OK, {len(bad)} błędów:',bad);sys.exit(bool(bad))
