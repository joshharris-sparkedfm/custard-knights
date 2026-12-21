"""The winter loaf and the bakery step. Run in Blender with -- winter or -- step."""
from pathlib import Path
src=(Path(__file__).parent/'vespers.py').read_text(encoding='utf-8-sig')
exec(src[:src.index('for i in range(-6,9):')])
winter='winter' in sys.argv
name='winter' if winter else 'step'
sc.render.resolution_x=1600
sc.render.resolution_y=896
sc.render.threads=8
sc.cycles.samples=5 if draft else 18
sc.world.color=(.105,.17,.36)
snow=mat('Winter frost','d4eaff',0,.6)
pine=mat('Fir','124a4c')
teal=mat('Bridge paint','16616a',.18)
crust=mat('Warm bun','dd8532')
mortar=mat('Hearth','453149')
cedar=[mat('Plank '+str(i),x) for i,x in enumerate(['70382d','733427','873a22','783134'])]
sky=mat('Moonlit sky','304584',0,.9,.7)
def lamp(x,y,z):
 box(x,y,z,.36,.36,.62,flame)
 for a in [-1,1]:
  for b in [-1,1]:box(x+.176*a,y+.176*b,z,.037,.037,.66,brass)
  box(x,y,z+a*.34,.49,.49,.075,gold)
 bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.46,radius2=.086,depth=.32,location=(x,y,z+.526),rotation=(0,0,pi/4))
 finish(ink,.02)
 ball(x,y,z+.725,.104,.104,.119,gold)
 fire(x,y-.31,z,70,.42)
def neighbourhood():
 box(0,25,6,62,1,24,sky)
 ball(-1.3,19,4.85,1.72,.1,1.72,mat('Pearl','ffe9b0',0,.7,2.4))
 for i in range(15):
  x=(i-7)*1.16;y=11+random.random()*4;h=random.uniform(1.16,3.03)
  cyl(x,y,h*.5,.76,h,random.choice([stone,navy,teal]),12)
  for k in range(3):
   box(x+(k-1)*.35,y-.738,h-.55,.157,.059,.37,random.choice([amber,flame,navy]))
  for dz,scale,m in [(0,1,ink),(.095,.904,snow if winter else navy)]:
   bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.978*scale,radius2=.038,depth=1.53,location=(x,y,h+.75+dz))
   finish(m,.016)
  ball(x,y,h+1.69,.105,.105,.105,gold)
 for i in range(17):
  x=random.uniform(-10,10);y=random.uniform(6,9);h=random.uniform(.65,2.14)
  for j in range(3):
   bpy.ops.mesh.primitive_cone_add(vertices=9,radius1=.53-j*.107,radius2=0,depth=h*.75,location=(x,y,h*(.27+.264*j)))
   finish(pine if j<2 or not winter else snow,.023)
if winter:
 neighbourhood()
 for i in range(-9,10):
  x=i*.659
  box(x,0,-.11,.654,6,.22,random.choice(cedar),.014)
  for y in [-1.23,1.44]:
   for s in [-1,1]:cyl(x+s*.185,y,.004,.027,.012,brass,10)
 box(0,2.12,.642,13,.184,1.38,teal)
 box(0,2,1.408,13,.42,.16,wood)
 box(0,2,1.502,13,.403,.054,snow)
 for i in range(-4,5):
  x=i*1.32
  box(x,1.955,.672,.107,.16,1.37,brass)
  box(x+.66,1.948,.67,.064,.08,1.74,brass,.008,(-1)**i*.87)
  ball(x,1.73,1.037,.086,.07,.086,gold)
  for j in range(3):
   dx=random.uniform(-.54,.54)
   ball(x+dx,1.704,.027,random.uniform(.23,.72),.309,random.uniform(.09,.229),snow)
 for x in [-4.27,4.27]:
  box(x,1.61,1.043,.42,.42,2.128,oak)
  for z in [.26,1.83,2.06]:box(x,1.61,z,.5,.5,.08,gold)
  lamp(x,1.61,2.5)
else:
 neighbourhood()
 for j in range(-4,4):
  for i in range(-5,6):
   box(i*1.35+(j%2)*.675,j*.734,-.117,1.339,.729,.233,random.choice(tiles),.023)
 box(-2.8,2.72,2.9,12.12,.64,6.1,mortar)
 for i in range(-8,4):
  for j in range(7):
   x=i*1.034+(j%2)*.44
   if abs(x+.81)>1.71 and x<3.3:box(x,2.37,.328+j*.666,1.01,.28,.647,random.choice([stone,oak,wood]),.034)
 for j in range(9):
  x=-2.25+j*.36
  box(x,2.156,1.887,.357,.27,3.81,cedar[j%4],.015)
  for z in [.51,2.87]:
   ball(x,1.884,z,.043,.038,.043,gold)
 for z in [.51,2.87]:box(-.81,1.959,z,3.22,.11,.16,ink)
 for x in [-2.56,.94]:
  box(x,2,1.974,.301,.51,4.12,oak)
  box(x,1.71,1.97,.038,.026,3.95,gold)
  lamp(x,1.43,2.408)
 for j in range(3):
  box(-.81,1.85,3.56+j*.27,3.756,.409,.248,red if j!=1 else cream)
 ring(.367,1.768,1.51,.161,.039,gold,True)
 ball(.367,1.798,1.697,.081,.151,.087,gold)
 for x in [-3.931,2.319]:
  box(x,2,2.354,1.991,.33,2.19,amber)
  for i in [-1,0,1]:
   box(x+.984*i,1.795,2.349,.094,.099,2.355,oak)
   box(x,1.79,2.354+1.086*i,2.06,.093,.102,oak)
  box(x,1.649,1.212,2.27,.864,.182,wood)
  for j in [-1,0,1]:
   ball(x+j*.599,1.583,1.464,.31,.27,.217,crust)
   for k in [-1,1]:ball(x+j*.599+k*.093,1.426,1.601,.023,.106,.059,cream)
  area(x,1.42,2.35,(x,0,0),1.8,108,(1,.396,.091))
 box(-.81,1.5,.071,3.82,1.096,.161,stone,.048)
 box(-.81,2.097,.186,3.19,.062,.067,flame)
 fire(-.81,1.66,.26,24,.42)
 for j in range(5):
  box(4.2+j*.81,3.5,.64,.131,.205,1.31,wood)
 box(5.6,3.5,1.26,4.09,.21,.16,oak)
area(0,-2,5,(0,.7,0),5.5,375,(.42,.56,1))
area(0,2.86,4.48,(0,0,1),5.6,548,(.43,.61,1))
area(-3.2,-3,3.86,(0,0,1.74),3.4,285,(1,.52,.26))
bpy.ops.object.camera_add(location=(0,-9.2,3.02))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=39
focus=Vector((0,-.39,1.549))
cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(focus-cam.location).length;cam.data.dof.aperture_fstop=.23
sc.render.filepath=str(out/(name+'.png'))
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
