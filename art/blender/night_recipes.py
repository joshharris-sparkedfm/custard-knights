"""Nine more cookbooks for the Long Night, on the same table as the first four.
Each one is lit and framed alone so no cell in the sheet sits in a darker corner."""
from pathlib import Path
import sys
here=Path(__file__)
table=here.with_name('recipes.py').read_text()
exec(compile(table[:table.index('for i in range(4)')],'recipes.py','exec'))
stand=table[table.index(' # Cupboard, velvet'):table.index(' if i==0:')]
sc.render.resolution_x=sc.render.resolution_y=512
sc.cycles.samples=48
toffee=mat('Toffee','8a3d10',0,.12);pewter=mat('Pewter','c3c9d2',.85,.27)
sauce=mat('Hot glaze','ff6a12',0,.12,.55);mustard=mat('Mustard','e2a915',0,.3);cloth=mat('Blue linen','4f7fa8',0,.8);pepper=mat('Peppercorn','2b2126',0,.7)
def bricks(x,y):
 for row in range(3):
  n=3-row%2;w=.44
  box(x,y,1.45+row*.27,(1.26,.84,.36)[row],.5,.06,cream,.02)
  for j in range(n):box(x+(j-(n-1)/2)*w,y,1.33+row*.27,.405,.56,.23,brick if (j+row)%2 else pastry,.05)
 box(x,y,2.12,.4,.52,.22,brick,.05)
def toffees(x,y):
 cyl(x,y,1.33,.6,.09,toffee)
 for a in range(7):ball(x+.52*cos(a*.9),y+.5*sin(a*.9),1.32,.16,.13,.06,toffee)
 ball(x,y,1.79,.53,.51,.49,toffee)
 box(x+.05,y,2.45,.095,.095,.72,cream,.03,.1)
 for dx,dz in [(-.22,.2),(.12,.33),(-.05,-.02)]:ball(x+dx,y-.46+abs(dx)*.2,1.79+dz,.05,.03,.05,honey)
def mill(x,y):
 for z,r,l,m in [(1.42,.42,.3,oak),(1.6,.33,.12,brass),(1.86,.27,.46,wood),(2.12,.35,.12,brass)]:cyl(x,y,z,r,l,m)
 ball(x,y,2.34,.31,.31,.24,oak);ball(x,y,2.6,.1,.1,.1,gold)
 for j in range(11):ball(x+.72*cos(j*1.7)+.05*(j%3),y+.44*sin(j*1.7),1.3,.07,.07,.07,pepper)
def aprons(x,y):
 for j,m in enumerate([cream,cloth,rose,cream]):box(x+.03*(j%2),y,1.34+j*.17,1.08-.05*j,.82-.03*j,.15,m,.06,.02*(-1)**j)
 box(x,y-.37,1.72,.16,.12,.56,red,.03)
 for s in [-1,1]:
  ob=ring(x+s*.19,y-.3,2.03,.17,.055,red);ob.scale.y=.6
 ball(x,y-.32,2.05,.1,.1,.09,gold)
def pin(x,y):
 def bar(cx,r,l,m):cyl(cx,y,1.6,r,l,m).rotation_euler.y=pi/2
 bar(x,.31,1.28,honey);bar(x-.72,.2,.13,brass);bar(x+.72,.2,.13,brass)
 bar(x-.9,.13,.3,red);bar(x+.9,.13,.3,red)
 for s in [-1,1]:ball(x+s*1.06,y,1.6,.14,.15,.15,red)
 for j in range(6):ball(x-.6+j*.24,y-.42,1.27,.12,.09,.05,cream)
def crumbs(x,y):
 box(x-.33,y+.08,1.5,.86,.66,.46,pastry,.13);ball(x-.33,y+.08,1.72,.46,.36,.3,pastry)
 for dx in [-.24,0,.24]:
  ob=box(x-.36+dx,y+.02,2.0-abs(dx)*.28,.07,.4,.05,cream,.02);ob.rotation_euler.z=-.4
 box(x+.115,y+.08,1.52,.05,.58,.42,cream,.05)
 for j in range(12):
  t=j/11;ball(x+.24+.6*t,y+.18*sin(j*1.9)-.3*t,1.29,.1-.05*t,.1-.05*t,.08-.03*t,honey if j%2 else pastry)
def glaze(x,y):
 cyl(x,y,1.55,.53,.55,brass);ring(x,y,1.82,.51,.07,gold);cyl(x,y,1.82,.46,.05,sauce)
 for s in [-1,1]:ring(x+s*.57,y,1.6,.17,.055,gold,True)
 for j,l in [(0,.36),(1,.22),(2,.3)]:ball(x-.25+.25*j,y-.51,1.74-l*.3,.085,.05,l*.6,sauce)
 box(x+.24,y+.05,2.28,.09,.09,.95,oak,.03,.38)
def leftovers(x,y):
 cyl(x,y,1.33,.82,.07,gold);cyl(x,y,1.37,.72,.05,pewter)
 ball(x,y,1.42,.6,.56,.62,pewter);ring(x,y,1.42,.59,.05,gold)
 ball(x,y,2.1,.12,.12,.12,gold)
 for j in range(5):ball(x-.5+j*.25,y-.62,1.43,.12,.1,.1,pastry if j%2 else rose)
def jar(x,y):
 cyl(x,y,1.62,.47,.66,mustard);ring(x,y,1.33,.44,.06,cream);ring(x,y,1.94,.44,.08,cream)
 cyl(x,y,2.02,.41,.12,mustard);ball(x,y,2.06,.36,.36,.14,mustard)
 box(x,y-.47,1.6,.52,.04,.34,cream,.02);crest(x,y-.5,1.6,.24)
 box(x+.26,y,2.42,.08,.08,.8,brass,.03,.32)
 for j in range(3):ball(x+.62,y-.2+j*.2,1.28,.12-.02*j,.09,.05,mustard)
area(-4,-7,11,(0,0,.5),6,1250,(1,.68,.37))
area(5,2,8,(0,0,1),5,985,(.46,.66,1))
bpy.ops.object.camera_add(location=(0,-12,17.2))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=4
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA'
keep=set(sc.objects);(out/'night').mkdir(parents=True,exist_ok=True)
# In the same order as the night recipes in game/horde.js.
for n,make in enumerate([bricks,toffees,mill,aprons,pin,crumbs,glaze,leftovers,jar]):
 x=y=0
 exec('if 1:\n'+stand)
 make(0,0)
 sc.render.filepath=str(out/'night'/f'{n}.png');bpy.ops.render.render(write_still=True)
 for ob in [o for o in sc.objects if o not in keep]:bpy.data.objects.remove(ob,do_unlink=True)
