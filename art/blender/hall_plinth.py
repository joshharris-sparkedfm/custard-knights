"""Match the title hall's AgX lights. Stage ends at the same foot plane for all menus."""
import bpy,math
from pathlib import Path
from mathutils import Vector
from math import cos,sin,pi
root=Path(__file__).resolve().parents[2];out=root/'build/lantern';out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.render.resolution_x=960;s.render.resolution_y=456;s.render.resolution_percentage=100
s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
s.world=bpy.data.worlds.new('Warm hall');s.world.color=(.19,.105,.17)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def finish(name,hex,metal=0,rough=.36):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF').inputs
 p['Base Color'].default_value=tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 p['Metallic'].default_value=metal;p['Roughness'].default_value=rough
 return m
gilt=finish('Gilt','f6b346',.72,.29)
oak=finish('Oak','65402d',.13)
umber=finish('Burnished','7c4126',.54)
wine=finish('Velvet','8a1c31',.04,.74)
ivory=finish('Thread','ffedb0',.24)
enamel=finish('Night sky','232339',.31)
def ring(r,z,d,m,rounding=.018):
 bpy.ops.mesh.primitive_cylinder_add(vertices=120,radius=r,depth=d,location=(0,0,z))
 o=bpy.context.object;o.name=m.name;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=abs(f.normal.z)<.01
 b=o.modifiers.new('Turned lip','BEVEL');b.segments=4;b.width=rounding;b.harden_normals=True
for row in [(2,-.325,.083,oak),(2.02,-.264,.054,gilt),(1.98,-.215,.07,umber),(1.91,-.098,.22,enamel),(1.97,.014,.066,gilt),(1.89,.06,.055,oak),(1.85,.088,.039,gilt),(1.735,.117,.051,wine),(1.611,.142,.004,ivory),(1.593,.145,.005,wine)]:ring(*row)
def stud(a,r,z,l,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(sin(a)*r,-cos(a)*r,z))
 o=bpy.context.object;o.scale=(l,.052,l);o.rotation_euler=(0,.785,a)
 o.data.materials.append(m)
 b=o.modifiers.new('Coin edge','BEVEL');b.width=.092;b.segments=2
for i in range(40):
 a=i*pi/20
 stud(a,1.915,-.101,.111 if i%2 else .065,gilt)
 if i%2:stud(a,1.949,-.101,.051,ivory)
for i in range(68):
 a=i*pi/34
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=.026,location=(1.813*sin(a),1.813*cos(a),.111))
 o=bpy.context.object;o.data.materials.append(gilt)
def look(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
for p,power,col,size in [((-3,-4,6),760,(1,.67,.38),4),((4,3,5),1270,(1,.78,.53),3),((4,-5,2),430,(.48,.61,1),2),((-3,1,1),530,(1,.48,.26),1)]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.shape='DISK';o.data.size=size;look(o,(0,0,0))
bpy.ops.object.camera_add(location=(0,-12,3.52));s.camera=bpy.context.object;look(s.camera,(0,0,-.075));s.camera.data.type='ORTHO';s.camera.data.ortho_scale=4.26
s.render.filepath=str(root/'game/hall-plinth.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Hall plinth.blend'))
bpy.ops.render.render(write_still=True)
