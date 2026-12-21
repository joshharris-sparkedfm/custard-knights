"""The service yard. The same pen stands just inside the striped gates."""
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
exec((base/'crossing.py').read_text('utf8').split('# Layered sky')[0])
out=root/'build/roost';out.mkdir(exist_ok=True,parents=True)
sc.render.threads=10;sc.cycles.samples=13
sc.world.color=(.14,.091,.16)
chalk=material('Linen','f8e2b2')
copper=material('Hammered copper','c55f32',.57)
dark=material('Oxidised iron','263743',.46)
back=material('Blue fir','284350')
shade=material('Shadow','311f37')
dusk=material('Dusk','704863')
def ring(x,y,z,r,w,m):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=48,minor_segments=8,location=(x,y,z),rotation=(pi/2,0,0))
 finish(m)
def wheel(x,y,z,r):
 ring(x,y,z,r,.107,honey)
 ring(x,y-.081,z,r-.068,.045,copper)
 for j in range(12):
  a=pi*j/6
  box(x+sin(a)*r*.545,y,z+cos(a)*r*.545,.123,.145,r*.882,wood,.019,a)
  box(x+sin(a)*r*1.06,y,z+cos(a)*r*1.06,.253,.257,.238,honey,.023,a)
  orb(x+sin(a)*r,y-.139,z+cos(a)*r,.038,.041,.038,gold)
 for j,m in enumerate([oak,copper,gold]):
  o=cyl(x,y-.095*j,z,.287-j*.066,.227,m,12);o.rotation_euler.x=pi/2
for i in range(23):
 y=(i-14)*.56
 for j in range(5):
  x=(j-2)*4.36+.99*(i%3)
  box(x,y,-.106,4.352,.55,.21,[wood,honey,wood,oak][(i+2*j)%3],.014)
  for d in [-1,1]:cyl(x+2.06*d,y,.007,.024,.016,dark,8)
for i in range(53):
 x=(i-26)*.39
 box(x,4.36,3,.38,.26,6.9,[back,teal,back][i%3])
for z in [.28,1.58,4.63,5.32]:
 box(0,4.12,z,19,.29,.21,oak)
 box(0,3.97,z+.081,19,.092,.04,copper)
for x in [-7,-3.69,.6,5.14,7.75]:
 box(x,3.9,2.78,.266,.405,5.83,oak)
 for z in [.17,1.51,4.59]:
  box(x,3.9,z,.371,.516,.23,dark)
  orb(x,3.611,z,.047,.037,.048,gold)
 for d in [-1,1]:box(x+d*.723,3.792,4,.192,.213,2.033,wood,.03,d*.83)
# High windows over the tools, sun through the glazing.
for x in [-5.4,-1.57,6.5]:
 for j in range(4):
  for k in range(3):
   box(x+(j-1.5)*.444,4.146,2.16+k*.623,.382,.126,.555,glass if j%2 else glass2,.061)
 for z in [1.707,3.837]:box(x,3.988,z,2.23,.394,.177,wood)
 light(x,3.51,2.72,1.15,232,(1,.45,.14))
wheel(-5.44,2.62,1.942,1.682)
wheel(-3.01,2.635,.933,.757)
# Tool alcove
for i in range(3):
 x=-1.75+i*.55
 cyl(x,2.848,.636,.244,1.197,honey,14)
 for z in [.163,.973,1.224]:cyl(x,2.848,z,.257,.062,copper)
box(-1.22,2.838,1.32,2.069,.697,.166,wood)
for i in range(3):
 x=-1.65+i*.44
 box(x,2.64,1.73,.082,.081,.747,honey)
 box(x,2.64,2.076,.364,.154,.151,dark)
for x in [-3.636,.62,5.121]:
 cyl(x,3.375,3.81,.033,1.685,copper)
 cyl(x,3.375,2.891,.237,.67,glass,8)
 for z in [2.53,3.249]:cyl(x,3.375,z,.307,.077,gold,8)
 cone(x,3.375,3.41,.379,.332,dark)
 light(x,3.07,2.898,.56,118,(1,.29,.077))
box(2.867,4.028,2.08,4.13,.37,4.16,shade)
for i in range(11):
 box(1.061+i*.363,3.782,2.32,.35,.24,4.46,oak if i%2 else shade)
box(2.848,3.433,4.128,4.48,.337,.428,wood)
for i in range(14):
 box(.976+i*.288,3.233,4.13,.284,.068,.365,wine if i%2 else chalk,.008,-.14)
for k in range(70):
 x=random.uniform(-6,6);y=random.uniform(.65,2.5)
 o=box(x,y,.049,.031,.268,.018,wax if k%4 else trim,.006);o.rotation_euler.z=random.random()*6.28
light(-4,-4,6,7,773,(1,.6,.38),True)
light(5,-4,7,8,967,(.41,.64,1),True)
light(-2,3,6,4,672,(1,.46,.18),True)
bpy.ops.object.camera_add(location=(0,-14,4.822))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=40
cam.rotation_euler=(Vector((0,1,1.58))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'shed.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Shed.blend'))
bpy.ops.render.render(write_still=True)