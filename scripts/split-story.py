"""Export viewport-sized story SVGs, retaining only referenced definitions."""
from pathlib import Path
import copy,re,xml.etree.ElementTree as E
E.register_namespace('', 'http://www.w3.org/2000/svg');E.register_namespace('xlink','http://www.w3.org/1999/xlink')
p=Path(__file__).resolve().parents[1]/'create/assets'
r=E.parse(p/'story.svg').getroot();ns='{http://www.w3.org/2000/svg}'
art=r.find(ns+'g');defs=r.find(ns+'defs');style=r.find(ns+'style')
clips=['clip16','clip15','clip14','clip13','clip5','clip4','clip1']
chapters={i+1:next(n for n in art if n.get('clip-path','').startswith('url(#'+key+'_')) for i,key in enumerate(clips)}
def references(node):
 s=E.tostring(node,encoding='unicode')
 return set(re.findall(r'url\(#([^)]*)\)',s))|set(re.findall(r'(?:href)="#([^"]+)"',s))
for i in range(8):
 out=E.Element(ns+'svg',{'width':'1366','height':'1024','viewBox':f'0 {i*1024} 1366 1024','fill':'none'})
 out.append(copy.deepcopy(style))
 if i:out.append(copy.deepcopy(chapters[i]))
 else:
  cover=E.Element(ns+'g')
  for n in art:
   if n not in chapters.values():cover.append(copy.deepcopy(n))
  out.append(cover)
 needed=references(out);selected=[]
 while True:
  add=[n for n in defs if n.get('id') in needed and n not in selected]
  if not add:break
  for n in add:selected.append(n);needed.update(references(n))
 outdefs=E.SubElement(out,ns+'defs')
 for n in selected:outdefs.append(copy.deepcopy(n))
 E.ElementTree(out).write(p/f'story-chapter-{i}.svg',encoding='utf-8',xml_declaration=True)
 print(i,(p/f'story-chapter-{i}.svg').stat().st_size)
