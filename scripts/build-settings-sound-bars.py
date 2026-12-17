"""Extract the supplied slider knobs without flattening their vector artwork."""
import copy,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
ET.register_namespace('', 'http://www.w3.org/2000/svg')
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
source=ET.parse(sys.argv[1] if len(sys.argv)>1 else '/Users/tysonchan/Downloads/test01/Settings (Sound Bar).svg').getroot()
group=list(source)[0];definitions=list(source)[1]
for name,indices,box in [('sfx',[128,129,130],'280 238 59 55'),('music',[135,136,137],'157 290 59 55')]:
 root=ET.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':box,'fill':'none'})
 for i in indices:root.append(copy.deepcopy(group[i]))
 needed=set();byid={e.get('id'):e for e in definitions if e.get('id')}
 while True:
  refs=set(re.findall(r'(?:url\(#|href="#)([^)" ]+)',ET.tostring(root,encoding='unicode')))-needed
  if not refs:break
  defs=ET.SubElement(root,'defs')
  for ref in refs:
   if ref in byid:defs.append(copy.deepcopy(byid[ref]))
  needed.update(refs)
 Path(f'img/svg/settings-{name}-knob.svg').write_text(ET.tostring(root,encoding='unicode'))
