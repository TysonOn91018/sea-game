"""Preserve native artwork and design coordinates from the supplied outing pages."""
import copy,re,xml.etree.ElementTree as E
from pathlib import Path
E.register_namespace('','http://www.w3.org/2000/svg');E.register_namespace('xlink','http://www.w3.org/1999/xlink')
base=Path('/Users/tysonchan/Downloads/test01');dest=Path('img/outing')
def emit(r,nodes,box,name):
 out=E.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':box,'fill':'none'})
 for n in nodes:out.append(copy.deepcopy(n))
 byid={n.get('id'):n for n in r[-1] if n.get('id')};needed=set()
 while True:
  refs=set(re.findall(r'(?:url\(#|href="#)([^)" ]+)',E.tostring(out,encoding='unicode')))-needed
  if not refs:break
  defs=E.SubElement(out,'{http://www.w3.org/2000/svg}defs')
  for ref in refs:
   if ref in byid:defs.append(copy.deepcopy(byid[ref]))
  needed.update(refs)
 (dest/(name+'.svg')).write_text(E.tostring(out,encoding='unicode'))
r=E.parse(base/'お出掛け.svg').getroot();g=list(r[0])
for name,indices,box in [('hud',range(6,82),'0 0 402 60'),('map-back',range(82,85),'12 66 73 70'),('gesture',range(434,436),'163 779 75.2 75.2')]:emit(r,[g[i] for i in indices if name!='hud' or i not in {*range(18,21),*range(40,43),*range(65,68),*range(34,38),*range(43,57),*range(73,82)}],box,name)
# Each choice retains its original globe, stem, label paths and shadows.
sets={'agriculture':('農業',{'coffee':(460,478,36.7,471.329,144.6),'cocoa':(478,501,231.311,471.329,128.6),'apple':(501,519,52.2,210.329,113.6),'strawberry':(519,557,238.811,210.329,113.6),'tea':(557,575,153.2,340.329,97.6)},(457,460)), 'livestock':('畜産業',{'milk':(457,543,236,471.36,119),'wool':(687,718,49,210.09,120),'honey':(543,687,231.523,210.09,128.6),'egg':(687,734,49,471.569,120),'pork':(734,763,142,339.09,120)},(763,766))}
for sector,(file,items,head) in sets.items():
 r=E.parse(base/('お出掛け/New Factory Choice/'+file+'.svg')).getroot();g=list(r[0])
 emit(r,g[head[0]:head[1]],'90 70 225 85','heading-'+sector)
 for name,(a,b,x,y,w) in items.items():emit(r,g[a:b],f'{x-8} {y-3} {w+16} {874-y+3}','choice-'+name)
# Full map capsules reuse the vector geometry, never CSS approximations.
for name in ['apple','milk','juice','computer','butter','cheese']:
 r=E.parse(Path('img/homepage')/(name+'.svg')).getroot();g=list(r)
 cut=next(i for i,n in enumerate(g) if n.tag.endswith('ellipse') and n.get('cx')=='74.5')
 emit(r,g[:cut]+g[-6:-1],r.get('viewBox'),'map-'+name)
r=E.parse(base/'お出掛け/New Factory Choice/畜産業/Chosen.svg').getroot();g=list(r[0]);emit(r,g[609:611],'49 757 304 66','confirm-add')
