"""Cycles atlas for Oven Watch, viewed from the same elevated front as the cast."""
from pathlib import Path
src=Path(__file__).with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
sc.cycles.samples=12
sc.render.film_transparent=True
sc.render.resolution_x=1536;sc.render.resolution_y=1024
sc.render.resolution_percentage=100
out=root/'build/chapel'
sc.render.threads=8
brick=mat('Fired clay','b25733')
tile=mat('Glazed brick','625673')
sage=mat('Green enamel','246c67',.27)
ember=mat('Hot brick','f85916',0,.23,4)
def rod(x,y,z,r,l,m):cyl(x,y,z,r,l,m).rotation_euler.x=pi/2
def wheel(x,y,z):
 rod(x,y,z,.284,.16,ink);rod(x,y-.036,z,.236,.17,wood);rod(x,y-.1,z,.09,.19,gold)
 for angle in (0,pi/3,2*pi/3):box(x,y-.135,z,.45,.04,.04,brass,.01,angle)
def ground(x,y,w,d):
 box(x,y,.055,w,d,.11,ink,.05)
 box(x,y,.15,w*.93,d*.93,.16,brass,.035)
 box(x,y,.245,w*.94,d*.94,.08,oak,.035)
def oven(x,y):
 ground(x,y,2.72,1.78)
 for step in range(4):
  for i in [-1,0,1]:box(x+i*.81,y,.419+step*.31,.806,1.54,.302,random.choice([brick,wood]),.034)
 box(x,y,.945,1.3,1.69,1.31,ink,.21)
 box(x,y-.854,.85,1.06,.054,1.036,ember,.018)
 for side in [-1,1]:
  for j in range(2):box(x+.696*side,y-.849,.514+j*.34,.326,.19,.335,tile,.039)
 for i in range(9):
  a=i*pi/8
  box(x+.694*cos(a),y-.842,1+.573*sin(a),.34,.3,.234,tile,.025,-a)
 for i in range(7):
  ball(x-.39+i*.13,y-.914,.56,.136,.08,.18+.25*sin(i*.47),flame)
 for i in [-1,0,1]:box(x+i*.316,y-.994,.678,.05,.048,.52,ink)
 box(x,y-.966,.411,1.23,.19,.106,ink)
 box(x,y,1.58,2.643,1.76,.146,gold,.055)
 ball(x,y,1.59,1.22,.827,.598,sage)
 cyl(x+.675,y+.23,2.176,.253,.714,ink);cyl(x+.675,y+.23,2.469,.313,.151,brass)
 rod(x,y-.774,1.991,.238,.107,brass);crest(x,y-.846,1.99,.37)
 fire(x,y-1.2,.83,9,.51)
def wall(x,y):
 ground(x,y,2.86,.85)
 for i in range(-3,4):
  xx=x+i*.384
  h=1.345+.14*(i%2)+.18*(i==0)
  box(xx,y,h*.5+.25,.378,.54,h,wood,.055);box(xx,y,h+.264,.39,.57,.153,brass,.04)
 for z in [.58,1.287]:
  box(x,y-.312,z,2.76,.123,.18,ink)
  for i in range(-3,4):rod(x+i*.398,y-.39,z,.055,.081,gold)
 rod(x,y-.426,.959,.389,.127,red);crest(x,y-.55,.959,.688)
def trap(x,y):
 ground(x,y,2.44,1.88)
 cyl(x,y,.4,1,.274,brass)
 cyl(x,y,.58,.91,.29,pastry)
 ring(x,y,.742,.83,.13,cream)
 cyl(x,y,.745,.764,.132,jam)
 for i in range(-2,3):
  for s in [-1,1]:
   ob=box(x+i*.21,y+s*i*.21,.843,.113,1.57-.131*i*i,.057,honey)
   ob.rotation_euler.z=s*.7854
 for j in range(10):
  a=j*pi/5;ball(x+.84*cos(a),y+.84*sin(a),.873,.112,.112,.112,jam)
def cannon(x,y):
 ground(x,y,2.31,1.71)
 for side in [-1,1]:
  box(x+.51*side,y,.667,.22,1.34,.86,sage,.1)
  wheel(x+side*.723,y-.598,.501)
 for z,size,rad,m in [(1.23,1.53,.437,ink),(.698,.18,.489,brass),(1.55,.175,.451,brass),(1.972,.202,.494,gold),(2.082,.022,.393,ink),(2.1,.023,.286,honey)]:
  ob=cyl(x+.33*(z-1),y-.344*(z-1),z,rad,size,m);ob.rotation_euler=(.331,.329,0)
 ring(x,y,.414,.697,.065,gold)
def plot(x,y):
 ground(x,y,2.71,1.91)
 for j in [-1,0,1]:box(x,y+.53*j,.333,2.455,.501,.1,wood,.025)
 for s in [-1,1]:
  for t in [-1,1]:cyl(x+s*1.05,y+t*.602,.416,.083,.093,gold)
 for i in [-1,1]:box(x,y,.471,1.3,.235,.081,honey).rotation_euler.z=i*pi/4
def coop(x,y):
 for side in [-1,1]:wheel(x+side*.783,y-.58,.292)
 box(x,y,1.086,2.153,1.28,1.356,oak)
 for i in range(-4,5):box(x+i*.234,y-.651,1.094,.213,.13,1.31,wood)
 box(x,y-.789,.911,1.077,.16,1.039,ink,.08)
 for i in [-1,0,1]:box(x+.39*i,y-.91,.94,.067,.108,1.02,gold)
 for side in [-1,1]:
  box(x+.597*side,y,1.918,1.56,1.77,.178,red,.04,.63*side)
  box(x+.597*side,y-.901,1.918,1.56,.104,.112,gold,.028,.63*side)
 crest(x,y-.756,1.759,.62)
for i,fn in enumerate([oven,wall,trap,cannon,plot,coop]):
 fn((i%3-1)*4,(.5-i//3)*4/.804)
area(-4,-7,11,(0,0,.5),6,1540,(1,.68,.37))
area(5,2,8,(0,0,1),5,1040,(.46,.66,1))
bpy.ops.object.camera_add(location=(0,-12,17.2))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=12
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'oven-watch.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Oven Watch.blend'))
bpy.ops.render.render(write_still=True)
