"""Bake the main menu from the tournament kit and original Meshy sculptures."""
from pathlib import Path
from math import pi,cos,sin
base_dir=Path(__file__).resolve().parent
kit=(base_dir/'lantern.py').read_text('utf-8-sig')
exec(kit[:kit.index('for j,(wall,cap,cloth)')])
out=base_dir.parents[1]/'build/lanternlight'
out.mkdir(parents=True,exist_ok=True)
def site(name,x,y,z,angle=0,scale=1):
 actor(0,name,angle,0)
 p.location=(x,y,z);p.scale=(scale,)*3
def face(name,points,mat):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(points,[],[tuple(range(len(points)))])
 mesh.materials.append(mat)
 ob=bpy.data.objects.new(name,mesh);sc.collection.objects.link(ob)
def tint(name,c):
 M[name]=flat(name,hexs(c))
for name,colour in [('sunset','#ffe6a7'),('cloud','#f9ad8f'),('dusk','#755880'),('near','#513d64'),('hill','#ac6880'),('wallshade','#453654'),('eaves','#352440'),('seam','#6a4c66'),('glint','#ffdf87')]:tint(name,colour)
# Warm horizon with twilight overhead.
sky=flat('sky',(1,1,1));nt=sky.node_tree
tex=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ')
ramp=nt.nodes.new('ShaderNodeValToRGB');r=ramp.color_ramp
r.elements[0].color=(*lin(hexs('#ffb97b')),1);r.elements[1].color=(*lin(hexs('#544989')),1)
for at,col in [(.51,'#ffd491'),(.665,'#f69380'),(.845,'#a5698a')]:r.elements.new(at).color=(*lin(hexs(col)),1)
nt.links.new(tex.outputs['Generated'],sep.inputs[0]);nt.links.new(sep.outputs['Z'],ramp.inputs['Fac'])
nt.links.new(ramp.outputs[0],nt.nodes.get('Emission').inputs[0])
face('Dusk',[(-17,14,-7),(17,14,-7),(17,14,7),(-17,14,7)],sky)
site('Hearth sun',2.55,13,3.7)
ring((0,0,0),1.16,.02,'sunset',side=True,ol=0)
for k in range(14):
 x=(k*6.83%26)-13;z=2.5+3.6*(.5+.5*sin(3.7*k))
 bead((x,-1,z),(.68+.54*cos(k),.04,.043+.045*(k%2)),'cloud',0)
for j,(name,y) in enumerate([('hill',10),('dusk',9),('near',8)]):
 for i in range(10):
  x=-16+i*3.5+j*.68;z=2.28-j*1.36+sin(4.48*i+j)*1.1
  face('Alpine ridge',[(x-6,y,-5),(x+5,y,-5),(x+1.55,y,z-1.07),(x+.99,y,z-.93),(x,y,z),(x-.89,y,z-.78),(x-1.08,y,z-.73)],M[name])
# Lantern town and roofs receding down the slope.
site('Town',0,5,0)
for i in range(21):
 x=-14.3+1.45*i;h=-.65+.56*sin(i*1.53)
 block((x,0,h-1.5),(.71,.52,1.5),'stone' if i%3 else 'iris')
 for a in [-.38,0,.38]:light(x+a,-.56,h-.56)
 for k in range(3):block((x,0,h+.136*k),(.846-k*.124,.72-k*.14,.086),['port','slate','clay','jade'][i%4])
 if i%2:block((x+.34,.16,h+.34),(.105,.14,.37),'plum')
site('Supper keep',7.95,2.45,0)
for x,b,r,h in [(0,-.55,1.07,4.97),(-1.51,-.71,.61,3.69),(1.52,-.8,.645,4.27)]:
 turret(x,0,b,r,h,'stone','port')
 ring((x,0,b+h+.91),.035,.78,'gold')
 bead((x,0,b+h+1.34),(.08,)*3,'gold')
 for d in (-.41,.41):light(x+d,-r*.93,b+h-1.54)
 xx=x+7.95;zz=b+h+1.24
 face('Silk',[(xx,2.38,zz),(xx-.44,2.38,zz+.08),(xx-1.02,2.38,zz-.096),(xx-.71,2.38,zz-.211),(xx-.97,2.38,zz-.39),(xx-.43,2.38,zz-.29),(xx,2.38,zz-.36)],M['gold'])
site('Guild gate',7.95,-.86,.13,.035,1.51)
guild('stone','port')
site('Supper bell',7.95,-3,1.01,.05,.264)
bpy.ops.object.select_all(action='DESELECT')
harvest=(base_dir/'harvest.py').read_text('utf-8-sig')
exec(harvest[harvest.index('bpy.ops.import_scene.gltf'):harvest.index('tile(1,')])
site('Conifers',0,-1.4,0)
for i,x in enumerate([-11,-10,-8.9,-7.3,-4.2,-2.6,-1.7,-.9,.22,5.01,5.53,10.28,11.14,12.49]):
 h=.53+.28*sin(i*4.14)
 for k in range(3):ring((x,(i%3)*.32,-1.65+h*(k+1)),h*(1.51-.23*k),2.31*h,'pine' if i%2 else 'reed',.045)
site('Flagstone terrace',0,-5,-2.04,.51)
for j in range(7):
 for i in range(12):
  x=-14.2+i*2.57+1.285*(j%2)
  stone=block((x,-j*1.71,-.33),(1.28,.85,.29),['slate','slate','slate','plum','slate'][int((i+3*j)%5)])
  for polygon in stone.data.polygons:polygon.use_smooth=False
for i in range(19):
 x=-13.5+i*1.5
 block((x,.37,.015),(.751,.38,.28),'slate')
 block((x,.37,.34),(.761,.43,.07),'oat')
for x in [-11,-7,-3,.13,6.44,10.44]:
 block((x,.34,.52),(.35,.36,.52),'plum')
 block((x,.34,1.05),(.41,.41,.07),'gold')
 ring((x,.34,1.42),.22,.62,'custard')
 ring((x,.34,1.81),.32,.28,'plum',.058)
 bead((x,.34,2.013),(.073,)*3,'gold')
# Strung pennants frame the company without obscuring the faces.
for a,b in [(-14,-2.8),(-2.8,7.95),(7.95,14.7)]:
 def line(t):return (a+(b-a)*t,6.91-1.03*sin(pi*t))
 for i in range(32):
  x,u=line(i/32);xx,v=line((i+1)/32)
  face('Cord',[(x,-5,u),(xx,-5,v),(xx,-5,v+.037),(x,-5,u+.037)],M['plum'])
 for i in range(11):
  x,u=line((i+.20)/11);xx,v=line((i+.8)/11)
  face('Fête',[(x,-5,u),(xx,-5,v),((x+xx)*.5,-5,(u+v)*.5-.58)],M[['port','gold','jade','cream'][i%4]])
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
cam.ortho_scale=24;co.location=(0,-34,0)
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.eevee.taa_render_samples=12
sc.render.filepath=str(out/'terrace.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'terrace.blend'))
bpy.ops.render.render(write_still=True)
# Keep the podium tied to the actual portrait canvas, independent of screen shape.
for ob in list(sc.objects):
 if ob.type=='MESH':ob.hide_render=True
site('Honours podium',0,0,-.21,.26)
for z,r,h,mat in [(-.08,2.15,.26,'plum'),(.05,2.21,.11,'gold'),(.23,2.08,.30,'port'),(.38,2.14,.065,'custard'),(.45,2.08,.074,'gold'),(.492,1.9,.052,'oat')]:
 ring((0,0,z),r,h,mat,ol=.015)
for i in range(20):
 a=i*pi/10
 bead((2.078*sin(a),-2.078*cos(a),.226),(.063,)*3,'gold',.009)
ring((0,0,.534),1.81,.026,'port',ol=.012)
ring((0,0,.555),1.70,.018,'rose',ol=.009)
cam.ortho_scale=4.75
sc.render.resolution_x=760;sc.render.resolution_y=360
sc.render.filepath=str(base_dir.parents[1]/'game/rostrum.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'rostrum.blend'))
bpy.ops.render.render(write_still=True)

