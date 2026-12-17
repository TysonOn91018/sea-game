"""Keep the designer's outlined button captions as vector paths."""
import copy,re,sys,xml.etree.ElementTree as E
from pathlib import Path
E.register_namespace('','http://www.w3.org/2000/svg');E.register_namespace('xlink','http://www.w3.org/1999/xlink')
r=E.parse(sys.argv[1] if len(sys.argv)>1 else '/Users/tysonchan/Downloads/test01/Name (Confirmation).svg').getroot();g=list(r)[0];defs=list(r)[1];byid={n.get('id'):n for n in defs if n.get('id')}
for name,indices,box in [('back',[25,26],'405 515 292 84'),('confirm',[27,28],'703 515 258 84')]:
 out=E.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':box,'fill':'none'})
 for i in indices:out.append(copy.deepcopy(g[i]))
 needed=set()
 while True:
  refs=set(re.findall(r'(?:url\(#|href="#)([^)" ]+)',E.tostring(out,encoding='unicode')))-needed
  if not refs:break
  d=E.SubElement(out,'{http://www.w3.org/2000/svg}defs')
  for ref in refs:
   if ref in byid:d.append(copy.deepcopy(byid[ref]))
  needed.update(refs)
 Path(f'create/assets/creation/name-button-{name}.svg').write_text(E.tostring(out,encoding='unicode'))
