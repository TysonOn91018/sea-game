"""Build the butter preview from source artwork, with isolated moving layers."""
from pathlib import Path
import runpy
flatten_html_transforms = runpy.run_path(str(Path(__file__).with_name('svg-vector-transforms.py')))['flatten_html_transforms']
import base64, copy, math, re, xml.etree.ElementTree as E
N='http://www.w3.org/2000/svg'
E.register_namespace('',N);E.register_namespace('xlink','http://www.w3.org/1999/xlink')
p=Path(__file__).resolve().parents[1]
r=E.parse(p/'img/svg/milk-factory-level-2.svg').getroot()
scene=r[0][2];nodes=list(scene);defs=r[-1]
scene.set('data-dairy-factory','')
for effect in defs:
 if effect.get('id')=='filter46_ii_1398_139213':effect.set('height',str(float(effect.get('height'))+25))
original_packet=copy.deepcopy(nodes[253])
def element(tag,attrs=None,parent=None):
 e=E.Element(f'{{{N}}}{tag}',attrs or {})
 if parent is not None:parent.append(e)
 return e
def group(indices,cls='',origin=None):
 g=element('g',{'class':cls})
 if origin:g.set('style','transform-origin:'+origin)
 for i in indices:g.append(copy.deepcopy(nodes[i]))
 return g
def extend_pipe_path(d, distance):
 # Deform only the straight pipe below the fixed flange, never the bevel.
 tokens=re.findall(r'[A-Za-z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?',d)
 arity={'M':2,'L':2,'H':1,'V':1,'C':6,'S':4,'Q':4,'T':2,'A':7,'Z':0}
 result=[];command=None;slot=0
 for token in tokens:
  if token in arity:
   command=token;slot=0;result.append(token);continue
  value=float(token)
  is_y=command=='V' or command not in ['H','A'] and slot%2==1 or command=='A' and slot==6
  if is_y:value+=distance*max(0,min(1,(value-385)/15))
  result.append(f'{value:.5f}');slot=(slot+1)%arity[command]
 return ' '.join(result)
def animate_pipe_shape(shape):
 d=shape.get('d')
 values=[extend_pipe_path(d,n) for n in [0,0,20,20,0,0]]
 element('animate',{'attributeName':'d','values':';'.join(values),'keyTimes':'0;.12;.3;.44;.6;1','dur':'1.8s','repeatCount':'indefinite'},shape)
# Move masks once; repeated products below use standalone geometry without IDs.
for parent in list(scene.iter()):
 for child in list(parent):
  if child.tag==f'{{{N}}}mask':defs.append(copy.deepcopy(child));parent.remove(child)
for parent in list(r.iter()):
 for child in list(parent):
  if child.tag==f'{{{N}}}foreignObject':parent.remove(child)
# The stroke mask must follow the same deformation as its pipe fill and outline.
for mask in defs:
 if mask.get('id')=='path-338-inside-1_1398_139213':animate_pipe_shape(mask[0])
raw=group([186,187,188])
# Keep the supplied packet, including Figma's original 3D text, in an isolated image.
# Its own SVG document prevents IDs and text transforms colliding between copies.
source=E.parse(p/'img/svg/milk-factory-level-2.svg').getroot()
original_packet=copy.deepcopy(source[0][2][253])
packet_svg=element('svg',{'width':'64','height':'24','viewBox':'314 512 64 24','fill':'none'})
flatten_html_transforms(original_packet)
packet_defs=element('defs',parent=packet_svg);packet_svg.append(original_packet)
pool={e.get('id'):e for e in source.iter() if e.get('id')}
local_ids={e.get('id') for e in original_packet.iter() if e.get('id')}
def references(node):
 markup=E.tostring(node,encoding='unicode')
 return set(re.findall(r'url\(#([^)]*)\)',markup)+re.findall(r'href="\#([^" ]+)"',markup))
pending=list(references(original_packet));copied=set(local_ids)
while pending:
 ident=pending.pop()
 if ident in copied or ident not in pool:continue
 copied.add(ident);dependency=copy.deepcopy(pool[ident]);packet_defs.append(dependency)
 pending.extend(references(dependency)-copied)
E.ElementTree(packet_svg).write(p/'img/svg/butter-packet-original.svg',encoding='unicode')
packet_template=element('g',{'id':'butter-original-packet','transform':'translate(43 430) scale(.78125) translate(-314 -512)'},defs)
packet_template.append(copy.deepcopy(original_packet))
for definition in packet_defs:defs.append(copy.deepcopy(definition))
def packet():
 g=element('g')
 element('use',{'{http://www.w3.org/1999/xlink}href':'#butter-original-packet'},g)
 return g
# Clip the liquid pulses to the actual original pipe silhouettes.
pipe_clip=element('clipPath',{'id':'butter-milk-pipes'},defs)
for ident in ['stroke46_1398_139213','stroke48_1398_139213','stroke50_1398_139213']:
 element('use',{'{http://www.w3.org/1999/xlink}href':'#'+ident},pipe_clip)
element('path',{'d':nodes[60].get('d')},pipe_clip)
for e in list(scene):scene.remove(e)
for i,e in enumerate(nodes):
 if 219<=i<=250:continue # The shared interactive resident replaces the static SVG figure.
 if 185<=i<=196 or i>=251:continue
 if i in [110,119,121,160,175,177]:continue
 if i==158:
  # Reuse Lv.1's moving scalloped surface: union mask plus one black outline.
  route='M40 453H372A15 15 0 0 1 372 483H40A15 15 0 0 1 40 453Z'
  mask=element('mask',{'id':'butter-belt-mask','maskUnits':'userSpaceOnUse','x':'12','y':'440','width':'390','height':'55'},defs)
  element('path',{'d':route,'fill':'white','stroke':'white','stroke-width':'8'},mask)
  for slot in range(60):
   lobe=element('circle',{'r':'6.7','fill':'white'},mask)
   element('animateMotion',{'path':route,'dur':'16s','begin':f'-{slot*16/60}s','repeatCount':'indefinite'},lobe)
  outline=element('filter',{'id':'butter-belt-outline','x':'-5%','y':'-30%','width':'110%','height':'160%'},defs)
  element('feMorphology',{'in':'SourceAlpha','operator':'dilate','radius':'.5','result':'edge'},outline)
  element('feFlood',{'flood-color':'black','result':'black'},outline)
  element('feComposite',{'in':'black','in2':'edge','operator':'in','result':'border'},outline)
  merge=element('feMerge',parent=outline)
  element('feMergeNode',{'in':'border'},merge);element('feMergeNode',{'in':'SourceGraphic'},merge)
  surface=element('g',{'filter':'url(#butter-belt-outline)'},scene)
  element('rect',{'x':'12','y':'440','width':'390','height':'55','fill':'white','mask':'url(#butter-belt-mask)'},surface)
  continue
 if i==74:scene.append(group([74,75],'butter-gauge','26.5px 186.5px'));continue
 if i==75:continue
 if 90<=i<=93:
  if i==90:scene.append(group(range(90,94),'butter-valve','117px 175px'))
  continue
 if i in [102,103,106,107]:continue
 if i==105:
  # Rotate a spiral in the plane of the pot, then project into its oval surface.
  projection=element('g',{'transform':'translate(213 278) scale(1 .245)'},scene)
  spiral=element('g',parent=projection)
  element('path',{'d':'M-53 0C-53-26 46-35 47-4C48 20-31 25-31 3C-31-10 21-15 22 1C23 10-10 12-10 3','fill':'none','stroke':'#dbad76','stroke-width':'1.4','vector-effect':'non-scaling-stroke'},spiral)
  element('animateTransform',{'attributeName':'transform','type':'rotate','values':'0;22;93;139;224;266;331;360','keyTimes':'0;.12;.26;.43;.56;.73;.89;1','dur':'5.3s','repeatCount':'indefinite'},spiral)
  # The shaft stays fixed; opposite legs follow a clockwise projected circle.
  element('path',{'d':'M210 207V247H216V207','fill':'#eee','stroke':'#555','stroke-width':'.6'},scene)
  paddle=element('path',{'fill':'none','stroke':'#909090','stroke-width':'2.8','stroke-linejoin':'round'},scene)
  frames=[]
  for k in range(33):
   t=k/32
   a=math.tau*(t+.035*math.sin(math.tau*t)+.018*math.sin(math.tau*t*3))
   radius=33+2*math.sin(a*3)
   dx=radius*math.cos(a);dy=(8+math.sin(a*2))*math.sin(a)
   frames.append(f'M{213-dx:.2f} {275-dy:.2f}V{247-dy:.2f}L{213+dx:.2f} {247+dy:.2f}V{275+dy:.2f}')
  paddle.set('d',frames[0]);element('animate',{'attributeName':'d','values':';'.join(frames),'dur':'3.7s','repeatCount':'indefinite'},paddle)
 if i in [86,87,88,200]:e.set('class','butter-lamp')
 if i in [164,165,166,167,168,181,182,183,184]:continue
 if i==48:e.set('class','butter-milk-wave');e.set('style','transform-origin:238px 168px')
 if i==96:
  e.set('class','butter-pipe-body')
  animate_pipe_shape(e[0])
 if i in [97,131]:animate_pipe_shape(e)
 if i==132:
  rib_clip=element('clipPath',{'id':'butter-extending-ribs'},defs)
  rib_window=element('rect',{'x':'50.64','y':'385','width':'34.2','height':'15'},rib_clip)
  element('animate',{'attributeName':'height','values':'15;15;35;35;15;15','keyTimes':'0;.12;.3;.44;.6;1','dur':'1.8s','repeatCount':'indefinite'},rib_window)
  ribs=element('g',{'clip-path':'url(#butter-extending-ribs)'},scene)
  for y in [385.346,392.622,399.898,407.174,414.45]:
   element('path',{'d':f'M50.64 {y}H84.835','stroke':'#979797','stroke-width':'.727564'},ribs)
 if i==148:
  # The original bevel and plate move together without any scaling.
  outlet=group([148,149,151],'butter-stamp')
  # Share the SVG clock and linear interpolation with the pipe and its masks.
  element('animateTransform',{'attributeName':'transform','type':'translate','values':'0 0;0 0;0 20;0 20;0 0;0 0','keyTimes':'0;.12;.3;.44;.6;1','dur':'1.8s','repeatCount':'indefinite'},outlet)
  scene.append(outlet);continue
 if i in [149,151]:continue
 if i==197:
  # Clockwise belt circuit: top moves right, bottom returns left.
  belt_clip=element('clipPath',{'id':'butter-belt-inner'},defs)
  element('rect',{'x':'28','y':'455','width':'357','height':'26','rx':'13'},belt_clip)
  rollers=element('g',{'clip-path':'url(#butter-belt-inner)'},scene)
  row=element('g',{'class':'butter-roller-row'},rollers)
  for slot in range(-1,12):
   element('circle',{'cx':str(37+slot*34.7),'cy':'468','r':'6.73','fill':'white','stroke':'#555','stroke-width':'.67'},row)
  for kind,x,width in [('raw',38,169),('packed',207,187)]:
   clip=element('clipPath',{'id':'butter-'+kind+'-clip'},defs)
   element('rect',{'x':str(x),'y':'425','width':str(width),'height':'24'},clip)
   layer=element('g',{'clip-path':f'url(#butter-{kind}-clip)'},scene)
   for j in range(5):
    # Products and nozzle use the same SVG document clock, including fever speed.
    timing={'dur':'9s','begin':f'-{j*1.8}s','repeatCount':'indefinite'}
    motion=element('g',{'class':'butter-travel'},layer)
    element('animateTransform',dict(timing,attributeName='transform',type='translate',values='0 0;0 0;350 0',keyTimes='0;.12;1'),motion)
    element('animate',dict(timing,attributeName='opacity',values='0;0;1;1',keyTimes='0;.05;.06;1'),motion)
    if kind=='raw':
     anchor=element('g',{'transform':'translate(68 430)'},motion)
     forming=element('g',{'class':'butter-form'},anchor)
     element('animateTransform',dict(timing,attributeName='transform',type='scale',values='1 0;1 0;1 1;1 1',keyTimes='0;.06;.088;1'),forming)
     art=element('g',{'transform':'translate(-68 -430)'},forming);art.append(copy.deepcopy(raw))
    else:motion.append(packet())
 if e.tag not in [f'{{{N}}}foreignObject',f'{{{N}}}mask']:scene.append(e)
# Flow follows each original centerline, and cannot paint over the pipe edges.
flow=element('g',{'clip-path':'url(#butter-milk-pipes)'},scene)
for d in ['M44 182Q57 179 57 190','M73.5 173V165Q73.5 161.5 77 161.5H113Q116.5 161.5 116.5 165V190','M150.8 184V180Q150.8 176.4 155 176.4H198Q202.6 176.4 202.6 172V153Q202.6 149.3 206 149.3H210','M256 148.8H266Q269.2 148.8 269.2 153V236Q269.2 240.2 274 240.2H317Q321.5 240.2 321.5 245V290Q321.5 296 317 296H276']:
 element('path',{'d':d,'fill':'none','stroke':'#fffbdc','stroke-width':'1.5','stroke-linecap':'round','class':'butter-flow'},flow)
# Stack visibility follows live butter inventory, bottom packet first.
for j in range(3):
 g=element('g',{'transform':f'translate(272 {115-j*17})','data-butter-stack-slot':str(j),'style':'visibility:hidden'},scene);g.append(packet())
# UI is live HTML/shared SVG artwork; remove all original fixed interface samples.
for e in list(r[0])[3:]:r[0].remove(e)
# Crop the supplied Lv.2 controls at their original coordinates, without scaling padding.
source=E.parse(p/'img/svg/milk-factory-level-2.svg').getroot()
for name,box,indices,keep in [
 ('butter-produce-frame.svg','27 572 343.575 48',[377,378,379,380],2),
 ('butter-sell-frame.svg','27 632.065 347.043 64.5705',[381,382,383,384,385,386,387,388,389],1)]:
 frame=element('svg',{'viewBox':box,'fill':'none','overflow':'visible'})
 for index in indices:
  child=copy.deepcopy(source[0][index])
  if index==indices[0]:
   for item in list(child)[keep:]:child.remove(item)
  frame.append(child)
 if name=='butter-sell-frame.svg':frame.append(copy.deepcopy(source[0][381][53]))
 frame.append(copy.deepcopy(source[-1]))
 E.ElementTree(frame).write(p/'img/svg'/name,encoding='unicode')
style=element('style');style.text='''
.butter-gauge,.butter-valve{animation:butter-spin 3s linear infinite;transform-box:view-box}
.butter-milk-wave{animation:butter-wave 2.3s ease-in-out infinite}
.butter-lamp{animation:butter-flash .8s ease-in-out infinite alternate}

.butter-roller-row{animation:butter-roller-row 1.2s linear infinite}
.butter-flow{stroke-dasharray:4 16;animation:butter-pump 1.4s linear infinite}

@keyframes butter-spin{to{transform:rotate(360deg)}}
@keyframes butter-wave{0%,100%{transform:scaleY(.96)}50%{transform:scaleY(1.06)}}
@keyframes butter-flash{to{fill:#fff46a}}


@keyframes butter-roller-row{to{transform:translateX(34.7px)}}
@keyframes butter-pump{to{stroke-dashoffset:-62}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
''';r.insert(0,style);r.set('class','butter-running')
E.ElementTree(r).write(p/'img/svg/milk-butter-animated.svg',encoding='unicode')
