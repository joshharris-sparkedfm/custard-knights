"""Company insignia and role equipment. Parts follow the upper body in live play."""
def petal(name,base,tip,r,mat):
 # Raised ridge, broad shoulders, tapered ends. One shared profile for the
 # gilt sun rays, porcelain grains and scalloped vanes.
 a,b=Vector(base),Vector(tip);axis=(b-a).normalized()
 cross=axis.cross(Vector((0,1,0))).normalized()
 mid=a.lerp(b,.55)
 v=[a,mid+cross*r,b,mid-cross*r,mid+Vector((0,-r*.72,0)),mid+Vector((0,r*.72,0))]
 faces=[(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)]
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],faces)
 ob=bpy.data.objects.new(name,me);sc.collection.objects.link(ob)
 ob.parent=ROOT;me.materials.append(M[mat])
def mantle(house):
 for d in [-1,1]:
  x=.539*d
  if house=='custardia':
   # Gilded fan over a fluted cuirass.
   cyl('crown edge',(x,0,1.047),.339,.12,M['gold'],r2=.304,verts=10)
   cyl('sun plate',(x,0,1.129),.326,.15,M['team'],r2=.21,verts=10)
   for j in range(4):
    t=.16+j*.38
    petal('sun ray',(x,-.30,1.035),(x+d*.415*cos(t),-.22,1.065+.281*sin(t)),.056,'gold')
   cyl('clasp',(x,-.32,1.061),.078,.048,M['plume'],rot=(pi/2,0,0),verts=8)
  elif house=='rice':
   # Three overlapping porcelain lames, cool enamel between them.
   for i in range(3):
    u=x+d*(.097-.036*i);r=.313-i*.018;z=.903+i*.109
    cyl('lame lip',(u,0,z),r,.045,M['cream'],r2=r+.01,verts=10)
    cyl('lame',(u,0,z+.059),r+.01,.088,M['team'],r2=r-.052,verts=10)
    petal('rice grain',(u,-r,.953+i*.107),(u+d*.18,-r+.05,1.028+i*.107),.049,'cream')
  else:
   # Three swept, two-tone wing tips on each shoulder.
   cyl('wing cuff',(x,0,1.016),.337,.15,M['team'],r2=.292,verts=10)
   for j in range(3):
    a=(d*.53,-.266+j*.096,.99+j*.055)
    b=(d*(.91+.077*j),.036+j*.114,1.11+j*.19)
    petal('wing',a,b,.141,'cream' if j%2==0 else 'plume')
    petal('spine',(a[0],a[1]-.082,a[2]),(b[0],b[1]-.053,b[2]),.038,'gold')
   cyl('clasp',(x,-.33,1.052),.088,.046,M['gold'],rot=(pi/2,0,0),verts=8)
def tools(role):
 if role=='ranger':
  # Diagonal leather quiver beyond the cape, with visible fletching.
  for z,r,h,m in [(1.02,.144,.67,'leather'),(1.306,.155,.07,'gold'),(.747,.153,.06,'gold')]:
   cyl('quiver',(-.48-.38*(z-1),.486,z),r,h,M[m],rot=(0,-.37,0),verts=9)
  for i in [-1,0,1]:
   x=-.674+.073*i
   cyl('shaft',(x,.491,1.49-i*.067),.019,.48,M['gold'],rot=(0,-.36,0),verts=6)
   petal('feather',(x-.016,.49,1.506-i*.067),(x-.107,.49,1.779-i*.067),.05,'cream')
 elif role=='engineer':
  cyl('mallet haft',(.40,.563,1.013),.053,1.16,M['wood'],rot=(0,.50,0),verts=8)
  for d in [-1,1]:
   u=.583+.189*d
   cyl('mallet head',(u,.548,1.362-.104*d),.152,.27,M['mail'],rot=(0,pi*.5+.50,0),verts=8)
   cyl('mallet face',(u+.092*d,.548,1.362-.158*d),.16,.052,M['gold'],rot=(0,pi*.5+.50,0),verts=8)
 elif role=='support':
  cyl('roll',(0,.605,.879),.172,.93,M['cream'],rot=(0,pi/2,0),verts=10)
  for d in [-1,1]:
   cyl('strap',(d*.282,.605,.879),.19,.085,M['leather'],rot=(0,pi/2,0),verts=10)
   cyl('cap',(d*.464,.605,.879),.12,.029,M['team'],rot=(0,pi/2,0),verts=10)
for h in ['custardia','rice','angel']:group('mantle_'+h,lambda:mantle(h))
for job in ['ranger','engineer','support']:group('pack_'+job,lambda:tools(job))
