"""Animate the supplied cheese factory without replacing its original artwork."""
from pathlib import Path
import copy
import xml.etree.ElementTree as E

N = 'http://www.w3.org/2000/svg'
E.register_namespace('', N)
E.register_namespace('xlink', 'http://www.w3.org/1999/xlink')
base = Path(__file__).resolve().parents[1] / 'img/svg'
root = E.parse(base / 'milk-factory-level-3.svg').getroot()
source = copy.deepcopy(root)
scene, defs = root[0][2], root[-1]
nodes = list(scene)
scene.set('data-dairy-factory','')

def el(tag, attrs=None, parent=None):
    node = E.Element(f'{{{N}}}{tag}', attrs or {})
    if parent is not None:
        parent.append(node)
    return node

def group(indices, attrs=None):
    node = el('g', attrs)
    for index in indices:
        if nodes[index].tag != f'{{{N}}}mask':
            node.append(copy.deepcopy(nodes[index]))
    return node

# Original masks remain fixed in document space, outside each moving group.
for parent in list(scene.iter()):
    for child in list(parent):
        if child.tag == f'{{{N}}}mask':
            defs.append(copy.deepcopy(child))
            parent.remove(child)

# Export a complete original cheese wheel for the live sale controls.
wheel = group(range(190, 199))
import runpy
runpy.run_path(str(Path(__file__).with_name('svg-vector-transforms.py')))['flatten_html_transforms'](wheel)
icon = el('svg', {'viewBox': '131 453 165 83', 'fill': 'none'})
icon.append(copy.deepcopy(defs))
icon.append(copy.deepcopy(wheel))
E.ElementTree(icon).write(base / 'cheese-wheel-original.svg', encoding='unicode')

# Reuse the same perspective belt geometry for both its seams and products.
belt_clip = el('clipPath', {'id': 'cheese-belt-clip'}, defs)
belt_shape=copy.deepcopy(nodes[181])
for attribute in ['mask','stroke','stroke-width']:belt_shape.attrib.pop(attribute,None)
belt_shape.set('fill','white');belt_clip.append(belt_shape)
door_clip = el('clipPath', {'id': 'cheese-door-clip'}, defs)
door_shape = copy.deepcopy(nodes[130]); door_shape.attrib.pop('mask', None)
door_clip.append(door_shape)
scene.clear()
scene.set('clip-path', source[0][2].get('clip-path'))
for index, node in enumerate(nodes):
    if 3 <= index <= 34: continue # Shared interactive resident.
    if node.tag == f'{{{N}}}mask': continue
    if index == 35: machine = el('g', {'class': 'cheese-machine'}, scene)
    layer = machine if 35 <= index <= 166 else scene
    if 184 <= index <= 225:
        if index == 184:
            static_seams=group(range(184,190),{'class':'cheese-static-seams'})
            scene.append(static_seams)
            seams = el('g', {'clip-path': 'url(#cheese-belt-clip)', 'class': 'cheese-running'}, scene)
            for slot in range(8):
                moving = el('g', {'class': 'cheese-belt-seam', 'style': f'--travel-delay:-{slot * 1.125}s'}, seams)
                el('rect', {'x':'-105','y':'-.353369','width':'210','height':'.706738','fill':'black'}, moving)
            products = el('g', {'clip-path': 'url(#cheese-belt-clip)', 'class': 'cheese-running'}, scene)
            for slot in reversed(range(3)):
                moving = el('g', {'class': 'cheese-wheel-motion', 'style': f'--travel-delay:{slot * 3}s'}, products)
                original = el('g', {'transform': 'translate(-204.641 -534.818)'}, moving)
                original.append(copy.deepcopy(wheel))
            static_products = group(range(190, 226), {'class': 'cheese-reduced-products'})
            products.append(static_products)
            # The supplied grey doorway becomes a shutter, clipped inside its arch.
            opening = el('g', {'clip-path': 'url(#cheese-door-clip)'}, scene)
            shutter = group([128, 130], {'class': 'cheese-shutter'})
            shutter[0].set('fill','#FFE270')
            for y in range(274,355,13):
                el('path',{'d':f'M160 {y}H241','stroke':'black','stroke-width':'.706738'},shutter)
            opening.append(shutter)
        continue
    if index in (128, 129, 130):
        if index == 128:
            back = copy.deepcopy(nodes[130]); back.set('fill', '#393939'); back.attrib.pop('stroke', None)
            layer.append(back)
        continue
    if index >= 226:
        node.set('data-dairy-stack-slot', str(index - 226))
        node.set('style', 'visibility:hidden')
    if index in (136, 139, 142):
        cx = {136: '172.165', 139: '199.147', 142: '225.402'}[index]
        moving = el('g', {'class': 'cheese-needle', 'style': f'transform-origin:{cx}px 231.099px;--needle-duration:{2.3 + (index-136)*.19}s'}, layer)
        moving.append(node)
        continue
    if index == 48:
        node.set('class','cheese-funnel-milk')
    if index == 101:
        node.set('class', 'cheese-steam')
    if index in (118, 119, 120):
        node.set('class', 'cheese-lamp')
    if index == 158:
        flag = el('g', {'class': 'cheese-flag'}, layer)
        for part in range(158, 165): flag.append(nodes[part])
    if 158 <= index < 165:
        continue
    layer.append(node)

# Leave shared live controls and header outside the illustration.
for node in list(root[0])[3:]: root[0].remove(node)
style = el('style')
style.text = '''
.cheese-funnel-milk{transform-origin:89px 215px;animation:cheese-milk-wave 2.2s ease-in-out infinite}
.cheese-steam{opacity:0}
.cheese-running{visibility:hidden}
.cheese-operating .cheese-static-seams{animation:cheese-hide 0s calc(6s + var(--cheese-startup-offset,0s)) forwards}
.cheese-reduced-products{display:none}
.cheese-operating .cheese-machine{animation:cheese-machine-shake .24s ease-in-out var(--cheese-startup-offset,0s) infinite}
.cheese-operating .cheese-running{animation:cheese-reveal 0s calc(6s + var(--cheese-startup-offset,0s)) forwards}
.cheese-belt-seam,.cheese-wheel-motion{--delay:calc(6s + var(--cheese-startup-offset,0s) + var(--travel-delay));animation-play-state:paused}
.cheese-operating .cheese-belt-seam{animation:cheese-belt-travel 9s cubic-bezier(.45,.24,.75,.52) var(--delay) infinite backwards}
.cheese-operating .cheese-wheel-motion{animation:cheese-wheel-travel 9s linear var(--delay) infinite backwards}
.cheese-operating .cheese-shutter{animation:cheese-shutter-open 2s ease-in-out calc(4s + var(--cheese-startup-offset,0s)) both}
.cheese-operating .cheese-needle{animation:cheese-spin var(--needle-duration) linear var(--cheese-startup-offset,0s) infinite}
.cheese-operating .cheese-lamp{animation:cheese-blink 1.12s steps(1,end) infinite}
.cheese-operating .cheese-steam{transform-origin:305px 172px;animation:cheese-steam 3.2s ease-out infinite}
.cheese-operating .cheese-flag{transform-origin:237px 112px;animation:cheese-flag 1.8s ease-in-out infinite}
@keyframes cheese-machine-shake{0%,100%{transform:translateX(-.45px)}50%{transform:translateX(.45px)}}
@keyframes cheese-hide{to{visibility:hidden}}
@keyframes cheese-milk-wave{0%,100%{transform:translateY(-1.4px) scaleY(.65)}50%{transform:translateY(1.4px) scaleY(1.5)}}
@keyframes cheese-reveal{to{visibility:visible}}
@keyframes cheese-belt-travel{from{transform:translate(200.4px,317px) scale(.37)}to{transform:translate(200.4px,548px) scale(1.06)}}
@keyframes cheese-wheel-travel{0%{transform:translate(200.4px,317px) scale(.38);opacity:0;filter:brightness(.4)}5%{opacity:1}42%{filter:brightness(1)}85%{opacity:1}94%{opacity:0}100%{transform:translate(200.4px,548px) scale(.8);opacity:0;filter:brightness(1)}}
@keyframes cheese-shutter-open{from{transform:translateY(0)}to{transform:translateY(-96px)}}
@keyframes cheese-spin{to{transform:rotate(360deg)}}
@keyframes cheese-blink{50%{fill:#ffce33}}
@keyframes cheese-steam{0%{transform:translateY(10px) scale(.7);opacity:0}35%{opacity:.85}100%{transform:translateY(-9px) scale(1.12);opacity:0}}
@keyframes cheese-flag{25%{transform:skewY(8deg) scaleY(.96)}75%{transform:skewY(-8deg) scaleY(1.04)}}
@media(prefers-reduced-motion:reduce){.cheese-operating .cheese-shutter{animation-duration:0s;animation-delay:calc(6s + var(--cheese-startup-offset,0s))}.cheese-operating :is(.cheese-funnel-milk,.cheese-machine,.cheese-needle,.cheese-lamp,.cheese-steam,.cheese-flag){animation:none}.cheese-operating :is(.cheese-wheel-motion,.cheese-belt-seam){animation:none;display:none}.cheese-operating .cheese-reduced-products{display:inline;visibility:hidden;animation:cheese-reveal 0s calc(9.6s + var(--cheese-startup-offset,0s)) forwards}}
'''
root.insert(0, style)
E.ElementTree(root).write(base / 'milk-cheese-animated.svg', encoding='unicode')
