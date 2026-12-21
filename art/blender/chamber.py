"""Candlelit banquet dais and the east pantry, same lens as the mill."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parent
exec((base/'quarter.py').read_text('utf-8-sig').split('def lamp(')[0])
out=root/'build/lanterns';out.mkdir(exist_ok=True,parents=True)
dais=name=='dais'
linen=material('Parchment','ffc78c',0,.13)
purple=material('Ink','332440')
wine2=material('Velvet shadows','751b37')
haze=material('Amber panes','ffab47',0,1.99)
bluebrick=material('Lapis','52426a')
box(0,5.6,2,12,.3,8,purple)
for j in range(8):
 for i in range(11):
  box(i-5+(j%2)*.52,5.31,.31+.62*j,.994,.172,.618,random.choice([bluebrick,deep,violet]),.015)
for x in [-3.54,0,3.54]:
 arch(x,5.05,1,1.38,3.72,haze)
 for u in [-1,1]:
  box(x+.433*u,4.81,3.4,.068,.08,4.69,oak,.012)
  box(x+1.24*u,4.81,3.3,.055,.08,4.6,gold,.01)
 for z in [1.92,3.92]:box(x,4.79,z,2.64,.105,.067,oak,.008)
 box(x,4.9,.894,2.97,.33,.241,oak)
 box(x,4.79,.99,3,.3,.082,gold)
 light(x,4.45,2.31,.81,115,(1,.435,.193))
for x in [-5.25,-1.77,1.77,5.25]:
 box(x,4.85,2.45,.72,.56,5.31,purple)
 for i in [-1,0,1]:
  cyl(x+i*.183,4.46,3.79,.143,3.43+.26*abs(i),wine if i else wine2)
 box(x,4.43,2.238,.675,.19,.086,gold)
 box(x,4.29,2.19,.225,.11,.225,gold,.035,pi/4)
 for z in [.244,.375,1.165,1.53]:
  box(x,4.72,z,.82,.981,.076,gold)
if dais:
 velvet=material('Tablecloth','8f1639')
 box(0,.1,-.234,12,9.12,.42,velvet)
 for y in [3.74,-3.69,-3.51]:
  box(0,y,.002,12,.042,.023,gold,.005)
 for x in [-4.2,-2.49,2.47,4.3]:candle(x,3.08,0,1.25+abs(x)*.27)
 for i in range(-16,17):
  box(i*.31,-3.22,.015,.094,.096,.021,gold,.013).rotation_euler.z=pi/4
 for x,y in [(-3.45,-2.16),(3.51,-2.31),(-4.72,.43),(4.7,.52)]:
  cyl(x,y,.052,.789,.082,gold,40)
  cyl(x,y,.101,.722,.04,linen,40)
  for i in [-1,0,1]:bun(x+.34*i,y+.111*abs(i),.296,1.46)
  bun(x+.012,y+.125,.514,1.41)
else:
 for j in range(10):
  for i in range(12):
   box(i-5.5+(j%2)*.5,4.7-j*1.03,-.104,.996,1.026,.198,random.choice([wood,honey,creamStone]),.019)
 box(0,-.883,.012,12,2.01,.033,wine)
 for y in [-1.838,.072]:box(0,y,.036,12,.104,.014,trim,.008)
 for x in [-3.58,3.63]:
  for y in [3.71]:
   box(x,y+.341,1.39,2.634,.158,2.71,oak)
   for d in [-1,1]:box(x+d*1.314,y,1.381,.135,.716,2.772,wood)
   for j in range(4):
    z=.18+.812*j
    box(x,y,z,2.6,.782,.112,honey)
    box(x,y-.399,z,2.61,.04,.054,trim)
    if j==0:
     for i in range(4):
      u=x-.937+i*.627
      orb(u,y,z+.391,.287,.268,.362,cream)
      cyl(u,y,z+.69,.125,.079,oak)
    if j==1:
     for i in range(5):
      u=x-.91+i*.46
      cyl(u,y,z+.365,.181,.54,teal if i%2 else berry)
      cyl(u,y,z+.623,.19,.077,gold);cyl(u,y,z+.339,.19,.145,cream)
    if j==2:
     for i in range(5):bun(x-.928+i*.471,y,z+.241,1.28)
   candle(x,3.71,2.694,.41)
 for x in [-1.64,1.64]:candle(x,3.519,0,1.34)
light(-4,-4,6,5,561,(1,.68,.52),True)
light(4,-3,6,6,465,(.6,.58,1),True)
bpy.ops.object.camera_add(location=(0,-19.2,5.6))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=10
cam.rotation_euler=(Vector((0,0,1.6))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/(name+'.png'))
bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
bpy.ops.render.render(write_still=True)

