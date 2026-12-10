"""Pre-render moving bottles at 4x while preserving vector UI artwork.
Requires Node @resvg/resvg-js; set RESVG_MODULE to its installed module path.
"""
from pathlib import Path
import copy,json,os,re,subprocess,tempfile,xml.etree.ElementTree as E
root=Path(__file__).resolve().parents[1]
ns='http://www.w3.org/2000/svg';xlink='http://www.w3.org/1999/xlink'
E.register_namespace('',ns);E.register_namespace('xlink',xlink)
scene=E.parse(root/'img/svg/milk-factory-level-one-build.svg').getroot()
ids={node.get('id'):node for node in scene.iter() if node.get('id')}
module=os.environ.get('RESVG_MODULE','@resvg/resvg-js')
for kind in ['Full','Empty']:
 refs={'milkBottle'+kind}
 while True:
  old=len(refs)
  for key in list(refs):
   markup=E.tostring(ids[key],encoding='unicode')
   refs.update(re.findall(r'url\(#([^)]*)\)',markup))
   refs.update(re.findall(r'href="#([^"]*)"',markup))
  if len(refs)==old:break
 svg=E.Element('{'+ns+'}svg',{'viewBox':'-14 -52 28 52','width':'28','height':'52','fill':'none'})
 defs=E.SubElement(svg,'{'+ns+'}defs')
 for key in sorted(refs):defs.append(copy.deepcopy(ids[key]))
 E.SubElement(svg,'{'+ns+'}use',{'{'+xlink+'}href':'#milkBottle'+kind})
 with tempfile.NamedTemporaryFile(suffix='.svg') as tmp:
  E.ElementTree(svg).write(tmp.name,encoding='unicode')
  target=root/'img'/'scene'/('milk-bottle-'+kind.lower()+'.png');target.parent.mkdir(exist_ok=True)
  script="const fs=require('node:fs');const {Resvg}=require(process.argv[1]);fs.writeFileSync(process.argv[3],new Resvg(fs.readFileSync(process.argv[2]),{fitTo:{mode:'width',value:112}}).render().asPng());"
  subprocess.run(['node','-e',script,module,tmp.name,str(target)],check=True)
  print(target.relative_to(root),target.stat().st_size)
