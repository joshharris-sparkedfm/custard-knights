"""The last practice yard, a biscuit stall built against the bailey."""
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
exec((base/'crossing.py').read_text('utf8').split('# Handrails')[0])
out=root/'build/fletching';out.mkdir(exist_ok=True,parents=True)
sc.render.threads=10;sc.cycles.samples=15
flour=material('Flour','ffe9bc')
biscuit=material('Baked oat','e89d52')
red=material('Painted board','b5353c',.1)
grass=material('Bay leaf','226358',.12)
for i in range(31):
 x=(i-15)*.59
 box(x,-.8,-.105,.582,8.75,.21,wood if i%3 else honey,.017)
 for y in [1.03,-2.2]:cyl(x,y,.004,.03,.018,oak)
# Peaked striped awning on the two end posts
for side in [-1,1]:
 x=side*5.9
 box(x,3,2.7,.31,.29,5.4,oak)
 for z in [.36,1.83,3.44,4.98]:box(x,3,z,.36,.36,.107,gold)
 box(x,2.94,3.91,2.09,.23,.187,honey,.03,-side*.94)
 u=x*.92
 cyl(u,2.52,3.82,.038,.94,gold)
 cyl(u,2.52,3.11,.28,.93,glass,8)
 for z in [2.69,3.55]:cyl(u,2.52,z,.34,.094,gold,8)
 cone(u,2.52,3.74,.392,.34,teal);light(u,2,3,.46,126,(1,.39,.1))
for i in range(21):
 x=(i-10)*.675;m=teal if i%2 else wax
 o=box(x,3.82,5.09,.675,3.68,.162,m);o.rotation_euler.x=.31
 box(x,2.1,4.44,.675,.126,.32,m)
 orb(x,2.1,4.28,.337,.069,.173,m)
# Fitted shutters and inset oak counter
for i in range(43):
 x=(i-21)*.4
 box(x,3.88,.88,.392,.19,1.76,teal)
box(0,3.88,1.83,18,.44,.22,honey)
for x in [-5.2,-2.6,2.6,5.2]:
 for j in range(13):
  orb(x+random.uniform(-.94,.94),4.34,1.59+random.random()*.55,.28,.29,.28,grass)
 for j in range(5):orb(x+random.uniform(-.84,.84),4.048,1.82+random.random()*.4,.088,.09,.086,trim)
for x in [-1.37,1.37]:
 box(x,1.81,.56,.22,.22,1.12,oak)
box(0,1.81,.91,3.12,.28,.28,blue)
box(0,1.78,1.11,3.4,1.14,.17,honey)
for x in [-1.24,1.24]:
 for j in range(4):
  z=1.24+.102*j
  cyl(x,1.72,z,.244,.102,biscuit,24)
  for i in range(6):orb(x+.13*sin(i),1.72+.13*cos(i),z+.05,.035,.037,.012,oak)
# Scalloped gingerbread butt, real painted inset rings, dark oak tripod
for d in [-1,1]:box(.63*d,1.95,1.97,.112,.144,1.74,oak,.018,d*.42)
def disk(x,y,z,r,depth,m):
 o=cyl(x,y,z,r,depth,m,56);o.rotation_euler.x=pi/2
for j in range(20):
 a=pi*j/10
 disk(.848*cos(a),1.85,2.57+.848*sin(a),.171,.2,biscuit)
for i,(r,m) in enumerate([(.91,biscuit),(.812,flour),(.641,red),(.472,flour),(.325,red),(.151,gold)]):
 disk(0,1.77-.037*i,2.57,r,.13 if i==0 else .068,m)
light(-4,-4,6,7,790,(1,.64,.43),True)
light(5,-4,7,8,1050,(.48,.64,1),True)
light(-1,6,7,5,1040,(1,.48,.18),True)
bpy.ops.object.camera_add(location=(0,-14,4.53))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=40
cam.rotation_euler=(Vector((0,1,1.52))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'yard.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Yard.blend'))
bpy.ops.render.render(write_still=True)