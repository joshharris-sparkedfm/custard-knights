"""Two four-pose guild standards at 256 px per cell. Pole anchor (64, 234)."""
from pathlib import Path
from math import sin,cos,pi
base_dir=Path(__file__).resolve().parent
kit=(base_dir/'lantern.py').read_text('utf-8-sig')
exec(kit[:kit.index('for j,(wall,cap,cloth)')])
for row,(cloth,edge,icon) in enumerate([('port','gold','custard'),('jade','rice','cream')]):
 for col in range(4):
  actor(0,'Supper standard',0,0);p.location=(-7+4*col,0,2-4*row)
  ring((0,0,-.136),.067,3.01,'wood',ol=.017)
  for z in [-1.514,-.273,1.16]:ring((0,0,z),.109,.128,edge,ol=.012)
  bead((0,0,1.414),(.164,.164,.22),edge)
  phase=col*pi/2
  def clothpoint(x,u,dy=0):
   a=3.85*x-phase;h=1.12+.14*sin(a)*x*.45-.074*x
   return (x,.24*sin(a)*min(1,x),h-u*(1.48-.44*max(0,x-1.48)*sin(u*pi)))
  for low,hi,m in [(0,.066,edge),(.066,.93,cloth),(.93,1,edge)]:
   n=24
   points=[clothpoint(.054+j*.094,low+(hi-low)*k/8) for j in range(n+1) for k in range(9)]
   mesh=bpy.data.meshes.new('Embroidered pennant');mesh.from_pydata(points,[],[(i,i+9,i+10,i+1) for i in range(n*9) if i%9<8])
   ob=bpy.data.objects.new('Silk',mesh);sc.collection.objects.link(ob);ob.parent=p;ob.data.materials.append(M[m])
   mod=ob.modifiers.new('Weave','SOLIDIFY');mod.thickness=.03
  xx=.91;_,y,z=clothpoint(xx,.5)
  if row==0:
   block((xx,-.318,z),(.293,.042,.293),edge,pi/4)
   block((xx,-.373,z),(.164,.052,.164),icon,pi/4)
  else:
   for sign in [-1,1]:
    grain=bead((xx+sign*.154,-.31,z),(.119,.078,.309),icon,.012);grain.rotation_euler.y=sign*.41
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=16
sc.render.resolution_x=1024;sc.render.resolution_y=512;sc.render.resolution_percentage=100
sc.eevee.taa_render_samples=12
sc.render.filepath=str(base_dir.parents[1]/'game/standards.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/lanternlight/standards.blend'))
bpy.ops.render.render(write_still=True)
