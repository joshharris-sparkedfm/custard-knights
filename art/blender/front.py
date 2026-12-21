"""Bake the three 50v50 fields. Export coordinates from game/mass-battle.js.
node -e "require('fs').writeFileSync('build/orchard/fields.json',JSON.stringify(require('./game/mass-battle.js').fields))"
blender -b --factory-startup --python-exit-code 1 -P art/blender/front.py -- brawl ctf siege
"""
from pathlib import Path
import json,sys
base=Path(__file__).resolve().parent
# Reuse the cinematics' Cycles palette, spatial noise, bevels and fixtures.
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
dest=root/'build/orchard'
fields=json.loads((dest/'fields.json').read_text('utf8'))
pick=random.choice
def lozenge(m,x,y,z,w,h):
 return geom(m,'box',x,y,z,w,w,h,.65,rz=pi/4)
def hedge(x,y,k=1,side=0):
 for i in range(7):
  a=i*2.4
  ball(pick(['moss','leaf','sage']),x+cos(a)*k*16,y+sin(a)*k*14,11*k,29*k,28*k,29*k)
 for i in range(8):
  a=i*2.4
  ball(pick(['sun','bud','cream']),x+cos(a)*19*k,y+sin(a)*16*k,20*k,6*k,6*k,7*k)
def tree(x,y,cool=False):
 k=pick([.97,1,1.03])
 # Five spreading limbs support layered clusters of foliage.
 drum('oak',x,y,45,13,84)
 drum('gold',x,y,27,14,4)
 for j in range(5):
  a=j*pi*.4
  arm=geom('wood','ring',x+cos(a)*15,y+sin(a)*12,54,10,10,49,.6,ry=.83,rz=-a)
 for i in range(32):
  a=i*2.39996
  radius=math.sqrt(i/32)*50*k
  u=x+cos(a)*radius;v=y+sin(a)*radius*T
  z=(143-1.16*radius+random.randint(-8,8))*k
  col=pick(['sage','moss','patina','teal'] if cool else ['leaf','grass','tips','moss'])
  ball(col,u,v,z,43,46,44)
  if i>6:
   for j in range(3):
    ball(pick(['sage','tips'] if cool else ['leaf','tips']),u+random.randint(-14,14),v+random.randint(-12,12),z+16,16,17,17)
   if i%2:
    ball('glint' if cool else 'pink',u-7,v+15,z+12,10,10,11)
    ball('linen',u-9,v+15,z+16,3,3,3)
 for side in [-1,1]:hedge(x+side*33,y+14,.84)
def stall(x,y,tint):
 slab('oak',x,y,25,109,67,40,3)
 slab('cedar',x,y,47,118,78,7,1.5)
 for dx in [-48,48]:
  for dy in [-26,18]:slab('wood',x+dx,y+dy,75,7,7,69)
 for j in range(9):
  u=x+(j-4)*14;col='linen' if j%2 else tint
  for sign in [-1,1]:geom(col,'box',u,y+sign*17,115,14,52,6,1,rx=sign*.54)
  ball(col,u,y+35,100,14,10,21)
  for d in [17,29]:ball(['bread','pink','yellow'][j//3],u,y+d,55,13,12,13)
 for s in [-1,1]:
  lantern(x+s*50,y+34,34,.53)
  hedge(x+s*41,y+41,.52)
def street(f):
 for y in f['lanes']:
  r=f['road']
  slab('iron' if locks else 'oak',1600,y,.4,2400,2*r+4,4)
  # Split paving at rivers, where the bridge deck is raised.
  pave(400,y-r+6,2400,2*r-12,['slab','stone','slate'] if locks else ['clay','peach','sand'],80,(2*r-12)/5,4)
  for s in [-1,1]:
   for j in range(40):
    a=430+j*60
    slab('bronze' if locks else 'gilt',a,y+s*(r-3),4,59,9,9,1)
    slab('glint' if j%5==2 else 'brass',a,y+s*(r-3),9,53,2,1,.2)
   for j in range(12):
    a=500+j*200
    if abs(a-1600)<245 and y==900:continue
    for side in [-1,1]:slab('gilt',a+side*12,y+s*(r-21),4.4,13,2,1,.15,rz=side*.57)
    lozenge('brass',a,y+s*(r-21),4.6,7,1.3)
def plaza():
 x,y=1600,900
 # Build a stepped octagonal dais. The outer trim is a low kerb.
 for z,size,m in [(6,438,'bronze'),(8,426,'gilt'),(9,416,'iron' if locks else 'velvet'),(10,394,'brass'),(11,384,'deep')]:
  drum8=geom(m,'ring',x,y,z,size,size/T,3,.7,rz=0)
 for i in range(-5,6):
  for j in range(-5,6):
   if math.hypot(i,j)>5.2:continue
   col=pick(['stone','slate','slab'] if locks else ['clay','sand','peach'])
   if abs(i)+abs(j)==5:col='bronze' if locks else 'gilt'
   slab(col,x+i*33,y+j*33,11.5,32.6,32.6,4,.95)
 # Inlaid sunburst with a dark centre for the live faction emblem.
 for i in range(16):
  a=i*pi/8
  for r,w,depth,m in [(202,8,6,'glint'),(149,5,21 if i%2 else 40,'gilt'),(93,6,9,'brass')]:
   geom(m,'box',x+cos(a)*r,y+sin(a)*r,14,depth,w,1,.22,rz=-a)
 for r,z,m in [(104,14.3,'bronze'),(100,15,'gilt'),(95,15.6,'nightblue' if locks else 'velvet')]:
  geom(m,'ring',x,y,z,r*2,r*2/T,1.2,.25)
def basin(x,y,r):
 for m,z,k in [('bronze',4,1.14),('gilt',8,1.08),('iron' if locks else 'moss',10,1)]:
  geom(m,'ring',x,y,z,2*r*k,2*r*k,8,1.4)
def lawns(f):
 slab('slate' if locks else 'grass',1600,900,-6,3230,1840,10)
 for j in range(1990):
  x=random.randrange(0,3200);y=random.randrange(145,1655)
  if min(abs(y-a) for a in f['lanes'])<f['road']+7:continue
  if locks:
   slab(pick(['slab','stone','slate']),x,y,-1,18,8,2,.4,rz=pick([0,.07,-.09]))
  else:
   ang=random.random()*pi
   slab(pick(['sage','moss','tips']),x,y,-1,3,9,1,.18,rz=ang)
   if not j%6:
    for i in range(3):ball(pick(['sun','linen','bud']),x+cos(i*2)*5,y+sin(i*2)*4,1,4,4,4)
 for y in [181,1619]:
  slab('bronze',1600,y,0,3204,84,7)
  for sign in [-1,1]:slab('gilt',1600,y+sign*39,6,3204,5,9)
  for i in range(40):
   x=40+80*i
   if locks:
    slab('slab',x,y,15,78,64,24,3)
    if i%3==1:lantern(x,y,28,.8)
   elif i%4==0:lantern(x,y,5,.88)
   else:hedge(x,y,1.25)
 for x in [267,2933]:
  for z,w,d,m in [(4,402,329,'bronze'),(6,390,318,'gilt'),(8,375,303,'slate' if locks else 'clay')]:slab(m,x,900,z,w,d,5,2)
  pave(x-184,754,368,292,['stone','slate'] if locks else ['peach','sand'],46,36.5,13)
  for u in [-181,181]:
   for v in [-142,142]:lantern(x+u,900+v,11,.8)
def tower(x,y,spire):
 for z,w,h,m in [(16,99,17,'iron'),(47,86,55,'stone'),(70,92,11,'bronze'),(84,77,24,'velvet'),(99,85,10,'gilt')]:
  slab(m,x,y,z,w,w*.76,h,3)
 if spire:
  geom('patina','cap',x,y,142,116,116,84)
  ball('gold',x,y,183,14,14,14)
 else:
  for j in range(8):
   a=j*pi/4
   slab('slab',x+42*cos(a),y+32*sin(a),109,20,16,18,1)
  drum('bronze',x,y,107,29,22)
  drum('lamp',x,y,118,25,4)
  for i in range(8):ball('lamp',x+14*cos(i*2.4),y+12*sin(i*2.4),121+i,12,12,10+i*2)
  light(x,y,153,48,(1,.24,.041),28)
 for s in [-1,1]:
  slab('bronze',x+s*34,y+32,51,9,9,61)
  lantern(x+s*34,y+39,56,.43)
 slab('deep',x,y+34,50,20,6,32,1)
 slab('lamp',x,y+38,49,11,4,25,.7)
def mill(x,y):
 drum('brick',x,y,62,44,107)
 for z in [13,60,108]:drum('wood',x,y,z,48,9)
 geom('teal','cap',x,y,138,119,119,73)
 drum('gold',x,y,173,6,18)
 for dx in [-19,19]:slab('lamp',x+dx,y+30,53,10,6,18)
 ball('brass',x,y+39,104,21,21,21)
 # The blades rotate at runtime.
def canal(f,cx):
 half=f['half']
 slab('river',cx,900,11,2*half,1804,8)
 for j in range(360):
  x=cx+random.randint(-half+10,half-10);y=random.randrange(1800)
  slab(pick(['teal','jade','river']),x,y,15,24,3,1,.3,rz=pick([0,.07,-.07]))
 for s in [-1,1]:
  a=cx+half*s
  for j in range(40):
   y=j*45+22
   if min(abs(y-r) for r in f['lanes'])<f['road']+14:continue
   slab(pick(['slab','slate','stone'] if locks else ['sand','clay','moss']),a,y,12,24,44,26,3)
   if j%4==0:
    if locks:lantern(a,y,24,.68)
    else:hedge(a,y,.88)
   if not locks:
    for k in range(3):
     ball(pick(['leaf','sage']),a-s*(21+k*5),y+k*7,16,15,19,4)
    if j%2==0:ball('pink',a-s*26,y+9,19,7,8,6)
 for y in f['lanes']:
  r=f['road']
  for j in range(2*int((half+36)/26)+1):
   x=cx+(j-int((half+36)/26))*26
   slab(pick(['woodlight','plank','cedar']),x,y,18,25.6,2*r,14,1.5)
   for h in [-1,1]:drum('bronze',x,y+h*(r-15),26,3.5,3)
  for h in [-1,1]:
   v=y+h*(r-1)
   slab('oak',cx,v,28,half*2+79,12,17,2)
   slab('gold',cx,v,37,half*2+81,7,4)
   for s in [-1,1]:
    x=cx+s*(half+31)
    drum('bronze',x,v,27,17,48)
    drum('gilt',x,v,52,19,6)
    lantern(x,v,54,.8)
def bake(mode):
 global locks
 locks=mode=='siege'
 f=fields[mode]
 render('tour-front')
 sc.render.resolution_x=3200;sc.render.resolution_y=1800
 sc.cycles.samples=6;sc.cycles.max_bounces=2;sc.render.threads=16
 sc.world.color=(.115,.121,.216) if locks else (.201,.208,.272)
 print('Building',mode,flush=True)
 lawns(f);street(f)
 if mode!='ctf':plaza()
 for cx in f['rivers']:canal(f,cx)
 for prop in f['props']:
  x,y,r,i=[prop[k] for k in ('x','y','r','i')]
  basin(x,y,r)
  if locks:tower(x,y,i==7)
  elif i==4:mill(x,y)
  elif i in (5,10):stall(x,y,'teal' if mode=='ctf' else 'berry' if i==5 else 'yellow')
  else:tree(x,y,mode=='ctf')
 for x,y,z,power,tint,size in ([(410,1480,990,1660,(1,.62,.33),8),(2460,1510,1350,2360,(.68,.59,1),8),(1340,0,820,799,(1,.43,.21),5)] if locks else [(350,1250,1270,2700,(1,.78,.53),9),(2190,1790,1670,3410,(.7,.8,1),10),(1821,40,985,2200,(1,.72,.44),7)]):
  bpy.ops.object.light_add(type='AREA',location=point(x,y,z));l=bpy.context.object
  l.data.energy=power;l.data.color=tint;l.data.shape='DISK';l.data.size=size
  l.rotation_euler=(Vector(point(1600,900,0))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.light_add(type='SUN',location=point(0,0,1000))
 ob=bpy.context.object;ob.data.angle=.24;ob.data.energy=1.02 if locks else 1.54
 ob.data.color=(.62,.67,1) if locks else (1,.872,.712) if mode=='brawl' else (.695,.924,1)
 ob.rotation_euler=Vector((.8,-.45,-1)).to_track_quat('-Z','Y').to_euler()
 center=Vector(point(1600,900,0));bpy.ops.object.camera_add(location=center+Vector((0,-H*33,T*33)))
 cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=32
 cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=str(dest/(mode+'.png'))
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
 sc.render.image_settings.compression=14
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/(mode+'.blend')),compress=True)
 bpy.ops.render.render(write_still=True)
for mode in sys.argv[sys.argv.index('--')+1:]:bake(mode)
