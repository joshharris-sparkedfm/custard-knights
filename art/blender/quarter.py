"""An evening at Mabel's and the mill locks, shot with one stage camera."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
exec((base/'crossing.py').read_text('utf-8-sig').split('# Layered sky')[0])
out=root/'build/vigil';out.mkdir(exist_ok=True,parents=True)
name=sys.argv[-1];bakery=name=='bakery';sc.cycles.samples=11
berry=material('Jam','af344a');cream=material('Canvas','ffd49a')
violet=material('Blue brick','524262');creamStone=material('Paint','bf7652')
green=material('Sage','318273');grape=material('Iron','221b39',.41);aqua=material('Pool','3098ad',.31,.3)
depth=material('Fraser blue','224665',.12,.12)
pastry=material('Bread','e38c34',0,.1)
def ring(x,y,z,w,d,m,n=36):
 o=cyl(x,y,z,w,d,m,n);o.rotation_euler.x=pi/2;return o
def tube(x,y,z,r,t,m):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=36,minor_segments=7,rotation=(pi/2,0,0),location=(x,y,z));finish(m)
def arch(x,y,z,r,h,m):
 for i,mat in enumerate([oak,trim,m]):
  rr=r-i*.045;yy=y-i*.063
  ring(x,yy,z+h,rr,.13,mat)
  box(x,yy,z+h*.5,rr*2,.126,h+.02,mat,.01)
 if m==glass:
  box(x,yy-.09,z+(h+r)*.5,.054,.048,h+r,oak,.008)
  box(x,yy-.09,z+h,rr*2,.048,.048,oak,.008)
  box(x,yy-.08,z,2*r+.14,.16,.085,oak,.015)
def bun(x,y,z,s):
 orb(x,y,z,.19*s,.114*s,.118*s,pastry)
 for i in range(-1,2):
  o=orb(x+.075*s*i,y-.076*s,z+.056*s,.018*s,.022*s,.058*s,cream)
def lamp(x,y,z):
 cyl(x,y,z,.143,.399,glass,8)
 cone(x,y,z+.269,.22,.165,blue)
 for h in [-.208,.205]:cyl(x,y,z+h,.167,.054,gold)
 for a in range(6):cyl(x+.14*sin(a*pi/3),y+.14*cos(a*pi/3),z,.012,.404,oak,6)
 light(x,y-.22,z,.32,22,(1,.36,.09))
def roof(x,y,z,w,m):
 for i in range(7):
  box(x,y+.15*i,z+.128*i,w-.12*i,1.45-.087*i,.215,m if i%2==0 else berry if m==wine else teal,.042)
def cart(x,y):
 for d in [-1,1]:
  box(x+d*.762,y,1.04,.076,.1,1.91,oak)
  ring(x+.57*d,y-.24,.225,.231,.13,oak)
  ring(x+.57*d,y-.32,.225,.13,.06,gold)
 box(x,y,.56,1.62,.39,.45,honey);box(x,y-.015,.77,1.74,.56,.082,oak)
 for j in range(10):
  a=x-.84+j*.186;m=cream if j%2 else berry
  o=box(a,y,1.78,.184,.956,.096,m);o.rotation_euler.x=.39
  box(a,y-.441,1.51,.18,.087,.196,m,.041)
 for j in range(5):bun(x-.601+.297*j,y-.144,.876,.74)
def tower(x,y,z,r):
 cyl(x,y,z*.5,r,z,night,16)
 for i in [-1,0,1]:
  box(x+i*.44*r,y-r+.03,z-.31,.11,.19,.31,glass,.039)
 cyl(x,y,z,r+.067,.095,trim)
 cone(x,y,z+r*.87,r*1.19,1.87*r,blue)
 orb(x,y,z+1.82*r,.066,.066,.076,gold)
# Night falls over the service quarter.
for i in range(32):
 a=i/31
 m=material('Dusk','653561',0,.91)
 m.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=tuple((1-a)*u+a*v for u,v in zip(colour('ed785e' if bakery else '826092'),colour('2d214d' if bakery else '151239')))
 box(0,13,i*.149-1,12,.1,.15,m,0)
orb(-2.34 if bakery else -.72,12,1.14,.635,.1,.635,moon)
for i in range(30):
 x=random.uniform(-5.5,5.5);z=random.uniform(.37,2.24)
 orb(x,12,z,.012,.014,.012,glass2)
for i in range(12):
 x=i-5.7
 orb(x,10,-1.64,1.7,.55,1.57+.64*random.random(),night)
for x,z,w in [(-4.8,1.61,.65),(-3.88,1.34,.39),(-1.38,1.07,.38),(-.59,1.27,.59),(.18,1.24,.42),(4.82,1.74,.61)]:
 tower(x,7,z,w)
for i in range(27):
 x=i*.43-5.5;y=random.uniform(5,6.2);h=random.uniform(.57,1.49)
 cone(x,y,h*.5-.34,.39,h,random.choice([deep,teal,slate]))
# The playing plane sits below the rail.
for row in range(6):
 for i in range(12):
  box(i-5.8+row%2*.48,2.91-row*1.91,-.11,.997,1.902,.22,random.choice([wood,honey,creamStone]) if bakery else random.choice([violet,stone,slate]),.015)
box(0,4.3,.36,11,.46,.77,deep)
box(0,4.3,.76,11,.56,.099,trim)
if bakery:
 # Glowing storefront, striped canvas and a brass baker's sign.
 box(2,3.8,1.34,4.41,1.37,2.68,brick)
 for i in range(8):
  for x in [-.14,4.14]:box(x,3.1,.155+i*.32,.27 if i%2 else .35,.25,.293,creamStone)
 for x in [.68,3.32]:
  arch(x,3,.62,.514,.79,glass)
  for j in [-1,0,1]:bun(x+j*.26,2.77,.748,.75)
 arch(2,3,0,.586,1.24,oak)
 for i in range(7):box(1.55+i*.15,2.8,.674,.136,.084,1.344,wood,.016)
 for z in [.24,1.26]:box(2,2.74,z,1.07,.069,.065,oak)
 ring(2.33,2.664,.81,.074,.106,gold)
 for x in [1.265,2.735]:lamp(x,2.6,1.54)
 roof(2,3.38,2.55,4.92,wine)
 for x in [3.6,.4]:
  box(x,4.07,3.33,.42,.46,.766,brick)
  box(x,4.07,3.7,.55,.5,.13,oak)
 for i in range(20):
  x=-.127+i*.224;m=wine if i%2 else cream
  o=box(x,2.71,2.35,.225,.967,.072,m,.022);o.rotation_euler.x=.42
  box(x,2.29,2.036,.218,.11,.258,m,.048)
 ring(2,2.47,2.92,.497,.25,gold)
 ring(2,2.31,2.92,.449,.085,oak)
 bun(2,2.2,2.92,1.84)
 cart(-3.56,3.26)
 for x in [-4.92,-2.37]:
  box(x,3.37,1.265,.098,.15,2.53,oak)
  lamp(x,3.14,2.35)
 for i in range(18):
  x=-4.94+.303*i;z=3.119+.131*(x+2.35)**2
  box(x,2.94,z,.328,.033,.035,oak,.006,-.26*(x+2.35))
  o=box(x,2.95,z-.142,.237,.045,.25,[teal,cream,berry][i%3],.008,-.26*(x+2.35))
else:
 # The stopped mill, catch basin and a counterweighted overhead track.
 box(0,3.83,.42,11,.4,.863,depth);box(0,3.4,.394,11,.64,.08,aqua)
 for i in range(14):box(i*.809-5.3,3.07,.17,.801,.282,.34,slate)
 for x in [-4.66,-1.49,2.06,4.66]:
  for j in range(11):box(x,3.76,.158+j*.311,.45,.91,.302,stone if j%2 else violet)
  for z in [.32,2.74,3.37]:box(x,3.76,z,.59,1,.106,trim)
  cone(x,3.76,3.58,.513,.49,blue)
  lamp(x,3.03,2.43)
 box(-3.05,4.04,1.47,2.866,.45,2.167,deep)
 ring(-3.05,3.75,1.39,1.26,.29,grape)
 tube(-3.05,3.55,1.39,1.273,.056,gold)
 for i in range(13):
  box(1.85+i*.24,3.06,1.165,.219,.517,.122,wood)
 for z in [1.06,1.26]:box(3.39,3.06,z,3.17,.496,.095,gold if z>1.1 else oak)
 for x in [2.25,3.41,4.48]:
  box(x,3.06,.694,.137,.39,.713,oak)
  for d in [-1,1]:box(x+.2*d,3.06,.834,.092,.322,.54,oak,.015,.79*d)
 for x in [-.79,1.34]:
  box(x,3.54,1.24,.214,.35,1.89,teal)
  for z in [.84,1.62]:box(x,3.54,z,.258,.453,.09,gold)
 box(.275,3.54,2.21,2.55,.52,.18,oak)
 box(.275,3.46,2.29,2.59,.54,.055,trim)
 for j in range(9):box(-.596+.216*j,3.56,1.31,.195,.172,1.613,deep if j%2 else teal)
 for z in [.7,1.86]:box(.27,3.42,z,2.01,.147,.109,oak)
light(-4,-3,6,6,706,(1,.56,.38) if bakery else (.38,.47,.97),True)
light(4,-4,5,7,749,(1,.59,.43) if bakery else (.6,.56,.92),True)
light(0,6,5,6,820,(.36,.36,1),True)
bpy.ops.object.camera_add(location=(0,-19.2,5.6))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=10
cam.rotation_euler=(Vector((0,0,1.6))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/(name+'.png'))
bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
bpy.ops.render.render(write_still=True)

