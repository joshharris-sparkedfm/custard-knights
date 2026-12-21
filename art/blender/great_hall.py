"""The banquet hall in the opening theft. Set and light a full title background in Blender."""
import bpy,math,random
from mathutils import Vector
from pathlib import Path
from math import pi, sin, cos
root=Path(__file__).resolve().parents[2];out=root/'build/gilded'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=13;sc.cycles.max_bounces=2
sc.cycles.use_denoising=True;sc.cycles.seed=17
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.render.threads_mode='FIXED';sc.render.threads=12
sc.world=bpy.data.worlds.new('Midnight');sc.world.color=(.1,.045,.13);sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
def colour(s):
 return tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def material(name,hex,metal=0,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 inputs=m.node_tree.nodes.get('Principled BSDF').inputs
 inputs['Base Color'].default_value=colour(hex)
 inputs['Metallic'].default_value=metal;inputs['Roughness'].default_value=.39
 inputs['Emission Color'].default_value=colour(hex);inputs['Emission Strength'].default_value=emit
 return m
wine=material('Mulberry velvet','9e1631');trim=material('Silk','f5893a',.15)
stone=material('Lavender brick','796178');oak=material('Dark oak','452231');gold=material('Brass','ffaa36',.6)
glass=material('Honey','ffab42',0,3.5);glass2=material('Butter','ffe49b',0,3.2)
slate=material('Slate','42344d',.17);wax=material('Wax','ffdb8d',0,.1);flame=material('Flame','ff9e38',0,12)
def finish(m,b=0):
 o=bpy.context.object;o.data.materials.append(m)
 if b:
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  mod=o.modifiers.new('Fold','BEVEL');mod.width=b;mod.segments=2
 return o
def box(x,y,z,w,d,h,m,b=.035,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(0,rot,0))
 bpy.context.object.scale=(w,d,h);return finish(m,b)
def cyl(x,y,z,w,h,m,n=12):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=w,depth=h,location=(x,y,z));return finish(m,.025)
def light(x,y,z,w,power,color,area=False):
 bpy.ops.object.light_add(type='AREA' if area else 'POINT',location=(x,y,z))
 l=bpy.context.object;l.data.energy=power;l.data.color=color
 if area:
  l.data.shape='DISK';l.data.size=w;l.rotation_euler=(Vector((4,1,2))-l.location).to_track_quat('-Z','Y').to_euler()
 else:l.data.shadow_soft_size=w
def candle(x,y,z,h):
 cyl(x,y,z,.32,.09,gold);cyl(x,y,z+h*.5,.168,h,wax)
 cyl(x,y,z+h+.05,.018,.17,oak)
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.14,location=(x,y,z+h+.28));bpy.context.object.scale=(.78,.8,1.82);finish(flame)
 light(x,y,z+h+.35,.32,42,(1,.38,.082))
random.seed(7)
for x in range(-15,18,2):
 for y in range(-8,10,2):box(x,y,-.16,1.99,1.99,.32,slate if (x+y)%4 else stone)
for z in range(10):
 for x in range(-20,22,3):box(x+(z%2)*1.5,8.5,z+.5,2.99,.8,.98,stone,.055)
for x in [-14,-8,-2,4,10,16]:
 for i in range(2):
  for j in range(4):
   box(x+(i-.5)*1.53,7.86,2.5+j*1.48,1.46,.20,1.425,glass if (i+j)%3 else glass2)
 for j in [-1,1]:box(x+1.64*j,7.58,4.59,.25,.56,5.99,oak)
 box(x,7.48,1.64,3.8,.74,.32,gold)
 for i in range(9):
  a=pi*i/8
  box(x+cos(a)*.75,7.89,7.50+sin(a)*.75,1.51,.1,.33,glass,.015,-a)
 for i in range(13):
  a=pi*i/12
  box(x+cos(a)*1.63,7.53,7.51+sin(a)*1.63,.43,.6,.42,gold,.03,-a)
 for i in range(8):
  a=pi*i/4
  box(x+sin(a)*.49,7.58,5-cos(a)*.49,.40,.20,.09,gold,.015,-a)
 for h in [1.34,2,7.13,7.6]:cyl(x+3,6.42,h,.75,.29,gold)
 cyl(x+3,6.42,4.3,.6,8.6,slate)
 box(x+3,5.71,5.95,1.63,.10,5.79,wine)
 for sign in [-1,1]:
  box(x+3+sign*.738,5.63,5.95,.052,.10,5.8,trim)
  box(x+3+sign*.40,5.68,3.04,.87,.095,.35,wine,.015,sign*-.38)
 box(x+3,5.696,3.00,.65,.10,.65,wine,.016,.785)
 box(x+3,5.57,4.71,.77,.08,.77,gold,.02,.785)
 box(x+3,5.49,4.71,.52,.08,.52,wine,.02,.785)
 box(x+3,5.4,4.71,.26,.08,.26,glass2,.02,.785)
for n in range(4):
 y=1.5+n*.75;z=.12+n*.24
 box(0,y,z,32,.82,.25,oak);box(0,y-.42,z+.09,32,.03,.041,gold)
 box(4,y,z+.035,5.32,.87,.26,wine)
 for sign in [-1,1]:box(4+sign*2.49,y-.03,z+.054,.12,.89,.245,trim)
box(4,-3.4,.022,5.32,9,.04,wine)
for sign in [-1,1]:
 box(4+sign*2.5,-3.4,.045,.12,9,.015,trim)
 for j in range(2):
  x=4+sign*(4.89+j*2.19);y=.8-j*3
  cyl(x,y,.14,.75,.28,oak);cyl(x,y,1,.4,1.8,oak);cyl(x,y,1.86,.72,.18,gold)
  for i in range(3):candle(x+.37*(i-1),y-.18*(i%2),1.98,[.56,1.02,.68][i])
 for j in range(4):candle(4+sign*(3.18+.29*j),2.96+.27*j,.72 if j<2 else .96,.43+j*.14)
 light(4+sign*3,4.53,4,1.5,390,(1,.32,.085))
light(1,-5,7,7,1100,(.63,.52,1),True);light(4,5,6,5,940,(1,.61,.18),True)
for i in range(110):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.007,.024),location=(random.uniform(-9,13),random.uniform(-1,6),random.uniform(.7,8)));finish(glass2)
bpy.ops.object.camera_add(location=(0,-14,4.8))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=35
cam.rotation_euler=(Vector((0,4,3.47))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'great-hall.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Great Hall.blend'))
bpy.ops.render.render(write_still=True)
