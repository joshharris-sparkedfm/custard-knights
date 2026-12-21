"""Build the playable diorama kit. Run in Blender 5.2, with the Meshy originals here."""
import bpy, math, struct, base64, json
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parent
root=base.parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
palette=['bc8075','ffe2a5','483047','ae3045','ed8a42','ffc553','fff4b1','387b66','90b651','592e40','518ba3','ffde8d']
mats=[]
for i,c in enumerate(palette):
 m=bpy.data.materials.new('Guild %02d'%i);m.diffuse_color=tuple((int(c[j:j+2],16)/255)**2.2 for j in (0,2,4))+(1,);mats.append(m)
data={};parts=[]
def finish(i,bevel=0):
 o=bpy.context.object
 o.data.materials.append(mats[i])
 if bevel:
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  b=o.modifiers.new('Worn corners','BEVEL');b.width=bevel;b.segments=1
 parts.append(o)
def box(x,y,z,w,d,h,i,b=.025,a=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(0,a,0))
 bpy.context.object.scale=(w,d,h);finish(i,b)
def cone(x,y,z,r,t,h,i,n=10):
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=t,depth=h,location=(x,y,z));finish(i)
def blob(x,y,z,r,i,sy=1,sz=1):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=(x,y,z))
 bpy.context.object.scale=(1,sy,sz);finish(i)
def export(key):
 bpy.context.view_layer.update()
 deps=bpy.context.evaluated_depsgraph_get()
 packed=bytearray()
 for o in parts:
  ev=o.evaluated_get(deps);mesh=ev.to_mesh();mesh.calc_loop_triangles()
  coords=[ev.matrix_world@v.co for v in mesh.vertices]
  for tri in mesh.loop_triangles:
   mat=int(mesh.materials[tri.material_index].name[-2:])
   a,b,c=[coords[j] for j in tri.vertices]
   normal=(b-a).cross(c-a).normalized()
   if normal.length<.5:continue
   for v in (a,b,c):
    packed.extend(struct.pack('<hhhhbbbb',*[round(k*4096) for k in v],mat,*[round(k*126) for k in normal],0))
  ev.to_mesh_clear()
 for o in parts:o.location.x+=len(data)*3;o.name=key
 parts.clear()
 data[key]=base64.b64encode(packed).decode()
 print(key,len(packed)//36)
def meshy(name,span,z):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base/(name+'.glb')))
 objects=[o for o in bpy.context.selected_objects if o.type=='MESH']
 vs=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
 low=Vector([min(v[k] for v in vs) for k in range(3)])
 high=Vector([max(v[k] for v in vs) for k in range(3)])
 center=(high+low)/2;center.z=low.z
 for o in objects:
  o.data.transform(o.matrix_world);o.parent=None;o.matrix_world.identity()
  for v in o.data.vertices:v.co=(v.co-center)*(span/max(high-low))+Vector((0,0,z))
  o.data.materials.clear()
  for m in mats:o.data.materials.append(m)
  o.data.update()
  for f in o.data.polygons:
   x,y,h=f.center
   f.material_index=(5 if h>z+.06 else 4) if name=='supper-bell' else (3 if h>.69*span and abs(x)>.17*span else 5 if .63*span<h<.69*span else 9 if abs(x)<.18*span and h<.51*span else 0)
  parts.append(o)
def wall():
 box(0,0,.28,.994,.945,.56,0,.055)
 box(0,0,.12,1,.98,.16,2)
 box(0,0,.54,.995,.96,.12,9)
 box(0,0,.65,.996,.99,.18,1,.045)
 for x in (-.25,.25):box(x,.265,.80,.38,.40,.23,1,.04)
wall();export('wall')
wall()
box(0,-.50,.40,.46,.06,.52,3)
box(0,-.55,.45,.16,.055,.16,5,.014,.785)
box(0,0,.79,.81,.72,.15,2)
cone(0,0,.91,.39,.30,.14,5,8)
cone(0,0,1.04,.30,.13,.21,3,8)
blob(0,0,1.19,.115,6)
export('pier')
for high in (False,True):
 h=1.24 if high else .87
 cone(0,0,.49,.54,.435,.98,0,12)
 cone(0,0,h*.5,.45,.424,h,0,12)
 for z,r,m in [(.10,.54,2),(.22,.50,1),(h-.11,.48,2),(h,.55,1),(h+.12,.58,5)]:
  cone(0,0,z,r,r-.02,.13,m,12)
 for a in [-.92,0,.92]:
  for r,w,k in [(.43,.155,2),(.45,.085,6)]:
   box(math.sin(a)*r,-math.cos(a)*r,h-.40,w,.092,.31 if k==2 else .23,k,.018)
 for i in range(3):
  r=.65-i*.17;cone(0,0,h+.27+i*.20,r,r-.265,.32,3 if i!=1 else 4,12)
 cone(0,0,h+.87,.19,.015,.40,3)
 blob(0,0,h+1.05,.10,5)
 if high:
  cone(0,0,h+1.31,.028,.028,.54,5,6)
  for j in range(5):
   box(.085+j*.16,math.sin(j*1.5)*.04,h+1.41-j*.024,.18,.061,.35-j*.044,3,.008)
  blob(0,0,h+1.64,.066,5)
 export('standard' if high else 'spire')
for i in range(3):
 for j in range(3):
  x=(i-1)*.315;y=(j-1)*.29;z=.35+math.sin(i+j*2)*.065
  blob(x,y,z,.325,7 if (i+j)%3 else 8,.94,1.25)
  blob(x+.06,y-.04,z+.19,.17,8)
  if (i+j)%2==0:blob(x-.04,y-.121,z+.28,.087,11)
export('hedge')
cone(0,0,.20,.135,.11,.40,9)
for n in range(4):
 cone(0,0,.55+n*.29,.61-n*.104,.07,.82,7 if n%2==0 else 8)
 cone(0,0,.71+n*.29,.42-n*.071,.033,.58,8)
export('pine')
for x,y,z,r in [(-.25,0,.38,.24),(.245,.12,.51,.257),(0,-.10,.48,.223)]:
 cone(x,y,z,r*.75,r,z*2,10,5);cone(x,y,2*z+.12,r,.008,.24,1,5)
export('crystal')
for x,r,h in [(-.22,.2,.76),(.2,.24,1.14)]:
 cone(x,0,h*.5,r,r*.8,h,9)
 for k in (.12,h-.25,h):cone(x,0,k,r*1.12,r*1.12,.13,4)
 cone(x,0,h+.076,r*.8,r*.8,.024,2)
export('kiln')
wall();meshy('supper-bell',.80,.88);export('belfry')
meshy('guild-gate',2.5,0);export('guild')
(root/'game/gilded-models.js').write_text('// Generated by art/blender/gilded.py\nwindow.CKGuildKit='+json.dumps(data,separators=(',',':'))+';\n')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'build/gilded/Guild.blend'))
