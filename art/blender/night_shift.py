"""Bakehouse after dark. The room and laid table share a camera.
Render with blender -b -P art/blender/night_shift.py"""
from pathlib import Path
src=(Path(__file__).parent/'vespers.py').read_text(encoding='utf-8-sig')
exec(src[:src.index('for i in range(-6,9):')])
sc.render.resolution_x=1920;sc.render.resolution_y=1080
sc.cycles.samples=18
sc.render.threads=9
clay=mat('Old brick','8e4844')
lime=mat('Plaster','eba463')
soot=mat('Char','160f1c')
copper=mat('Copper','bd5623',.79,.26)
indigo=mat('Table linen','134259')
flour=mat('Flour','ffdea1')
def loaf(x,y,z,s=1):
 ball(x,y,z,.38*s,.246*s,.233*s,pastry)
 for i in range(-1,2):
  a=ball(x+.132*i*s,y-.045*s,z+(.214-.017*abs(i))*s,.03*s,.104*s,.014*s,flour)
  a.rotation_euler=(.29,.19*i,-.39)
def oven():
 # Stone bread oven recessed in brick, behind the players.
 box(0,5,2,5.25,1.7,6,oak,.17)
 for j in range(10):
  for k in range(9):
   x=(k-4)*.64+.32*(j%2)
   if abs(x)<2.6:box(x,4.12,.22+.44*j,.633,.22,.417,clay if (j+k)%4 else wood,.041)
 for z,w,m in [(.38,5.2,oak),(.69,5.4,stone),(3.75,5.58,wood),(3.92,5.31,oak)]:
  box(0,3.89,z,w,.64,.19,m)
 for m,r,y in [(brass,1.86,3.87),(brass,1.57,3.76),(soot,1.44,3.69)]:
  cyl(0,y,1.44,r,.14,m,72).rotation_euler.x=pi/2
  box(0,y,1.06,2*r,.16,.84,m)
 for i in range(19):
  a=i*pi/18
  box(1.855*cos(a),3.68,1.44+1.855*sin(a),.556,.48,.614,wood if i%4==0 else clay,.053,-a)
 for sign in (-1,1):
  for j in range(2):box(sign*1.855,3.68,.62+.4*j,.55,.48,.37,clay,.041)
 box(0,3.28,.29,4.38,.62,.63,clay,.056)
 box(0,3.22,.585,4.46,.76,.128,wood,.03)
 box(0,3.17,.48,4.36,.79,.063,brass)
 for i in range(13):
  x=.2*(i-6)
  h=random.uniform(.22,.62)*(1.2-abs(x)*.42)
  ball(x,3.52,.86+h*.5,.15,.06,h,amber).rotation_euler.y=.19*sin(i)
  ball(x,3.43,.86+h*.38,.1,.068,h*.67,flame)
 for j in range(2):
  for k in range(4):
   x=.65*(k-1.5)
   cyl(x,3.29,.81+j*.212,.142,.66,oak if j else soot).rotation_euler=(0,1.57,.22*cos(k))
 for i in range(3):
  fire((i-1)*.73,3.06,1.23,76,.36)
 for x in [-1.94,-1.61,-1.26,1.26,1.61,1.94]:
  h=random.uniform(.19,.52)
  candle(x,3.84,4,h)
  fire(x,3.76,4.11+h,8,.13)
 crest(0,3.28,3.32,.86)
for j in range(8):
 for i in range(-5,6):
  box(i*1.295+j%2*.45,4-j*1.23,-.099,1.281,1.212,.19,random.choice(tiles),.02)
box(0,5.72,2.54,20,.3,8,oak)
oven()
for sign in (-1,1):
 # Bread shelves and coloured leaded windows.
 for j in range(3):
  x=(3.31+j*1.25)*sign
  for i in range(9):
   box(x,5.34,.79+i*.69,1.19,.13,.64,glass[(j+i)%3])
   for d in (-1,1):box(x+d*.294,5.19,.79+i*.69,.044,.05,.86,brass,.004,d*.74)
  box(x,5.12,3.04,.049,.08,6,oak)
  for z in (1.02,1.78,2.49):
   y=4.16
   box(x,y,z,1.25,.86,.112,wood)
   box(x,y-.45,z,1.25,.056,.038,brass)
   for i in (-1,1):
    if z>2 and j==0:
     cyl(x+i*.26,y,z+.21,.152,.3,copper)
     ring(x+i*.26,y,z+.365,.146,.027,gold)
    else:loaf(x+i*.29,y-.1,z+.21,.71)
 for x in [2.8*sign,5.15*sign,5.81*sign]:
  box(x,3.73,2.99,.31,.56,6,wood)
  for z in [.48,2.87,3.14,4.83]:
   box(x,3.72,z,.37,.63,.082,brass)
  box(x,3.51,3.01,.16,.18,.16,gold,.01,pi/4)
 x=4.89*sign
 box(x,2.66,1,1.88,.92,2,oak,.054)
 box(x,2.61,1.99,2.12,1.22,.149,wood)
 for i in range(5):
  h=.24+random.random()*.79
  candle(x+(i-2)*.345,2.68+.21*sin(i*7),2.084,h)
  fire(x+(i-2)*.345,2.31,2.19+h,19,.16)
 for i in range(3):
  x=sign*(3.22+i*.67)
  z=4.27-.23*cos(i*7)
  box(x,3.32,z+.69,.084,.067,1.28,oak)
  cyl(x,3.32,z,.296,.154,copper).rotation_euler.x=pi/2
  ring(x,3.22,z,.264,.023,gold,True)
area(0,-1,4,(0,2,1),6,295,(1,.61,.4))
area(0,3.35,4.29,(0,0,0),3.79,358,(1,.43,.16))
for s in [-1,1]:area(s*4.43,4.93,3.42,(s,0,.32),2.5,290,(.22,.46,1))
bpy.ops.object.camera_add(location=(0,-9.2,3.19))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=40
focus=Vector((0,0,1.51))
cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(focus-cam.location).length;cam.data.dof.aperture_fstop=.151
sc.render.filepath=str(out/'night-shift.png')
bpy.ops.render.render(write_still=True)
# A separate camera-visible foreground. Seat the guest behind his plate.
for o in sc.objects:
 if o.type=='MESH':o.visible_camera=False
sc.render.film_transparent=True
sc.render.image_settings.color_mode='RGBA'
box(0,-1.83,.27,9.5,1.72,.94,oak,.04)
box(0,-2.698,.592,9.5,.033,.033,gold)
area(0,-4.41,1.36,(0,-2.68,.45),3.42,56,(1,.51,.28))
box(0,-1.83,.793,9.55,1.76,.118,indigo)
for x in [-2.06,0,2.06]:
 box(x,-1.83,.856,1.19,1.79,.015,red)
 for sign in [-1,1]:
  box(x+sign*.557,-1.83,.868,.024,1.79,.014,gold)
 for z,r,h,m in [(.9,.756,.06,brass),(.955,.729,.073,cream),(.996,.61,.025,gold),(1.014,.58,.021,cream)]:
  cyl(x,-1.76,z,r,h,m,64)
 if x:
  loaf(x,-1.76,1.24,.93)
  for s in [-1,1]:ball(x+s*.38,-1.9,1.13,.109,.109,.11,jam)
 for i in range(22):
  a=random.random()*2*pi; r=random.uniform(.24,.81)
  ball(x+r*sin(a),-1.76+r*cos(a),1.028 if r<.61 else .993 if r<.74 else .889,.023,.021,.025,pastry)
for sign in [-1,1]:
 for j in range(2):
  x=sign*(3+j*.32)
  candle(x,-1.43, .866,.65+j*.32)
  fire(x,-1.5,1.63+j*.32,17,.25)
cam.data.dof.aperture_fstop=.45
sc.render.filepath=str(out/'supper-table.png')
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'night-shift.blend'))
