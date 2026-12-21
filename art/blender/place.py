"""Seventh place insert. Run field.py -- tour-place."""
def set_table():
 for i in range(16):
  slab(['plank','cedar','wood'][i%3],640,-460+i*112,0,2000,111,34,5)
 for m,w,z in [('brass',640,18),('teal',634,20),('gold',586,21),('teal',581,22)]:
  slab(m,656,440,z,w,1920,3,1,-.145)
 for i in range(36):
  a=i*pi/18
  for d in [-1,1]:
   slab('brass',656+d*301+math.sin(.145)*(i-18)*36,440-(i-18)*36*T,24,10,8,2,1,pi/4)
 for m,z,r,h in [('leather',43,273,34),('gold',62,271,9),('nightblue',68,262,11),('linen',75,249,14),('brass',82,213,2),('cream',84,208,5)]:
  drum(m,632,467,z,r,h)
 for x,y in [(632,441)]:
  bpy.ops.object.select_all(action='DESELECT')
  bpy.ops.import_scene.gltf(filepath=str(base/'golden-spoon.glb'))
  obj=next(o for o in bpy.context.selected_objects if o.type=='MESH')
  obj.data.transform(obj.matrix_world);obj.parent=None;obj.matrix_world.identity()
  verts=obj.data.vertices
  box=[(min(v.co[k] for v in verts),max(v.co[k] for v in verts)) for k in range(3)]
  i,j,k=sorted(range(3),key=lambda a:box[a][0]-box[a][1])
  centre=Vector(tuple((lo+hi)/2 for lo,hi in box))
  for v in verts:
   a=v.co-centre
   X,Y,Z=Vector((a[i],a[j],a[k]))*4.55/(box[i][1]-box[i][0])
   # A crease where the pantry door came down on the neck. Arc length
   # stays constant through the buckle, preserving the chased finial.
   pivot=-.34
   s=max(0,X-pivot)
   theta=min(1.14,s/.3*1.14)
   extension=max(0,s-.3)
   r=.3/1.14
   v.co=Vector((min(X,pivot)+(r+Y)*sin(theta)+extension*cos(theta),
                (r+Y)*cos(theta)-r-extension*sin(theta),Z))
  obj.rotation_mode='XYZ';obj.rotation_euler=(0,0,.695);obj.location=point(x+7,y+19,87-100*min(v.co.z for v in verts))
  obj.data.update();obj.data.materials.clear();obj.data.materials.append(mat['gold'])
  for face in obj.data.polygons:face.use_smooth=True;face.material_index=0
  bpy.context.view_layer.objects.active=obj;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
  bs=mat['gold'].node_tree.nodes.get('Principled BSDF')
  bs.inputs['Metallic'].default_value=.84;bs.inputs['Roughness'].default_value=.26
 for x,y,h in [(168,229,146),(232,140,185),(1095,255,112),(1180,204,150),(951,38,108)]:
  for m,z,r,l in [('bronze',30,63,16),('gold',44,52,15),('linen',52+h/2,36,h),('cream',52+h,37,13),('leather',70+h,4,26)]:
   drum(m,x,y,z,r,l)
  ball('lamp',x,y,91+h,25,26,58);light(x,y,109+h,114,(1,.33,.05),27)
 for x,y in [(280,520),(178,458),(1052,610),(787,158)]:
  ball('bread',x,y,74,176,140,119)
  for i in range(3):
   geom('peach','ball',x+35*(i-1),y,128-6*abs(i-1),14,81,8,rz=-.36)
  for i in range(18):
   a=random.random()*pi*2
   ball('linen',x+51*cos(a),y+29*sin(a),120,6,9,6)
 for i in range(155):
  x=random.uniform(275,1005);y=random.uniform(150,755)
  dist=math.hypot(x-632,(y-467)/T)
  if 204<dist<282:continue
  h=89 if dist<=204 else 26
  if h==89 and random.random()<.75:continue
  r=random.randrange(2,9);ball('bread' if i%3 else 'linen',x,y,h,r,r,r)
