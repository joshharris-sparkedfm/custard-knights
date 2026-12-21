"""Refine already baked foreground sets in-place in Blender, no change to gameplay coordinates."""
import bpy, math, sys,random,json
from pathlib import Path
base=Path(__file__).resolve().parent
root=base.parents[1]
origin=root/'build/orchard'
dest=origin/'finish';dest.mkdir(exist_ok=True)
T=.758
fields=json.loads((origin/'fields.json').read_text('utf8'))
for mode in sys.argv[sys.argv.index('--')+1:]:
 print('Refine',mode,flush=True)
 bpy.ops.wm.open_mainfile(filepath=str(origin/(mode+'.blend')))
 sc=bpy.context.scene
 f=fields[mode];locks=mode=='siege'
 random.seed(87)
 objects=[o for o in sc.objects if o.type=='MESH']
 def near(x,b):return abs(x-b)<.05
 def point(x,y,z):return ((x-640)/100,(440-y)/(T*100),z/100)
 def copyobj(template,x,y,z,w,d,h,mat,a):
  o=bpy.data.objects.new('Paver',template.data)
  sc.collection.objects.link(o);o.location=point(x,y,z)
  o.scale=(w/(100*template.dimensions.x),d/(100*T*template.dimensions.y),h/(100*template.dimensions.z))
  o.material_slots[0].link='OBJECT';o.material_slots[0].material=bpy.data.materials.get(mat) or bpy.data.materials['bronze']
  o.rotation_euler.z=a
  return o
 paver=next(o for o in objects if o.name.startswith('box') and near(o.dimensions.x*100,79.6))
 for o in objects:
  x=o.location.x*100+640;y=440-o.location.y*100*T;z=o.location.z*100
  mat=o.active_material.name if o.active_material else ''
  if locks and near(z,-1) and o.name.startswith('box'):o.location.z+=.0045
  if near(z,11) and mat=='deep' and abs(x-1600)<.02 and abs(y-900)<.02:
   o.material_slots[0].link='OBJECT';o.material_slots[0].material=bpy.data.materials['slate' if locks else 'clay']
  # Match the deck height to the walkable strip after orthographic projection.
  if f['rivers'] and z>=18 and min(abs(x-c) for c in f['rivers'])<=f['half']+42 and min(abs(y-r) for r in f['lanes'])<=f['road']+2:
   o.location.y-=.16/T
 if mode!='ctf':
  for a in range(4):
   for sign in [-1,1]:
    for u,v in [(63,164),(122,128)]:
     px=math.cos(a*math.pi/2)*u*sign-math.sin(a*math.pi/2)*v;py=math.sin(a*math.pi/2)*u*sign+math.cos(a*math.pi/2)*v
     for m,s,z in [('bronze',14,14),('brass',9,15),('glint',4,16)]:copyobj(paver,1600+px,900+py,z,s,s*T,1,m,.7854)
 for side in [-1,1]:
  for end in [-1,1]:
   target=f['lanes'][0 if end<0 else 2];count=int((abs(target-900)-140)/31)
   for j in range(count+1):
    v=j/count;x=1600+side*(1325-175*v*v);y=900+end*(147+v*(abs(target-900)-147))
    for k in range(-2,3):
     if j%3==0 and abs(k)==2:continue
     col=random.choice(['slate','stone','slab'] if locks else ['peach','clay','sand'])
     copyobj(paver,x+k*32+random.uniform(-4,4),y+random.uniform(-5,5),.05,29,26,3,col,random.uniform(-.17,.17))
 for y in f['lanes']:
  for side in [-1,1]:
   for j in range(110):
    x=400+random.random()*2400
    if abs(x-1600)<245 and y==900:continue
    v=y+side*(f['road']+random.uniform(5,27))
    copyobj(paver,x,v,0,random.randint(5,14),4,3,random.choice(['stone','iron','gilt'] if locks else ['clay','moss','gilt']),random.uniform(-.7,.7))
 sc.render.filepath=str(dest/(mode+'.png'))
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/(mode+'.blend')),compress=True)
 bpy.ops.render.render(write_still=True)
