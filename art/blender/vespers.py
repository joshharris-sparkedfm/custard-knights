"""Title and route backdrop. Render the seventh place after sundown with the cast kept live."""
import bpy,math,random,sys
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
out=root/'build/chapel'
out.mkdir(parents=True,exist_ok=True)
draft='proof' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=5 if draft else 20
sc.cycles.use_denoising=True;sc.cycles.max_bounces=4
sc.render.resolution_x=2560;sc.render.resolution_y=1440;sc.render.resolution_percentage=40 if draft else 100
sc.render.threads_mode='FIXED';sc.render.threads=14
sc.world=bpy.data.worlds.new('Blue hour');sc.world.color=(.042,.065,.16)
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
random.seed(26)
def mat(name,c,m=0,r=.46,e=0):
 a=bpy.data.materials.new(name);a.use_nodes=True
 s=a.node_tree.nodes.get('Principled BSDF').inputs
 rgb=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 s['Base Color'].default_value=rgb;s['Metallic'].default_value=m;s['Roughness'].default_value=r
 s['Emission Color'].default_value=rgb;s['Emission Strength'].default_value=e
 return a
oak=mat('Carved walnut','4a1f22',0,.38);wood=mat('Oak','80402a');red=mat('Garnet satin','921834',0,.47)
gold=mat('Old gold','d68b34',.73,.3);brass=mat('Burnished brass','964521',.65)
ink=mat('Iron','23182d',.55);navy=mat('Night velvet','273d72');rose=mat('Damask','b5284f')
stone=mat('Limestone','725979');tiles=[mat('Slate'+str(i),c,.1,.31) for i,c in enumerate(['544053','473850','654858'])]
cream=mat('Porcelain','fff0c1',.06,.28);wax=mat('Wax','ffd799',0,.42,.1)
pastry=mat('Bread','db6924');jam=mat('Fruit','d9213d',0,.2);honey=mat('Custard','ffc231',0,.27)
glass=[mat('Cobalt glass','173172',0,.4,.64),mat('Twilight glass','243b72',0,.4,1.08),mat('Sky glass','396b91',0,.4,1.12)]
flame=mat('Flame','ffba55',0,.24,22);amber=mat('Amber','ffb54f',0,.3,2.5)
def finish(m,b=0):
 o=bpy.context.object;o.data.materials.append(m)
 if b:
  mod=o.modifiers.new('Bevel','BEVEL');mod.width=b;mod.segments=3
 return o
def box(x,y,z,w,d,h,m,b=.02,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(0,rot,0))
 o=finish(m,b)
 for v in o.data.vertices:
  v.co.x*=w;v.co.y*=d;v.co.z*=h
 return o
def cyl(x,y,z,r,h,m,n=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(x,y,z))
 return finish(m,min(.022,h*.19))
def ball(x,y,z,r,d,h,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=22,ring_count=12,location=(x,y,z))
 o=finish(m);o.scale=(r,d,h)
 for p in o.data.polygons:p.use_smooth=True
 return o
def ring(x,y,z,r,t,m,upright=False):
 bpy.ops.mesh.primitive_torus_add(major_segments=56,minor_segments=8,major_radius=r,minor_radius=t,location=(x,y,z),rotation=(pi/2 if upright else 0,0,0))
 return finish(m)
def fire(x,y,z,power,size=.35,col=(1,.31,.065)):
 bpy.ops.object.light_add(type='POINT',location=(x,y,z));a=bpy.context.object.data;a.energy=power;a.color=col;a.shadow_soft_size=size
def area(x,y,z,target,size,power,col):
 bpy.ops.object.light_add(type='AREA',location=(x,y,z));l=bpy.context.object;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=col
 l.rotation_euler=(Vector(target)-l.location).to_track_quat('-Z','Y').to_euler()
def candle(x,y,z,h,r=.095):
 cyl(x,y,z,.18,.06,gold);cyl(x,y,z+h*.5,r,h,wax)
 ball(x,y,z+h+.147,r*.65,r*.65,r*1.64,flame)
def crest(x,y,z,size):
 for n in range(4):box(x,y,z,.11*size,.05,1.1*size,gold,.015,n*pi/4)
 ring(x,y-.04,z,.43*size,.045*size,gold,True)
 ball(x,y-.08,z,size*.21,.075,size*.21,amber)
for i in range(-6,9):
 for j in range(-4,8):
  box(i*1.65,j*1.65,-.12,1.643,1.643,.24,random.choice(tiles),.024)
box(4.25,.52,.014,5.4,13.8,.03,red,0)
for sign in [-1,1]:
 for dx,w in [(2.49,.058),(2.34,.014)]:
  box(4.25+sign*dx,.52,.036,w,13.8,.013,gold,0)
 for j in range(20):box(4.25+sign*2.62,j*.66-5.9,.04,.092,.092,.012,gold,0).rotation_euler.z=pi*.25
box(1,11.9,5.75,36,.62,13,ink)
for x in (-9,-2,5,12):
 box(x,11.48,5.5,6.97,.4,11,stone)
 # Three lancets and a rose window, with copper tracery.
 for i in (-1,0,1):
  xx=x+1.28*i
  box(xx,11.1,3.38,1.24,.27,4.02,ink)
  for j in range(6):
   box(xx,10.93,1.76+j*.62,1.135,.1,.585,glass[(j+(i%2))%3])
  for j in range(4):
   for sign in (-1,1):box(xx+.28*sign,10.84,1.94+j*.89,.048,.05,.81,brass,.008,sign*.73*(1 if j%2==0 else -1))
  box(xx,10.9,5.07,.78,.12,.78,glass[1],.018,pi/4)
 for j in range(17):
  a=j*pi/16;box(x+2.31*cos(a),10.9,5.34+2.31*sin(a),.52,.65,.445,stone,.048,-a)
 for dx in [-2.22,2.22]:box(x+dx,10.84,3.02,.39,.72,4.74,stone,.052)
 for r in [1.68,1.35,.52]:ring(x,10.69,5.82,r,.078,gold,True)
 for k in range(16):
  a=k*pi/8
  box(x+cos(a)*1.04,10.81,5.82+sin(a)*1.04,1.07,.1,.38,glass[k%3],.09,-a)
  ball(x+cos(a)*1.51,10.66,5.82+sin(a)*1.51,.082,.055,.082,amber)
 crest(x,10.55,5.82,.83)
 for i in range(4):box(x,11-i*.14,1.2+i*.07,4.63,.54,.17,oak,.04)
 for side in [-1,1]:
  xx=x+side*2.72
  cyl(xx,10.06,5.1,.46,10.2,stone,16)
  for z in [.35,.64,1.2,3.6,7.63,8.06]:cyl(xx,10.06,z,.56,.19,gold,16)
  m=red if side==1 else navy
  box(xx,9.47,6.26,1.45,.11,6.7,m)
  for sign in [-1,1]:box(xx+.66*sign,9.38,6.26,.045,.05,6.7,gold)
  crest(xx,9.34,4.57,.9)
  for k in [-1,0,1]:candle(xx+.32*k,9.1,2.68,.43 if k else .72)
  box(xx,9.24,2.55,1.1,.6,.24,gold)
  fire(xx,8.72,3.7,63)
 area(x,9.85,5.4,(x,1,.3),4,375,(.22,.45,1))
# The empty seventh chair and the feast.
def chair(x,y,z):
 for sign in [-1,1]:
  cyl(x+.59*sign,y,z+1.88,.088,3.77,oak);ball(x+.59*sign,y,z+3.87,.15,.15,.2,gold)
 box(x,y,z+2.28,1.14,.17,2.4,gold,.1);box(x,y-.095,z+2.28,1.01,.11,2.27,red,.055)
 crest(x,y-.19,z+2.86,.73)
 box(x,y-.54,z+1.09,1.33,1.19,.21,oak)
def feast(x,y,length,depth,height):
 box(x,y,height-.12,length,depth,.22,wood,.06)
 for dx in [-length*.42,length*.42]:box(x+dx,y,height/2,.25,depth*.8,height,oak)
 box(x,y,height+.022,length-.04,depth+.055,.074,red)
 box(x,y-depth/2,height-.31,length,.055,.68,red)
 box(x,y-depth/2-.04,height-.58,length,.022,.045,gold)
 z=height+.09
 for i in range(-int(length//2.6),int(length//2.6)+1):
  xx=x+i*1.25
  cyl(xx,y-.15,z,.44,.08,cream);ring(xx,y-.15,z+.047,.39,.018,gold)
  cyl(xx-.48,y+.28,z,.14,.04,gold);cyl(xx-.48,y+.28,z+.22,.037,.4,gold)
  ball(xx-.48,y+.28,z+.48,.18,.18,.21,gold)
  if i!=(-3 if length>6 else 0):
   ball(xx,y-.15,z+.19,.31,.24,.2,pastry);ball(xx,y-.15,z+.29,.255,.2,.14,honey)
   ball(xx,y-.15,z+.44,.08,.08,.08,jam)
 for s in [-1,1]:
  xx=x+s*length*.316
  for i in [-1,0,1]:candle(xx+i*.25,y+.1,z,1.13 if i==0 else .67)
  fire(xx,y-.3,z+1.02,55)
chair(1.08,8.78,.18)
feast(4.83,7.43,10.55,1.82,1.38)
feast(-2.72,.18,2.83,6.22,1.45)
feast(9.49,-.33,3.73,6.18,1.27)
for x in [2.66,9.27]:
 for i in range(4):
  y=4.15+i*.77
  cyl(x,y,.51,.13,1.02,brass);cyl(x,y,1.01,.245,.07,gold)
  candle(x,y,1.05,.46)
  fire(x,y,1.73,42)
area(4,-3,7,(4,3,1),5,350,(1,.59,.3))
area(6,7,8,(4,2,1),3,480,(1,.35,.09))
area(-4,3,7,(0,5,1),6,240,(.26,.28,1))
fire(1.08,7.11,3.37,118,.72)
# Let the roof cast deep shadows across the ends of the aisle.
for x in [-5.1,1.64,8.6,15.3]:
 for side in [-1,1]:
  box(x+side*1.15,8.87,8.23,3.9,.54,.55,oak,.04,-side*.72)
 box(x,8.87,8.26,.46,.5,3.54,oak)
 box(x,8.87,7.3,.5,.58,.12,gold)
for x in [-3.4,9.25]:
 for z in (.13,.47,.74,5.37,5.59):
  cyl(x,2.31,z,.82,.22,brass)
 cyl(x,2.31,3.4,.69,6.8,ink)
 for n in range(12):
  a=pi*n/6;cyl(x+cos(a)*.59,2.31+sin(a)*.59,3.03,.15,4.54,oak)
# Foreground silverware and pastry, with a deep shadow along the frame.
for x,y in [(-2.72,-2.67),(8.75,-2.73)]:
 for i in range(3):candle(x+.34*i,y,1.54,.61+.37*i)
 fire(x+.33,y,2.5,37)
 for i in range(4):
  cyl(x+.43+.057*i,y+.46,1.57+.089*i,.36,.08,cream)
for i in range(80):
 x=random.uniform(-1,11);y=random.uniform(1,9);r=random.uniform(.004,.014)
 ball(x,y,random.uniform(1.3,7),r,r,r,amber)
bpy.ops.object.camera_add(location=(0,-14,5.3))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=34
cam.rotation_euler=(Vector((0,3,2.17))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=14.2;cam.data.dof.aperture_fstop=.095
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/('proof.png' if draft else 'hall.png'))
if not draft:bpy.ops.wm.save_as_mainfile(filepath=str(out/'Seventh place.blend'))
bpy.ops.render.render(write_still=True)