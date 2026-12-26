"""Ziarno losowania z ustawień: to samo ziarno daje tę samą kartkówkę, inne ziarno inną, puste losuje jak dawniej."""
import re
from common import *
from playwright.sync_api import sync_playwright
ok=[];bad=[];errs=[]
def T(n,c,x=''):(ok if c else bad).append(n);print('OK  ' if c else 'BŁĄD',n,x if not c else '',flush=True)
B=lambda pg,t:pg.get_by_role('button',name=t).first
# treść kartkówki bez numeru i czasu utworzenia
ONE='''([seed,num,roll])=>{D.set.seed=seed;const subs=[...new Set(live().map(x=>x.topic+"|"+x.sub))],Q=compose({n:10,o:5,ex:true,num,roll,level:"mix",subs,title:"x",setId:""});
 return JSON.stringify([Q.closed.map(q=>q.id),Q.open.map(q=>q.id),Q.v])}'''
with sync_playwright() as p:
    br=p.chromium.launch();cx=br.new_context(viewport={'width':390,'height':844},locale='pl-PL',accept_downloads=True)
    pg=cx.new_page();pg.set_default_timeout(9000);pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(FILE);pg.wait_for_selector('#app .btn')
    s=pg.evaluate('D.set.seed');T('ziarno wpisane samo: król i liczba',re.fullmatch(r'\D+ \d{5}',s) is not None and len(s)<=40,s)
    pg.reload();pg.wait_for_selector('#app .btn');T('po ponownym otwarciu to samo',pg.evaluate('D.set.seed')==s)
    pg.evaluate('D.set.seed="";saveSet()');pg.reload();pg.wait_for_selector('#app .btn');T('skasowane przez nauczyciela zostaje puste',pg.evaluate('D.set.seed')=='')
    pg.evaluate('localStorage.setItem("kk2-set",JSON.stringify({seed:"klasa 3a"}))');pg.reload();pg.wait_for_selector('#app .btn');T('własne ziarno sprzed aktualizacji zostaje',pg.evaluate('D.set.seed')=='klasa 3a')
    q=lambda s,n=1,r=0:pg.evaluate(ONE,[s,n,r])
    T('to samo ziarno, ta sama kartkówka',q('1234')==q('1234')==q(' 1234 '))
    T('inne ziarno, inna kartkówka',q('1234')!=q('1235'))
    T('inny numer testu, inna kartkówka',q('1234',1)!=q('1234',2))
    T('„Wylosuj inne” zmienia wynik',q('1234',1,0)!=q('1234',1,1))
    T('bez ziarna za każdym razem losowo',q('')!=q(''))
    B(pg,'Ustawienia').click();pg.fill('#seed','klasa 3b');pg.reload();pg.wait_for_selector('#app .btn')
    T('ziarno zapisane po ponownym otwarciu',pg.input_value('#seed')=='klasa 3b' and pg.evaluate('D.set.seed')=='klasa 3b')
    T('bez błędów na stronie',not errs,errs)
    br.close()
print(f'{len(ok)}/{len(ok)+len(bad)}');raise SystemExit(bool(bad))
