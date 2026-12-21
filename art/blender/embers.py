"""A bell left out for the next shift. Uses the same oven, glazing and brass as the arena."""
from pathlib import Path
base=Path(__file__).resolve().parent
lib=(base/'oven_watch.py').read_text('utf8')
exec(compile(lib[:lib.index('for i,fn in enumerate')],'oven_watch.py','exec'))
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.film_transparent=False
sc.cycles.samples=18
for i in range(-7,8):
 for j in range(-4,6):
  box(i*1.1,j,-.06,1.09,.99,.12,random.choice(tiles),.02)
for i in range(-7,8):
 for j in range(14):
  box((i+(j%2)*.5)*.85,2.75,.20+j*.40,.84,.47,.392,random.choice([oak,wood,brick]),.023)
for x in [-2.8,.45,4.2]:
 box(x,2.2,2.4,.32,.44,5.1,oak,.03)
 for z in [.28,2.44,3.92]:box(x,2.18,z,.38,.57,.16,brass)
for i in range(7):
 x=.88+i*.46
 box(x,2.4,3,.41,.12,1.92,glass[i%3])
 box(x,2.30,2.65,.46,.08,.063,oak)
box(2.25,2.16,2,3.47,.44,.11,gold)
for x in [-2.2,0,4.32]:
 for i in range(3):
  box(x,1.3,.91*i+.438,1.42,1.29,.873,oak,.04)
  for k in [-1,1]:box(x+k*.54,.61,.91*i+.446,.092,.095,.86,brass)
  for k in [-1,1]:box(x,.59,.91*i+.446,1.32,.058,.072,wood,.012,k*.545)
oven(2.35,.23)
fire(2.3,-.98,.79,59,.4)
for j in range(6):box(.6,-2.2+.32*j,.29,8,.315,.17,wood if j%2 else oak,.029)
for k in range(5):cyl(3.18,-1.47,.398+.066*k,.47,.06,cream)
for k in range(4):
 a=k*pi/2
 ball(3.18+.25*cos(a),-1.46+.18*sin(a),.748,.179,.167,.122,pastry)
 ball(3.18+.25*cos(a),-1.46+.18*sin(a),.85,.115,.099,.035,honey)
for i in range(3):candle(.51+i*.29,-1.31,.4,.52+.25*i,.065)
fire(.82,-1.32,1.38,24)
bpy.ops.import_scene.gltf(filepath=str(base/'supper-bell.glb'))
bell=next(o for o in bpy.context.selected_objects if o.type=='MESH')
bell.data.transform(bell.matrix_world);bell.parent=None;bell.matrix_world.identity()
vs=bell.data.vertices
lo=Vector(tuple(min(v.co[k] for v in vs) for k in range(3)))
hi=Vector(tuple(max(v.co[k] for v in vs) for k in range(3)))
for v in vs:v.co=(v.co-(hi+lo)*.5)*1.1/max(hi-lo)
bell.location=(1.37,-1.81,.386-min(v.co.z for v in vs))
bell.data.update();bell.data.materials.clear()
for m in [gold,brass,amber]:bell.data.materials.append(m)
for f in bell.data.polygons:
 f.use_smooth=True;z=f.center.z
 f.material_index=1 if -.327<z<-.27 else 2 if z<-.35 or .18<z<.214 else 0
area(1.6,1.6,4.2,(1,-1,.1),3.3,367,(.38,.58,1))
area(4.3,-3.6,3.6,(2.4,0,1),3,180,(1,.61,.31))
area(-1,-3.2,4,(1,-1,.5),3,92,(1,.72,.48))
bpy.ops.object.camera_add(location=(0,-7,2.61))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=32
cam.rotation_euler=(Vector((0,0,1.15))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=True;cam.data.dof.focus_object=bell;cam.data.dof.aperture_fstop=.4
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'embers.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Embers.blend'))
bpy.ops.render.render(write_still=True)
