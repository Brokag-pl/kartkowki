"""4 odpowiedzi i wielokrotny wybór w aplikacji: wybór przy układaniu, klucz, skan ze zdjęcia, ręczne poprawianie, kopia, import."""
import csv,random,re,subprocess
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[]
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,'' if c else x,flush=True)
B=lambda pg,t,exact=False:pg.get_by_role('button',name=t,exact=exact).first
with sync_playwright() as p:
    br=p.chromium.launch();cx=br.new_context(viewport={'width':390,'height':844},accept_downloads=True,locale='pl-PL',has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(FILE);pg.wait_for_selector('#app .btn')
    B(pg,'Przygotuj kartkówkę').click();B(pg,'4 odpowiedzi').click();pg.get_by_role('checkbox',name='Wielokrotny wybór').click();pg.screenshot(path=str(OUT/'f-krok1.png'),full_page=True)
    B(pg,'Dalej').click();B(pg,'Zaznacz wszystko').click();B(pg,'Dalej').click();pg.get_by_text('Kartkówka gotowa').wait_for()
    T('opis: 4 odpowiedzi i wielokrotny wybór',pg.get_by_text('4 odpowiedzi do wyboru, po 2 dobre').is_visible())
    T('wybór zapamiętany',pg.evaluate("D.set.prep.k===4&&D.set.prep.m===true"));T('każde zadanie: 2 z 4',pg.evaluate("draft.closed.every(q=>q.also.length===1&&q.wrong.length===2)"))
    B(pg,'Drukuj lub zapisz').click()
    with pg.expect_download() as d:B(pg,'Zapisz klucz').click()
    d.value.save_as(OUT/'f-klucz.pdf');t=subprocess.run(['pdftotext','-layout',OUT/'f-klucz.pdf','-'],capture_output=True,text=True).stdout;T('klucz ma pary liter',len(re.findall(r'\d+\. +[ABCD]{2} ',t))>=10,t[:600])
    B(pg,'Drukuj lub zapisz').click()
    with pg.expect_download() as d:B(pg,'Zapisz kartki').click()
    d.value.save_as(OUT/'f-kartki.pdf')
    pg.evaluate('window._Q=quizzes()[0]');info=pg.evaluate('''()=>[0,1].map(v=>{const p=payloadOf(_Q,v),L=layoutOf(p);return{p,rows:L.rows.map(r=>r.c),orows:L.orows.map(r=>r.by)}})''');ims=rasters(pg)
    rnd=random.Random(4);a=ims[0].copy();k=a.shape[1]/210;key=info[0]['p']['key'];blob(a,DIG(1),39.9,k,rnd);blob(a,DIG(7),49.3,k,rnd)
    ans=list(key);other=lambda m:sum(1<<j for j in rnd.sample(range(4),2)) 
    ans[1]=15^key[1];ans[3]=key[3]&-key[3]   # zadanie 2: obie złe, zadanie 4: tylko jedna zaznaczona
    for y,m in zip(info[0]['rows'],ans):
        for j in range(4):
            if m>>j&1:blob(a,OPTX(j,4),y,k,rnd)
    for y in info[0]['orows']:blob(a,154.5+4*9.2,y,k,rnd)
    cv2.imwrite(str(OUT/'f-scan.jpg'),a)
    pg.evaluate('go("scan")');pg.locator('#nn').fill('test4');B(pg,'Zacznij skanować').click()
    with pg.expect_file_chooser() as c:B(pg,'Z galerii').click()
    c.value.set_files(str(OUT/'f-scan.jpg'));B(pg,'Zakończ i sprawdź').click();pg.get_by_text('Sprawdź: 1 zadanie').wait_for()
    T('jedno kółko zamiast dwóch: pytanie z propozycją',pg.get_by_text('Zaznaczono inną liczbę kółek niż dwa.').is_visible());pg.screenshot(path=str(OUT/'f-review.png'),full_page=True)
    g=pg.get_by_role('group',name='Odpowiedź w zadaniu 4',exact=True);L='ABCD'[[j for j in range(4) if ans[3]>>j&1][0]]
    T('propozycja zaznaczona',g.get_by_role('button',name=L,exact=True).get_attribute('aria-pressed')=='true')
    g.get_by_role('button',name=L,exact=True).click();T('odznaczenie wszystkiego blokuje zapis',pg.get_by_role('button',name='Zostało do ustawienia: 1').is_disabled());g.get_by_role('button',name=L,exact=True).click()
    B(pg,'Zatwierdź').click();pg.get_by_text('Co odczytano').or_(pg.get_by_text('test4').first).first.wait_for();pg.wait_for_timeout(500);S="Object.values(D.ses)[0].res[17]"
    r=pg.evaluate(S);T('zapisane maski',r['answers']==ans and r['p']['k']==4 and r['p']['m']==1,(r['answers'],ans))
    T('punkty tylko za obie dobre',pg.evaluate(f"score({S}).c")==len(key)-2 and pg.evaluate(f"score({S}).wrong")==[2,4])
    pg.evaluate('go("result",{sid:Object.keys(D.ses)[0],n:17})');pg.get_by_text('Co odczytano').wait_for();pg.screenshot(path=str(OUT/'f-result.png'),full_page=True)
    B(pg,'Popraw numer').click();g=pg.get_by_role('group',name='Odpowiedź w zadaniu 2',exact=True)
    for j,l in enumerate('ABCD'):
        if (ans[1]^key[1])>>j&1:g.get_by_role('button',name=l,exact=True).click()
    B(pg,'Zapisz:').click();pg.wait_for_timeout(200);T('poprawka ręczna daje punkt',pg.evaluate(f"score({S}).wrong")==[4])
    with pg.expect_download() as d:pg.evaluate('exportAll()')
    d.value.save_as(OUT/'f-kopia.json');T('kopia przechodzi kontrolę',pg.evaluate('o=>validBackup(o)',__import__('json').loads((OUT/'f-kopia.json').read_text())))
    r=pg.evaluate('''()=>{const rows=[["Pytanie","Poprawna odpowiedź","Błędna 1","Błędna 2","Dział","Błędna 3"],["A ___ zz.","a; b","c","d","Przyimki",""],["B ___ zz.","a","b","c","Przyimki","d"],["C ___ zz.","a; b; c","d","","Przyimki",""]];
      return rowsToQuestions(rows,{topic:"prepositions",sub:"",level:"B1"},resolveTopic,[]).map(x=>[x.err.length,x.q.correct,x.q.also||null,x.q.wrong])}''')
    T('import: dwie poprawne, trzy błędne, trzy poprawne odrzucone',r[0]==[0,'a',['b'],['c','d']] and r[1]==[0,'a',None,['b','c','d']] and r[2][0]>0,r)
    br.close()
T('bez błędów na stronie',not errs,errs);print(f'{len(ok)} OK, {len(bad)} błędów');raise SystemExit(bool(bad))
