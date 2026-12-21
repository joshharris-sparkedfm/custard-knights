"""Repeatable cast plates for arena interactables and the original Meshy Spoon."""
from pathlib import Path
base_dir=Path(__file__).resolve().parent
court=(base_dir/'court.py').read_text('utf-8-sig')
exec(court[:court.index('for i,wall,roof')])
film=(base_dir/'seventh_film.py').read_text('utf-8-sig')
exec(film[film.index("actor(0,'The Golden Spoon'"):film.index("actor(0,'Kings table'")])
p.location=(-2,0,2)
p.rotation_euler=(0,0,0)
for j in range(1,4):
 actor(j,['','Armoury','Warp','Spring'][j],1.05,0)
 block((0,0,-.14),(1.59,1.59,.26),'slate')
 block((0,0,.142),(1.48,1.48,.171),'gold' if j==1 else 'rice')
 block((0,0,.334),(1.27,1.27,.096),['','mail','slate','jade'][j])
 if j==1:
  for x in [-1,1]:
   for y in [-1,1]:block((x,y,.436),(.119,.119,.066),'gold')
  block((0,0,.514),(.59,.59,.082),'gold').rotation_euler.z=pi/4
  block((0,0,.604),(.368,.368,.073),'port').rotation_euler.z=pi/4
 if j==2:
  for i in range(6):
   a=i*pi/3
   block((.902*sin(a),.902*cos(a),.526),(.302,.177,.131),'jade').rotation_euler.z=-a
  bead((0,0,.616),(.577,.577,.578),'rice')
 if j==3:
  for i in [-1,1]:
   block((i*.391,.167,.547),(.157,.712,.098),'cream').rotation_euler.z=i*.74
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=8
sc.render.resolution_x=1024
sc.render.resolution_y=1024
sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'inlays.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/lantern/inlays.blend'))
bpy.ops.render.render(write_still=True)
