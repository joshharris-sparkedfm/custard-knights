"""Arena sets for the fixed high camera, baked without players, effects or HUD.
Usage: blender -b -P art/blender/field.py -- tour-vespers-bakehouse
The same coordinate system as the collision grid and the six existing arenas.
"""
def surface(key,colour,rough=.58,metal=.0,detail=4.8,strength=.21,grain=False):
 rgb=tuple((int(colour[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1.,)
 a=bpy.data.materials.new(key);a.use_nodes=True
 nodes=a.node_tree.nodes;link=a.node_tree.links.new
 p=nodes.get('Principled BSDF').inputs;p['Roughness'].default_value=rough;p['Metallic'].default_value=metal
 v=nodes.new('ShaderNodeNewGeometry').outputs['Position']
 if grain:
  scale=nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
  scale.inputs[1].default_value=(.74,13.,2.8);link(v,scale.inputs[0]);v=scale.outputs[0]
 n=nodes.new('ShaderNodeTexNoise');link(v,n.inputs['Vector'])
 n.inputs['Scale'].default_value=detail;n.inputs['Detail'].default_value=6;n.inputs['Roughness'].default_value=.74
 ramp=nodes.new('ShaderNodeValToRGB')
 for e,x,k in zip(ramp.color_ramp.elements,[.275,.69],[.52,1.26]):
  e.position=x;e.color=tuple(y*k for y in rgb[:3])+(1.,)
 link(n.outputs['Fac'],ramp.inputs[0]);link(ramp.outputs[0],p['Base Color'])
 bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.025
 link(n.outputs['Fac'],bump.inputs['Height']);link(bump.outputs['Normal'],p['Normal'])
 mat[key]=a
def treatment():
 for i,c in enumerate(['7a6d7b','675e72','716879','877686','887680']):surface('paver'+str(i),c,.44,.07)
 for i,c in enumerate(['945335','9b6246','774337','74463b']):surface('timber'+str(i),c,.51,.0,3,.16,True)
 surface('lead','544b67',.32,.37)
 surface('copper','ae6b38',.37,.65)
 surface('worn','775c61',.59,.0,3.9,.36)
 surface('brickwork','a24e36',.49,0,5,.26)
 surface('mortar','3d3547',.73,0,6,.4)
 surface('claret','902842',.73,0,8,.23)
 surface('smudge','514054',.7,0,4,.33)
 surface('willow','475c49',.7,0,5,.21)
def flags(tiles,width=79,depth=48,top=78,end=805):
 # Fill each row with irregular lengths and real bevels. Slight wear on the high points.
 y=top
 while y<end:
  x=-random.choice([0,22,42]);d=depth+random.choice([-3,0,3])
  while x<1284:
   w=random.choice([width,width,width-21,width+21]);z=random.uniform(-.22,.18)
   slab(random.choice(tiles),x+w/2,y+d/2,-3.2+z,w-.67,d-.63,6.4,1.03,random.uniform(-.0035,.0035))
   x+=w
  y+=d
def candles(x,y,z):
 for i in [-1,0,1]:
  h=9 if i else 16
  drum('cream',x+5*i,y,z+h*.5,2.1,h)
  ball('lamp',x+5*i,y,z+h+2.1,2.83,3,6.1)
 light(x,y+5,z+16,3.7,(1,.41,.13),13)
def storage(x,y,k=1):
 drum('timber0',x,y,16*k,19*k,32*k)
 for z in [3,15,29]:drum('iron',x,y,z*k,20*k,3.2*k)
 drum('timber1',x,y,32*k,16*k,2*k)
 drum('brass',x+5*k,y-3*k,34*k,2*k,1.5*k)
def prep(x,y):
 for dx in (-43,43):slab('oak',x+dx,y,12,6,30,24)
 slab('timber1',x,y,25,111,35,7,2)
 slab('linen',x-22,y,29,36,35,2)
 for i in (-1,0,1):
  ball('bread',x-20+i*11,y,35,15,24,12)
  for j in [-1,0,1]:ball('hay',x-20+i*11,y+4*j,40.55,7,2,1)
 drum('lead',x+27,y,34,12,11)
 drum('cream',x+27,y,40,10,2)
 candles(x+46,y,28)
def cornice(k):
 # Traceried windows and continuous carved stone sills.
 slab('deep',640,72,36,1322,94,152)
 for i in range(11):
  x=40+120*i
  slab('lead',x,108,39,113,21,99,2)
  slab('deep',x,119,44,89,7,85,3)
  for j in range(-2,3):
   slab('river' if i%3!=1 else 'glint',x+j*15,126,38,13,5,62-abs(j)*10,2)
   slab('bronze',x+j*15,131,34,1.5,3,47,.4)
  for h in [23,51]:slab('iron',x,131,h,81,4,3)
  for sign in [-1,1]:
   slab('copper',x+sign*19,132,62,48,4,4,.5).rotation_euler.y=sign*.58
  slab('slate',x,133,5,116,14,8,1.3)
  slab('lead',x-60,128,53,23,30,105,3)
  for z in [5,13,68,88]:slab('copper',x-60,128,z,30,32,4,.75)
  if i%2:lantern(x-60,143,25,.92)
  else:light(x,134,64,13,(.24,.49,1),29)
 for x in [16,1264]:
  for y in range(150,795,63):
   slab('lead',x,y,9,37,62,28,2)
   slab('bronze',x,y,25,31,57,6,1)
 for i in range(11):
  x=40+120*i
  slab('lead',x,789,10,119,38,34,2)
  slab('copper',x,767,11,117,3,4,.4)
  if i in [0,4,6,10]:lantern(x,790,17,.8)
def bakehouse():
 flags(['paver0','paver1','paver2','worn','paver3'],77,47)
 # Fire-blackened hearth. Inlaid runnels drain the narrow kitchen.
 for y in [351,529]:
  slab('deep',640,y,.44,1280,9.5,.63,.1)
  for sign in [-1,1]:slab('copper',640,y+sign*5.35,.86,1280,1.5,.9,.14)
  for x in range(0,1280,16):slab('lead',x,y,.92,6,10.6,1,.12)
 for x in [144,1136]:
  for y in (191,689):
   for j in range(4):slab('timber'+str(j),x,y+j*19,.66,207,18.5,1.31,.36)
 for y in [239,440,641]:
  for x in [40,1240]:
   d=1 if x==40 else -1
   slab('deep',x,y,5,73,109,18)
   for i in range(5):
    slab('timber2',x,y+(i-2)*18,17,69,16.4,7)
    slab('brass',x,y+(i-2)*18,21,53,1,1,.2)
   for sign in [-1,1]:
    xx=x+d*12;yy=y+sign*59
    drum('iron',xx,yy,28,18,60);drum('copper',xx,yy,53,20,8)
    lantern(xx,yy,58,.72)
   if d<0:light(x-49,y,87,52,(.26,.46,1),45)
   else:light(x+61,y,87,39,(1,.33,.07),48)
 for y in [153,764]:
  for x in (146,465,769,1100):prep(x,y)
  for x in [296,932]:
   storage(x,y,.94);storage(x+34,y+5,.82)
 for i in range(3):
  for j in range(5-i):
   geom('timber'+str(j%3),'ring',81,398+j*16+i*7,14+i*16,21,21,84,.53,ry=pi/2)
   geom('hay','ring',124,398+j*16+i*7,14+i*16,15,15,2,.45,ry=pi/2)
 for i in range(7):
  a=-pi/2+i*pi/6
  slab('brickwork',200-78*cos(a),441+69*sin(a),1,26,24,2,.6,a)
 for i in range(3):
  x=106+i*26
  ball('hay',x,547+(i%2)*16,14,33,38,35)
  ball('linen',x,547+(i%2)*16,29,23,27,8)
  drum('cream',x,547+(i%2)*16,32,8,2)
 light(206,442,97,75,(1,.28,.034),67)
 light(619,810,112,56,(1,.37,.097),66)
def floor(key):
 treatment()
 slab('mortar',640,420,-11,1340,860,15)
 if key=='gallery':
  gallery()
  return
 if key=='bakehouse':bakehouse()
 elif key=='bog':marsh()
 elif key=='grass':courtyard()
 elif key=='roof':rooftop()
 elif key=='ice':winter()
 elif key=='factory':smithy()
 elif key=='dungeon':larder()
 else:raise ValueError(key)
 cornice(key)

def web(name,v,f,m):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update()
 ob=bpy.data.objects.new(name,mesh);sc.collection.objects.link(ob)
 ob.data.materials.append(mat[m])
 return ob

def strip(name,m,a,b,begin=0,end=1280,step=4):
 v=[];f=[]
 for x in range(begin,end+1,step):
  n=len(v)
  if n:f.append((n-2,n-1,n+1,n))
  v.extend([point(x,*a(x)),point(x,*b(x))])
 return web(name,v,f,m)

def rushes(x,y,s=1):
 for i in range(8):
  h=random.choice([16,24,34,46,52])*s
  q=(i-3.5)*.16
  geom(random.choice(['reed','willow','moss','tips']),'cap',x+q*h*.62,y+random.randint(-8,8),h*.4,4*s,5*s,h,.1,ry=q)
 for i in (-1,1):
  geom('sage','ring',x+i*4,y,16*s,2,2,37*s,.1,ry=i*.143)
  geom('hay','ring',x+i*7,y,36*s,4,4,13*s,1.2,ry=i*.143)

def marsh():
 surface('blackwater','37625d',.201,.26,3.63,.138,True)
 surface('peat','506657',.85,0,2.65,.44)
 surface('lichen','68725a',.67,0,7,.36)
 slab('blackwater',640,440,-2,1290,760,4,.4)
 # Raised flood banks follow the edge of the crossing. Water through the duckboards.
 def bank(x):return 64+sin(x*.011)*36+cos(x*.029)*12+sin(x*.15)*3+cos(x*.271)*2
 for sign in [-1,1]:
  def lip(x):return 440+sign*(bank(x)+44)
  def far(x):return 440+sign*391
  strip('Low bank','peat',lambda x:(lip(x),-1),lambda x:(lip(x)+sign*13,4.6))
  strip('Fen moss','lichen',lambda x:(lip(x)+sign*13,4.6),lambda x:(far(x),5))
  for j in range(51):
   x=random.randrange(60,1220)
   y=lip(x)+sign*random.choice([2,8,10])
   ball(random.choice(['willow','peat','moss'] ),x,y,1,random.choice([7,14,24]),13,7)
   if j%5==0 and x%640 not in range(225,408):rushes(x,y,.49)
  for x in range(31,1260,77):
   y=440+sign*(52+random.randrange(8,36))
   for j in range(5):
    slab('mire',x+random.randint(-22,22),y+random.randint(-18,18),.25,random.choice([6,14,24]),1,.29,.1)
 # Three continuous crossings wrap round tarred support beams.
 for x in [313,967]:
  for u in (-70,70):slab('oak',x+u,440,4,18,690,11)
  for i in range(32):
   y=125+i*20
   slab('timber'+str(random.randrange(4)),x+random.randrange(-4,4),y,9,random.choice([169,175,180]),19.1,7,1.4,random.uniform(-.021,.021))
   for u in [-70,70]:drum('bronze',x+u,y,12.73,1.76,1)
 for s in [-1,1]:slab('oak',640,440+s*43,3,1250,22,7)
 for j in range(53):
  x=16+j*24
  slab('timber'+str(random.choice([0,2,3])),x,440,6,23,random.choice([115,119,123]),5,.7)
  for a in [-1,1]:drum('iron',x,440+a*43,8.65,1.8,1)
 for x in [36,1244]:
  for y in [167,255,369,510,650,752]:
   drum('oak',x,y,18,16,42);drum('timber1',x,y,40,15,2)
   for z in (17,23,29):drum('hay',x,y,z,17,4)
   if y in (255,650):lantern(x,y,41,.83)
   rushes(x+(19 if x<640 else -19),y+7,1.15)
 for y in (152,773):
  for x in range(36,1280,86):
   rushes(x+random.randrange(-16,17),y)
 for x in (94,544,826,1190):light(x,481,96,28,(.11,.78,.63),58)

def courtyard():
 surface('abbey','6d7165',.65,.03,3.8,.33)
 surface('minster','726b69',.62,.02,4.5,.295)
 surface('tarnish','56605b',.58,.05,5.7,.29)
 surface('crossing','8a7766',.48,.04,5.1,.29)
 surface('silk','c08d50',.47,.26,8,.19)
 surface('brocade','6d2039',.72,.03,8,.34)
 slab('willow',640,425,-3,1270,740,5)
 flags(['abbey','abbey','minster','tarnish','paver1'],74,47)
 for x in (307,973):
  for i in range(14):
   for side in (-1,1):
    slab(random.choice(['crossing','worn','crossing']),x+side*33,121+49*i,1,65,48,4,1.4)
  for side in [-1,1]:
   slab('lead',x+side*69,440,1,7,678,3)
   slab('brass',x+side*69,440,2.53,1.5,675,.6,.1)
 def cloth(x,k,raised=0):
  d=abs(k)/68
  return (440+k+2.1*sin(x*.044)+.75*sin(.121*x+k*.09)+d*d*sin(x*.19),
      5.9+raised+d*d*(1.3*sin(x*.115+k*.07)+.9*cos(x*.23)+1.33*cos(x*.056))+.83*sin(x*.019))
 for k in range(-68,68,4):
  strip('Velvet runner','brocade' if abs(k+2)>47 else 'claret',lambda x:cloth(x,k),lambda x:cloth(x,k+4),step=2)
 for side in [-1,1]:
  for k,d in [(66,2),(61,1),(49,2),(46,1)]:
   strip('Gilt thread','silk',lambda x:cloth(x,k*side,.35),lambda x:cloth(x,k*side+side*d,.35),step=2)
  for x in range(41,1244,23):
   y,z=cloth(x,side*56,.35)
   slab('silk',x,y,z,5,4,.75,.1,.7854)
  for x in range(24,1260,4):
   y,z=cloth(x,side*68,-.5)
   slab(random.choice(['claret','brocade']),x,y,z,2,random.choice([2,3,7]),1,.23,random.uniform(-.43,.43))
 # Trained roses along the parapet.
 for y in (153,773):
  for x in range(52,1260,140):
   slab('patina',x,y,13,98,25,22,3)
   slab('copper',x,y,23,102,27,4,1.4)
   for i in range(17):
    xx=x+random.randint(-45,45);yy=y+random.randint(-9,9)
    geom(random.choice(['willow','sage','leaf','moss']),'ball',xx,yy,30,11,24,13,0,ry=.6,rz=random.random()*5)
    if i%2==0:
     ball(random.choice(['bud','berry','cream']),xx,yy,38,9,11,9)
     ball('honey',xx,yy,42,4,4,3)
 for x in (23,1257):
  for y in (213,346,533,665):
   slab('lead',x,y,17,45,44,34,3);slab('copper',x,y,37,49,47,6)
   lantern(x,y,39,1.03)
  for i in range(33):
   xx=x+random.choice([-22,0,22])
   rushes(xx,random.randint(145,765),.53)

def spires(x,y):
 for dx,k in [(-24,.69),(26,.67),(0,1.)]:
  h=68*k
  drum('brickwork',x+dx,y,h/2,14*k,h)
  drum('lead',x+dx,y,h,17*k,7*k)
  drum('deep',x+dx,y,h+3*k,12*k,3*k)
  for z in [16,36,52]:drum('copper',x+dx,y,z*k,14.5*k,3*k)
 light(x,y+14,46,13,(1,.35,.13),21)

def rooftop():
 for i,c in enumerate(['474b61','48526a','5c5c74','47516a','535169']):surface('slate'+str(i),c,.37,.16,3.4,.19)
 surface('ridge','796666',.31,.46)
 # Pitched runs, leading edge of each tile stands proud of the next.
 for i in range(22):
  y=117+i*31
  for j in range(22):
   x=j*61-(i%2)*30
   ob=slab('slate'+str(random.randrange(5)),x,y,-1,60.25,36,6,2.6)
   ob.rotation_euler.x=-.121
 for x in (61,304,548,732,976,1219):
  slab('iron',x,440,5,13,670,5)
  slab('ridge',x,440,8,6,668,4,1.9)
  for y in range(140,771,75):slab('copper',x,y,10,9,5,3)
 for y in (144,769):
  for x in (103,395,887,1177):spires(x,y)
  for x in (250,640,1030):
   slab('iron',x,y,14,93,32,29,4)
   for i in range(-2,3):slab('glint',x+i*17,y+15,15,13,6,21,2)
   for s in [-1,1]:
    o=slab('ridge',x+25*s,y,44,63,39,6,2)
    o.rotation_euler.y=s*.53
   light(x,y+11,36,14,(1,.55,.18),24)
 for x in [20,1260]:
  for y in [223,440,657]:
   drum('lead',x,y,32,25,53)
   drum('copper',x,y,59,29,5)
   geom('patina','cap',x,y,88,68,68,63,1)
   ball('brass',x,y,118,8,8,12)
   light(x,y,83,28,(.25,.51,1),48)

def winter():
 for i,c in enumerate(['486483','426581','49728e','526b84','567b94']):surface('winter'+str(i),c,.29,.1,6,.1)
 surface('snow','bed3dc',.74,0,9,.24)
 surface('cloud','97b2c1',.63,0,3.1,.14)
 surface('glacier','70a6b9',.23,.3,1.71,.32)
 flags(['winter'+str(i) for i in range(5)],106,61)
 # Stone buttresses frame the keep, frost accumulates on the upwind side.
 for edge in (20,1260):
  s=1 if edge==20 else -1
  for i in range(50):
   x=edge+s*random.randint(3,17)
   y=112+13*i
   ball('cloud',x,y,8,random.choice([41,67,82]),74,23)
   ball('snow',x,y,16,random.choice([29,44,57]),59,26)
  for y in [193,356,545,698]:
   x=edge+s*13
   for j in [-1,0,1]:
    scale=1-abs(j)*.5
    ob=geom('glacier','cap',x+s*j*19,y,38*scale,40*scale,46*scale,112*scale,1)
    ob.rotation_euler.y=.37*j*s;ob.rotation_euler.x=-.15*j
   light(x,y+24,43,34,(.125,.66,1),20)
 for y in [146,778]:
  for x in range(12,1280,30):
   yy=y+random.randrange(-8,8)
   ball('cloud',x,yy,13,random.choice([66,72,84]),68,27)
   ball('snow',x,yy,25,random.choice([51,74]),61,28)
  for x in range(161,1280,240):
   drum('lead',x,y,24,26,52);drum('brass',x,y,52,27,6)
   lantern(x,y,55,.79)
   light(x,y+8,44,31,(.25,.7,1),37)
  for x in [52,280,516,767,1000,1228]:
   for dx,k in [(-26,.68),(17,.71),(0,1)]:
    for j in range(3):
     h=37+j*22;w=68-j*14
     geom('willow','cap',x+dx,y,h*k,w*k,w*k,60*k)
     geom('snow','cap',x+dx,y,(h+7)*k,(w-5)*k,(w-5)*k,54*k)

def pipe(m,x1,x2,y,z,r):
 geom(m,'ring',(x1+x2)/2,y,z,r*2,r*2,x2-x1,.7,ry=pi/2)
 for x in range(x1,x2,84):
  geom('brass','ring',x,y,z,r*2+5,r*2+5,6,.8,ry=pi/2)

def smithy():
 for i,c in enumerate(['865444','80523f','845846','79504a']):surface('deck'+str(i),c,.41,.08,2.27,.25,True)
 surface('lathe','685564',.3,.44,4,.22)
 flags(['deck'+str(i) for i in range(4)],137,27)
 for y in [226,438,654]:
  slab('lead',640,y,1,1240,23,2,.7)
  for d in [-9,9]:
   slab('copper',640,y+d,2.5,1240,2,2,.6)
  for x in range(15,1280,35):
   slab('lathe',x,y,2.3,34,12,1.4,.34)
   drum('iron',x-11,y,3.31,2,1)
   drum('iron',x+11,y,3.31,2,1)
 for y in [143,778]:
  pipe('copper',0,1296,y,19,11)
  for x in [60,279,515,765,1001,1220]:
   drum('iron',x,y,18,39,38)
   drum('copper',x,y,40,36,6)
   drum('deep',x,y,44,30,4)
   drum('bread',x,y,46,29,3)
   drum('jam',x,y,48,24,3)
   for d in [-1,1]:
    for j in range(-2,3):
     slab('hay',x+j*6,y+j*4*d,51+d,47-3*j*j,5,4,1,d*.7854)
   light(x,y,71,19,(1,.25,.074),32)
 for x in [18,1262]:
  for y in [230,440,650]:
   drum('iron',x,y,41,28,89);drum('copper',x,y,53,30,58)
   for z in [24,74,94]:drum('brass',x,y,z,32,5)
   ball('copper',x,y,99,63,63,39);drum('iron',x,y,120,12,12)
   for j in [-1,0,1]:
    slab('lamp',x+j*9,y+23,47,4,8,26,1)
   light(x,y+29,48,32,(1,.31,.07),24)

def larder():
 for i,c in enumerate(['4a4058','56475b','51455b','50415b','52485e']):surface('obsidian'+str(i),c,.35,.21,2.93,.24)
 flags(['obsidian'+str(i) for i in range(5)],87,53)
 for x in [156,1124]:
  for d in [-1,1]:slab('bronze',x+11*d,440,1,3,640,2,.6)
  slab('deep',x,440,.34,18,640,1,.22)
  for y in range(125,760,15):slab('lead',x,y,1,17,7,2,.48)
 for y in [147,772]:
  pipe('iron',0,1300,y,10,13)
  for x in range(95,1260,220):
   for a in [-1,1]:drum('iron',x+32*a,y,22,7,44)
   geom('timber0','ring',x,y,43,17,17,98,.5,ry=pi/2)
   for dx in (-17,0,17):
    ball('brickwork',x+dx,y,37,28,43,32)
    for i in [-1,0,1]:slab('hay',x+dx,y+i*7,52,17,3,2,.43,-.23)
   for z in [6,10,18]:slab('ember',x,y,z,64,29,3)
   light(x,y+12,22,13,(1,.095,.016),18)
 for x in [26,1254]:
  for y in (204,366,520,696):
   drum('iron',x,y,20,27,48);drum('copper',x,y,43,29,6)
   drum('deep',x,y,47,24,5);drum('ember',x,y,51,22,4)
   for i in range(8):
    dx=random.randint(-15,15);dy=random.randint(-12,12)
    ball('charcoal',x+dx,y+dy,53,16,13,9)
    geom('lamp','cap',x+dx,y+dy,63,9,10,random.choice([19,27,34]),0,ry=dx*.018)
   light(x,y,73,55,(1,.128,.021),32)

def gallery():
 # The right edge touches the playfield, the left fades into the widescreen mask.
 slab('lead',684,417,5,1460,1040,19)
 slab('claret',940,420,20,712,951,23)
 for x in (706,842,978,1114,1210):
  slab('lead',x,414,37,90,928,33,6)
  slab('bronze',x,415,54,64,929,7)
  slab('iron',x,416,64,60,932,16,5)
  for d in [-1,1]:
   slab('copper',x+d*17,415,74,2,929,5)
  for y in (149,430,714):
   slab('iron',x,y,64,97,51,37,3)
   for dy in [-24,24]:slab('copper',x,y+dy,68,96,4,44)
   slab('copper',x,y,89,37,28,11,2,pi*.25)
   slab('lead',x,y,95,31,23,7,2,pi*.25)
   slab('bronze',x,y,99,19,14,5,1,pi*.25)
 for x,z,m,w in [(1260,61,'mortar',33),(1265,82,'copper',7),(1272,90,'iron',11),(1279,95,'brass',3)]:
  slab(m,x,415,z,w,940,14,.94)
 for y in [144,747]:light(1215,y,145,59,(1,.38,.098),68)
