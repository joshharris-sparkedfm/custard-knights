"""The service crossing at sunset. Framed to the same 1000 x 560 stage as the film."""
from pathlib import Path
base=Path(__file__).resolve().parent
exec((base/'great_hall.py').read_text('utf-8-sig').split('random.seed(7)')[0])
out=root/'build/crossing';out.mkdir(exist_ok=True,parents=True)
sc.render.resolution_x=1600;sc.render.resolution_y=896;sc.cycles.samples=12
random.seed(39)
teal=material('Painted rail','24727e',.16)
blue=material('Glazed slate','236882',.36)
deep=material('Slate shadow','433456')
brick=material('Warm lime','d88477')
wood=material('Elm','b95c3b');honey=material('Oak','cc7943')
night=material('Haze','67486c',0,.54);hill=material('Far hills','b97776',0,.42)
moon=material('Harvest moon','ffdd9a',0,4)
sky=material('Peach clouds','ff9473',0,.65)
def orb(x,y,z,a,b,c,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(x,y,z))
 bpy.context.object.scale=(a,b,c);o=finish(m);bpy.ops.object.shade_smooth()
def cone(x,y,z,w,h,m):
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=w,radius2=.07,depth=h,location=(x,y,z));finish(m,.035)
# Layered sky through the western arch
for i in range(44):
 a=i/43
 m=material('Twilight','f99567',0,.94)
 m.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=tuple((1-a)*u+a*v for u,v in zip(colour('ffad69'),colour('684382')))
 box(0,26,i*.39-2,56,.05,.391,m,0)
orb(-2,23,8.2,2.85,.34,2.85,moon)
for i in range(9):
 orb(random.uniform(-19,19),22,random.uniform(6.4,12.5),random.uniform(1.4,4),.25,.115+random.random()*.08,sky)
for i in range(12):
 x=i*3.6-20
 orb(x,19,0,5,3,3+2.9*(.5+.5*cos(i*3.8)),hill)
for i in range(13):
 x=i*2.3-14
 h=1.6+1.1*(.5+.5*sin(i*4.76))
 box(x,14,h*.5,2.28,1.6,h,night)
 box(x,14,h,2.36,1.94,.24,deep)
 for v in [-.7,0,.7]:box(x+v,13.3,h+.35,.48,.53,.64,night)
 for k in [-.53,.53]:box(x+k,13.175,h-.59,.18,.12,.41,glass,.028)
for x,y,h,r in [(-9,10,5,1.5),(-6,12,3.65,.95),(4.8,11,4.15,1.16),(7.5,11.5,5.4,1.55),(9.5,9,3.8,1.2)]:
 cyl(x,y,h*.5,r,h,night,20)
 for a in [-.7,0,.7]:
  xx=x+sin(a)*r;yy=y-cos(a)*r
  o=box(xx,yy,h-.93,.24,.14,.55,glass,.056);o.rotation_euler.z=a
 cyl(x,y,h-.28,r+.08,.18,gold)
 cone(x,y,h+r,1.22*r,2.1*r,blue);orb(x,y,h+2.05*r,.11,.11,.17,trim)
for k in range(47):
 x=random.uniform(-12,12);y=random.uniform(5,9);h=random.uniform(1.15,3.2)
 cone(x,y,h/2,random.uniform(.54,1.26),h,random.choice([slate,deep,teal]))
# Handrails, lantern hooks and fitted planking
for i in range(23):
 x=(i-11)*.73
 box(x,0,-.105,.722,6.75,.21,wood if i%3 else honey,.022)
 for y in [1.73,-1.8]:cyl(x,y,.004,.033,.018,oak)
box(0,2.5,.64,19,.23,1.28,teal)
box(0,2.5,1.28,19,.38,.14,gold)
box(0,2.5,1.39,19,.41,.12,oak)
for x in range(-9,10,3):
 box(x,2.43,.78,.37,.47,1.57,oak)
 box(x,2.43,1.5,.48,.56,.12,gold)
 for s in [-1,1]:
  box(x+1.45+s*.6,2.33,.62,1.63,.11,.105,blue,.015,s*.70)
for x in [-5.85,5.85]:
 box(x,2.34,2.54,.25,.26,3.66,oak)
 box(x,2.34,4.26,1.62,.29,.18,oak)
 u=x*.912
 cyl(u,2.28,3.82,.043,.86,gold)
 cyl(u,2.28,3.1,.367,1.03,glass,8)
 for k in range(8):cyl(u+.37*cos(k*pi/4),2.28+.37*sin(k*pi/4),3.1,.022,1.04,oak,6)
 for z in [2.56,2.68,3.54,3.64]:cyl(u,2.28,z,.41,.08,gold,8)
 cone(u,2.28,3.79,.53,.34,teal);light(u,1.76,3,.42,156,(1,.39,.10))
 for z in [1.72,2,4.08,4.4]:box(x,2.34,z,.31,.32,.088,gold)
# Spanning cord, hand-cut festival pennants
for i in range(23):
 x=(i-11)*.67;z=4.93+.028*x*x
 box(x,2.2,z,.71,.043,.048,oak,.009,-x*.056)
 me=bpy.data.meshes.new('Bunting');me.from_pydata([(x-.29,2.2,z-.016*x),(x+.29,2.2,z+.016*x),(x,2.08,z-.47)],[],[(0,2,1)])
 obj=bpy.data.objects.new('Festival silk',me);sc.collection.objects.link(obj);me.materials.append([wine,teal,trim][i%3])
light(-4,-4,6,7,940,(1,.56,.32),True)
light(5,-4,7,8,1160,(.58,.54,1),True)
light(-1,6,7,5,1030,(1,.44,.18),True)
bpy.ops.object.camera_add(location=(0,-12.5,3.22))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=37
cam.rotation_euler=(Vector((0,0,2.14))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'crossing.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Crossing.blend'))
bpy.ops.render.render(write_still=True)

