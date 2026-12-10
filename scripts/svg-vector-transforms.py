"""Flatten Figma's orthographic HTML transforms into native SVG matrices."""
import copy
import math
import re
import xml.etree.ElementTree as E

SVG = 'http://www.w3.org/2000/svg'
def flatten_html_transforms(root):
    def identity(): return [[float(i == j) for j in range(4)] for i in range(4)]
    def multiply(a, b): return [[sum(a[i][k]*b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    for parent in list(root.iter()):
        for foreign in list(parent):
            if not foreign.tag.endswith('foreignObject'): continue
            for div in foreign.iter():
                style = div.get('style', '')
                match = re.search(r'(?:^|;)transform:([^;]+)', style)
                if not match: continue
                width = float(re.search(r'width:([\d.]+)px', style)[1])
                height = float(re.search(r'height:([\d.]+)px', style)[1])
                matrix = identity()
                for name, raw in re.findall(r'(\w+)\(([^)]+)\)', match[1]):
                    values = [v.strip() for v in raw.split(',')]
                    operation = identity()
                    if name == 'matrix':
                        a,b,c,d,x,y = map(float, values)
                        operation[0] = [a,c,0,x]; operation[1] = [b,d,0,y]
                    elif name == 'translate':
                        for axis, size in [(0,width),(1,height)]:
                            v=values[axis];operation[axis][3]=float(v.rstrip('%px'))*(size/100 if v.endswith('%') else 1)
                    elif name == 'translateZ': operation[2][3]=float(values[0].removesuffix('px'))
                    elif name in ('rotateX','rotateY','rotateZ'):
                        angle=math.radians(float(values[0].removesuffix('deg')));c,s=math.cos(angle),math.sin(angle)
                        a,b={'rotateX':(1,2),'rotateY':(2,0),'rotateZ':(0,1)}[name]
                        operation[a][a]=operation[b][b]=c;operation[a][b]=-s;operation[b][a]=s
                    else: raise ValueError('Unsupported Figma transform: '+name)
                    matrix=multiply(matrix,operation)
                group=E.Element('{'+SVG+'}g',{'transform':'matrix('+ ' '.join(f'{v:.8g}' for v in [matrix[0][0],matrix[1][0],matrix[0][1],matrix[1][1],matrix[0][3],matrix[1][3]]) +')'})
                for svg in div:
                    if svg.tag=='{'+SVG+'}svg':
                        for child in svg:group.append(copy.deepcopy(child))
                parent.insert(list(parent).index(foreign),group)
            parent.remove(foreign)
