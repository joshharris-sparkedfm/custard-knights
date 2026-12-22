"""Real-time cast. Export authored meshes in bind space, with rigid joints and smooth normals."""
from pathlib import Path
import struct,json,base64,sys
base=Path(__file__).resolve().parent
repo=base.parents[1]
sys.path.insert(0,str(base))
source=(base/'knight.py').read_text('utf-8-sig').split('show(DEFAULT)')[0]
# Use the original silhouettes without the offline subdivision and ink shells.
source=source.replace('if outline:', 'if False:').replace('if sub:', 'if False:')
source=source.replace('steps=48','steps=16').replace('segments=32, ring_count=16','segments=10, ring_count=6').replace('verts=32','verts=12').replace('b.segments = 3','b.segments = 1')
source=source.replace('bpy.ops.wm.read_homefile(use_empty=True)','bpy.ops.wm.read_factory_settings(use_empty=True)')
exec(source)
from visor_review import apply_all_visors
from mathutils import Matrix
from math import pi,sin,cos
BODY={o.name for o in sc.objects if o.type=='MESH'}-set(sum(GROUPS.values(),[]))
original={k:list(v) for k,v in GROUPS.items()}
apply_all_visors(globals(),'open')
opened={'open_'+k[5:]:v for k,v in GROUPS.items() if k.startswith('helm_')}
GROUPS.update(original)
apply_all_visors(globals(),'closed')
GROUPS.update(opened)
# A new gilded steel profile. Separate polished bevel and cool light-catching central ridge.
def center_mesh(ob):
 # knight.py applies transforms including location. Re-centre our rotated
 # additions on their own local pivot before setting any rotation.
 center=sum((v.co for v in ob.data.vertices),Vector())/len(ob.data.vertices)
 for v in ob.data.vertices:v.co-=center
 ob.location+=center
 return ob
def forged():
 me=bpy.data.meshes.new('Silverlight')
 verts=[];faces=[]
 # Narrow hollow between two burnished ridges. The fuller runs out
 # short of the tip, leaving an unbroken diamond point.
 section=[(-1,0),(-.71,-.82),(-.24,-1), (0,-.54),(.24,-1),(.71,-.82),
          (1,0),(.71,.82),(.24,1),(0,.54),(-.24,1),(-.71,.82)]
 stations=[(.14,.097,.037),(.245,.119,.044),(.356,.108,.041),(.52,.099,.038),
           (1.093,.076,.031),(1.208,.067,.028),(1.341,.04,.018),(1.46,.001,.001)]
 n=len(section)
 for z,w,h in stations:
  for x,y in section:
   if z>1.15 and x==0:y=1 if y>0 else -1
   verts.append((w*x,h*y,z))
 for i in range(len(stations)-1):
  for j in range(n):
   a=i*n+j;b=i*n+(j+1)%n
   faces.append((a,b,b+n,a+n))
 me.from_pydata(verts,[],faces);o=bpy.data.objects.new('Forged',me);sc.collection.objects.link(o);o.parent=sw
 for k in ['steel','mail','cream']:me.materials.append(M[k])
 for f in me.polygons:
  stripe=f.index%6
  f.material_index=2 if stripe in (0,5) else 1 if stripe in (2,3) and f.index//n<5 else 0
 for z,r,h,m in [(.175,.121,.034,'gold'),(.198,.107,.014,'mail')]:
  cyl('Ferrule',(0,0,z),r,h,M[m],verts=10,parent=sw)
 for side in (-1,1):
  o=cube('quillon',(side*.143,0,.10),(.159,.045,.039),M['gold'],bevel=.022,parent=sw);center_mesh(o).rotation_euler.y=side*.23
  sphere('end',(side*.285,0,.067),(.052,.048,.055),M['gold'],parent=sw)
 cyl('enamel',(0,-.067,.122),.055,.04,M['team'],rot=(pi/2,0,0),parent=sw)
 cyl('grip',(0,0,-.064),.054,.311,M['leather'],verts=10,parent=sw)
 for j in range(5):cyl('wire',(0,0,-.184+.054*j),.056,.01,M['gold'],parent=sw)
 cyl('collar',(0,0,-.22),.073,.047,M['gold'],verts=8,parent=sw)
 sphere('pommel',(0,0,-.271),(.082,.067,.078),M['steel'],parent=sw)
 cyl('inlay',(0,-.066,-.271),.033,.02,M['team'],rot=(pi/2,0,0),verts=8,parent=sw)
group('forged',forged)
def whisk():
 for a in [0,pi/3,2*pi/3]:
  bpy.ops.mesh.primitive_torus_add(major_radius=.16,minor_radius=.014,major_segments=18,minor_segments=5,location=(0,0,.97),rotation=(pi/2,0,a))
  o=bpy.context.object;o.scale=(1,2.2,1);finish(o,M['gold'],parent=sw)
 cyl('haft',(0,0,.40),.04,.54,M['gold'],parent=sw)
group('blade_goldenWhisk',whisk)
def accessory(k):
 # Weapons share the same wrist space. Local +Z is the line of flight.
 def band(name,lo,hi,r,m,r2=None):
  return cyl(name,(0,0,(lo+hi)/2),r,hi-lo,M[m],r2=r2,verts=12,parent=sw)
 def stick(name,a,b,r,m):
  a=Vector(a);b=Vector(b)
  ob=cyl(name,(a+b)/2,r,(b-a).length,M[m],verts=8,parent=sw)
  center_mesh(ob).rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
 if k=='bombs':
  # Black iron shell, brass neck and short bent wick like the court prop.
  sphere('shell',(0,0,.29),(.32,.32,.32),M['dark'],parent=sw)
  band('socket',.565,.635,.156,'gold',.101)
  band('cap',.63,.683,.092,'mail')
  stick('wick',(0,0,.66),(.049,0,.783),.029,'wood')
  stick('wick',(.048,0,.778),(.156,0,.82),.026,'cream')
  sphere('ember',(.156,0,.82),(.062,.059,.064),M['custard'],parent=sw)
 if k=='cannon':
  band('chamber',-.16,.22,.185,'mail',.24)
  band('tube',.21,.90,.223,'gold',.18)
  for z in [.20,.71,.88]:band('band',z,z+.07,.239,'leather')
  band('muzzle',.94,1,.227,'gold')
  band('bore',1,1.008,.164,'dark')
  stick('sight',(0,0,.78),(0,.24,.78),.032,'steel')
 if k=='croissant':
  # One continuous crescent. Seven rolled folds taper into the ends.
  n=10
  verts=[];faces=[]
  for i in range(43):
   t=i/42
   a=(2*t-1)*1.98
   r=.008+.197*sin(pi*t)**.64*(.90-.10*cos(14*pi*t))
   for j in range(n):
    b=j*2*pi/n
    edge=.393+r*cos(b)
    verts.append((edge*sin(a),.88*r*sin(b),edge*cos(a)))
    if i:
     u=(i-1)*n+j;v=(i-1)*n+(j+1)%n
     faces.append((u,u+n,v+n,v))
  faces.extend([tuple(range(n)),tuple(reversed(range(n*42,n*43)))])
  me=bpy.data.meshes.new('Rolled dough')
  me.from_pydata(verts,[],faces)
  o=bpy.data.objects.new('Butter crescent',me);sc.collection.objects.link(o);o.parent=sw
  for m in ['bread','wood','custard']:me.materials.append(M[m])
  for f in me.polygons:
   row=f.index//n
   f.use_smooth=True
   f.material_index=1 if row%6==0 or row>=41 else 2 if row%6==2 else 0
 if k=='ak47':
  cube('receiver',(0,0,.245),(.081,.137,.392),M['mail'],bevel=.024,parent=sw)
  cube('walnut',(0,0,-.285),(.072,.119,.21),M['wood'],bevel=.03,parent=sw)
  cube('fore-end',(0,0,.71),(.086,.111,.146),M['wood'],bevel=.02,parent=sw)
  cube('magazine',(0,-.212,.29),(.069,.183,.089),M['dark'],bevel=.028,parent=sw)
  band('barrel',.82,1.26,.047,'mail')
  band('cap',1.18,1.26,.063,'gold')
exec(compile((base/'fletcher.py').read_text('utf8'),'fletcher.py','exec'))
for k in ['bombs','cannon','croissant','ak47']:group('held_'+k,lambda:accessory(k))
def wings():
 for sign in [-1,1]:
  for j in range(3):
   o=sphere('icing',((.60+j*.076)*sign,.012,1.66+j*.129),(.089,.115,.225),M['cream'] if j!=1 else M['plume'])
   center_mesh(o).rotation_euler.y=sign*(1.03-j*.19)
group('angel',wings)
def crest():
 # Stand behind the dessert, readable over the whipped peak from the front.
 for i in range(-2,3):
  o=sphere('comb',(i*.145,.285,2.378-abs(i)*.079),(.128,.169,.375-abs(i)*.032),M['candyred'])
  center_mesh(o).rotation_euler.y=i*.234
group('comb',crest)
def bowl():
 # The earned Rice Guard is a fluted guard around the house serving.
 lathe('rice',[(.5,1.745),(.635,1.838),(.66,1.897),(.614,1.905),(.493,1.807)],M['visor'],steps=32)
 lathe('ring',[(.652,1.874),(.67,1.88),(.666,1.913),(.651,1.916)],M['cream'],steps=32)
 for i in range(18):
  a=i*pi/9
  o=sphere('flute',(.608*cos(a),.608*sin(a),1.828),(.069,.042,.053),M['gold'])
  center_mesh(o).rotation_euler.z=a
group('rice',bowl)
# A raised boss and metal rim put the crest above the shield face.
for name in sum((v for k,v in GROUPS.items() if k.startswith('emb_')),[]):
 o=bpy.data.objects[name]
 if o.parent==sh:o.location.y-=.061
def edging():
 for i in range(7):
  a,b=pts[i],pts[(i+1)%7]
  x,z=(a[0]+b[0])*.49,(a[1]+b[1])*.49
  d=math.hypot(a[0]-b[0],a[1]-b[1])
  o=cube('rim',(x,-.108,z),(d*.51,.014,.016),M['gold'],bevel=.006,parent=sh)
  center_mesh(o).rotation_euler.y=-math.atan2(b[1]-a[1],b[0]-a[0])
  sphere('brad',(a[0]*.865,-.12,a[1]*.865),(.018,.014,.018),M['gold'],parent=sh)
 for sign in [-1,1]:
  for i in range(3):
   x=sign*(.16+i*.091)
   sphere('beltStud',(x,-math.sqrt(.49*.49-x*x),.5),(.019,.018,.02),M['gold'])
 lathe('sash',[(.48,.45),(.487,.56)],M['leather'],steps=24)
 for z in (.45,.56):lathe('cord',[(.49,z-.011),(.49,z+.011)],M['gold'],steps=24)
 for sign in [-1,1]:
  o=sphere('shoulder',(sign*.49,-.015,1.04),(.31,.344,.212),M['steel'])
  for i in range(3):
   sphere('shoulder_pin',(sign*(.36+.12*i),-.33,1.048),(.027,.023,.03),M['gold'])
group('edging',edging)
# The same guard seen in the crossing memory. The eye lights follow the head.
def serving():
 # The tray lies flat with its local -Y pointing up. Put the cuts in
 # that face so they stay visible over the lip in the story camera.
 sphere('heel',(0,.051,0),(.194,.073,.113),M['wood'])
 sphere('loaf',(0,-.024,0),(.202,.122,.127),M['bread'])
 for i in [-1,0,1]:
  o=sphere('score',(i*.085,-.135+abs(i)*.013,0),(.024,.014,.077),M['cream'])
  center_mesh(o).rotation_euler.y=.41
group('roll',serving)
def bran():
 def velvet(name,location,radii,material):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16,location=location)
  ob=bpy.context.object;ob.name=name;ob.scale=radii;bpy.ops.object.transform_apply(scale=True)
  finish(ob,material)

 velvet('hood',(0,0,1.59),(.705,.656,.677),M['visor'])
 velvet('velvet',(0,-.19,1.597),(.609,.573,.518),M['dark'])
 lathe('band',[(.51,1.96),(.756,2.155),(.759,2.208),(.696,2.181)],M['visor'],steps=28)
 lathe('brass',[(.739,2.12),(.766,2.138),(.766,2.17),(.753,2.18)],M['gold'],steps=28)
 lathe('scarf',[(.41,.977),(.585,1.092),(.59,1.138),(.513,1.18)],M['cream'],steps=24)
 sphere('steamed',(0,0,2.19),(.721,.661,.099),M['bread'])
 for n,r,z in [(11,.593,2.211),(7,.364,2.245),(3,.136,2.274)]:
  for j in range(n):
   a=j*2*pi/n+r*7
   o=sphere('pilau',(r*cos(a),r*sin(a),z+.017*cos(a*6)),(.134,.162,.095),M['cream'])
   center_mesh(o).rotation_euler.z=a+.39
group('bran',bran)
def eyesB():
 for d in [-1,1]:
  o=sphere('lamp',(d*.235,-.722,1.624),(.074,.038,.123),M['custard'])
  center_mesh(o).rotation_euler.z=d*.29
  sphere('glint',(d*.235-.01,-.753,1.669),(.023,.011,.032),M['eyew'])
group('look',eyesB)
def platter():
 cube('tray',(0,0,0),(.316,.051,.421),M['visor'],bevel=.051,parent=sh)
 # Bran turns his back on the crossing to let the cooks pass. The diagonal
 # wraps around the tray, so the same badge reads in both directions.
 for side in (-1,1):
  cube('liner',(0,.048*side,0),(.273,.013,.38),M['steel'],bevel=.012,parent=sh)
  for d in [-1,1]:
   cube('raised',(0,.07*side,d*.385),(.264,.02,.019),M['gold'],bevel=.013,parent=sh)
   cube('raised',(d*.28,.07*side,0),(.017,.02,.389),M['gold'],bevel=.013,parent=sh)
   for k in [-1,1]:sphere('rivets',(d*.273,.084*side,k*.382),(.031,.024,.032),M['gold'],parent=sh)
  for offset,radius,mat in [(0,.076,'cream'),(.126,.014,'gold'),(-.126,.014,'gold')]:
   o=cube('stripe',(0,.074*side,offset),(.311,.013,radius),M[mat],bevel=.006,parent=sh)
   center_mesh(o).rotation_euler.y=-.834
group('tray',platter)
def houseRice():
 for sign in [-1,1]:
  o=sphere('ear',(sign*.658,0,1.66),(.103,.21,.25),M['visor'])
  for j in [-1,0,1]:
   o=sphere('grain',(sign*.736,j*.096,1.68),(.044,.066,.131),M['cream']);center_mesh(o).rotation_euler.x=-j*.41
group('grains',houseRice)
def houseCustard():
 for sign in [-1,1]:
  for j in [0,1,2]:
   cyl('stud',(sign*(.55+j*.036),-.28,1.61+j*.064),.027,.044,M['gold'],rot=(pi/2,0,0),verts=7)
group('beads',houseCustard)
def import_mesh(file,span,z,key,limit,par=ROOT):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base/(file+'.glb')))
 o=max([a for a in bpy.context.selected_objects if a.type=='MESH'],key=lambda a:len(a.data.vertices))
 o.data.transform(o.matrix_world);o.parent=None;o.matrix_world.identity()
 verts=o.data.vertices
 lo=Vector([min(v.co[i] for v in verts) for i in range(3)])
 hi=Vector([max(v.co[i] for v in verts) for i in range(3)])
 print(file,hi-lo)
 axis=max(range(3),key=lambda i:(hi-lo)[i])
 turn=Matrix.Rotation(pi/2,3,'X') if axis==1 else Matrix.Rotation(-pi/2,3,'Y') if axis==0 else Matrix.Identity(3)
 for v in verts:
  u=turn@(v.co-(lo+hi)*.5);v.co=u*(span/max(hi-lo))+Vector((0,0,z+span*.5))
 o.data.update();o.data.materials.clear();o.data.materials.append(M[key])
 for f in o.data.polygons:f.material_index=0;f.use_smooth=True
 d=o.modifiers.new('Game mesh','DECIMATE');d.ratio=min(1.,limit/len(o.data.polygons))
 o.parent=par;return o.name
GROUPS['blade_spoon']=[import_mesh('golden-spoon',1.43,-.08,'gold',450,sw)]
GROUPS['toque']=[import_mesh('bakery-toque',.98,1.89,'cream',680)]
# Split the bind pose into rigid links. Cloth and plume get additional shader deformation.
for name in sorted(BODY):
 o=bpy.data.objects[name]
 if o.parent==sh:part='shield'
 elif name.startswith(('arm','cuff','glove')):part='right' if '-1' in name else 'left'
 elif name.startswith(('boot','leg')):part='legR' if '-1' in name else 'legL'
 else:part='body'
 GROUPS.setdefault(part,[]).append(name)
# Stage machinery uses the character renderer's vertex format and material palette.
def paddle_wheel():
 for i in range(16):
  a=i*pi/8
  for y,r,w,m in [(-.176,1.82,.075,'wood'),(.15,1.82,.085,'wood'),(-.251,1.84,.027,'gold'),(-.19,1.47,.052,'leather')]:
   o=cube('felloe',(r*sin(a),y,r*cos(a)),(r*.204,.04,w),M[m],bevel=.014)
   center_mesh(o).rotation_euler.y=a
  if i%2==0:
   o=cube('spoke',(.97*sin(a),0,.97*cos(a)),(.109,.163,.882),M['wood'],bevel=.025)
   center_mesh(o).rotation_euler.y=a
  o=cube('scoop',(1.98*sin(a),0,1.98*cos(a)),(.082,.31,.19),M['team'],bevel=.032)
  center_mesh(o).rotation_euler.y=a-.15
  sphere('rivet',(1.80*sin(a),-.28,1.80*cos(a)),(.073,.048,.073),M['gold'])
 for d,r,m in [(.54,.52,'wood'),(.66,.382,'gold'),(.81,.286,'visor'),(.902,.167,'gold')]:
  cyl('axle',(0,0,0),r,d,M[m],rot=(pi/2,0,0),verts=12)
group('millwheel',paddle_wheel)
def capstan():
 for d in [-1,1]:
  cube('oak_post',(d*.898,0,-.192),(.138,.254,1.15),M['wood'],bevel=.058)
  for z in [-1.195,.76]:
   cube('iron_cap',(d*.898,0,z),(.164,.281,.089),M['visor'],bevel=.032)
   sphere('bolt',(d*.898,-.278,z),(.061,.048,.061),M['gold'])
  cube('shoe',(d*.898,0,-1.354),(.306,.54,.092),M['leather'],bevel=.044)
 cyl('axle',(0,0,0),.191,2.59,M['visor'],rot=(0,pi/2,0))
 for j in range(-4,5):
  cyl('rope',(j*.114,0,0),.402,.104,M['bread'] if j%2 else M['gold'],rot=(0,pi/2,0),verts=20)
 for x in [-.61,.61]:cyl('rim',(x,0,0),.485,.115,M['leather'],rot=(0,pi/2,0),verts=20)
 for z in [-1.12]:
  cube('tie',(0,0,z),(1.03,.19,.122),M['wood'],bevel=.035)
group('winch',capstan)
def crank():
 cyl('axle',(0,0,0),.194,.523,M['gold'],rot=(0,pi/2,0))
 cube('crank',(0,0,.32),(.084,.108,.39),M['steel'],bevel=.076)
 cyl('handle',(.212,0,.68),.095,.521,M['wood'],rot=(0,pi/2,0))
 for x in [.016,.434]:cyl('cap',(x,0,.68),.115,.082,M['gold'],rot=(0,pi/2,0))
group('crank',crank)
def counter():
 for x in [-1.19,1.19]:
  for y in [-.48,.48]:
   cube('post',(x,y,-.39),(.134,.12,.86),M['wood'],bevel=.024)
   cube('foot',(x,y,-1.15),(.165,.145,.097),M['leather'],bevel=.025)
 cube('board',(0,0,.37),(1.574,.78,.145),M['wood'],bevel=.047)
 cube('edge',(0,-.755,.36),(1.527,.048,.051),M['gold'],bevel=.016)
 for x in [-1.3,0,1.3]:sphere('rivet',(x,-.808,.36),(.076,.041,.076),M['leather'])
 cube('cloth',(0,0,.521),(.76,.8,.044),M['cream'],bevel=.024)
 cube('cloth',(0,-.806,.123),(.76,.03,.42),M['cream'],bevel=.018)
 for x in [-.583,.583]:cube('trim',(x,-.851,.124),(.058,.012,.42),M['team'],bevel=.011)
group('counter',counter)
def guest():
 lathe('plate',[(0,-.18),(.96,-.18),(1.22,-.012),(1.21,.043),(.855,-.098),(0,-.098)],M['cream'],steps=32)
 lathe('edge',[(1.173,-.031),(1.239,.012),(1.213,.062),(1.132,.014)],M['gold'],steps=32)
 sphere('roll',(0,0,.236),(.68,.526,.391),M['bread'])
 for i in [-1,0,1]:
  o=sphere('cut',(i*.248,-.182,.574-abs(i)*.045),(.047,.182,.041),M['cream'])
  center_mesh(o).rotation_euler.z=-.211
group('plate',guest)
GROUPS['saucer']=[n for n in GROUPS['plate'] if n.startswith(('plate','edge'))]
def regalia():
 lathe('crown',[(.47,1.912),(.634,2.15),(.665,2.17),(.64,2.26),(.57,2.251)],M['gold'],steps=24)
 for i in range(9):
  a=i*2*pi/9
  x=.583*sin(a);y=-.583*cos(a)
  cyl('coronet',(1.04*x,1.04*y,2.325),.173,.33,M['gold'],r2=.028,verts=6)
  sphere('pearl',(1.04*x,1.04*y,2.51),(.079,.079,.079),M['cream'])
  sphere('ruby',(1.132*x,1.132*y,2.17),(.070,.069,.07),M['candyred'])
group('coronet',regalia)
# Bramble's original saddle and proportions, in a neutral four-hoof bind pose.
import textwrap
exec(compile((base/'bridle.py').read_text('utf8'),'bridle.py','exec'))
def horse():
    blocks=(base/'palfrey.py').read_text('utf-8-sig')
    code=textwrap.dedent(blocks[blocks.index('  bob='):blocks.index('exec(src')])
    mapping={'clay':'leather','slate':'mail','port':'team'}
    limbs=[]
    def bead(pos,scale,material,*args):
        o=sphere('pony', (0,0,0),scale,M[mapping.get(material,material)])
        o.location=pos
        if len(limbs)<16:o.name='hoof%d'%(len(limbs)//4)
        elif len(limbs)<20:
            # The reserve atlas keeps its original tail.
            bpy.data.objects.remove(o,do_unlink=True)
            limbs.append(None)
            return None
        limbs.append(o);return o
    def block(pos,scale,material,a=0):
        o=cube('stirrup',(0,0,0),scale,M[mapping.get(material,material)],bevel=.02)
        o.location=pos;o.rotation_euler.y=a;return o
    def ring(pos,r,t,m,**kw):
        bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=r-t,major_segments=12,minor_segments=5,location=pos,rotation=(pi/2,0,0))
        finish(bpy.context.object,M[m])
    exec(code,dict(globals(),q=0,step=0,bead=bead,block=block,ring=ring))
    bridle()
group('pony',horse)
group('rooster_saddle',rooster_saddle)
# Bring the six race birds over from the same Blender authoring file.
hen=(base/'knight.py').read_text('utf-8-sig')
CM={k:M[v] for k,v in {'hen':'cream','beak':'gold','comb':'candyred','rgreen':'fish','rblue':'visor','rorange':'bread'}.items()}
exec(textwrap.dedent(hen[hen.index('    CROOT ='):hen.index('    BODYP =')]))
for k,ns in CG.items():GROUPS['bird_'+k]=ns
exec(compile((base/'kitchen_live.py').read_text('utf8'),'kitchen_live.py','exec'))
exec(compile((base/'visitor.py').read_text('utf8'),'visitor.py','exec'))
exec(compile((base/'threshold.py').read_text('utf8'),'threshold.py','exec'))
exec(compile((base/'roost.py').read_text('utf8'),'roost.py','exec'))
exec(compile((base/'tally.py').read_text('utf8'),'tally.py','exec'))
exec(compile((base/'supper.py').read_text('utf8'),'supper.py','exec'))
exec(compile((base/'brood.py').read_text('utf8'),'brood.py','exec'))
exec(compile((base/'desserts.py').read_text('utf8'),'desserts.py','exec'))
exec(compile((base/'tabards.py').read_text('utf8'),'tabards.py','exec'))
exec(compile((base/'kitchen_capes.py').read_text('utf8'),'kitchen_capes.py','exec'))
exec(compile((base/'flour_keys.py').read_text('utf8'),'flour_keys.py','exec'))
exec(compile((base/'siege_coop.py').read_text('utf8'),'siege_coop.py','exec'))
exec(compile((base/'sunday_roast.py').read_text('utf8'),'sunday_roast.py','exec'))
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
out={};materials=list(M)
def encode(b):return base64.b64encode(b).decode('ascii')
for key,names in GROUPS.items():
 if key=='blade_steel':continue
 points={};indices=bytearray()
 for name in names:
  ob=bpy.data.objects[name]
  if ob.type!='MESH':continue
  o=ob.evaluated_get(deps);me=o.to_mesh();me.calc_loop_triangles()
  world=o.matrix_world.copy()
  if ob.parent==sw:world=sw.matrix_world.inverted()@world
  if ob.parent==sh:world=sh.matrix_world.inverted()@world
  normal=world.to_3x3().inverted_safe().transposed()
  link=5 if ob.parent==sh else ob.get('socket',0)
  if key=='rooster_saddle':link=10
  if key=='pony':
   link=11+int(name[4]) if name.startswith('hoof') else 10
  if key.startswith('bird_'):
   # Slots 15 and 16 describe the string and arrow on a mounted archer.
   if key=='bird_kindling':link=10
   elif name.startswith(('cleg','cfoot')):link=11+int('-1' not in name)
   elif name.startswith('cwing'):link=13+int('-1' not in name)
   elif name.startswith(('ctail','crtail','fan')):link=18
   elif name.startswith(('cbody','ruff','pleat','brooch')):link=10
   else:link=17
  # Cache vertex normals before looking up loop triangles in Blender 5.2.
  vertex_normals=[v.normal.copy() for v in me.vertices]
  links=[v.value for v in me.attributes['link'].data] if 'link' in me.attributes else None
  for tri in me.loop_triangles:
   mat=me.materials[tri.material_index].name
   if mat=='ink':continue
   idx=materials.index(mat) if mat in materials else materials.index('dark')
   for vi in tuple(tri.vertices):
    v=me.vertices[vi];co=world@v.co
    n=(normal@(vertex_normals[vi] if me.polygons[tri.polygon_index].use_smooth and not name.startswith(('blade','quillon','shieldface')) else tri.normal)).normalized()
    record=struct.pack('<hhhbbbbbb',*[round(x*4096) for x in co],idx,links[vi] if links else link,*[round(x*125) for x in n],0)
    indices.extend(struct.pack('<H',points.setdefault(record,len(points))))
  o.to_mesh_clear()
 if points:
  out[key]=[encode(b''.join(points)),encode(indices)]
  print(key,len(indices)//6)
# Separate joint slots for the two lunches and the full serving tray.
for idx in range(3):out['roll'+str(idx)]=out['roll']
del out['roll']
print('materials',materials)
from plate_shade import bake
cloth='--cloth-only' in sys.argv
if cloth:out={k:out[k] for k in ('shield','cape_peg','cape_butter')}
keys_only='--keys-only' in sys.argv
if keys_only:out={'flourKeys':out['flourKeys']}
ram='--ram-only' in sys.argv
dinner='--dinner-only' in sys.argv
if dinner:out={'sundayRoast':out['sundayRoast']}
if ram:out={'siegeCoop':out['siegeCoop']}
bread='--bread-only' in sys.argv
if bread:
 out={k:v for k,v in out.items() if k in ('wholeBun','halfBun')}
 assert len(out)==2
lunch='--lunch-only' in sys.argv
if lunch:
 out={k:v for k,v in out.items() if k in ('roll0','roll1','roll2')}
 assert len(out)==3
tally='--tally-only' in sys.argv
tally_parts={'decree','dispatch','stall','slats','fallen'}
if tally:out={k:out[k] for k in tally_parts}
supper='--supper-only' in sys.argv
if supper:
 out={k:v for k,v in out.items() if k in ('trestle','damask')}
 assert len(out)==2
roost='--roost-only' in sys.argv
coop={'coopBack','coopFront','yolkKey'}
if roost:
 out={k:v for k,v in out.items() if k in coop}
 assert len(out)==3
hinge='--hinge-only' in sys.argv
if hinge:
 out={k:v for k,v in out.items() if k in ('pantryDoor','pantryFrame','seventhChair')}
 assert len(out)==3
arms='--arms-only' in sys.argv
if arms:
 out={k:v for k,v in out.items() if k in ('held_bow','bow_string','bow_shaft','forged','pony')}
 assert len(out)==5
companies='--companies-only' in sys.argv
if companies:
 out={k:v for k,v in out.items() if k.startswith(('mantle_','pack_'))}
 assert len(out)==6
throws='--throws-only' in sys.argv
if throws:out={k:out[k] for k in ('held_bombs','held_croissant')}
quarrel_only='--quarrel-only' in sys.argv
fittings={'held_crossbow','bow_bridle','bow_quarrel'}
if quarrel_only:
 out={k:out[k] for k in fittings}
bake(out)
if 'sundayRoast' in out:roast_shade(out['sundayRoast'],materials)
if throws or quarrel_only or cloth or keys_only or ram or dinner or bread or lunch or tally or supper or roost or hinge or arms or companies or '--tray-only' in sys.argv:
 dest=repo/'game/armour-kit.js'
 stored=json.loads(dest.read_text().split('window.CKArmourKit=')[1].strip().rstrip(';'))
 # New materials join the end, so every stored part keeps its own numbers.
 assert materials[:len(stored['m'])]==stored['m'] and 'tray' in stored['parts']
 if throws or quarrel_only or cloth or keys_only or ram or dinner or bread or lunch or tally or supper or roost or hinge or companies or arms:stored['parts'].update(out)
 else:stored['parts']['tray']=out['tray']
 out=stored['parts']
(repo/'game/armour-kit.js').write_text('// Generated by art/blender/armour.py\nwindow.CKArmourKit='+json.dumps({'m':materials,'parts':out},separators=(',',':'))+';\n')
chosen=(DEFAULT-{'blade_steel'})|{'forged','edging','body','right','left','legR','legL','shield'}
if throws:chosen=(chosen-{'hilt','forged'})|{'held_bombs'}
if quarrel_only:chosen=(chosen-{'hilt','forged'})|fittings
if arms:chosen=(chosen-{'hilt','forged','shield','edging','emb_star'})|{'held_bow','bow_string','bow_shaft'}
if tally:chosen=tally_parts
if supper:chosen={'trestle','damask'}
if roost:chosen=coop
if hinge:chosen={'pantryDoor','pantryFrame','seventhChair'}
if companies:chosen.add('mantle_custardia')
if cloth:chosen.update({'cape_peg','capepat_checker'})
if keys_only:chosen={'flourKeys'}
if ram:chosen={'siegeCoop'}
if dinner:chosen={'sundayRoast'}
if bread:chosen={'halfBun'}
if lunch:chosen={'roll'}
show(chosen)
visible=set(sum([GROUPS[k] for k in chosen],[]))
for o in sc.objects:
 if o.type=='MESH':o.hide_set(o.name not in visible)
(repo/'build/lanterns').mkdir(exist_ok=True,parents=True)
if companies:(repo/'build/tabard').mkdir(exist_ok=True,parents=True)
if arms:(repo/'build/haft').mkdir(exist_ok=True,parents=True)
if hinge:(repo/'build/hinge').mkdir(exist_ok=True,parents=True)
if tally:(repo/'build/tally').mkdir(exist_ok=True,parents=True)
if supper:(repo/'build/tide').mkdir(exist_ok=True,parents=True)
if roost:(repo/'build/roost').mkdir(exist_ok=True,parents=True)
bpy.ops.wm.save_as_mainfile(filepath=str(repo/('build/lanterns/Throws.blend' if throws else 'build/lanterns/Crossbow.blend' if quarrel_only else 'build/lanterns/KitchenCloth.blend' if cloth else 'build/lanterns/FlourKeys.blend' if keys_only else 'build/lanterns/SiegeCoop.blend' if ram else 'build/lanterns/Bread.blend' if bread else 'build/lanterns/Lunch.blend' if lunch else 'build/tally/Receipt.blend' if tally else 'build/tide/Seventh.blend' if supper else 'build/roost/Coop.blend' if roost else 'build/hinge/Threshold.blend' if hinge else 'build/haft/Fletcher.blend' if arms else 'build/tabard/Companies.blend' if companies else 'build/sluice/Tray.blend' if '--tray-only' in sys.argv else 'build/lanterns/Knight.blend')))
