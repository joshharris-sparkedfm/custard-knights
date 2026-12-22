"""Custard Cannon. Three flight poses and a splash, sixteen headings each.
Run blender -b -t 6 -P art/blender/cannon_flight.py, then
ffmpeg -i build/chapel/cannon-flight.png -quality 96 game/cannon-flight.webp
"""
from pathlib import Path
src=Path(__file__).with_name('vespers.py').read_text(encoding='utf8')
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
sc.render.threads=6
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=1152
sc.cycles.samples=12
sc.cycles.max_bounces=3
sc.world.color=(.22,.18,.3)
custard=mat('Clotted custard','ffad0c',0,.205,.09)
bs=custard.node_tree.nodes.get('Principled BSDF').inputs
bs['Coat Weight'].default_value=.58
bs['Coat Roughness'].default_value=.14
bs['Subsurface Weight'].default_value=.08
for pose in range(4):
 data=bpy.data.metaballs.new('Spilled cream')
 data.resolution=.05
 data.render_resolution=.05
 data.threshold=.58
 ob=bpy.data.objects.new('Cream'+str(pose),data)
 sc.collection.objects.link(ob)
 def dab(x,y,z,r):
  e=data.elements.new()
  e.co=(x,y,z);e.radius=r
 if pose<3:
  u=2*pi*pose/3
  dab(.105,0,0,1.38)
  dab(-.38,.12*cos(u),.12*sin(u),1.03)
  for side in [-1,1]:
   k=sin(u+side*.76)
   dab(-.69,side*.414,.24*k,.63+.16*k)
   dab(-1.07,side*(.48+.16*k),.18*k,.378+.08*k)
   dab(-1.53+.2*k,side*(.65+.21*k),.12,.22)
  dab(-1.04,.09*cos(u),.09,.56)
  dab(-1.42-.09*sin(u),.06*cos(u),.08,.24)
  dab(-1.85,.14*cos(u),.03,.196)
 else:
  dab(0,0,0,.76)
  for i in range(7):
   a=(i-3)*.55
   for j in range(1,5):
    d=j*(.27+.09*(i%2))
    dab(cos(a)*d,sin(a)*d,sin(j+i)*.15,.634-.113*j)
   dab(cos(a)*1.79,sin(a)*1.79,.21,.205)
 bpy.context.view_layer.objects.active=ob
 ob.select_set(True)
 bpy.ops.object.convert(target='MESH')
 ob=bpy.context.view_layer.objects.active
 mesh=ob.data
 mesh.materials.append(custard)
 for poly in mesh.polygons:poly.use_smooth=True
 bpy.ops.object.select_all(action='DESELECT')
 for heading in range(16):
  i=16*pose+heading
  obj=ob if heading==0 else bpy.data.objects.new('Turn '+str(i),mesh)
  if heading:sc.collection.objects.link(obj)
  obj.rotation_euler.z=-heading*pi/8
  obj.location=((i%8-3.5)*4.4,(3.5-i//8)*4.4,0)
for loc,col,power in [((-6,7,10),(1,.88,.58),4.8),((2,-3,1),(.86,.37,.11),2.5),((6,3,1),(.73,.8,1),3.5)]:
 bpy.ops.object.light_add(type='SUN',location=loc)
 lamp=bpy.context.object
 lamp.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
 lamp.data.energy=power;lamp.data.angle=.48;lamp.data.color=col
area(-15,12,24,(0,0,0),14,9300,(1,.97,.74))
bpy.ops.object.camera_add(location=(0,0,50))
cam=sc.camera=bpy.context.object
cam.data.type='ORTHO';cam.data.ortho_scale=35.2
sc.render.image_settings.color_mode='RGBA'
sc.render.filepath=str(out/'cannon-flight.png')
bpy.ops.render.render(write_still=True)
