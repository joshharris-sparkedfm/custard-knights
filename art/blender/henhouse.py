"""Render eight hinged hatch poses for the Oven Watch side wall."""
from pathlib import Path
src=Path(__file__).with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
sc.cycles.samples=15;sc.render.threads=9;sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=384
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
out=root/'build/chapel/hatches'
out.mkdir(exist_ok=True)
copper=mat('Chocolate copper','c36c40',.6,.31)
cool=mat('Frost light','5babf7',.05,.24,2)
black=mat('Tunnel','0b132b',0,.8,.18)
brick=mat('Fired clay','94362a')
pine=mat('Fir','c57139')
def pin(x,y,z,r,d,m):cyl(x,y,z,r,d,m).rotation_euler.x=pi/2
# Recess, ramp, blue light leak and worn threshold.
box(0,.36,1.07,2.74,.74,2.16,oak,.08)
box(0,-.022,1.06,2.02,.07,2.09,black)
for side in [-1,1]:
 box(.955*side,-.063,1,.07,.072,1.96,cool)
 for k in range(5):
  box(side*1.2,-.088,.24+k*.41,.435,.57,.404,[brick,wood,oak][k%3],.04)
 for h in [.16,1.77,2.06]:box(side*1.2,-.101,h,.488,.631,.138,copper)
 box(side*1.203,-.39,1.08,.083,.093,2.1,gold)
for i in range(10):
 box((i-4.5)*.218,-.64,.074,.212,1.42,.103,pine if i%2 else wood)
box(0,-1.32,.086,2.3,.104,.156,brass)
box(0,-.17,.122,2.31,.22,.06,cool)
# Heavy plank doors. Pose by rotating about iron pintles.
hinges=[]
for side in [-1,1]:
 bpy.ops.object.empty_add(type='PLAIN_AXES',location=(side*.972,-.255,0))
 hinge=bpy.context.object;hinges.append(hinge)
 before=set(sc.objects)
 for k in range(4):
  box(side*(k+.5)*.242,-.165,1.079,.238,.134,1.878,[red,brick][k%2])
 for z in [.341,1.844]:
  box(side*.493,-.253,z,.99,.093,.145,ink)
  for dx in [.123,.791]:pin(side*dx,-.307,z,.057,.05,gold)
  cyl(side*.957,-.271,z,.081,.28,brass)
 box(side*.498,-.248,1.079,.129,.082,1.55,copper,.016,-side*.518)
 pin(side*.121,-.283,1.03,.103,.117,gold)
 for ob in set(sc.objects)-before:
  ob.parent=hinge;ob.location-=hinge.location
box(0,0,2.186,2.967,1.37,.235,wood)
box(0,-.063,2.309,3.085,1.461,.066,gold)
for i in range(-5,6):
 for j in range(3):
  shingle=box(i*.278,.485-.511*j,2.641-.12*j,.271,.609,.12,navy if (i+j)%2 else tiles[1])
  shingle.rotation_euler.x=.221
box(0,.764,2.731,3.122,.12,.128,copper)
for i in [-1,1]:
 x=i*1.244
 box(x,-.581,1.723,.32,.273,.47,amber,.068)
 for z in [1.482,1.969]:cyl(x,-.581,z,.24,.101,ink,8)
 for dx in [-1,1]:box(x+.135*dx,-.715,1.723,.039,.039,.481,brass)
 fire(x,-.998,1.768,6,.28)
pin(0,-.742,2.183,.339,.116,ink);crest(0,-.839,2.187,.628)
area(2,-6,6,(0,0,1.14),5,632,(1,.62,.37))
area(-4,4,7,(0,0,1.14),4,706,(.39,.63,1))
fire(0,-.518,.362,3,.581,(.23,.49,1))
bpy.ops.object.camera_add(location=(7,-5.2,9.5))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=5.45
cam.rotation_euler=(Vector((0,-.282,1.19))-cam.location).to_track_quat('-Z','Y').to_euler()
for frame in range(8):
 for side,h in zip([-1,1],hinges):
  h.rotation_euler.z=side*1.82*frame/7
  h.keyframe_insert(data_path='rotation_euler',frame=frame)
sc.frame_start=0;sc.frame_end=7
sc.render.filepath=str(out/'hatch-')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Hatches.blend'))
bpy.ops.render.render(animation=True)
