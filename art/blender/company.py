"""Burnished oak niches in the upper gallery. Same materials as the title hall."""
from pathlib import Path
src=(Path(__file__).parent/'vespers.py').read_text(encoding='utf-8-sig')
exec(src[:src.index('for i in range(-6,9):')])
sc.render.resolution_x=1280;sc.render.resolution_y=650
sc.cycles.samples=14
box(0,2.68,2.5,14,1,9,ink)
box(0,1.94,2.5,3.32,.12,8,navy)
for i in range(-9,10):
 x=i*.16
 cyl(x,1.92+sin(1.65*i)*.06,2.7,.135,5.8,navy)
for d in (-1,1):
 box(4.92*d,1.65,2.5,5.15,.3,10,oak)
 for u in range(9):
  cyl(d*(3.23+u*.25),1.16,2.8,.164,5.8,navy if u<6 else oak)
 for z in (.77,3.14):box(d*4.43,1.0,z,3,.08,.046,brass)
 for i in range(3):cyl(d*(1.58+i*.22),1.58,2.8,.19,6,red)
 x=2.38*d
 for m,r,y in [(ink,.51,1.05),(wood,.38,.81),(oak,.27,.66),(gold,.07,.42)]:
  cyl(x,y,2.5,r,6,m)
 for z,h,r,m in [(.2,.6,.58,wood),(.55,.14,.53,brass),(.64,.055,.54,gold),(3.01,.12,.53,brass),(3.15,.17,.61,oak),(3.24,.03,.61,gold)]:
  cyl(x,.91,z,r,h,m)
 for i in range(12):
  box(d*1.78,1.23,.2+i*.26,.114,.2,.114,gold,.01,pi/4)
 for m,r,t in [(wood,2.31,.42),(brass,1.97,.062),(gold,1.91,.033)]:
  ring(0,1.08,1.99,r,t,m,True)
 for i in range(2):
  x=d*(1.74+.27*i);z=.72+.36*i
  cyl(x,-.08,z*.5,.142,z,brass)
  ring(x,-.08,z,.137,.03,gold)
  candle(x,-.08,z,.44)
  fire(x,-.08,z+.56,10,.18)
# House-neutral Meshy spoon on a damask banner
box(0,1.66,3.6,1.57,.08,3.46,red)
for d in (-1,1):
 box(d*.729,1.59,3.6,.032,.08,3.45,gold)
 box(d*.374,1.56,1.89,.034,.08,.762,gold,.014,pi/2)
ring(0,1.4,2.84,.63,.042,gold,True)
ring(0,1.39,2.84,.57,.016,brass,True)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.import_scene.gltf(filepath=str(Path(__file__).parent/'golden-spoon.glb'))
relic=next(o for o in bpy.context.selected_objects if o.type=='MESH')
relic.data.transform(relic.matrix_world);relic.parent=None;relic.matrix_world.identity()
verts=relic.data.vertices
bounds=[(min(v.co[k] for v in verts),max(v.co[k] for v in verts)) for k in range(3)]
i,j,k=sorted(range(3),key=lambda a:bounds[a][0]-bounds[a][1])
centre=Vector(tuple((lo+hi)/2 for lo,hi in bounds))
for v in verts:
 a=v.co-centre
 v.co=Vector((a[j],a[k],-a[i]))*1.49/(bounds[i][1]-bounds[i][0])
relic.data.update();relic.data.materials.clear();relic.data.materials.append(gold)
relic.location=(0,1.29,2.84)
relic.rotation_mode='XYZ';relic.rotation_euler=(0,.58,0)
for n in range(15):box(0,n*.52-4.45,-.11,14,.515,.23,oak)
for z,r,h,m in [(.095,1.7,.18,oak),(.197,1.66,.055,gold),(.26,1.59,.1,ink),(.33,1.59,.045,brass),(.368,1.52,.034,red)]:
 cyl(0,-.12,z,r,h,m,72)
ring(0,-.12,.39,1.36,.018,gold)
for n in range(44):
 a=n*pi/22
 ball(cos(a)*1.59,sin(a)*1.59-.12,.26,.033,.033,.033,gold)
bpy.ops.object.camera_add(location=(0,-9.3,3.74))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=24.375
cam.rotation_euler=(Vector((0,0,1.71))-cam.location).to_track_quat('-Z','Y').to_euler()
area(1.6,-3,4.8,(0,0,2),3.6,330,(.41,.6,1))
area(-2,-3,4.2,(0,0,2),3.6,220,(1,.61,.32))
for active in (False,True):
 if active:
  area(0,-1,5,(0,-.2,.2),1.8,800,(1,.63,.34))
  fire(0,1,1.35,170,1.15,(1,.41,.085))
 sc.render.filepath=str(out/('claimed.png' if active else 'vacant.png'))
 bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Company.blend'))
