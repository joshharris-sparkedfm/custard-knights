"""Rind's flour store keys. The upper rim of the ring sits in his glove."""
def flour_keys():
 from mathutils import Vector
 def ring(loc,r,t,mat):
  bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=7,major_radius=r,minor_radius=t,location=loc,rotation=(pi/2,0,0))
  o=bpy.context.object
  o.data.materials.append(M[mat])
  for p in o.data.polygons:p.use_smooth=True
 ring((0,0,-.098),.128,.024,'gold')
 # Two wards with separate cuts on a brass hoop.
 for side in (-1,1):
  mat='bread' if side<0 else 'steel'
  top=Vector((side*.074,-side*.026,-.242))
  angle=-.38*side
  from mathutils import Matrix
  turn=Matrix.Rotation(angle,3,'Y')
  def at(x,z):return tuple(top+turn@Vector((x,0,z)))
  ring(at(0,0),.068,.021,mat)
  end=.391 if side>0 else .476
  for z,r,d,m in [(-end*.5-.043,.032,end,mat),(-.098,.049,.043,'gold'),(-end+.018,.042,.042,'gold')]:
   cyl('shaft',at(0,z),r,d,M[m],rot=(0,angle,0),verts=10)
  for z,w in [(end-.12,.083),(end-.052,.064 if side>0 else .092)]:
   ob=center_mesh(cube('ward',at(side*w,-z),(w,.036,.026),M[mat],bevel=.011,smooth=False))
   ob.rotation_euler=(0,angle,0)
 # Red wax seal on the chain.
 cyl('wax',(0,-.059,-.201),.064,.041,M['candyred'],rot=(pi/2,0,0),verts=12)
 cyl('seal',(0,-.085,-.201),.032,.024,M['gold'],rot=(pi/2,0,0),verts=6)
group('flourKeys',flour_keys)
