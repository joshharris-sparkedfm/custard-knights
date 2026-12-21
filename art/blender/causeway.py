"""Half a Bun. Three broken spans and the chained wheel, shot from the bakery bank."""
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
exec((base/'crossing.py').read_text('utf8').split('# Handrails')[0])
out=root/'build/causeway';out.mkdir(exist_ok=True,parents=True)
sc.render.threads=10
sc.cycles.samples=14
river=material('Deep water','155a77',.43,.19)
skywater=material('Reflection','4aacbe',.37,.27)
ripples=material('Peach reflection','ffd182',.21,.51)
iron=material('Forged links','2c283a',.38)
glaze=material('Malachite','347a83',.45)
def ring(pos,r,thick,m,turn=0):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=thick,major_segments=48,minor_segments=8,location=pos,rotation=(pi/2,0,turn))
 finish(m)
def rod(a,b,r,m):
 d=Vector(b)-Vector(a)
 bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=d.length,location=(Vector(a)+Vector(b))*.5)
 o=finish(m,.01);o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
# Sunset caught in the still cooling channel.
box(0,-.6,-.56,25,13.5,.3,river)
for k in range(165):
 x=random.uniform(-8,8);y=random.uniform(-5.8,3.4)
 if abs(x-round(x/3.85)*3.85)>.59 and y<1.85:continue
 orb(x,y,-.392,random.uniform(.035,.251),random.uniform(.018,.047),.012,ripples if k%5==0 else skywater)
# Each of the three channels has a brass edge. Split planks leave a clear gap.
for left,right in [(-10,-4.43),(-3.27,-.58),(.58,3.27),(4.43,10)]:
 mid=(left+right)/2;w=right-left
 box(mid,-2,-.23,w,7.94,.23,oak)
 for k in range(17):
  y=1.77-k*.476
  box(mid,y,-.077,w-.015,.467,.151,random.choice([wood,wood,honey]),.019)
  for x in [left+.145,right-.145]:
   cyl(x,y,.003,.035,.022,oak,8)
 for x in [left+.031,right-.031]:
  box(x,-1.99,.012,.058,7.98,.06,gold,.01)
  for y in [-5,-3,-1,1]:box(x,y,.033,.178,.156,.061,oak,.02)
 for side in [-1,1]:
  x=mid+side*(w/2-.195)
  box(x,1.795,.53,.292,.298,1.07,oak)
  box(x,1.795,1.06,.385,.391,.1,gold)
  if side>0:
   cyl(x,1.79,1.356,.148,.48,glass,8)
   for z in [1.16,1.634]:cyl(x,1.79,z,.194,.067,oak,8)
   orb(x,1.79,1.717,.077,.077,.072,gold)
   light(x,1.59,1.4,.43,28,(1,.49,.17))
  for y in [-4.8,.84]:box(x,y,.015,.32,.078,.036,glaze)
 for z,m in [(.33,teal),(.68,oak),(.812,gold)]:box(mid,1.86,z,w-.34,.183,.134,m)
# The shallow plank along the north parapet is the dry route in play.
flour=material('Flour dust','ffdc9f',0,.44)
for x in [-3.85,0,3.85]:
 for y in [.69,1.14,1.55]:
  box(x,y,-.057,1.148,.406,.134,wood,.015)
 for z,m in [(.33,teal),(.68,oak),(.812,gold)]:box(x,1.86,z,1.53,.12,.11,m)
for i in range(22):
 x=-6.5+i*.61
 y=1.09+(-.188 if i%2 else .188)+.086*sin(i*1.61)
 for dx,a,b in [(-.109,.06,.07),(.075,.115,.088)]:
  orb(x+dx,y,.036,a,b,.019,flour)
 for j in range(4):
  orb(x+random.uniform(-.22,.23),y+random.uniform(-.122,.11),.034,.021,.019,.017,flour)
# The mill. The chain and the mirrored wheel spokes are readable across the hall.
for x in [.76,5.57]:
 box(x,4.29,1.81,.5,1.21,4.91,stone)
 for z in [.45,2.2,3.98]:box(x,4.29,z,.69,1.39,.155,deep)
box(3.15,4.28,4.23,5.74,1.36,.39,oak)
for j in range(11):box(.42+j*.55,4.21,4.486,.546,1.66,.185,blue)
x=3.13;z=1.762
for y in [3.18,3.95]:
 for r,t,m in [(2.16,.132,oak),(2.018,.043,gold),(.49,.12,wood)]:ring((x,y,z),r,t,m)
for i in range(16):
 a=i*pi/8
 box(x+2.12*cos(a),3.56,z+2.12*sin(a),.563,.977,.181,honey,.02,-a)
 if i%2==0:
  box(x+1.19*cos(a),3.2,z+1.19*sin(a),1.64,.154,.148,wood,.02,-a)
  orb(x+2.15*cos(a),3.03,z+2.15*sin(a),.083,.071,.084,gold)
rod((x,2.89,z),(x,4.18,z),.271,oak)
orb(x,2.91,z,.211,.115,.211,gold)
for i in range(28):
 u=i/27
 ring((.75+4.84*u,2.95,3.58-2.33*u-.28*sin(pi*u)),.126,.042,iron if i%3 else gold,.55*(-1)**i)
# Keep the opposing bank readable against the water.
for x in [-8,-6,-4,-2,0]:
 box(x,4,.49,1.99,1.48,1.57,stone)
 box(x,4,1.25,2.03,1.51,.21,deep)
 box(x-.93,4,1.77,.19,.19,1.06,oak)
 for z in [1.62,2.09]:box(x,4,z,1.98,.12,.1,teal)
light(-4,-4,6,7,780,(1,.57,.38),True)
light(5,-4,7,8,1010,(.48,.64,1),True)
light(-1,6,7,5,1030,(1,.44,.18),True)
bpy.ops.object.camera_add(location=(0,-16,5.92))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=37
cam.rotation_euler=(Vector((0,0,1.46))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'causeway.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Causeway.blend'))
bpy.ops.render.render(write_still=True)
