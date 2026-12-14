"""Remove the baked astronaut from the intro, preserving backdrop and dialogue."""
from pathlib import Path
import xml.etree.ElementTree as E
E.register_namespace('', 'http://www.w3.org/2000/svg')
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
assets=Path(__file__).resolve().parents[1]/'create/assets/creation'
tree=E.parse(assets/'7.svg');art=list(tree.getroot())[0];nodes=list(art)
assert len(nodes)==68 and nodes[60].get('x')=='188.5', 'Intro source layout changed; inspect before regenerating.'
# The shadow is node 8. Nodes 9–59 are the body and astronaut garments.
for node in nodes[9:60]:art.remove(node)
tree.write(assets/'intro-personal.svg',encoding='utf-8',xml_declaration=True)
