"""A chestnut pony in three elevations. Each canter uses four planted hoof poses."""
from pathlib import Path
base_dir=Path(__file__).resolve().parent
court=(base_dir/'court.py').read_text('utf-8-sig')
exec(court[:court.index('for i,wall,roof')])
for row,yaw in enumerate([0,-.68,.74]):
 for i in range(5):
  actor(0,'Bramble %d.%d'%(row,i),.18,yaw)
  p.location=((i-2)*4,0,(1-row)*4)
  q=(i-1)*pi/2
  step=0 if i==0 else 1
  bob=.043*cos(2*q)*step
  for end in [-1,1]:
   for side in [-1,1]:
    a=q+pi*(end+1)/2+side*1.17
    stride=step*sin(a)
    up=max(0,cos(a))*step
    x=.684*end;y=.278*side
    bead((x+.108*stride,y,-.568+bob),(.196,.176,.395),'wood')
    o=bead((x+.248*stride,y,-.875+.133*up),(.121,.121,.324),'clay')
    o.rotation_euler.y=-.44*stride
    bead((x+.325*stride,y,-1.06+.257*up),(.135,.146,.154),'cream')
    bead((x+.349*stride,y,-1.217+.26*up),(.18,.165,.142),'slate')
  for j in range(4):
   bead((-.91-.148*j,.089*sin(q)*j*step*.5,-.056-.199*j+.057*step*sin(q)),(.216,.145,.222),'leather')
  bead((0,0,-.169+bob),(1.047,.487,.532),'wood')
  bead((0,0,.011+bob),(.594,.516,.459),'port')
  block((-.028,0,.309+bob),(.456,.48,.083),'leather')
  for side in [-1,1]:
   block((-.025,side*.516,-.103+bob),(.347,.046,.276),'port')
   block((-.023,side*.56,-.349+bob),(.352,.037,.039),'gold')
   block((-.023,side*.567,-.114+bob),(.126,.039,.126),'gold',pi/4)
  z=.45+bob+.055*step*sin(q)
  bead((.81,0,z-.182),(.413,.383,.671),'wood').rotation_euler.y=.34
  for j in range(4):bead((.435+.082*j,0,z-.019+.171*j),(.167,.241,.195),'leather')
  for side in [-1,1]:
   bead((.87,side*.218,z+.727),(.107,.116,.249),'wood').rotation_euler.y=.189
  bead((1.075,0,z+.361),(.442,.423,.483),'wood')
  bead((1.365,0,z+.14),(.374,.379,.307),'bread')
  bead((1.527,0,z+.084),(.245,.323,.221),'cream')
  bead((1.399,0,z+.491),(.123,.125,.249),'cream')
  bead((1.103,0,z+.739),(.249,.302,.147),'leather')
  for side in [-1,1]:
   bead((1.211,side*.394,z+.463),(.064,.057,.099),'pupil')
   bead((1.234,side*.437,z+.509),(.025,.019,.028),'cream',0)
   bead((1.643,side*.256,z+.132),(.047,.052,.048),'leather',.005)
   block((.972,side*.393,z+.348),(.043,.035,.297),'slate',-.26)
   ring((1.033,side*.432,z+.211),.088,.074,'gold',side=True)
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=20
sc.render.resolution_x=1280
sc.render.resolution_y=768
sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'palfrey.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/lantern/palfrey.blend'))
bpy.ops.render.render(write_still=True)
