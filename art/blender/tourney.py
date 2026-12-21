"""Tournament grounds for the shared field.py Cycles rig.
blender -b --factory-startup -P art/blender/field.py -- tour-grass tour-ice tour-factory tour-roof tour-bog tour-dungeon
Only the surrounding gallery has height. All playable ornaments are flush inlays.
"""
def frontage():
 # Each district gets a lane and a crossing. Sample inside the bevels.
 slab('iron',640,400,-9,1300,820,11)
 for i,(cloth,stone,tiles) in enumerate([('velvet','bronze',['sand','clay','peach']),('jade','patina',['woodlight','cedar','plank']),('nightblue','iron',['stone','slate','slab'])]):
  v=100+i*200
  pave(0,v-100,1280,200,tiles,64,40)
  for sign in [-1,1]:
   y=v+sign*83
   for m,w,z in [(stone,31,0),('brass',26,1),(cloth,21,2)]:slab(m,640,y,z,1280,w,1,.1)
   for j in range(40):slab('gilt',16+j*32,y,2.68,6,6,.7,.1,pi/4)
  for x in [160,480,800,1120]:badge(x,v,48)
 for i,color in enumerate(['teal','wine']):
  cx=i*640+320
  for j in range(20):
   x=cx-304+j*32
   slab(random.choice(['plank','woodlight','cedar']),x,700,-1,31,211,5,1.4)
   for y in (635,765):drum('bronze',x,y,1.8,3,2)
  for y in [613,787]:
   slab(color,cx,y,2,640,22,4)
   slab('brass',cx,y,4,640,4,2)
  badge(cx,700,64)
  for x in (cx-153,cx+153):
   for sign in [-1,1]:slab('gilt',x,700+sign*17,1.9,55,8,.9,.2,sign*(1 if x>cx else -1)*.77)
def floor(k):
 if k=='front':return frontage()
 trim,stone,roof,window={
 'grass':('brass','stone','wine','blue'),
 'ice':('icecap','stoneblue','blue','river'),
 'factory':('bronze','brick','teal','oak'),
 'roof':('gold','tiles','blue','brick'),
 'bog':('moss','mire','teal','jade'),
 'dungeon':('brass','charcoal','deep','ember')
 }[k]
 slab('deep',640,400,-12,1330,850,12)
 slab(stone,640,440,-6,1300,750,9)
 if k=='grass':
  lawn()
  # Inlaid court, rose beds at the rail, and a pair of processional tracks.
  pave(40,362,1200,156,['peach','sand','clay'],60,39)
  rug(640,440,1200,127,'velvet')
  for x in [230,640,1050]:badge(x,440,53)
  for x in [305,975]:
   for y in [122,519]:
    pave(x-36,y,72,240,['clay','sand'],36,30)
  for x in range(60,1230,49):
   plant(x,125,.89);plant(x,762,.8)
 elif k=='ice':
  pave(0,80,1280,720,['iceblue','moon','frostblue'],80,60)
  for x in [276,640,1004]:
   for a in range(6):
    angle=a*pi/3
    for dist in [40,116]:
     slab('icecap',x+cos(angle)*dist,440+sin(angle)*dist*T,1.2,76,2,1,.25,-angle)
    for sign in [-1,1]:
     t=angle+sign*.72
     slab('icecap',x+104*cos(angle)+23*cos(t),440+(104*sin(angle)+23*sin(t))*T,1.22,46,2,1,.25,-t)
   badge(x,440,59)
  for x in range(50,1250,17):
   ball('icecap',x,129,0,random.randint(30,60),42,16)
   ball('icecap',x,762,0,32,24,15)
 elif k=='factory':
  pave(0,80,1280,720,['cedar','plank','woodlight'],160,24)
  for y in [167,332,548,713]:
   for m,d,z in [('iron',17,.5),('bronze',12,1),('brass',3,1.5)]:slab(m,640,y,z,1280,d,1,.15)
   for x in range(48,1250,48):drum('gilt',x,y,1.8,3.4,1)
  for x in [201,640,1079]:
   for j in range(24):
    a=j*pi/12
    slab('bronze',x+89*cos(a),440+89*sin(a)*T,1,25,11,2,.8,-a)
   badge(x,440,84)
 elif k=='roof':
  pave(0,80,1280,720,['tiles','tilelight','brick'],64,30)
  for x in range(80,1240,160):
   slab('bronze',x,440,.3,8,720,2,.3)
   slab('gilt',x,440,1.4,2,720,.6,.08)
  for y in [205,440,675]:
   rug(640,y,1280,104,'nightblue')
   for x in [160,640,1120]:badge(x,y,42)
 elif k=='bog':
  lawn()
  for j in range(65):
   x=random.randrange(55,1220);y=random.randrange(140,740)
   ball(random.choice(['reed','mire','darkreed']),x,y,.1,random.randrange(70,182),random.randrange(45,92),1)
   for i in range(3):
    u=x+random.randrange(-32,32);v=y+random.randrange(-13,14)
    drum('leaf',u,v,.87,random.randrange(4,13),.5)
    if j%3==0:ball('pink',u,v,1.48,6,7,4)
  for x in [295,985]:
   for i in range(24):slab(random.choice(['wood','cedar','plank']),x+random.randint(-6,6),131+i*27,1.6,110,26,3,.7,random.uniform(-.04,.04))
   for y in [240,440,640]:badge(x,y,41)
 else:
  pave(0,80,1280,720,['charcoal','violet','shale'],80,60)
  for y in [180,440,700]:
   for x in [195,640,1085]:
    for a in range(4):
     slab('bronze',x,y,1,256,6,1,.2,pi*a/4)
    badge(x,y,76)
  for x in [61,1219]:
   for y in range(190,752,142):
    light(x,y,31,23,(1,.15,.026),42)
 # Shaded upper gallery. Arches and lamp chains clear the spawn lane.
 slab('deep',640,84,28,1300,89,126)
 for i in range(16):
  x=40+80*i
  slab(window,x,121,57,76,9,109,3)
  slab('deep',x,126,62,54,5,71,5)
  for j in [-1,0,1]:slab('river' if k in ('ice','bog') else 'lamp',x+14*j,130,62,10,4,53,3)
  for z in [39,64,85]:slab(trim,x,133,z,51,3,3,.4)
  slab(stone,x-40,123,63,19,25,132,2)
  for z in [9,102,119]:slab(trim,x-40,124,z,24,27,9)
  for j in [0,1,2]:
   slab(roof,x,133-j*19,124+12*j,79,24,15,2)
  if i%3==1:lantern(x-40,145,29,.92)
  if k=='factory':
   for dx in [-23,23]:drum('bronze',x+dx,138,77,6,125)
 for x in [18,1262]:
  for y in range(174,790,86):
   slab(stone,x,y,13,38,85,26,2)
   slab(trim,x,y,27,23,75,3,1)
   if k in ['grass','bog']:plant(x,y,1.38)
   elif k=='ice':ball('icecap',x,y,27,41,80,12)
   elif k=='dungeon':lantern(x,y,20,.6)
 for x in range(50,1280,118):rail(x,791,118,'wood' if k in ['bog','factory'] else 'iron')
 for x in [46,382,900,1234]:lantern(x,790,0,.75)
