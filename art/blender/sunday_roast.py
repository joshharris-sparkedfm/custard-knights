"""The Sunday Roast. A dinner that has come back for the oven.
Every shape is built here. Faces local -Y, stands on the floor at its knuckles.
Each vertex carries its own joint, and the whole face is a set of joints on a
round breast, so roastPose can slide it round the bird and keep it in view."""
import math,struct,base64
from mathutils import Vector,Matrix
for name,colour in {'roast':(.90,.50,.13),'crisp':(.50,.20,.07),'spud':(.93,.72,.30),'herb':(.24,.42,.15),'sage':(.66,.60,.25),'twine':(.85,.66,.45)}.items():
 if name not in M:M[name]=flat(name,colour)
# Joint slots in game/armour.js. Slots 1 to 7 belong to a knight, never to a boss.
CROSS,TONGUE,BROW_L,BROW_R,PUPIL,FACE,JAW,BODY_,LEG_L,LEG_R,WING_L,WING_R,BOAT,SPRIG=1,2,3,4,5,6,7,10,11,12,13,14,17,18
CORE,ROUND,LOOK=Vector((0,0,1.44)),.80,.14
class Dish:
 def __init__(self):self.v=[];self.f=[];self.m=[];self.j=[]
 def add(self,verts,faces,mat,joint,hard=False):
  if hard:
   for f in faces:
    n=len(self.v);self.v+=[verts[i] for i in f];self.f.append(tuple(range(n,n+len(f))));self.m.append(mat);self.j+=[joint]*len(f)
   return
  n=len(self.v);self.v+=verts;self.f+=[tuple(i+n for i in f) for f in faces];self.m+=[mat]*len(faces);self.j+=[joint]*len(verts)
def globe(seg,ring,top=0,end=math.pi):
 """A unit ball, or the cap of one, with its pole on +Z."""
 v=[Vector((0,0,1))] if top==0 else [];f=[];first=len(v)
 rows=[top+(end-top)*(i+1)/ring for i in range(ring)] if top==0 else [top+(end-top)*i/ring for i in range(ring+1)]
 closed=end>=math.pi-1e-6
 if closed:rows=rows[:-1]
 for a in rows:v+=[Vector((math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a))) for b in (math.tau*k/seg for k in range(seg))]
 if top==0:f+=[(0,first+k,first+(k+1)%seg) for k in range(seg)]
 for r in range(len(rows)-1):
  for k in range(seg):
   a=first+r*seg+k;b=first+r*seg+(k+1)%seg;f.append((a,a+seg,b+seg,b))
 if closed:
  v.append(Vector((0,0,-1)));n=len(v)-1;a=n-seg;f+=[(n,a+(k+1)%seg,a+k) for k in range(seg)]
 return v,f
def ball(d,at,size,mat,joint,seg=12,ring=8,turn=(0,0,0),square=1,place=None):
 v,f=globe(seg,ring);r=Matrix.Rotation(turn[2],3,'Z')@Matrix.Rotation(turn[1],3,'Y')@Matrix.Rotation(turn[0],3,'X')
 q=lambda c:math.copysign(abs(c)**square,c)
 v=[Vector(at)+r@Vector((q(p.x)*size[0],q(p.y)*size[1],q(p.z)*size[2])) for p in v]
 d.add([place(p) for p in v] if place else v,f,mat,joint)
def bend(points,steps):
 """Catmull-Rom through (x,y,z,radius) stations."""
 p=[Vector(q) for q in points];p=[2*p[0]-p[1],*p,2*p[-1]-p[-2]];out=[]
 for i in range(1,len(p)-2):
  for k in range(steps):
   t=k/steps;a,b,c,e=p[i-1:i+3]
   out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3))
 return out+[p[-2]]
def pipe(d,points,mat,joint,sides=8,steps=3,place=None,flat_=1,loop=False):
 s=bend(points,steps);n=len(s);v=[];f=[];up=Vector((0,0,1));last=None
 for i,q in enumerate(s):
  at=q.to_3d();way=((s[(i+1)%n] if loop else s[min(n-1,i+1)]).to_3d()-(s[i-1] if loop else s[max(0,i-1)]).to_3d()).normalized()
  side=way.cross(last or (up if abs(way.z)<.9 else Vector((0,1,0)))).normalized();over=side.cross(way);last=over
  v+=[at+(side*math.cos(a)+over*math.sin(a)*flat_)*max(.001,q[3]) for a in (math.tau*k/sides for k in range(sides))]
 for i in range(n if loop else n-1):
  for k in range(sides):
   a=i*sides+k;b=i*sides+(k+1)%sides;c=(i+1)%n*sides;f.append((a,b,c+(k+1)%sides,c+k))
 if not loop:
  for i,flip in ((0,1),(n-1,0)):
   v.append(s[i].to_3d());c=len(v)-1
   for k in range(sides):
    a,b=i*sides+k,i*sides+(k+1)%sides;f.append((c,b,a) if flip else (c,a,b))
 if place:v=[place(p) for p in v]
 d.add(v,f,mat,joint)
def lip(d,at,joint,mat,sides=8,steps=3,**k):pipe(d,at,mat,joint,sides,steps,**k)
def face(p):
 """Flat face plan to breast. x across, z up, -y out of the skin."""
 a=p.x/ROUND;b=p.z/ROUND+LOOK;r=ROUND-p.y
 return CORE+Vector((math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b)))*r
def girth(z):
 """How wide the bird is at a height, with a belly and a string biting in."""
 t=(z-CORE.z)/ROUND;w=1+(.09*math.sin(math.pi*min(1,-t*1.15)) if t<0 else -.04*t*t)
 return w-.085*math.exp(-((z-.90)/.055)**2)+.03*math.exp(-((z-.79)/.07)**2)+.02*math.exp(-((z-1.02)/.07)**2)
def carcass(d):
 v,f=globe(32,24);out=[]
 for p in v:
  z=CORE.z+ROUND*p.z;w=girth(z);out.append(Vector((p.x*ROUND*w,p.y*ROUND*w*(1.04 if p.y>0 else 1),z)))
 d.add(out,f,'roast',BODY_)
 # The parson's nose, pointing up in disgust.
 ball(d,(0,.80,1.02),(.17,.22,.15),'roast',BODY_,10,7,(.75,0,0));ball(d,(0,.94,1.16),(.09,.11,.09),'crisp',BODY_,8,6,(.75,0,0))
 # Butcher's string and a bow, off centre.
 r=[.80*math.sqrt(1-((.90-CORE.z)/ROUND)**2)*girth(.90)]
 pipe(d,[(math.cos(a)*r[0],math.sin(a)*r[0],.90,.036) for a in (math.tau*k/24 for k in range(24))],'twine',BODY_,5,1,loop=True)
 a=-math.pi/2+1.02;at=Vector((math.cos(a)*(r[0]+.05),math.sin(a)*(r[0]+.05),.90));side=Vector((-math.sin(a),math.cos(a),0));out=Vector((math.cos(a),math.sin(a),0))
 ball(d,at,(.07,.06,.06),'twine',BODY_,8,6)
 for s in (-1,1):
  loop=[at+side*s*.05,at+side*s*.17+Vector((0,0,.10))+out*.05,at+side*s*.24+Vector((0,0,.02))+out*.05,at+side*s*.13-Vector((0,0,.05))+out*.04,at]
  pipe(d,[(*p,.026) for p in loop],'twine',BODY_,4,2)
  pipe(d,[(*at,.026),(*(at+side*s*.05+out*.05-Vector((0,0,.10))),.026),(*(at+side*s*.12+out*.05-Vector((0,0,.20))),.034)],'twine',BODY_,4,1)
def drumstick(d,s,joint):
 pipe(d,[(s*.40,.05,1.20,.18),(s*.47,.05,1.06,.36),(s*.52,.03,.86,.42),(s*.55,.01,.64,.32),(s*.56,-.01,.48,.17),(s*.56,-.01,.40,.10)],'roast',joint,14,2)
 pipe(d,[(s*.56,-.01,.50,.09),(s*.56,-.02,.32,.082),(s*.56,-.03,.16,.095)],'cream',joint,6,1)
 for x,y in ((-.105,-.09),(.105,-.03)):ball(d,(s*.56+x,y,.140),(.150,.165,.140),'cream',joint,10,7)
 # Paper chop frills, cut with the good scissors.
 for top,bottom,r0,r1,turn in ((.53,.27,.16,.30,0),(.57,.40,.14,.235,.5)):
  n=11;v=[];f=[]
  for k in range(n*2):
   a=math.tau*(k+turn)/(n*2);r=r1*(1.0 if k%2 else .80);z=bottom+(.0 if k%2 else .045)
   v+=[Vector((s*.56+math.cos(a)*r0,-.01+math.sin(a)*r0,top)),Vector((s*.56+math.cos(a)*r,-.01+math.sin(a)*r,z))]
  for k in range(n*2):
   a=k*2;b=(k*2+2)%(n*4);f.append((a,b,b+1,a+1))
  d.add(v,f,'linen',joint,True)
def wing(d,s,joint):
 pipe(d,[(s*.58,-.02,1.56,.12),(s*.72,-.03,1.57,.21),(s*.90,-.05,1.56,.215),(s*1.08,-.07,1.50,.15),(s*1.26,-.09,1.52,.17),(s*1.42,-.11,1.56,.145),(s*1.50,-.12,1.58,.10)],'roast',joint,10,2)
 ball(d,(s*1.53,-.12,1.59),(.155,.12,.165),'roast',joint,10,6)
 for a,n,r in ((1.05,.27,.078),(.38,.32,.082),(-.30,.29,.080),(-1.25,.22,.070)):
  x,z=math.cos(a),math.sin(a);p=Vector((s*1.53,-.13,1.59))
  pipe(d,[(p.x+s*x*k*n,p.y-.02*k,p.z+z*k*n,r*w) for k,w in ((.30,.9),(.62,1.05),(.95,1),(1.12,.55))],'crisp',joint,6,2)
 # Half a roast potato on each shoulder, tied on.
 ball(d,(s*.86,.05,1.77),(.235,.205,.180),'spud',joint,12,7,(0,s*.30,0),.85)
 pipe(d,[(s*(.86+math.cos(a)*.245),.05+.02*math.sin(3*a),1.77+math.sin(a)*.190-.30*math.cos(a)*.22,.024) for a in (math.tau*k/12 for k in range(12))],'twine',joint,4,1,loop=True)
def boat(d):
 """A real sauce boat, brim full. Spout one side, handle the other."""
 rows=[(2.12,.270,0),(2.165,.255,0),(2.195,.170,0),(2.225,.190,0),(2.275,.330,.03),(2.350,.430,.10),(2.440,.478,.24),(2.520,.500,.40),(2.590,.512,.58),(2.690,.530,1)]
 seg=24;v=[];f=[];m=[]
 def ring(z,r,t,grow=0):
  out=[]
  for k in range(seg):
   a=math.tau*k/seg;b=min(a,math.tau-a);pull=math.exp(-(b/.40)**2)*t*t
   out.append(Vector(((math.cos(a)*(r*1.10+grow)+.30*pull),math.sin(a)*(r*.72+grow)*(1-.30*pull),z+.13*pull+.045*t*t*math.exp(-((math.pi-b)/.6)**2))))
  return out
 for z,r,t in rows:v+=ring(z,r,t)
 for i in range(len(rows)-1):
  for k in range(seg):
   a=i*seg+k;b=i*seg+(k+1)%seg;f.append((a,b,b+seg,a+seg));m.append('fish' if i in (6,7) else 'linen')
 # Shift the whole boat so it sits level under its own weight, handle and all.
 for mat in ('linen','fish'):d.add(v,[q for q,w in zip(f,m) if w==mat],mat,BOAT)
 swell=[ring(2.660,.505,.94),ring(2.735,.36,.45),ring(2.770,.19,.1)];pour=[p for q in swell for p in q]
 d.add(pour+[Vector((.03,0,2.780))],[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(2) for k in range(seg)]+[(2*seg+k,2*seg+(k+1)%seg,3*seg) for k in range(seg)],'crisp',BOAT)
 pipe(d,[(*p,.038) for p in ring(2.692,.530,1,.010)],'gold',BOAT,5,1,loop=True)
 pipe(d,[(*p,.026) for p in ring(2.130,.272,0,.008)[::2]],'gold',BOAT,4,1,loop=True)
 pipe(d,[(-.52,0,2.66,.052),(-.72,0,2.80,.058),(-.92,0,2.70,.060),(-.90,0,2.48,.058),(-.72,0,2.34,.052),(-.42,0,2.36,.050)],'linen',BOAT,6,2)
 # It has already slopped over the side.
 for a,n in ((-2.02,.24),(-1.28,.40)):
  c,q=math.cos(a),math.sin(a);p=[]
  for t,w in ((0,.062),(.25,.064),(.6,.056),(1,.090)):
   z=2.715-n*t;r=.530-.12*max(0,(2.50-z)/.25)**1.4;p.append((c*(r*1.10+.040),q*(r*.72+.050),z,w))
  p.insert(0,(c*.50,q*.32,2.69,.055));pipe(d,p,'crisp',BOAT,7,2)
def rosemary(d):
 for bx,by,lean,tall in ((-.16,.04,-.24,.24),(.02,.08,.26,.20)):
  stem=[(bx+lean*t*t,by+.05*t,2.70+tall*t,.022-.008*t) for t in (0,.35,.7,1)];pipe(d,stem,'herb',SPRIG,4,1)
  for i in range(9):
   t=.16+.82*i/8;x,y,z=bx+lean*t*t,by+.05*t,2.70+tall*t;a=i*2.4;up=.55+.5*t
   w=Vector((math.cos(a)*math.cos(up),math.sin(a)*math.cos(up),math.sin(up)));n=.17-.05*t;p=Vector((x,y,z))
   if (p+w*n).z>2.97:n=max(.05,(2.97-z)/max(.2,w.z))
   pipe(d,[(*p,.008),(*(p+w*n*.5),.036),(*(p+w*n),.006)],'herb',SPRIG,4,1)
EYE=(.262,.195,.255,.200)
def features(d):
 x0,z0,r,bulge=EYE
 for s in (-1,1):
  ball(d,(s*x0,.045,z0-.008),(r*1.17,bulge*.82,r*1.17),'crisp',FACE,16,8,place=face)
  ball(d,(s*x0,0,z0),(r,bulge,r),'eyew',FACE,18,10,place=face)
  px,pz=s*(x0-.058),z0-.050
  ball(d,(px,-bulge*.94,pz),(.098,.032,.108),'pupil',PUPIL,12,5,place=face)
  ball(d,(px-.030,-bulge*.94-.028,pz+.036),(.030,.012,.030),'eyew',PUPIL,8,4,place=face)
  ball(d,(px+.032,-bulge*.94-.026,pz-.040),(.015,.010,.015),'eyew',PUPIL,6,4,place=face)
  # Seeing crosses, for the plate.
  for a in (.785,-.785):
   bar=[]
   for t in (-1,-.5,0,.5,1):
    q=.72*r*t;bar.append((s*x0+math.cos(a)*q,-bulge*math.sqrt(1-(q/r)**2)-.012,z0+math.sin(a)*q,.040))
   pipe(d,bar,'pupil',CROSS,6,1,place=face)
  # A heavy lid cut on the slant, with a burnt crust of a brow along its edge.
  tilt=.46;v,f=globe(16,4,0,1.33);lid=[]
  for p in v:
   q=Vector((p.x,p.y,p.z));a=-s*tilt;c,k=math.cos(a),math.sin(a)
   lid.append(face(Vector((s*x0+(q.x*c+q.z*k)*r*1.10,-.004+q.y*bulge*1.13,z0+(q.z*c-q.x*k)*r*1.10))))
  joint=BROW_L if s<0 else BROW_R;d.add(lid,f,'roast',joint)
  crust=[(.055,.165,.062),(.14,.220,.100),(.26,.300,.114),(.39,.385,.102),(.51,.460,.070),(.575,.490,.030)]
  pipe(d,[(s*x,-.170+.10*(x-.05)**2,z,w) for x,z,w in crust],'crisp',joint,8,2,place=face,flat_=.92)
  for x,z,w in ((.17,.285,.058),(.34,.405,.062),(.46,.475,.046)):ball(d,(s*x,-.155,z),(w,.060,w*.9),'crisp',joint,7,5,place=face)
 # A big bad underbite.
 frown=lambda x:-.62*x*x
 n=20;half=.42;v=[];f=[]
 for i in range(n+1):
  x=-half+2*half*i/n;e=math.sqrt(max(0,1-(x/half)**4));v+=[face(Vector((x,-.050,-.115+frown(x)))),face(Vector((x,-.066,-.37+frown(x)*.8))),face(Vector((x,-.050,-.115+frown(x)-.52*e)))]
 for i in range(n):
  a=i*3;f+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
 d.add(v,f,'umber',FACE)
 for i,(x,w,h) in enumerate(((-.335,.056,.050),(-.225,.062,.064),(-.100,.068,.072),(.035,.068,.066),(.160,.060,.074),(.275,.058,.058),(.365,.040,.042))):
  ball(d,(x,-.095,-.118+frown(x)-h*.80),(w,.050,h),'linen',FACE,8,5,(0,frown(x)*1.6*(1 if x<0 else -1),0),.55,face)
 pipe(d,[(x,-.070,-.095+frown(x),.046+.012*(1-abs(x)/.46)) for x in (-.46,-.36,-.24,-.12,0,.12,.24,.36,.46)],'crisp',FACE,7,1,place=face)
 # The jaw slides down the breast. It hides the back of the mouth until it does.
 v,f=globe(18,10);chin=[]
 for p in v:
  q=lambda c,e:math.copysign(abs(c)**e,c);x=q(p.x,.80)*.47
  chin.append(face(Vector((x,-.045+q(p.y,.9)*.110,-.505+q(p.z,.72)*.155+frown(x)*.62))))
 d.add(chin,f,'roast',JAW)
 for i,(x,w,h,mat) in enumerate(((-.300,.056,.056,'linen'),(-.185,.060,.070,'linen'),(-.062,.064,.062,'linen'),(.066,.066,.074,'gold'),(.195,.062,.064,'linen'),(.305,.050,.052,'linen'))):
  ball(d,(x,-.110,-.335+frown(x)*.85+h*.55),(w,.050,h),mat,JAW,8,5,(0,frown(x)*1.6*(1 if x<0 else -1),0),.55,face)
 pipe(d,[(x,-.108,-.372+frown(x)*.72,.046) for x in (-.44,-.34,-.22,-.11,0,.11,.22,.34,.44)],'crisp',JAW,7,1,place=face)
 # Tongue. Mostly for afterwards.
 pipe(d,[(.02,-.075,-.36,.10),(.03,-.090,-.48,.14),(.05,-.095,-.62,.14),(.06,-.090,-.72,.08)],'rouge',TONGUE,8,2,place=face,flat_=.42)
 # Sage and onion, everywhere but in the bird.
 for s in (-1,1):
  for x,z,r_,mat in ((.455,-.235,.060,'sage'),(.500,-.310,.050,'herb'),(.440,-.330,.048,'cream'),(.520,-.215,.040,'sage')):ball(d,(s*x,-.045,z),(r_,.050,r_*.95),mat,FACE,7,4,place=face)
def sunday_roast():
 d=Dish();carcass(d);features(d);boat(d);rosemary(d)
 for s,leg,arm in ((-1,LEG_L,WING_L),(1,LEG_R,WING_R)):drumstick(d,s,leg);wing(d,s,arm)
 floor=min(p.z for p in d.v);me=bpy.data.meshes.new('SundayRoast')
 me.from_pydata([(p.x,p.y,p.z-floor) for p in d.v],[],d.f);names=sorted(set(d.m))
 for n in names:me.materials.append(M[n])
 for p,n in zip(me.polygons,d.m):p.material_index=names.index(n);p.use_smooth=True
 links=me.attributes.new('link','INT','POINT')
 for i,j in enumerate(d.j):links.data[i].value=j
 import bmesh
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
 ob=bpy.data.objects.new('SundayRoast',me);bpy.context.scene.collection.objects.link(ob)
def roast_shade(part,materials):
 """Contact shade for the bird and for its face, each on its own: the face
 slides, so it must never leave its shadow behind on the breast. The oven
 browning then rides in the same byte."""
 from plate_shade import bake
 data=bytearray(base64.b64decode(part[0]));index=[q[0] for q in struct.iter_unpack('<H',base64.b64decode(part[1]))]
 for i in range(11,len(data),12):data[i]=0
 for own in (True,False):
  keep=[k for k in range(0,len(index),3) if (data[index[k]*12+7]<BODY_)==own];some=b''.join(struct.pack('<3H',*index[k:k+3]) for k in keep)
  half=[base64.b64encode(data).decode(),base64.b64encode(some).decode()];bake({'face' if own else 'bird':half});shade=base64.b64decode(half[0])
  for i in range(0,len(data),12):
   if (data[i+7]<BODY_)==own:data[i+11]=shade[i+11]
 roast=materials.index('roast');clamp=lambda x:max(0,min(1,x))
 for i in range(0,len(data),12):
  if data[i+6]!=roast:data[i+11]=round(data[i+11]*.7);continue
  x,y,z=[c/4096 for c in struct.unpack_from('<hhh',data,i)];j=data[i+7]
  if j<BODY_:brown=0
  elif j in (WING_L,WING_R):brown=.80*clamp((abs(x)-1.05)/.45)
  else:brown=.55*clamp((z-1.98)/.26)+.62*clamp((y-.36)/.44)+.70*clamp((.62-z)/.22)
  data[i+11]=min(215,round(data[i+11]*.75)+round(150*clamp(brown)))
 part[0]=base64.b64encode(data).decode()
group('sundayRoast',sunday_roast)
