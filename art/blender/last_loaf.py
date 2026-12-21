"""Mabel sets a saucer for the visitor after the last wave."""
from pathlib import Path
src=Path(__file__).with_name('embers.py').read_text('utf8')
exec(compile(src[:src.index('for k in range(5):')],'baker-scene','exec'))
# Longer board, enough room for the four defenders and a visitor.
for j in range(6):box(.6,-2.52-.32*j,.29,8,.315,.17,wood if j%2 else oak,.029)
for i in [-1,1]:
 x=1.31+2.62*i
 for k in range(7):cyl(x,-1.36,.412+.086*k,.572,.079,cream)
 for k in range(5):
  a=k*pi*.4
  ball(x+.31*cos(a),-1.42+.27*sin(a),1.01,.199,.19,.126,pastry)
  ball(x+.31*cos(a),-1.42+.27*sin(a),1.105,.123,.11,.039,honey)
 for k in range(3):candle(x-i*.32*k,-2.46,.41,.89+.23*k,.083)
 fire(x-i*.25,-2.39,1.53,49)
# A gilded plate and separate crumbs for the bird. Low profile for the feet.
cyl(1.99,-3.59,.396,.362,.041,cream)
ring(1.99,-3.59,.425,.352,.014,gold)
ball(1.95,-3.59,.446,.281,.258,.048,honey)
for i in range(11):ball(2.18+.39*random.random(),-3.39-.42*random.random(),.418,.035,.039,.036,pastry)
area(1.6,1.6,4.2,(1,-1,.1),3.3,290,(.38,.58,1))
area(4.3,-3.6,3.6,(2.4,0,1),3,98,(1,.61,.31))
area(-1,-3.2,4,(1,-1,.5),3,63,(1,.72,.48))
sc.render.resolution_x=1440;sc.render.resolution_y=1080
bpy.ops.object.camera_add(location=(.9,-8,3.1))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=40
cam.rotation_euler=(Vector((1.33,-2,1.17))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=5.53;cam.data.dof.aperture_fstop=.16
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'saucer.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Last loaf.blend'))
bpy.ops.render.render(write_still=True)
