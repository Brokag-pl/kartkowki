"""Kosz z listami wyników i eksport wszystkich list do Excela, także po aktualizacji ze starych danych."""
import io,json,re,zipfile
import openpyxl
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[]
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c else '',flush=True)
B=lambda pg,t,exact=False:pg.get_by_role('button',name=t,exact=exact).first
PH={'viewport':{'width':390,'height':844},'accept_downloads':True,'locale':'pl-PL','has_touch':True,'is_mobile':True}
# dwie listy tak, jak zapisała je poprzednia wersja aplikacji (bez pól kosza), o nazwach kłopotliwych dla Excela
SEED='''()=>{const subs=[...new Set(live().map(x=>x.topic+"|"+x.sub))],Q=compose({n:10,o:0,ex:true,num:1,level:"mix",subs,title:"x",setId:""}),p=payloadOf(Q,0);
 const res=n=>({number:n,p,answers:p.key.map((k,i)=>i<n?k:-1),open:[],t:1});
 const add=(id,name,t,ns)=>localStorage.setItem("kk2-ses:"+id,JSON.stringify({id,name,t,keys:{},res:Object.fromEntries(ns.map(n=>[n,res(n)]))}));
 add("a","2 TI: czasy / przyimki [poprawa] – bardzo długa nazwa",1000,[3,7]);add("b","3 TE",2000,[5]);add("c","3 te",3000,[]);localStorage.setItem("kk2-set",JSON.stringify({lastSes:"b"}))}'''
def book(pg,name):
    with pg.expect_download() as d:B(pg,'Wszystkie listy do Excela').click()
    p=OUT/name;d.value.save_as(p);assert re.fullmatch(r'wyniki-wszystkie-listy-\d{4}-\d\d-\d\d\.xlsx',d.value.suggested_filename)
    assert zipfile.ZipFile(p).testzip() is None
    return {w.title:[[c for c in r] for r in w.iter_rows(values_only=True)] for w in openpyxl.load_workbook(p).worksheets}
def rows_of(b,name):
    i=next(r for r in b['Spis list'][1:] if r[0]==name);return b[re.search('„(.*)”',i[5]).group(1)]
with sync_playwright() as p:
    br=p.chromium.launch();cx=br.new_context(**PH);pg=cx.new_page();pg.set_default_timeout(9000)
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(FILE);pg.wait_for_selector('#app .btn');pg.evaluate(SEED);pg.reload();pg.wait_for_selector('#app .btn')
    LONG='2 TI: czasy / przyimki [poprawa] – bardzo długa nazwa'
    B(pg,'Wyniki').click();T('stare listy widoczne po aktualizacji',pg.get_by_role('button',name=re.compile('TI|3 TE|3 te')).count()==3);T('bez kosza, gdy pusty',pg.get_by_role('button',name=re.compile('^Kosz')).count()==0)
    b=book(pg,'all1.xlsx');names=list(b)
    T('spis i arkusz na listę',names[0]=='Spis list' and len(names)==4 and len({n.lower() for n in names})==4 and all(len(n)<=31 and not re.search(r'[\[\]:*?/\\]',n) for n in names),names)
    T('liczby jako liczby',rows_of(b,LONG)[1][:2]==[3,1] and rows_of(b,LONG)[1][5]==3 and rows_of(b,LONG)[2][5]==7,rows_of(b,LONG))
    T('pusta lista też w pliku',len(rows_of(b,'3 te'))==1)
    pg.screenshot(path=str(OUT/'k-wyniki.png'))
    pg.get_by_role('button',name=re.compile('TI')).click();B(pg,'Usuń listę').click();B(pg,'Tak, do kosza').click();B(pg,'Kosz (1)').wait_for();T('usunięta trafia do kosza',pg.get_by_role('button',name=re.compile('bardzo długa')).count()==0)
    B(pg,'Cofnij',True).click();B(pg,re.compile('TI')).wait_for();T('cofnij przywraca',True)
    for n in(re.compile('TI'),re.compile('3 TE')):
        pg.get_by_role('button',name=n).first.click();B(pg,'Usuń listę').click();B(pg,'Tak, do kosza').click();pg.get_by_role('button',name=re.compile('^Kosz')).wait_for()
    pg.reload();pg.wait_for_selector('#app .btn');T('kosz przetrwał ponowne otwarcie',B(pg,'Kosz (2)').is_visible())
    B(pg,'Kosz (2)').click();pg.screenshot(path=str(OUT/'k-kosz.png'))
    B(pg,'Przywróć listę 3 TE').click();pg.get_by_text('Lista przywrócona').wait_for()
    B(pg,'Usuń z kosza listę 2 TI').click();pg.screenshot(path=str(OUT/'k-pytanie.png'));B(pg,'Nie, zostaw w koszu').click();T('rezygnacja zostawia w koszu',pg.locator('.box.it').count()==1)
    B(pg,'Usuń z kosza listę 2 TI').click();B(pg,'Tak, usuń z kosza').click();pg.get_by_text('Kosz jest pusty').wait_for();T('usunięta z kosza znika z aplikacji',True)
    B(pg,'Wróć').click();T('przywrócona wróciła',B(pg,re.compile('3 TE')).is_visible());T('brak przycisku kosza',pg.get_by_role('button',name=re.compile('^Kosz')).count()==0)
    b=book(pg,'all2.xlsx');d=b.get('Usunięte listy',[])
    T('usunięta także z kosza zostaje w pliku',[r[0] for r in d[1:]]==[LONG,LONG] and [r[3] for r in d[1:]]==[3,7] and len(b)==4,b.keys())
    pg.evaluate('go("home")');B(pg,'Skanuj').click();T('skanowanie nie proponuje usuniętej',pg.get_by_role('radio',name=re.compile('bardzo długa')).count()==0)
    nowa=pg.get_by_role('radio',name=re.compile('^Nowa lista'));old=pg.get_by_role('radio',name=re.compile('3 TE'))
    T('zaznaczona ostatnia lista',old.is_checked());nowa.click();T('da się wybrać nową listę',nowa.is_checked() and not old.is_checked() and pg.locator('#nn').is_visible())
    old.click();T('i wrócić do starej',old.is_checked() and pg.locator('#nn').count()==0);nowa.click();pg.fill('#nn','4 TB');B(pg,'Zacznij skanować').click()
    T('nowa lista powstaje pod podaną nazwą',pg.evaluate('D.ses[sid].name')=='4 TB' and pg.evaluate('D.set.lastSes===sid&&sid!=="b"'));pg.evaluate('localStorage.removeItem("kk2-ses:"+sid);delete D.ses[sid];go("home")')
    pg.evaluate('go("session",{id:"a"})');T('usuniętej listy nie da się otworzyć',pg.get_by_role('button',name='Skanuj dalej').count()==0)
    # kopia zapasowa: przenosi kosz, przywraca, ale sama nie usuwa
    pg.evaluate('go("settings")')
    with pg.expect_download() as dl:B(pg,'Zapisz kopię do pliku').click()
    k=OUT/'kosz-kopia.json';dl.value.save_as(k)
    def load(q,path):
        q.evaluate('go("settings")')
        with q.expect_file_chooser() as c:B(q,'Wczytaj kopię z pliku').click()
        c.value.set_files(str(path));B(q,'Wczytaj',True).click();q.get_by_text('Kopia wczytana').wait_for()
    cx2=br.new_context(**PH);q=cx2.new_page();q.set_default_timeout(9000);q.goto(FILE);q.wait_for_selector('#app .btn');load(q,k)
    T('nowe urządzenie: stan kosza z kopii',q.evaluate('!!D.ses.a.gone&&!D.ses.b.del&&sess().length===2'))
    act=json.loads(k.read_text())
    for f in('del','gone'):act['data']['ses']['a'].pop(f,None)
    act['data']['ses']['b']['del']=5;k2=OUT/'kosz-kopia2.json';k2.write_text(json.dumps(act))
    load(q,k2);T('kopia przywraca usuniętą, ale nie usuwa istniejącej',q.evaluate('!D.ses.a.del&&!D.ses.a.gone&&!D.ses.b.del'))
    T('bez błędów',not errs,errs);br.close()
print(f'{len(ok)} OK, {len(bad)} błędów');raise SystemExit(1 if bad else 0)
