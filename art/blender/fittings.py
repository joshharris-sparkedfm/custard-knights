"""Floor fittings in the same light as the obstacles: the weapon plinth, the
well lid, three states of the spike plate and nine poses of the trapdoor.
Render with Blender 5.2 -b --factory-startup -P art/blender/fittings.py, then
pack build/fittings/fittings.png into game/fittings.webp."""
from pathlib import Path
from mathutils import Matrix
from math import atan2
base=Path(__file__).resolve().parent
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
render('tour-front')
out=root/'build/fittings';out.mkdir(exist_ok=True,parents=True)
sc['insert']=1 # Rounder drums than the scenery uses.
sc.cycles.samples=64
sc.render.resolution_x,sc.render.resolution_y=1152,576
sc.render.film_transparent=True
sc.render.image_settings.color_mode='RGBA'
sc.world.color=(.4,.36,.5)
def cell(i):return (640+(i%6-2.5)*120,440+(i//6-1)*120)
def tint(name,rgb,metal=0,rough=.6,glow=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF').inputs
 col=tuple((int(rgb[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 p['Base Color'].default_value=col;p['Roughness'].default_value=rough;p['Metallic'].default_value=metal
 if glow:p['Emission Color'].default_value=col;p['Emission Strength'].default_value=glow
 mat[name]=m
tint('rim','f2b04c',.55,.34);tint('plush','861a40',0,.86)
mat['plush'].node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value=.2
tint('enamel','2f8f93',.1,.26);tint('enamel2','1f6675',.1,.3);tint('steel','e8f2f8',.12,.3);tint('tip','8a98b4',.45,.38)
tint('hot','ff2a0c',0,.5,.75);tint('plate','6c6184',.35,.42);tint('plate2','544a6c',.35,.45)
tint('scorched','4a2036',.2,.5);tint('void','000000',0,1)
def spar(m,x,y,z,x1,y1,z1,w):
 a,b=Vector(point(x,y,z)),Vector(point(x1,y1,z1))
 o=geom(m,'ring',(x+x1)/2,(y+y1)/2,(z+z1)/2,w,w,(b-a).length*100,.45)
 o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
def dome(m,x,y,z,r,h):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=1)
 o=bpy.context.object;o.data.materials.append(mat[m]);o.location=point(x,y,z);o.scale=(r/100,r/100,h/100)
 for f in o.data.polygons:f.use_smooth=True
 return o
def hoop(m,x,y,z,r,w):
 bpy.ops.mesh.primitive_torus_add(major_segments=80,minor_segments=12,major_radius=r/100,minor_radius=w/100)
 o=bpy.context.object;o.data.materials.append(mat[m]);o.location=point(x,y,z)
 for f in o.data.polygons:f.use_smooth=True
 return o
# 0. A low plinth: dark foot, brass rim, a track for the ring, a velvet top.
x,y=cell(0);y+=5
drum('deep',x,y,2,48,4);drum('bronze',x,y,6,46,7)
drum('rim',x,y,11,45,4);drum('deep',x,y,12,41,4);drum('rim',x,y,12.6,34.6,4)
drum('plush',x,y,13.4,33,4);dome('plush',x,y,15,32,4.4)
for i in range(12):
 a=i*pi/6+pi/12;ball('glint',x+42.7*cos(a),y+42.7*T*sin(a),13.4,2.6,2.6,2)
# A crossed pair of pudding spoons, worked into the cloth in brass.
for s in [-1,1]:
 u,v=s*.7071,-.7071
 def at(d):return x+u*d*1.18,y+v*d*1.18*T
 bowl=dome('rim',*at(16.5),18.4,1,1);bowl.scale=(.122,.086,.03);bowl.rotation_euler.z=atan2(-v,u)
 dip=dome('bronze',*at(16.8),19.6,1,1);dip.scale=(.08,.052,.02);dip.rotation_euler.z=atan2(-v,u)
 spar('rim',*at(9),20.4+s*.7,*at(-20),19.2+s*.7,5)
 dome('rim',*at(-20.5),17.4,4.6,2.6)
# 1. The well lid. An enamelled pudding basin lid on a banded kerb.
x,y=cell(1);y+=3
drum('deep',x,y,1,50,3);drum('stone',x,y,8,48.5,13);drum('bronze',x,y,15,49,3)
for i in range(18):
 a=i*pi/9;geom('slab','box',x+48.6*cos(a),y+48.6*T*sin(a),8,1.6,13,9,.5,rz=-a)
drum('rim',x,y,18,49,5)
for i in range(16):
 a=i*pi/8;ball('glint',x+45.6*cos(a),y+45.6*T*sin(a),20.6,3.6,3.6,3)
drum('bronze',x,y,20.4,41.5,3)
dome('enamel',x,y,20.5,40,19)
for r,z in [(37.3,27.6),(18.4,37.5)]:hoop('rim',x,y,z,r,1.15)
drum('rim',x,y,40,9.5,4);dome('rim',x,y,48.5,8.6,8.6);dome('glint',x-2.2,y-3,54.5,2.4,1.6)
# 2 to 4. Spike plate: tips asleep in their sockets, waking red, and out.
for state in range(3):
 x,y=cell(2+state);y+=3
 slab('deep',x,y,1,97,96,4,4)
 slab('rim' if state<1 else 'ember',x,y,4,93,92,5,3)
 # Awake, the iron goes dark and the collars white hot, so it cannot be missed.
 slab('plate2' if state<1 else 'deep',x,y,7,88,87,5,3)
 for i in [-1,1]:
  for j in [-1,1]:
   u=x+i*21.2;v=y+j*20.4
   slab('plate' if state<1 else 'scorched',u,v,10.5,40,39,5,2.4)
   drum(['rim','lamp','ember'][state],u,v,13.4,15.4 if state==1 else 14.6,2.6)
   drum('void',u,v,14.4,11.4,2)
   if state==0:geom('tip','cap',u,v,20.5,20.5,20.5,15)
   if state==1:
    drum('void',u,v,14.6,11.4,2.2);geom('hot','cap',u,v,23,19,19,20)
   if state==2:
    drum('hot',u,v,14.6,11.4,2);geom('steel','cap',u,v,36,20,20,46)
   drum('rim',x+i*41.6,y+j*40.8,11.4,3.6,5)
 drum('rim',x,y,14,4.4,3)
 if state:light(x,y,34,9 if state==1 else 4,(1,.1,.03),16)
# 6 to 14. The trapdoor. The ground is cut away, so each pose sits in a real shaft.
OPEN=94
def shaft(x,y):
 h=OPEN/2;d=h/T
 # Courses close up and lose the light on the way down.
 for k in range(9):
  z=-7-k*15.5;fade=max(.02,(1-k/7.2))**1.7
  for q in range(-1,5):
   m='shaft%d%d'%(k,(q+k)%2)
   if m not in mat:
    c=[int(v*fade) for v in ((134,100,118) if (q+k)%2 else (112,80,102))];tint(m,'%02x%02x%02x'%tuple(c),0,.9)
   u=x-h+(q+.5*(k%2))*31+15;l=max(x-h-6,u-15);r=min(x+h+6,u+15)
   if r>l+2:slab(m,(l+r)/2,y-h-4,z,r-l,7,14.2,1)
 slab('void',x,y,-150,260,260,2);slab('void',x,y-h-9,-88,118,4,170)
 for s in [-1,1]:slab('void',x+s*(h+4),y,-84,3,118,150)
def ground(x,y):
 # A holdout keeps everything outside the opening clear.
 h=OPEN/2
 for a,b,w,d in [(x-h-6.5,y,13,120),(x+h+6.5,y,13,120),(x,y-h-6.5,120,13),(x,y+h+6.5,120,13)]:
  bpy.ops.mesh.primitive_plane_add(size=1);o=bpy.context.object;o.location=point(a,b,-.6)
  o.scale=(w/100,d/T/100,1);o.is_holdout=True;o.visible_shadow=False;o.visible_diffuse=False
def flap(x,y,s,deg):
 h=OPEN/2;before=set(sc.collection.objects)
 for i in range(3):slab(['plank','woodlight','clay'][(i+(s>0))%3],x+s*(h-8-i*15.4),y,-2.6,15,OPEN-3,5.4,1)
 for v in [-27,27]:
  slab('iron',x+s*(h-21),y+v,1.2,41,7.5,2.6,1)
  for u in [6,20,35]:drum('rim',x+s*(h-u),y+v,3,2.1,1.6)
 slab('iron',x+s*3.2,y,.9,5.4,OPEN-4,2.4,.6)
 if s>0:hoop('rim',x+9.5,y+1,3.4,5.4,1.2)
 pivot=Vector(point(x+s*(h+.5),y,0))
 turn=Matrix.Translation(pivot)@Matrix.Rotation(math.radians(-s*deg),4,'Y')@Matrix.Translation(-pivot)
 bpy.context.view_layer.update()
 for o in set(sc.collection.objects)-before:o.matrix_world=turn@o.matrix_world
# Nothing below may show through the three spare cells or the lower edge.
for a,b,w,d in [(820,560,360,120),(640,650,740,60)]:
 bpy.ops.mesh.primitive_plane_add(size=1);o=bpy.context.object;o.location=point(a,b,-.6);o.scale=(w/100,d/T/100,1);o.is_holdout=True
POSES=[0,7,20,36,50,58,64,70,77]
for n,deg in enumerate(POSES):
 x,y=cell(6+n);shaft(x,y);ground(x,y)
 h=OPEN/2
 for s in [-1,1]:
  flap(x,y,s,deg)
  slab('iron',x+s*(h+2.6),y,.6,5.6,OPEN+10,5,1.2);slab('iron',x,y+s*(h+2.6),.6,OPEN,5.6,5,1.2)
  for v in [-1,1]:drum('rim',x+s*(h+2.4),y+v*(h+2.4),3.6,3.1,3)
for direction,colour,power in [((.55,-.48,-1),(1,.78,.57),4),((-.5,.7,-.4),(.62,.78,1),2.5)]:
 bpy.ops.object.light_add(type='SUN')
 l=bpy.context.object;l.data.angle=.22;l.data.energy=power;l.data.color=colour;l.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler()
center=Vector(point(640,440,0))
bpy.ops.object.camera_add(location=center+Vector((0,-H*22,T*22)))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=7.2
cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=str(out/'fittings.png')
bpy.ops.render.render(write_still=True)
