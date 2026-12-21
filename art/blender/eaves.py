"""Three rows of eight gallery bays. Bake with field.py -- tour-eaves.
The orthographic frame spans x 0..1280 and y 16..784. Keep chimney caps
and balcony lamps in their own 160 by 256 cell for the canal cutouts.
"""
def city():
 # A common slate roof binds the two halves. Only textile and door trim
 # change with the house. One additional storey sits over alternate bays.
 # Low contrast tiles with overlapping courses and staggered joints.
 # Give the far houses the same sky fill as the near side of the sheet.
 for n,col in enumerate(['344c60','374862','414c62','2f4859']):
  m=bpy.data.materials.new('tile'+str(n));m.use_nodes=True
  rgb=tuple((int(col[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1.,)
  m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgb
  texture('slate',m,rgb);mat[m.name]=m
 for row,(cloth,edge) in enumerate([('wine','berry'),('blue','iceblue'),('pink','violet')]):
  y=16+row*256+174
  for k in range(8):
   x=80+160*k
   tall=k in [2,3,6]
   rise=11 if tall else 0
   slab('deep',x,y-9,2,160,143,9,1)
   slab('stone',x,y+47,11,160,31,18,1.8)
   for j in range(5):
    slab('shale',x+(j-2)*32,y+59,21,31.4,11,5,.65)
   slab('oak',x,y,50,160,76,100,1.6)
   slab('sand' if k%3 else 'clay',x,y+37,69,156,10,93,1.6)
   # Glazed timber windows. Dark shutters break up the brightest areas.
   for j in [-1,0,1]:
    xx=x+j*45
    slab('bronze',xx,y+42,64,41,7,76,1.8)
    slab('deep',xx,y+46,66,34,4,65)
    slab('lamp' if (j+k)%4 else 'honey',xx,y+49,65,28,4,53)
    slab('wood',xx,y+52,65,4,3,54)
    for z in [55,75]:
     slab('bronze',xx,y+52,z,29,3,3)
    slab('brass',xx,y+54,35,39,8,6,1.4)
   for s in [-1,1]:
    slab('oak',x+s*74,y+44,62,11,18,110,1.3)
    slab('brass',x+s*74,y+45,38,12,19,5)
   # Broad overlapping slate courses alternate narrow bronze seams.
   for j in range(6):
    z=110+rise+10*j
    yy=y+42-j*17
    for i in range(5+j%2):
     w=16 if j%2 and i in (0,5) else 32
     xx=x-64+i*32-16*(j%2)+(8 if i==0 and w==16 else -8 if i==5 else 0)
     geom('tile'+str(random.randrange(4)),'box',xx,yy,z,w-.1,31,9,1.75,rx=.4)
    if j in [0,5]:
     slab('bronze',x,yy+9,z-1,153,4,5)
   slab('bronze',x,y-46,168+rise,160,9,9)
   slab('gilt',x,y-46,173+rise,160,5,3)
   slab('oak',x,y+54,100+rise,160,11,16)
   slab('brass',x,y+60,104+rise,160,4,5)
   for xx in [-65,-40,40,65]:drum('gold',x+xx,y+58,109+rise,2.7,4)
   # Rain pipes, cast collars and chimney pots.
   for s in [-1,1]:
    geom('bronze','ring',x+s*76,y+3,143+rise,6,6,134,.4,rx=-1.14)
   if k in [1,3,4,7]:
    u=x+47
    slab('brick',u,y-12,169+rise,21,19,61)
    for dz in [18,32]:slab('bronze',u,y-12,169+rise+dz,27,23,7)
    slab('deep',u,y-12,205+rise,17,14,2)
   if k in [0,2,5,6]:
    # Copper domes above the candlelit oriel.
    drum('oak',x,y+18,145+rise,25,51)
    drum('lamp',x,y+18,156+rise,26,19)
    for dx in [-16,0,16]:slab('bronze',x+dx,y+36-abs(dx)*.17,155+rise,4,5,20)
    drum('brass',x,y+18,168+rise,29,5)
    geom('teal','cap',x,y+18,188+rise,68,68,40)
    ball('gold',x,y+18,209+rise,8,8,10)
   if k in (0,3,5,7):
    slab(cloth,x,y+57,71,39,4,80)
    slab(edge,x,y+60,72,31,2,66)
    geom('gold','box',x,y+62,75,15,3,15,1,ry=.785)
    slab('brass',x,y+62,38,39,3,5)
   else:
    for i in range(7):
     xx=x+(i-3)*19
     color=cloth if i%2==0 else 'linen'
     geom(color,'box',xx,y+57,96,19,31,6,1,.4)
     ball(color,xx,y+68,86,19,9,17)
   if k%2==0:
    for j in range(10):
     u=x+(j-4.5)*12
     ball('sage',u,y+64,30,20,17,16)
     ball('bud' if j%3 else 'linen',u,y+67,37,9,10,7)
   lantern(x-61,y+65,22,.63)
   light(x+34,y+73,56,13,(1,.37,.137),24)
   if k in (0,2,4,6):
    light(x+60,y+17,298,95,(.54,.71,1),118)
