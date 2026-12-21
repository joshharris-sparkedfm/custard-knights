"""Oven Watch. Render the 8 by 8 mechanical atlas using Blender Cycles.
Rows 1-3 aim every 15 screen degrees, 4-6 are their recoil poses.
Last two rows hold the timber, spring, bakery, ammunition and fire."""
from pathlib import Path
src=Path(__file__).with_name('oven_watch.py').read_text(encoding='utf-8')
exec(compile(src[:src.index('for i,fn in enumerate(')],'oven_watch.py','exec'))
from math import atan2,sqrt
pitch=.53
rise=sqrt(1-pitch**2)
cell=5.0
sc.cycles.samples=3 if draft else 14
sc.cycles.max_bounces=3
sc.render.resolution_x=sc.render.resolution_y=(144 if draft else 320)*8
sc.world.color=(.23,.225,.36)
blue=mat('Kingfisher enamel','29787a',.3,.27)
iron=mat('Cast iron','352940',.43,.28)
wheat=mat('Brioche','ffa445',.02,.37)
heart=mat('Toasted edge','ad4023',.15)
pine=mat('Split ash','dca365')
redwood=mat('Lacquer','ae3826',.1,.39)
spark=mat('Honey flame','ff7616',0,.4,2)
white=mat('Core','fff6bb',0,.35,4)
def module(name,builder):
 before=set(sc.objects)
 builder()
 group=bpy.data.collections.new(name)
 for ob in set(sc.objects)-before:
  group.objects.link(ob)
  sc.collection.objects.unlink(ob)
 return group
def place(group,i,turn=0):
 o=bpy.data.objects.new(group.name+str(i),None)
 sc.collection.objects.link(o)
 o.instance_type='COLLECTION';o.instance_collection=group
 o.location=((i%8-3.5)*cell,(3.5-i//8)*cell/pitch,0)
 o.rotation_euler.z=turn

def carriage():
 cyl(0,0,.098,1.08,.19,iron)
 cyl(0,0,.21,1.04,.1,gold)
 cyl(0,0,.342,.955,.19,blue)
 ring(0,0,.412,.85,.059,brass)
 for i in range(12):
  a=i*pi/6
  ball(.954*cos(a),.954*sin(a),.304,.066,.066,.068,gold)
 for s in (-1,1):
  box(-.09,.515*s,.788,1.13,.178,.896,blue,.08)
  box(-.09,.515*s,1.191,1.18,.205,.153,gold,.04)
  for x in (-.43,.32):rod(x,s*.62,.752,.09,.12,brass)
  rod(-.126,s*.653,1.139,.29,.16,iron)
  rod(-.126,s*.75,1.139,.204,.12,gold)
  rod(-.126,s*.827,1.139,.105,.118,rose)
def gun(kick):
 carriage()
 a=.125+.15*kick
 # Mount the tube through both trunnions and slide back in its saddle.
 def slice(t,r,length,m):
  along=t-.355*kick
  o=cyl(along*cos(a)-.13,0,1.22+along*sin(a),r,length,m)
  o.rotation_euler.y=pi/2-a
 slice(.448,.465,2.327,iron)
 slice(.313,.47,1.28,blue)
 for t,r,h,m in [(-.579,.52,.145,gold),(-.325,.49,.092,brass),(.81,.502,.093,gold),
                 (.94,.489,.057,gold),(1.527,.536,.263,gold),(1.669,.426,.046,iron),
                 (1.699,.278,.038,amber if kick else honey)]:
  slice(t,r,h,m)
 ball(-.824-.355*kick,0,1.105,.293,.38,.39,redwood)
 ball(-1.097-.355*kick,0,1.075,.116,.141,.141,gold)
 for side in (-1,1):
  box(.374-.355*kick,side*.327,1.627,.57,.047,.074,gold,.02,-a)
 box(1.34-.355*kick,0,1.906+.26*kick,.178,.097,.204,brass,.036,-a)
 if kick:
  for s in (-1,1):
   ball(1.666,.21*s,1.706,.123,.099,.116,spark)
  ball(1.765,0,1.749,.199,.146,.156,white)
for kick in (0,1):
 tube=module('Custard cannon',lambda:gun(kick))
 for i in range(24):
  angle=i*pi/12
  place(tube,i+kick*24,atan2(-sin(angle)/pitch,cos(angle)))

def fence(wear):
 ground(0,0,3.26,1.01)
 for i in range(-3,4):
  x=i*.424
  bit=(i in (-2,3) and wear>0) or (i in (1,-3) and wear==2)
  h=(.51 if i%2 else .707) if bit else 1.51+.15*(i%2)+.27*(i==0)
  box(x,0,.28+h/2,.407,.578,h,wood if i%2 else redwood,.04,.07*wear*(-1)**i)
  if bit:
   for s in [-1,1]:box(x+.081*s,-.072,.29+h,.115,.38,.211,pine,.01,.52*s)
   box(x,-.611,.138,.55,.176,.127,wood,.03,-.115)
  else:
   box(x,0,.262+h,.438,.615,.147,gold,.032)
   box(x,-.291,.114+h,.392,.063,.161,iron)
   rod(x,-.36,.105+h,.056,.088,gold)
 for z in (.632,1.401):
  box(0,-.345,z,2.978-(.62*wear if z>1 else 0),.141,.211,iron,.027,.08*wear if z>1 else 0)
  for j in range(-3,4):
   if z<1 or abs(j)<4-wear:rod(j*.425,-.422,z-(.034*j*wear if z>1 else 0),.062,.082,gold)
 rod(0,-.462,1.06,.473,.174,gold);rod(0,-.552,1.06,.407,.123,blue);crest(0,-.653,1.06,.674)
def spring(stage):
 ground(0,0,2.463,2.18)
 cyl(0,0,.339,1.077,.227,blue)
 ring(0,0,.453,.968,.062,gold)
 z=(.647,1.293,.492)[stage]
 if stage==1:
  for i in range(4):ring(0,0,.534+i*.175,.47,.067,brass)
 cyl(0,0,z,1.031,.197,brass)
 cyl(0,0,z+.12,.954,.165,pastry)
 ring(0,0,z+.214,.838,.139,wheat)
 cyl(0,0,z+.208,.784,.14,jam)
 for i in range(-1,2):
  for s in (-1,1):
   o=box(i*.331,s*i*.331,z+.303,.127,1.61-.34*i*i,.072,cream,.03)
   o.rotation_euler.z=s*.7854
 for j in range(12):
  a=j*pi/6;ball(.88*cos(a),.88*sin(a),z+.227,.147,.148,.153,wheat if j%2 else honey)
 for s in [-1,1]:
  ball(.127*s,0,z+.407,.172,.17,.152,jam)
 if stage==1:
  for j in range(7):
   a=j*2*pi/7;ball(1.136*cos(a),1.136*sin(a),1.957+.312*sin(3*a),.11,.106,.162,jam)
def shot(hot):
 ball(0,0,1,.65,.65,.663,honey)
 for i in range(6):
  a=i*pi/3;ball(.311*cos(a),.311*sin(a),1.41,.224,.241,.236,cream if not hot else spark)
 ball(0,0,1.639,.226,.23,.222,jam if not hot else white)
def wick(i):
 ball(0,0,.88,.459,.382,.558,spark)
 ball(-.078,-.3,.85,.276,.277,.42,white)
 for j in range(6):
  u=j/5
  ball(.35*u*sin(i*pi/2+u),0,1.056+u*.79,.312-.263*u,.292-.21*u,.361-.25*u,amber)
for i in range(3):
 place(module('Barricade',lambda:fence(i)),48+i)
 place(module('Pie press',lambda:spring(i)),51+i)
place(module('The oven',lambda:oven(0,0)),54)
def openOven():
 oven(0,0)
 fire(0,-1.14,.652,56,.51,(1,.24,.065))
place(module('Hot oven',openOven),55)
for i in range(2):place(module('Brioche',lambda:shot(i)),56+i)
for i in range(4):place(module('Stoked',lambda:wick(i)),58+i)
def splinters():
 ground(0,0,3.26,1.01)
 for i in range(-3,4):
  box(i*.421,0,.399,.383,.54,.323+abs(.23*sin(3*i+3)),redwood,.04,.295*sin(i))
  o=box(i*.413,-.39,.457,.138,1.101,.115,pine,.018)
  o.rotation_euler=(.337,.21,sin(i)*1.31)
 box(.17,-.222,.693,2.39,.195,.181,iron,.018,.14)
 rod(.29,-.61,.56,.326,.12,gold);rod(.29,-.71,.56,.27,.13,blue)
def crumbs():
 ground(0,0,2.463,2.18)
 cyl(0,0,.329,1.021,.155,blue)
 ring(0,0,.431,.926,.071,gold)
 for i in range(13):
  a=i*2.47;r=.72*sqrt((i+1)/13)
  ball(r*cos(a),r*sin(a),.455,.173,.164,.096,wheat if i%3 else jam)
place(module('Splinters',splinters),62)
place(module('Crumbs',crumbs),63)
def sun(pos,colour,power):
 bpy.ops.object.light_add(type='SUN',location=pos)
 o=bpy.context.object;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 o.data.energy=power;o.data.angle=.39;o.data.color=colour
sun((-5,-7,9),(1,.715,.46),4.35)
sun((5,3,5),(.48,.69,1),3.11)
area(-16,-25,30,(0,0,1),23,12560,(1,.74,.5))
area(24,-12,12,(0,0,1),22,9700,(.43,.69,1))
bpy.ops.object.camera_add(location=(0,-rise*90,1+pitch*90))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=cell*8;cam.data.clip_end=200
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/('workshop-test.png' if draft else 'workshop.png'))
if not draft:bpy.ops.wm.save_as_mainfile(filepath=str(out/'Workshop.blend'))
bpy.ops.render.render(write_still=True)
