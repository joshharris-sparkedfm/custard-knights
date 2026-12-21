"""Sunset keeps. The three houses share a gate but different towers, roofs and textiles."""
from pathlib import Path
base=Path(__file__)
src=base.with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
from mathutils import Matrix
sc.cycles.samples=16;sc.render.threads=10;sc.render.film_transparent=True
sc.render.resolution_x=2304;sc.render.resolution_y=768
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
masonry=mat('Dark plinth','494059',.16,.7)
copper=mat('Blushed copper','b9673e',.58,.34)
def cone(x,y,z,r1,r2,h,m,n=16):
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=h,location=(x,y,z))
 return finish(m,.013)
def gate(x,wall,fabric):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base.with_name('guild-gate.glb')))
 meshes=[o for o in bpy.context.selected_objects if o.type=='MESH']
 pts=[o.matrix_world@Vector(p) for o in meshes for p in o.bound_box]
 lo=Vector([min(p[k] for p in pts) for k in range(3)])
 hi=Vector([max(p[k] for p in pts) for k in range(3)])
 xf=Matrix.Translation(Vector((x,.04,.388)))@Matrix.Scale(3.523/(hi.x-lo.x),4)@Matrix.Translation(-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
 for o in meshes:
  mx=o.matrix_world.copy();o.parent=None;o.matrix_world=xf@mx
  o.data.materials.clear()
  for m in (wall,fabric,copper,oak):o.data.materials.append(m)
  for p in o.data.polygons:
   v=mx@p.center;h=(v.z-lo.z)/(hi.z-lo.z)
   p.material_index=1 if h>.69 else 2 if h>.625 else 3 if abs(v.x-(hi.x+lo.x)*.5)<.145*(hi.x-lo.x) else 0
def tower(x,y,mode,wall,trim,cloth):
 n=[12,8,16][mode]
 cyl(x,y,.479,.647,.224,masonry,n)
 for j in range(6):
  cyl(x,y,.728+j*.254,.55,.249,wall if j%2 else trim,n)
 for z,r in [(.62,.587),(1.096,.57),(1.884,.581),(2.159,.642)]:
  cyl(x,y,z,r,.086,copper,n)
 for j in range(10):
  a=j*pi/5
  u=x+.539*sin(a);v=y-.539*cos(a)
  box(u,v,1.505,.131,.05,.402,ink,.021).rotation_euler.z=a
  box(x+.568*sin(a),y-.568*cos(a),1.505,.064,.032,.312,amber,.015).rotation_euler.z=a
  box(x+.537*sin(a),y-.537*cos(a),2.111,.18,.134,.251,wall,.015).rotation_euler.z=a
 cone(x,y,2.289,.727,.626,.113,gold,n)
 if mode==2:
  ball(x,y,2.529,.593,.593,.609,cloth)
  for j in range(4):cyl(x,y,2.369+j*.14,.612-j*.051,.043,copper,n)
  cone(x,y,3.125,.288,.023,.431,cloth)
 elif mode==1:
  for j in range(3):
   cone(x,y,2.407+j*.264,.767-.153*j,.354-.103*j,.308,cloth,n)
   cyl(x,y,2.263+j*.264,.773-.153*j,.048,gold,n)
  cone(x,y,3.145,.271,.018,.39,copper,n)
 else:
  for j in range(4):
   cone(x,y,2.402+.258*j,.708-.161*j,.50-.159*j,.324,cloth,n)
   cyl(x,y,2.247+.258*j,.723-.161*j,.042,gold if j==0 else copper,n)
 ball(x,y,3.363,.097,.097,.128,gold)
 box(x,y-.565,.988,.422,.076,.797,cloth)
 box(x,y-.573,.614,.293,.058,.293,cloth,.019,.785)
 crest(x,y-.634,1.004,.361)
for i,(fabric,rock,detail) in enumerate([('a7162b','ba7646','db9954'),('195eab','687ca4','98acbe'),('ac275e','aa708d','d8a3a0')]):
 x=(i-1)*6.66
 wall=mat('stone '+rock,rock,.09,.77);trim=mat('trim '+detail,detail)
 cloth=mat('velvet '+fabric,fabric,.16,.34)
 for z,w,d,h,m in [(.112,5.693,2.586,.222,masonry),(.219,5.6,2.513,.107,copper),(.319,5.52,2.49,.151,trim)]:
  box(x,0,z,w,d,h,m,.084)
 for j in range(5):
  y=-1.245-.128*j;z=.349-j*.068
  box(x,y,z,1.945+.111*j,.187,.104,wall,.02)
  box(x,y,z+.058,1.161,.18,.054,cloth,.017)
  for sign in [-1,1]:box(x+.524*sign,y,z+.095,.046,.177,.022,gold,.004)
 for sign in [-1,1]:
  tower(x+sign*2.072,.207,i,wall,trim,cloth)
  xx=x+sign*1.522
  for z,r,h,m in [(.546,.235,.34,masonry),(.735,.252,.08,copper),(.894,.153,.298,amber),(1.076,.192,.069,ink)]:
   cyl(xx,-.931,z,r,h,m,8)
  fire(xx,-1.242,1.145,11,.29)
 gate(x,wall,cloth)
 for j in range(13):
  a=j*pi/12
  u=.708*cos(a)
  box(x+u,-.742,1.38+.713*sin(a),.226,.421,.225,trim if j%2 else wall,.019,-a)
 for s in [-1,1]:
  for j in range(4):box(x+.71*s,-.726,.506+j*.242,.236,.424,.238,wall,.017)
  for j in range(3):box(x+s*(.104+j*.207),-.682,.938,.204,.193,1.111,wood,.014)
  for z in [.604,1.27]:box(x+s*.319,-.801,z,.603,.06,.095,ink)
  ball(x+.169*s,-.887,.933,.065,.064,.069,gold)
 box(x,-.775,2.308,.643,.199,.642,cloth,.082,.785)
 crest(x,-.921,2.313,.68)
 fire(x,-1.287,2.44,5,.21)
area(-6,-7,9,(0,0,1),6,1411,(1,.62,.38))
area(7,3,8,(0,0,1),5,1510,(.37,.53,1))
area(8,-5,4,(6,0,1),4,426,(1,.627,.51))
bpy.ops.object.light_add(type='SUN')
sun=bpy.context.object;sun.data.energy=1.95;sun.data.color=(1,.73,.49);sun.data.angle=.14
sun.rotation_euler=Vector((1.62,-1.18,-1)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-12,13.3))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=19.98
cam.rotation_euler=(Vector((0,-.03,1.38))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=str(out/'bastions.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Bastions.blend'))
bpy.ops.render.render(write_still=True)
