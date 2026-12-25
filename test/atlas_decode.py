"""Bezgłowy odczyt kart – dokładnie ten sam reader.js co w aplikacji (Node zamiast Web Workera, OpenCV zamiast canvas do wczytania i pomniejszenia).
Użycie:  python3 atlas_decode.py zdjecie1.jpg ...   -> po jednym wierszu JSON na plik
   lub:  from atlas_decode import Decoder; d=Decoder(); r=d.photo(img_bgr); r=d.frame(img_bgr,1280)
Wynik: ok, num, ver, uid, n, key, number, numberDoubt, answers (-1=brak), why (ok|blank|multi|faint|stray|lost), open (null=do ustawienia), owhy,
       verdict={auto, review:[number|marks|blanks|many|open|forced|unread], marks, blanks}. auto=true: aplikacja przyjmuje odczyt zadań zamkniętych bez pytania.
CICHY BŁĄD (najgorszy): odpowiedź lub numer różni się od prawdy, a rząd ma why=="ok" (numer: numberDoubt==false)."""
import json,struct,subprocess,sys
from pathlib import Path
import cv2
SIZES=[1800,2600,1300]
class Decoder:
    def __init__(s):s.p=subprocess.Popen(['node',str(Path(__file__).with_name('node_decode.js'))],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
    def raw(s,gray,forced=None):
        j=json.dumps(forced).encode() if forced else b'';h,w=gray.shape;s.p.stdin.write(struct.pack('<III',w,h,len(j))+j+gray.tobytes());s.p.stdin.flush();return json.loads(s.p.stdout.readline())
    def frame(s,im,long=1280,forced=None):
        g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY) if im.ndim==3 else im;k=min(1,long/max(g.shape));return s.raw(cv2.resize(g,None,fx=k,fy=k,interpolation=cv2.INTER_AREA) if k<1 else g,forced)
    def photo(s,im,forced=None):
        for m in SIZES:
            r=s.frame(im,m,forced)
            if r['ok'] or m>=max(im.shape[:2]):break
        return r
    def close(s):s.p.stdin.close();s.p.wait()
if __name__=='__main__':
    d=Decoder()
    for f in sys.argv[1:]:print(json.dumps({'file':f,**d.photo(cv2.imread(f))},ensure_ascii=False))
