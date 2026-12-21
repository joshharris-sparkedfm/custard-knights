"""The place at the table. Blender 5.2, 60 frames of stop motion at 12 fps."""
from pathlib import Path
from math import sin,cos,pi
import random
base_dir=Path(__file__).resolve().parent
src=(base_dir/'story_props.py').read_text(encoding='utf-8-sig')
exec(src[:src.index('actor(0,')].replace('exec(compile(lib,',"exec(compile(lib.replace('transform_apply(scale=True)','transform_apply(location=False,rotation=False,scale=True)'),"))
exec(src[src.index('actor(2,'):src.index('actor(3,')])
skin=p
eyes=[o for o in p.children if o.name.startswith('custard')]
hands=[o for o in p.children if abs(o.location.x)>.8]
actor(0,'The Golden Spoon',0)
spoon=p
bpy.ops.import_scene.gltf(filepath=str(base_dir/'golden-spoon.glb'))
relic=next(o for o in bpy.context.selected_objects if o.type=='MESH')
relic.name='The Seven Places | Meshy T2.5'
relic.parent=spoon
relic.scale=(3.63,3.08,2.95)
relic.location.z=.31
relic.rotation_mode='XYZ'
relic.rotation_euler=(0,pi,0)
relic.data.materials.clear()
relic.data.materials.append(M['gold'])
relic.data.materials.append(M['custard'])
for face in relic.data.polygons:
 face.use_smooth=True
 if face.center.z<-.17:face.material_index=1
outline=relic.copy()
outline.data=relic.data.copy()
sc.collection.objects.link(outline)
outline.data.materials.clear()
outline.data.materials.append(INKM)
normals=[v.normal.copy() for v in outline.data.vertices]
for v,n in zip(outline.data.vertices,normals):v.co+=n*.006
outline.data.flip_normals()
print('faces',len(relic.data.polygons))
actor(0,'Kings table',0)
p.location=(0,0,0)
for key,colors in dict(wine=('#a63854','#762749','#db625c'),stone=('#433254','#2b203e','#72506a'),dawn=('#ffdb91','#f79b68','#ffefbb')).items():
 PAL[key]=colors
 M[key]=toon(key,key)
block((0,0,-.23),(7,1.85,.22),'wine')
block((0,-1.86,-.29),(7,.05,.066),'gold')
block((0,4,1),(8,.2,5),'stone')
for i in range(-2,3):
 x=i*2.44
 for r,y,m in [(.89,3.7,'fig'),(.79,3.55,'gold'),(.74,3.4,'dawn')]:
  ring((x,y,2.87),r,.17,m,side=True)
  block((x,y,1.3),(r,.093,1.57),m)
 block((x,3.24,1.7),(.04,.05,2),'wood')
 for z in [1.66,2.79]:
  block((x,3.24,z),(.72,.06,.045),'wood')
 block((x+1.22,3.1,3),(.33,.18,2),'wine')
 block((x+1.22,3.1,1),(.235,.17,.235),'wine',pi/4)
 block((x+1.22,2.9,1.3),(.124,.05,.124),'gold',pi/4)
for s in [-1,1]:
 for z,r,h,m in [(0,.48,.12,'leather'),(.09,.41,.15,'gold'),(.41,.104,.63,'gold'),(.78,.216,.14,'gold'),(1.08,.14,.56,'cream')]:
  ring((s*3.21,.5,z),r,h,m)
 bead((s*3.21,.5,1.56),(.12,.11,.247),'custard')
 bead((s*3.21,.38,1.5),(.063,.052,.144),'cream',0)
 for i in range(3):
  x=s*(2.25+i*.79)
  ring((x,-1,.06),.495,.11,'gold')
  ring((x,-1,.133),.433,.071,'cream')
  bead((x,-1,.194),(.359,.358,.213),'bread')
  for j in [-1,0,1]:bead((x+j*.13,-1,.393-j*j*.022),(.042,.166,.02),'cream',0)
for z,r,h,m in [(.06,1,.12,'leather'),(.15,.90,.1,'gold'),(.29,.76,.25,'fig'),(.45,.82,.08,'gold'),(.51,.72,.08,'wine')]:
 ring((0,-.46,z),r,h,m)
for x,h in [(-.52,1.04),(.54,.46)]:
 ring((x,-.46,.53+h*.5),.052,h,'leather',ol=.012)
 bead((x,-.46,.51+h),(.097,.083,.091),'gold',.01)
# Cast the original Meshy bakery seal into the front of the plinth.
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.import_scene.gltf(filepath=str(base_dir/'bakery-seal.glb'))
for obj in bpy.context.selected_objects:
 if obj.type!='MESH':continue
 obj.parent=None
 obj.data.materials.clear()
 obj.data.materials.append(M['gold'])
 obj.location=(0,-1.24,.31)
 obj.scale=(.41,)*3
random.seed(733)
for i in range(44):
 x=random.uniform(-4,4)
 if abs(x)>.85:bead((x,random.uniform(-1.76,-.25),.038),(.045,.046,.047),'bread',.006)
for i in range(36):
 r=random.uniform(.01,.039)
 bead((random.uniform(-5,5),random.uniform(1.4,2.9),random.uniform(.4,4)),(r,r,r),'cream',0)
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
co.rotation_euler=(pi/2-.196,0,0)
def smooth(t,a,b):
 u=max(0,min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
def place(o,x,y,z,tilt,roll,yaw,s=1):
 o.location=(x,y,z)
 o.rotation_euler=(tilt,roll,yaw)
 o.scale=(s,)*3
 for field in ['location','rotation_euler','scale']:o.keyframe_insert(data_path=field,frame=f)
for f in range(1,61):
 pop=smooth(f,5,18)
 lean=smooth(f,23,34)
 leap=smooth(f,37,60)
 grab=smooth(f,30,39)
 hop=sin(leap*pi*2)**2
 x=1.68-.64*lean+4.92*leap
 z=-1.17+2.28*pop-.28*lean+.57*hop+.12*sin(grab*pi)+.14*grab
 place(skin,x,.52,z,0,-.14-.18*lean+.52*grab,-.28-.42*lean+1.5*grab,.86)
 for e in eyes:
  e.scale.z=.15 if f in [21,22] else 1
  e.keyframe_insert(data_path='scale',frame=f)
 for hand in hands:
  hand.location.z=-.46+.64*lean-.25*grab
  hand.location.y=-.39-.47*lean+.68*grab
  hand.keyframe_insert(data_path='location',frame=f)
 place(spoon,.39*grab+4.92*leap,-.49,1.31+.16*grab+.57*hop,0,-1.08+.84*grab+.26*leap,-.06+.36*grab,.8)
 place(co,.44*pop+.55*leap,-14,4.36+.12*pop,pi/2-.196,0,0)
 cam.ortho_scale=8.5-2.25*smooth(f,1,37)+1.7*leap
 cam.keyframe_insert(data_path='ortho_scale',frame=f)
sc.render.resolution_x=960
sc.render.resolution_y=540
sc.render.resolution_percentage=100
sc.render.fps=12
sc.frame_end=60
sc.eevee.taa_render_samples=16
folder=base_dir.parents[1]/'build/shine/film'
folder.mkdir(exist_ok=True,parents=True)
sc.render.filepath=str(folder)+'/shot'
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'theft.blend'))
if 'supper' in argv:
 sc.frame_set(29)
 relic.hide_render=outline.hide_render=True
 for obj in list(p.children):
  if abs(abs(obj.location.x)-.54)<.031 and abs(obj.location.y+.46)<.01:obj.hide_render=True
 ring((0,-.46,.56),.68,.09,'cream')
 bead((0,-.46,.68),(.48,.46,.31),'bread')
 for j in [-1,0,1]:
  bead((j*.19,-.46,.975-j*j*.022),(.049,.216,.024),'cream',0)
 sc.render.filepath=str(folder/'supper.png')
 bpy.ops.render.render(write_still=True)
elif 'proof' in argv:
 for f in [1,29,39,52]:
  sc.frame_set(f)
  sc.render.filepath=str(folder/('proof%d.png'%f))
  bpy.ops.render.render(write_still=True)
else:bpy.ops.render.render(animation=True)
