"""Everything High Tea and The Cold Shoulder need that is not a floor: bloomers, a weathercock, a ham and the larder."""
# blender -b --factory-startup -P art/blender/kitchens.py            every cell, into build/chapel/kitchens
# blender -b --factory-startup -P art/blender/kitchens.py -- 0 9 14   just those cells
# ffmpeg -i build/chapel/kitchens/cell-%02d.png -vf tile=5x4 -frames:v 1 -quality 86 game/kitchens.webp
from pathlib import Path
src=Path(__file__).with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
from mathutils import Matrix
out=root/'build/chapel/kitchens'
out.mkdir(parents=True,exist_ok=True)
only=[int(a) for a in sys.argv[sys.argv.index('--')+1:] if a.isdigit()] if '--' in sys.argv else []
sc.cycles.samples=40;sc.cycles.max_bounces=7;sc.cycles.transparent_max_bounces=8;sc.render.threads_mode='FIXED';sc.render.threads=6
sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x=sc.render.resolution_y=320;sc.render.resolution_percentage=100
sc.world.color=(.16,.17,.27)
linen=mat('Best linen','fff3dc',0,.72);lace=mat('Lace','ffffff',0,.8);ribbon=mat('Ribbon','e8456b',0,.36)
coral=mat('Coral cotton','f2664c',0,.66);stripe=mat('Cream stripe','ffe9bd',0,.66)
steel=mat('Chain mail','7f95b8',.55,.38);shade=mat('Old mail','56698f',.6,.42)
patch=[mat('Patch'+str(i),c,0,.7) for i,c in enumerate(['4a8fb0','f0b23f','6fa35c'])]
copper=mat('Weathered copper','d9803a',.62,.3);leafgold=mat('Gold leaf','ffc04a',.6,.24);verdigris=mat('Verdigris','3f8f83',.3,.5)
fat=mat('Ham fat','ffe2cf',0,.4);bone=mat('Bone','fff4dc',0,.45);clove=mat('Clove','4a1c14',0,.5);paper=mat('Butcher paper','ffffff',0,.75)
rope=mat('String','e9cf9c',0,.8);sausage=mat('Sausage','c04a36',0,.3);rind=mat('Rind','e8932c',0,.42);curd=mat('Cheese','ffcf55',0,.4)
snow=mat('Snow','eef8ff',0,.75);frost=mat('Frost','bfe6f7',0,.3)
q=frost.node_tree.nodes.get('Principled BSDF').inputs;q['Emission Color'].default_value=(.30,.68,.92,1);q['Emission Strength'].default_value=.42 # Light goes through an icicle, right down to the point.
pan=mat('Copper pan','c9682f',.7,.26)
def clear():
 for o in list(sc.objects):bpy.data.objects.remove(o,do_unlink=True)
def smooth(o):
 for p in o.data.polygons:p.use_smooth=True
 return o
def mesh(name,verts,faces,mats,index=None,soft=True):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 o=bpy.data.objects.new(name,m);sc.collection.objects.link(o)
 for a in mats:m.materials.append(a)
 for i,p in enumerate(m.polygons):
  if index:p.material_index=index(i)
  p.use_smooth=soft
 return o
def rod(a,b,r,m,n=12):
 a,b=Vector(a),Vector(b);d=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d.length,location=(a+b)/2)
 o=finish(m);o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return smooth(o)
def tube(points,r,m):
 c=bpy.data.curves.new('Line','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3
 s=c.splines.new('NURBS');s.points.add(len(points)-1);s.use_endpoint_u=True;s.order_u=3
 for p,q in zip(s.points,points):p.co=(*q,1)
 o=bpy.data.objects.new('Line',c);sc.collection.objects.link(o);c.materials.append(m);return o
# ---------- bloomers ----------
# Two legs full of air. u runs from the cuff (0) to the waist (1), a runs round the leg.
def cloth(side,a,u,fat=1):
 puff=sin(pi*min(1,u*.94+.09))**.62
 r=(.36+.52*puff)*fat*(1-.22*max(0,u-.72)/.28)
 gather=.052*(1-.86*puff)+.012
 r*=1+gather*cos(15*a+side)+.02*sin(3*a+u*4+side*2)
 x=side*(.60*fat*(1-u)**.8+.29*fat);
 return Vector((x+r*cos(a)*1.02,r*sin(a)*.92,.18+1.62*u+.05*sin(2*a+side)))
def spot(side,a,u,fat,lift=.01):
 p=cloth(side,a,u,fat);d=.03
 n=(cloth(side,a+d,u,fat)-cloth(side,a-d,u,fat)).cross(cloth(side,a,min(1,u+d),fat)-cloth(side,a,u-d,fat)).normalized()
 return p+n*lift,n
def turnTo(o,p,n,turn=0):
 o.matrix_world=Matrix.Translation(p)@n.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(turn,4,'Z')
 return o
def disc(p,n,r,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1);o=finish(m);o.scale=(r,r,r*.16);bpy.context.view_layer.update()
 s=o.scale.copy();turnTo(o,p,n);o.scale=s;return smooth(o)
def heart(p,n,r,m):
 pts=[]
 for i in range(36):
  t=i/36*2*pi;pts.append((r*sin(t)**3,r*(.8125*cos(t)-.3125*cos(2*t)-.125*cos(3*t)-.0625*cos(4*t)),.035))
 pts.append((0,0,.06*r+.035))
 o=mesh('Heart',pts,[(i,(i+1)%36,36) for i in range(36)],[m]);up=Vector((0,0,1));z=n.normalized();x=up.cross(z).normalized();y=z.cross(x)
 o.matrix_world=Matrix.Translation(p)@Matrix((x,y,z)).transposed().to_4x4();return o
def bloomers(kind):
 fat=1.16 if kind==3 else 1
 A,U=90,36
 for side in (-1,1):
  verts=[tuple(cloth(side,i/A*2*pi,j/U,fat)) for j in range(U+1) for i in range(A)]
  faces=[(j*A+i,j*A+(i+1)%A,(j+1)*A+(i+1)%A,(j+1)*A+i) for j in range(U) for i in range(A)]
  mats={0:[linen],1:[coral,stripe],2:[steel,shade],3:[linen]+patch}[kind]
  def pick(i,side=side):
   a,j=i%A,i//A
   if kind==1:return int(a//7.5)%2
   if kind==2:return ((a//5+j//3)%2)
   if kind==3:
    for n,(s,a0,a1,j0,j1) in enumerate([(-1,57,71,5,16),(1,70,85,17,28),(1,50,60,4,12)]):
     if s==side and a0<=a<a1 and j0<=j<j1:return n+1
   return 0
  o=mesh('Leg',verts,faces,mats,pick)
  mod=o.modifiers.new('Hem','SOLIDIFY');mod.thickness=.03
  # A frill round each cuff, ribbon threaded above it.
  F=132;edge=[]
  for j,(r,z) in enumerate([(.33,.21),(.43,.09),(.50,.0)]):
   for i in range(F):
    a=i/F*2*pi;w=(1+.05*j*cos(13*a))*r*fat;x=side*.89*fat
    edge.append((x+w*cos(a),w*sin(a)*.92,z+.018*j*sin(13*a)))
  frill=mesh('Frill',edge,[(j*F+i,j*F+(i+1)%F,(j+1)*F+(i+1)%F,(j+1)*F+i) for j in range(2) for i in range(F)],[lace if kind!=2 else leafgold])
  frill.modifiers.new('Hem','SOLIDIFY').thickness=.022
  bpy.ops.mesh.primitive_torus_add(major_segments=60,minor_segments=8,major_radius=.375*fat,minor_radius=.045,location=(side*.89*fat,0,.215));o=finish(ribbon if kind!=1 else gold);o.scale=(1,.92,1);smooth(o)
  bow(side*.89*fat,-.36*fat,.24,.15,ribbon if kind!=1 else gold)
  if kind==0:
   for j,u in enumerate([.2,.4,.6,.8]):
    for i in range(9):
     p,n=spot(side,(i+.5*(j%2))/9*2*pi,u,fat,.004);disc(p,n,.088 if u<.7 else .07,ribbon)
  if kind==2:
   for j,u in enumerate([.17,.36,.55,.74]):
    for i in range(12):
     p,n=spot(side,(i+.5*(j%2))/12*2*pi,u,fat,.01);disc(p,n,.05,leafgold)
  if kind==3:
   for a,u,r in ([(4.3,.62,.19),(5.35,.30,.17),(3.5,.36,.15),(5.7,.72,.14)] if side<0 else [(4.05,.36,.19),(3.5,.70,.14),(5.4,.33,.15)]):
    p,n=spot(side,a,u,fat,.0);heart(p,n,r,red)
   for s,a0,a1,j0,j1 in [(-1,57,71,5,16),(1,70,85,17,28),(1,50,60,4,12)]:
    if s!=side:continue
    ring=[(a,j0) for a in range(a0,a1+1,2)]+[(a1,j) for j in range(j0,j1+1,2)]+[(a,j1) for a in range(a1,a0-1,-2)]+[(a0,j) for j in range(j1,j0-1,-2)]
    for a,j in ring:p,n=spot(side,a/A*2*pi,j/U,fat,.012);disc(p,n,.026,ink)
 # The waistband, gathered, with the bow that stops everything falling down.
 W=120;band=[]
 for z,k in [(1.72,1.0),(1.80,1.05),(1.94,1.04),(2.0,.97)]:
  for i in range(W):
   a=i/W*2*pi;g=1+.022*cos(26*a);band.append((.70*fat*k*g*cos(a),.47*fat*k*g*sin(a),z+(.06 if kind==3 else 0)))
 band.append((0,0,1.96));n=len(band)-1
 mesh('Waist',band,[(j*W+i,j*W+(i+1)%W,(j+1)*W+(i+1)%W,(j+1)*W+i) for j in range(3) for i in range(W)]+[(3*W+i,3*W+(i+1)%W,n) for i in range(W)],[lace if kind in (0,3) else stripe if kind==1 else leafgold])
 bow(0,-.50*fat,1.86,.25,ribbon if kind!=1 else gold)
def bow(x,y,z,s,m):
 for d in (-1,1):
  o=ball(x+d*s*.62,y,z+s*.08,s*.6,s*.2,s*.36,m);o.rotation_euler.y=-d*.42
  tube([(x,y-.02,z),(x+d*s*.3,y-.05,z-s*.55),(x+d*s*.62,y-.03,z-s*1.1)],s*.11,m)
 ball(x,y-s*.12,z,s*.22,s*.2,s*.22,m)
# ---------- the weathercock ----------
def weathercock(yaw):
 for dx in (-1,1):
  o=box(dx*.27,0,.1,.62,.74,.14,tiles[1],.03,dx*.42)
 cyl(0,0,.2,.27,.18,brass);cyl(0,0,.36,.17,.2,ink);rod((0,0,.3),(0,0,1.62),.052,ink)
 for i,a in enumerate((0,pi/2,pi,3*pi/2)):
  rod((0,0,.94),(.5*cos(a),.5*sin(a),.94),.026,ink);ball(.53*cos(a),.53*sin(a),.94,.062,.062,.062,leafgold)
 ball(0,0,.94,.115,.115,.115,brass);ball(0,0,1.62,.09,.09,.09,leafgold)
 before=set(sc.objects)
 # Everything above the pin points along +x, which is where the wind is going.
 rod((-.92,0,1.72),(.74,0,1.72),.05,leafgold)
 cone=[(1.24,0,1.72)]+[(.68,.0+.2*cos(i*pi/2+pi/4),1.72+.31*sin(i*pi/2+pi/4)) for i in range(4)]
 mesh('Point',cone,[(0,i+1,(i+1)%4+1) for i in range(4)]+[(4,3,2,1)],[leafgold],soft=False)
 for d in (-1,1):mesh('Feathers',[(-1.2,d*.02,2.0),(-.62,d*.05,1.72),(-1.2,d*.02,1.44),(-1.02,d*.09,1.72)],[(0,1,3),(1,2,3)] if d<0 else [(0,3,1),(1,3,2)],[red],soft=False)
 # A cockerel with a very high opinion of himself.
 ball(-.02,0,2.12,.47,.25,.33,copper)
 for i in range(6):
  u=i/5;ball(.28+.17*u,0,2.27+.42*u,.22-.07*u,.17-.04*u,.19-.05*u,copper if i<3 else leafgold)
 ball(.50,0,2.80,.175,.15,.165,leafgold)
 for i,(dx,dz,r) in enumerate([(-.12,.12,.075),(-.02,.19,.095),(.09,.16,.08)]):ball(.50+dx,0,2.80+dz,r,.05,r*1.25,red)
 mesh('Beak',[(.88,0,2.76),(.63,.075,2.84),(.63,-.075,2.84),(.63,0,2.70)],[(0,1,2),(0,2,3),(0,3,1),(1,3,2)],[honey],soft=False)
 ball(.62,0,2.62,.055,.05,.105,red)
 for d in (-1,1):
  ball(.56,d*.125,2.85,.042,.03,.045,ink)
  for i in range(3):ball(-.05-.13*i,d*.235,2.16-.045*i,.24-.03*i,.05,.17-.03*i,[verdigris,leafgold,copper][i])
 for i in range(7):
  a=1.75+i*.24;pts=[(-.36,(i%2-.5)*.09,2.18)]
  for k in range(1,6):
   u=k/5;b=a+u*.62;pts.append((-.36+.88*u*cos(b)*(1+.06*(i%3)),(i%2-.5)*.13,2.18+.88*u*sin(b)*.92))
  tube(pts,.062-.003*i,[verdigris,red,leafgold][i%3])
 rod((-.05,0,1.72),(-.05,0,1.9),.045,ink);rod((.13,0,1.72),(.13,0,1.9),.045,ink)
 bpy.ops.object.empty_add(type='PLAIN_AXES',location=(0,0,0));pivot=bpy.context.object
 for o in set(sc.objects)-before-{pivot}:o.parent=pivot
 pivot.rotation_euler.z=yaw
# ---------- the ham ----------
def glaze():
 a=bpy.data.materials.new('Honey glaze');a.use_nodes=True;n=a.node_tree.nodes;link=a.node_tree.links.new
 s=n.get('Principled BSDF').inputs;s['Roughness'].default_value=.2
 tex=n.new('ShaderNodeTexCoord').outputs['Object'];lines=[]
 for turn in (.78,-.78):
  m=n.new('ShaderNodeMapping');m.inputs['Rotation'].default_value=(0,0,turn);link(tex,m.inputs['Vector'])
  w=n.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=1.25;link(m.outputs[0],w.inputs['Vector']);lines.append(w.outputs['Fac'])
 low=n.new('ShaderNodeMath');low.operation='MINIMUM';link(lines[0],low.inputs[0]);link(lines[1],low.inputs[1])
 ramp=n.new('ShaderNodeValToRGB');e=ramp.color_ramp.elements;e[0].position=.03;e[0].color=(.19,.028,.012,1);e[1].position=.22;e[1].color=(.80,.17,.115,1)
 mid=e.new(.7);mid.color=(.90,.29,.20,1)
 link(low.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],s['Base Color'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.35;link(low.outputs[0],bump.inputs['Height']);link(bump.outputs[0],s['Normal'])
 return a
def ham(yaw):
 # Fat end at -x, knuckle at +x. Lying on its side, as it always seems to be.
 A,U=64,40;verts=[]
 for j in range(U+1):
  u=j/U;r=.80*sin(pi*min(1,u*.62+.10))**.7 if u<.66 else None
  t=(u-.66)/.34
  if r is None:r=.80*sin(pi*(.66*.62+.10))**.7*(1-t)+.235*t+.05*sin(pi*t)*-1
  if u<.10:r*=(u/.10)**.5
  x=-1.05+2.02*u
  for i in range(A):
   a=i/A*2*pi;verts.append((x,r*cos(a)*1.03,.74*min(1,.82+.0)+r*sin(a)*.92))
 o=mesh('Ham',verts,[(j*A+i,(j+1)*A+i,(j+1)*A+(i+1)%A,j*A+(i+1)%A) for j in range(U) for i in range(A)],[glaze(),fat,sausage],lambda i:1 if i//A<4 or i//A>U-3 else 0)
 # The cut face, with its ring of fat and the round of bone.
 ball(-1.03,0,.61,.10,.55,.51,sausage);ball(-1.09,0,.62,.07,.15,.15,bone)
 bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=10,major_radius=.60,minor_radius=.085,location=(-.98,0,.61),rotation=(0,pi/2,0));o=finish(fat);o.scale=(.93,1,1);smooth(o)
 # Bone, and the paper frill it wears for best.
 rod((.92,0,.62),(1.36,0,.62),.10,bone);ball(1.42,.09,.65,.125,.125,.125,bone);ball(1.42,-.09,.60,.125,.125,.125,bone)
 for i in range(18):
  a=i/18*2*pi;rod((.95,.13*cos(a),.62+.13*sin(a)),(1.22,.33*cos(a),.62+.33*sin(a)),.035,paper if i%2 else ribbon,8)
 bpy.ops.mesh.primitive_torus_add(major_segments=30,minor_segments=8,major_radius=.17,minor_radius=.055,location=(.96,0,.62),rotation=(0,pi/2,0));finish(ribbon)
 for i in range(-2,3):
  for j in range(5):
   a=.35+j*.60;x=-.36+.26*i+(.13 if j%2 else 0)
   if x>.45:continue
   u=(x+1.05)/2.02;k=.80*sin(pi*min(1,u*.62+.10))**.7 if u<.66 else .80*sin(pi*(.66*.62+.10))**.7*(1-(u-.66)/.34)+.235*(u-.66)/.34
   ball(x,k*cos(a)*1.03,.607+k*sin(a)*.92,.04,.04,.04,clove)
 # A little of the ice comes with it.
 for i in range(9):
  a=i*2.4;ball(-.1+.8*cos(a),.6*sin(a),.03,.10,.09,.05,snow)
 bpy.ops.object.empty_add(type='PLAIN_AXES',location=(0,0,0));pivot=bpy.context.object
 for o in list(sc.objects):
  if o!=pivot:o.parent=pivot
 pivot.rotation_euler.z=yaw
# ---------- where they come down ----------
def towel():
 N,M=56,44;verts=[]
 for j in range(M+1):
  for i in range(N+1):
   x,y=(i/N-.5)*2.72,(j/M-.5)*2.36
   verts.append((x+.02*sin(y*7),y+.02*sin(x*6),.05+.026*sin(x*5.2+y*2)+.02*sin(y*6.1)+.05*max(0,abs(x)/1.36-.9)*sin(y*9)))
 white,pink,rosy=mat('Towel white','fff6e4',0,.8),mat('Towel pink','f58a86',0,.8),mat('Towel red','d6303f',0,.8)
 def check(i):
  x,y=i%N,i//N
  if x<2 or x>=N-2 or y<2 or y>=M-2:return 0
  return (x//6%2)+(y//6%2)
 mesh('Tea towel',verts,[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(M) for i in range(N)],[white,pink,rosy],check).modifiers.new('Hem','SOLIDIFY').thickness=.03
 # Held down by the good jelly moulds.
 for dx in (-1,1):
  for dy in (-1,1):
   x,y=dx*1.2,dy*1.02;cyl(x,y,.11,.2,.12,pan);ball(x,y,.2,.165,.165,.13,pan);ball(x,y,.33,.075,.075,.06,leafgold)
   for k in range(8):ball(x+.17*cos(k*pi/4),y+.17*sin(k*pi/4),.17,.055,.055,.085,pan)
# ---------- the larder ----------
def snowcap(x,y,z,rx,ry,h,seed=0):
 A,U=72,14;verts=[(x,y,z+h)];faces=[(0,i+1,(i+1)%A+1) for i in range(A)]
 for j in range(1,U+1):
  u=j/U
  for i in range(A):
   a=i/A*2*pi;w=1+.10*sin(3*a+seed)+.07*sin(5*a+seed*2)+.035*sin(9*a+seed*3)
   dip=.55*h*max(0,sin(4*a+seed))**3*max(0,u-.86)/.14
   verts.append((x+rx*u*w*cos(a),y+ry*u*w*sin(a),z+h*(1-u**5)*(1+.14*sin(a*2+u*5+seed))-dip))
 faces+=[((j-1)*A+i+1,j*A+i+1,j*A+(i+1)%A+1,(j-1)*A+(i+1)%A+1) for j in range(1,U) for i in range(A)]
 return mesh('Snow',verts,faces,[snow])
def hook(x,top,z):
 tube([(x,0,top),(x,0,z+.26),(x+.1,0,z+.14),(x+.02,0,z+.02),(x-.1,0,z+.1)],.04,brass)
def hangingHam():
 hook(0,2.9,2.18)
 A,U=48,34;verts=[]
 for j in range(U+1):
  u=j/U;r=.17+.60*sin(pi*min(1,u*.70))**1.5 if u<.72 else (.17+.60*sin(pi*.72*.70)**1.5)*max(0,1-((u-.72)/.28)**2.2)**.5
  for i in range(A):
   a=i/A*2*pi;verts.append((r*cos(a),r*sin(a)*.86,2.16-2.0*u))
 mesh('Joint',verts,[(j*A+i,j*A+(i+1)%A,(j+1)*A+(i+1)%A,(j+1)*A+i) for j in range(U) for i in range(A)],[glaze(),fat],lambda i:1 if i//A<5 else 0)
 for t in range(5):
  z=.45+t*.32;u=(2.16-z)/2;r=.012+((.17+.60*sin(pi*u*.70)**1.5) if u<.72 else (.17+.60*sin(pi*.72*.70)**1.5)*max(0,1-((u-.72)/.28)**2.2)**.5)
  bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=6,major_radius=r,minor_radius=.022,location=(0,0,z));o=finish(rope);o.scale=(1,.87,1)
 for i in range(8):
  a=i/8*2*pi;tube([((.2+.55*sin(pi*u*.70)**1.5)*cos(a),(.2+.55*sin(pi*u*.70)**1.5)*sin(a)*.87,2.16-2*u) for u in (.06,.25,.45,.62,.8)],.018,rope)
 for i in range(7):
  a=i*.9;ball(.25*cos(a),.21*sin(a)-.03,1.90-.03*(i%2),.12,.11,.07,snow)
 rod((0,0,2.12),(0,0,2.3),.11,bone)
def links():
 hook(-.95,2.9,2.18);hook(.95,2.9,2.18)
 pts=[(-.95+1.9*i/8,0,2.12-1.35*sin(pi*i/8)**.8) for i in range(9)]
 for i in range(8):
  a,b=Vector(pts[i]),Vector(pts[i+1]);d=b-a;o=ball(*((a+b)/2),d.length*.50,.155,.155,sausage if i%2 else jam)
  o.rotation_euler.y=-math.atan2(d.z,d.x)
  ball(*b,.05,.05,.05,rope)
 for i in (1,3,4,6):ball(*(Vector(pts[i])+Vector((.05,-.03,.13))),.13,.09,.05,snow)
def cheese():
 cyl(0,0,.5,1.02,.72,rind,56);cyl(0,0,.5,.94,.735,curd,56)
 bpy.ops.mesh.primitive_torus_add(major_segments=56,minor_segments=8,major_radius=1.0,minor_radius=.05,location=(0,0,.2));finish(rind)
 cyl(.18,.12,1.13,.72,.52,red,48);cyl(.18,.12,1.13,.65,.535,curd,48)
 for x,y,z,r in [(-.42,-.9,.52,.13),(.2,-1.0,.36,.09),(.55,-.83,.62,.11),(-.05,-1.0,.68,.07),(.1,-.6,1.2,.08),(.42,-.52,1.05,.06)]:ball(x,y,z,r,.05,r,honey)
 snowcap(.18,.12,1.38,.70,.66,.17,1.3)
 for i in range(6):a=i*.62+3.35;snowcap(.86*cos(a),.86*sin(a),.86,.17,.12,.07,i)
def iceblock():
 a=bpy.data.materials.new('Ice');a.use_nodes=True;s=a.node_tree.nodes.get('Principled BSDF').inputs
 s['Base Color'].default_value=(.22,.66,1,1);s['Roughness'].default_value=.08;s['Alpha'].default_value=.34;s['Emission Color'].default_value=(.10,.50,1,1);s['Emission Strength'].default_value=.30
 # One of last year's hens. She will be fine. Orange, or nobody would ever see her in there.
 ball(0,.05,.58,.50,.40,.44,coral);ball(.08,-.08,1.02,.33,.27,.29,coral);ball(0,-.24,.50,.33,.18,.28,linen)
 for d in (-1,1):
  ball(.08+d*.14,-.35,1.09,.105,.05,.125,lace);ball(.08+d*.12,-.40,1.08,.05,.024,.06,ink)
  if d<0:ball(-.55,-.10,.96,.13,.12,.28,coral) # She got as far as knocking.
  else:ball(.48,-.03,.60,.14,.2,.25,coral)
 mesh('Beak',[(.08,-.55,.91),(-.05,-.3,.98),(.21,-.3,.98),(.08,-.3,.82)],[(0,2,1),(0,3,2),(0,1,3),(1,2,3)],[honey],soft=False)
 for i in range(3):ball(-.01+.09*i,-.16,1.31+.05*(i==1),.08,.06,.11,red)
 bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.86));o=finish(a);o.scale=(1.62,1.3,1.66)
 bpy.ops.object.transform_apply(location=False,scale=True);b=o.modifiers.new('Bevel','BEVEL');b.width=.09;b.segments=4
 snowcap(0,.14,1.68,.80,.46,.11,2.1)
 for x,l in [(-.7,.42),(-.45,.25),(.36,.34),(.68,.5)]:
  bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=0,radius2=.09,depth=l,location=(x,-.66,1.68-l/2));smooth(finish(frost))
 for i in range(9):snowcap(-.86+.215*i,-.66+.06*(i%2),.0,.17,.13,.10+.05*(i%3),i)
def icicles():
 box(0,0,2.72,2.96,.3,.2,wood,.04);box(0,-.16,2.72,2.98,.05,.09,brass,.01)
 for i in range(15):
  x=-1.4+.2*i;l=.35+.75*abs(sin(i*2.3))**1.3
  bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=0,radius2=.1,depth=l,location=(x,-.05,2.62-l/2));smooth(finish(frost))
 for i in range(14):snowcap(-1.4+.216*i,-.03,2.80,.19,.19,.12+.05*(i%3),i)
# ---------- twenty cells ----------
turns=[pi/2,pi/4,0,-pi/4,-pi/2] # away, away and right, right, near and right, near
CELLS=[(lambda k=k:bloomers(k),(0,0,1.02 if k<3 else 1.06),3.72 if k<3 else 4.05) for k in range(4)]
CELLS+=[(lambda a=a:weathercock(a),(0,0,1.62),3.95) for a in turns]
CELLS+=[(lambda a=a:ham(a),(.12*cos(a),.12*sin(a),.62),3.25) for a in turns]
CELLS+=[(towel,(0,0,.1),3.3),(hangingHam,(0,0,1.45),3.1),(links,(0,0,1.6),3.1),(cheese,(0,0,.72),2.7),(iceblock,(0,0,.86),2.6),(icicles,(0,0,2.3),3.1)]
for i,(build,look,scale) in enumerate(CELLS):
 if only and i not in only:continue
 clear();random.seed(i);build()
 area(-5,-7,9,(0,0,1),4,760,(1,.80,.58));area(6,-3,7,(0,0,1),4,430,(.55,.72,1));area(2,6,8,(0,0,1.2),3,620,(.60,.76,1))
 # The landing marks lie on the floor, so they are seen from as high up as the floor is.
 pitch=.758 if build is towel else .53;rise=math.sqrt(1-pitch*pitch);at=Vector(look)
 bpy.ops.object.camera_add(location=at+Vector((0,-rise*40,pitch*40)));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=scale
 cam.rotation_euler=(at-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=str(out/('cell-%02d.png'%i));bpy.ops.render.render(write_still=True)
