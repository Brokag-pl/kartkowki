"""Instrukcja dla AI i wklejanie odpowiedzi (tabelka z |). Wymaga dist/atlas.html."""
import sys
from common import *
from playwright.sync_api import sync_playwright
ok=True
def T(n,c,x=''):
    global ok;ok&=bool(c);print('OK  ' if c else 'BŁĄD',n,x if not c else '')
H='Pytanie | Poprawna odpowiedź | Błędna 1 | Błędna 2 | Błędna 3 | Poziom | Wskazówka\n'
AI='Oto zadania:\n```\n'+H+'''She ___ to the gym twice a week. | goes | go | going | gone | B1 | On: końcówka -s.
Which fit: He ___ swim as a child. | could; was able to | can | must | | B1 | Przeszłość.
When I was young I ___ (grać w golfa). | used to play golf; played golf | | | | B1 | Zwyczaj.
```
Daj znać, czy chcesz więcej.'''
MD='| **Pytanie** | **Poprawna odpowiedź** | **Błędna 1** | **Błędna 2** |\n|---|:---:|---|---|\n| They \\_\\_\\_ TV every night. | watch | watches | watching |'
TAB='Oto tabela:\nPytanie\tPoprawna odpowiedź\tBłędna 1\tBłędna 2\nI ___ a student.\tam\tis\tare\n'
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':390,'height':844},permissions=['clipboard-read','clipboard-write']);g=cx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(FILE);g.wait_for_selector('.act')
    rows=lambda t:g.evaluate('t=>rowsToQuestions(parseSep(t,t.includes("\\t")?"\\t":""),{topic:"present and past tenses",sub:"",level:"B1"},resolveTopic,[]).map(r=>[r.err.length,r.q.open,(r.q.also||[]).length,r.q.wrong?r.q.wrong.length:0,r.q.q])',t)
    r=rows(AI);T('blok kodu: 3 zadania bez błędów',[x[:4] for x in r]==[[0,False,0,3],[0,False,1,2],[0,True,0,0]],r)
    r=rows(MD);T('tabelka markdown',[x[0] for x in r]==[0] and '___' in r[0][4],r)
    r=rows(TAB);T('skopiowana tabela ze wstępem',[x[0] for x in r]==[0],r)
    g.evaluate('IM=null;go("import")');g.get_by_role('button',name='Zrób pytania z pomocą AI').click()
    g.get_by_role('button',name='Kopiuj polecenie dla AI').click();g.wait_for_timeout(300);T('polecenie w schowku',g.evaluate('navigator.clipboard.readText()')==g.evaluate('AIPROMPT'))
    g.get_by_role('button',name='Dalej: wklej odpowiedź').click();g.locator('textarea').fill(g.evaluate('AIPROMPT'));g.get_by_role('button',name='Sprawdź wklejone').click()
    T('wklejone polecenie: komunikat',g.get_by_text('To jest polecenie').is_visible());g.get_by_role('button',name='Rozumiem').click()
    g.locator('textarea').fill(AI);g.get_by_role('button',name='Sprawdź wklejone').click();g.get_by_role('button',name='Dodaj 3 zadania').click()
    T('dodane 3, bez błędów w konsoli',g.evaluate('Object.keys(D.own).length')==3 and not errs,errs)
    b.close()
sys.exit(0 if ok else 1)
