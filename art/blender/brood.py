"""Motherclukka's coronet, garnet ruff and fan of barred feathers."""
def mother():
 lathe('ruff',[(.225,.852),(.468,.934),(.408,1.018),(.3,1.104)],M['candyred'],loc=(0,-.363,0),steps=24)
 for i in range(16):
  a=2*pi*i/16
  sphere('pleat',(.426*cos(a),-.359+.428*sin(a),.914),(.095,.093,.076),M['candyred'])
  sphere('brooch',(.429*cos(a),-.36+.435*sin(a),.932),(.098,.067,.038),M['gold'])
 lathe('coronet',[(.261,1.404),(.32,1.433),(.328,1.53),(.282,1.546),(.264,1.476)],M['gold'],loc=(0,-.4,0),steps=32)
 lathe('band',[(.323,1.454),(.329,1.507)],M['candyred'],loc=(0,-.4,0),steps=32)
 for i in range(9):
  a=2*pi*i/9
  cyl('spire',(.301*cos(a),-.4+.301*sin(a),1.611),.098,.23,M['gold'],r2=.023,verts=9)
  sphere('tip',(.301*cos(a),-.4+.301*sin(a),1.731),(.051,.051,.055),M['gold'])
  sphere('ruby',(.32*cos(a),-.4+.32*sin(a),1.488),(.054,.054,.051),M['fish'])
 for i in range(-3,4):
  o=sphere('fan',(i*.138,.71,1.105-abs(i)*.043),(.115,.178,.556-abs(i)*.023),M['cream' if i%2 else 'bread'])
  center_mesh(o).rotation_euler=(-.54,i*.196,0)
 for sign in [-1,1]:
  for i in range(4):
   o=sphere('cwing'+str(sign)+'bar',(.658*sign,.015+i*.101,.826+.024*i),(.08,.142,.264),M['bread' if i%2 else 'cream'])
   center_mesh(o).rotation_euler.x=.32+i*.108
group('bird_mother',mother)

# Bundled kiln wood, carried across the body behind the runner's neck.
def kindling():
 def rod(x,y,z,r,length,m):
  cyl('billet',(x,y,z),r,length,M[m],rot=(0,pi/2,0),verts=9)
 for y,z,end in [(.146,1.352,.726),(.462,1.33,.784),(.32,1.623,.634)]:
  rod(0,y,z,.171,end*2,'leather')
  for s in (-1,1):
   rod(s*end,y,z,.13,.025,'bread')
   rod(s*(end+.018),y,z,.062,.022,'wood')
 # Two folded teal straps around the triangular bundle. The brass seals
 # stand proud of the silhouette seen from either outer gate.
 for s in (-1,1):
  x=.409*s
  for a,b in [((-.036,1.28),(.32,1.889)),((.32,1.889),(.684,1.28)),((.684,1.28),(-.036,1.28))]:
   v=Vector((x,*a));w=Vector((x,*b))
   ob=cube('webbing',(v+w)*.5,(.109,.036,(w-v).length*.5+.015),M['fish'],bevel=.013)
   center_mesh(ob).rotation_euler=(w-v).to_track_quat('Z','X').to_euler()
  sphere('seal',(x,.32,1.875),(.116,.116,.093),M['gold'])
group('bird_kindling',kindling)
