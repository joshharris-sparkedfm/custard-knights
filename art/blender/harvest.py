"""Bake the Meshy supper bell and seven miniature layers for the live maps."""
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
base_dir=Path(__file__).resolve().parent
libcourt=(base_dir/'court.py').read_text('utf-8-sig')
exec(libcourt[:libcourt.index('for i,wall,roof')].replace('0,4-4*','0,2-4*'))
tile(0,'Supper bell | Meshy T2.5',.06,.09)
bpy.ops.import_scene.gltf(filepath=str(base_dir/'supper-bell.glb'))
bell=next(o for o in bpy.context.selected_objects if o.type=='MESH')
bell.data.transform(bell.matrix_world)
bell.matrix_world.identity()
bell.parent=p
vs=bell.data.vertices
lo=Vector(tuple(min(v.co[k] for v in vs) for k in range(3)))
hi=Vector(tuple(max(v.co[k] for v in vs) for k in range(3)))
for v in vs:v.co=(v.co-(hi+lo)*.5)*3.2/max(hi-lo)
bell.location=(0,0,0)
bell.rotation_mode='XYZ'
bell.rotation_euler=(0,0,0)
bell.scale=(1,1,1)
bell.data.update()
bell.data.materials.clear()
for mat in ['gold','bread','custard']:bell.data.materials.append(M[mat])
for f in bell.data.polygons:
 f.use_smooth=True
 z=f.center.z
 f.material_index=1 if -.94<z<-.78 else 2 if z< -1.02 or .52<z<.63 else 0
print('bell',len(bell.data.polygons),lo,hi)
outline=bell.copy();outline.data=bell.data.copy();sc.collection.objects.link(outline)
outline.data.materials.clear();outline.data.materials.append(INKM)
for v,n in zip(outline.data.vertices,[v.normal.copy() for v in outline.data.vertices]):v.co+=n*.033
outline.data.flip_normals()
tile(1,'Flour mill, empty hub',0,.2)
exec(libcourt[libcourt.index('ring((0,0,-.425)'):libcourt.index('for i in range(4):\n a=.56')])
tile(2,'Sails',0,0)
for j in range(4):
 a=j*pi/2
 def stave(d,w,h,y,m):block((d*sin(a),y,d*cos(a)),(w,.04,h),m,a)
 stave(.88,.052,.892,0,'wood')
 stave(1.22,.165,.55,-.05,'cream')
 for d in [.7,1.06,1.4,1.74]:stave(d,.2,.026,-.117,'leather')
ring((0,-.2,0),.23,.19,'gold',side=True)
tile(3,'Duck on the ford',.33,.38)
bead((0,0,-.43),(1.22,.75,.74),'cream')
bead((.67,0,.39),(.679,.668,.646),'cream')
bead((1.32,-.04,.274),(.419,.374,.199),'gold')
bead((.874,-.61,.491),(.108,.109,.141),'slate')
bead((-.32,-.603,-.408),(.71,.247,.356),'bread')
tile(4,'River lantern',.28)
for z,r,h,m in [(-1.21,.32,.18,'slate'),(-.47,.15,1.6,'wood'),(.17,.64,.16,'gold'),(.66,.462,.882,'custard'),(1.157,.642,.21,'port')]:ring((0,0,z),r,h,m)
for i in range(6):ring((.472*sin(i*pi/3),.472*cos(i*pi/3),.66),.042,.911,'leather')
ring((0,0,1.398),.618,.397,'port',.071)
tile(5,'Crate of apples',-.16,.4)
block((0,0,-.545),(1.39,.71,.692),'leather')
for j in range(3):block((0,-.72,-.959+.42*j),(1.4,.12,.149),'wood')
for i in range(9):bead(((i%3-1)*.806,(i//3-1)*.572,.28+.21*sin(i)),(.449,)*3,'port' if i%3 else 'leaf')
tile(6,'Water lilies',0,.66)
for x,y,r in [(-.75,-.42,.78),(.421,.343,.953),(.95,-.51,.62)]:ring((x,y,-.3),r,.1,'leaf')
for i in range(6):bead((.42+.35*sin(i),.35+.35*cos(i),-.077),(.299,.285,.322),'cream')
bead((.42,.35,.109),(.26,)*3,'gold')
tile(7,'Round of bread',0,.4)
bead((0,0,0),(1.58,1.32,.971),'bread')
for x in [-.66,0,.66]:bead((x,-.51,.642-abs(x)*.1),(.104,.506,.248),'cream')
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=16
sc.render.resolution_x=2048
sc.render.resolution_y=1024
sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'harvest.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/harvest/harvest.blend'))
bpy.ops.render.render(write_still=True)
