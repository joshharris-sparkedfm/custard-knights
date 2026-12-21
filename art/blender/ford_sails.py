"""The animated rig for the ford mills. Render face-on and rotate about the hub in play."""
from pathlib import Path
base=Path(__file__).resolve().parent
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
render('tour-front')
sc.cycles.samples=14
sc.render.resolution_x=sc.render.resolution_y=512
sc.render.film_transparent=True
sc.render.image_settings.color_mode='RGBA'
for i in range(4):
 a=i*pi/2
 def piece(m,u,v,z,w,d,h):
  x=640+u*cos(a)-v*sin(a);y=440-(u*sin(a)+v*cos(a))*T
  geom(m,'box',x,y,z,w,d,h,.51,rz=a)
 piece('oak',47,0,4,86,6,5)
 piece('linen',56,10,3,61,18,2)
 piece('gilt',56,19,4,64,2,3)
 piece('teal',79,10,4,8,16,2)
 for j in range(5):piece('wood',26+j*15,9,6,2,22,2)
 for j in [10,22,72,86]:piece('gold',j,0,6,3,7,3)
for m,r,z in [('oak',15,4),('gold',12,7),('bronze',9,10),('gold',6,12)]:drum(m,640,440,z,r,6)
bpy.ops.object.light_add(type='AREA',location=(-1,1,2));l=bpy.context.object;l.data.energy=76;l.data.size=1.5
bpy.ops.object.camera_add(location=(0,0,4));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=193/100
sc.render.filepath=str(root/'game/ford-sails.png')
bpy.ops.render.render(write_still=True)
