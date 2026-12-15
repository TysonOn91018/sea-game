// NODE_PATH may point to an external installation of @resvg/resvg-js and sharp.
// Precompute 1px scene edges so runtime rendering needs no canvas or SVG export.
const fs=require('node:fs');
const path=require('node:path');
const {Resvg}=require('@resvg/resvg-js');
const sharp=require('sharp');
const {spawnSync}=require('node:child_process');
(async()=>{
 const root=path.resolve(__dirname,'../create/assets/creation');
 for(const name of ['1','2','3','4','5','editor','intro-personal','8','last','agriculture-background','livestock-background']){
  // Omit translucent foreground decoration so edge plants do not stretch into lines.
  const clean=spawnSync('python3',['-c',`import sys,xml.etree.ElementTree as E
r=E.fromstring(sys.stdin.buffer.read())
g=list(r)[0]
if sys.argv[1]!='editor':
 first=list(g)[1]
 for n in list(g):
  if n.tag.split('}')[-1]!='rect' and n is not first:g.remove(n)
 def background(n):
  for c in list(n):
   if c.tag.split('}')[-1] not in ('rect','g'):n.remove(c)
   else:background(c)
 if first.tag.split('}')[-1]=='g':background(first)
sys.stdout.buffer.write(E.tostring(r))`,name],{input:fs.readFileSync(path.join(root,name+'.svg')),maxBuffer:10*1024*1024});
  if(clean.status!==0)throw new Error(clean.stderr.toString());
  const rendered=new Resvg(clean.stdout).render();
  const png=rendered.asPng();
  for(const [side,left] of [['left',0],['right',rendered.width-1]]){
   await sharp(png).extract({left,top:0,width:1,height:rendered.height}).png().toFile(path.join(root,name+'-edge-'+side+'.png'));
  }
 }
})();
