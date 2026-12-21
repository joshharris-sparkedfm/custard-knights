"""Eight upper galleries, projected in field.py -- tour-frieze. 18px gutters."""
def house(x,y,w,m):
 slab('peach',x,y,26,w,26,51,2)
 for sign in [-1,1]:
  geom(m,'box',x,y+sign*11,64,w+8,37,6,1,rx=sign*.67)
  slab('oak',x+sign*(w/2-3),y+14,25,5,4,49)
 slab('bronze',x,y,75,w+10,4,5)
 for a in [-1,0,1]:
  u=x+a*w*.28
  slab('oak',u,y+14,23,14,4,28)
  slab('lamp',u,y+17,23,10,2,22)
  slab('wood',u,y+18,22,12,1,3)
 slab('brick',x+.3*w,y-7,78,12,9,31)
 slab('oak',x+.3*w,y-7,93,15,11,6)

def pine(x,y,h):
 drum('oak',x,y,10,5,21)
 for i,m in enumerate(['patina','mire','sage']):
  r=h*(.52-i*.085)
  geom(m,'cap',x,y,h*(.35+.18*i),r,r,h*.56,1)

def tower(x,y,m):
 drum('stone',x,y,48,21,93)
 for z in (12,68,87):drum('gilt',x,y,z,23,5)
 for a in [-1,0,1]:drum('lamp',x+a*13,y+15-abs(a)*4,47,3,25)
 geom(m,'cap',x,y,122,54,54,69)
 ball('gold',x,y,157,8,8,10)

def chapel(v,m):
 for x in range(0,1281,160):
  slab('slate',x,v+91,54,160,38,151)
  for i in [-1,0,1]:
   u=x+i*33;z=74-abs(i)*19
   for a,d,w,h in [('oak',0,30,0),(m,3,24,-4),('lamp',5,16,-8)]:
    slab(a,u,v+110+d,z*.5+15,w,4,z+h,2)
    ball(a,u,v+110+d,z+12+h,w,6,w*1.6)
   slab('bronze',u,v+116,z*.5+15,3,3,z+16)
   for k in range(22,int(z+14),20):slab('bronze',u,v+116,k,23,3,3)
  slab('deep',x+80,v+102,60,38,29,128,3)
  slab(m,x+80,v+119,79,29,5,116)
  slab('gold',x+80,v+122,28,30,4,5)
  geom('brass','box',x+80,v+123,64,14,4,14,1,ry=pi/4)
  light(x,v+129,46,3,(1,.36,.07),32)

def city():
 random.seed(481)
 # bakery, range, Steve, guard, banquet, locks, archive, foundry
 for n,m in enumerate(['tiles','teal','berry','jade','wine','river','velvet','charcoal']):
  v=-206+n*156
  slab('river' if n==5 else 'nightblue',640,v+52,-10,1310,154,6)
  if n in [3,4,6]:
   chapel(v,m)
   if n==6:
    for x in [155,475,795,1115]:
     slab('oak',x,v+117,48,163,18,134)
     for j in range(5):
      for k in range(14):
       h=random.randint(12,20)
       slab(random.choice(['wood','tiles','jade','hay','velvet','sand']),x+k*11-71,v+125,6+j*23+h*.5,9,10,h)
      slab('bronze',x,v+126,j*23+4,164,16,4)
   if n==4:
    for x in [239,559,879,1199]:
     drum('bronze',x,v+99,117,3,73)
     drum('gold',x,v+99,78,42,6)
     for k in range(9):
      a=2*pi*k/9
      drum('lamp',x+36*cos(a),v+99+26*sin(a),92,3,21)
     light(x,v+98,102,11,(1,.38,.08))
  elif n==7:
   for x in range(0,1281,80):
    r=random.choice([25,33,36]);h=random.randrange(68,136)
    drum('bronze',x,v+92,h*.5,r,h)
    for z in [13,h*.65,h]:drum('brass',x,v+92,z,r+3,5)
    drum('deep',x,v+92,h+2,r-3,5)
    drum('lamp',x,v+92,h+5,r-8,2)
    light(x,v+94,h+17,9,(1,.22,.025))
   for y in [94,106]:
    geom('bronze','ring',640,v+y,20,15,15,1330,1,ry=pi/2)
    for x in range(0,1281,120):geom('gold','ring',x,v+y,20,18,18,9,1,ry=pi/2)
  else:
   # Foreshore and reflected highlights under the pines.
   for x in range(0,1321,60):
    bank=v+53+random.randrange(-5,5)
    ball('patina' if n==5 else 'mire',x,bank-16,2,113,64,17)
    ball('mire' if n==5 else 'sage',x,bank-22,8,110,63,23)
    if n==5:
     for j in range(3):
      slab('icecap',x+random.randrange(-18,19),bank+14+5*j,-2,random.randrange(5,31),1,1,0)
   for x in range(0,1281,53):
    pine(x,v+47,random.randrange(39,82))
   if n==5:
    for _ in range(114):
     slab('moon',random.randrange(1280),v+random.randrange(51,109),-4,random.randrange(4,37),1,1,0)
    for x in [12,280,570,710,1000,1268]:
     tower(x,v+103,'nightblue')
     for d in [-1,1]:
      slab('wood',x+d*49,v+96,4,51,22,7)
      lantern(x+d*59,v+98,10,.48)
   else:
    for i,x in enumerate(range(40,1281,92)):
     if (i+n*3)%6==2:tower(x,v+105,m)
     elif (i+n)%5==0 or (n==2 and i%6<=3):
      for j in [-1,0,1]:pine(x+j*26,v+82+13*abs(j),random.randrange(61,123))
     else:house(x,v+random.randrange(82,98),random.choice([58,72,78]),random.choice([m,m,'nightblue']))
  for z,w,a in [(0,15,'deep'),(7,10,'bronze'),(12,4,'gilt')]:
   slab(a,640,v+122,z,1300,w,6)
  for x in [163,638,1020]:
   light(x,v+119,69,14,(1,.38,.1),45)
  for x in range(80,1281,320):
   light(x,v+75,135,75,(.4,.59,1) if n in (2,3,5) else (1,.54,.24),89)
