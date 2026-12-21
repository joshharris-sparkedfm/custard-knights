"""Backs of the heater shields and the two kitchen collection capes."""
def shield_back():
 # Clip the seven-sided heater outline at each joint between oak staves.
 def clip(poly,edge,sign):
  result=[]
  for a,b in zip(poly,poly[1:]+poly[:1]):
   inside=(a[0]-edge)*sign>=0
   if inside:result.append(a)
   if inside!=((b[0]-edge)*sign>=0):
    result.append((edge,a[1]+(b[1]-a[1])*(edge-a[0])/(b[0]-a[0])))
  return result
 outline=[(x*.975,z*.975) for x,z in pts]
 for i in range(5):
  left=i*.12-.297
  p=clip(clip(outline,left,1),left+.114,-1)
  me=bpy.data.meshes.new('oak')
  me.from_pydata([(x,.033,z) for x,z in p],[],[list(range(len(p)))])
  o=bpy.data.objects.new('stave',me);sc.collection.objects.link(o)
  finish(o,M['wood' if i%2 else 'glaze'],parent=sh,smooth=False)
  t=o.modifiers.new('Board','SOLIDIFY');t.thickness=.017;t.offset=0
  b=o.modifiers.new('Edge','BEVEL');b.width=.004;b.segments=1
  for j in range(2):
   x=left+.025+.06*j
   cube('grain',(x,.042,.1+.038*math.cos(3*i+j)),(.002,.001,.09+.038*math.sin(7*i+j)),M['leather'],bevel=0,parent=sh,smooth=False)
 for side in [-1,1]:
  x=side*.143
  cube('enarme',(x,.059,.06),(.041,.016,.16),M['leather'],bevel=.009,parent=sh)
  cube('grip',(x,.104,.06),(.027,.017,.09),M['umber'],bevel=.01,parent=sh)
  for end in [-1,1]:
   cube('loop',(x,.087,.06+end*.09),(.026,.032,.018),M['leather'],bevel=.007,parent=sh)
   cyl('pin',(x,.078,.06+end*.133),.018,.01,M['gold'],rot=(pi/2,0,0),verts=8,parent=sh)
group('shield_back',shield_back)
GROUPS['shield']+=GROUPS.pop('shield_back')

def tea_towel():
 # Twin selvedges and a pin straddling the shoulder seam.
 grid_mesh('tape',[(-1,1,.839,.914),(-1,1,.94,.961)],[],M['linen'],.042,cp)
 grid_mesh('stripe',[(-1,1,.86,.898)],[],M['candyred'],.05,cp)
 for v in (.0,.055):
  o=cube('peg',cape_xyz(.45,.157,.065+v),(.048,.025,.154),M['bread' if v else 'wood'],bevel=.012,parent=cp)
  center_mesh(o).rotation_euler=(.23,-.19,0)
 for z in (.135,.164):
  o=cube('spring',cape_xyz(.45,z,.122),(.055,.029,.011),M['mail'],bevel=.006,parent=cp)
  center_mesh(o).rotation_euler=(.23,-.19,0)
 cyl('axle',cape_xyz(.45,.15,.103),.027,.125,M['gold'],rot=(0,pi/2,0),verts=10,parent=cp)
group('cape_peg',tea_towel)

def burnt_toast():
 # Raised crust, toasted crumb and a melting pat of butter.
 grid_mesh('crust',[(-.85,.85,.114,.148),(-.85,.85,.846,.879),(-.85,-.796,.148,.846),(.796,.85,.148,.846)],[],M['glaze'],.044,cp)
 for i,(u,v) in enumerate([(-.6,.32),(-.43,.23),(.56,.29),(.66,.58),(-.49,.67),(.38,.73),(.48,.46),(-.64,.55),(-.34,.77),(.31,.22)]):
  r=.016+.006*(i%3)
  sphere('crumb',cape_xyz(u,v,.03),(r,.011,r*.82),M['wood' if i%3 else 'leather'],parent=cp)
 sphere('melt',cape_xyz(0,.48,.04),(.224,.035,.155),M['glaze'],parent=cp)
 sphere('drip',cape_xyz(-.15,.633,.06),(.033,.025,.107),M['custard'],parent=cp)
 for v,size,mat in [(.079,.148,'custard'),(.106,.132,'candy')]:
  o=cube('butter',cape_xyz(0,.445,v),(size,.027,size*.77),M[mat],bevel=.023,parent=cp)
  center_mesh(o).rotation_euler=(.32,.38,.12)
group('cape_butter',burnt_toast)
