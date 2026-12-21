"""Bake overhead sets in exact campaign coordinates. Ground units are 100 screen pixels.
The near edge of a prop is anchored to its collision edge. Each field has a separate matching perimeter set.
blender -b --factory-startup -P art/blender/field.py -- bakery bridge rind
"""
from pathlib import Path
import sys,bpy,random,math
from math import sin,cos,pi,sqrt
from mathutils import Vector
base=Path(__file__).resolve().parent
root=base.parents[1]
out=root/'build/hearthside';out.mkdir(exist_ok=True,parents=True)
T=.758;H=sqrt(1-T*T)
def point(x,y,z):return ((x-640)/100,(440-y)/(T*100),z/100)
def geom(m,shape,x,y,z,w,d,h,bevel=0,rx=0,ry=0,rz=0):
 # Linked meshes let hundreds of tiles share one bevel and one material.
 key=(shape,m,w,d,h,bevel)
 if key not in shapes:
  if shape=='box':bpy.ops.mesh.primitive_cube_add(size=1)
  elif shape=='ball':bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.5)
  elif shape=='cap':bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.5,radius2=.025,depth=1)
  else:bpy.ops.mesh.primitive_cylinder_add(vertices=80 if sc.get("insert") else 16,radius=.5,depth=1)
  obj=bpy.context.object;obj.name=shape+' '+m
  obj.scale=(w/100,d/100,h/100);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  obj.data.materials.append(mat[m])
  if shape=='ball':
   for face in obj.data.polygons:face.use_smooth=True
  if bevel:
   mod=obj.modifiers.new('Eased edges','BEVEL');mod.width=bevel/100;mod.segments=2
   bpy.ops.object.modifier_apply(modifier=mod.name)
  shapes[key]=obj.data
 else:
  obj=bpy.data.objects.new(shape+' '+m,shapes[key]);sc.collection.objects.link(obj)
 obj.location=point(x,y,z);obj.rotation_euler=(rx,ry,rz)
 return obj
def slab(m,x,y,z,w,d,h,b=1,rz=0):return geom(m,'box',x,y,z,w,d/T,h,b,rz=rz)
def ball(m,x,y,z,w,d,h):return geom(m,'ball',x,y,z,w,d,h)
def drum(m,x,y,z,r,h):return geom(m,'ring',x,y,z,2*r,2*r,h,.7)
def light(x,y,z,power,tint,size=24):
 l=bpy.data.lights.new('Torch','POINT');l.energy=power;l.color=tint;l.shadow_soft_size=size/100
 o=bpy.data.objects.new('Warm pool',l);sc.collection.objects.link(o);o.location=point(x,y,z)
def lantern(x,y,z=0,k=1):
 for q,m,r,d in [(3,'oak',14,6),(24,'lamp',10,34),(9,'gold',12,4),(41,'gold',12,4)]:
  drum(m,x,y,z+q*k,r*k,d*k)
 for a in [0,pi/2,pi,pi*1.5]:drum('iron',x+9*cos(a)*k,y+7*sin(a)*k,z+24*k,1.25*k,32*k)
 geom('teal','cap',x,y,z+49*k,32*k,32*k,16*k)
 ball('gold',x,y,z+59*k,7*k,7*k,9*k)
 light(x,y+11,z+28*k,8*k,(1,.39,.082))
def rail(x,y,w,m='oak'):
 for z in [11,28]:slab(m,x,y,z,w,5,6)
 for j in range(round(w/36)+1):
  u=x-w/2+w*j/round(w/36)
  slab(m,u,y,18,7,9,35)
  slab('brass',u,y,36,9,10,4)
def lanternGate(x,y):
 slab('iron',x,y,3,39,39,6)
 slab('blue',x,y,17,33,28,24,3)
 slab('brass',x,y,29,38,32,4)
 lantern(x,y,31)
def plant(x,y,k=1):
 for j in range(4):
  a=j*1.57;ball(['sage','leaf','grass','sage'][j],x+cos(a)*6*k,y+sin(a)*5*k,8*k,17*k,18*k,17*k)
 for i in [-1,0,1]:ball(['sun','pink','cream'][i],x+i*6*k,y+i%2*6*k,16*k,6*k,6*k,7*k)
def highlights(x,y,angle=0):
 for k in [-1,1]:slab('glint',x+k*5,y,1.5,1.5,7,1,.1,rz=angle+.53*k)
def lawn():
 slab('grass',640,440,-5,1232,665,9)
 for i in range(460):
  x=random.randrange(40,1240);y=random.randrange(120,760)
  a=random.random()*pi
  if i%13==0:ball('yellow' if i%2 else 'bud',x,y,.15,5,5,3)
  else:slab('tips' if i%2 else 'moss',x,y,.15,random.choice([2,3]),random.choice([6,8,9]),.45,.14,rz=a)
def pave(x,y,w,d,palette,tw,td,z=0):
 for j in range(int(round(d/td))):
  i=0
  while i<w-.01:
   a=min(w-i,tw*(.5 if i==0 and j%2 else 1))
   slab(random.choice(palette),x+i+a/2,y+(j+.5)*td,z-2,a-.4,td-.4,4,.68)
   i+=a
def rug(x,y,w,d,m):
 slab(m,x,y,1,w,d,2,.5)
 for s in [-1,1]:
  for a,h in [(5,3),(12,1.5),(27,1)]:slab('glint',x,y+s*(d*.5-a),2.3,w,h,.6,.08)
  for u in range(0,int(w),31):slab('gold',x-w*.5+u+8,y+s*(d*.5-19),2.4,7,6,.8,.08,rz=pi*.25)
def stonefloor():
 slab('deep',640,440,-4,1220,660,7)
 pave(40,120,1200,640,['slate','slate','stone','slab'],96,64)
 for x in [58,1222]:slab('gold',x,440,.1,4,640,.4,.15)
def arch(x,y,z,width,height):
 for i,m in enumerate(['oak','gold','lamp']):
  slab(m,x,y+i*3,z,width-i*6,5,height-i*6,2)
 for j in [-1,0,1]:
  slab('wood',x+j*16,y+9,z,3,5,height-6,.6)
  ball('bread',x+j*16,y+14,z-height*.29,17,12,10)
 slab('wood',x,y+8,z+9,width,6,4,.7)
 slab('oak',x,y+12,z-height*.5,width+8,14,7)
def orchard_tree(x,y,scale=1):
 # Fruit and leaves are clustered around a forked trunk on the outer rail.
 k=scale
 drum('oak',x,y,k*21,k*6,k*44)
 for d in [-1,1]:
  geom('wood','ring',x+d*9*k,y,37*k,8*k,8*k,k*36,ry=d*.62)
 for j in range(13):
  a=j*2.4;r=(12+j*1.8)*k
  u=x+cos(a)*r;v=y+sin(a)*r*.66;z=(64-j*1.92)*k
  m=['tips','leaf','sage','grass','moss'][j%5]
  b=ball(m,u,v,z,42*k,38*k,33*k);b.rotation_euler.z=a
  for i in range(4):
   h=a+i*1.81
   o=ball('tips' if i%2 else 'leaf',u+12*k*cos(h),v+7*k*sin(h),z+11*k,8*k,17*k,6*k)
   o.rotation_euler.z=-h
  if j%3:
   ball('jam' if j%2 else 'sun',u+6*k,v+12*k,z+9*k,k*10,k*10,k*11)
   ball('cream',u+4*k,v+12*k,z+14*k,k*3,k*3,k*2)
def hedge(x,y,k=1):
 for i in range(7):
  u=x+random.uniform(-19,19)*k;v=y+random.uniform(-11,11)*k
  ball(['sage','leaf','grass'][i%3],u,v,9*k,24*k,22*k,19*k)
  for j in range(3):
   a=i+j*2.095
   leaf=ball('tips',u+9*k*cos(a),v+6*k*sin(a),15*k,7*k,14*k,6*k)
   leaf.rotation_euler.z=-a
  if i%2:
   ball(['cream','sun','pink'][i%3],u,v,19*k,10*k,10*k,9*k)
   ball('gold',u,v+2*k,22*k,5*k,5*k,4*k)
def country_edge(kind):
 rng=random.getstate();random.seed(86)
 for x in range(58,1230,43):
  if kind=='bakery' and abs(x-470)<55:continue
  if x%5 and not (kind=='bakery' and sc.get('pilgrimage') and x>=1150):hedge(x,752,.9)
  if kind!='biscuit' and (kind!='steve' or x>480):hedge(x,146,.95)
 for x in [72,1208]:
  for y in [182,717]:
   # The bakery's lower-right solid has its own miniature orchard planter.
   if kind=='bakery' and sc.get('pilgrimage') and x==1208 and y==717:continue
   orchard_tree(x,y,1.28)
  for y in [238,275,654,613]:hedge(x,y,1.13)
  if kind=='steve':
   for y in [319,591]:orchard_tree(x,y,.86)
 for x in [187,373,827,1093]:
  if kind!='bakery' or x>520:
   orchard_tree(x,754,.82)
 random.setstate(rng)
def oven_ledge(x,y):
 # Scored loaves framed by copper pans.
 slab('oak',x,y,28,87,19,15,2)
 for z in [24,33]:slab('brass',x,y+9,z,86,3,3)
 for dx in [-31,-10,10,31]:
  u=x+dx
  ball('straw',u,y,39,19,21,14)
  for i in [-4,1,5]:slab('linen',u,y+i,45,10,1.5,1,.25,.38)
def fittings():
 # Transparent district insert at two pixels per unit. Origin (400,320).
 # The siege trolley blocks an extra 160 x 200 beside the pen only in combat.
 pave(420,350,160,200,['stone','slab','slate'],40,40,0)
 for dx in [-74,74]:
  slab('iron',500+dx,450,6,12,200,12)
  slab('brass',500+dx,450,13,5,200,3)
 for dy in [-96,96]:
  timber(500,450+dy,6,152,12,12)
  for dx in [-64,-42,42,64]:drum('gold',500+dx,450+dy,13,3,3)
 for dx in [-43,43]:
  slab('bronze',500+dx,448,2,9,184,4)
  slab('gilt',500+dx,448,5,3,184,2)
 for dx in [-69,69]:
  lantern(500+dx,374,10,.65)
  timber(500+dx,527,12,18,33,23)
 # Pair of channels: water is visible only once the winch has been turned.
 for y,flow in [(390,True),(490,False)]:
  slab('iron',747,y,2,222,31,4)
  slab('river' if flow else 'deep',747,y,5,213,23,3)
  for d in [-1,1]:
   slab('bronze',747,y+d*12,8,222,7,8)
   slab('gilt',747,y+d*12,13,222,2,2)
  for j in range(-10,11):
   u=747+j*10
   if not flow or j%4==0:slab('bronze',u,y,9,4,23,4)
   for d in [-1,1]:drum('gold',u,y+d*12,14,1.8,2)
def bakery():
 lawn()
 for x in [40,520,840,1160]:
  if x==40:continue
  plant(x,130,.8)
 pave(40,440,1200,160,['clay','sand','peach'],60,40,4)
 pave(270,360,240,80,['clay','sand','peach'],60,40,4)
 for y in [441,598]:slab('glint',640,y,4,1200,3,1,.25)
 if not sc.get('pilgrimage'):
  for i in range(9):slab('sand',467+random.uniform(-8,8),617+i*15,2,24,12,4,2,random.random())
 for x in [161,214,368,478,815,1069]:plant(x,358 if x<520 else 397,.86)
 for x in [75,1205]:lantern(x,421)
 # Mabel's shop spans x120–520 and has its threshold at y360.
 slab('wall',320,304,59,396,91,118,3)
 slab('oak',320,352,10,396,11,20,2)
 for x in [134,506]:
  for j in range(5):slab('brick',x,352,14+j*22,26+6*(j%2),14,21,2)
 for x in [205,435]:arch(x,354,57,83,66)
 slab('oak',320,352,54,84,12,108,4)
 for i in range(7):slab('wood',290+i*10,356,53,9.7,7,99,1)
 for z in [17,84]:slab('leather',320,358,z,74,4,4)
 ball('gold',339,360,52,9,9,10)
 for x in [263,377]:lantern(x,350,51,.8)
 for j in range(6):
  slab('jam' if j%2 else 'wine',320,319-j*10,121+j*6,400-j*5,28,13,3)
 for i in range(20):
  x=130+20*i;m='linen' if i%2 else 'berry'
  slab(m,x,335,118,19.95,40,7,1.1)
  slab(m,x,353,109,19.86,6,18,2.3)
  ball(m,x,353,100,19.65,9,18)
 slab('smoke',446,278,163,39,33,54,3)
 slab('iron',446,278,193,46,38,10,2)
 slab('deep',446,278,199,30,22,2)
 # Hen pen bounds are grid cells 20..26 and 3..7.
 slab('oak',940,300,1.3,280,200,3,2)
 slab('hay',940,300,3,271,192,3,3)
 for i in range(86):
  slab('straw',random.randint(812,1068),random.randint(209,392),4.7,2,random.choice([7,11]),.7,.2,random.random()*pi)
 for x in [805,1075]:
  for j in range(6):slab('wood',x,228+30*j,9,9,29,18)
 rail(940,394,268,'wood');rail(940,223,268)
 for x in [823,1061]:plant(x,233,.82)
 # Shelter with a little scalloped roof.
 slab('honey',859,288,25,91,68,49,3)
 slab('oak',859,320,20,35,4,40)
 for i in range(5):slab('teal' if i%2 else 'blue',859,302-i*9,49+i*3,101,21,9)
 for x in [1020,1044]:drum('wood',x,255,15,15,30);drum('brass',x,255,22,16,3)
 # Wrought hinges, baked goods and a painted barley carving under the ridge.
 for x in [205,435]:oven_ledge(x,363)
 for z in [16,84]:
  for x in [293,347]:
   slab('bronze',x,361,z,22,4,7)
   for dx in [-7,7]:ball('gold',x+dx,364,z,3.5,3.5,3.5)
 for x in [146,492]:
  for j in range(4):slab('wood',x,347,22+j*25,12,19,24,2)
  hedge(x,356,.78)
 for x in [136,504]:
  slab('bronze',x,290,156,15,29,48)
  slab('gilt',x,290,182,19,31,5)
 for x in range(161,481,23):
  slab('brick',x,282,164,22,19,7,2)
 slab('oak',320,316,155,172,18,39,5)
 for z in [137,173]:slab('gold',320,326,z,169,3,3)
 for d in [-1,1]:
  for i in range(7):
   u=320+d*(10+i*10)
   o=ball('straw',u,327,154,9,8,21);o.rotation_euler.y=(-1 if i%2 else 1)*d*.69
 # A stone lip leads into the run. Keep the delivery table and door clear.
 for y in [450,590]:
  for x in range(56,1240,36):
   slab('hay',x,y,4.6,34.5,8,1,.35)
   slab('linen',x,y,5.4,5,4,.5,.1,pi/4)
 for x in [828,1050]:
  timber(x,380,12,42,26,23)
  for j in range(4):ball('cream',x-12+j*8,380+j%2*5,27,10,10,15)
 for x in [812,1068]:lantern(x,386,2,.71)
 for j in range(58):
  x=random.choice([835,1036])+random.uniform(-24,23);y=random.uniform(333,365)
  slab('straw',x,y,5,2,13,.8,.22,random.random()*pi)
 country_edge('bakery')
 for x in [90,572,758,1187]:
  for i in range(4):plant(x+18*i,134+random.randint(-6,8),.92)
 for y in range(151,741,90):
  for x in [48,1232]:plant(x,y,.84)
def mooring(x,y):
 # Cast-iron bollard, hemp turns, low stone shoe and brass pin.
 slab('slate',x,y,6,42,29,12,3)
 for z,r,h,m in [(14,18,6,'iron'),(28,11,26,'wood'),(42,16,6,'iron'),(46,13,3,'gilt'),(49,5,4,'iron')]:
  drum(m,x,y,z,r,h)
 for j in range(4):drum('hay' if j%2 else 'sand',x,y,19+4*j,14,3.8)
def bridge():
 slab('deep',640,440,-9,1240,680,12)
 for x,w in [(40,280),(360,280),(680,280),(1000,240)]:
  for i in range(int(w/40)):
   for j in range(4):
    v=x+20+40*i
    slab(random.choice(['plank','cedar','woodlight']),v,200+j*160,-3,39.55,159.35,6,.8)
    for y in [129+j*160,271+j*160]:
     for u in [-12,12]:drum('bronze',v+u,y,.26,1.62,1)
 for x in [340,660,980]:
  for y in [180,720]:
   count=6 if y==180 else 4
   for i in range(count):slab('cedar',x,(130 if y==180 else 690)+i*20,-3,40,19.7,6,.55)
  slab('river',x,460,-.86,40,440,1.62)
  # Inset trough with angled oak teeth and receding iron lining.
  for d in [-1,1]:
   for step,m in enumerate(['deep','patina','jade']):
    slab(m,x+d*(18-step*3.6),460,.15,3.8,440,.6)
   for i in range(11):
    y=260+i*40
    slab('bronze',x+d*24,y,2,14,6,3,.7)
    drum('gold',x+d*25,y,4,2,2)
    if (i+d)%3:
     slab('oak',x+d*18,y+7,1,random.uniform(5,16),random.uniform(2,6),2,.5,random.uniform(-.5,.5))
   for j in range(48):
    slab('teal' if j%3 else 'patina',x+d*random.uniform(1,10),random.uniform(245,672),.53,random.uniform(.7,2),random.uniform(3,17),.28,.11)
  for y in [251,661]:
   for j in range(6):slab('iron',x-17+j*7,y,2,3,24,4)
   for dy in [-10,10]:slab('bronze',x,y+dy,4,40,4,4)
  for y in [138,750]:
   mooring(x-32,y);mooring(x+32,y)
   timber(x,y,10,30,15,20)
   lantern(x,y,21,.78)
  for dx in [-23,23]:
   slab('iron',x+dx,460,1,6,440,3)
   slab('brass',x+dx,460,3,2,440,1)
  for y in [235,684]:slab('brass',x,y,2,46,8,3)
  if not sc.get('pilgrimage'):
   for y in [260,660]:lanternGate(x+80,y)
 for x in range(100,1220,120):rail(x,137,117,'teal');rail(x,753,117,'teal')
 for y in [197,716]:
  for d in [-1,1]:
   slab('oak',640,y+d*23,.5,1200,5,1)
   slab('gilt',640,y+d*23,1.2,1200,1.6,.6,.1)
   for x in range(118,1230,80):
    slab('gilt',x,y+d*6,1,14,4,1,.3,d*.78)
    drum('bronze',x-17,y+d*23,2,3,2)
 for x in [73,1207]:
  for y in range(280,660,61):
   timber(x,y,5,37,55,10)
   if y%2:mooring(x,y)
   else:plant(x,y,1.75)
 for x in [172,468,803,1123]:
  for y in [132,756]:
   for dx in [-58,-30,27,49]:plant(x+dx,y,1.16)
 if not sc.get('pilgrimage'):
  for x in [188,497,819,1125]:
   for y in [335,563]:badge(x,y,42)
 for x in [174,557,884,1196]:
  for y in [139,750]:lantern(x,y,0,.96)
def locks():
 stonefloor()
 surround()
 if not sc.get('pilgrimage'):
  rug(640,436,1200,156,'nightblue');badge(637,436,69)
 # The basin is a flush drain beside the runner, uncovered in the finale.
 slab('deep',958,347,1,320,22,2)
 for d in [-1,1]:
  for j in range(13):
   slab('stone' if j%2 else 'slab',810+j*25,347+d*9,3,24,6,6)
  slab('gilt',960,347+d*6,3,315,2,3)
 for j in range(13):
  slab('bronze',810+j*25,347,1.6,2,13,1)
 for z,w,d,m in [(1,118,95,'iron'),(3,111,89,'brass'),(5,106,85,'patina'),(6,92,73,'deep')]:
  slab(m,820,303,z,w,d,2,1)
 for dx in range(-40,41,10):
  slab('bronze',820+dx,303,8,5,77,5)
  for dy in [-36,36]:drum('gilt',820+dx,303+dy,10,2,2)
 for x in [172,490,791]:
  # Hammered copper header, three gated outlets behind the live wheels.
  slab('deep',x,163,27,217,38,55)
  for d in [-1,1]:
   u=x+d*81
   for j in range(5):slab('slab' if j%2 else 'stone',u,175,j*14+7,36,42,13,2)
   slab('blue',u,175,73,44,48,7)
   slab('gilt',u,175,77,40,41,3)
   lantern(u,194,0,.59)
   for j in range(3):
    v=x+d*(28+13*j)
    drum('bronze',v,184,37,6,67)
    for z in [25,60]:drum('brass',v,184,z,7,5)
  slab('patina',x,186,71,139,23,17,4)
  for j in range(-5,6):slab('gilt',x+11*j,189,73,3,29,20)
  light(x,197,54,14,(.24,.69,1))
  slab('iron',x,144,8,226,48,16)
  for dx in range(-98,99,14):slab('brass',x+dx,144,16,3,42,2)
 for x in range(82,1000,211):
  slab('iron',x,136,30,38,27,59,2)
  slab('blue',x,136,55,51,37,13,2)
  lantern(x,145,16,.93)
 for x in range(185,961,211):rail(x,142,161,'teal')
 for x in range(98,1200,110):rail(x,757,100,'teal')
 for x in [64,1216]:
  for y in [316,588]:lantern(x,y,0,.87)
 for x in [66,1214]:
  for y in [227,670]:
   mooring(x,y)
   for dy in [-26,28]:plant(x,y+dy,1.35)
 for x in range(102,1190,143):
  slab('slate',x,752,13,38,36,26,2)
  slab('brass',x,751,27,42,38,4)
  if x%2:lantern(x,752,29,.8)
  else:plant(x,751,2)
 for x in [180,403,685,855,1067]:
  slab('iron',x,747,1,91,25,3)
  for j in range(10):slab('bronze',x-40+j*9,747,3,3,26,4,.55)
def grand_gallery(kitchen=False):
 # A shallow arcade on the existing perimeter. Keep the aisle unobstructed.
 y=171
 for x in range(140,1220,200):
  cook=kitchen and x<700
  base='brick' if cook else 'nightblue'
  slab(base,x,y-25,47,200,32,104,3)
  slab('oak',x,y-3,7,202,18,13,2)
  slab('brass',x,y+3,15,199,6,4)
  if cook:
   # Two brick bread ovens per bay, with individual loaves on the peel.
   for cx in [x-39,x+39]:
    for m,dy,w in [('sand',-7,69),('leather',0,56),('lamp',5,44)]:
     slab(m,cx,y+dy,28,w,7,30,3)
     ball(m,cx,y+dy,43,w,11,44)
    for i in range(5):
     a=i*pi/4
     slab('peach',cx+30*cos(a),y+6,43+22*sin(a),13,8,12,2)
    slab('iron',cx,y+10,16,57,20,6)
    for k in [-1,0,1]:
     ball('bread',cx+k*14,y+13,24,14,16,12)
     ball('linen',cx+k*14,y+13,29,3,8,2)
    light(cx,y+22,31,5,(1,.33,.04),14)
  else:
   # Leaded panes, deep blue damask and a small wheat device.
   for cx in [x-49,x+49]:
    for m,dy,w,h in [('gold',-4,53,64),('iron',1,49,59),('lamp',5,40,54)]:
     slab(m,cx,y+dy,49,w,6,h,2)
     ball(m,cx,y+dy,70,w,9,30)
    for k in [-1,0,1]:
     slab('bronze',cx+12*k,y+10,51,3,5,65)
    for z in [35,62]:slab('bronze',cx,y+10,z,43,5,4)
    slab('oak',cx,y+8,19,58,17,7)
    light(cx,y+25,47,7,(1,.58,.21),24)
   slab('jade',x,y+1,53,38,6,78,1)
   for s in [-1,1]:slab('gold',x+16*s,y+5,53,2,4,78)
   slab('gold',x,y+5,46,3,5,39)
   for s in [-1,1]:
    for j in range(3):geom('glint','ball',x+6*s,y+8,41+10*j,7,4,12,ry=.68*s)
  for u in [x-92,x+92]:
   drum('bronze',u,y,43,9,91)
   for z in [7,16,74,82]:drum('brass',u,y,z,13,5)
  # Near balustrade with pewter service and saffron rolls.
  slab('oak',x,754,14,196,32,25,3)
  slab('brass',x,754,28,195,35,4)
  slab('velvet' if cook else 'jade',x,754,31,166,31,4)
  for cx in [x-51,x,x+51]:
   drum('gold',cx,754,35,15,3);drum('cream',cx,754,37,13,3)
   for k in [-1,1]:
    ball('bread' if cook else 'linen',cx+5*k,754,42,11,15,9)
  for cx in [x-79,x+79]:
   drum('bronze',cx,754,36,6,6);drum('cream',cx,754,48,4,20)
   ball('lamp',cx,754,62,5,5,12)
   light(cx,751,65,2,(1,.5,.13),12)
 # Sunbeam stripes and a tiled sill at the foot of each bay.
 for i in range(30):
  slab('gilt',60+i*40,191,1,37,4,2,.5)
  slab('gold',60+i*40,201,1,6,6,2,.4,rz=pi/4)
def court():
 stonefloor();rug(640,440,1200,222,'jade');surround()
 if not sc.get('pilgrimage'):
  for x in [241,643,1039]:badge(x,440,88)
 for x in [76,282,995,1202]:
  for y in [172,741]:lantern(x,y)
 for x in range(100,1210,120):
  rail(x,133,115,'teal');rail(x,753,115)
 grand_gallery()
def yard():
 lawn()
 pave(40,332,1200,220,['clay','sand','peach'],80,44,4)
 # Parry school. Painted start boxes, firing line and a covered bow rack.
 for y in [346,537]:
  slab('nightblue',640,y,4.5,1200,21,1)
  for i in [-8,8]:slab('gilt',640,y+i,5.3,1200,2,1)
  for x in range(57,1230,32):slab('brass',x,y,5.6,7,7,1,.2,pi/4)
 for x in [161,316,966,1121]:
  slab('gilt',x,442,4.6,4,168,1)
  for y in range(371,524,21):
   slab('bronze',x,y,5.3,11,3,1)
 for x in range(152,1171,163):
  slab('oak',x,157,18,159,37,36)
  slab('blue',x,164,35,157,24,11)
  for d in [-70,70]:
   slab('cedar',x+d,184,23,12,12,45)
   slab('gold',x+d,185,47,15,15,5)
  if x%2:
   for i in range(-3,4):
    u=x+14*i
    slab('straw',u,185,32,3,3,50)
    geom('iron','cap',u,185,60,9,9,11)
    slab('jam',u,189,18,6,4,12)
  else:
   for i in [-40,0,40]:
    for m,dy,r in [('oak',0,19),('straw',3,17),('jam',6,13),('linen',9,9),('gold',12,5)]:
     geom(m,'ring',x+i,180+dy,26,2*r,2*r,6,1,rx=1.12)
  lantern(x+66,180,0,.83)
  light(x,223,83,12,(.39,.61,1))
 country_edge('biscuit')
 for y in [332,551]:slab('glint',640,y,5,1200,4,1)
 for x in range(100,1210,120):
  rail(x,134,115);rail(x,754,115)
  plant(x,748,1)
 for x in [63,1217]:
  for y in [301,611]:lantern(x,y)
def badge(x,y,r):
 # Inlaid wheat sheaf with a brass ring set flush into the paving.
 for mat,ratio,z in [('bronze',1,3.25),('gilt',.966,3.58),('patina',.94,3.92),('gilt',.862,4.18),('patina',.843,4.36)]:drum(mat,x,y,z,r*ratio,.43)
 for k in range(16):
  a=k*pi/8;slab('glint',x+.898*r*cos(a),y+.898*T*r*sin(a),4.67,r*.033,r*.023,.52,0,rz=a)
 for side in [-1,1]:
  for k in range(4):
   a=(k-1.51)*.155
   o=ball('gilt',x+side*(k*.037+.133)*r,y+a*r,4.78,.169*r,.32*r,1.17);o.rotation_euler.z=-side*.79
 slab('gilt',x,y+4,4.76,r*.045,r*.71,1.2,.2)
 ball('gilt',x,y-.352*r,4.9,.141*r,.31*r,1.17)
def timber(x,y,z,w,d,h):
 slab('wood',x,y,z,w,d,h,1.6)
 for dx in [-1,1]:slab('bronze',x+dx*(w/2-4),y,z+1,5,d+2,h,1)
def surround():
 for x in [62,1218]:
  for y in range(150,760,76):
   slab('violet',x,y,.2,27,65,.75)
   for u in [-1,1]:
    slab('gold',x+u*10,y,.95,1.65,64,.56)
   slab('brass',x,y,1.34,13,10,1,.15,pi/4)
def stirling():
 stonefloor()
 for i in range(9):
  x=560+80*i
  slab('slate',x,179,12,79.5,119,24)
  slab('oak',x,199,40,71,66,52,2)
  for j in range(4):slab('blue' if j%2 else 'teal',x,191-j*11,68+j*7,79,18,11,1)
  for dx in [-24,24]:slab('honey',x+dx,226,44,5,10,51)
  slab('wood',x,219,31,79,29,9)
  slab('gilt',x,231,36,80,3,3)
  if i%2:
   lantern(x,221,35,.82)
   for d in [-1,1]:plant(x+d*22,225,.9)
  else:
   slab('linen',x,221,36,65,19,2)
   for j in range(4):
    u=x-23+15*j
    ball('bread' if i%4 else 'straw',u,221,42,15,19,13)
    for k in [-3,3]:slab('cream',u,221+k,48,8,1.6,1,.3,.4)
 for x in range(80,520,76):
  timber(x,140,10,73,38,20)
  mooring(x,141) if x%3 else lantern(x,143,20,.9)
  plant(x+22,141,1.25)
 for j in list(range(4,8))+list(range(11,17)):
  slab('slab',860,100+40*j,15,40,39,30,2)
  slab('gilt',860,100+40*j,30,40,4,3)
 for i in range(14):
  timber(180+40*i,660,12,39,39,24)
  x=180+40*i
  slab('oak',x,660,26,40,39,5)
  slab('brass',x,677,28,40,2,3)
  if i%5==0:lantern(x,659,29,.87)
  elif i%3==0:
   drum('bronze',x,660,37,15,18);drum('gold',x,660,46,16,3)
   for k in range(7):ball('bud' if k%2 else 'berry',x+sin(k)*9,660+cos(k)*7,49,9,9,9)
  else:
   slab('linen',x,660,30,37,32,2)
   for d in [-8,8]:
    ball('straw',x+d,660,37,15,32,14)
    for k in [-6,0,6]:slab('cream',x+d,660+k,44,9,2,1,.4,.38)
 for y in [365,531]:
  slab('blue',860,y,32,44,39,9)
  lantern(860,y,37)
 for x in range(81,1240,110):
  rail(x,757,110)
  if x%3:plant(x,752,1.4)
  else:lantern(x,757)
 rug(501,450,618,105,'jade');rug(1050,450,329,105,'jade')
 if not sc.get('pilgrimage'):badge(323,451,58);badge(1120,451,55)
def lane():
 # Bank the painted route through the centres of the three real gates.
 stops=[(380,420),(580,300),(820,540),(1100,440)]
 path=[]
 for j in range(3):
  a,b,c,d=stops[max(0,j-1)],stops[j],stops[j+1],stops[min(3,j+2)]
  for step in range(40+int(j==2)):
   u=step/40
   path.append(tuple(.5*((2*q)+(-p+r)*u+(2*p-5*q+4*r-s)*u*u+(-p+3*q-3*r+s)*u**3) for p,q,r,s in zip(a,b,c,d)))
 def across(i,w):
  x,y=path[i];a,b=path[max(i-1,0)],path[min(len(path)-1,i+1)]
  ang=math.atan2(b[1]-a[1],b[0]-a[0])
  return x-w*sin(ang),y+w*cos(ang)
 def track(l,r,z,m,rough):
  mesh=bpy.data.meshes.new(m)
  verts=[point(*across(i,w+random.uniform(-rough,rough)),z) for i in range(len(path)) for w in [l,r]]
  mesh.from_pydata(verts,[],[(i,i+1,i+3,i+2) for i in range(0,len(verts)-2,2)])
  mesh.materials.append(mat[m]);sc.collection.objects.link(bpy.data.objects.new('Wheel rut',mesh))
 track(-57,57,1.09,'hay',4)
 track(-52,52,1.22,'clay',3.4)
 track(-46,46,1.34,'sand',2)
 for s in [-1,1]:
  track(s*27,s*20,1.45,'clay',1)
  for j in range(1,120):
   if j%2:
    x,y=across(j,s*random.uniform(47,64))
    slab(random.choice(['peach','moss','hay']),x,y,1.5,random.choice([2,6,9]),random.choice([2,4,7]),1.2,.24,random.uniform(0,3))
   if j%10==0:
    x,y=across(j,s*76)
    plant(x,y,random.uniform(.64,1.15))
   if j%4==0:
    x,y=across(j,s*random.uniform(0,36))
    slab('straw',x,y,1.58,2,7,.39,.13,random.random()*pi)
 # Horseshoe inlays on the path, no false collision silhouettes.
 for i in range(8,120,8):
  x,y=path[i]
  theta=math.atan2(path[i-1][1]-path[i+1][1],path[i+1][0]-path[i-1][0])
  for d in [-1,1]:
   dx,dy=across(i,5*d)
   slab('gilt',dx,dy,1.91,13,4,1,.49,theta+d*.63)
 # The low service shed sits behind the fence, above the race line.
 for i in range(8):
  x=251+i*28
  slab('wood',x,146,15,27,46,30,2)
  slab('oak',x,166,26,6,8,52)
  slab('teal' if i%2 else 'blue',x,157,49,28,64,9,2)
 slab('bronze',350,170,15,180,6,26,2)
 for x in [259,441]:lantern(x,179,3,.73)
def steve():
 lawn()
 lane()
 for x in range(100,1210,120):rail(x,134,114);rail(x,752,114)
 for x in [91,202,480,697,903,1035,1189]:
  plant(x,151,1.13);plant(x,743,1.04)
 for x in [280,425]:lantern(x,172)
 country_edge('steve')
 for x,y,r in [(580,300,65),(820,540,65),(1100,440,75)]:
  for d in [-1,1]:
   u=x+r*d
   # Flushed stepping stones mark the gate feet. The lanterns are drawn live.
   drum('slate',u,y,1.9,20,3);drum('bronze',u,y,3.8,15,2)
   drum('brass',u,y,5.1,11,2)
   light(u,y,39,16,(1,.49,.093))
 for x,y in [(180,562),(575,704),(974,156),(720,168),(310,719)]:
  for d in [-1,1]:hedge(x+d*25,y,.93)
  lantern(x,y,0,.85)
 for x in [153,247,947,1040]:
  for y in [159,741]:timber(x,y,7,42,23,13)
 for i in range(32):
  x=248+i*6
  slab('hay',x,177,38,4,19,14)
 for x,y in [(1120,540),(278,504)]:
  slab('oak',x,y,3,57,23,5)
  for z in [6,10]:slab('wood',x,y+9,z,58,5,4)
  for j in range(12):
   ball('bread' if j%2 else 'straw',x+random.uniform(-21,21),y+random.uniform(-7,7),11,10,11,9)
 for i in range(13):
  y=198+i*40
  for x in [78,1196]:slab('peach',x,y,1.2,29,36,2,2)
def hall():
 slab('iron',640,440,-6,1216,665,9)
 pave(40,120,680,640,['plank','cedar','woodlight'],85,32)
 pave(760,120,480,640,['stone','slate','slab'],60,64)
 rug(380,421,680,162,'velvet');rug(1000,421,480,162,'jade')
 if not sc.get('pilgrimage'):
  for x in [197,518,1092]:badge(x,421,61)
 for y in range(140,760,40):
  if y==420:continue
  slab('oak',740,y,14,40,39,28,2)
  slab('brass',740,y,29,40,4,3)
 for x in range(100,1210,120):rail(x,139,119);rail(x,757,119)
 for x in [69,705,775,1202]:
  for y in [171,731]:lantern(x,y)
 grand_gallery(True)
def perimeter(key):
 garden=key=='orchard';lock=key=='mill'
 stone='bronze' if garden else 'iron' if lock else 'violet'
 trim='oak' if garden else 'patina' if lock else 'deep'
 roof='jam' if garden else 'teal' if lock else 'wine'
 slab('deep',640,400,-15,1350,870,26)
 for x in [19,1261]:
  for i in range(17):
   y=139+40*i
   slab(stone,x,y,6,41,39,14,1.4)
   slab(trim,x,y,14,32,38,7,1.4)
   if i%5==0:lantern(x,y+13,16,.86)
   elif garden:plant(x,y+11,1.24)
   elif i%2==0:slab('gilt',x,y,19,13,10,4,1,pi/4)
  for dx in [-16,16]:slab('gilt',x+dx,458,17,2,676,2)
 for i in range(20):
  x=70+60*i
  slab(stone,x,790,9,59,40,19,2)
  slab(trim,x,796,18,56,39,7,2)
  if garden:plant(x,795,1.4)
  elif i%3==1:slab('gilt',x,791,23,16,13,3,1,pi/4)
 slab('brass',640,777,21,1200,3,3)
 for i in range(10):
  x=64+i*128
  slab(stone,x,70,67,127,84,141,3)
  slab(trim,x,115,59,99,7,104,2)
  for j in range(4):
   u=x-32+j*21
   slab('lamp' if i%3!=1 else 'honey',u,119,61,16,4,68,1)
   for z in [46,79]:slab('bronze',u,122,z,18,4,4)
  for k in range(3):
   slab(roof,x,122-k*17,113+k*11,127,22,12,2)
  slab('gilt',x,130,109,127,6,4)
  slab(trim,x,123,17,126,15,19,2)
  if garden:
   for u in [-32,0,32]:plant(x+u,121,1.35)
  if lock:
   for u in [-39,39]:drum('bronze',x+u,124,64,7,98)
  for dx in [-60,60]:
   slab(trim,x+dx,115,57,12,14,110)
   for z in [16,94]:slab('brass',x+dx,116,z,12,18,8)
def texture(name,m,col):
 nodes=m.node_tree.nodes;link=m.node_tree.links.new
 position=nodes.new('ShaderNodeNewGeometry').outputs['Position']
 if name in ('plank','woodlight','cedar','wood','oak'):
  scale=nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
  scale.inputs[1].default_value=(6.1,.38,1.9);link(position,scale.inputs[0]);position=scale.outputs[0]
 tex=nodes.new('ShaderNodeTexNoise')
 tex.inputs['Scale'].default_value=4.7 if name!='grass' else 2.35;tex.inputs['Detail'].default_value=4.2;tex.inputs['Roughness'].default_value=.65
 link(position,tex.inputs['Vector'])
 ramp=nodes.new('ShaderNodeValToRGB')
 for el,x,val in zip(ramp.color_ramp.elements,[.27,.73],[.55,1.15]):
  el.position=x;el.color=tuple(v*val for v in col[:3])+(1,)
 link(tex.outputs['Fac'],ramp.inputs[0]);link(ramp.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
def render(key):
 global mat,sc,shapes
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=9;sc.cycles.max_bounces=2
 sc.cycles.use_denoising=True;sc.cycles.seed=9;sc.render.threads_mode='FIXED';sc.render.threads=12
 sc.render.resolution_x=1800;sc.render.resolution_y=960;sc.render.resolution_percentage=100
 sc.world=bpy.data.worlds.new('Supper');sc.world.color=(.19,.148,.23)
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 mat={};shapes={};random.seed(12)
 palette={'lamp':'ffd576','teal':'286574','iron':'38314e','gold':'f8ad40','blue':'265074','grass':'638555','leaf':'729943','moss':'567249','tips':'88ac69','sage':'437b54','yellow':'edbe61','bud':'92485a','sun':'ffcf68','pink':'e54761','cream':'fff5cd','linen':'ffe9b5','oak':'552435','leather':'462035','wood':'a25239','wall':'e5995a','brick':'9e463b','bread':'dd7627','brass':'db9242','clay':'c78658','sand':'c79064','peach':'d39670','glint':'f8dc94','berry':'af2f47','jam':'b1253c','wine':'8f193c','smoke':'874450','deep':'27203b','hay':'b38050','straw':'e7ab43','honey':'e19840','nightblue':'244164','jade':'206578','slate':'72617d','slab':'716488','stone':'836f85','cedar':'af6747','plank':'af7249','woodlight':'b57957','bronze':'674042','river':'09647c','patina':'244c58','gilt':'ae8050','velvet':'8f374a','violet':'4c3c57'}
 if key.startswith('tour-'):
  palette.update(iceblue='4686ab',frostblue='599abb',moon='54809c',icecap='c2e5eb',shale='4b4963',mire='3c6760',reed='558168',darkreed='395b57',ember='b53718',charcoal='463950',tiles='95443b',tilelight='a34f41',stoneblue='386078')
 for name,rgb in palette.items():
  m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF').inputs
  col=tuple((int(rgb[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
  p['Base Color'].default_value=col;p['Roughness'].default_value=.69
  if name in ['lamp','river','glint']:
   p['Emission Color'].default_value=col;p['Emission Strength'].default_value={'lamp':3.2,'river':.62,'glint':.27}[name]
  if name in ['gold','bronze','brass']:p['Metallic'].default_value=.39
  if name in ('plank','woodlight','cedar','wood','oak','stone','slate','slab','clay','sand','peach','grass','nightblue','jade','velvet'):texture(name,m,col)
  mat[name]=m
 frame=key in ('orchard','mill','keep') or key.startswith('tour-')
 if key.startswith('tour-'):
  import runpy
  if key=='tour-place':sc['insert']=True;runpy.run_path(str(base/'place.py'),init_globals=globals())['set_table']()
  elif key=='tour-cutbanks':runpy.run_path(str(base/'cutbanks.py'),init_globals=globals())['banks']()
  elif key=='tour-frieze':runpy.run_path(str(base/'frieze.py'),init_globals=globals())['city']()
  elif key.startswith('tour-vespers-'):runpy.run_path(str(base/'vesper_fields.py'),init_globals=globals())['floor'](key[13:])
  elif key=='tour-eaves':runpy.run_path(str(base/'eaves.py'),init_globals=globals())['city']()
  elif key=='tour-mantle':runpy.run_path(str(base/'mantle.py'),init_globals=globals())['city']()
  else:runpy.run_path(str(base/'tourney.py'),init_globals=globals())['floor'](key[5:])
 elif key.startswith('story-'):
  import runpy
  runpy.run_path(str(base/'pilgrimage.py'),init_globals=globals())['stage'](key[6:])
 elif key=='fittings':fittings()
 elif frame:perimeter(key)
 else:{'bakery':bakery,'bridge':bridge,'rind':locks,'guard':court,'biscuit':yard,'stirling':stirling,'steve':steve,'banquet':hall}[key]()
 for x,y,z,p,col,size in [(270,901,710,890,(1,.78,.57),7),(1020,430,590,567,(.59,.65,1),6),(637,2,300,297,(1,.53,.33),4)]:
  bpy.ops.object.light_add(type='AREA',location=point(x,y,z));l=bpy.context.object
  l.data.energy=p;l.data.color=col;l.data.shape='DISK';l.data.size=size
  l.rotation_euler=(Vector(point(x,440,0))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(0,-H*22,T*22));cam=bpy.context.object;sc.camera=cam
 cam.data.type='ORTHO';cam.data.ortho_scale=12
 cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
 if frame:
  sc.render.resolution_x=1920;sc.render.resolution_y=1200;cam.data.ortho_scale=12.8
  cam.location.y+=.4/T
 dest=out
 if key=='fittings':
  sc.render.film_transparent=True
  sc.render.image_settings.color_mode='RGBA'
  dest=root/'build/bramble';dest.mkdir(parents=True,exist_ok=True)
  cam.data.ortho_scale=4.8
  sc.render.resolution_x=960;sc.render.resolution_y=480
 if key in ['bakery','biscuit','steve']:
  dest=root/'build/bramble';dest.mkdir(parents=True,exist_ok=True)
  if key!='bakery':
   for obj in sc.objects:
    if obj.type=='LIGHT' and obj.data.type=='AREA':
     obj.data.energy*=.52 if key=='steve' else .76
     if obj.location.x>0:obj.data.color=(.4,.63,1)
 if key in ['bridge','stirling','rind']:
  dest=root/'build/sluice';dest.mkdir(parents=True,exist_ok=True)
 if key in ['guard','banquet']:
  dest=root/'build/loggia';dest.mkdir(parents=True,exist_ok=True)
 if key.startswith('tour-'):
  dest=root/'build/coronet/sets';dest.mkdir(parents=True,exist_ok=True)
 if key.startswith('tour-vespers-'):
  dest=root/'build/chapel/sets';dest.mkdir(parents=True,exist_ok=True)
  sc.cycles.samples=16;sc.cycles.max_bounces=4
  sc.world.color=(.097,.089,.17)
  for ob in sc.objects:
   if ob.type=='LIGHT' and ob.data.type=='AREA':
    ob.data.energy*=.53
    if ob.location.x>1:ob.data.color=(.32,.56,1)
    elif ob.location.x<-1:ob.data.color=(1,.62,.38)
 if key=='tour-cutbanks':
  dest=root/'build/chapel/sets';dest.mkdir(parents=True,exist_ok=True)
  sc.render.resolution_y=1280;sc.cycles.samples=12;sc.world.color=(.14,.15,.23)
  sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
 if key=='tour-frieze':
  dest=root/'build/chapel/sets';dest.mkdir(parents=True,exist_ok=True)
  sc.render.resolution_y=1872;sc.cycles.samples=16;sc.world.color=(.11,.12,.23)
  for ob in sc.objects:
   if ob.type=='LIGHT' and ob.data.type=='AREA':ob.data.energy*=.47
 if key=='tour-place':
  dest=root/'build/bell';dest.mkdir(parents=True,exist_ok=True)
  sc.world.color=(.035,.022,.061)
  for ob in sc.objects:
   if ob.type=='LIGHT' and ob.data.type=='AREA':
    ob.data.energy*=.23
  bpy.ops.object.light_add(type='AREA',location=(2,2,5));spot=bpy.context.object
  spot.data.shape='RECTANGLE';spot.data.size=4;spot.data.size_y=1.6;spot.data.energy=395;spot.data.color=(1,.73,.44)
  spot.rotation_euler=(-spot.location).to_track_quat('-Z','Y').to_euler()
  sc.cycles.samples=28;sc.cycles.max_bounces=5
  sc.render.resolution_y=1080
  cam.data.type='PERSP';cam.location=(.7,-12.8,9.6);cam.data.lens=53
  focus=Vector((.12,0,.7))
  cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(focus-cam.location).length;cam.data.dof.aperture_fstop=.11
 if key.startswith('story-'):
  dest=root/'build/chapel/sets';dest.mkdir(parents=True,exist_ok=True)
  sc.cycles.samples=14;sc.cycles.max_bounces=4
  sc.world.color=(.077,.081,.182)
  for ob in sc.objects:
   if ob.type=='LIGHT' and ob.data.type=='AREA':
    ob.data.energy*=.55 if key not in ('story-rind','story-bridge') else .42
    if ob.location.x>1:ob.data.color=(.32,.55,1)
    elif ob.location.x<-1:ob.data.color=(1,.61,.32)
 if key=='tour-eaves':
  dest=root/'build/chapel/sets';dest.mkdir(parents=True,exist_ok=True)
  sc.render.resolution_y=1152;sc.cycles.samples=14;sc.cycles.max_bounces=4
  sc.world.color=(.108,.122,.208)
  sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
  for ob in sc.objects:
   if ob.type=='LIGHT' and ob.data.type=='AREA':ob.data.energy*=.62
 if key=='tour-mantle':dest=root/'build/mantle';dest.mkdir(parents=True,exist_ok=True)
 sc.render.image_settings.file_format='PNG';sc.render.filepath=str(dest/(key+'.png'))
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/(key+'.blend')))
 bpy.ops.render.render(write_still=True)
for key in sys.argv[sys.argv.index('--')+1:]:render(key)

