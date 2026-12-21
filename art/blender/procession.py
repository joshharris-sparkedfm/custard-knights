"""Dress the lit Factions sets. Run after lantern_front.py.
blender -b --factory-startup --python-exit-code 1 -P art/blender/procession.py -- brawl ctf siege
All upright details belong to existing prop footprints. The lanes remain clear.
"""
from pathlib import Path
base=Path(__file__).resolve().parent
exec(compile((base/'lantern_front.py').read_text('utf8').split('def stage(mode):')[0],'lantern_front.py','exec'))
plate=dest
dest=root/'build/chapel/procession'
dest.mkdir(exist_ok=True)
pick=random.choice

def inlay(m,x,y,z,w,d,h=.95,a=0):
 return slab(m,x,y,z,w,d,h,.22,a)

def disc(m,x,y,z,r,h=1):
 return geom(m,'ring',x,y,z,r*2,r*2/T,h,.28)

def along(m,x,y,z,dx,dy,width,height):
 return geom(m,'box',x,y,z,math.hypot(dx,dy/T),width,height,.35,rz=-math.atan2(dy/T,dx))

def garden(x,y,k):
 # Warm little pools on the correct side of the planter rim.
 for side in [-1,1]:
  xx=x+side*47
  ball('fern',xx,y+19,19,23,26,20)
  for n in range(5):
   ang=1.3*n
   ball('marigold' if k else 'anemone',xx+7*cos(ang),y+19+6*sin(ang),29+3*sin(n),7,8,6)
  if side==k*2-1:
   lantern(x+side*38,y+34,17,.77)
 # Fruit hangs in clusters near the edges of the canopy.
 for i in range(13):
  a=i*2.4;r=random.randrange(22,57)
  xx=x+cos(a)*r;yy=y+sin(a)*r*T
  z=163-1.01*r
  ball(pick(['cider','marigold'] if k else ['plum','cider']),xx,yy,z,11,11,13)
  geom('fern','ball',xx+3,yy,z+7,9,5,3,ry=-.42,rz=a)

def fair_stall(x,y,k):
 # Hand-painted ridge board, copper finials, rope hangers and a shop crest.
 for s in [-1,1]:
  xx=x+s*59
  ball('brass',xx,y,134,10,10,11)
  geom('bronze','cap',xx,y,145,7,7,16)
  slab('bronze',xx,y+32,65,5,6,70)
  for z in [42,77,96]:drum('brass',xx,y+32,z,5,4)
  slab('woodcut',x+s*43,y+50,33,35,18,16,2)
  for j in range(3):
   ball(['loaf','cider','plum','marigold'][k],x+s*43+10*j-10,y+50,42,11,13,11)
 slab('woodcut',x,y,130,129,7,6)
 inlay('brass',x,y,134,116,2)
 # Shield embossed with a loaf, an apple, grapes or a little sun.
 for m,r,z in [('bronze',23,124),('brass',21,126),('store'+str(k),18,128)]:
  disc(m,x,y+29,z,r,2.1)
 yy=y+29
 if k==0:
  ball('loaf',x,yy,131,28,20,8)
  for i in [-7,0,7]:inlay('linen',x+i,yy,135,2,9,.9,-.43)
 elif k==1:
  for d in [-4,4]:ball('cider',x+d,yy,132,15,22,9)
  inlay('fern',x+4,yy-9,135,11,5,1,.3)
 elif k==2:
  for i in range(3):
   for j in range(3-i):ball('plum',x+8*j-8+i*4,yy-6+i*7,132,9,11,8)
 else:
  for i in range(8):
   a=pi*i/4;inlay('gold',x+10*cos(a),yy+10*sin(a),131,6,3,1,-a)
  disc('marigold',x,yy,132,7)
 light(x,y+61,112,13,(1,.56,.22),30)

def verge(x,y,mode):
 # A broken apron of flat cobbles stops at the solid footprint.
 for i in range(16):
  a=pi*i/8+random.uniform(-.036,.036)
  r=random.randrange(64,69)
  xx=x+r*cos(a);yy=y+T*r*sin(a)
  inlay(pick(['flag0','flag1','flag2']),xx,yy,.11,random.randint(17,23),random.randint(9,18),2.2,-a+pi/2)
 for i in range(21):
  a=random.uniform(0,2*pi);r=random.randrange(76,113)
  xx=x+cos(a)*r;yy=y+T*r*sin(a)
  if any(abs(xx-cx)<f['half']+2 for cx in f['rivers']):continue
  if mode!='siege':
   ball(pick(['fern','thyme']),xx,yy,.55,random.randrange(7,17),random.randrange(6,11),3)
   if i%3==0:
    for s in [-1,1]:
     geom('fern','ball',xx+s*4,yy,3,3,6,12,ry=.72*s,rx=random.uniform(-.7,.7))
    ball(pick(['anemone','marigold','cider']),xx,yy,6,5,5,4)
  elif i%3==0:inlay('lead',xx,yy,1.6,6,4,1.4,a)

def ribbon():
 # Dull woven ornament below boots. The brass bell already occupies midfield.
 for lane in f['lanes']:
  for side in [-1,1]:
   for i in range(9):
    x=1600+side*(302+i*106)
    if x<450 or x>2750:continue
    def stitch(xx,yy,dx,dy,w,m):
     z=7.64+.51*sin(xx*.069)+.18*sin(xx*.156)
     along(m,xx,yy,z,dx,dy,w,.48)
    for s in [-1,1]:
     for n in (-1,1):
      stitch(x+n*16,lane+s*16,32,-n*s*16,2.42,'braid')
      stitch(x+n*38,lane+s*12,12,-n*s*9,2.5,'braid')
     stitch(x,lane+s*24,9,0,2.8,'gilt')
    for k in range(4):
     a=k*pi/2+pi/4
     stitch(x+6*cos(a),lane+6*sin(a),11*sin(a),-11*cos(a),3,'braid')
   # Soft wear gathered along the runner edges.
   for j in range(135):
    x=pick(range(431,2770));y=lane+side*(f['road']+random.randint(4,34))
    if lane==900 and abs(x-1600)<235:continue
    inlay(pick(['fern','thyme','flag0']),x,y,-.26,random.randint(5,16),random.randint(2,7),.96,random.random())

def shoal(cx,mode):
 # Pigment, stone and broken glints under the water, brighter near the banks.
 # Use the deck and water heights of front.py, including the projected lip.
 r=f['half']
 locks=mode=='siege'
 m=mat['flood'].copy();m.name='Deep current '+str(cx)
 nodes=m.node_tree.nodes;link=m.node_tree.links.new
 pos=nodes.new('ShaderNodeNewGeometry').outputs['Position']
 axis=nodes.new('ShaderNodeSeparateXYZ');link(pos,axis.inputs[0])
 def op(name,a,b=0):
  n=nodes.new('ShaderNodeMath');n.operation=name;link(a,n.inputs[0])
  if type(b) in (int,float):n.inputs[1].default_value=b
  else:link(b,n.inputs[1])
  return n.outputs[0]
 u=op('DIVIDE',op('ABSOLUTE',op('SUBTRACT',axis.outputs[0],(cx-640)/100)),r/100)
 scale=nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
 link(pos,scale.inputs[0]);scale.inputs[1].default_value=(.67,2.65,1)
 noise=nodes.new('ShaderNodeTexNoise');link(scale.outputs[0],noise.inputs[0])
 noise.inputs['Scale'].default_value=2.35;noise.inputs['Detail'].default_value=4
 fac=noise.outputs['Fac']
 band=op('ADD',op('MULTIPLY',u,.71),op('MULTIPLY',fac,.58))
 ramp=nodes.new('ShaderNodeValToRGB');link(band,ramp.inputs[0])
 ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
 colors=['0d3542','105462','1c746e','579a87','8db698'] if locks else ['163c60','185779','207b89','47a495','96c5ae']
 for j,col in enumerate(colors):
  a=ramp.color_ramp.elements[0] if not j else ramp.color_ramp.elements.new([0,.41,.67,.89,1][j])
  a.color=tuple((int(col[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1,)
 shade=nodes.get('Principled BSDF')
 link(ramp.outputs[0],shade.inputs['Base Color'])
 shade.inputs['Roughness'].default_value=.32
 for o in list(sc.objects):
  if o.type=='MESH' and o.active_material==mat['flood'] and abs(o.location.x*100+640-cx)<r+1:
   o.material_slots[0].link='OBJECT';o.material_slots[0].material=m
 for y in f['lanes']:
  for sign in [-1,1]:
   edge=y+sign*(f['road']-22)+16
   for d in [0,6]:
    inlay('bronze' if d==0 else 'gilt',cx,edge+sign*d,25.75,r*2+19,5 if d==0 else 2)
   for n in range(-r+24,r,47):
    drum('gilt',cx+n,edge,27.2,3.4,1.7)
   for s in [-1,1]:
    x=cx+s*(r+12)
    inlay('lead',x,edge-sign*16,26,17,48,1.2)
    for off in [0,31]:disc('brass',x,edge-sign*off,27.1,4.8)
    for j in range(3):
     along('gilt',x-s*19,y+j*11-11+sign*8+16,26.55,12,-s*11*sign,3,1.3)
 # Mineral seams and broken glints follow the banks. Leave the lanes dry.
 for i in range(236):
  y=random.randrange(187,1610)
  if any(abs(y-ly)<f['road']+32 for ly in f['lanes']):continue
  side=pick([-1,1])
  x=cx+side*(r-9-random.random()**2*r*.52)
  inlay(pick(['foam','shallows','lead','shallows']),x,y,15.9,random.uniform(6,19),random.uniform(1,2.5),.63,random.uniform(-.19,.19))
  if i%4==0:
   ball(pick(['riverstone','moss','shallows']),cx+side*(r-random.randint(12,25)),y,15.4,random.randint(8,22),14,8)

def waterfront(mode):
 surf=runpy.run_path(str(base/'vesper_fields.py'),init_globals=globals())['surface']
 surf('foam','9fbca9',.46,.12)
 surf('shallows','498b8c',.36,.21)
 for cx in f['rivers']:shoal(cx,mode)
 for p in f['props']:
  x,y,i=p['x'],p['y'],p['i']
  if i==3:garden(x,y,0)
  if i==4:
   # Loaded sacks, strapped barrels and a warm inspection lamp on each mill.
   for s in [-1,1]:
    for j in range(3):
     a=x+s*(24+j*11);b=y+48-j*7
     ball('linen',a,b,19,23,24,28)
     drum('woodcut',a,b,31,5,4)
     ball('loaf',a,b,34,9,8,8)
   lantern(x,y+45,18,.61)
   light(x,y+71,68,21,(1,.44,.19),26)
  if i==6:
   # The foundry drains sit flush between walkable paving slabs.
   for side in [-1,1]:
    for j in range(4):
     yy=y+side*(77+33*j)
     if min(abs(yy-ly) for ly in f['lanes'])<f['road']+23:continue
     inlay('iron',x,yy,1.65,28,32,1.8)
     for dx in [-11,11]:
      inlay('bronze',x+dx,yy,2.85,3,32)
     for d in [-11,0,11]:
      inlay('lead',x,yy+d,3.6,26,6,2.8)
      if j==0:inlay('brass',x,yy+d+4,3.12,15,2)
    # Brass fittings and a band around the firebox.
    drum('bronze',x+side*36,y+14,68,8,81)
    for z in [36,78,108]:drum('brass',x+side*36,y+14,z,10,6)
    for j in range(3):slab('brass',x+side*19,y+39,41+j*10,7,3,5)
   light(x,y+55,64,18,(1,.22,.051),26)

def dress(mode):
 global sc,shapes,mat,f
 bpy.ops.wm.open_mainfile(filepath=str(plate/(mode+'.blend')))
 sc=bpy.context.scene
 sc.render.threads_mode='FIXED';sc.render.threads=12
 sc.cycles.samples=16
 shapes={};mat={m.name:m for m in bpy.data.materials}
 f=json.loads((source/'fields.json').read_text('utf8'))[mode]
 random.seed(1304)
 surf=runpy.run_path(str(base/'vesper_fields.py'),init_globals=globals())['surface']
 for name,col in dict(moss='567249',riverstone='5b6877',cider='d33532',plum='502655',marigold='efad39',anemone='e6bdad',loaf='c37631',
  fern='637343',thyme='425249',woodcut='743d29',braid='9e4c42',store0='99353b',store1='245858',
  store2='b26432',store3='563153',flag0='5e4c49',flag1='856351',flag2='675452',brass='d99142',
  linen='fbe3b6',gilt='bc7841',gold='f4b648',bronze='76442c',lead='454257',oak='472a21',teal='326565',iron='342038').items():
  if name not in mat:surf(name,col,.52,.04,3.8,.27)
 stalls=[p for p in f['props'] if p['i'] in (5,10)]
 for p in stalls:p['kind']=int(p['y']>900)*2+int(abs(p['x']-1600)<900)
 for o in list(sc.objects):
  if o.type!='MESH' or not o.active_material:continue
  x=o.location.x*100+640;y=440-o.location.y*100*T;z=o.location.z*100
  if mode=='brawl' and 99<z<120 and o.active_material.name in ['berry','yellow']:
   for p in stalls:
    if abs(p['x']-x)<80 and abs(p['y']-y)<41:
     o.material_slots[0].link='OBJECT';o.material_slots[0].material=mat['store'+str(p['kind'])]
     break
 for p in f['props']:
  x,y,i=p['x'],p['y'],p['i']
  verge(x,y,mode)
  if i in (5,10):fair_stall(x,y,p['kind'])
  if i==2:garden(x,y,int(x>1600)^(y>900))
 if mode=='brawl':ribbon()
 else:waterfront(mode)
 sc.render.filepath=str(dest/(mode+'.png'))
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/(mode+'.blend')),compress=True)
 bpy.ops.render.render(write_still=True)

if __name__=='__main__':
 for mode in sys.argv[sys.argv.index('--')+1:]:dress(mode)
