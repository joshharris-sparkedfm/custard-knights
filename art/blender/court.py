"""One light rig and twelve miniature sets for the story and the Front."""
from pathlib import Path
from math import sin,cos,pi
base_dir=Path(__file__).resolve().parent
src=(base_dir/'story_props.py').read_text(encoding='utf-8-sig')
exec(src[:src.index('actor(0,')].replace('exec(compile(lib,',"exec(compile(lib.replace('transform_apply(scale=True)','transform_apply(location=False,rotation=False,scale=True)'),"))
for key,colors in {
 'port':('#b53f53','#782f50','#e86c63'),'jade':('#317b84','#2b4765','#6bc9b7'),
 'slate':('#524263','#302442','#7f637a'),'clay':('#d88052','#9d4a40','#f5ab65'),
 'leaf':('#68a459','#386850','#abd15e'),'pine':('#327455','#264555','#62ac66'),
 'stone':('#bd9481','#815976','#f2d0a1'),'rice':('#aabbc4','#656081','#e1e6d8')
}.items():
 PAL[key]=colors;M[key]=toon(key,key)
def tile(i,title,yaw=0,tilt=.21):
 actor(0,title,tilt,yaw)
 p.location=(-6+4*(i%4),0,4-4*(i//4))
def arch(x,y,z,r,h,m):
 block((x,y,z+h/2),(r,.075,h/2),m)
 ring((x,y,z+h),r,.151,m,side=True)
def light(x,y,z):
 arch(x,y,z,.114,.19,'slate')
 arch(x,y-.081,z+.038,.072,.148,'custard')
def turret(x,y,b,r,h,wall,roof):
 ring((x,y,b+h*.5),r,h,wall)
 for z in [b+.08,b+h-.32,b+h-.08]:ring((x,y,z),r*1.09,.1,'slate')
 light(x,y-r,b+h-.81)
 ring((x,y,b+h+.31),r*1.32,.74,roof,.04)
 ring((x,y,b+h),r*1.32,.075,'gold')
 bead((x,y,b+h+.737),(.084,)*3,'custard',.012)
for i,wall,roof in [(0,'stone','port'),(1,'rice','jade')]:
 tile(i,['The Sugar Keep','The Porcelain Court'][i],-.09+i*.18)
 turret(0,.35,-1.22,.72,2.03,wall,roof)
 block((0,-.26,-.67),(1.26,.43,.59),wall)
 block((0,-.26,-1.25),(1.34,.49,.103),'slate')
 for x in [-1.13,1.13]:turret(x,-.26,-1.29,.411,1.64,wall,roof)
 for j in range(-3,4):block((j*.248,-.55,-.025),(.09,.148,.139),wall)
 arch(0,-.745,-1.28,.44,.57,'cream')
 arch(0,-.845,-1.28,.359,.56,'slate')
 for j in range(-2,3):block((j*.123,-.941,-.662),(.022,.03,.268),'gold')
 for x in [-.625,.625]:
  block((x,-.76,-.526),(.128,.06,.35),roof)
  block((x,-.85,-.505),(.081,.04,.081),'gold',pi/4)
tile(2,'Bramley orchard',.19,.35)
for x,y,k in [(-.594,.19,.87),(.53,.4,1.01),(.115,-.53,.77)]:
 ring((x,y,-.78),.123,1.04,'leather')
 for j,m in enumerate(['pine','leaf','leaf']):
  bead((x+(.19 if j==1 else -.14),y,.0+j*.398),(k*.69,k*.69,.69*k),m)
 for j in range(5):
  bead((x+.426*cos(j*2.4),y-.49*k,.4+sin(2.4*j)*.421),(.109,)*3,'team',.012)
tile(3,'Black pine ridge',-.16,.29)
for x,y,k in [(-.72,-.16,.78),(.672,.2,.85),(-.08,.23,1.12)]:
 ring((x,y,-.91),.12,.741,'leather')
 for j in range(3):
  ring((x,y,-1.15+k*(.88+j*.492)),(.764-j*.106)*k,1.29*k,'pine' if j!=1 else 'leaf',.022)
tile(4,'Mill at the crossing',.08)
ring((0,0,-.425),.918,1.712,'cream',.675)
for z,r in [(-1.27,.931),(.415,.774)]:ring((0,0,z),r,.144,'leather')
ring((0,0,.867),.926,.94,'port',.04)
arch(0,-.882,-1.25,.173,.406,'slate')
for i in range(4):
 a=.56+i*pi/2
 block((.687*sin(a),-.922,.282+.687*cos(a)),(.035,.032,.747),'wood',a)
 block((.972*sin(a),-.924,.282+.972*cos(a)),(.141,.035,.462),'bread',a)
 for d in [.63,.98,1.33]:block((d*sin(a),-.979,.282+d*cos(a)),(.165,.023,.023),'leather',a)
ring((0,-1,.282),.19,.213,'gold',side=True)
tile(5,'Mabel’s bakery',-.11)
block((0,0,-.473),(1.258,.749,.784),'bread')
for x in [-1.19,1.19,-.47,.47]:block((x,-.748,-.457),(.06,.058,.817),'leather')
for x in [-.817,.817]:
 arch(x,-.812,-.817,.234,.32,'slate')
 for i in [-1,1]:block((x+i*.086,-.912,-.604),(.054,.04,.141),'custard')
arch(0,-.834,-1.279,.339,.606,'leather')
bead((.191,-.964,-.954),(.064,)*3,'gold')
block((.857,.22,.857),(.201,.198,.52),'stone')
block((.857,.22,1.37),(.24,.239,.101),'slate')
for j in range(5):block((0,0,.34+j*.168),(1.45-j*.105,.94-.149*j,.131),'port' if j%2==0 else 'clay')
for j in range(-5,6):
 block((.239*j,-.96,.075),(.12,.239,.103),'cream' if j%2 else 'port').rotation_euler.x=.34
ring((0,-.944,.58),.331,.18,'gold',side=True)
bead((0,-1.086,.58),(.216,.067,.141),'bread')
for j in [-1,0,1]:block((j*.09,-1.167,.58),(.014,.02,.059),'cream',.35)
tile(6,'The watch',.17)
turret(0,0,-1.338,.799,2.078,'rice','jade')
arch(0,-.789,-1.34,.301,.57,'slate')
for x in [-.54,.54]:block((x,-.69,-.502),(.102,.05,.384),'jade')
tile(7,'Quartermaster',.24,.26)
for x,y,z in [(-.719,-.34,-.71),(.683,-.22,-.696),(.34,.03,.431)]:
 block((x,y,z),(.566,.552,.539),'wood')
 for j in [-1,1]:
  block((x+j*.375,y,z),(.081,.575,.572),'leather')
  for k in [-1,1]:bead((x+j*.375,y-.581,z+k*.365),(.045,)*3,'gold',.006)
 block((x,y-.571,z),(.085,.04,.655),'bread',.67)
tile(8,'Hall lancet',0,0)
for k,m in enumerate(['slate','gold','port','custard']):
 arch(0,.4-.12*k,-1.526+.085*k,1.03-.075*k,2.086-.07*k,m)
for x in [-.361,.361]:block((x,-.079,-.121),(.036,.041,1.128),'wood')
for z in [-.481,.49]:block((0,-.132,z),(.79,.041,.039),'wood')
block((0,-.204,.49),(.243,.043,.243),'gold',pi/4)
block((0,-.267,.49),(.143,.044,.143),'port',pi/4)
tile(9,'Porcelain gate',.035)
for x in [-1.17,1.17]:
 block((x,0,-.181),(.324,.41,1.17),'rice')
 for z in [-1.237,.38,.927]:block((x,0,z),(.401,.478,.14),'slate')
 light(x,-.429,-.286)
block((0,0,.956),(1.69,.44,.228),'slate')
for j in range(3):block((0,0,1.103+j*.157),(1.723-j*.172,.62-j*.113,.104),'jade')
for i in range(-3,4):block((i*.207,0,.543),(.047,.054,.294),'gold')
tile(10,'Market bell',.06)
for x in [-1.18,1.18]:block((x,.35,-.18),(.059,.072,1.081),'wood')
block((0,0,-.878),(1.33,.502,.379),'leather')
for j in range(-5,6):
 block((.251*j,-.04,.749),(.127,.831,.189),'port' if j%2 else 'cream').rotation_euler.x=.32
 bead((j*.214,-.062,-.398),(.159,.16,.172),'bread')
wheels(.843,-.521,-1.053)
ring((0,-.55,-.851),.254,.1,'gold',side=True)
tile(11,'Candle stand')
for z,r,h,m in [(-1.17,.61,.161,'slate'),(-1.04,.526,.132,'gold'),(-.512,.183,.983,'leather'),(.036,.552,.171,'gold'),(.174,.67,.147,'slate')]:
 ring((0,0,z),r,h,m)
for x,z in [(-.36,.512),(.37,.594),(0,.897)]:
 bead((x,0,z),(.246,.234,.601),'clay')
 bead((x,-.15,z-.043),(.193,.215,.502),'custard')
bead((0,-.332,.648),(.139,.14,.328),'cream')
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=16
sc.render.resolution_x=2048
sc.render.resolution_y=1536
sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'court.png')
folder=base_dir.parents[1]/'build/court'
folder.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'court.blend'))
bpy.ops.render.render(write_still=True)
