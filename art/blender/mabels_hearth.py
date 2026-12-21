"""Bake four states of Mabel's guild oven. Each row ends with a hit frame.
blender -b -t 6 -P art/blender/mabels_hearth.py
ffmpeg -i build/chapel/hearth.png -c:v libwebp -quality 96 game/hearth.webp
"""
from pathlib import Path
src=Path(__file__).with_name('oven_workshop.py').read_text(encoding='utf-8')
exec(compile(src[:src.index('def carriage')].replace('i%8-3.5','i%4-1.5').replace('3.5-i//8','1.5-i//4'),'oven_workshop.py','exec'))
import sys
cell=6.5
sc.cycles.samples=4 if draft else 19
sc.render.threads=6
sc.render.resolution_x=sc.render.resolution_y=(192 if draft else 384)*4
sc.world.color=(.17,.16,.32)
sc.cycles.use_denoising=True
clay=[mat('Firebrick '+str(i),col) for i,col in enumerate(['a63e24','cd6230','8f3121','d6834c','aa4727'])]
rubble=mat('Cinder','4d3842')
soot=mat('Burned','201422')
kiln=mat('Deep blue glaze','18515c',.36,.33)
mortar=mat('Warm mortar','5d2831')
limestone=mat('Arch stones','f2ba72',.21,.43)
crust=mat('Bake','e99a32')
cut=mat('Flour','ffdb87')
glow=mat('Hearth light','ff550b',0,.27,2.8)
def part(stage):
 broken=stage>=2
 dark=stage==3
 rng=random.Random(804)
 def chipped():return rubble if dark else rng.choice(clay)
 box(0,0,.12,4.03,2.57,.24,ink,.09)
 box(0,0,.26,3.97,2.5,.12,brass,.04)
 for i in range(7):box((i-3)*.56,0,.36,.544,2.48,.17,stone if dark else tile,.021)
 box(0,.04,1.12,2.92,1.78,1.54,soot if dark else mortar,.18)
 for side in [-1,1]:
  for j in range(5):
   x=side*(1.31+.04*(j%2))
   brokenHere=side==1 and stage and j>=5-stage
   if brokenHere:
    o=box(1.85+(j%2)*.33,-.87+(j%2)*.4,.19+(4-j)*.27,.46,.4,.29,chipped(),.048,.29*(j-3))
    o.rotation_euler.z=.47*j
   else:box(x,-.055,.599+.31*j,.53,2.04,.304,chipped(),.046)
  for j in range(2):box(.899*side,-1.021,.615+j*.376,.356,.36,.367,rubble if dark else limestone,.043)
 box(0,-.94,1.03,1.692,.15,1.39,soot,.07)
 rod(0,-.96,1.132,.795,.19,soot)
 for j in range(11):
  a=pi*(j+.5)/11
  if broken and j==3:continue
  m=(rubble if j%2 else tile) if dark else (gold if j==5 else limestone if j%2 else clay[3])
  box(.91*cos(a),-1.046,1.151+.902*sin(a),.38 if j==5 else .329,.43 if j==5 else .358,.255,m,.024,-a)
 box(0,-1.194,.48,1.678,.435,.155,iron,.043)
 for i in range(-2,3):
  box(.265*i,-1.32,.627,.046,.07,.312,ink,.013)
  ball(.265*i,-1.32,.791,.061,.061,.061,brass)
 box(0,-1.324,.681,1.347,.067,.065,brass,.014)
 box(0,.03,2,3.27,2.15,.24,iron if dark else blue,.097)
 box(0,.042,2.138,3.33,2.167,.121,brass if broken else gold,.052)
 ball(0,.1,2.14,1.59,1.023,.95,rubble if dark else kiln)
 for i in range(7):
  a=pi*(i+.5)/7
  if broken and i in [1,2]:continue
  ball(1.52*cos(a),.09-.963*sin(a),2.374,.087,.094,.087,brass if broken else gold)
 if not dark:
  rod(0,-.851,2.466,.371,.178,gold)
  rod(0,-.942,2.466,.301,.124,rose)
  crest(0,-1.051,2.48,.49)
 for i in range(3 if broken else 5):
  x=.91+(i*.064 if stage>0 else 0)
  cyl(x,.31,2.72+i*.218,.344,.215,chipped(),16)
  if i%2==0:cyl(x,.31,2.78+i*.218,.367,.072,iron,16)
 if not broken:
  cyl(x,.31,3.775,.465,.211,brass)
  cyl(x,.31,3.891,.354,.043,ink)
  ring(x,.31,3.896,.395,.064,gold)
 if not broken:
  for j in range(2):
   o=ball(-1.58+j*.26,-1.136,.596,.225,.283,.157,crust)
   o.rotation_euler.z=.48
   for k in range(2):ball(-1.58+j*.26,-1.198+k*.099,.744,.113,.018,.014,cut)
 for j in range(3):
  rod(1.574+j%2*.249,-1.073,.573+(j//2)*.243,.14,.612,oak)
  rod(1.574+j%2*.249,-1.379,.573+(j//2)*.243,.116,.023,pine)

def coals(stage,beat):
 fuel=[1,.7,.33,0][stage]
 for i in range(6):
  x=-.544+i*.218
  ball(x,-1.103,.645,.158,.116,.082,rubble if not fuel else glow)
  if not fuel:continue
  h=(.427+.169*sin(i*7.61+beat*2.17)+.12*(i in (2,3)))*fuel*(1.35 if beat==3 else 1)
  o=ball(x,-1.117,.667+h*.659,.162,.13,h,glow if stage==2 else spark)
  o.rotation_euler.y=.205*cos(beat*3.1+i*1.73)
  if stage<2:ball(x,-1.206,.676+h*.525,.071,.066,h*.579,white)
 if fuel:fire(0,-1.395,1.034,39*fuel*(2 if beat==3 else 1),.44)
for stage in range(4):
 shell=module('Bakehouse '+str(stage),lambda:part(stage))
 for beat in range(4):
  place(shell,stage*4+beat)
  place(module('Coals',lambda:coals(stage,beat)),stage*4+beat)
def sun(pos,colour,power):
 bpy.ops.object.light_add(type='SUN',location=pos)
 o=bpy.context.object;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 o.data.energy=power;o.data.angle=.39;o.data.color=colour
sun((-5,-7,9),(1,.715,.46),3.52)
sun((5,3,5),(.48,.69,1),3.11)
area(-12,-21,22,(0,0,1),23,6900,(1,.74,.5))
area(18,-7,12,(0,0,1),17,4900,(.43,.69,1))
bpy.ops.object.camera_add(location=(0,-rise*90,1+pitch*90))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=cell*4;cam.data.clip_end=200
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/('hearth-test.png' if draft else 'hearth.png'))
if not draft:bpy.ops.wm.save_as_mainfile(filepath=str(out/'MabelsHearth.blend'))
bpy.ops.render.render(write_still=True)
