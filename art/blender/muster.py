"""The village bell, house cloths and lantern standards at the Front."""
from pathlib import Path
base=Path(__file__)
src=base.with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
from mathutils import Matrix
sc.cycles.samples=16;sc.render.threads=7;sc.render.film_transparent=True
sc.render.resolution_x=1536;sc.render.resolution_y=768
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
bpy.ops.import_scene.gltf(filepath=str(base.with_name('supper-bell.glb')))
objects=[o for o in bpy.context.selected_objects if o.type=='MESH']
pts=[o.matrix_world@Vector(p) for o in objects for p in o.bound_box]
lo=Vector([min(p[k] for p in pts) for k in range(3)])
hi=Vector([max(p[k] for p in pts) for k in range(3)])
xf=Matrix.Scale(1.677/max(hi-lo),4)@Matrix.Translation(-(lo+hi)/2)
parts=[]
for o in objects:
 mx=o.matrix_world.copy();o.parent=None;o.matrix_world=xf@mx
 o.data.materials.clear();o.data.materials.append(gold)
 parts.append((o,o.matrix_world.copy()))
for j,(col,lit,shade) in enumerate([('494259','ffdd99',(1,.37,.1)),('a63822','ffbc31',(1,.29,.037)),('21699f','84ecff',(.14,.62,1)),('c92367','ff91cb',(1,.1,.41))]):
 cloth=mat('House velvet'+str(j),col,0,.57)
 glow=mat('Captured lane'+str(j),lit,0,.23,5)
 x=(j-1.5)*4
 for k in [0,1]:
  y=(.5-k)*4/.806
  if k==0:
   for o,mx in parts:
    obj=o if not j else o.copy()
    if j:sc.collection.objects.link(obj)
    obj.matrix_world=Matrix.Translation(Vector((x,y-.193,1.548)))@mx
   box(x,y,.109,3.014,1.412,.188,oak,.073)
   box(x,y,.201,2.99,1.305,.083,gold)
   for i in range(7):box(x+(i-3)*.399,y,.285,.38,1.257,.135,wood)
   for s in [-1,1]:
    u=x+s*1.087
    box(u,y,1.627,.23,.304,2.61,oak)
    box(u,y-.15,1.62,.097,.061,2.53,brass)
    for z in [.452,2.328,2.888]:
     box(u,y,z,.343,.42,.167,gold)
    box(u,y+.214,1.649,.176,.162,2.372,wood,.022,-s*.30)
    box(u,y-.267,1.676,.433,.101,1.296,cloth)
    box(u,y-.318,1.095,.31,.041,.31,cloth,.026,.785)
    crest(u,y-.351,1.657,.322)
    cyl(u,y,3.114,.114,.302,glow)
    fire(u,y-.361,2.846,7,.269,shade)
   box(x,y,2.606,2.814,.414,.192,wood)
   box(x,y-.232,2.612,2.778,.084,.071,gold)
   pin=box(x,y,2.39,.118,.183,.383,brass)
   box(x,y+.381,1.407,1.8,.074,1.877,cloth,.031)
   ball(x,y-.182,.644,.15,.15,.179,brass)
   fire(x,y-1.199,.74,3,.31,shade)
  else:
   for z,r,h,m in [(.101,.598,.202,oak),(.215,.528,.115,gold),(.35,.378,.13,ink),(1.421,.135,2.21,oak),(2.33,.456,.156,brass),(2.612,.318,.514,glow),(2.917,.448,.115,ink),(3.039,.225,.138,gold)]:
    cyl(x,y,z,r,h,m,8)
   for z in [.508,1.18,1.863,2.11]:cyl(x,y,z,.198,.132,gold)
   for s in [-1,1]:
    box(x+s*.294,y-.157,2.63,.056,.083,.572,ink)
   box(x,y,2.013,1.526,.162,.123,gold)
   box(x,y-.157,1.483,1.222,.124,1.018,cloth)
   box(x,y-.16,1.04,.847,.118,.847,cloth,.016,.785)
   crest(x,y-.27,1.48,.802)
   fire(x,y-.575,2.77,9,.32,shade)
area(-4,-6,9,(0,0,1),6,1265,(1,.687,.39))
area(5,2,8,(0,0,1),4,1180,(.46,.66,1))
bpy.ops.object.camera_add(location=(0,-11,16.46))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=16
cam.rotation_euler=(Vector((0,0,1.54))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=str(out/'muster.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Muster.blend'))
bpy.ops.render.render(write_still=True)
