"""Cinematic chapter portraits. Render the same meshes used by the live cast.
blender --background --factory-startup -P art/blender/chapter_portraits.py
Optionally pass a shortlist after --. See build/atlas for the masters.
"""
from pathlib import Path
from math import cos,sin,pi
import bpy,base64,json,struct,random,sys,subprocess
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
out=root/'build/atlas';out.mkdir(exist_ok=True,parents=True)
kit=json.loads((root/'game/armour-kit.js').read_text('utf8').split('Kit=')[1].strip().rstrip(';'))
palette=dict(zip(kit['m'],'a22932 b9c1cb 8397b1 484052 592623 ffba36 fff0be edaa47 de3034 8e4b2e ed9335 297199 fff0cc c93236 100a1a faf7ce 0b0713 61242a df554b 2f5762 b36931 fdf4db 4e375e 846186 ffc948 120c1a 392943'.split()))
palette.update(oak='502428',board='763f2c',brass='c58438',glass='ffbc63',stone='4a3c4c',oaklight='945130',blue='203a52',ice='97aeb6',moss='344736',cloth='771832',pink='cc5673',wick='fff2a6')
def col(h):return tuple((int(h[j:j+2],16)/255)**2.2 for j in (0,2,4))
def paint(key):
 if key not in mats:
  m=bpy.data.materials.new(key);m.use_nodes=True
  bs=m.node_tree.nodes.get('Principled BSDF');p=bs.inputs
  rgb=col(palette.get(key,key));p['Base Color'].default_value=rgb+(1,)
  shiny=key in ('gold','custard','steel','visor','mail','brass')
  p['Metallic'].default_value=.76 if shiny else .02;p['Roughness'].default_value=.29 if shiny else .58
  if key in ('velour','cloth','linen','denim'):p['Sheen Weight'].default_value=.29
  if key in ('glass','lantern','wick'):
   p['Emission Color'].default_value=rgb+(1,);p['Emission Strength'].default_value={'glass':1.6,'lantern':3.6,'wick':7}[key]
  if key in ('board','oak','oaklight','stone','blue','cloth','velour','wood','leather','gold','steel','brass','bread'):
   n=m.node_tree.nodes;l=m.node_tree.links
   t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=31 if shiny else 15
   bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.21;bump.inputs['Distance'].default_value=.009 if shiny else .035
   l.new(t.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p['Normal'])
  mats[key]=m
 return mats[key]
def prop(parts,x,y,z=0,s=1,turn=0,swap=None,tilt=0,lean=0):
 for key in parts.split():
  data,indices=kit['parts'][key]
  v=list(struct.iter_unpack('<hhhbbbbbb',base64.b64decode(data)))
  f=list(struct.iter_unpack('<HHH',base64.b64decode(indices)))
  mesh=bpy.data.meshes.new(key);mesh.from_pydata([(a/4096,b/4096,c/4096) for a,b,c,*_ in v],[],f);mesh.update()
  for name in kit['m']:mesh.materials.append(paint((swap or {}).get(name,name)))
  for i,p in enumerate(mesh.polygons):p.material_index=v[f[i][0]][3];p.use_smooth=True
  mesh.normals_split_custom_set_from_vertices([Vector(q[5:8]).normalized() for q in v])
  ob=bpy.data.objects.new(key,mesh);sc.collection.objects.link(ob);ob.location=x,y,z;ob.scale=(s,)*3;ob.rotation_euler=(tilt,lean,turn)
def block(m,x,y,z,w,d,h,b=.024,angle=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.scale=w,d,h
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler[2]=angle;o.data.materials.append(paint(m))
 if b:
  mod=o.modifiers.new('Beaten edge','BEVEL');mod.width=b;mod.segments=3
 return o
def drum(m,x,y,z,r,d,rot=0):
 bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=d,location=(x,y,z),rotation=(rot,0,0))
 o=bpy.context.object;o.data.materials.append(paint(m));mod=o.modifiers.new('Bevel','BEVEL');mod.width=.02;mod.segments=2
def lamp(pos,energy,color,r,target=None):
 name='Softbox' if target else 'Practical'
 l=bpy.data.lights.new(name,'AREA' if target else 'POINT');l.energy=energy;l.color=color
 if target:l.shape='DISK';l.size=r
 else:l.shadow_soft_size=r
 obj=bpy.data.objects.new(name,l);sc.collection.objects.link(obj);obj.location=pos
 if target:obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def candle(x,y,z,h):
 for material,offset,r,d in [('brass',.05,.16,.1),('linen',.08+h/2,.093,h),('wick',h+.18,.033,.14)]:drum(material,x,y,z+offset,r,d)
 lamp((x,y,z+h+.26),15,(1,.38,.09),.2)
def set_dressing(scene):
 # Distinct skylines for the route. Keep the crossing open to the horizon.
 if scene in ('guard','bridge'):
  block('ice',0,9,2,24,.12,18)
  for i in range(-6,7):
   x=i*1.34
   bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=1.73,radius2=.1,depth=4.1,location=(x,6,random.uniform(.25,1.42)))
   bpy.context.object.data.materials.append(paint('blue'))
   if i%3==0:continue
   for z in range(3):
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=.75-z*.14,radius2=.05,depth=1.43,location=(x,4.2,1.1+z*.55+.37*cos(i)))
    bpy.context.object.data.materials.append(paint('moss'))
  for i in [-1,1]:
   block('oak',2*i,1.64,1.3,.42,.43,3.15)
   block('gold',2*i,1.64,2.56,.55,.49,.16)
   block('blue',2*i,1.33,2.07,.89,.08,1.65)
   block('glaze',2*i,1.24,1.45,.88,.04,.1)
   candle(i*1.61,1.64,1.09,.57)
  block('board',0,1.64,1,7,.38,.19)
  block('wood',0,2.36,.12,8,1.6,.44)
  lamp((0,3.7,4.8),430,(.38,.64,1),4,(0,6,1))
 elif scene in ('steve','puddings','biscuit'):
  for j in range(9):
   for i in range(-5,6):
    block(random.choice(['oak','board','oaklight']),i*1.09+j%2*.53,3.7,j*.47,1.07,.42,.45)
  for j in (1,2):
   block('oak',0,3,j,.1+11,.75,.12)
   for i in range(-5,6):
    if (i+j)%4==0:candle(.82*i,2.86,j+.06,.47)
    else:
     height=random.uniform(.3,.56)
     drum(random.choice(['blue','cloth','brass','denim']),.82*i,2.9,j+.08+height*.5,.2,height)
     drum('brass',.82*i,2.9,j+.08+height,.224,.065)
  for i in [-1,1]:
   block('oak',i*2.64,2.6,1.3,.32,.4,4.3)
  lamp((1,2.1,1.6),76,(1,.31,.07),.46)
def backdrop(cold,scene):
 if scene in ('guard','bridge','steve','puddings','biscuit'):
  set_dressing(scene)
  for i in range(-7,8):block('board' if i%2 else 'oak',0,i*.68,-.103,13,.675,.2)
  return
 block('blue' if cold else 'stone',0,4.8,2.4,20,.5,8)
 for i in range(-4,5):
  x=i*1.9
  for j,m in enumerate(['oak','brass','ice' if cold else 'glass']):
   r=.65-j*.058;y=4.4-.045*j
   drum(m,x,y,2.75,r,.075,pi/2);block(m,x,y,1.6,r*2,.075,2.32)
  block('oak',x,4.2,1.86,.075,.1,2.8)
  for z in (1.05,1.77,2.5):block('oak',x,4.2,z,1.14,.12,.065)
  block('board',x+.95,4,1.8,.32,.35,4)
  block('blue' if cold else 'cloth',x+.95,3.77,2.7,.72,.075,2.16)
  block('gold',x+.95,3.71,1.8,.7,.04,.065)
 for i in range(-7,8):
  block('board' if i%2 else 'oak',0,i*.68,-.103,13,.675,.2)
 for i in range(-7,8):
  candle(i*.66,2.56,.95,.19+.54*random.random())
 block('oak',0,2.62,.44,15,.8,1)
def table(z=.77,y=-1.06):
 block('board',0,y,z-.12,9,1.23,.23)
 block('brass',0,y-.63,z-.15,9,.05,.05)
 block('cloth',0,y,z,3.2,1.21,.027)
 for i in [-1,1]:
  block('gold',i*1.48,y,z+.02,.025,1.22,.01)
  for j in range(2):candle(i*(1.81+j*.32),y+.32*j,z,.4+.4*j)
def knight(x,y,angle,m='team',parts='helm_great plume_feather beads',s=1):
 prop('body right left cape legR legL edging '+parts,x,y,0,s,angle,{'team':m,'plume':m if m!='team' else 'rouge'})
def render(scene):
 global sc,mats
 random.seed(45);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;mats={}
 sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=True;sc.cycles.max_bounces=3
 sc.render.threads_mode='FIXED';sc.render.threads=12
 sc.render.resolution_x=1280;sc.render.resolution_y=720;sc.render.resolution_percentage=100
 sc.world=bpy.data.worlds.new('Dawn');sc.world.color=(.12,.085,.14)
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 cold=scene in ('bridge','guard','rind','stirling');backdrop(cold,scene)
 target=(0,0,1.27);dist=7.18;camz=2.09
 if scene=='banquet':
  table()
  prop('visitor',.2,.15,0,1,-.26)
  prop('blade_spoon',-.48,-.85,.90,1.10,-.27,None,-.15,-.98)
  prop('plate',.5,-1.01,.87,.48)
 elif scene=='puddings':
  table();prop('cook cookMabel',-.64,.13,0,1,.34,{'plume':'aa6033','team':'cloth'})
  prop('cook cookPip',.87,-.13,.04,.79,-.62,{'plume':'c4774a','team':'denim'})
  prop('orders',-.86,-.7,.75,.57)
 elif scene=='guard':
  knight(.4,.14,-.49,'denim','bran look grains')
  prop('tray',.86,-.68,.74,1.63,-.32,None,.17)
  knight(-2.27,-1.2,1.84,s=.84)
 elif scene=='biscuit':
  knight(.34,0,-.48,'denim','helm_kettle plume_brush')
  prop('held_bow',-.28,.01,.59,1.15,-.7,None,1.11,.52)
  for i in range(4):drum(['linen','rouge','linen','gold'][i],-1.78,1.36-.09*i,1.67,.88-.21*i,.075,pi/2)
 elif scene=='bridge':
  prop('visitor portion',-.66,.04,0,.89,.49)
  knight(1.18,.02,-1.14)
  for k in (-1,1):block('board',k*1.9,-.84,.58,.19,.18,1.2);candle(k*1.9,-.84,1.18,.42)
  block('oak',0,-.86,.4,5,.14,.22)
 elif scene=='stirling':
  prop('millwheel',-1.44,1.48,1.5,1.34,-.15)
  knight(.48,.18,-.5,'pink','helm_crest plume_twin angel')
  prop('dray wheels',-.46,-1,.34,.61,.38)
 elif scene=='steve':
  prop('bird_base bird_tail bird_comb',.12,.04,0,1.42,.52)
  prop('portion',1.44,-.31,-.7,1.4,.46)
  prop('plate',-1.25,-.57,.09,.66)
  target=(0,0,1.24);camz=1.52
 elif scene=='rind':
  knight(.12,.11,-.25,'blue','helm_horned coronet grains',1.08)
  prop('blade_spoon',-.62,-.13,.43,1.39,-.16,None,.18,-.38)
  prop('winch',1.44,1.1,.13,1.22)
  dist=7.42
 lamp((-2.9,-3.8,4.4),345,(1,.69,.4),3.25,target)
 lamp((3.7,-2.8,2.5),155,(.42,.62,1),3,target)
 lamp((1.54,1.9,3.9),510,(.34,.63,1) if cold else (1,.39,.11),1.85,target)
 lamp((-.2,-2.1,.35),45,(1,.47,.11),1.4,target)
 bpy.ops.object.camera_add(location=(0,-dist,camz));cam=bpy.context.object;sc.camera=cam
 cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=49;cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(Vector(target)-cam.location).length-.51;cam.data.dof.aperture_fstop=.60
 sc.render.filepath=str(out/(scene+'.png'))
 bpy.ops.render.render(write_still=True)
 subprocess.run(['ffmpeg','-y','-v','error','-i',sc.render.filepath,'-quality','92',str(root/'game'/('chapter-'+scene+'.webp'))],check=True)
for k in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else 'banquet puddings guard biscuit bridge stirling steve rind'.split():render(k)
