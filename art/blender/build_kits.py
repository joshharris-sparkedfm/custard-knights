"""Three joinery kits plus a carved tally board for Mabel."""
from pathlib import Path
src=Path(__file__).with_name('oven_watch.py').read_text()
exec(compile(src[:src.index('for i,fn in enumerate')],'oven_watch.py','exec'))
sc.render.resolution_x=sc.render.resolution_y=1024
for i in range(3):
 x=-2+4*(i%2);y=(2-i//2*4)/.804
 ground(x,y,2.9,2.0)
 for j in [-1,0,1]:box(x,y+.58*j,.295,2.595,.565,.116,wood,.025)
 for s in [-1,1]:
  for t in [-1,1]:cyl(x+s*1.12,y+t*.72,.389,.085,.115,gold)
 if i==0:
  for j in range(3):
   box(x,y+.43*(j-1),.476,1.89,.405,.228,oak,.045)
   box(x-.84,y+.43*(j-1),.485,.171,.404,.248,brass,.02)
  for s in [-1,1]:box(x+s*.55,y,.598,.114,1.43,.112,gold,.018)
  box(x+.16,y,.711,1.49,.35,.173,ink).rotation_euler.z=.68
 elif i==1:
  cyl(x,y,.405,.785,.153,ink)
  cyl(x,y,.491,.692,.129,pastry)
  cyl(x,y,.565,.583,.106,jam)
  for u in [0,.54,1.13]:
   box(x,y,.638,1.27,.132,.097,cream).rotation_euler.z=u
  for s in [-1,1]:ball(x+.801*s,y+.381*s,.472,.216,.214,.173,rose)
 else:
  for j in [-1,1]:
   cyl(x-.76,y+j*.421,.491,.385,.243,ink)
   cyl(x-.76,y+j*.421,.626,.295,.074,gold)
   cyl(x-.76,y+j*.421,.681,.203,.062,wood)
  rod(x+.352,y,.806,.391,1.303,ink)
  for j in [-1,1]:rod(x+.352,y+j*.539,.806,.426,.159,gold)
  rod(x+.352,y-.683,.806,.249,.102,oak)
# Upright to the orthographic camera.
q=Vector((2,-2/.804,1))
def board(x,y,z,w,d,h,m,b):
 p=q+Vector((x,y*.595+z*.804,z*.595-y*.804))
 ob=box(*p,w,d,h,m,b)
 ob.rotation_euler.x=-.934
board(0,0,0,3.67,.173,1.42,brass,.1)
board(0,-.1,0,3.54,.147,1.34,oak,.084)
board(0,-.216,0,3.38,.132,1.224,ink,.05)
for s in [-1,1]:
 for t in [-1,1]:
  board(s*1.58,-.30,t*.493,.113,.135,.113,amber,.023)
 board(s*1.81,-.023,0,.147,.32,1.2,gold,.031)
area(-4,-7,11,(0,0,.5),6,1750,(1,.7,.39))
area(5,2,8,(0,0,1),5,1220,(.46,.66,1))
bpy.ops.object.camera_add(location=(0,-12,17.2))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=8
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'joinery.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Joinery.blend'))
bpy.ops.render.render(write_still=True)
