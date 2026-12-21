"""Render four props with the knight shaders, using one 512 px cell per model."""
from pathlib import Path
base_dir=Path(__file__).resolve().parent
lib=(base_dir/'knight.py').read_text(encoding='utf8').split('# ------------------------------------------------------------------ the knight (')[0]
exec(compile(lib,'knight.py shared materials','exec'))
def actor(i,title,tilt=.28,yaw=0):
    global p
    p=bpy.data.objects.new(title,None)
    sc.collection.objects.link(p)
    p.location=(-2+4*(i%2),0,2-4*(i//2))
    p.rotation_euler=(tilt,0,yaw)
def block(pos,dims,m,angle=0):
    o=cube(m,pos,dims,M[m],bevel=.055,sub=0,parent=p,outline=.025)
    o.rotation_euler.y=angle
    return o
def ring(pos,r,h,m,r2=None,side=False,ol=.026):
    return cyl(m,pos,r,h,M[m],rot=(math.pi/2 if side else 0,0,0),r2=r2,sub=0,parent=p,outline=ol)
def bead(pos,dims,m,ol=.02):
    return sphere(m,pos,dims,M[m],parent=p,outline=ol,sub=0)
def wheels(x,y,z):
    for a in (-x,x):
        ring((a,y,z),.33,.22,'leather',side=True)
        ring((a,y-.12,z),.214,.05,'wood',side=True)
        ring((a,y-.17,z),.088,.07,'gold',side=True)
actor(0,'The Siege Bowl')
wheels(.9,-.45,-.76)
ring((0,0,.054),1.09,1.05,'steel',1.65)
ring((0,0,.49),1.686,.15,'gold')
ring((0,0,.65),1.74,.16,'visor')
bead((0,0,.70),(1.63,1.63,.25),'cream')
for i in range(33):
    a=i*2.4;r=1.49*math.sqrt(i/33)
    bead((r*math.cos(a),r*math.sin(a),.95-.09*r*r),(.16,.098,.085),'cream',.008)
ring((0,-1.405,.08),.259,.11,'gold',side=True)
bead((0,-1.49,.08),(.146,.068,.146),'fish')
actor(1,'Cooling crew',.24,-.14)
for s in [-1,1]:
    block((s*.79,0,.72),(.105,.122,.88),'wood',s*.23)
    block((s*.94,0,1.28),(.47,.16,.142),'steel',-s*.16)
ring((0,0,.58),.36,1.1,'fish')
ring((0,0,1.14),.38,.1,'cream')
block((0,0,-.3),(1.36,.71,.53),'wood')
for z in [.143,-.686]:block((0,0,z),(1.405,.757,.092),'leather')
for x in [-1.18,1.18]:block((x,-.75,-.28),(.09,.074,.53),'gold')
wheels(.835,-.705,-.979)
actor(2,'The Skin',.18,-.1)
PAL['fig']=('#523c60','#281e40','#866678')
M['fig']=toon('fig','fig')
ring((0,0,-.49),1.07,1.52,'fig',.43)
bead((0,0,.42),(.92,.89,.83),'fig')
ring((0,0,1.03),.66,1.22,'fig',.03).rotation_euler.y=-.38
bead((-.29,0,1.52),(.17,.17,.175),'gold')
bead((0,-.68,.47),(.71,.36,.516),'pupil')
for s in [-1,1]:
    bead((s*.235,-1.021,.50),(.07,.045,.144),'custard',0)
    bead((s*.81,-.39,-.46),(.265,.26,.34),'fig')
bead((0,-.62,-.143),(.167,.117,.17),'gold')
actor(3,"Mabel's seventh tray",0)
ring((0,0,0),1.707,.145,'gold',side=True)
ring((0,-.106,0),1.56,.103,'visor',side=True)
ring((0,-.191,0),1.378,.071,'steel',side=True)
block((0,-.255,0),(.16,.035,1.366),'cream',.724)
for i in range(8):
    a=i*math.pi/4
    bead((1.47*math.sin(a),-.192,1.47*math.cos(a)),(.053,.031,.053),'gold',.008)
sun=bpy.data.lights.new('Bakery light','SUN');sun.energy=3.2;sun.use_shadow=False
so=bpy.data.objects.new('Key',sun);sc.collection.objects.link(so)
so.rotation_euler=Euler((math.radians(50),math.radians(-25),math.radians(-35)))
cam=bpy.data.cameras.new('Camera');cam.type='ORTHO';cam.ortho_scale=8
co=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(co);sc.camera=co
co.location=(0,-14,0);co.rotation_euler=(math.pi/2,0,0)
sc.render.resolution_x=1024
sc.render.resolution_y=1024
sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'story-props.png')
folder=base_dir.parents[1]/'build/remodel'
folder.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'story-props.blend'))
bpy.ops.render.render(write_still=True)
