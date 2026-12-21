"""Banners, checkpoints, team regalia, pies and ordnance. Blender 5.2."""
from pathlib import Path
base=Path(__file__).resolve().parent
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
render('tour-front')
out=root/'build/silk';out.mkdir(exist_ok=True,parents=True)
sc.cycles.samples=14
sc.render.resolution_x=sc.render.resolution_y=1152
sc.render.film_transparent=True
sc.render.image_settings.color_mode='RGBA'
sc.world.color=(.42,.38,.5)
def cell(c,r):return 640+120*(c-2.5),440+120*(r-2.5)
def pole(x,y,z,k):
 drum('bronze',x,y,3,12*k,6)
 drum('gold',x,y,8,9*k,5)
 drum('oak',x,y,z/2,4*k,z)
 for a in [12,z*.65,z]:drum('brass',x,y,a,5*k,6)
 ball('gold',x,y,z+6,11*k,11*k,13*k)
def cloth(x,y,m,t):
 # Crease each strip of damask, with a forked fly and two gilt hems.
 vs=[];fs=[];ids=[]
 for j in range(13):
  for i in range(25):
   u=i/24;v=j/12
   phase=8*u-t+v*.76
   w=71*u-11*max(0,1-abs(2*v-1))*u**7
   z=118-56*v-6*u+4*u*sin(phase)
   vs.append(point(x+4+w,y+5*sin(phase)*u,z))
   if i*j:
    n=len(vs)-1;fs.append((n-26,n-25,n,n-1))
    ids.append(1 if j in (1,12) or i in (1,24) else 2 if i==4 else 0)
 mesh=bpy.data.meshes.new('Double hem');mesh.from_pydata(vs,[],fs)
 for name in [m,'gold','brass']:mesh.materials.append(mat[name])
 for face,k in zip(mesh.polygons,ids):face.material_index=k;face.use_smooth=True
 flag=bpy.data.objects.new('Six beat pennon',mesh);sc.collection.objects.link(flag)
for row,m in enumerate(['linen','berry','blue']):
 for j in range(6):
  x,y=cell(j,row);x-=31;y+=37
  pole(x,y,125,1)
  cloth(x,y,m,pi*j/3)
  for z in [67,112]:drum('glint',x,y,z,6,4)
# Race gateways. The number is typeset in the dark central cartouche at runtime.
for c in (0,1):
 x,y=cell(c,3);y+=24
 for i in [-1,1]:
  u=x+i*45
  pole(u,y,78,.8)
  slab('teal',u,y,30,10,9,34)
  for z in [17,42,73]:drum('gold' if c else 'bronze',u,y,z,7,6)
  ball('lamp' if c else 'brass',u,y,88,14,14,18)
  if c:light(u,y+3,89,9,(1,.51,.12),10)
 for i in range(10):
  for j in range(2):slab('cream' if (i+j)%2 else 'deep',x-40.5+i*9,y,55+j*13,9.2,4,13.3,.25)
 for h in [46,76]:slab('gold' if c else 'bronze',x,y,h,98,7,5)
 slab('gold' if c else 'brass',x,y+4,60,28,8,47,4)
 slab('wine' if c else 'patina',x,y+8,60,23,6,40,3)
# Team landing rugs. A chevron or twin bars let the teams read in grey scale.
for c,m in enumerate(['wine','blue','violet','honey']):
 x,y=cell(c+2,3)
 slab('deep',x,y,0,88,80,3,2)
 slab(m,x,y,2,85,77,3)
 for j in [-1,1]:
  for i in range(-7,8):slab('brass',x+i*5,y+j*42,1,3,9,2)
  slab('brass',x,y+j*34,4,77,2,2)
  slab('brass',x+j*38,y,4,2,69,2)
  for i in [-1,1]:
   slab('gold',x+i*32,y+j*28,5,9,7,2,.7,pi/4)
   drum('glint',x+i*32,y+j*28,7,2,3)
  if c==0:slab('glint',x+j*12,y,4,35,7,2,.5,-j*.64)
  elif c==1:slab('glint',x+j*10,y,4,8,31,2)
  else:slab('glint',x,y,4,37,29,2,.5,j*pi/4)
# Pies: enamel team plates, vents, crimped edges, glazed berries.
for c,m in enumerate(['berry','iceblue','ember','honey']):
 x,y=cell(c,4);y+=9
 drum('bronze',x,y,2,47,5)
 drum(m,x,y,8,51,9)
 drum('gold',x,y,13,48,3)
 drum('bread',x,y,17,39,10)
 ball('honey',x,y,20,78,78,33)
 for j in range(18):
  a=2*pi*j/18
  ball('wall',x+36*cos(a),y+27*sin(a),23,15,15,14)
 for j in [-1,1]:slab('wood',x+j*12,y,35,5,14,3,1,j*.31)
 for j in [-1,0,1]:ball('berry' if c!=1 else 'blue',x+j*7,y+14-abs(j)*3,34,11,11,12)
 if c==3:
  drum('gold',x,y,41,13,9)
  for j in range(7):
   a=2*pi*j/7
   geom('glint','cap',x+11*cos(a),y+8*sin(a),50,10,10,14)
   ball('berry',x+11*cos(a),y+8*sin(a),57,5,5,6)
for c in [4,5]:
 x,y=cell(c,4)
 for i in [-1,1]:
  drum('bronze',x+i*27,y,6,17,11)
  drum('brass',x+i*27,y,13,13,5)
  drum('lamp' if c==4 else 'patina',x+i*27,y,20,10,12)
  drum('bronze',x+i*27,y,27,13,4)
  geom('gold','cap',x+i*27,y,34,19,19,12)
# Arrow, quarrel, tracer, brass mine, fire rock, custard shot.
for c in (0,1):
 x,y=cell(c,5)
 slab('woodlight' if c==0 else 'iron',x,y,0,84,7,8,1)
 for i in [-1,1]:slab('berry' if c==0 else 'jade',x-33,y+i*6,4,29,8,7,1,i*.45)
 geom('icecap','cap',x+35,y,0,36,36,34,ry=pi/2)
 slab('brass',x+18,y,0,6,12,12)
x,y=cell(2,5)
ball('lamp',x,y,0,89,23,23);ball('glint',x+29,y,0,27,27,27)
x,y=cell(3,5);y+=10
drum('iron',x,y,5,43,10);drum('bronze',x,y,14,38,10);drum('gold',x,y,19,28,4)
for i in range(9):drum('brass',x+33*cos(i*.698),y+25*sin(i*.698),21,4,6)
drum('ember',x,y,24,22,8);drum('lamp',x,y,30,10,5)
x,y=cell(4,5)
ball('ember',x,y,0,83,78,79)
for i in range(20):
 a=2.4*i;r=7*sqrt(i);z=sqrt(40**2-r**2)
 geom('charcoal' if i%2 else 'bronze','box',x+r*cos(a),y+r*sin(a)+z*H,z*T,16,14,14,3,rz=a)
x,y=cell(5,5)
ball('honey',x,y,0,84,80,78);ball('glint',x+9,y,29,44,43,31)
for direction,tint,power in [((.55,-.48,-1),(1,.78,.57),4),((-.5,.7,-.4),(.62,.78,1),2.5)]:
 bpy.ops.object.light_add(type='SUN')
 l=bpy.context.object;l.data.angle=.22;l.data.energy=power;l.data.color=tint;l.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler()
center=Vector(point(640,440,0))
bpy.ops.object.camera_add(location=center+Vector((0,-H*22,T*22)))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=7.2
cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=str(root/'game/silk.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'silk.blend'))
bpy.ops.render.render(write_still=True)
