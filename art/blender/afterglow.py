"""Relight the Front from the upper left. Preserve camera, prop feet and roads.
Run after lantern_front.py. Use -- proof siege for a smaller lighting test."""
import bpy,sys,math,json
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
out=root/'build/chapel/afterglow';out.mkdir(parents=True,exist_ok=True)
fields=json.loads((root/'build/orchard/fields.json').read_text('utf8'))
args=sys.argv[sys.argv.index('--')+1:]
proof='proof' in args
def bake(mode):
 bpy.ops.wm.open_mainfile(filepath=str(out.parent/'frontage'/(mode+'.blend')))
 scene=bpy.context.scene
 scene.cycles.samples=6 if proof else 15
 scene.render.threads_mode='FIXED';scene.render.threads=10
 scene.render.resolution_percentage=40 if proof else 100
 scene.world.color=(.108,.077,.188)
 scene.view_settings.exposure=-.26
 f=fields[mode];dust=0
 for o in scene.objects:
  if o.type=='LIGHT':
   light=o.data
   if light.type=='SUN':
    light.angle=.105;light.energy=2.01 if mode=='siege' else 2.34
    light.color=(1,.643,.411)
    o.rotation_euler=Vector((1.62,-1.18,-1)).to_track_quat('-Z','Y').to_euler()
   elif light.type=='AREA':
    light.energy*=.55 if o.location.x<9 else .89
    if o.location.x>9:light.color=(.29,.41,1)
   elif light.type=='POINT' and o.location.z>1.4:
    light.energy*=.72
   continue
  if o.type!='MESH':continue
  x=o.location.x*100+640;y=440-o.location.y*75.8;z=o.location.z*100
  offset=min(abs(y-ly) for ly in f['lanes'])
  if 390<x<2810 and abs(z)<.01 and f['road']+4<offset<f['road']+28 and o.active_material and o.active_material.name in ('stone','iron','gilt','clay','moss'):
   dust+=1
   if dust%7:o.hide_render=True
 # Raking light catches raised paving and the brass thread in the bridges.
 print(mode,'swept',dust,flush=True)
 scene.render.filepath=str(out/(mode+('-test' if proof else '')+'.png'))
 if not proof:bpy.ops.wm.save_as_mainfile(filepath=str(out/(mode+'.blend')),compress=True)
 bpy.ops.render.render(write_still=True)
for mode in args:
 if mode in fields:bake(mode)
