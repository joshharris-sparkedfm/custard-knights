"""The Oven Watch flock. Model the hens from nothing and export only their parts.
Run: blender -b --factory-startup -P art/blender/hens.py [-- --blend]
The body, wings, head and tail keep the anchors of the first flock, so the saddle,
the coronet and the kindling still sit where they did. The face has its own joints.
"""
from pathlib import Path
from mathutils import Vector,Matrix
from math import sin,cos,pi,sqrt,atan2
import bpy,sys,json,struct,base64
base=Path(__file__).resolve().parent;repo=base.parents[1]
sys.path.insert(0,str(base))
from plate_shade import bake
dest=repo/'game/armour-kit.js'
raw=dest.read_bytes().decode('utf8')
stored=json.loads(raw.split('window.CKArmourKit=')[1].strip().rstrip(';'))
MAT={k:i for i,k in enumerate(stored['m'])}
# Joints of a hen on foot. The first four belong to the rider when she is saddled.
BODY,LEGS,WINGS,HEAD,TAIL=10,(11,12),(13,14),17,18
BROW,PUPILS,JAW,EYE=1,(2,5),3,4
parts={}
# Twenty hens at the size of a thumbnail do not need the mother hen's topology.
# The second pass builds the same bird again for the flock with half the triangles.
LITE=False
def add(part,verts,faces,mat,link,smooth=True):
 """Vertices are shared, so shading stays soft. mat is a name or one name per face."""
 if LITE:part=part.replace('bird_','lite_')
 parts.setdefault(part,[]).append((verts,faces,mat,link,smooth))
def ball(part,loc,scale,mat,link,rot=(0,0,0),seg=12,ring=8,shape=None):
 if LITE:seg,ring=(13,8) if seg>=16 else (max(5,round(seg*.67)),max(4,round(ring*.62)))
 m=Matrix.Translation(loc)@Matrix.LocRotScale(None,__import__('mathutils').Euler(rot),None)
 v=[];f=[]
 v.append((0,0,-1))
 for i in range(1,ring):
  a=pi*i/ring-pi/2
  for j in range(seg):
   b=2*pi*j/seg;v.append((cos(a)*cos(b),cos(a)*sin(b),sin(a)))
 v.append((0,0,1));top=len(v)-1
 for j in range(seg):
  k=(j+1)%seg
  f.append((0,1+k,1+j))
  for i in range(ring-2):
   a=1+i*seg+j;b=1+i*seg+k;f.append((a,b,b+seg,a+seg))
  f.append((1+(ring-2)*seg+j,1+(ring-2)*seg+k,top))
 out=[]
 for p in v:
  q=Vector((p[0]*scale[0],p[1]*scale[1],p[2]*scale[2]))
  if shape:q=shape(q,Vector(p))
  out.append(m@q)
 add(part,out,f,mat,link)
def tube(part,path,radii,mat,link,seg=8,squash=1,cap=True):
 """Sweep an ellipse along a path."""
 if LITE:
  seg=max(4,round(seg*.6))
  if len(path)==3:path,radii=[path[0],path[2]],[max(radii[:2]),radii[2]]
 v=[];f=[];pts=[Vector(p) for p in path]
 for i,p in enumerate(pts):
  d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  side=d.cross(Vector((0,0,1)) if abs(d.z)<.95 else Vector((0,1,0))).normalized();up=side.cross(d)
  for j in range(seg):
   a=2*pi*j/seg;v.append(p+side*cos(a)*radii[i]+up*sin(a)*radii[i]*squash)
 for i in range(len(pts)-1):
  for j in range(seg):
   k=(j+1)%seg;a=i*seg;f.append((a+j,a+seg+j,a+seg+k,a+k))
 if cap:
  f.append(tuple(range(seg)));f.append(tuple(reversed(range((len(pts)-1)*seg,len(pts)*seg))))
 add(part,v,f,mat,link)
def plume(part,root,direction,width,length,curl,mat,tip,link,face=(1,0,0),thick=.05,tipAt=.62,n=7,seg=6):
 """One broad curling feather. The last third takes the breed's second colour."""
 if LITE:n,seg=max(3,n//2),4
 d=Vector(direction).normalized();wide=Vector(face);wide=(wide-d*wide.dot(d)).normalized();lift=wide.cross(d).normalized()
 v=[];f=[];mats=[]
 for i in range(n+1):
  t=i/n;w=width*(sin(pi*min(1,.12+.88*t)**.72)**.8 if t<1 else .02);w=max(w,.012)
  c=Vector(root)+d*length*t+lift*curl*t*t
  for j in range(seg):
   a=2*pi*j/seg;v.append(c+wide*cos(a)*w+lift*sin(a)*thick*(1-.72*t))
 for i in range(n):
  for j in range(seg):
   k=(j+1)%seg;a=i*seg;f.append((a+j,a+k,a+seg+k,a+seg+j));mats.append(tip if (i+.5)/n>tipAt else mat)
 f.append(tuple(reversed(range(seg))));mats.append(mat);f.append(tuple(range(n*seg,n*seg+seg)));mats.append(tip)
 add(part,v,f,mats,link)
HC=Vector((0,-.40,1.25))
def body():
 # A plump pear. The chest is full, the rump lifts towards the tail.
 def pear(q,p):
  back=max(0,p.y);front=max(0,-p.y)
  q.x*=1-.17*back*back+.03*front
  q.z+=.20*back*back-.02*front
  if q.z<0:q.z*=.90
  return q
 ball('bird_base',(0,.05,.72),(.64,.72,.56),'cream',BODY,seg=16,ring=11,shape=pear)
 # A loose ruff of neck feathers hides the seam at every angle of the head.
 seg=12 if LITE else 18;v=[];f=[]
 axis=Vector((0,.30,-1)).normalized();side=Vector((1,0,0));fwd=side.cross(axis)
 rows=[(.02,.245),(.10,.330),(.18,.415),(.245,.480)]
 for r,(h,w) in enumerate(rows):
  for j in range(seg):
   a=2*pi*j/seg;drop=0 if r<3 else (.045 if j%2 else -.025)
   v.append(HC+Vector((0,.055,-.17))+axis*(h+drop)+side*cos(a)*w+fwd*sin(a)*(w*.98))
 for r in range(len(rows)-1):
  for j in range(seg):
   k=(j+1)%seg;f.append((r*seg+j,(r+1)*seg+j,(r+1)*seg+k,r*seg+k))
 add('bird_base',v,f,'cream',BODY)
def legs():
 for i,s in enumerate((-1,1)):
  tube('bird_base',[(s*.20,.05,.44),(s*.20,.055,.24),(s*.20,.04,.05)],[.066,.052,.057],'gold',LEGS[i],seg=7)
  for a in (-.50,0,.50):
   tube('bird_base',[(s*.20,.03,.050),(s*.20+sin(a)*.13,.03-cos(a)*.13,.053),(s*.20+sin(a)*.235,.03-cos(a)*.235,.026)],[.056,.051,.024],'gold',LEGS[i],seg=6,squash=.8)
  tube('bird_base',[(s*.20,.05,.045),(s*.20,.17,.028)],[.045,.02],'gold',LEGS[i],seg=6)
def wings():
 for i,s in enumerate((-1,1)):
  ball('bird_base',(s*.575,.03,.85),(.135,.315,.255),'cream',WINGS[i],rot=(.18,0,0),seg=12,ring=8)
  # Three long flight feathers and a short one, fanned behind the shoulder.
  for y,z,dy,dz,w,l in ((.02,.93,1,-.10,.115,.62),(-.02,.83,1,-.30,.120,.60),(-.07,.74,1,-.52,.115,.52),(-.13,.68,1,-.86,.095,.38)):
   plume('bird_base',(s*(.665+.05*(z-.8)),y,z),(s*.02,dy,dz),w,l,-s*.04,'cream','bread',WINGS[i],face=(0,-dz,dy),thick=.055,tipAt=.56,n=6,seg=6)
def head():
 ball('bird_base',HC,(.345,.350,.350),'cream',HEAD,seg=16,ring=11)
 # The upper bill hooks over the lower one. The tip is where the baker's bun is held.
 tube('bird_base',[(0,-.685,1.235),(0,-.80,1.245),(0,-.90,1.215),(0,-.945,1.165)],[.135,.110,.063,.016],'gold',HEAD,seg=9,squash=.74)
 for s in (-1,1):
  ball('bird_base',(s*.062,-.725,1.02),(.062,.050,.118),'candyred',HEAD,rot=(.12,0,s*.2),seg=8,ring=6)
def eyes(part,pupil,white,brow,jaw):
 def on(a,d,lat,dz):
  n=Vector((sin(a),-cos(a),0));t=Vector((cos(a),sin(a),0));return HC+n*(.345+d)+t*lat+Vector((0,0,dz))
 for s in (-1,1):
  a=s*.80
  look=pupil[(s+1)//2]
  ball(part,on(a,-.035,0,.080),(.172,.100,.192),'eyew',white,rot=(0,0,a),seg=14,ring=9)
  ball(part,on(a,.046,-s*.040,.066),(.102,.034,.124),'pupil',look,rot=(0,0,a),seg=12,ring=7)
  ball(part,on(a,.078,-.045,.122),(.036,.015,.038),'eyew',look,rot=(0,0,a),seg=7,ring=5)
  if brow is not None:
   # A heavy lid slants down to the bill, so she always means it.
   v=[];f=[]
   n=4 if LITE else 7
   for j in range(n):
    u=j/(n-1)*2-1;lat=-s*u*.190;z=.215-.095*u+.030*(1-u*u)
    for d,h in ((-.05,.080),(.080,.036),(.074,-.024),(-.05,-.020)):v.append(on(a,d,lat,z+h))
   for j in range(n-1):
    for k in range(4):
     q=(k+1)%4;f.append((j*4+k,j*4+q,(j+1)*4+q,(j+1)*4+k) if s<0 else (j*4+k,(j+1)*4+k,(j+1)*4+q,j*4+q))
   f.append((0,1,2,3) if s>0 else (3,2,1,0));e=(n-1)*4;f.append((e+3,e+2,e+1,e) if s>0 else (e,e+1,e+2,e+3))
   add(part,v,f,'leather',brow)
 tube(part,[(0,-.690,1.150),(0,-.79,1.140),(0,-.875,1.150)],[.100,.076,.018],'wood',jaw,seg=8,squash=.52)
def tail():
 for x,l,z in ((0,.60,.98),(-.15,.56,.95),(.15,.56,.95),(-.29,.46,.88),(.29,.46,.88)):
  plume('bird_tail',(x*.62,.52,z-.06),(x*1.1,.66,.98),.165,l,-.12,'cream','bread',TAIL,face=(1,-x*1.2,0),thick=.075,tipAt=.55,n=6,seg=7)
def sickles():
 # A cockerel carries two long dark arcs over a short bright fan.
 for x,l,m in ((0,.56,'fish'),(-.12,.52,'fish'),(.12,.52,'fish'),(-.24,.42,'visor'),(.24,.42,'visor')):
  plume('bird_rtail',(x*.6,.60,.97),(x*1.1,.80,.95),.105,l*1.18,-.42,m,'fish' if m=='visor' else 'visor',TAIL,face=(1,-x,0),thick=.045,tipAt=.62,n=8)
 for x in (-.20,0,.20):
  plume('bird_rtail',(x*.7,.62,.90),(x,1,.38),.10,.40,-.10,'bread','custard',TAIL,face=(1,-x,0),thick=.045,tipAt=.55,n=5)
def combs():
 for y,z,h in ((-.57,1.555,.105),(-.43,1.635,.140),(-.28,1.625,.120),(-.16,1.55,.085)):
  ball('bird_comb',(0,y,z),(.062,.088,h),'candyred',HEAD,rot=(-(y+.40)*1.1,0,0),seg=8,ring=6)
 # Runners wear a tall one, blown back by their own speed.
 for y,z,h,a in ((-.60,1.56,.12,-.10),(-.49,1.68,.19,-.30),(-.35,1.735,.225,-.50),(-.19,1.70,.205,-.72),(-.07,1.60,.15,-.95)):
  ball('bird_crest',(0,y,z),(.066,.090,h),'candyred',HEAD,rot=(a,0,0),seg=8,ring=6)
def helm():
 # A pudding basin with a rim, a nose guard and a plume that has seen better days.
 def dome(q,p):
  if q.z<-.02:q.z=-.02
  return q
 ball('bird_helm',(0,-.385,1.375),(.405,.415,.330),'steel',HEAD,seg=16,ring=10,shape=dome)
 seg=11 if LITE else 18
 for r,z,h,m in ((.418,1.365,.048,'gold'),):
  v=[];f=[]
  for k,(w,q) in enumerate(((r-.03,z-h),(r+.035,z-h*.6),(r+.035,z+h*.6),(r-.03,z+h))):
   for j in range(seg):
    a=2*pi*j/seg;v.append(Vector((cos(a)*w,-.385+sin(a)*w*1.025,q)))
  for k in range(3):
   for j in range(seg):
    i=(j+1)%seg;f.append((k*seg+j,k*seg+i,(k+1)*seg+i,(k+1)*seg+j))
  add('bird_helm',v,f,m,HEAD)
 tube('bird_helm',[(0,-.785,1.42),(0,-.835,1.30),(0,-.825,1.235)],[.052,.050,.030],'gold',HEAD,seg=6,squash=.6)
 ball('bird_helm',(0,-.385,1.715),(.070,.070,.050),'gold',HEAD,seg=8,ring=5)
 for x,l,c in ((0,.62,-.30),(-.07,.50,-.24),(.07,.50,-.24)):
  plume('bird_helm',(x*.5,-.38,1.70),(x*1.4,.42,1),.115,l,c,'team','team',HEAD,face=(1,0,0) if not x else (1,-x*3,0),thick=.07,n=7)
def plate():
 # A dented breastplate over the chest, with a rim and one proud rivet.
 seg,rows=(8,4) if LITE else (14,7);v=[];f=[];c=Vector((0,.05,.72))
 def at(a,b,k=1.045):
  x=sin(a)*cos(b);y=-cos(a)*cos(b);z=sin(b);q=Vector((x*.655*k,y*.735*k,z*.575*k));q.z-=.02*max(0,-y);return c+q
 A=1.12;lo,hi=-.72,.40
 for i in range(rows+1):
  b=lo+(hi-lo)*i/rows
  for j in range(seg+1):v.append(at(-A+2*A*j/seg,b))
 for i in range(rows):
  for j in range(seg):q=i*(seg+1)+j;f.append((q,q+1,q+seg+2,q+seg+1))
 add('bird_plate',v,f,'steel',BODY)
 run=(0,2,4,6,8,10,12) if LITE else range(13);rise=(0,2,4,6) if LITE else range(7)
 for path in ([at(-A+2*A*j/12,hi,1.06) for j in run],[at(-A+2*A*j/12,lo,1.06) for j in run],[at(-A,lo+(hi-lo)*j/6,1.06) for j in rise],[at(A,lo+(hi-lo)*j/6,1.06) for j in rise]):
  tube('bird_plate',path,[.036]*len(path),'gold',BODY,seg=5)
 ball('bird_plate',at(0,-.12,1.07),(.085,.040,.085),'gold',BODY,seg=8,ring=6)
def scarf():
 # Racing silks, in the colour of the knight who is currently a chicken.
 seg=16;v=[];f=[];axis=Vector((0,.30,-1)).normalized();side=Vector((1,0,0));fwd=side.cross(axis);o=HC+Vector((0,.055,-.17))
 for h,w in ((.02,.30),(.07,.375),(.15,.405),(.21,.375)):
  for j in range(seg):
   a=2*pi*j/seg;v.append(o+axis*h+side*cos(a)*w+fwd*sin(a)*w)
 for r in range(3):
  for j in range(seg):k=(j+1)%seg;f.append((r*seg+j,(r+1)*seg+j,(r+1)*seg+k,r*seg+k))
 add('bird_scarf',v,f,'team',BODY)
 for x in (-.10,.12):plume('bird_scarf',(x,-.03,1.12),(x*1.5,1,.10),.095,.62,.10,'team','team',BODY,face=(1,0,.2),thick=.035,n=6)
def custard():
 ball('bird_custard',(0,-.40,1.515),(.315,.320,.140),'custard',HEAD,seg=12,ring=7)
 ball('bird_custard',(.04,-.42,1.65),(.16,.16,.105),'custard',HEAD,seg=10,ring=6)
 for i,a in enumerate((-2.2,-1.2,-.4,.6,2.4)):
  ball('bird_custard',(cos(a)*.325,-.40+sin(a)*.325,1.37-.05*(i%2)),(.055,.055,.13),'custard',HEAD,seg=8,ring=6)
for LITE in (True,False):
 body();legs();wings();head();tail();sickles();combs();helm();plate()
 eyes('bird_face',PUPILS,EYE,BROW,JAW)
scarf();custard()
# Steve and the riders keep their own arms on those joints, so his face is fixed.
eyes('bird_stare',(HEAD,HEAD),HEAD,None,HEAD)
out={}
def encode(b):return base64.b64encode(b).decode('ascii')
sc=bpy.context.scene
for o in list(sc.objects):bpy.data.objects.remove(o)
for key,items in parts.items():
 points={};indices=bytearray()
 for n,(verts,faces,mat,link,smooth) in enumerate(items):
  me=bpy.data.meshes.new(key+str(n));me.from_pydata([tuple(v) for v in verts],[],faces);me.validate()
  names=sorted(set(mat if isinstance(mat,list) else [mat]))
  for k in names:me.materials.append(bpy.data.materials.get(k) or bpy.data.materials.new(k))
  for p in me.polygons:p.use_smooth=smooth;p.material_index=names.index(mat[p.index] if isinstance(mat,list) else mat)
  # Closed shells all face outwards, whichever way they were wound.
  import bmesh
  bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
  ob=bpy.data.objects.new(key+str(n),me);sc.collection.objects.link(ob)
  me.calc_loop_triangles();normals=[v.normal.copy() for v in me.vertices]
  for tri in me.loop_triangles:
   idx=MAT[names[tri.material_index]]
   for vi in tri.vertices:
    co=me.vertices[vi].co;no=normals[vi] if smooth else tri.normal
    record=struct.pack('<hhhbbbbbb',*[round(x*4096) for x in co],idx,link,*[round(x*125) for x in no],0)
    indices.extend(struct.pack('<H',points.setdefault(record,len(points))))
 out[key]=[encode(b''.join(points)),encode(indices)]
 print(key,'triangles',len(indices)//6)
bake(out)
# The mother hen's own finery stays, less the wing bars that the new wings now carry.
rows=list(struct.iter_unpack('<hhhBBbbbB',base64.b64decode(stored['parts']['bird_mother'][0])))
if any(r[4] in WINGS for r in rows):
 tris=list(struct.iter_unpack('<HHH',base64.b64decode(stored['parts']['bird_mother'][1])))
 keep=[t for t in tris if rows[t[0]][4] not in WINGS];used={}
 idx=bytearray()
 for t in keep:
  for i in t:idx.extend(struct.pack('<H',used.setdefault(i,len(used))))
 out['bird_mother']=[encode(b''.join(struct.pack('<hhhBBbbbB',*rows[i]) for i in used)),encode(idx)]
 print('bird_mother triangles',len(keep))
stored['parts'].update(out)
eol='\r\n' if '\r\n' in raw else '\n'
dest.write_bytes((raw.split('window.CKArmourKit=')[0]+'window.CKArmourKit='+json.dumps(stored,separators=(',',':'))+';'+eol).encode('utf8'))
if '--blend' in sys.argv:
 (repo/'build/chapel').mkdir(exist_ok=True,parents=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(repo/'build/chapel/Hens.blend'))
