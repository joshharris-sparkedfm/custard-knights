"""Four centrepieces for Mabel's cookbooks in Oven Watch."""
from pathlib import Path
src=Path(__file__).with_name('oven_watch.py').read_text()
exec(compile(src[:src.index('for i,fn in enumerate')],'oven_watch.py','exec'))
sc.render.resolution_x=sc.render.resolution_y=1024
for i in range(4):
 x=-2+4*(i%2);y=(2-i//2*4)/.804
 # Cupboard, velvet, cookbook and brass page weights
 for s in [-1,1]:
  for t in [-1,1]:
   box(x+s*.927,y+t*.423,.352,.211,.211,.666,oak)
   box(x+s*.927,y+t*.423,.093,.267,.267,.157,brass)
 box(x,y,.695,2.66,1.34,.21,oak,.066)
 box(x,y,.834,2.72,1.38,.102,gold,.03)
 box(x,y,.917,2.747,1.405,.111,red,.028)
 box(x,y-.682,.579,1.647,.084,.73,red)
 box(x,y-.698,.199,1.779,.127,.09,gold)
 crest(x,y-.755,.579,.497)
 for s in [-1,1]:
  box(x+s*.477,y,1.019,.977,1.233,.087,oak,.019,s*-.108)
  box(x+s*.471,y,1.127,.926,1.171,.19,cream,.047,s*-.108)
  candle(x+1.137*s,y+.234,.975,.48,.08)
  fire(x+1.14*s,y+.24,1.68,1.52,.221)
 if i==0:
  ball(x,y,1.58,.896,.51,.432,pastry)
  for dx in [-.4,0,.4]:
   ob=ball(x+dx,y,1.912-abs(dx)*.186,.093,.341,.083,cream)
   ob.rotation_euler.z=-.48
 elif i==1:
  cyl(x,y,1.35,.554,.207,gold)
  ball(x,y,1.54,.536,.536,.382,sage)
  cyl(x,y,1.776,.36,.318,brass)
  ball(x,y,1.997,.381,.381,.146,honey)
  for j in range(4):ball(x+.377*cos(2+j*.73),y+.379*sin(2+j*.73),1.875,.12,.12,.28-.106*(j%2),honey)
 elif i==2:
  cyl(x,y,1.363,.616,.24,pastry)
  cyl(x,y,1.497,.539,.135,jam)
  for j in range(9):
   a=j*pi*2/9;ball(x+.417*cos(a),y+.417*sin(a),1.648,.184,.172,.18,rose)
  ball(x,y,1.744,.317,.32,.244,cream);ball(x,y,2,.139,.139,.15,jam)
 else:
  cyl(x,y,1.528,.497,.62,sage)
  ring(x+.484,y,1.612,.291,.093,gold,True)
  ring(x,y,1.836,.465,.066,brass)
  cyl(x,y,1.839,.416,.081,honey)
  for j in range(4):ball(x+.169*cos(j*1.84),y+.168*sin(j*1.84),1.878+j*.119,.236,.236,.153,cream)
area(-4,-7,11,(0,0,.5),6,1250,(1,.68,.37))
area(5,2,8,(0,0,1),5,985,(.46,.66,1))
bpy.ops.object.camera_add(location=(0,-12,17.2))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=8
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'recipes.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Recipes.blend'))
bpy.ops.render.render(write_still=True)
