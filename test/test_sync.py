"""Synchronizacja dwóch urządzeń przez lokalny serwer (server/, `npm run dev -- --port 8787`).
Przed testem: ATLAS_PASS=… ATLAS_SYNC_URL=http://127.0.0.1:8787 python3 build.py"""
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[]
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c else '',flush=True)
B=lambda pg,t:pg.get_by_role('button',name=t).first
def until(pg,expr):  # CSP strony blokuje wait_for_function
    for _ in range(150):
        if pg.evaluate(expr):return
        pg.wait_for_timeout(100)
    raise AssertionError('nie doczekano: '+expr)
MAKE='''([topic,num])=>{const subs=[...new Set(live().filter(x=>x.topic===topic).map(x=>x.topic+"|"+x.sub))];const Q=compose({n:10,o:0,ex:true,num,level:"mix",subs,title:DEF.prep.title,setId:"",fill:true});keepQuiz(Q);return Q.id}'''
RES='''([sid,qid,n,good])=>{const Q=D.quiz[qid],p=payloadOf(Q,0),a=p.key.map((k,i)=>i<good?k:(k+1)%3);const s=D.ses[sid]||(D.ses[sid]={id:sid,name:"2b",t:Date.now(),res:{},keys:{}});s.res[n]={number:n,p,answers:a,open:[],t:Date.now()};saveSes(s)}'''
def run(pg):
    until(pg,'!syBusy');return pg.evaluate('syRun()')
def both(a,b):run(a);run(b);run(a)
STATE='JSON.stringify([...syLocal()].map(([k,v])=>[k,syHashes(syParts(syKind(k),v))]).sort())'
with sync_playwright() as p:
    br=p.chromium.launch()
    def device():
        cx=br.new_context(viewport={'width':390,'height':844},locale='pl-PL')
        pg=cx.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(FILE);pg.wait_for_selector('#app .btn');return cx,pg
    ca,a=device();cb,b=device()
    a.evaluate('D.set.seed="alfa";D.set.grades=[30,50,70,85,95];saveSet()');b.evaluate('D.set.seed="beta";saveSet()')
    q1=a.evaluate(MAKE,['passive',1]);a.evaluate(RES,['s1',q1,3,7]);q2=b.evaluate(MAKE,['conditionals',1])
    B(a,'Komputer i telefon').click();B(a,'Pokaż kod').click();a.wait_for_selector('.qr');a.screenshot(path=str(OUT/'s-kod.png'))
    code=a.evaluate('syS.code');shown=a.inner_text('.sycode')
    T('kod 20 znaków w grupach',len(code)==20 and shown.replace('-','')==code,shown)
    B(b,'Komputer i telefon').click();B(b,'Mam już kod').click();b.fill('#sycode','AAAA');B(b,'Połącz').click();T('za krótki kod',b.get_by_text('Kod ma 20').is_visible())
    b.fill('#sycode','0'*20);B(b,'Połącz').click();b.get_by_text('Nie ma takiego kodu').wait_for();T('zły kod',not b.evaluate('syLinked()'))
    b.fill('#sycode',shown.lower());B(b,'Połącz').click();b.get_by_text('To urządzenie jest połączone').wait_for();b.screenshot(path=str(OUT/'s-polaczone.png'))
    both(a,b)
    T('po połączeniu oba mają to samo',a.evaluate(STATE)==b.evaluate(STATE))
    T('kartkówki z obu urządzeń',sorted(a.evaluate('Object.keys(D.quiz)'))==sorted([q1,q2])==sorted(b.evaluate('Object.keys(D.quiz)')))
    T('ustawienia z pierwszego urządzenia',b.evaluate('[D.set.seed,D.set.grades[0]]')==['alfa',30])
    T('wynik przeszedł i jest poprawny',b.evaluate('score(D.ses.s1.res[3]).pts')==7 and b.evaluate('validBackup(JSON.parse(JSON.stringify({app:"atlas",v:1,data:D})))'))
    a.evaluate("""()=>{D.own.f1={id:"f1",family:"f1",q:"Sync ___ file.",correct:"a",wrong:["b","c"],topic:"passive",sub:"",level:"B1",open:false,t:5,imp:5,impName:"s.xlsx",only:true};put("own",D.own);QC=null;saveFile("5",{name:"Mój plik",cover:"data:image/jpeg;base64,AAAA",ids:[]})}""");both(a,b)
    T('plik z okładką przechodzi na drugie urządzenie',b.evaluate('myFiles().map(f=>[f.name,f.cover.slice(-4),f.ids.length,D.own.f1.only])')==[['Mój plik','AAAA',1,True]])
    a.evaluate('delete D.files["5"];put("files",D.files);hide(["f1"],true)');both(a,b);T('usunięcie pliku też przechodzi',b.evaluate('myFiles().length')==0 and b.evaluate('!D.files["5"]'))
    # serwer widzi tylko szyfr
    raw=a.evaluate('(async()=>{const K=await syKeys(syS.code);return JSON.stringify(await syApi(K,"GET","/items?since=0"))})()')
    T('na serwerze nic jawnego',not any(w in raw for w in ('quiz:','poprawa','alfa','passive','Present','grades',code)))
    # zmiany bez internetu na obu
    ca.set_offline(True);cb.set_offline(True)
    a.evaluate(RES,['s1',q1,5,9]);b.evaluate(RES,['s1',q1,8,4]);a.evaluate('delete D.ses.s1.res[3];saveSes(D.ses.s1)');b.evaluate('D.ses.s1.name="2b poprawa";saveSes(D.ses.s1)')
    a.evaluate('D.sets.z={id:"z",name:"Zestaw",ids:[],t:1};put("sets",D.sets)')
    T('bez internetu nie wysyła',run(a) is False)
    ca.set_offline(False);cb.set_offline(False);both(a,b)
    for n,d in (('A',a),('B',b)):
        T(n+': wyniki z obu, usunięty zniknął',d.evaluate('[Object.keys(D.ses.s1.res),D.ses.s1.name]')==[['5','8'],'2b poprawa'],d.evaluate('Object.keys(D.ses.s1.res)'))
        T(n+': zestaw jest',d.evaluate('!!D.sets.z'))
    a.evaluate('delete D.sets.z;put("sets",D.sets)');both(a,b);T('usunięcie zestawu dochodzi',not b.evaluate('!!D.sets.z'))
    # ten sam uczeń, dwa różne wyniki
    a.evaluate(RES,['s1',q1,9,10]);b.evaluate(RES,['s1',q1,9,2]);both(a,b)
    got=a.evaluate('[score(D.ses.s1.res[9]).pts,Object.values(D.ses.s1.clash||{}).map(c=>score(c.other).pts)]')
    T('sprzeczne wyniki: nowszy zostaje, drugi zapamiętany',got==[2,[10]],got)
    T('sprzeczność widać na obu',b.evaluate('Object.keys(D.ses.s1.clash||{}).length')==1)
    b.evaluate('go("session",{id:"s1"})');b.screenshot(path=str(OUT/'s-sprzecznosc.png'));B(b,'Weź drugi').click();both(b,a)
    T('wybór drugiego dochodzi, ostrzeżenie znika',a.evaluate('[score(D.ses.s1.res[9]).pts,!!D.ses.s1.clash]')==[10,False])
    # kosz i przywracanie
    a.evaluate('setState(D.ses.s1,Date.now())');both(a,b);T('usunięta lista trafia do kosza',b.evaluate('!!D.ses.s1.del'))
    b.evaluate('setState(D.ses.s1)');both(b,a);T('przywrócona wraca',not a.evaluate('!!D.ses.s1.del'))
    b.evaluate('D.set.seed="";saveSet()');both(b,a);T('wyczyszczone ziarno też dochodzi',a.evaluate('D.set.seed')=='')
    # odłożone kartki zostają na swoim telefonie
    b.evaluate('D.ses.s1.todo=[{id:"t"}];saveSes(D.ses.s1)');a.evaluate(RES,['s1',q1,11,1]);both(a,b)
    T('odłożone kartki nietknięte',b.evaluate('D.ses.s1.todo.length')==1 and a.evaluate('!D.ses.s1.todo') and b.evaluate('!!D.ses.s1.res[11]'))
    # utracony wpis na urządzeniu nie kasuje go na drugim
    a.evaluate('localStorage.removeItem("kk2-quiz:"+Object.keys(D.quiz)[0]);delete D.quiz[Object.keys(D.quiz)[0]]');both(a,b)
    T('zgubiona kartkówka nie znika z telefonu',len(b.evaluate('Object.keys(D.quiz)'))==2)
    n0=a.evaluate('syS.cur');both(a,b);T('bez zmian nic nie wysyła',a.evaluate('syS.cur')==n0)
    a.reload();a.wait_for_selector('#app .btn');T('połączenie przetrwa zamknięcie',a.evaluate('syLinked()'));run(a)
    # link z kodu QR
    cc,c=device();c.goto(FILE+'#k='+code)
    c.get_by_text('Połączyć to urządzenie?').wait_for();T('kod znika z adresu','#k=' not in c.url,c.url);B(c,'Tak, połącz').click()
    until(c,'syLinked()&&!!syLast&&!syBusy');T('trzecie urządzenie ma dane',len(c.evaluate('Object.keys(D.quiz)'))==2)
    # odłączenie wszystkich
    a.evaluate('go("sync")');B(a,'Odłącz wszystkie').click();B(a,'Tak, odłącz wszystkie').click();until(a,'!syLinked()&&!syBusy')
    run(b);T('drugie urządzenie dowiaduje się i zachowuje dane',not b.evaluate('syLinked()') and len(b.evaluate('Object.keys(D.quiz)'))==2 and b.get_by_text('Urządzenia odłączone').is_visible())
    T('bez błędów na stronie',not errs,errs)
    br.close()
print(f'{len(ok)}/{len(ok)+len(bad)}');raise SystemExit(bool(bad))
