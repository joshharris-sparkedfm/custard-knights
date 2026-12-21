"""Story fields. Run field.py -- story-steve story-bakery ...
Built in campaign coordinates. Solid scenery stays on the collision footprints,
with walkable flour, rosettes and paving through the rest of the stage."""
def stage(id):
 sc['pilgrimage']=True
 for m in ('slate','slab','stone','plank','cedar','leather','wood','tile','brass','gold','jade'):
  if m in mat:
   p=mat[m].node_tree.nodes.get('Principled BSDF').inputs
   p['Roughness'].default_value=.43 if m not in ['gold','brass'] else .27
   if m in ('brass','gold'):p['Metallic'].default_value=.63
 globals()['scene_'+id]()

def sweet(x,y,z,s=1):
 ball('bread',x,y,z,28*s,19*s,16*s)
 for i in (-1,0,1):geom('cream','ball',x+i*6*s,y,z+(7-i*i)*s,2*s,12*s,1.6*s,rz=-.32)
def firelight(x,y,z,w,p=24):
 for i in range(-4,5):
  h=(1.13-.11*abs(i))*random.uniform(.7,1.5)*w*.28
  ball('lamp',x+i*w*.092,y,z+h*.35,w*.14,w*.12,h)
 light(x,y+15,z+12,p,(1,.22,.032),w*.33)
def fireplace(x,y,z,w):
 # Arch stones with a brass rim and a warm pool across the threshold.
 for m,r,d in [('oak',.55,0),('bronze',.497,5),('gold',.457,8),('iron',.43,10)]:
  geom(m,'ring',x,y+d,z+w*.21,w*r*2,w*r*2,6,1,rx=1.18)
  slab(m,x,y+d,z+.13*w,w*r*2,7,.29*w)
 slab('brick',x,y+17,z-.12*w,1.13*w,.28*w,.29*w)
 slab('wood',x,y+23,z+.003*w,1.19*w,.25*w,.075*w)
 for i in range(11):
  a=i*pi/10
  geom('brick' if i%2 else 'wood','box',x+w*.528*cos(a),y+12,z+w*(.23+.521*sin(a)),w*.125,19,w*.144,1.75,ry=-a)
 firelight(x,y+23,z+.11*w,.88*w,23*w/88)
 for i in range(-2,3):
  geom('oak','ring',x+i*w*.15,y+28,z+.076*w,.082*w,.072*w,.184*w,1,ry=pi/2,rz=.15*i)
def track_y(x):
 keys=[(-100,497,0),(380,420,-.56),(580,300,0),(820,540,.22),(1100,440,-.21),(1430,421,0)]
 for a,b in zip(keys,keys[1:]):
  if a[0]<=x<=b[0]:
   w=b[0]-a[0];t=(x-a[0])/w
   return a[1]+(b[1]-a[1])*(3-2*t)*t*t+t*(1-t)*w*((1-t)*a[2]-t*b[2])
def onroad(x,d):
 dy=(track_y(x+1)-track_y(x-1))*.5
 return track_y(x)+d*sqrt(1+dy*dy)
def ribbon(name,start,stop,lo,hi,z):
 verts=[]
 for x in range(start,stop+1,3):
  for off in (lo,hi):verts.append(point(x,onroad(x,off),z))
 me=bpy.data.meshes.new('Banked route')
 me.from_pydata(verts,[],[(i,i+1,i+3,i+2) for i in range(0,len(verts)-2,2)])
 me.materials.append(mat[name]);sc.collection.objects.link(bpy.data.objects.new('Milk run',me))
def scene_steve():
 lawn()
 for m,d,z in [('moss',79,1.15),('oak',72,1.24),('brass',70,1.34),('clay',66,1.52),('sand',60,1.75)]:
  ribbon(m,21,1260,-d,d,z)
 for s in [-1,1]:
  for d,w,z,m in [(27,5,1.96,'clay'),(27,2,2.11,'hay'),(56,1.4,2.11,'peach')]:
   ribbon(m,21,1260,s*d-w,s*d+w,z)
  for x in range(40,1258,16):
   if 881<x<980:continue
   y=onroad(x,s*67)
   dy=(onroad(x+2,s*67)-onroad(x-2,s*67))/(4*T)
   slab(['sand','clay','hay','sand'][x//16%4],x,y,2.85,15.1*sqrt(1+dy*dy),7,3,1.33,-math.atan(dy))
  for x in [154,277,514,702,829,1051,1198]:
   y=onroad(x,s*91)
   if s<0 and x>1000:continue
   plant(x,y,.78)
   if (x>700)==(s>0):lantern(x+20,y,0,.74)
 for x in [232,395,500,668,761,1006,1166]:
  for j in (0,9):
   for d in [-1,1]:
    dy=(track_y(x+1)-track_y(x-1))/(2*T)
    slab('straw',x+j,onroad(x+j,5*d),2.34,13,2.91,.7,.35,-math.atan(dy)+d*.73)
 # Flush timber between the two orchard banks. No false pit or barrier.
 for x in range(886,982,12):
  slab('cedar' if x%3 else 'woodlight',x,track_y(x),3.14,11.7,192,2,.8)
  for d in (-1,1):
   drum('gold',x,track_y(x)+d*72,4.52,2,1)
 for d in (-1,1):
  for x in [884,979]:lantern(x,track_y(x)+d*87,6,.8)
 for x in range(100,1210,120):rail(x,134,114);rail(x,752,114)
 country_edge('steve')
 for x,y,r in [(580,300,65),(820,540,65),(1100,440,75)]:
  for d in [-1,1]:
   u=x+r*d
   drum('slate',u,y,2.21,20,3);drum('bronze',u,y,4,15,2)
   drum('brass',u,y,5.6,11,2)
   light(u,y,39,14,(1,.49,.093))
 for x,y in [(185,655),(575,704),(921,181),(698,176),(310,710)]:
  for d in [-1,1]:hedge(x+d*25,y,.93)
  lantern(x,y,0,.85)
 # The barn roof runs behind Steve's cage. Golden grain sits on the sill.
 for i in range(11):
  x=101+29*i
  slab('wood',x,177,33,28.6,66,66,2)
  slab('teal' if i%2 else 'jade',x,173,70,28.9,82,13,2)
  slab('brass',x,211,71,4,84,4)
 for x in [148,255,359]:
  arch(x,211,35,76,54)
  light(x,245,41,24,(1,.41,.09))
 for x in [85,202,306,405]:lantern(x,219,1,.9)
 for x in [100,204,801,982]:orchard_tree(x,219,1.15)
 for x in [81,1185]:
  for y in [285,629]:orchard_tree(x,y,1.19)
 for x,y in [(1090,675),(459,697)]:
  for j in range(4):
   drum('straw',x-63+42*j,y,14,20,28);drum('bronze',x-63+42*j,y,17,20.5,5)
  lantern(x+76,y,1,1.17)

def cider_bed(x,y,d,scale):
 # The outer curb measures exactly two cells, with either one or two rows.
 # Bake its shadow with the field. Live actors are drawn above the canopy.
 for m,z,w,depth,h in [('leather',2,80,d,5),('brick',7,77,d-3,9),
                        ('brass',12,80,d,3),('clay',14,77,d-3,3),
                        ('oak',15,69,d-10,2)]:
  slab(m,x,y,z,w,depth,h,1.4)
 for dx in [-35,35]:
  for dy in [5-d/2,d/2-5]:
   drum('brass',x+dx,y+dy,16,3.3,3)
 for i in range(4):
  slab('peach' if i%2 else 'clay',x-28+i*18.6,y+d/2-1,7,17,2,7,.8)
 for dx in [-26,-13,13,26]:
  for side in (-1,1):
   yy=y+side*(d/2-10)
   for a in [-.54,.54]:
    geom('leaf' if a<0 else 'sage','ball',x+dx+4*a,yy,20,6,14,9,rz=a)
   if side>0:ball('cream',x+dx,yy,24,4,5,5)
 drum('oak',x,y,34,5.6,41)
 for side in [-1,1]:
  geom('wood','ring',x+7*side,y,49,7,8,36,ry=.56*side)
 for j in range(12):
  a=2.4*j
  u=x+cos(a)*(10+1.7*j)*scale;v=y+sin(a)*(7+.7*j)*scale
  z=86-j*2.4
  leaf=ball(['leaf','sage','grass','moss'][j%4],u,v,z,35*scale,34*scale,30*scale)
  leaf.rotation_euler.z=a
  for k in [-1,1]:
   geom('leaf' if k==1 else 'sage','ball',u+9*k,v+5,z+10,8,16,7,rz=a+k)
  if j%3:
   ball('jam' if j%4 else 'sun',u+2,v+10,z+7,11,11,12)
   ball('glint',u,v+12,z+12,2.4,2.4,2)
   geom('tips','ball',u+5,v+10,z+14,4,8,3,rz=-.67)
def herb_beds():
 # The open south lane is walkable. No timber edging or upright lamps.
 rng=random.Random(556)
 for x in (225,729,1016):
  for j in range(3):
   for k in range(-6,7):
    if rng.random()<.23:continue
    u=x+k*18+rng.uniform(-4,4);y=676+j*19+rng.uniform(-6,6)
    ball('moss',u,y,0,29,19,2)
    for d in (-1,0,1):
     geom(['grass','sage','leaf'][d], 'ball',u+d*4,y,2.5,6,15,5,rz=d*.78+rng.uniform(-.34,.34))
    if rng.random()<.26:ball('yellow' if j==1 else 'bud',u,y,5,4,4,4)
def flour_trail():
 # Three-toed flour tracks wind from the tray to the pen.
 for j in range(9):
  t=j/8;a=.79*cos(t*pi/2)
  x=619+t*162;y=424-81*sin(t*pi/2)+(-1 if j%2 else 1)*6
  for d in (-1,0,1):
   b=a+d*.66
   geom('linen','ball',x+3*cos(b),y-3*T*sin(b),5.05,7.7,2.6,.8,rz=b)
  if j%2:
   ball('bread',x-8,y-6,6,5.5,5,4)
   ball('straw',x-10,y+3,5,3.7,4,3)
def scene_bakery():
 bakery()
 # Threshold and the back wicket meet in a cobbled apron, laid in arcs.
 pave(387,590,160,180,['smoke','stone','brick'],40,30,3)
 for x in (387,547):
  slab('bronze',x,682,3.5,6,167,2)
  for y in range(617,768,25):slab('clay',x,y,5,12,24,3,1.4)
 for j in range(2):
  for i in range(21):
   a=(i+.5)*pi/21
   r=122+19*j
   slab('peach' if (i+j)%3 else 'sand',320+r*cos(a),359+r*T*sin(a),5.09,18,14.2,1.9,.78,rz=-a)
 # A copper surround on the left becomes the baker's open oven.
 slab('brick',206,370,47,103,23,94,3)
 fireplace(206,373,25,82)
 for x in (137,274,390,507):
  lantern(x,373,4,.71)
 light(421,400,50,36,(1,.46,.16))
 # A loaf above the red shop sign. Layered slate dormers on the eaves.
 for x in (207,395):
  slab('leather',x,301,161,71,16,54,3)
  arch(x,312,158,54,35)
  for s in (-1,1):
   geom('teal','box',x+20*s,303,185,53,36,11,2,ry=.55*s)
   slab('gilt',x+20*s,318,185,53,5,5).rotation_euler.y=.55*s
 sweet(320,342,160,2.25)
 # The delivery lane stays clear for combat and carries the oven spill.
 light(586,458,83,32,(1,.59,.29),53)
 light(633,289,107,14,(1,.64,.29),31)
 herb_beds()
 # Footprints remain unchanged. A low paved connection to the chicken pen.
 for j in range(12):
  x=585+j*18.6;y=443-99*sin(j*pi/21)
  a=math.atan(.99*cos(j*pi/21))
  w=18.6/cos(a)
  slab('smoke',x,y,1.44,w,38,3,4,a)
  slab('sand' if j%3 else 'peach',x,y,2.87,w-1.6,37,3,2,a)
  for d in [-1,1]:
   u=x-22*sin(a)*d;v=y-T*22*cos(a)*d
   slab('clay',u,v,2.61,w,6,5,1.25,a)
 flour_trail()
 cider_bed(640,300,40,.93)
 cider_bed(1200,720,80,.87)
 for x in [91,550,744,1174]:orchard_tree(x,201,.82)

def cookie(x,y,z,r,jam=False):
 for h,m,ratio in [(0,'clay',1),(5,'straw',.98),(10,'bread',.88),(13,'hay',.82)]:
  drum(m,x,y,z+h,r*ratio,7)
 for i in range(12):
  a=i*pi/6
  ball('linen',x+cos(a)*r*.85,y+sin(a)*r*.85*T,z+11,r*.23,r*.23,10)
  drum('brick',x+cos(a)*r*.62,y+sin(a)*r*.62*T,z+16,r*.045,2)
 if jam:
  ball('berry',x,y,z+17,r*.85,r*.85,r*.43)
  ball('pink',x-r*.14,y-r*.12,z+17+r*.19,r*.18,r*.082,3)
 else:
  for i in range(4):slab('straw',x,y,z+17,r*.81,4,2,1,i*pi/4)
def scene_biscuit():
 # A waxed timber piste with a biscuit amphitheatre and five prize tins.
 slab('iron',640,440,-5,1230,680,9)
 pave(40,120,1200,640,['plank','wood','cedar'],131,32)
 rug(640,440,1200,215,'nightblue')
 for x in [175,365,925,1115]:
  for d in [-1,1]:
   slab('gilt',x,442+d*61,2.95,2,36,1)
   for k in range(4):slab('brass',x,442+d*(39+12*k),3,10,2,1)
 for d in [-1,1]:
  y=440+d*129
  for j in range(3):slab(['oak','brass','wood'][j],640,y+d*10*j,2,1215,9,5)
  for x in range(65,1231,44):slab('gilt',x,y,5,7,7,3,.6,pi/4)
 for x in [155,1130]:
  for y in [225,687]:
   for j in range(3):
    cookie(x,y,5+j*15,80,j==2)
   for d in [-1,1]:
    lantern(x+d*89,y,1,.92)
    for k in range(4):
     cookie(x+d*(83+k*18),y+(k%2)*29-7,6+k*10,29,k%2==0)
 for x in [368,919]:
  slab('wood',x,190,24,143,73,48,4)
  slab('brass',x,193,52,146,83,9,1)
  for j in range(-3,4):
   u=x+18*j
   geom('cedar','ring',u,227,58,4,4,91,ry=-.16*j)
   geom('iron','cap',u-9*j,227,105,13,13,21,2,ry=-.16*j)
   for d in [-1,1]:geom('wine','box',u+d*4,230,52,6,3,24,ry=.22*d)
  rail(x,237,134,'oak')
 # The prize hearth and side wings.
 slab('brick',640,151,32,296,79,64,4)
 fireplace(640,205,29,129)
 for d in [-1,1]:
  x=640+117*d
  for j in range(4):cookie(x,219,6+j*16,49,j==3)
  light(x,259,66,28,(1,.5,.1))
 for x in [388,892]:
  for j in range(4):
   y=656+(j%2)*54
   cookie(x+(j//2)*60-30,y,4,34,j%3==0)
 for i in range(5):
  x=480+i*80
  for z,r,m in [(3,37,'oak'),(8,35,'gold'),(13,31,'teal'),(17,28,'nightblue')]:drum(m,x,662,z,r,5)
  for j in range(8):
   a=pi*j/4
   ball('gilt',x+31*cos(a),662+24*sin(a),17,4,4,4)
  slab('gold',x,719,4,62,4,2)
 for x in [83,321,957,1195]:
  for y in [312,604]:lantern(x,y,1,.91)
 for i in range(220):
  x=random.randrange(48,1230);y=random.choice([random.randrange(125,310),random.randrange(602,755)])
  if 432<x<846 and y>593:continue
  r=random.choice([3,4,6,9]);slab('bread' if i%2 else 'straw',x,y,3,r,r,5,1.4,random.random()*2)

def copper_pipe(x,y,length,turn=False):
 for z,m,r in [(5,'iron',18),(11,'bronze',13),(14,'brass',10)]:
  geom(m,'ring',x,y,z,r*2,r*2,length if not turn else length/T,2,ry=0 if turn else pi/2,rx=pi/2 if turn else 0)
 for j in range(0,int(length+1),57):
  a=j-length/2
  for off in [0,6]:geom('gold' if off else 'oak','ring',x+(0 if turn else a+off),y+(a+off if turn else 0),11,34,34,5,1,ry=0 if turn else pi/2,rx=pi/2 if turn else 0)
def cooling_race(y):
 for m,z,d in [('iron',1,75),('bronze',2,69),('brass',3,57),('deep',4,52),('river',5,47)]:
  slab(m,643,y,z,1106,d,1)
 # The race is covered, unlike the three bridge pits.
 for i in range(79):
  x=97+i*14
  slab('iron',x,y,8,9,59,6,1.5)
  slab('patina',x,y,11,5,52,1)
  if i%4==0:
   slab('bronze',x,y,12,12,69,5)
   for d in (-1,1):drum('gold',x,y+d*28,16,3,4)
 for d in (-1,1):slab('oak',640,y+32*d,8,1122,5,9)
def scene_rind():
 locks()
 # The basin never reads as a pit. All non-solid grating is bolted flat.
 cooling_race(685)
 cooling_race(228)
 for x in [98,1181]:
  copper_pipe(x,453,394,True)
  for y in [258,658]:
   drum('iron',x,y,13,35,26)
   drum('gold',x,y,27,32,3)
   drum('patina',x,y,31,25,4)
   for i in range(8):drum('brass',x+18*cos(i*pi/4),y+14*sin(i*pi/4),34,3,4)
   lantern(x,y,33,.95)
 for x in [281,594]:
  fireplace(x+47,177,13,71)
 for x in [325,631,984]:
  for s in [-1,1]:
   drum('bronze',x+s*40,181,25,11,50);drum('gilt',x+s*40,181,51,12,4)
   drum('bronze',x+s*40,181,64,9,24)
 # Turntable plates run clear of the swing telegraph, guard and access cells.
 for x in [187,403,615,828,1045]:
  for y in [308,599]:
   if y==308 and x>=800 or y==599 and x>=800:continue
   slab('deep',x,y,1,188,63,1,2)
   slab('patina',x,y,2,185,60,1,2)
   for d in [-1,1]:
    slab('brass',x,y+25*d,3,181,3,1)
    for s in [-1,1]:drum('gold',x+79*s,y+17*d,3,4,1)
   for j in range(-4,5):
    slab('iron',x+14*j,y,3,7,30,1,.2,-.49)
 for x in [246,473,693,974,1115]:
  light(x,695,77,19,(.18,.64,1),47)
 for x in [179,490,801]:light(x,203,68,24,(.08,.57,1),56)
 slab('iron',1100,188,5,220,132,9)
 for x in [996,1204]:
  slab('bronze',x,196,14,14,126,18)
  for y in range(141,255,15):drum('gold',x,y,24,4,4)
  lantern(x,246,24,1)
 # Contrasting apron for the winch on its real approach.
 for m,z,w,d in [('oak',1,162,82),('brass',2,153,75),('wood',3,146,69)]:
  slab(m,970,597,z,w,d,1)
 for x in range(901,1044,17):slab('gilt',x,597,4,1,66,1)
 # Recessed pulley line, between steel padeyes at each end.
 for n in range(2):
  x=1032+n*92
  for m,z,w in [('brass',1,18),('iron',2,14)]:slab(m,x,406,z,w,318,1)
  for j in range(31):
   y=256+10*j
   if j%2:slab('gilt',x,y,4,4,11,3)
   else:
    slab('bronze',x,y,4,11,13,2)
    slab('iron',x,y,5,6,7,2)
  for y in [270,554]:
   drum('iron',x,y,4,20,7);drum('gold',x,y,8,16,3);drum('bronze',x,y,11,11,4)

def sluice(x,y,pattern):
 # Three paired sluice towers on the square gate footings.
 for d in [-1,1]:
  u=x+15*d
  slab('oak',u,y,31,10,33,62)
  for z in [11,48]:slab('gold',u,y,z,12,34,3)
  slab('wood',u,y+13,34,6,5,37)
 if pattern==0:
  for j in range(3):
   geom('woodlight','ring',x,y+14,25+14*j,13,13,47,2,ry=pi/2)
  for d in [-1,1]:geom('bronze','ring',x+d*16,y+14,51,17,17,6,1,ry=pi/2)
 elif pattern==1:
  for j in range(4):slab('patina' if j%2 else 'teal',x,y+14,12+10*j,38,8,9,2)
  slab('gold',x,y+20,30,12,5,12,1.2,pi/4)
 else:
  geom('bronze','ring',x,y,44,34,34,40,1,ry=pi/2)
  for u in range(-16,17,4):geom('straw','ring',x+u,y,44,37,37,3,1,ry=pi/2)
 slab('brass',x,y,63,43,35,5)
 slab(['jade','blue','wine'][pattern],x,y,67,40,30,6)
 lantern(x,y,70,.62)
def scene_bridge():
 bridge()
 # The bridge runs on three heavy spans, blue canal glimpsed through
 # slatted inspection strips flanking the exact open channels.
 for c,x in enumerate([340,660,980]):
  for y in [260,660]:sluice(x+80,y,c)
  for sign in (-1,1):
   u=x+sign*42
   slab('iron',u,460,1.1,28,437,2)
   slab('river',u,460,2.2,21,432,1)
   for i in range(35):
    v=248+i*12.45
    slab('oak',u,v,3.8,27,8.7,4,1)
    slab('bronze',u,v,6,20,4,1,.4)
   for d in [-1,1]:
    slab('brass',u+12*d,460,5,4,438,5,.5)
   for y in [306,461,620]:light(u,y,30,3,(.08,.62,1),36)
  for j in (0,1):
   x0=x+100+j*33
   for y in [351,543]:
    for i in range(4):
     slab('bronze',x0+i*7,y,1,4,18,1,.4,(-1)**i*.52)
  for y in [381,482]:
   for u in [x+74,x+129,x+187,x+238]:
    for s in (-1,1):slab('gilt',u,y+s*4,1,14,4,1,.3,s*.76)
 for x in [141,499,945,1144]:
  for j in [-1,0,1]:
   u=x+j*39
   drum('oak',u,732,12,18,24)
   for z in [5,20]:drum('bronze',u,732,z,19,4)
   drum('wood',u,732,25,15,4)
   drum('brass',u+7,732,28,3,3)
 for x in [147,778,1110]:
  slab('oak',x,150,25,154,54,50,3)
  for i in range(3):
   arch(x+(i-1)*50,172,29,44,39)
  slab('teal',x,150,54,166,68,9)
  for i in range(10):slab('bronze',x+(i-4.5)*16,149,62,4,69,10)
  light(x,217,47,24,(1,.45,.16))
 for i in range(6):
  y=306+i*52
  x=131
  slab('blue' if i%2 else 'jade',x,y,1,65,50,2)
  for s in [-1,1]:slab('gold',x+s*30,y,2,2,51,1)
  slab('gilt',x,y,2,9,9,1,1,pi/4)

def span(x,y,width,height,colour):
 # Re-use the production guild gate on the far bank and kitchen.
 from mathutils import Matrix
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base/'guild-gate.glb'))
 meshes=[o for o in bpy.context.selected_objects if o.type=='MESH']
 pts=[o.matrix_world@Vector(p) for o in meshes for p in o.bound_box]
 lo=Vector([min(p[k] for p in pts) for k in range(3)])
 hi=Vector([max(p[k] for p in pts) for k in range(3)])
 s=width/(hi.x-lo.x)/100
 xf=Matrix.Translation(Vector(point(x,y,1)))@Matrix.Diagonal((s,s,height/(hi.z-lo.z)/100,1))@Matrix.Translation(-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
 for o in meshes:
  mx=o.matrix_world.copy();o.parent=None;o.matrix_world=xf@mx
  o.data.materials.clear()
  for m in ('brick',colour,'brass','oak','slate'):o.data.materials.append(mat[m])
  for p in o.data.polygons:
   v=mx@p.center;h=(v.z-lo.z)/(hi.z-lo.z)
   u=abs((v.x-lo.x)/(hi.x-lo.x)-.5)
   p.material_index=1 if h>.77 else 2 if .69<h<.735 else 3 if u<.265 and h<.54 else 4 if h<.17 else 0
 for d in [-1,1]:
  lantern(x+width*.329*d,y+38,3,.89)
 light(x,y+36,86,26,(1,.43,.085),43)
def standard(x,y,m):
 slab('wood',x,y,16,69,102,26,5)
 slab('brass',x,y+3,31,63,101,4)
 slab(m,x,y+6,35,53,101,4)
 slab('gold',x,y+11,39,23,19,3,.4,pi/4)
 slab('glint',x,y+11,42,11,10,2,.4,pi/4)
 for s in [-1,1]:
  slab('gilt',x+20*s,y+6,37,2,93,2)
  for n in range(4):slab('gold',x+(n-1.5)*11,y+60,31,5,13,6)
def scene_guard():
 stonefloor()
 rug(640,440,1200,211,'jade')
 for y in [326,554]:
  slab('oak',640,y,1,1200,12,2)
  slab('gold',640,y,2,1200,2,2)
 span(548,237,282,146,'teal')
 for x,w in [(220,332),(973,506)]:
  slab('deep',x,161,26,w,94,54,3)
  slab('slate',x,195,5,w+7,34,11,2)
  for k in range(int(w/80)):
   u=x-w/2+41+80*k
   arch(u,209,48,66,61)
   light(u,245,42,11,(.41,.58,1))
  for z in (17,79):slab('bronze',x,198,z,w,18,6)
 for x in (106,307,836,1098):
  standard(x,213,'teal')
  lantern(x+36,237,1,.68)
 for x in (75,249,910,1176):
  lantern(x,691,1,.92)
  for j in [-1,0,1]:
   for k in range(4):drum('linen' if k%2 else 'sand',x+25*j,737,6+9*k,12,9)
 for x in range(417,818,62):
  slab('wood',x,743,11,61,35,22)
  slab('gold',x,741,24,58,30,4)
  slab('nightblue',x,741,27,51,25,4)
 for x in [392,552,711,869]:
  lantern(x,744,32,.81)
def scene_banquet():
 hall()
 # Fireside dining end, cold larder end. Keep the breached wall accurate.
 slab('brick',360,201,29,233,77,56,4)
 fireplace(360,239,33,177)
 for x in [219,506]:
  slab('wood',x,211,38,55,87,75,5)
  drum('gold',x,212,77,36,6)
  drum('bronze',x,212,89,31,18)
  for j in range(6):
   sweet(x+14*cos(j*pi/3),217+11*sin(j*pi/3),102,.73)
  sweet(x,214,111,.85)
 span(1010,211,235,122,'teal')
 for x in [100,613,867,1166]:lantern(x,253,1,.74)
 for x in [228,516,917,1102]:
  slab('oak',x,690,16,182,69,32,4)
  slab('brass',x,690,31,189,71,6,2)
  slab('velvet' if x<700 else 'jade',x,690,36,185,68,6)
  for j in [-1,0,1]:
   u=x+j*51
   drum('gold',u,688,42,24,4)
   drum('linen',u,688,46,20,4)
   sweet(u,688,54,1.15)
  for j in [-1,1]:lantern(x+j*82,692,40,.46)

def scene_stirling():
 # The court of accounts. Numbered drawers share the actual north wall
 # and the sealed carts have a clear straight rail to the steel gate.
 stonefloor()
 for x in [520,704,999,1174]:
  slab('oak',x,181,55,95,111,110,3)
  for j in range(3):
   for k in [-1,1]:
    u=x+k*22
    slab('wood' if j%2 else 'cedar',u,235,19+34*j,41,9,31,2)
    slab('brass',u,242,21+34*j,25,5,9)
    slab('linen',u,245,22+34*j,16,2,5)
    ball('gold',u,243,11+34*j,7,6,7)
  slab('gold',x,187,109,99,113,4)
  slab('oak',x,187,115,104,123,9)
 for x in [602,1093]:
  slab('wood',x,201,36,115,72,71)
  for u in [-21,21]:
   for i in range(7):
    slab('straw' if i%3==0 else 'linen',x+u,212,72+4*i,39,31,4,.5,random.uniform(-.16,.16))
   drum('jam',x+u,217,103,6,4)
  lantern(x-9,238,69,.52)
 slab('teal',852,160,6,205,78,12,4)
 span(852,202,194,89,'wine')
 for x in [47,177,312,441]:
  timber(x,153,15,65,54,29)
  lantern(x+10,153,30,.79)
  for i in range(4):slab('linen',x-12,158,32+i*4,27,32,4,.8,.12*i)
 for y in [384,496]:
  for m,w,z in [('oak',21,2),('gilt',12,4),('iron',8,6),('brass',4,7)]:
   slab(m,509,y,z,621,w,2)
  for x in range(208,810,24):
   for d in [-1,1]:drum('gold',x,y+d*8,5,2,3)
 pave(195,393,620,92,['wood','woodlight','plank'],52,31,2)
 for x in [201,802]:slab('bronze',x,440,3,12,108,4)
 rug(1053,444,339,112,'wine')
 for j in [4,5,6,7,11,12,13,14,15,16]:
  y=100+40*j
  timber(860,y,12,40,39,28)
  slab('blue',860,y,29,34,32,8)
  for m,u in [('gilt',18),('bronze',11)]:
   for d in [-1,1]:slab(m,860+d*u,y,35,3,40,9)
  if j in [7,11]:lantern(860,y,36,1.05)
 for y in [387,513]:
  slab('bronze',860,y,4,59,8,8)
 for i in range(14):
  x=180+40*i
  timber(x,660,11,39,39,22)
  slab('oak',x,660,23,40,39,4)
  slab('gilt',x,677,25,40,2,4)
  if i in [0,5,9,13]:lantern(x,660,25,.8)
  elif i%2:
   for j in range(5):
    slab('linen' if j%2 else 'sand',x,658,27+j*4,31,27,4,.8,random.uniform(-.18,.18))
   drum('jam',x+7,662,47,4,4)
  else:
   for d in [-1,1]:
    geom('cream','ring',x+d*8,660,33,13,13,33,1,rx=pi/2)
    geom('wine','ring',x+d*8,660,33,14,14,6,1,rx=pi/2)
 for x in [97,799,928,1196]:
  for y in [294,722]:lantern(x,y,1,.93)
