"""Additional cast in knight bind space. Loaded by armour.py before packing.
The original bakery_cast proportions and Meshy toque are shared with the reserve.
Independent sockets for facial motion avoid moving the cheeks when the eyes close.
"""
bpy.ops.import_scene.gltf(filepath=str(base/'bakery-toque.glb'))
mould=next(o for o in bpy.context.selected_objects if o.type=='MESH')
mould.data.transform(mould.matrix_world)
mould.parent=None
mould.matrix_world.identity()
mould.hide_render=True
mould.hide_set(True)
for name,rgb in [('umber',(.13,.04,.06)),('rouge',(.94,.26,.18)),('denim',(.07,.24,.34)),('glaze',(.82,.53,.21)),('linen',(.93,.9,.77))]:
 M[name]=flat(name,rgb)
def socket(obj,joint):
 obj['socket']=joint
 return obj
def orb(pos,size,color,joint=0):
 return socket(center_mesh(sphere('Shape',pos,size,M[color])),joint)
def panel(pos,size,color,bevel=.022,joint=0):
 return socket(center_mesh(cube('Joinery',pos,size,M[color],bevel=bevel,smooth=False)),joint)
def hoop(x,y,z,r,thickness,color,front=False,joint=0):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=thickness,major_segments=24,minor_segments=6,location=(x,y,z),rotation=(pi/2 if front else 0,0,0))
 return socket(finish(bpy.context.object,M[color]),joint)
def cook_base():
 orb((0,.01,.625),(.53,.405,.533),'team')
 orb((0,-.334,.63),(.341,.11,.377),'linen')
 orb((0,-.452,.856),(.076,.038,.073),'gold')
 for side in [-1,1]:
  foot=1 if side<0 else 2
  hand=foot+2
  orb((side*.202,0,.28),(.148,.144,.211),'umber',foot)
  orb((.209*side,-.10,.129),(.189,.244,.136),'leather',foot)
  orb((side*.456,-.02,.792),(.2,.205,.235),'team',hand)
  orb((side*.494,-.077,.661),(.183,.181,.079),'linen',hand)
  orb((side*.529,-.146,.56),(.156,.175,.161),'plume',hand)
  orb((side*.436,-.273,.584),(.079,.084,.096),'plume',hand)
  orb((side*.154,-.405,.571),(.036,.036,.036),'gold')
  orb((side*.103,.388,.57),(.123,.081,.088),'linen')
 orb((0,.085,1.412),(.623,.565,.565),'umber',7)
 orb((0,-.115,1.355),(.576,.505,.518),'plume',7)
 for side in [-1,1]:
  orb((side*.55,-.093,1.4),(.112,.109,.133),'plume',7)
  orb((side*.193,-.59,1.441),(.066,.05,.102),'pupil',10)
  orb((side*.193-.017,-.636,1.48),(.021,.016,.029),'eyew',10)
  orb((side*.33,-.526,1.324),(.08,.032,.038),'rouge',7)
  orb((side*.20,-.532,1.602),(.094,.031,.032),'umber',7)
 orb((0,-.631,1.348),(.084,.064,.064),'plume',7)
 orb((0,-.594,1.212),(.081,.032,.033),'pupil',11)
 socket(cyl('Grosgrain',(0,0,1.805),.592,.178,M['team'],r2=.545),7)
 hoop(0,0,1.739,.584,.015,'gold',joint=7)
 orb((0,-.574,1.817),(.079,.036,.078),'gold',7)
 puff=bpy.data.objects.new('Folded cotton',mould.data.copy());sc.collection.objects.link(puff)
 puff.scale=(2.44,2.44,1);puff.location.z=2.19
 smooth=puff.modifiers.new('Cotton','SMOOTH');smooth.factor=.75;smooth.iterations=6
 socket(finish(puff,M['linen']),12)
group('cook',cook_base)
def cook_style(i):
 for side in [-1,1]:
  if i==0:
   orb((side*.474,-.26,1.653),(.158,.191,.212),'umber',7)
   orb((side*.49,-.18,1.539),(.115,.159,.143),'umber',7)
   orb((side*.574,-.148,1.289),(.051,.049,.067),'gold',7)
  if i==1:
   orb((side*.121,-.612,1.276),(.166,.079,.089),'umber',7).rotation_euler.y=side*.26
   orb((side*.428,-.24,1.64),(.111,.132,.173),'glaze',7)
  if i==2:
   for j in range(3):
    orb((side*(.522+.038*(j%2)),.05,1.284-j*.124),(.133-j*.007,.145,.127),'umber',13)
   orb((side*.549,.02,1.008),(.135,.149,.059),'team',13)
   orb((side*.559,.017,.916),(.091,.115,.093),'umber',13)
for i,label in enumerate(['Mabel','Alf','Pip']):group('cook'+label,lambda:cook_style(i))
def flour(pos,k=1):
 x,y,z=pos
 orb(pos,(.438*k,.34*k,.445*k),'cream')
 orb((x,y,z+.412*k),(.247*k,.171*k,.113*k),'cream')
 orb((x,y,z+.332*k),(.193*k,.174*k,.068*k),'leather')
 orb((x,y-.331*k,z),(.138*k,.035*k,.134*k),'glaze')
 for d in [-1,1]:orb((x+d*.039*k,y-.368*k,z),(.035*k,.023*k,.078*k),'cream').rotation_euler.y=d*.36
def pail(pos,k=1):
 x,y,z=pos
 cyl('Copper',(x,y,z),.30*k,.497*k,M['denim'],r2=.373*k)
 for dz,r in [(.232,.367),(-.20,.307)]:hoop(x,y,z+dz*k,r*k,.024*k,'gold')
 cyl('Water',(x,y,z+.254*k),.34*k,.018*k,M['fish'])
 orb((x-.11*k,y-.108*k,z+.264*k),(.126*k,.035*k,.014*k),'eyew')
def rolls():
 cyl('Tray',(0,-.597,.592),.653,.073,M['steel'])
 hoop(0,-.597,.626,.645,.023,'gold')
 for x,y in [(-.332,-.684),(.334,-.699),(0,-.416)]:
  orb((x,y,.743),(.248,.19,.149),'bread')
  for a in [-.071,.071]:orb((x+a,y-.065,.867),(.026,.076,.017),'cream')
group('orders',rolls)
def supper_dish(soup):
 # Match the two-handed carry grip. Nest the porcelain foot inside the brass lip.
 cyl('Salver',(0,-.597,.592),.647,.063,M['steel'])
 hoop(0,-.597,.623,.634,.022,'gold')
 y=-.707
 if soup:
  cyl('Bowl',(0,y,.736),.23,.216,M['linen'],r2=.419)
  hoop(0,y,.846,.412,.025,'denim')
  cyl('Broth',(0,y,.835),.378,.018,M['glaze'])
  for x,d in [(-.147,.023),(.101,.047),(.016,-.167)]:orb((x,y+d,.85),(.059,.061,.033),'cream')
 else:
  cyl('Flan',(0,y,.784),.365,.302,M['gold'],r2=.273)
  for j in range(12):
   a=j*pi/6
   orb((.308*cos(a),y+.308*sin(a),.771),(.077,.077,.148),'gold')
  orb((0,y,.926),(.302,.302,.045),'glaze')
  for j in range(5):
   a=j*pi*.4
   orb((.088*cos(a),y+.088*sin(a),.992),(.096,.096,.081),'linen')
  orb((0,y,1.079),(.087,.087,.087),'rouge')
group('custardDish',lambda:supper_dish(False))
group('soupDish',lambda:supper_dish(True))
group('sack',lambda:flour((0,-.609,.696),.95))
group('pail',lambda:pail((0,-.616,.659),1.1))
def wheels():
 # Local axes on the two axles are shared by the loaded cart and siege bowl.
 for x in [-.925,.925]:
  j=1 if x<0 else 2
  for side in [-1,1]:
   y=side*.704
   hoop(x,y,-.59,.399,.089,'leather',True,j)
   hoop(x,y+side*.042,-.59,.344,.042,'glaze',True,j)
   for i in range(4):panel((x,y,-.59),(.037,.049,.34),'wood',.011,j).rotation_euler.y=pi*i*.25
   socket(cyl('Hub',(x,y+side*.068,-.59),.107,.179,M['gold'],rot=(pi/2,0,0)),j)
  cyl('Axle',(x,0,-.59),.078,1.53,M['mail'],rot=(pi/2,0,0))
 panel((0,0,-.38),(1.28,.668,.134),'leather')
 panel((0,-.676,-.372),(1.278,.024,.052),'gold')
group('wheels',wheels)
def equipment():
 for side in [-1,1]:
  for z in [-.09,.193,.465]:
   panel((0,side*.551,z),(1.163,.068,.126),'wood')
   panel((side*1.092,0,z),(.065,.515,.124),'wood')
  for dx in [-1,1]:
   panel((side*1.07,dx*.615,.164),(.065,.033,.46),'glaze')
   for z in [-.09,.466]:orb((side*1.07,dx*.655,z),(.046,.043,.046),'gold')
  panel((-1.58,side*.406,.005),(.534,.049,.057),'wood').rotation_euler.y=.185
 flour((-.638,0,.654),1.14)
 pail((.558,-.113,.693),1.29)
 for j in [0,1]:
  angle=.34-j*.673
  x=.08+j*.252
  panel((x,.262,.994),(.044,.042,.631),'leather').rotation_euler.y=angle
  panel((x+sin(angle)*.618,.262,1.565),(.194,.072,.085),'steel').rotation_euler.y=angle
group('dray',equipment)
def kettle():
 lathe('Siege',[(.01,-.23),(.78,-.23),(1.23,-.085),(1.514,.33),(1.643,.834),(1.655,.918),(1.53,.915),(1.376,.36),(.014,.26)],M['steel'],steps=32)
 for z,r in [(.91,1.633),(.268,1.468),(-.09,1.182)]:hoop(0,0,z,r,.062,'gold')
 for i in range(16):
  a=i*pi/8
  orb((1.563*cos(a),1.563*sin(a),.556),(.078,.078,.078),'gold')
 cyl('Rice',(0,0,.818),1.54,.076,M['cream'],verts=32)
 for j in range(81):
  a=j*2.4;r=(j/81)**.5*1.436
  orb((r*cos(a),r*sin(a),.886+.196*(1-r/1.46)),(.178,.104,.096),'linen' if j%3 else 'cream').rotation_euler.z=a
 for dx in [-1,1]:hoop(dx*1.63,0,.56,.25,.06,'gold',True)
group('kettle',kettle)
def membrane():
 # The jam and rescue use the same hard sugar shell, with an opening at eye level.
 for z in [-1.25,-1.056,1.37]:
  panel((0,0,z),(.872,.13,.066),'glaze')
  panel((0,-.136,z),(.87,.026,.028),'cream')
 for i in [-2,-1,1,2]:
  x=i*.355
  panel((x,-.048,.071),(.056,.057,1.353),'glaze').rotation_euler.y=i*.052
  panel((x-.022,-.108,.071),(.016,.029,1.353),'cream').rotation_euler.y=i*.052
  for z in [-1.22,1.36]:orb((x,-.166,z),(.079,.067,.079),'gold')
 for z,a in [(-.745,-.26),(-.449,.259)]:
  panel((0,-.168,z),(.918,.053,.088),'glaze').rotation_euler.y=a
  panel((0,-.234,z),(.923,.023,.022),'cream').rotation_euler.y=a
group('membrane',membrane)
def drain():
 panel((0,0,0),(1.53,.36,.133),'mail')
 for i in range(-8,9):
  panel((i*.176,0,.142),(.041,.337,.06),'steel')
 for y in [-.34,.34]:panel((0,y,.18),(1.54,.047,.065),'gold')
group('grating',drain)

