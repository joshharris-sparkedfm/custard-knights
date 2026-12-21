"""A guest at the seventh place. Run through armour.py so the same export,
material slots and real-time camera are used for films and gameplay."""
for name,rgb in [('velour',(.099,.057,.157)),('binding',(.185,.119,.205)),('lantern',(.92,.596,.04)),('void',(.004,.002,.012)),('amethyst',(.065,.036,.106))]:
 M[name]=flat(name,rgb)
def mantle(name,rows,material,joint):
 # Each ring gives height, lateral/depth radii, centre, amplitude of the pleats.
 count=48;points=[];quads=[]
 for z,w,d,x0,y0,pleat in rows:
  for k in range(count):
   a=k*2*pi/count
   wave=pleat*(cos(8*a+.36)+.32*cos(13*a))
   points.append((x0+(w+wave)*sin(a),y0-(d+wave)*cos(a),z+.41*wave))
 for j in range(len(rows)-1):
  for k in range(count):
   v=j*count+k;u=j*count+(k+1)%count
   quads.append((v,u,u+count,v+count))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(points,[],quads);mesh.update()
 ob=bpy.data.objects.new(name,mesh);sc.collection.objects.link(ob)
 socket(finish(ob,M[material]),joint)
def velvet(pos,size,material,joint):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,location=pos)
 ob=bpy.context.object;ob.scale=size
 return socket(finish(ob,M[material]),joint)
def guest():
 mantle('Eight pleat coat',[(.108,.01,.01,0,.1,0),(.096,.739,.577,0,.13,.019),
  (.139,.794,.636,0,.13,.039),(.204,.789,.638,0,.121,.04),(.275,.76,.618,0,.102,.04),
  (.57,.627,.512,0,.065,.028),(.875,.527,.45,0,.04,.012),(1.10,.382,.388,0,.02,.008),(1.22,.01,.01,0,0,0)],'velour',8)
 mantle('Grosgrain hem',[(.139,.797,.639,0,.13,.039),(.173,.801,.644,0,.126,.039),(.188,.798,.641,0,.123,.04)],'binding',8)
 # Rounded silhouette rising to a tip curled forward towards the table.
 mantle('Cowl',[(.961,.01,.01,0,.09,0),(1.015,.342,.34,0,.063,0),
  (1.09,.49,.478,0,.045,0),(1.185,.602,.583,0,.033,0),(1.341,.677,.643,0,.032,0),
  (1.533,.721,.705,0,.027,.001),(1.718,.695,.68,0,.033,.003),(1.859,.643,.633,0,.035,.004),
  (2.008,.554,.54,0,.018,.007),(2.132,.428,.427,0,0,.009),
  (2.226,.25,.261,-.024,-.075,.008),(2.292,.167,.169,-.05,-.14,.006),
  (2.351,.115,.111,-.067,-.218,.003),(2.407,.068,.07,-.094,-.309,0),
  (2.436,.01,.01,-.119,-.372,0)],'velour',7)
 velvet((0,-.501,1.605),(.591,.289,.527),'amethyst',7)
 velvet((0,-.55,1.608),(.572,.277,.506),'binding',7)
 velvet((0,-.593,1.603),(.564,.267,.477),'void',7)
 for s in [-1,1]:
  j=1 if s<0 else 2
  orb((s*.224,-.184,.099),(.17,.239,.114),'amethyst',j)
  orb((s*.196,-.844,1.628),(.06,.035,.121),'lantern',10)
  orb((s*.196-.012,-.875,1.669),(.023,.011,.049),'eyew',10)
  orb((s*.51,-.226,.823),(.177,.202,.242),'amethyst',j+2)
  orb((s*.516,-.294,.836),(.158,.179,.21),'binding',j+2)
 velvet((-.12,-.352,2.448),(.123,.121,.138),'gold',11)
 orb((-.148,-.444,2.506),(.04,.023,.049),'cream',11)
 orb((0,-.426,1.002),(.152,.086,.143),'amethyst',0)
 velvet((0,-.462,1.02),(.127,.081,.124),'gold',0)
 orb((-.022,-.535,1.061),(.043,.021,.046),'cream',0)
group('visitor',guest)
def half():
 orb((0,-.742,.81),(.285,.224,.239),'bread',12)
 for dx in [-.067,.063]:
  orb((dx,-.831,1.01),(.033,.11,.029),'cream',12).rotation_euler.y=.38
 orb((-.228,-.753,.81),(.078,.189,.172),'cream',12)
group('portion',half)
# A velvet cushion matching the one in the close-up.
def cushion():
 for z,r,h,m in [(-.57,.838,.132,'leather'),(-.49,.851,.078,'gold'),(-.363,.685,.218,'wood'),(-.237,.836,.108,'gold'),(-.145,.775,.108,'candyred')]:
  cyl('Plinth',(0,0,z),r,h,M[m],verts=32)
 orb((0,0,-.074),(.795,.795,.145),'team')
 for i in range(12):
  a=i*pi/6
  orb((.685*sin(a),.685*cos(a),-.373),(.058,.058,.064),'gold')
group('cushion',cushion)


# A shared bread socket for the whole bridge loaf and its saved half.
# The face of the cut is cream crumb, with tiny toasted air pockets.
def bread_piece(cut):
 rings=[(0,1),(.081,.986),(.17,.917),(.253,.78),(.321,.579),(.368,.323),(.392,.046)]
 if not cut:rings=[(-x,r) for x,r in rings[:0:-1]]+rings
 offset=-.147 if cut else 0
 count=28
 points=[];faces=[]
 for x,r in rings:
  for k in range(count):
   a=k*2*pi/count
   points.append((x+offset,.245*r*cos(a),.226*r*sin(a)))
 for i in range(len(rings)-1):
  for k in range(count):
   low=i*count+k
   nxt=i*count+(k+1)%count
   faces.append((low,nxt,nxt+count,low+count))
 faces.append(tuple(range(len(points)-count,len(points))))
 faces.append(tuple(reversed(range(count))))
 mesh=bpy.data.meshes.new('Crust')
 mesh.from_pydata(points,[],faces);mesh.update()
 ob=bpy.data.objects.new('Crust',mesh);sc.collection.objects.link(ob)
 socket(finish(ob,M['bread']),12)
 if cut:
  orb((offset-.003,0,0),(.018,.229,.202),'cream',12)
  for y,z,r in [(-.102,.07,.017),(.054,-.132,.012),(.143,.03,.012),(.06,.095,.021),(-.11,-.05,.023),(-.028,.118,.012),(.041,-.041,.014)]:
   orb((offset-.021,y,z),(.004,r,.81*r),'bread',12)
 for x in ([.09,.216] if cut else [-.205,-.067,.067,.205]):
  orb((offset+x,-.048,.215-.32*x*x),(.023,.106,.025),'cream',12).rotation_euler.z=-.325
group('wholeBun',lambda:bread_piece(False))
group('halfBun',lambda:bread_piece(True))
