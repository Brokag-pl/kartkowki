"""Wcześniejsze kartkówki: nazwa z datą i numerem dnia, szukanie, ponowny druk bez zmian, stare zapisy „Test nr”, nazwy plików."""
import re,subprocess
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[]
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c else '',flush=True)
B=lambda pg,t:pg.get_by_role('button',name=t).first
MAKE='''([topic,cls,num,n,o,keep])=>{const subs=[...new Set(live().filter(x=>x.topic===topic).map(x=>x.topic+"|"+x.sub))];const Q=compose({n,o,ex:true,num,level:"mix",subs,cls,title:DEF.prep.title,setId:"",fill:true});if(Q.err)throw Error(JSON.stringify(Q.err));if(keep)keepQuiz(Q);window._Q=Q;return Q.id}'''
with sync_playwright() as p:
    br=p.chromium.launch();cx=br.new_context(viewport={'width':390,'height':844},locale='pl-PL',accept_downloads=True)
    pg=cx.new_page();pg.set_default_timeout(9000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(FILE);pg.wait_for_selector('#app .btn')
    B(pg,'Wcześniejsze kartkówki').click();T('pusta lista z wyjaśnieniem',pg.get_by_text('Nie ma jeszcze żadnej').is_visible())
    a=pg.evaluate(MAKE,['passive','2b',1,10,0,True]);b=pg.evaluate(MAKE,['conditionals','3a',2,10,0,True])
    # zapis sprzed zmiany: bez daty i numeru dnia
    c=pg.evaluate(MAKE,['articles','',17,10,0,False]);pg.evaluate('()=>{const Q=_Q;delete Q.d;delete Q.dn;delete Q.cls;Q.t=new Date(2026,8,3,8,15).getTime();D.quiz[Q.id]=Q;saveQuiz(Q)}')
    d=pg.evaluate('[D.quiz["%s"].d===isoDay(Date.now()),D.quiz["%s"].dn,D.quiz["%s"].dn]'%(a,a,b));T('dzisiejsza data i numery 1, 2',d==[True,1,2],d)
    name=pg.evaluate('quizName(D.quiz["%s"])'%b);T('nazwa: data, nr',bool(re.fullmatch(r'\d\d\.\d\d\.\d{4}, nr 2',name)),name)
    T('nazwa na kartce i w kluczu',pg.evaluate('n=>toSVG(onePen(D.quiz["%s"],0)).includes(n)&&toSVG(keyPens(D.quiz["%s"])[0]).includes(n)'%(b,b),name))
    T('stara kartkówka drukuje się jak dawniej',pg.evaluate('toSVG(onePen(D.quiz["%s"],0)).includes("Test nr 17   |")'%c))
    w=pg.evaluate('(()=>{const Q={...D.quiz["%s"],level:"mix",dn:88,d:"2028-12-28"},pen=onePen(Q,0),k=Math.SQRT1_2,i=pen.it.find(x=>x.t==="t"&&x.s.includes("nr 88"));return[(i.x+tw(i.s,i.z))/k,i.z/k]})()'%b);T('nagłówek mieści się obok numeru ucznia',w[0]<=100 and w[1]>=3.4,w)
    pg.evaluate('go("home")');pg.reload();pg.wait_for_selector('#app .btn');B(pg,'Wcześniejsze kartkówki').click();rows=pg.locator('#oldl .btn');pg.screenshot(path=str(OUT/'a-lista.png'))
    T('trzy pozycje, najnowsze na górze',rows.count()==3 and 'nr 2' in rows.nth(0).inner_text() and 'test nr 17' in rows.nth(2).inner_text(),rows.all_inner_texts())
    def szukaj(q):pg.fill('#oq',q);return rows.all_inner_texts()
    r=szukaj('strona bierna');T('po dziale',len(r)==1 and 'klasa 2b' in r[0],r)
    r=szukaj('3A');T('po klasie',len(r)==1 and 'klasa 3a' in r[0],r)
    r=szukaj('wrzesnia 8:15');T('po miesiącu i godzinie, bez polskich znaków',len(r)==1 and 'test nr 17' in r[0],r)
    r=szukaj('3.09');T('po dacie',len(r)==1,r)
    T('brak wyników',szukaj('zzzz')==[] and pg.get_by_text('Nic nie pasuje').is_visible())
    pg.keyboard.type('q');T('pole szukania nie traci kursora',pg.input_value('#oq')=='zzzzq')
    szukaj('bierna');rows.first.click();pg.screenshot(path=str(OUT/'a-jedna.png'))
    T('ta sama treść po ponownym otwarciu',pg.get_by_text('Klasa: 2b').is_visible())
    before=pg.evaluate('JSON.stringify(D.quiz["%s"])'%a)
    B(pg,'Drukuj lub zapisz').click()
    with pg.expect_download() as dl:B(pg,'Zapisz kartki').click()
    n=dl.value.suggested_filename;T('nazwa pliku: data godzina nr dział',bool(re.fullmatch(r'\d{4}-\d\d-\d\d \d\d-\d\d nr 1 Strona bierna\.pdf',n)),n)
    f=OUT/'a.pdf';dl.value.save_as(f);t=subprocess.run(['pdftotext',f,'-'],capture_output=True,text=True).stdout;T('nazwa w PDF',', nr 1' in t)
    T('ponowny zapis niczego nie zmienia',pg.evaluate('JSON.stringify(D.quiz["%s"])'%a)==before)
    pg.go_back();T('wstecz: lista z tym samym szukaniem',pg.input_value('#oq')=='bierna' and rows.count()==1)
    # przejście klikaniem: klasa z formularza trafia do zapisu, druga kartkówka po druku dostaje nowy numer w ramce
    pg.evaluate('go("home")');B(pg,'Przygotuj kartkówkę').click();pg.fill('#pcls','1c');B(pg,'Dalej').click();B(pg,'Dalej').click()
    pg.wait_for_timeout(300)
    if pg.locator('#dlgs .btn').count():B(pg,'Dobierz otwarte').click()
    pg.get_by_text('Kartkówka gotowa').wait_for();q=pg.evaluate('[draft.cls,draft.dn,draft.num]');T('klasa i kolejny numer',q[:2]==['1c',3] and q[2]==18,q)
    T('kopia zapasowa z nowymi polami jest poprawna',pg.evaluate('validBackup(JSON.parse(JSON.stringify({app:"atlas",v:1,data:D})))'))
    T('zepsuta data w kopii odrzucona',pg.evaluate('(()=>{const o=JSON.parse(JSON.stringify({app:"atlas",v:1,data:D}));o.data.quiz["%s"].d="<b>";return !validBackup(o)})()'%a))
    # wyniki pokazują tę samą nazwę
    pg.evaluate('''()=>{const Q=D.quiz["%s"],p=payloadOf(Q,0);D.ses.x={id:"x",name:"2b",t:1,keys:{},res:{3:{number:3,p,answers:p.key.slice(),open:[],t:1}}};saveSes(D.ses.x);go("result",{sid:"x",n:3})}'''%b)
    T('wynik ucznia: nazwa kartkówki',pg.get_by_text(name+', wersja A').is_visible())
    T('Excel: nazwa w kolumnie Test',pg.evaluate('resultSheets()[1][1][1][1]')==name)
    T('bez błędów na stronie',not errs,errs)
    br.close()
print(f'{len(ok)}/{len(ok)+len(bad)}');raise SystemExit(bool(bad))
