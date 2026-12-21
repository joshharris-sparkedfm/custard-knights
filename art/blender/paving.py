"""Seamless worn cobbles. Height and cut corners repeat at both tile edges."""
import bpy, random, math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=10
s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=512
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.view_settings.view_transform='Standard'
s.world=bpy.data.worlds.new('Overcast fill')
s.world.color=(.48,.48,.48)
bpy.ops.object.camera_add(location=(0,0,9))
s.camera=bpy.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=8
bpy.ops.object.light_add(type='SUN',rotation=(-.77,-.55,.15))
bpy.context.object.data.energy=3.5
bpy.context.object.data.angle=.2
def stone(v):
 m=bpy.data.materials.new('Limestone')
 m.diffuse_color=(v,v,v,1)
 return m
palette=[stone(v) for v in [.275,.31,.35,.36,.38,.44]]
bpy.ops.mesh.primitive_plane_add(size=14)
bpy.context.object.data.materials.append(stone(.14))
for row in range(-2,10):
 for col in range(-1,6):
  r=random.Random(29+row%8*4+col%4)
  x=col*2-3-(row%2)
  y=row-3.5
  pts=[]
  for a,b in [(1,1),(-1,1),(-1,-1),(1,-1)]:
   u,v=r.uniform(.035,.15),r.uniform(.035,.15)
   pair=[(a*.986,b*(.49-v)),(a*(.986-u),b*.49)]
   pts+=pair if a*b>0 else pair[::-1]
  h=r.uniform(.125,.195)
  verts=[(x+a,y+b,z) for z in (0,h) for a,b in pts]
  faces=[list(reversed(range(8))),list(range(8,16))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
  me=bpy.data.meshes.new('Stone')
  me.from_pydata(verts,[],faces)
  obj=bpy.data.objects.new('Stone',me)
  s.collection.objects.link(obj)
  me.materials.append(r.choice(palette))
  bevel=obj.modifiers.new('Worn edges','BEVEL')
  bevel.width=r.uniform(.043,.09)
  bevel.segments=3
s.render.filepath=str(root/'game/paving.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'build/dawn/paving.blend'))
bpy.ops.render.render(write_still=True)
