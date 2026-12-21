"""Tournament obstacles and prizes. Render with Blender 5.2 -b -P art/blender/joinery.py."""
from pathlib import Path
base=Path(__file__).resolve().parent
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
render('tour-front')
out=root/'build/joinery';out.mkdir(exist_ok=True,parents=True)
sc.cycles.samples=16
sc.render.resolution_x,sc.render.resolution_y=960,192
sc.render.film_transparent=True
sc.render.image_settings.color_mode='RGBA'
sc.world.color=(.37,.33,.46)

for c in range(5):
 x=640+(c-2)*120;y=443
 if c<3:
  slab('deep',x,y,1,95,94,4,4)
  slab('bronze',x,y,4,91,90,5,4)
  slab('ember' if c else 'slate',x,y,7,84,83,4,2)
  for i in [-1,1]:
   for j in [-1,1]:
    u=x+i*21;v=y+j*20
    slab('iron',u,v,10,39,38,5,3)
    drum('lamp' if c==1 else 'brass',u,v,13,15,3)
    drum('deep',u,v,15,12,3)
    if c:
     geom('icecap' if c==2 else 'ember','cap',u,v,15+(19 if c==2 else 6),22,22,38 if c==2 else 12)
    drum('gold',x+i*42,y+j*42,8,3,5)
  if c==1:light(x,y,30,21,(1,.09,.03),14)
 elif c==3:
  slab('iron',x,y,1,105,96,3)
  for j in [-1,1]:
   slab('bronze',x,y+40*j,4,103,15,6)
   slab('brass',x,y+35*j,8,103,3,5)
   for u in [-36,-12,12,36]:drum('gold',x+u,y+j*42,7,4,4)
 else:
  slab('deep',x,y,2,102,68,4)
  for i in [-36,-12,12,36]:slab('patina',x+i,y,7,22,61,7,3)
  for i in [-24,24]:
   for j in [-1,1]:slab('glint',x+i,y+j*10,14,32,7,6,1,j*.87)
for direction,tint,power in [((.55,-.48,-1),(1,.78,.57),4),((-.5,.7,-.4),(.62,.78,1),2.5)]:
 bpy.ops.object.light_add(type='SUN')
 l=bpy.context.object;l.data.angle=.22;l.data.energy=power;l.data.color=tint;l.rotation_euler=Vector(direction).to_track_quat('-Z','Y').to_euler()
center=Vector(point(640,440,0))
bpy.ops.object.camera_add(location=center+Vector((0,-H*22,T*22)))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=6
cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=str(root/'game/press.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'press.blend'))
bpy.ops.render.render(write_still=True)
