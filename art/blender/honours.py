"""Live actors step onto the upper gallery rostrum after the match."""
from pathlib import Path
base=(Path(__file__).parent/'company.py').read_text(encoding='utf-8-sig')
exec(base[:base.index('for z,r,h,m in [(.095')])
sc.render.resolution_x=1280;sc.render.resolution_y=960;sc.cycles.samples=18
# Relocate the spoon into the carved lintel and hang matching ribbons.
for x in [-1,1]:
 for j in range(3):
  w=.43-j*.04
  box(x*(2.87+j*.27),.56,3.7,.39,.17,3.8,rose if j==1 else red,.035)
  for z in [1.82,1.91,4.66]:box(x*(2.87+j*.27),.46,z,.38,.07,.032,gold)
 for z in [2.54,3.96]:crest(x*3.05,.29,z,.66)
# Gilded oak spiral, with each leaf angled towards the centre.
leaf=mat('Amber leaf','ffb34b',.58,.38)
for x in (-1,1):
 for j in range(18):
  a=.053+j*.134
  xx=x*1.66*cos(a-.85);zz=2.19+1.66*sin(a-.85)
  for sign in (-1,1):
   obj=ball(xx+x*.13*sign*cos(a-.85),.27,zz+.13*sign*sin(a-.85),.096,.04,.214,gold if sign==1 else leaf)
   obj.rotation_euler.y=x*(.85-a+sign*.7)
  ball(xx,.25,zz,.04,.041,.041,amber)
for z,r,h,m in [(.095,2.31,.18,oak),(.197,2.27,.055,gold),(.26,2.19,.1,ink),(.33,2.19,.045,brass),(.368,2.15,.034,red)]:
 cyl(0,-.38,z,r,h,m,96)
for r in (2.055,1.99,1.79):ring(0,-.38,.39,r,.012,gold)
for n in range(60):
 a=n*pi/30
 ball(cos(a)*2.19,sin(a)*2.19-.38,.26,.033,.033,.033,gold)
 box(cos(a)*1.89,sin(a)*1.89-.38,.39,.055,.055,.011,gold,.003).rotation_euler.z=a+.785
for x in [-1,1]:
 for j in range(4):
  xx=x*(2.31+.18*j);y=-1.01-j*.34;z=.5+.24*(j%3)
  cyl(xx,y,.17,.31,.32,oak)
  cyl(xx,y,.34,.32,.062,gold)
  candle(xx,y,.38,z,.103);fire(xx,y,.47+z,15,.24)
for j in range(54):
 x=random.uniform(-3.5,3.5)
 if abs(x)<1.14:continue
 r=random.uniform(.005,.017)
 ball(x,random.uniform(-.9,.6),random.uniform(.52,4.3),r,r,r,amber)
bpy.ops.object.camera_add(location=(0,-9.5,3.46))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=51
cam.rotation_euler=(Vector((0,-.38,1.78))-cam.location).to_track_quat('-Z','Y').to_euler()
area(1.6,-3,4.8,(0,0,2),3.6,380,(.27,.5,1))
area(-2,-3,4.2,(0,0,2),3.6,120,(.72,.54,.61))
for active in (False,True):
 if active:
  area(0,-1,5,(0,-.22,.2),1.95,650,(1,.6,.29))
  fire(0,1,1.35,135,1.15,(1,.38,.052))
  area(-2,-3,4.2,(0,0,2),3.6,180,(1,.56,.26))
 sc.render.filepath=str(out/('laurels.png' if active else 'vigil.png'))
 bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Honours.blend'))
