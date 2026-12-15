"""Keep supplied backgrounds, with real confirmation buttons and a user avatar."""
from pathlib import Path
import xml.etree.ElementTree as E
E.register_namespace('', 'http://www.w3.org/2000/svg')
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
assets=Path(__file__).resolve().parents[1]/'create/assets/creation'
for source,target,start,end,count in [('4','confirm-personal',25,29,29),('last','last-personal',16,52,68)]:
 tree=E.parse(assets/(source+'.svg'));art=list(tree.getroot())[0];nodes=list(art)
 assert len(nodes)==count, f'{source} layout changed; inspect before regenerating'
 for node in nodes[start:end]:art.remove(node)
 tree.write(assets/(target+'.svg'),encoding='utf-8',xml_declaration=True)
