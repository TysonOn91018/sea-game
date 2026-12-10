from pathlib import Path
import xml.etree.ElementTree as E
from copy import deepcopy
import re
src=Path('/Users/kaka/Documents/HAL/SeaGame/Tutorial/Tutorial/Present-2.svg')
r=E.parse(src).getroot(); ns='{http://www.w3.org/2000/svg}'
E.register_namespace('',ns[1:-1]);E.register_namespace('xlink','http://www.w3.org/1999/xlink')
def export(name,indices,viewbox):
 out=E.Element(ns+'svg',{'viewBox':viewbox,'fill':'none'});g=E.SubElement(out,ns+'g')
 for i in indices:g.append(deepcopy(r[0][i]))
 definitions={e.get('id'):e for e in r.iter() if e.get('id')};defs=E.SubElement(out,ns+'defs');added=set()
 while True:
  refs=set(re.findall(r'(?:url\(#|(?:href=")#)([^)" ]+)',E.tostring(out,encoding='unicode')))-added
  if not refs:break
  for key in refs:
   added.add(key)
   if key in definitions:defs.append(deepcopy(definitions[key]))
 Path('img/gacha/'+name+'.svg').write_text(E.tostring(out,encoding='unicode'))
export('draw-free',range(324,327),'78 557 246 113')
export('free-price',range(305,324),'150 427 51 20')
