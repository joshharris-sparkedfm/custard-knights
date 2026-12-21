"""Light the three existing faction fields at the blue hour.
Prerequisites: front.py then front_finish.py. Retain the simulated roads,
prop centres, bridge widths and occlusion bounds. No actors in the plate.
blender -b --factory-startup -P art/blender/lantern_front.py -- siege ctf brawl
"""
from pathlib import Path
import json,runpy
base=Path(__file__).resolve().parent
exec(compile((base/'field.py').read_text('utf8').split(' frame=key in ')[0],'field.py','exec'))
source=root/'build/orchard'
dest=root/'build/chapel/frontage'
dest.mkdir(parents=True,exist_ok=True)
# Avoid thousands of full scene dependency graph updates in loaded .blend files.
# Build each new linked shape once, without operator selection or context switches.
import bmesh
def geom(m,shape,x,y,z,w,d,h,bevel=0,rx=0,ry=0,rz=0):
 key=(m,shape,w,d,h,bevel)
 if key not in shapes:
  bm=bmesh.new()
  if shape=='ball':bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=8,radius=.5)
  elif shape=='box':bmesh.ops.create_cube(bm,size=1)
  else:bmesh.ops.create_cone(bm,cap_ends=True,segments=16,radius1=.5,radius2=.025 if shape=='cap' else .5,depth=1.)
  bmesh.ops.scale(bm,vec=(w/100,d/100,h/100),verts=list(bm.verts))
  if bevel:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bevel,min(w,d,h)*.41)/100,segments=2,affect='EDGES',clamp_overlap=True)
  mesh=bpy.data.meshes.new(m+' '+shape)
  bm.to_mesh(mesh);bm.free();mesh.materials.append(mat[m])
  if shape=='ball':
   for face in mesh.polygons:face.use_smooth=True
  shapes[key]=mesh
 obj=bpy.data.objects.new(m+' '+shape,shapes[key]);sc.collection.objects.link(obj)
 obj.location=point(x,y,z);obj.rotation_euler=(rx,ry,rz)
 return obj
def stage(mode):
 global mat,shapes,sc
 bpy.ops.wm.open_mainfile(filepath=str(source/'finish'/(mode+'.blend')))
 print('Loaded',mode,flush=True)
 sc=bpy.context.scene
 sc.cycles.samples=12;sc.cycles.max_bounces=4;sc.render.threads=14
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 sc.world.color=(.069,.077,.15)
 mat={m.name:m for m in bpy.data.materials};shapes={}
 f=json.loads((source/'fields.json').read_text('utf8'))[mode]
 v=runpy.run_path(str(base/'vesper_fields.py'),init_globals=globals())
 v['treatment']();surf=v['surface']
 locks=mode=='siege';fair=mode=='brawl'
 # Blender purges zero-user materials when saving each source field.
 for name,col in dict(honey='e19840',jam='b1253c',bud='92485a',cream='fff5cd',
                       hay='b38050',reed='558168',willow='475c49',moss='567249',
                       tips='88ac69',sage='437b54',iron='38314e',oak='552435',
                       brass='db9242',gold='f8ad40',gilt='ae8050',teal='286574').items():
  if name not in mat:surf(name,col)
 for name,col,r,m in [('flood','1c626c',.24,.29),('shingles','38516b',.36,.24),
  ('riverstone','5b6877',.45,.13),('kitchen','796161',.48,.16),
  ('gorse','59664b',.68,0),('fen','416456',.63,.0),('bluecloth','184461',.79,0),
  ('millstone','847871',.54,.06),('gunmetal','484762',.41,.22),('rubble','515069',.61,.13),
  ('amberstone','a8785e',.52,0),('fired','7c5f56',.45,.07),('pale','bc966e',.55,.04)]:
  surf(name,col,r,m,2.8 if name!='flood' else 4,.24,name=='flood')
 random.seed(317)
 def relink(o,k):
  o.material_slots[0].link='OBJECT';o.material_slots[0].material=mat[k]
 for o in list(sc.objects):
  if o.type=='LIGHT':
   l=o.data
   if l.type=='SUN':
    l.energy=.39 if locks else .52;l.color=(.48,.62,1)
   if l.type=='AREA':
    l.energy*=.69
    l.color=(1,.53,.24) if o.location.x<9 else (.38,.57,1)
   continue
  if o.type!='MESH' or not o.active_material:continue
  x=o.location.x*100+640;y=440-o.location.y*100*T;z=o.location.z*100
  name=o.active_material.name
  # The hedge line in the old bake ran all the way through the millrace.
  # Remove the full clumps and the submerged lamp, retaining the bank stones.
  if mode=='ctf' and min(abs(y-181),abs(y-1619))<27:
   if (abs(x-1640)<23 and z>4) or (abs(x-1600)<147 and
     ((name in ('moss','leaf','sage') and abs(z-13.75)<.1) or
     (name in ('sun','bud','cream') and abs(z-25)<.1))):
    o.hide_render=True
    continue
  if name=='river':relink(o,'flood')
  if name in ('plank','cedar','woodlight') and 17<z<20:relink(o,'timber'+str(random.randrange(3)))
  if name=='grass':relink(o,'gorse' if fair else 'fen')
  if locks and name=='slate' and z<0:relink(o,'rubble')
  if z>1 and z<14 and name in ('stone','slab','slate','peach','sand','clay'):
   relink(o,random.choice(['gunmetal','paver2','riverstone'] if locks else
       ['kitchen','amberstone','millstone'] if fair else ['riverstone','millstone','paver1']))
  if name=='patina' and z>100:relink(o,'shingles')
  if name=='brick':relink(o,'brickwork')
 print('Material pass',mode,flush=True)
 # A distant wall of light, never an overlay in the play area.
 for y in (183,1619):
  for x in range(120,3200,240):
   if any(abs(cx-x)<f['half'] for cx in f['rivers']):continue
   light(x,y,101,47 if locks else 56,(1,.338,.089),49)
   if locks:
    for i in [-1,1]:
     v['storage'](x+i*41,y,1.12)
    for j in range(4):slab('timber2',x,y+13*j-19,27,53,12,5,.59)
    slab('iron',x,y,31,5,56,6,.78,.78)
   else:
    for i in range(8):
     ball(random.choice(['bud','cream','honey']),x+random.randint(-61,61),y+random.randint(-19,19),36,9,11,10)
 # Real lamp pools run along the speed lanes. Tone changes with the crossing.
 for y in f['lanes']:
  for x in range(505,2800,365):
   light(x,y,169,39 if locks else 55,(1,.68,.36) if fair else (.32,.58,1),103)
 for cx in f['rivers']:
  for y in f['lanes']:
   for sign in (-1,1):
    for side in (-1,1):
     x=cx+side*(f['half']+26);yy=y+sign*(f['road']+7)
     light(x,yy,86,53,(1,.374,.083),35)
   light(cx,y,214,82,(.32,.64,1),87)
  for yy in range(180,1640,49):
   if min(abs(yy-y) for y in f['lanes'])<=f['road']+35:continue
   for side in (-1,1):
    x=cx+side*(f['half']-16)
    if locks:
     drum('bronze',x,yy,19,8,25);drum('copper',x,yy,32,9,3)
    else:
     v['rushes'](x,yy,.76)
  for y in (230,649,1167,1556):light(cx,y,95,49,(.094,.76,.89),75)

 if locks:
  # Broken masonry and straight drainage courses mirror the ovens on either bank.
  for a,b in [(0,806),(1054,2146),(2394,3200)]:
   for y in range(222,1582,51):
    if min(abs(y+25-yy) for yy in f['lanes'])<f['road']+25:continue
    x=a
    while x<b:
     w=min(random.choice([64,92,120]),b-x)
     if w>=4:
      slab(random.choice(['gunmetal','gunmetal','rubble','paver1']),x+w/2,y+25,-1.83,w-.77,50.35,5.13,1.1)
     x+=w
  for a in [325,2875]:
   for y in (430,1370):
    for i in range(6):
     slab('lead',a,y+(i-2.5)*23,2,127,22,7,1)
     slab('copper',a,y+(i-2.5)*23,6,9,23,2)
 # The paving changes beneath the central objective. Keep its bounds unobstructed.
 if fair:
  for y in f['lanes']:
   for a,b in [(409,1387),(1813,2791)] if y==900 else [(409,2791)]:
    def fabric(x,s):
     return (y+s+sin(x*.063)+.64*cos(x*.108),7+.51*sin(x*.069)+.18*sin(x*.156))
    for s in range(-44,44,4):
     v['strip']('Woven crossing','claret',lambda x:fabric(x,s),lambda x:fabric(x,s+4),a,b,2)
    for d in (-1,1):
     for x in range(a+5,b-7,15):
      yy,z=fabric(x,d*39)
      slab('gilt',x,yy,z+.21,14.83,2.6,.42,.11)
      if x%3==0:slab('gilt',x,yy-d*6,z+.39,4,3,.63,.15,.785)
 for prop in f['props']:
  x,y,i=[prop[k] for k in ('x','y','i')]
  if locks:
   light(x,y+27,112,58,(1,.29,.063),31)
   for side in (-1,1):
    xx=x+side*35
    for z in [38,59,87]:
     slab('brass',xx,y+41,z,11,7,3,.7)
   if i==6:
    for j in range(7):
     dx=15*cos(j*2.4)
     geom('lamp','cap',x+dx,y+14*sin(j*2.4),137,11,11,random.choice([23,38,51]),0,ry=dx*.019)
  elif i in (5,10):
   light(x,y+50,99,72,(1,.46,.14),33)
   for j in range(-3,4):
    ball(random.choice(['hay','jam','honey']),x+12*j,y+39,41,13,14,13)
  else:
   light(x+12,y+55,76,24,(1,.51,.16) if fair else (.14,.69,.99),37)
   if i==4:
    for u in [-1,1]:v['storage'](x+32*u,y+24,.77)
   else:
    for dx in [-31,28]:
     lantern(x+dx,y+29,18,.57)
     light(x+dx,y+32,42,7,(1,.38,.061),11)
 for x in (329,2871):
  for y in (704,1096):
   light(x,y,122,128,(1,.45,.09),84)
 print('Set dressing',mode,flush=True)
 sc.render.filepath=str(dest/(mode+'.png'))
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/(mode+'.blend')),compress=True)
 bpy.ops.render.render(write_still=True)
for key in sys.argv[sys.argv.index('--')+1:]:stage(key)
