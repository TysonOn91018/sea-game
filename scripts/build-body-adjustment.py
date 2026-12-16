"""Turn supplied static slider art into backgrounds for accessible live controls."""
from pathlib import Path
import xml.etree.ElementTree as E
root=Path(__file__).resolve().parents[1]/'img/closet'
E.register_namespace('','http://www.w3.org/2000/svg')
tree=E.parse(root/'body-adjustment-source.svg');svg=tree.getroot();nodes=list(svg)
# Remove fixed captions, tracks and thumbs. HTML labels and ranges own these.
for index,node in enumerate(nodes):
 if index%6 in (3,4,5):svg.remove(node)
tree.write(root/'body-adjustment-panel.svg',encoding='utf-8',xml_declaration=True)
source=E.parse(root/'body-tabs-source.svg').getroot();icon=E.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':'5 5 60.7 60.7','width':'61','height':'61','fill':'none'})
icon.append(list(source)[1]);E.ElementTree(icon).write(root/'tab-body.svg',encoding='utf-8',xml_declaration=True)
