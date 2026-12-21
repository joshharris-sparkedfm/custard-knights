"""The marshal's sideboard. Eight small objects, orthographic, four columns."""
from pathlib import Path
base=Path(__file__).with_name('vespers.py')
src=base.read_text(encoding="utf8")
exec(compile(src[:src.index('for i in range(-6,9)')],str(base),'exec'))
sc.cycles.samples=16
sc.render.film_transparent=True
sc.render.resolution_x=1536;sc.render.resolution_y=768
sc.render.resolution_percentage=100;sc.render.threads=10
blade=mat('Ground steel','abbedd',.76,.21)
edge=mat('Fine edge','e8f5ff',.46,.19)
jade=mat('Restorative','20b28a',.22,.24,.11)
lapis=mat('Enamel','2b668f',.38,.24)
gun=mat('Gunmetal','3b4462',.65,.25)
def rod(x,y,z,a,length,width,m):
 return box(x,y,z,width,width,length,m,.021,a)
def sword(x,y,z,a):
 def shaft(d,l,w,m,off=0):
  return rod(x+d*sin(a),y+off,z+d*cos(a),a,l,w,m)
 shaft(-.93,.83,.155,wood)
 for n in range(5):shaft(-.77-n*.13,.05,.176,brass)
 shaft(-.516,1.044,.174,gold).rotation_euler.y=a+pi/2
 ball(x-1.418*sin(a),y,z-1.418*cos(a),.19,.198,.19,gold)
 shaft(.479,1.901,.29,blade)
 shaft(.479,1.884,.081,edge,-.145)
 shaft(1.389,.26,.26,edge).rotation_euler.y=a+.785
 ball(x-.53*sin(a),y-.09,z-.53*cos(a),.187,.162,.187,red)
def pennon(x,y,z,m):
 rod(x,y,z,0,2.94,.115,gold);ball(x,y,z+1.49,.14,.14,.14,honey)
 for i in range(18):
  q=i/17
  j=.13*sin(5*q)
  yy=y+.15*sin(7*q)
  h=1.15-.35*max(0,2*q-1)
  box(x+.06+i*.081,yy,z+.68+j,.115,.096,h,m,.013)
  for k in [-1,1]:box(x+.06+i*.081,yy-.012,z+.68+j+k*(h*.5-.042),.114,.101,.078,gold,.006)
def tower(x,y,z,s):
 cyl(x,y,z+.85*s,.545*s,1.88*s,stone)
 for q in [0,.38,1.56,1.81]:cyl(x,y,z+q*s,.602*s,.163*s,gold if q==1.56 else brass)
 box(x,y-.54*s,z+1.2*s,.17*s,.07*s,.46*s,amber)
 for i in range(6):
  a=i*pi/3
  box(x+.43*sin(a)*s,y+.43*cos(a)*s,z+2.015*s,.309*s,.34*s,.413*s,cream,.025)
def board(x,y,z):
 sword(x+.22,y+.42,z,.71)
 for yy,w,h,m in [(0,1.12,1.42,gold),(-.12,.958,1.23,lapis),(-.199,.565,.73,brass)]:
  ball(x-.36,y+yy,z-.15,w,.22,h,m)
 crest(x-.36,y-.44,z-.1,.86)
def bow(x,y,z):
 for i in range(15):
  a=i*.15-1.05
  rod(x+.74-1.6*cos(a),y,z+1.6*sin(a),a,.31,.154,wood if i not in (1,7,13) else gold)
 rod(x-.04,y,z,0,2.77,.027,cream)
 rod(x,y-.13,z,1.26,3.09,.088,gold)
 for side in (-1,1):
  rod(x+1.14,y-.13,z+.352+side*.109,1.26+side*.44,.613,.115,edge)
  rod(x-1.147,y-.13,z-.394+side*.11,1.26+side*.46,.463,.147,red)
def flask(x,y,z):
 ball(x,y,z-.31,1,1,1.11,jade)
 cyl(x,y,z+.69,.392,.64,jade);cyl(x,y,z+1.062,.51,.202,gold)
 cyl(x,y,z+1.253,.296,.26,wood)
 ring(x,y,z-.53,.969,.09,brass)
 box(x,y-.984,z-.227,1.054,.083,.34,cream)
 box(x,y-.984,z-.227,.34,.086,1.069,cream)
def shot(x,y,z):
 ball(x,y,z-.24,1.13,1.13,1.13,gun)
 ring(x,y,z-.13,1.115,.08,brass)
 cyl(x,y,z+.943,.331,.47,gold)
 rod(x+.27,y,z+1.35,.92,.793,.11,wood)
 ball(x+.55,y,z+1.501,.131,.118,.151,flame)
 fire(x+.55,y-.18,z+1.521,22)
for i in range(8):
 x=(i%4-1.5)*4
 z=(.5-i//4)*4.16
 if i==0:
  for j in [-1,1]:sword(x,.25*j,z,j*.785)
 if i==1:
  pennon(x-.62,.33,z,red);pennon(x+.024,-.3,z-.27,lapis)
 if i==2:
  box(x,.12,z-.34,2.04,.7,1.64,stone,.11)
  box(x,-.411,z-.68,.7,.62,.984,wood,.12)
  box(x,0,z+.47,2.21,.96,.215,red,.048)
  for j in (-1,1):tower(x+1.055*j,0,z-1.11,.858)
  tower(x,.271,z-.86,1.131)
 if i==3:
  # Use the same Meshy bell that rings in the town.
  bpy.ops.import_scene.gltf(filepath=str(base.with_name('supper-bell.glb')))
  objects=[o for o in bpy.context.selected_objects if o.type=='MESH']
  pts=[o.matrix_world@Vector(p) for o in objects for p in o.bound_box]
  lo=Vector([min(p[k] for p in pts) for k in range(3)])
  hi=Vector([max(p[k] for p in pts) for k in range(3)])
  from mathutils import Matrix
  xf=Matrix.Translation(Vector((x,0,z)))@Matrix.Scale(2.91/max(hi-lo),4)@Matrix.Translation(-(lo+hi)/2)
  for o in objects:
   mx=o.matrix_world.copy();o.parent=None;o.matrix_world=xf@mx
   o.data.materials.clear();o.data.materials.append(gold)
 if i>=4:[board,bow,shot,flask][i-4](x,0,z)
area(-4,-7,7,(0,0,0),7,1230,(1,.67,.36))
area(4,-6,1,(0,0,0),5,820,(.58,.78,1))
area(5,2,6,(0,0,0),5,1720,(1,.48,.16))
bpy.ops.object.camera_add(location=(0,-16,4.5))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=16
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'war-table.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'War Table.blend'))
bpy.ops.render.render(write_still=True)
