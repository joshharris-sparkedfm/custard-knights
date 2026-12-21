"""Tournament obstacles and prizes. Render with Blender 5.2 -b -P art/blender/joinery.py."""
from pathlib import Path
base=Path(__file__).resolve().parent
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
render('tour-front')
out=root/'build/joinery';out.mkdir(exist_ok=True,parents=True)
sc.cycles.samples=16
sc.render.resolution_x,sc.render.resolution_y=1152,1536
sc.render.film_transparent=True
sc.render.image_settings.color_mode='RGBA'
sc.world.color=(.37,.33,.46)
def cell(c,r):return (640+(c-2.5)*120,440+(r-3.5)*120)
def spar(m,x,y,z,x1,y1,z1,w):
 a,b=Vector(point(x,y,z)),Vector(point(x1,y1,z1))
 o=geom(m,'ring',(x+x1)/2,(y+y1)/2,(z+z1)/2,w,w,(b-a).length*100,.45)
 o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
def foliage(x,y,z,k):
 for i in range(12):
  a=i*2.4;d=sqrt(i)*4.5*k
  u=x+d*cos(a);v=y+.65*d*sin(a)
  o=ball(random.choice(['moss','tips','sage','leaf']),u,v,z+2*cos(a),13*k,6*k,7*k);o.rotation_euler=(0,.4,a)
 for i in range(3):ball('pink' if k>1 else 'yellow',x+5*cos(i*2),y+5*sin(i*2),z+6,6,6,7)
for row,(stone,cap,paint,trim,board) in enumerate([
 ('stone','sand','wine','gold','plank'),('stoneblue','icecap','blue','glint','clay'),
 ('bronze','charcoal','patina','brass','cedar'),('violet','slate','ember','bronze','wood'),
 ('brick','tilelight','teal','gold','plank'),('mire','reed','patina','brass','woodlight')]):
 for col in range(6):
  x,y=cell(col,row);y+=18
  if col<2:
   # Ashlar courses, a worked foundation and either a lantern or a capped parapet.
   slab(stone,x,y,5,77,55,10,2)
   slab(paint,x,y,12,71,50,6)
   for l in range(3):
    for i in [-1,1]:
     w=34+(-1)**l*i*9
     slab(stone,x+i*(34-w/2),y,19+l*11,w-.5,48,11,1.6)
   slab(trim,x,y,46,70,50,3)
   slab(cap,x,y,51,76,53,8,2)
   slab(paint,x,y+25,32,19,3,26)
   geom(trim,'box',x,y+27,34,10,3,10,.7,ry=pi/4)
   if col==0:
    for u in [-24,0,24]:
     for v in [-17,17]:slab(cap,x+u,y+v,62,18,15,15,2)
    slab(paint,x,y,56,60,12,2)
    for u in [-24,24]:drum(trim,x+u,y,58,4,4)
   else:
    drum(stone,x,y,58,28,8)
    drum(trim,x,y,62,22,3)
    drum('deep',x,y,64,18,4)
    drum('lamp',x,y,67,15,4)
    for j in [-1,0,1]:slab(paint,x+8*j,y,71,3,23,4)
    for j in [-1,1]:slab(trim,x,y+j*11,70,23,3,3)
    light(x,y,77,3,(.24,.67,1) if row==1 else (1,.39,.08),12)
  elif col in (2,3):
   slab('oak',x,y,10,64,46,18)
   for i in range(-2,3):
    slab(board,x+i*12,y+23,28,11.6,4,48)
    if col==3 and abs(i)<2:continue
    slab(board if i%2 else 'woodlight',x+i*12,y,51,11.7,45,5)
   for i in [-1,1]:
    for j in [-1,1]:
     slab('oak',x+i*30,y+j*21,28,9,9,54)
     slab('iron',x+i*30,y+j*21,53,12,11,9)
     drum(trim,x+i*30,y+j*21,59,3,3)
    for h in (6,49):slab(board,x,y+i*23,h,55,6,8)
    slab(board,x+i*30,y,50,7,38,8)
    slab(paint,x+i*20,y+26,28,5,2,49)
    slab(paint,x+i*20,y,54,5,41,2)
   if col==2:
    slab('sand',x,y,57,64,6,5,1,.69)
    geom('clay','box',x,y+27,27,49,3,7,1,ry=-.68)
   else:
    for i in [-1,1]:
     geom('clay','box',x+i*8,y-i*9,45,13,28,4,1,rx=i*.65,rz=i*.22)
     geom('sand','box',x+i*19,y-i*13,56,24,7,5,.6,ry=i*.32,rz=.6)
     geom('clay','box',x+i*15,y+27,27+i*12,16,3,6,1,ry=-.72)
  else:
   slab('oak',x,y,9,69,46,16,3)
   slab(board,x,y,16,74,51,6)
   for i in [-1,1]:slab(trim,x+i*28,y+24,10,6,5,18)
   for i in [-1,0,1]:
    for j in [-1,0,1]:
     u=x+i*22;v=y+j*15
     ball('moss' if row!=5 else 'mire',u,v,34,35,30,40)
     foliage(u,v,49+random.uniform(-4,4),1.1 if (i+j+col)%3==0 else .95)
  if col<4:
   if row==1:
    for j in range(6):ball('icecap',x-26+j*8,y-18,57,16,14,9+sin(j*2)*6)
    for j in range(3):geom('icecap','cap',x+21+j*5,y+27,45,6,6,14+j*5,rx=pi)
   if row==5:foliage(x-20,y-12,57,.8)
   if row==0 and col==1:foliage(x+24,y+13,57,.83)
# Enamelled parcels, a heraldic egg and a hot raised pie.
for i,m in enumerate(['jade','berry','honey']):
 x,y=cell(i,6);y+=17
 slab(m,x,y,24,63,50,47,6)
 slab('gold',x,y,43,67,54,6,2)
 slab(m,x,y,50,68,54,10,4)
 for j in [-1,1]:
  slab('gold',x+23*j,y,56,5,51,3)
  slab('brass',x+23*j,y+26,25,5,4,46)
  for v in [-20,20]:drum('glint',x+23*j,y+v,59,2.8,3)
 slab('gold',x,y,57,24,19,5,1,pi/4)
 slab('glint',x,y,61,12,9,4,1,pi/4)
 slab('gold',x,y+28,32,15,5,19)
 ball('deep',x,y+31,33,6,3,9)
x,y=cell(3,6);y+=25
ball('gold',x,y,38,63,63,98)
for h,r in [(20,29),(37,34),(54,30)]:
 drum('wine',x,y,h,r,9)
 for j in range(10):ball('glint',x+r*cos(j*.628),y+r*T*sin(j*.628),h,5,5,6)
for j in range(5):
 geom('berry','cap',x+8*(j-2),y,85-abs(j-2)*4,13,14,20)
x,y=cell(4,6);y+=12
drum('bronze',x,y,11,39,21);drum('brass',x,y,20,42,5)
ball('bread',x,y,24,82,82,40)
for j in range(20):ball('honey',x+38*cos(j*pi/10),y+29*sin(j*pi/10),25,14,14,15)
for j in [-1,0,1]:slab('oak',x+j*14,y,43-abs(j)*2,5,14,3,1,.3)
# Bow, bombard, bomb, crossbow, pastry.
for c in [0,3]:
 x,y=cell(c,7)
 a=35 if c==0 else 23
 for j in [-1,1]:
  spar('glint',x-30,y+j*a,0,x-34,y,0,3)
  spar('wood',x+9,y,0,x-1,y+j*a*.64,0,10)
  spar('brass',x-1,y+j*a*.64,0,x-30,y+j*a,0,8)
  spar('gold',x-29,y+j*a,0,x-36,y+j*a*.98,0,6)
 if c==3:
  slab('woodlight',x-4,y,6,85,14,13,3)
  for u in [-29,-19,14]:slab('iron',x+u,y,7,5,15,15)
 spar('glint',x-34,y,14,x+36,y,14,5)
 geom('icecap','cap',x+37,y,14,21,21,24,ry=pi/2)
x,y=cell(1,7)
spar('gold',x-31,y,0,x+37,y,0,38)
for u in [-30,21,37]:spar('bronze',x+u-4,y,0,x+u+4,y,0,47)
ball('brass',x-30,y,0,32,38,38)
for u in [-16,8]:
 ball('iron',x+u,y+15,-7,32,20,32)
 ball('brass',x+u,y+23,-5,15,10,15)
x,y=cell(2,7);y+=11
ball('iron',x,y,0,68,68,68);drum('brass',x,y,30,13,13)
spar('straw',x,y,35,x+17,y-7,57,6)
ball('lamp',x+19,y-7,58,17,16,18);light(x+19,y-9,62,5,(1,.28,.03))
x,y=cell(4,7)
for j in range(-5,6):
 a=j*.39;k=1-abs(j)*.13
 o=ball('bread' if j%2 else 'honey',x+34*sin(a),y+12-26*cos(a),0,27*k+5,49*k,40*k)
 o.rotation_euler.z=-a
x,y=cell(5,7)
slab('bronze',x,y,0,88,70,7,4)
slab('brass',x,y,4,81,64,3,2)
slab('patina',x,y,8,74,57,6,3)
for i in [-1,1]:
 for j in [-1,1]:drum('lamp',x+30*i,y+22*j,12,4,4)
for direction,tint,power in [((.55,-.48,-1),(1,.78,.57),4),((-.5,.7,-.4),(.62,.78,1),2.5)]:
 bpy.ops.object.light_add(type='SUN')
 l=bpy.context.object;l.data.angle=.22;l.data.energy=power;l.data.color=tint;l.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler()
center=Vector(point(640,440,0))
bpy.ops.object.camera_add(location=center+Vector((0,-H*22,T*22)))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=9.6
cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=str(root/'game/joinery.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'joinery.blend'))
bpy.ops.render.render(write_still=True)
