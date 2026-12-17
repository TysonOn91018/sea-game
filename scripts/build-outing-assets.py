"""Extract supplied outing artwork; no baked-in placeholder factories or balances."""
from pathlib import Path
import copy,re,xml.etree.ElementTree as E
E.register_namespace('','http://www.w3.org/2000/svg');E.register_namespace('xlink','http://www.w3.org/1999/xlink')
base=Path('/Users/tysonchan/Downloads/test01');dest=Path('img/outing');dest.mkdir(exist_ok=True)
def extract(file,indices,box,name,group=False):
 r=E.parse(base/file).getroot();nodes=list(r[0]) if group else list(r);defs=r[-1];byid={n.get('id'):n for n in defs if n.get('id')}
 out=E.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':box,'fill':'none'})
 for i in indices:out.append(copy.deepcopy(nodes[i]))
 needed=set()
 while True:
  refs=set(re.findall(r'(?:url\(#|href="#)([^)" ]+)',E.tostring(out,encoding='unicode')))-needed
  if not refs:break
  d=E.SubElement(out,'{http://www.w3.org/2000/svg}defs')
  for ref in refs:
   if ref in byid:d.append(copy.deepcopy(byid[ref]))
  needed.update(refs)
 (dest/(name+'.svg')).write_text(E.tostring(out,encoding='unicode'))
extract('お出掛け.svg',range(6),'0 0 402 874','background',True)
for name,indices,box in [('add',range(101,122),'30 48 150 198'),('mine',range(122,143),'369 48 150 198'),('agriculture',range(145,165),'990 48 223 223'),('livestock',range(5,95),'738 48 223 223'),('next',range(2,5),'16 283 362 86'),('back',range(143,145),'408 303 145 73')]:extract('お出掛け Labels.svg',indices,box,name)
# Existing advanced product domes, excluding their baked-in example fishmen.
for product in ['juice','computer','butter','cheese']:
 r=E.parse(Path('img/homepage')/(product+'.svg')).getroot();nodes=list(r);first={'juice':20,'computer':18,'butter':15,'cheese':13}[product]
 out=E.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':'20 24 177 130','fill':'none'})
 for node in nodes[1:first]+nodes[-6:-1]+[nodes[-1]]:out.append(copy.deepcopy(node))
 (dest/(product+'-dome.svg')).write_text(E.tostring(out,encoding='unicode'))
