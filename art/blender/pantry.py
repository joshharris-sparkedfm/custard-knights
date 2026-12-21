"""Close-up of the kitchen passage. Reuse the original Meshy guild gate."""
from pathlib import Path
src=Path(__file__).with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
sc.cycles.samples=18
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=768
sc.render.threads=7
bpy.ops.import_scene.gltf(filepath=str(root/'art/blender/guild-gate.glb'))
gate=next(o for o in bpy.context.selected_objects if o.type=='MESH')
gate.data.transform(gate.matrix_world)
gate.parent=None
gate.matrix_world.identity()
vs=gate.data.vertices
lo=Vector(tuple(min(v.co[k] for v in vs) for k in range(3)))
hi=Vector(tuple(max(v.co[k] for v in vs) for k in range(3)))
for v in vs:v.co=(v.co-(lo+hi)*.5)*(3.55/max(hi-lo))
gate.data.update()
gate.data.materials.clear()
for m in [stone,red,wood,gold,brass,ink]:gate.data.materials.append(m)
for f in gate.data.polygons:
 x,y,z=f.center
 f.material_index=1 if z>.74 and abs(x)>.61 else 3 if .53<z<.66 else 2 if abs(x)<.608 and z<.11 else 5 if z<-1.1 else 0
 f.use_smooth=True
print('Gate extent',hi-lo,len(gate.data.polygons))
for s in (-1,1):
 x=s*.807
 box(x,-.535,-.31,.13,.28,.1,brass)
 cyl(x,-.68,-.09,.075,.31,amber)
 for z in [-.242,.064]:cyl(x,-.68,z,.108,.054,gold)
 fire(x,-.83,-.084,3,.34)
# The two oak leaves have split at the latch, with kitchen light behind.
box(0,-.451,-.442,.025,.082,1.569,amber,.009)
box(0,-.485,-1.2,1.22,.041,.028,amber,.01)
for side in [-1,1]:
 for z in [-.964,-.162]:
  box(.445*side,-.474,z,.306,.06,.08,ink)
  ball(.33*side,-.516,z,.043,.037,.043,gold)
crest(0,-.584,.624,.388)
fire(0,-.82,-1.15,22,.61)
area(-4,-6,7,(0,0,0),4,810,(1,.69,.39))
area(4,1,6,(0,0,1),3,975,(.41,.65,1))
bpy.ops.object.camera_add(location=(0,-12,5.2))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=4.06
cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'pantry.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Pantry.blend'))
bpy.ops.render.render(write_still=True)
