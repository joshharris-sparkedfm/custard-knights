"""Shared head socket. Keep the custard spill only on the original order's six helms."""
for key in list(GROUPS):
 if key.startswith(('helm_','open_')):
  clean=[n for n in GROUPS[key] if not n.startswith(('cherry','custard'))]
  assert len(clean)<len(GROUPS[key]),key
  prefix,suffix=key.split('_',1)
  GROUPS[prefix+'_plain_'+suffix]=clean

def rice_pudding():
 # Blue porcelain rim with two ivory bands. A shallow bowl seats the grains.
 lathe('porcelain',[(.36,1.82),(.53,1.91),(.582,2.04),(.58,2.087),(.516,2.078),(.461,1.96),(.34,1.94)],M['fish'],steps=32)
 for z,r in [(1.94,.548),(2.075,.585)]:
  lathe('slip',[(r-.01,z-.022),(r+.004,z-.015),(r+.004,z+.013),(r-.01,z+.015)],M['cream'],steps=32)
 sphere('pudding',(0,0,2.063),(.562,.562,.196),M['cream'])
 for r,n,z in [(.47,17,2.152),(.337,12,2.206),(.178,7,2.245)]:
  for i in range(n):
   a=2*pi*i/n+r*3.8
   grain=sphere('kernel',(r*cos(a),r*sin(a),z+.016*sin(7*a)),(.098,.07,.056),M['cream'])
   center_mesh(grain).rotation_euler=(.43*cos(4*a),.21*sin(5*a),a+1.1+.76*sin(5*a))
 sphere('preserve',(0,-.195,2.274),(.18,.171,.066),M['candyred'])
 for i in range(5):
  a=i*2*pi/5
  sphere('jam',(cos(a)*.106,-.195+.115*sin(a),2.308),(.078,.064,.066),M['candyred'])
group('dessert_rice',rice_pudding)

def angel_delight():
 # Pipe one continuous scalloped ribbon of strawberry mousse into a rose cup.
 lathe('cup',[(.375,1.826),(.532,1.935),(.54,1.99),(.49,2.)],M['plume'],steps=32)
 lathe('cupEdge',[(.522,1.904),(.546,1.934),(.544,1.96),(.531,1.963)],M['cream'],steps=32)
 sphere('mousse',(0,0,2.011),(.51,.51,.211),M['plume'])
 verts=[];faces=[]
 count=108;segments=16
 for i in range(count+1):
  u=i/count;theta=-pi*.36+u*pi*5.76
  r=.422*(1-u)**.91
  x=r*cos(theta)+.106*u**9;y=r*sin(theta)-.072*u
  z=1.97+.429*u+.138*u**9
  thick=.165*(1-.38*u)*(1-.981*u**9)*min(1,.1+i*.22)
  for j in range(segments):
   a=j*2*pi/segments
   d=thick*(1+.11*cos(6*a+2*theta))
   verts.append((x+d*cos(a)*cos(theta),y+d*cos(a)*sin(theta),z+d*.856*sin(a)))
   if i>0:
    lo=(i-1)*segments;hi=i*segments;k=(j+1)%segments
    faces.append((lo+j,hi+j,hi+k,lo+k))
 me=bpy.data.meshes.new('Star nozzle');me.from_pydata(verts,[],faces);me.update()
 ob=bpy.data.objects.new('Raspberry swirl',me);sc.collection.objects.link(ob)
 finish(ob,M['plume'],sub=0,parent=ROOT)
 for k in range(9):
  a=-pi*.93+k*.36
  sphere('sugar',(.51*cos(a),.51*sin(a),2.088+.041*cos(5*a)),(.034,.034,.029),M['cream'])
group('dessert_angel',angel_delight)

# Keep the short crests visible behind the taller bowls. Anchor their roots
# at helmet height so loose helmets retain a complete crest from every angle.
for key in ('plume_brush','plume_mohawk'):
 for name in GROUPS[key]:
  ob=bpy.data.objects[name]
  if ob.type!='MESH':continue
  ob.location.y+=.12
  for v in ob.data.vertices:
   z=v.co.z+ob.location.z
   v.co.z+=.32*min(1,max(0,(z-1.96)/.42))
