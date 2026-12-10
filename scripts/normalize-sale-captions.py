"""Keep sale captions live; remove source outlines before applying shared CSS.

Run from the game root after re-exporting the original sale artwork.
"""
from pathlib import Path
import xml.etree.ElementTree as E
E.register_namespace('','http://www.w3.org/2000/svg');E.register_namespace('xlink','http://www.w3.org/1999/xlink')
# Remove outlined captions only; their replacements are shared live text.
files=[p for p in Path('img/svg').glob('sell-apple-*-button*.svg') if any(p.name.startswith(x) for x in ['sell-apple-boxes-button','sell-apple-juice-boxes-button','sell-apple-laptop-button'])]
files += [Path('img/svg/milk-sell-ja.svg')]
for p in files:
 r=E.parse(p).getroot()
 for parent in list(r.iter()):
  if parent.tag.endswith('defs'):continue
  children=list(parent)
  for i,n in enumerate(children):
   if not n.tag.endswith('mask') or n.get('maskUnits')!='userSpaceOnUse':continue
   x,y,w,h=[float(n.get(k,'0')) for k in ['x','y','width','height']]
   match=(65<x<235 and 20<y<36 and w>=40 and h<=14) if p.name!='milk-sell-ja.svg' else (90<x<270 and 640<y<660 and w>=40 and h<=14)
   if match:
    for item in children[i-1:i+2]:
     if item in list(parent):parent.remove(item)
 E.ElementTree(r).write(p,encoding='unicode')
