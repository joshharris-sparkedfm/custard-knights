"""Chapter dressing, scaled for in-game play at 720p. Four by five transparent sheet."""
from pathlib import Path
from math import sin,cos,pi
base_dir=Path(__file__).resolve().parent
kit=(base_dir/'lantern.py').read_text('utf-8-sig')
exec(kit[:kit.index('def mount(')])
def cell(i,name,tilt=.32,yaw=0):
 actor(0,name,tilt,yaw);p.location=(-6+4*(i%4),0,8-4*(i//4))
def rivet(x,y,z,r=.062):
 bead((x,y,z),(r,)*3,'gold',.008)
def post(x,y,z,h):
 block((x,y,z),(.157,.155,h),'wood')
 for sign in [-1,1]:
  block((x,y,z+sign*(h-.13)),(.211,.206,.119),'plum')
  rivet(x,y-.225,z+sign*(h-.13),.082)
def bun(x,y,z,k=1):
 bead((x,y,z),(.42*k,.29*k,.261*k),'bread')
 for a in [-.16,0,.16]:bead((x+k*a,y-.12*k,z+.193*k),(.035*k,.124*k,.054*k),'cream',.003)
def twin(x,y,z):
 block((x,y,z),(.336,.248,.114),'plum')
 block((x,y,z+.087),(.281,.213,.059),'gold')
cell(0,'Pantry shelves',.23)
block((0,.31,0),(1.53,.11,1.61),'leather')
for x in [-1.48,1.48]:post(x,-.08,0,1.7)
for z in [-1.47,-.44,.57,1.542]:block((0,-.07,z),(1.42,.422,.107),'wood')
for x in [-.89,0,.89]:
 for z in [-1.14,.905]:bun(x,-.16,z)
for i,m in enumerate(['rose','reed','custard','iris']):
 x=(i-1.5)*.647
 ring((x,-.14,-.012),.26,.531,m)
 ring((x,-.14,.292),.227,.106,'gold')
 block((x,-.392,.031),(.135,.037,.127),'cream')
cell(1,'Oven',.21)
block((0,.1,-.74),(1.49,.647,.707),'stone')
ring((0,.096,-.076),1.48,1.273,'stone',side=True)
for i in range(11):
 a=(i-5)*pi/11
 block((1.212*sin(a),-.595,1.212*cos(a)-.144),(.158,.171,.184),'oat',a)
arch(0,-.734,-1.182,.929,1.021,'plum')
for i in range(-2,3):
 z=.48+.2*cos(i*1.9)
 bead((i*.29,-.954,-.95+z*.7),(.22,.17,z),'clay')
 bead((i*.29,-1.099,-.932+z*.33),(.146,.119,z*.65),'custard')
block((0,-.81,-1.22),(1.697,.624,.145),'plum')
for i in [-1,0,1]:bun(i*.821,-1.243,-.95,.867)
cell(2,'Service hoist',.28,-.073)
for x in [-1.043,1.043]:post(x,0,0,1.36)
block((0,0,-1.279),(1.55,.421,.139),'wood')
block((0,0,.047),(1.662,.149,.144),'iron')
for i in range(-4,5):
 o=ring((i*.167,0,.061),.495,.165,'oat' if i%2 else 'bread',ol=.012);o.rotation_euler.y=pi/2
for x in [-.804,.804]:
 o=ring((x,0,.052),.705,.117,'gold');o.rotation_euler.y=pi/2
block((1.503,0,.54),(.084,.097,.527),'iron')
ring((1.504,-.282,1.035),.138,.617,'rose',side=True)
block((-.42,0,.798),(.061,.055,.672),'bread')
cell(3,'Honey lantern',.16)
for z,r,h,m in [(-1.31,.614,.231,'slate'),(-1.14,.45,.16,'gold'),(-.644,.219,.886,'wood'),(-.134,.696,.144,'slate'),(.39,.526,1.057,'custard'),(.958,.681,.134,'gold')]:ring((0,0,z),r,h,m)
for x in [-.452,.452]:block((x,-.27,.391),(.057,.056,.506),'leather')
ring((0,0,1.207),.798,.422,'port',.202)
rivet(0,0,1.511,.124)
cell(4,'Rose hedge',.48,-.04)
block((0,0,-.825),(1.539,.676,.423),'slate')
block((0,0,-.475),(1.644,.757,.134),'stone')
for i in range(-2,3):
 x=.594*i
 for a in [-1,1]:bead((x,.33*a,.054+cos(i*3+a)*.146),(.574,.433,.592),'pine' if a>0 else 'leaf')
 for a in [-1,1]:bead((x+.16*a,-.659,.351+.187*sin(i*5+a)),(.154,.14,.139),'rose' if a<0 else 'cream',.011)
cell(5,'Railing',.34)
for x in [-1.422,1.422]:post(x,0,0,1.21)
for x in [-1,-.5,0,.5,1]:block((x,0,.016),(.155,.097,.941),'oat')
for z in [.558,-.501]:block((0,-.177,z),(1.663,.098,.144),'wood')
cell(6,'Porcelain standard',.15)
for i,(m,y,w,h) in enumerate([('plum',.046,.978,1.21),('gold',-.064,.906,1.147),('jade',-.141,.836,1.096)]):
 block((0,y,.134),(w,.064,h),m)
block((0,0,1.345),(1.227,.115,.118),'wood')
for x in [-1.239,1.239]:rivet(x,0,1.345,.192)
for x in [-.411,0,.411]:block((x,-.24,-.693),(.078,.038,.078),'gold',pi/4)
for w,y,m in [(.444,-.243,'gold'),(.287,-.321,'plum'),(.134,-.381,'cream')]:block((0,y,.206),(w,.051,w),m,pi/4)
cell(7,'Bridge socket',.51)
for z,r,h,m in [(-.747,1.519,.52,'slate'),(-.427,1.579,.192,'oat'),(-.111,1.36,.532,'stone'),(.176,1.457,.168,'plum')]:
 block((0,0,z),(r,r*.84,h*.5),m)
for x in [-.983,.983]:post(x,0,.709,.661)
block((0,0,.897),(1.08,.088,.144),'gold')
cell(8,'Quartermaster',.29)
block((0,0,-.678),(1.498,.607,.576),'wood')
block((0,0,-.091),(1.646,.77,.174),'oat')
for x in [-1.25,1.25]:post(x,.254,.25,1.202)
for j in range(9):
 x=(j-4)*.381
 o=block((x,-.149,1.212),(.182,.766,.088),'port' if j%2==0 else 'cream');o.rotation_euler.x=.36
 ring((x,-.874,.881),.193,.148,'port' if j%2==0 else 'cream',side=True)
for i in range(4):bun(-1.068+i*.701,-.259,.261,.799)
cell(9,'Wheat sheaves',.27)
for i in range(-3,4):
 x=i*.354
 o=block((x,0,-.499),(.101,.158,.769),'bread',-.058*i)
 for j in range(4):
  for sign in [-1,1]:
   o=bead((x+.069*sign,.027*cos(i),.322+j*.265+.24*cos(i)),(.13,.118,.222),'custard' if j%2 else 'bread',.009);o.rotation_euler.y=.449*sign
block((0,-.189,-.517),(1.34,.133,.184),'port')
block((0,-.34,-.517),(.19,.068,.19),'gold',pi/4)
cell(10,'Wheel',0)
for radius,depth,material in [(1.536,.334,'leather'),(1.4,.376,'wood'),(1.178,.41,'plum')]:ring((0,0,0),radius,depth,material,side=True)
for i in range(12):
 a=i*pi/6
 block((.871*sin(a),-.241,.871*cos(a)),(.079,.064,.671),'wood',a)
 block((1.562*sin(a),-.091,1.562*cos(a)),(.26,.178,.129),'oat',a)
 rivet(1.29*sin(a),-.337,1.29*cos(a),.073)
ring((0,-.351,0),.374,.169,'gold',side=True)
ring((0,-.46,0),.217,.091,'wood',side=True)
cell(11,'Wicket',.24)
block((0,.21,-.101),(1.64,.142,1.36),'plum')
for i in range(-3,4):
 x=.418*i
 block((x,-.068,.019),(.102,.129,1.391),'iron')
 ring((x,-.068,-1.452),.024,.43,'gold',.134)
for z in [.592,-.621]:
 block((0,-.179,z),(1.497,.116,.093),'leather')
 for x in [-1.2,0,1.2]:rivet(x,-.32,z)
cell(12,'Shield token',.05)
for y,m,w in [(0,'slate',1.382),(-.155,'gold',1.173),(-.287,'jade',.972)]:
 block((0,y,.644),(w,.103,.532),m)
 block((0,y,-.161),(w*.718,.103,w*.718),m,pi/4)
block((0,-.458,.183),(.433,.081,.431),'cream',pi/4)
cell(13,'Biscuit board',.12)
for x in [-.81,.81]:block((x,.23,-.568),(.138,.19,1.041),'wood')
for r,y,m in [(1.319,.086,'leather'),(1.204,-.142,'cream'),(.927,-.263,'port'),(.652,-.379,'cream'),(.352,-.487,'gold')]:ring((0,y,.257),r,.168,m,side=True)
cell(14,'Stone drain',.67)
block((0,0,-.436),(1.52,1.05,.472),'slate')
block((0,0,.062),(1.571,1.09,.128),'stone')
block((0,0,.21),(1.31,.881,.056),'jade')
for i in range(-2,3):block((i*.49,-.08,.331),(.052,.799,.056),'iron')
cell(15,'Market tulips',.51)
for j in range(6):
 x=1.04*cos(j*2.399);y=.71*sin(j*2.399)
 for sign in [-1,1]:bead((x+.21*sign,y,-.251),(.343,.211,.428),'leaf').rotation_euler.y=.531*sign
 for k in range(4):bead((x+.166*cos(k*pi/2),y+.166*sin(k*pi/2),.242+.164*sin(j)),(.174,.171,.242),'rose' if j%2 else 'cream',.011)
 rivet(x,y,.479+.164*sin(j),.093)
for i,(name,body,icing) in enumerate([('Vanilla','bread','cream'),('Chocolate','wood','leather'),('Strawberry','rose','cream')]):
 cell(16+i,name,.431)
 ring((0,0,-.693),1.67,.132,'plum')
 ring((0,0,-.572),1.641,.141,'gold')
 ring((0,0,-.443),1.544,.135,'cream')
 for j in range(12):
  a=j*pi/6
  bead((.758*cos(a),.758*sin(a),-.01),(.408,.408,.651),body,.013)
 bead((0,0,.34),(.976,.976,.473),icing)
 for j in range(6):
  a=j*pi/3
  bead((.397*cos(a),.397*sin(a),.772),(.255,.255,.187),'cream',.009)
 if i==2:
  bead((0,0,1.052),(.357,.351,.411),'rose')
  bead((.212,0,1.335),(.376,.136,.082),'leaf')
 elif i==1:
  for j in [-1,1]:block((.22*j,0,1.022),(.261,.099,.296),'wood',j*.47)
 else:rivet(0,0,1,.281)
cell(19,'Flour sack',.324)
bead((0,0,-.194),(1.151,.821,1.204),'oat')
ring((0,0,.957),.525,.173,'wood')
ring((0,0,1.178),.677,.317,'cream')
block((0,-.883,-.133),(.484,.076,.484),'cream',pi/4)
block((0,-.998,-.133),(.241,.045,.241),'gold',pi/4)
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=20
sc.render.resolution_x=1536
sc.render.resolution_y=1920
sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'hearth.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/hearth/hearth.blend'))
bpy.ops.render.render(write_still=True)
