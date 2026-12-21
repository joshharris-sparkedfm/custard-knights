"""Custard Knights. Orthographic masonry, props and skyline modules in the film shader."""
from pathlib import Path
from math import pi,sin,cos
from mathutils import Vector
base_dir=Path(__file__).resolve().parent
court=(base_dir/'court.py').read_text('utf-8-sig')
exec(court[:court.index('for i,wall,roof')])
for name,cols in {
 'oat':('#ce976f','#985864','#ffe2a8'),'reed':('#569b91','#315c6e','#b1d7a4'),
 'iron':('#747292','#484569','#cac3c7'),'plum':('#483354','#281b40','#826276'),
 'glaze':('#9ddfe6','#5484b9','#e2ffff'),'rose':('#dd5462','#92344f','#ff9980'),
 'moss':('#709844','#42634a','#b2c957'),'iris':('#7472a6','#473f73','#a89ed0')}.items():
 PAL[name]=cols;M[name]=toon(name,name)
def mount(x,y,name,angle=.38,yaw=0):
 actor(0,name,angle,yaw)
 p.location=((x-3.5)*4,0,(2.5-y)*4)
def guild(wall,roof):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base_dir/'guild-gate.glb'))
 gate=next(o for o in bpy.context.selected_objects if o.type=='MESH')
 gate.data.transform(gate.matrix_world)
 gate.parent=None;gate.matrix_world.identity()
 vs=gate.data.vertices
 lo=Vector(tuple(min(v.co[k] for v in vs) for k in range(3)))
 hi=Vector(tuple(max(v.co[k] for v in vs) for k in range(3)))
 for v in vs:v.co=(v.co-(lo+hi)*.5)*(3.55/max(hi-lo))
 gate.parent=p;gate.location=(0,0,0);gate.rotation_mode='XYZ';gate.rotation_euler=(0,0,0);gate.scale=(1,)*3
 gate.data.update();gate.data.materials.clear()
 for mat in [wall,roof,'leather','gold']:gate.data.materials.append(M[mat])
 for f in gate.data.polygons:
  x,y,z=f.center
  f.material_index=1 if z>.74 and abs(x)>.61 else 3 if .53<z<.66 else 2 if abs(x)<.608 and z<.11 else 0
  f.use_smooth=False
 edge=gate.copy();edge.data=gate.data.copy();sc.collection.objects.link(edge)
 edge.data.materials.clear();edge.data.materials.append(INKM)
 for v,n in zip(edge.data.vertices,[v.normal.copy() for v in edge.data.vertices]):v.co+=n*.02
 edge.data.flip_normals()
 print('Gate',len(gate.data.polygons),hi-lo)
for j,(wall,cap,cloth) in enumerate([('stone','oat','port'),('reed','leaf','jade'),('iron','slate','gold'),('glaze','cream','iris'),('clay','port','jade'),('slate','iron','clay')]):
 mount(0,j,'Cut blocks',.75)
 block((0,0,-.23),(1.73,1.24,1.01),wall)
 block((0,0,.76),(1.76,1.27,.22),cap)
 block((0,-1.244,.11),(1.72,.03,.063),'slate')
 for x in [-.85,.85]:block((x,-1.23,-.58),(.034,.035,.59),'slate')
 mount(1,j,'Guild pier',.63)
 block((0,0,-.37),(1.54,1.11,1.04),wall)
 for h in [-.95,.42]:block((0,0,h),(1.71,1.18,.13),'plum')
 block((0,0,.68),(1.76,1.24,.24),cap)
 for x in [-1.23,1.23]:block((x,0,1.05),(.43,.8,.25),cap)
 block((0,-1.257,-.29),(.675,.09,.776),cloth)
 block((0,-1.353,-.31),(.278,.055,.278),'custard',pi/4)
 mount(2,j,'Corner tower',.32)
 ring((0,0,-.35),1.32,2.03,wall)
 for z in [-1.3,.47]:ring((0,0,z),1.501,.25,cap)
 for x in [-.6,.6]:light(x,-1.201,-.62)
 ring((0,0,1.02),1.56,.974,cloth,.14)
 ring((0,0,.61),1.564,.115,'gold')
 bead((0,0,1.56),(.127,)*3,'gold')
 mount(3,j,'Local landmark',.43,.08)
 if j==0:
  for x in [-.79,0,.79]:
   bead((x,0,-.23),(.88,1.28,1.1),'moss')
   bead((x,-.41,.46),(.79,.852,.707),'leaf')
   for k in [-1,1]:bead((x+.27*k,-1,.57*k+.14),(.192,)*3,'rose')
 elif j==1:
  for x in [-.84,0,.84]:
   ring((x,0,-.51),.27,1.69,'cream')
   ring((x,0,.63-abs(x)*.39),.946,1.02,'port',.2)
   ring((x,0,.096-abs(x)*.39),.92,.14,'cream')
 elif j==2:
  for x,h in [(-.79,.9),(.68,1.31)]:
   ring((x,0,-1.46+h),.672,h*2,'iron')
   for z in [-1.12,-1.56+2*h]:ring((x,0,z),.785,.241,'gold')
   ring((x,0,-1.36+2*h),.505,.176,'plum')
 elif j==3:
  for x,h in [(-.76,1),(0,1.42),(.701,.84)]:
   ring((x,0,-1.42+h),.654,2*h,'glaze',.051)
 elif j==4:
  block((0,0,-.55),(1.31,.99,.723),'oat')
  light(0,-1,-.81)
  for k in range(4):block((0,0,.25+k*.274),(1.61-.115*k,1.21-.23*k,.18),'port' if k%2 else 'clay')
 else:
  ring((0,0,-.74),1.26,1.07,'iron',1.59)
  ring((0,0,-.25),1.59,.192,'gold')
  for x in [-.71,0,.71]:
   bead((x,0,.28),(.51,.51,1.18-abs(x)*.5),'clay')
   bead((x,-.25,.21),(.325,.33,.757-abs(x)*.3),'custard')
 mount(4,j,'Gatehouse',.18)
 guild(wall,cloth)
 mount(5,j,'Guild lantern',.22)
 block((0,0,-.599),(.19,.176,.95),'leather')
 for z,r,h,m in [(-1.25,.47,.24,cap),(-.072,.65,.24,'gold'),(.526,.451,1.03,'custard'),(1.06,.633,.173,'gold')]:ring((0,0,z),r,h,m)
 ring((0,0,1.36),.759,.54,cloth,.042)
 for x in [-.39,.39]:block((x,-.283,.484),(.046,.046,.55),'plum')
 mount(6,j,'Cargo',.51,-.038)
 block((0,0,0),(1.51,1.1,1.17),'wood')
 for x in [-1.29,1.29]:block((x,0,0),(.16,1.203,1.31),'leather')
 for z in [-1.036,1.036]:block((0,-1.14,z),(1.5,.102,.142),'oat')
 block((0,-1.207,0),(.143,.076,1.31),'oat',.819)
 block((0,-1.281,0),(.362,.076,.362),cloth,pi/4)
 block((0,-1.355,0),(.167,.044,.167),'gold',pi/4)
 mount(7,j,'Town hall',.16)
 block((0,0,-.46),(1.34,.731,.901),wall)
 for x in [-.91,.91]:light(x,-.747,-.58)
 arch(0,-.79,-1.33,.48,.792,'leather')
 for k in range(5):block((0,0,.45+k*.189),(1.55-.089*k,.914-.17*k,.13),cloth)
 block((.88,.134,.965),(.19,.213,.51),wall)
 block((.88,.134,1.456),(.275,.275,.121),'plum')
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=32
sc.render.resolution_x=2048;sc.render.resolution_y=1536;sc.render.resolution_percentage=100
sc.eevee.taa_render_samples=16
sc.render.filepath=str(base_dir.parents[1]/'game/lantern.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/lantern/lantern.blend'))
bpy.ops.render.render(write_still=True)
