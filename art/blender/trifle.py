"""Custard, its toppings and the party litter, in one sheet. Blender 5.2.
Every custard shape is a height field, so puddles, rims and the flood share one light.
blender -b --factory-startup -P art/blender/trifle.py -- custard tile bog toppings
python art/blender/trifle_pack.py
"""
from pathlib import Path
import sys,bpy,math
import numpy as np
from mathutils import Vector
base=Path(__file__).resolve().parent
root=base.parents[1]
out=root/'build/trifle';out.mkdir(exist_ok=True,parents=True)
SHEET=(1024,1456)
CELL=80
def clip(v,a=0,b=1):return np.clip(v,a,b)
def ease(v,a,b):v=clip((v-a)/(b-a));return v*v*(3-2*v)
def grid(h,w):
 y,x=np.indices((h,w),dtype='float64');return x+.5,y+.5
def freq(h,w):return np.fft.rfftfreq(w)[None],np.fft.fftfreq(h)[:,None]
def soften(a,s):
 fx,fy=freq(*a.shape)
 return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(math.pi*s)**2*(fx*fx+fy*fy)),s=a.shape)
def swell(h,w,length,rng,spread=.42):
 # Periodic noise at one wavelength, so opposite edges always meet.
 fx,fy=freq(h,w);k=np.hypot(fx,fy)*length
 n=np.fft.irfft2(np.fft.rfft2(rng.standard_normal((h,w)))*np.exp(-((k-1)/spread)**2)*(k>0),s=(h,w))
 return n/n.std()
def warp(a,dx,dy):
 # Look the noise up along a bent grid. Folds curl instead of running straight.
 h,w=a.shape;x,y=grid(h,w);x=x+dx;y=y+dy
 i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j
 at=lambda q,p:a[q%h,p%w]
 return (at(j,i)*(1-u)+at(j,i+1)*u)*(1-v)+(at(j+1,i)*(1-u)+at(j+1,i+1)*u)*v
def body(mask,s,tall,dip,rng,pucker=.5):
 """A thick round lip, a slightly sunk middle, and skin that puckers behind the lip."""
 h,w=mask.shape
 near=soften(mask,s);far=soften(mask,s*2.7)
 k=clip((near-.5)*2)
 z=tall*np.sqrt(clip(1-(1-k)**2))-dip*ease(far,.7,1)
 fold=swell(h,w,s*7,rng)
 z+=pucker*np.sin(far*36+fold*1.7)*ease(far,.66,.8)*(1-ease(far,.93,1))
 z+=pucker*1.5*fold*ease(far,.75,1)
 z=np.where(near<.5,-(.5-near)*tall*2.4,z)
 return z,clip(.5+(near-.5)*s*2.507/1.1),1-ease(near,.5,.95)
def rounded(x,y,x0,y0,x1,y1,r):
 # Signed distance, positive inside.
 qx=np.abs(x-(x0+x1)/2)-(x1-x0)/2+r;qy=np.abs(y-(y0+y1)/2)-(y1-y0)/2+r
 return r-np.hypot(np.maximum(qx,0),np.maximum(qy,0))-np.minimum(np.maximum(qx,qy),0)
def puddle(w,h,seed,lobes,drops):
 # A pool with fingers thrown out of it, and a few drops that got further.
 rng=np.random.default_rng(seed);x,y=grid(h,w);cx,cy=w*.5,h*.49;R=w*.25
 field=np.zeros((h,w))
 def lobe(u,v,r):
  nonlocal field;field+=(r*r/np.maximum(1,(x-u)**2+((y-v)/.62)**2))**1.35
 lobe(cx,cy,R*.72)
 for i in range(lobes):
  a=2*math.pi*(i+rng.uniform(-.3,.3))/lobes;d=R*rng.uniform(.74,1.16);r=R*rng.uniform(.15,.33)
  lobe(cx+d*math.cos(a),cy+d*.62*math.sin(a),r)
 mask=field>1
 for i in range(drops):
  a=2*math.pi*(i+rng.uniform(.1,.7))/drops;d=R*rng.uniform(1.42,1.72);r=R*rng.uniform(.06,.15)
  mask|=((x-cx-d*math.cos(a))/r)**2+((y-cy-d*.68*math.sin(a))/(r*.72))**2<1
 return mask.astype(float)
def wobble(p,seed):
 # Each half cell returns to the same inset at its joints. Any two halves meet.
 u=p/(CELL/2);i=np.floor(u).astype(int)
 return np.random.default_rng(seed).uniform(-1.4,3.8,64)[i%64]*np.sin(np.pi*u)**2
def island():
 n=4*CELL;x,y=grid(n+40,n+40);x-=20;y-=20
 d=rounded(x,y,2.4,2.4,n-2.4,n-2.4,15)
 for k,(p,q) in enumerate([(x,y),(x,n-y),(y,x),(y,n-x)]):
  d=d-(1-ease(q,8,26))*ease(np.minimum(p,n-p),14,38)*wobble(p,40+k)
 return (d>0).astype(float)
def hole():
 # One missing cell in a field of custard. Its corners are the inner corners.
 n=4*CELL;x,y=grid(n,n);a,b=1.5*CELL-2.4,2.5*CELL+2.4
 gap=rounded(x,y,a,a,b,b,5)>0
 # The lip stands back at the corners, so none of it is cut off by the obstacle.
 for u in (a+5,b-5):
  for v in (a+5,b-5):gap|=np.hypot(x-u,y-v)<11
 return 1.0-gap
def dollop():
 # Lands on a helmet and runs down it.
 x,y=grid(144,144);m=((x-72)/46)**2+((y-46)/27)**2<1
 for u,end,r in [(38,84,8),(58,112,9.5),(82,92,8),(103,76,7)]:
  m|=(np.abs(x-u)<r*(.72+.28*ease(y,end-22,end)))&(y>44)&(y<end)|((x-u)**2+(y-end)**2<r*r)
 return m.astype(float)
def collar():
 # The lip that closes over a pair of boots.
 x,y=grid(96,176);outer=((x-88)/74)**2+((y-44)/31)**2;inner=((x-88)/50)**2+((y-34)/19)**2
 return ((outer<1)&(inner>1)).astype(float)
def custard():
 W,H=SHEET;z=np.full((H,W),-14.0);cover=np.zeros((H,W));thin=np.ones((H,W));rng=np.random.default_rng(8)
 def put(x,y,mask,s,tall,dip,pucker=.4,crop=None):
  a=body(mask,s,tall,dip,rng,pucker)
  # Rims melt into the flood behind them. Only the lip itself is opaque.
  if crop:a=(a[0],a[1]*(1-ease(soften(mask,13),.8,.985)),a[2])
  if crop:a=[v[crop[1]:crop[1]+crop[3],crop[0]:crop[0]+crop[2]] for v in a]
  h,w=a[0].shape
  for sheet,v in zip((z,cover,thin),a):sheet[y:y+h,x:x+w]=v
 put(0,0,puddle(624,416,5,9,6),14,27,2.5,.7)
 put(624,0,puddle(400,208,11,8,5),8.6,17,1.5)
 put(624,208,puddle(400,208,23,7,5),8.6,17,1.5)
 for i,s in enumerate((31,44,58)):put(i*336,416,puddle(336,208,s,7+i,4+i%2),7.6,15,1.2)
 put(0,1136,island(),7.5,15,3,.3,(20,20,320,320))
 put(768,624,hole(),7.5,15,3,.3,(80,80,160,160))
 put(768,784,dollop(),5.4,14,2)
 put(768,928,collar(),4.6,9,0,.1)
 x,y=grid(96,176);cover[928:1024,768:944]*=1-ease(((x-88)/74)**2+((y-44)/31)**2,.62,.93)
 x,y=grid(64,64);r=np.hypot(x-32,y-32)
 # A bubble about to go, and the ring it leaves.
 z[624:688,928:992]=np.where(r<21,2+17*np.sqrt(clip(1-(r/21)**2)),4*np.exp(-((r-21)/3)**2));cover[624:688,928:992]=clip((26-r)/4);thin[624:688,928:992]=.75*np.exp(-((r-20)/3.4)**2)
 z[688:752,928:992]=9*np.exp(-((r-19)/4)**2);cover[688:752,928:992]=clip((27-r)/7)*clip((r-6)/7);thin[688:752,928:992]=.5*(r<15)
 shoot('custard',z,thin);np.save(out/'custard-cover.npy',cover)
def tile():
 # The flood: slow swells, soft folds where it doubled over, and a skin that has
 # begun to wrinkle. Quiet enough to fight on.
 h,w=512,768;pad=40;rng=np.random.default_rng(33)
 big=swell(h,w,300,rng);mid=swell(h,w,170,rng);bend=[30*swell(h,w,210,rng) for _ in (0,1)]
 fold=warp(swell(h,w,150,rng,.34),*bend)
 crease=soften(np.exp(-(fold/.24)**2),3.6)*(.35+.65*ease(swell(h,w,260,rng),-.7,1.1))
 fine=warp(swell(h,w,34,rng,.3),*bend)
 z=3*big+1.7*mid+3.1*crease+.17*fine*ease(mid,.2,1.6)
 low=ease(-big-.6*mid,.1,2.6)
 shoot('tile',np.pad(z,pad,mode='wrap'),np.pad(.2*low,pad,mode='wrap'))
# The deep custard of the Custard Bog, one square to a tile: columns 6 to 10, rows 1 to 6.
POOL=('mm...','mm...','mmm..','.mmm.','...mm','....m')
def bog():
 rng=np.random.default_rng(71);h,w=576,1024;z=np.full((h,w),-14.0);cover=np.zeros((h,w));thin=np.ones((h,w))
 for k in (0,1):
  # Straight tiles, then a bank that wanders and stays within a few units of them.
  m=np.zeros((h,512));rows=POOL[::-1] if k else POOL
  for r,row in enumerate(rows):
   for c,t in enumerate(row):
    if t=='m':m[48+r*80:128+r*80,56+c*80:136+c*80]=1
  edge=0 if not k else 528
  if k:m[edge:edge+14]=m[edge-1]
  else:m[44:48]=m[48]
  soft=soften(m,15)+.085*swell(h,512,74,rng)*(1-np.abs(soften(m,15)*2-1))
  a=body((soft>.47).astype(float),8,19,3,rng,.7)
  x,y=grid(h,512);a[0][:]+=1.5*soften(swell(h,512,150,rng),4)*(a[1]>.5)
  for sheet,v in zip((z,cover,thin),a):sheet[:,k*512:k*512+512]=v
 shoot('pools',z,thin);np.save(out/'pools-cover.npy',cover)
 # Then the scenery: thin custard marbling the river, runs down the posts and drips.
 # It is far thinner than the pools, so it never looks like somewhere to get stuck.
 w,h=1920,1200;x,y=grid(h,w);m=np.zeros((h,w))
 def swirl(u,v,R,turns,tail,way):
  # Poured in, turned once by the current and drawn out into a tail.
  nonlocal m
  n=int(R*9)
  for i in range(n):
   k=i/(n-1);q=max(0,k-.24)/.76;a=way*q*turns*2*math.pi;r=R*(1-.93*q)
   if k<.24:p=u+way*(1-k/.24)*tail;t=v+R*.42-(1-k/.24)**2*R*.2;fat=.8+3.4*(k/.24)
   else:p=u-way*r*math.sin(a)*-1;t=v+r*.42*math.cos(a);fat=4.4+1.8*math.sin(q*math.pi)
   i0=max(0,int(t-9));j0=max(0,int(p-9));box=np.s_[i0:i0+18,j0:j0+18];fat*=R/48
   m[box]=np.maximum(m[box],((x[box]-p)/fat)**2+((y[box]-t)/(fat*.72))**2<1)
 for q in [(196,496,44,1.5,-74,1),(1176,506,54,1.6,96,-1),(1752,524,36,1.4,60,1),(206,806,48,1.6,72,-1),(986,812,62,1.75,-120,1),(1218,790,38,1.4,58,-1),(1714,786,46,1.5,-66,1)]:swirl(*q)
 def run(u,v,wide,falls):
  nonlocal m
  c=((x-u)/wide)**2+((y-v)/(wide*.42))**2<1
  for du,long,r in falls:c|=(np.abs(x-u-du)<r*(.68+.32*ease(y,v+long-14,v+long)))&(y>v)&(y<v+long)|((x-u-du)**2+(y-v-long)**2<r*r)
  m=np.maximum(m,c)
 for u in (55,1866):
  for i,v in enumerate((209,511,725,1087)):run(u+(-1)**i*3,v,21,[(-13,20+7*(i%3),4.6),(-1,38-6*(i%2),5.4),(12,17+9*(i%2),4.4)])
 for i,u in enumerate((236,612,968,1332,1698)):run(u,1133,40-5*(i%3),[(-25,22+i%2*9,5),(-9,37-i%3*7,6),(9,20+i%3*6,5),(23,31-i%2*8,4.6)])
 # Some of it went over the edge of the boards.
 for i,u in enumerate((118,766,1112,1650)):run(u,741,25+4*(i%2),[(-16,17+6*(i%2),4.6),(-3,31-7*(i%2),5.6),(12,21+5*(i%2),4.8)])
 for i in range(40):
  # Spatter on the boards, close to the pools it came out of.
  a=rng.uniform(0,2*math.pi);u,v=[(470,330),(560,430),(1450,330),(1360,430),(470,990),(560,880),(1450,990),(1360,880)][i%8];d=rng.uniform(60,165)
  r=rng.uniform(2.2,6.4);m=np.maximum(m,((x-u-d*math.cos(a))/r)**2+((y-v-d*.8*math.sin(a))/(r*.74))**2<1)
 a=body(m,2.6,5.4,.6,rng,.1);shoot('slicks',a[0],a[2],24);np.save(out/'slicks-cover.npy',a[1])
def shoot(name,z,thin,samples=40):
 """One pixel is a hundredth of a unit. Look straight down at the displaced sheet."""
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.max_bounces=5;sc.cycles.seed=4
 sc.cycles.use_denoising=True;sc.render.threads_mode='FIXED';sc.render.threads=10
 sc.view_settings.view_transform='Standard'
 h,w=z.shape;step=2;zz=z[::step,::step];tt=thin[::step,::step];rows,cols=zz.shape
 x,y=np.meshgrid(np.arange(cols)*step+.5,np.arange(rows)*step+.5)
 co=np.stack([(x-w/2)/100,(h/2-y)/100,zz/100],-1).reshape(-1,3).astype('float32')
 i=np.arange(rows*cols).reshape(rows,cols);f=np.stack([i[1:,:-1],i[1:,1:],i[:-1,1:],i[:-1,:-1]],-1).reshape(-1,4)
 me=bpy.data.meshes.new('Set custard');me.vertices.add(len(co));me.vertices.foreach_set('co',co.ravel())
 me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel().astype('int32'))
 me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype='int32'));me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
 me.update(calc_edges=True)
 a=me.attributes.new('thin','FLOAT','POINT');a.data.foreach_set('value',tt.ravel().astype('float32'))
 ob=bpy.data.objects.new('Set custard',me);sc.collection.objects.link(ob)
 m=bpy.data.materials.new('Bird\'s best');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
 p=n.get('Principled BSDF');at=n.new('ShaderNodeAttribute');at.attribute_name='thin'
 ramp=n.new('ShaderNodeValToRGB');e=ramp.color_ramp.elements
 lin=lambda s:tuple((int(s[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1,)
 e[0].color=lin('f9c84e');e[1].color=lin('cf7a16');q=e.new(.42);q.color=lin('f2ae32')
 l.new(at.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],p.inputs['Base Color'])
 p.inputs['Roughness'].default_value=.3;p.inputs['Coat Weight'].default_value=1;p.inputs['Coat Roughness'].default_value=.07
 p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Radius'].default_value=(1,.5,.12);p.inputs['Subsurface Scale'].default_value=.09
 me.materials.append(m)
 # A sky with one softbox in it. Highlights depend on slope alone, so the tile repeats.
 world=bpy.data.worlds.new('Larder');sc.world=world;world.use_nodes=True;n=world.node_tree.nodes;l=world.node_tree.links
 co=n.new('ShaderNodeTexCoord');dot=n.new('ShaderNodeVectorMath');dot.operation='DOT_PRODUCT';dot.inputs[1].default_value=Vector((-.5,.62,.86)).normalized()
 cr=n.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.8;e[0].color=(.3,.27,.33,1);e[1].position=.965;e[1].color=(8,7.6,6.8,1)
 q=e.new(.91);q.color=(.66,.6,.54,1)
 l.new(co.outputs['Generated'],dot.inputs[0]);l.new(dot.outputs['Value'],cr.inputs[0]);l.new(cr.outputs[0],n.get('Background').inputs['Color'])
 for way,tint,power,size in [((.6,-.7,-.8),(1,.88,.7),1.46,.5),((-.7,.5,-.6),(.62,.6,1),.35,.9)]:
  bpy.ops.object.light_add(type='SUN');s=bpy.context.object;s.data.energy=power;s.data.color=tint;s.data.angle=size
  s.rotation_euler=Vector(way).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(0,0,10));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=max(w,h)/100
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.resolution_percentage=100
 sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
# The solid things. Same bench, lamps and paint as the flags and pies in silk.py.
def toppings():
 global sc
 src=(base/'field.py').read_text('utf8');exec(compile(src.split(' frame=key in ')[0],'field.py','exec'),globals())
 render('tour-front')
 sc.cycles.samples=40;sc.cycles.max_bounces=4;sc.world.color=(.42,.38,.5)
 w,h=1024,896
 sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 def paint(name,rgb,rough=.5,metal=0,glow=0,coat=0,alpha=1):
  m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'].inputs
  col=tuple((int(rgb[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
  p['Base Color'].default_value=col;p['Roughness'].default_value=rough;p['Metallic'].default_value=metal;p['Coat Weight'].default_value=coat;p['Alpha'].default_value=alpha
  if glow:p['Emission Color'].default_value=col;p['Emission Strength'].default_value=glow
  mat[name]=m
 paint('crowngold','ffbe30',.24,.55,.16);paint('velour','a3183a',.8);paint('ruby','ff2f45',.12,0,.35,1);paint('jelly','2fd6c0',.12,0,.3,1);paint('pearl','fff4d8',.25,0,.3,1)
 paint('peel','ffc814',.42,0,.16,.4);paint('pith','ffe9a8',.7,0,.12);paint('tip','4a2a18',.8)
 paint('beegold','ffc526',.5,0,.1);paint('beeblack','2b1a2c',.55);paint('wing','eaf6ff',.15,0,.35,1,.62)
 paint('belt','6a2b33',.55,0,0,.3);paint('stud','f0a63c',.3,.55,.05);paint('thorn','eef4ff',.2,.3,.26,.6)
 paint('autumn','e0672a',.62,0,.08);paint('rust','b8402c',.62,0,.06);paint('green','6d9a3b',.62,0,.05);paint('vein','f2b45e',.7,0,.1)
 paint('napkin','fff3df',.85,0,.12);paint('gingham','e2465a',.85,0,.08)
 paint('curse','7a3cf0',.06,.2,.5,1,.86);paint('cursedge','e7d4ff',.1,0,1.3,1)
 # Sheet pixels to scene units. y runs down the sheet; pieces stand on z.
 def at(px,py,z=0):return Vector(((px-w/2)/100,(h/2-py)/(T*100),z/100))
 def link(ob,mats,smooth=True):
  for m in mats:ob.data.materials.append(mat[m])
  if smooth:
   for f in ob.data.polygons:f.use_smooth=True
  sc.collection.objects.link(ob);return ob
 def tube(points,radii,m,origin,turn=None,sides=10):
  # A round bar along a path, closed at both ends.
  vs=[];fs=[];pts=[Vector(p) for p in points]
  for i,p in enumerate(pts):
   d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized();u=d.orthogonal().normalized();v=d.cross(u)
   if i and u.dot(last)<0:pass
   last=u
   q=d.to_track_quat('Z','Y')
   for k in range(sides):
    a=2*math.pi*k/sides;vs.append(p+q@Vector((radii[i]*math.cos(a),radii[i]*math.sin(a),0)))
  n=len(pts)
  for i in range(n-1):
   for k in range(sides):a=i*sides+k;b=i*sides+(k+1)%sides;fs.append((a,b,b+sides,a+sides))
  fs+=[tuple(range(sides-1,-1,-1)),tuple(range((n-1)*sides,n*sides))]
  me=bpy.data.meshes.new('Bar');me.from_pydata([v/100 for v in vs],[],fs);ob=bpy.data.objects.new('Bar',me);link(ob,[m])
  ob.location=origin
  if turn:ob.rotation_euler=turn
  return ob
 def orb(m,origin,off,size,turn=None,seg=20):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=.5);ob=bpy.context.object
  ob.data.materials.append(mat[m]);ob.scale=[v/100 for v in size]
  for f in ob.data.polygons:f.use_smooth=True
  ob.location=origin+Vector(off)/100
  if turn:ob.rotation_euler=turn
  return ob
 def spike(m,origin,off,way,length,wide):
  bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=wide/100,radius2=.004,depth=length/100);ob=bpy.context.object
  ob.data.materials.append(mat[m])
  for f in ob.data.polygons:f.use_smooth=len(f.vertices)<5
  d=Vector(way).normalized();ob.rotation_euler=d.to_track_quat('Z','Y').to_euler();ob.location=origin+Vector(off)/100+d*length/200
  return ob
 def tip_up(obs,origin,angle):
  # Lean a piece back so it is seen from the same low angle as the knights.
  from mathutils import Matrix
  m=Matrix.Translation(origin)@Matrix.Rotation(angle,4,'X')@Matrix.Translation(-origin)
  bpy.context.view_layer.update()
  for ob in obs:ob.matrix_world=m@ob.matrix_world
 LEAN=-math.radians(24.5)
 def crown():
  o=at(112,150);obs=[];R=58;k=.9
  n=72
  vs=[];fs=[]
  for ring,(z,r) in enumerate([(0,R),(17,R*1.02),(17,R*.94),(0,R*.92)]):
   for i in range(n):a=2*math.pi*i/n;vs.append(((r*math.cos(a))/100,(r*math.sin(a))/100,z/100))
  for ring in range(4):
   for i in range(n):a=ring*n+i;b=ring*n+(i+1)%n;c=(ring+1)%4*n+(i+1)%n;d=(ring+1)%4*n+i;fs.append((a,b,c,d))
  me=bpy.data.meshes.new('Band');me.from_pydata(vs,[],fs);ob=link(bpy.data.objects.new('Band',me),['crowngold']);ob.location=o;obs.append(ob)
  for z in (1,17):
   ring=[(R*1.02*math.cos(2*math.pi*i/48),R*1.02*math.sin(2*math.pi*i/48),z) for i in range(49)]
   obs.append(tube(ring,[3.4]*49,'crowngold',o))
  # Leaves flare out and each carries a pearl. Jelly tots go round the band.
  tines=8
  for i in range(tines):
   a=2*math.pi*(i+.5)/tines+math.pi/2;d=2*math.pi/tines
   vs=[];fs=[];steps=11;tall=50
   for s,off in ((0,0),(1,-5)):
    for j in range(steps):
     u=j/(steps-1)*2-1;b=a+u*d*.5;top=16+tall*(1-abs(u))**1.25
     for q in (0,1):
      z=14 if q==0 else top;r=R+off+(z-14)*.2;vs.append((r*math.cos(b)/100,r*math.sin(b)/100,z/100))
   m=steps*2
   for j in range(steps-1):
    a0=j*2;fs+= [(a0,a0+2,a0+3,a0+1),(m+a0+1,m+a0+3,m+a0+2,m+a0),(a0+1,a0+3,m+a0+3,m+a0+1)]
   me=bpy.data.meshes.new('Leaf');me.from_pydata(vs,[],fs);ob=link(bpy.data.objects.new('Leaf',me),['crowngold'],False);ob.location=o;obs.append(ob)
   r=R+(tall)*.2+1;obs.append(orb('pearl',o,(r*math.cos(a),r*math.sin(a),16+tall+5),(14,14,14)))
   for side,m in ((0,'ruby' if i%2 else 'jelly'),):
    b=a;obs.append(orb(m,o,(R*1.03*math.cos(b),R*1.03*math.sin(b),10),(13,13,14)))
  obs.append(orb('velour',o,(0,0,12),(R*1.84,R*1.84,60)))
  tip_up(obs,o,LEAN)
 def peel(px,py,turn):
  # The skin of a banana, dropped the right way up to ruin someone's afternoon.
  o=at(px,py);tilt=(0,0,turn);obs=[tube([(0,0,31),(1,0,40),(5,2,51)],[6.2,4.4,4.2],'peel',o,tilt),tube([(5,2,50),(6,2,55)],[4.7,4.1],'tip',o,tilt)]
  for i in range(4):
   a=turn+i*math.pi/2+(.26 if i%2 else -.16);long=(56,47,60,50)[i];vs=[];fs=[];ids=[];n=18;half=8
   for j in range(n):
    # Down from the stem, out along the floor, then the end curls up to show the pith.
    u=j/(n-1);r=3+long*u**.86;z=34*(1-u)**1.9+1.5+19*max(0,u-.7)**1.35*2.2;wide=(5+10.5*math.sin(math.pi*min(1,u*.86+.13)))*(1-.62*u**5)
    for k in range(half+1):
     v=k/half*2-1;sag=4.2*(1-v*v)*(1-1.5*max(0,u-.45))
     for lift in (0,-2):vs.append(((r*math.cos(a)-v*wide*math.sin(a))/100,(r*math.sin(a)+v*wide*math.cos(a))/100,(z+sag+lift)/100))
   q=(half+1)*2
   for j in range(n-1):
    for k in range(half):
     b=j*q+k*2;fs+=[(b,b+2,b+q+2,b+q),(b+1,b+q+1,b+q+3,b+3)];ids+=[1 if j>n-6 and 1<k<half-2 else 0,1]
    for b,c in ((j*q,1),(j*q+half*2,0)):fs.append((b,b+q,b+q+1,b+1) if c else (b,b+1,b+q+1,b+q));ids.append(0)
   b=(n-1)*q
   for k in range(half):fs.append((b+k*2,b+k*2+2,b+k*2+3,b+k*2+1));ids.append(2)
   me=bpy.data.meshes.new('Flap');me.from_pydata(vs,[],fs);ob=link(bpy.data.objects.new('Flap',me),['peel','pith','tip']);ob.location=o;obs.append(ob)
   for f,m in zip(me.polygons,ids):f.material_index=m
  tip_up(obs,o,LEAN*.62)
 def bee(px,py,up):
  o=at(px,py,20);obs=[]
  obs.append(orb('beegold',o,(0,0,0),(52,38,36)))
  for x,s in ((-13,.9),(1,1),):
   ring=[(x,20.2*s*math.cos(2*math.pi*i/24),19.2*s*math.sin(2*math.pi*i/24)) for i in range(25)];obs.append(tube(ring,[4.2]*25,'beeblack',o,None,8))
  obs.append(orb('beeblack',o,(22,0,1),(25,27,26)))
  for s in (-1,1):
   obs.append(orb('pearl',o,(31,s*7.4,6),(9,9,10)));obs.append(orb('beeblack',o,(35,s*7.4,6.5),(4.4,4.4,5.4)))
   obs.append(tube([(28,s*5,12),(34,s*8,21),(39,s*11,23)],[1.5,1.3,1.8],'beeblack',o,None,6))
   wing=orb('wing',o,(-4,s*(20 if up else 24),24 if up else 13),(24,43,4));wing.rotation_euler=(s*(.95 if up else .1),0,-s*.3);obs.append(wing)
  obs.append(spike('beeblack',o,(-23,0,-1),(-1,0,-.1),12,3.4))
  tip_up(obs,o,LEAN*.6)
 def belt(px,py,phase,front):
  # A studded collar big enough for a knight. Rear and front halves are kept apart.
  o=at(px,py);obs=[];R=55;n=24
  a0=math.pi if front else 0
  ring=lambda r,z:[(r*math.cos(a0+math.pi*i/n),r*math.sin(a0+math.pi*i/n),z) for i in range(n+1)]
  for z in (-4,0,4):obs.append(tube(ring(R,z),[4.4]*(n+1),'belt',o,None,8))
  for z in (-7.4,7.4):obs.append(tube(ring(R+.6,z),[1.7]*(n+1),'stud',o,None,6))
  for i in range(8):
   a=2*math.pi*(i+phase)/8
   if (math.sin(a)<=1e-6)!=front:continue
   way=(math.cos(a),math.sin(a),0)
   obs.append(spike('stud',o,((R+1)*way[0],(R+1)*way[1],0),way,8,8.6));obs.append(spike('thorn',o,((R+3)*way[0],(R+3)*way[1],0),(way[0],way[1],.16),24,6.6))
  tip_up(obs,o,LEAN)
 def leaf(px,py,m,turn,curl,lobes):
  o=at(px,py,12);n=40;vs=[(0,0,4)];fs=[]
  for i in range(n):
   a=2*math.pi*i/n;c=abs(math.cos(a*lobes/2));r=(17+13*c**.7)*(1+.5*max(0,math.cos(a))**6)*(.62+.38*abs(math.cos(a/2)))
   x=r*math.cos(a);y=r*.82*math.sin(a);vs.append((x,y,curl*((y/16)**2*5+(x/30)**2*3)))
  fs=[(0,i+1,(i+1)%n+1) for i in range(n)]
  me=bpy.data.meshes.new('Leaf');me.from_pydata([[c/100 for c in v] for v in vs],[],fs);ob=link(bpy.data.objects.new('Leaf',me),[m]);ob.location=o;ob.rotation_euler=(.35*curl,.3,turn)
  for i,(x,y) in enumerate([(26,0),(12,13),(12,-13),(-8,12),(-8,-12)]):
   tube([(0 if i==0 else x*.3,0,4.4),(x*.55,y*.55,4.8),(x,y,4.6+curl*(y/16)**2*4)],[1.2,1,.5],'vein',o,(.35*curl,.3,turn),6)
  tube([(-10,0,3),(-24,1,3),(-33,4,5)],[1.4,1.5,1.7],'vein',o,(.35*curl,.3,turn),6)
 def cloth(px,py,turn,kind):
  # Gingham, caught mid flap.
  o=at(px,py,14);n=24;vs=[];fs=[];ids=[]
  for j in range(n+1):
   for i in range(n+1):
    u=i/n*2-1;v=j/n*2-1
    x,y=u*31,v*31;z=[7*math.sin(u*3.4+v*1.2)+4*math.sin(v*4),13*u*u-6*v*v+4*math.sin(u*5),9*math.sin(v*3.6)+6*u*v][kind]
    if kind==1:x*=.78
    if kind==2:y*=.8;x+=v*8
    vs.append((x/100,y/100,z/100))
  for j in range(n):
   for i in range(n):
    q=j*(n+1)+i;fs.append((q,q+1,q+n+2,q+n+1));a=i//3%2;b=j//3%2;ids.append(1 if a and b else 2 if a or b else 0)
  paint('halfcheck','f08a8c',.85,0,.08) if 'halfcheck' not in mat else None
  me=bpy.data.meshes.new('Napkin');me.from_pydata(vs,[],fs);ob=link(bpy.data.objects.new('Napkin',me),['napkin','gingham','halfcheck']);ob.location=o;ob.rotation_euler=(.25,-.2,turn)
  for f,m in zip(me.polygons,ids):f.material_index=m
 def shard(px,py,pts,turn):
  # A splinter of a cursed looking glass: thick, bevelled, bright on the broken edge.
  o=at(px,py,8);n=len(pts);inner=[(x*.72,y*.72) for x,y in pts]
  vs=[(x,y,0) for x,y in pts]+[(x,y,4) for x,y in pts]+[(x,y,8) for x,y in inner]
  fs=[tuple(range(n-1,-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[(n+i,n+(i+1)%n,2*n+(i+1)%n,2*n+i) for i in range(n)]+[tuple(range(2*n,3*n))]
  me=bpy.data.meshes.new('Shard');me.from_pydata([[c/100 for c in v] for v in vs],[],fs);ob=link(bpy.data.objects.new('Shard',me),['curse','cursedge'],False);ob.location=o;ob.rotation_euler=(.2,-.16,turn)
  for i,f in enumerate(me.polygons):f.material_index=1 if 0<i<=n or i>n and i%3==0 and i<=2*n else 0
 def ball(px,py,phase):
  # The mirror ball. Every tile faces its own way.
  o=at(px,py,0);rng=np.random.default_rng(5);R=52;rows=11
  tints=[('ff4a62',.8),('24d8c8',.8),('9a62ff',.8),('ffcc33',1),('ffffff',2),('aab6de',.16),('7f8cc0',.1),('d8e0f6',.4)]
  for i,(c,g) in enumerate(tints):
   if 'glass%d'%i not in mat:paint('glass%d'%i,c,.1,.5,g,1)
  orb('beeblack',o,(0,0,0),(R*1.95,)*3)
  for j in range(rows):
   p=math.pi*(j+.5)/rows;n=max(4,round(2*rows*math.sin(p)))
   for i in range(n):
    a=2*math.pi*(i+phase)/n+j*.6;d=Vector((math.sin(p)*math.cos(a),math.sin(p)*math.sin(a),math.cos(p)))
    bpy.ops.mesh.primitive_cube_add(size=1);ob=bpy.context.object;s=math.pi*R/rows*.86
    ob.scale=(s/100,s/100,.03);ob.rotation_euler=(d+Vector(rng.normal(0,.045,3))).to_track_quat('Z','Y').to_euler();ob.location=o+d*R/100
    ob.data.materials.append(mat['glass%d'%rng.choice(8,p=[.07,.07,.07,.07,.1,.24,.2,.18])])
  for z in (54,60):drumlike=orb('crowngold',o,(0,z*.75,z*.75),(16,16,10))
 crown()
 for i in range(4):peel(300+i*150,96,i*.42+.2)
 for i in (0,1):bee(938,74+i*104,i==0)
 for i in range(6):belt(86+i*170,262,i/6,False);belt(86+i*170,372,i/6,True)
 for i,(m,l,c) in enumerate([('autumn',5,1),('rust',5,-.6),('green',7,.8),('autumn',7,-1)]):leaf(56+i*104,480,m,i*.7,c,l)
 for i in range(3):cloth(480+i*112,480,i*.5+.2,i)
 for i,pts in enumerate([[(-8,-34),(14,-20),(20,10),(2,38),(-18,12)],[(-26,-12),(6,-22),(30,2),(4,18),(-20,14)],[(-10,-26),(18,-6),(8,30),(-14,10)]]):shard(812+i*80,480,pts,i*.4)
 for i in range(4):ball(72+i*142,620,i/4)
 for way,tint,power in [((.55,-.48,-1),(1,.8,.6),3.6),((-.5,.7,-.4),(.62,.72,1),2.1)]:
  bpy.ops.object.light_add(type='SUN');l=bpy.context.object;l.data.angle=.35;l.data.energy=power;l.data.color=tint;l.rotation_euler=Vector(way).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(0,-H*22,T*22));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=w/100
 cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=str(root/'build/trifle/toppings.png');sc.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
if __name__=='__main__':
 for key in sys.argv[sys.argv.index('--')+1:]:globals()[key]()
