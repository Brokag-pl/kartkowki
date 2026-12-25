"""Karty wzorcowe do testów masowych: out/cards.pkl = [{info:{p,rows,orows}, img: BGR}], po 2 wersje na układ (zadania z banku zostają tylko w obrazie)."""
import pickle
from common import *
from playwright.sync_api import sync_playwright
LAY=[(10,5,1),(10,5,0),(5,5,1),(5,5,0),(20,0,1),(20,0,0),(10,0,1),(5,0,1)]
def make(path=OUT/'cards.pkl'):
    o=[]
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_context().new_page();pg.goto(FILE)
        for i,(n,op,ex) in enumerate(LAY):
            info=pg.evaluate(COMPOSE,[n,op,bool(ex),i*131+1,'mix']);im=rasters(pg)
            for v in(0,1):o.append({'info':info[v],'img':im[v]})
        b.close()
    pickle.dump(o,open(path,'wb'));return o
if __name__=='__main__':print(len(make()))
