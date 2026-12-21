"""A continuous 5-cell village skyline, fountain, hedgerow and hazard plate per province."""
from pathlib import Path
from math import sin, cos, pi
base_dir=Path(__file__).resolve().parent
kit=(base_dir/'lantern.py').read_text('utf-8-sig')
exec(kit[:kit.index('for j,(wall,cap,cloth)')])
harvest=(base_dir/'harvest.py').read_text('utf-8-sig')
def place(name,x,y,tilt=.16,yaw=0):
 actor(0,name,tilt,yaw)
 p.location=(x,0,y)
for j,(wall,roof,trim,leaf) in enumerate([('stone','port','gold','leaf'),('reed','jade','oat','moss'),('slate','clay','gold','iris'),('glaze','iris','cream','glaze'),('oat','clay','port','pine'),('iron','plum','clay','rose')]):
 z=10-4*j
 place('Market street',-6,z,.086)
 for i in range(11):
  x=(i-5)*1.725
  h=[.9,1.5,1.1,1.23,1.81,.85][(3*i+i//3+j)%6]
  block((x,.34,-1.83+h/2),(.874,.57,h/2),wall)
  for k in range(3):block((x,.26,-1.85+h+k*.21),(.957-k*.113,.761-k*.17,.144),roof if k!=1 else trim)
  for a in [-.466,0,.466]:light(x+a,-.25,h-2.37)
  if (i+j)%2:
   block((x+.423,.215,h-1.453),(.132,.14,.42),'plum')
   block((x+.423,.215,h-1.02),(.187,.18,.077),trim)
  else:
   ring((x,-.314,h-1.516),.264,.214,trim,side=True)
   ring((x,-.454,h-1.516),.156,.073,'custard',side=True)
 for s in [-1,1]:
  x=6.24*s
  ring((x,-.54,-.76),.844,2.01,wall)
  for h in [-.998,.139]:ring((x,-.54,h),.905,.178,trim)
  ring((x,-.54,.868),1.087,1.327,roof,.051)
  bead((x,-.54,1.52),(.134,)*3,'gold')
  for a in [-.33,.33]:light(x+a,-1.31,-.566)
 place('Meshy guild entrance',-6,z-.052,.07)
 guild(wall,roof)
 place('Market bell',-6,z-.312,.018)
 p.scale=(.284,)*3
 p.location.y=-2
 bpy.ops.object.select_all(action='DESELECT')
 exec(harvest[harvest.index('bpy.ops.import_scene.gltf'):harvest.index('tile(1,')])
 z=10-4*j # bell material assignment also uses z
 place('Town spring',6,z,.851)
 for h,r,a,m in [(-.67,1.584,.314,'plum'),(-.45,1.692,.145,trim),(-.23,1.483,.464,wall),(.033,1.679,.178,trim),(.138,1.41,.068,'jade'),(.195,1.252,.06,'glaze'),(.23,1.116,.031,'jade')]:
  ring((0,0,h),r,a,m)
 for k in range(12):
  a=k*pi/6
  bead((1.539*sin(a),1.539*cos(a),.158),(.075,)*3,'cream')
 ring((0,0,.584),.243,.744,wall)
 ring((0,0,.958),.44,.142,trim)
 bead((0,0,1.226),(.29,)*3,'gold')
 for s in [-1,1]:
  for k in range(6):
   bead((s*(.29+.106*k),0,.33+.566*(1-(k/5)**2)),(.094,.114,.118),'glaze',.006)
 place('Orchard plot',10,z,.544)
 block((0,.11,-.43),(1.62,1.24,.575),'pine' if j in [0,1,4] else wall)
 for k in range(9):
  x=k%3-1;y=k//3-1
  bead((x*1.022,y*.739,.176+.14*sin(k)),(.774,.682,.692),leaf if k%3 else 'reed')
  if k%2==0:bead((x*1.022,y*.739-.385,.727),(.20,)*3,'cream' if j in [1,3] else 'gold')
 place('Spring plate',14,z,1.352)
 block((0,0,-.176),(1.717,1.717,.216),'plum')
 block((0,0,.05),(1.588,1.588,.12),'iron')
 for x in [-.82,.82]:
  for y in [-.82,.82]:
   ring((x,y,.212),.397,.093,trim)
   ring((x,y,.282),.321,.07,'plum')
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=32
sc.render.resolution_x=2048
sc.render.resolution_y=1536
sc.render.resolution_percentage=100
sc.eevee.taa_render_samples=12
sc.render.filepath=str(base_dir.parents[1]/'game/vale.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/vale/vale.blend'))
bpy.ops.render.render(write_still=True)
