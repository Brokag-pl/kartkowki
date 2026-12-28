#!/usr/bin/env python3
"""Składa sprawdzian/index.html (jeden plik, działa bez internetu). Czcionkę, style i szukanie rogów
bierze z Kartkówki (../index.html, ../src/), żeby nie trzymać drugiej kopii. Uruchom po zmianie w src/."""
import hashlib,json,re,shutil
from pathlib import Path
H=Path(__file__).resolve().parent;R=H.parent
rd=lambda p:p.read_text('utf8')
def cut(text,start,end):
    a=text.index(start);return text[a:text.index(end,a)]
kk=rd(R/'index.html');reader=rd(R/'src/reader.js');draw=rd(R/'src/draw.js')
font=cut(kk,'const FONTD=','const BUILD=')
ttf=''.join(re.findall(r'<script type="text/plain" id="ttf-[rb]">[^<]*</script>',kk))
corners=re.search(r'CORNERS=(\[\[.*?\]\])',reader).group(1)
pen=cut(draw,'const FW={}','const GAP=')+cut(draw,'const esc=','function wrap(')+cut(draw,'function Pen(','/* ---- karta ----')
core='"use strict";const CORNERS='+corners+';\n'+cut(reader,'/* ---- szukanie rogów','function structure(')+rd(H/'src/card.js').replace('"use strict";\n','')
page=f'''<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' blob:;style-src 'unsafe-inline';img-src data: blob: 'self';font-src data:;worker-src blob: 'self';manifest-src 'self';connect-src 'self'">
<title>Sprawdzian</title><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#174a9c">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png">
<style>{rd(R/'src/app.css')}{rd(H/'src/app.css')}</style></head><body>
<div id="root"><div id="app"></div></div><div id="busy" hidden>Czytam kartę…</div><div id="dlgs"></div><div id="print"></div>
<input type="file" id="filein" accept="image/*" hidden>
<noscript>Ta aplikacja wymaga JavaScriptu.</noscript>
<script id="reader">{core}</script>
{ttf}
<script>{font}</script>
<script>{pen}</script>
<script>{rd(H/'src/app.js')}</script>
</body></html>
'''
(H/'index.html').write_text(page,'utf8')
ver=hashlib.sha256(page.encode()).hexdigest()[:10]
(H/'sw.js').write_text(rd(H/'src/sw.js').replace('__VER__',ver),'utf8')
for n in('icon-192.png','icon-512.png'):shutil.copy(H/'src'/n,H/n)
(H/'manifest.webmanifest').write_text(json.dumps({'id':'./','name':'Sprawdzian','short_name':'Sprawdzian','lang':'pl','start_url':'./','scope':'./','display':'standalone','background_color':'#f6f7f9','theme_color':'#174a9c',
  'icons':[{'src':f'icon-{s}.png','sizes':f'{s}x{s}','type':'image/png'} for s in(192,512)]},ensure_ascii=False,indent=1),'utf8')
print(f'sprawdzian {ver}: {len(page)//1024} KB')
