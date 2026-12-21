"""Render a new reverse angle on the bakery step with the original hooded rig."""
from pathlib import Path
from math import sin,cos,pi
base_dir=Path(__file__).resolve().parent
script=(base_dir/'seventh_film.py').read_text('utf-8-sig')
exec(script[:script.index("actor(0,'The Golden Spoon'")])
skin.location=(1.13,.13,1.14)
skin.rotation_euler=(0,-.1,-.62)
skin.scale=(.92,)*3
for hand in hands:
 hand.location.z=-.23
 hand.location.y=-.69
actor(0,'The doorstep',0)
p.location=(0,0,0)
for key,cols in {
 'berry':('#ad465c','#71294b','#f37a63'),'slate':('#544666','#302341','#84729a'),
 'dusk':('#58457e','#30244e','#84739b'),'honey':('#ffcf82','#ef8e47','#fff1c2'),
 'porch':('#cb8060','#945461','#efb672'),'oak':('#814144','#4b2a43','#a85747'),
 'teal':('#338081','#295265','#8ed2b0')}.items():
 PAL[key]=cols;M[key]=toon(key,key)
block((0,5,1),(10,.25,6),'dusk')
for i in range(16):
 x=i*.38-1
 block((x,3.82,.15),(.184,.16,.65+.12*sin(i*2)),'slate')
for x in [1.3,2.88,4.3]:
 ring((x,3.5,1.03),.34,2,'slate')
 ring((x,3.5,2.38),.48,.91,'teal',.018)
 ring((x,3.5,2.03),.475,.083,'gold')
 block((x,3.13,1.49),(.069,.034,.16),'honey')
for i in range(28):
 x=1.6+2.6*sin(i*122.44);z=2.48+1.48*cos(i*4.9)
 if z>2:bead((x,4.1,z),(.016,)*3,'cream',0)
block((-2.66,2,1.6),(2.85,.26,2.68),'berry')
for x in [-3.8,-1.56]:
 for r,y,m in [(1.02,1.66,'oak'),(.912,1.56,'gold'),(.854,1.44,'honey')]:
  ring((x,y,2.31),r,.17,m,side=True)
  block((x,y,1),(r,.094,1.31),m)
 block((x,1.28,1.70),(.041,.04,1.48),'oak')
 for z in [.68,1.6,2.51]:block((x,1.26,z),(.849,.05,.036),'oak')
for x in [-2.7,-.42]:
 block((x,1.19,1.52),(.196,.241,2.02),'oak')
 for z in [.37,2.79]:block((x,1.176,z),(.239,.26,.102),'gold')
for j in range(4):
 block((0,1.37-j*1.02,-.185),(5,.50,.176),'porch' if j%2 else 'wood')
for x in [-2.82,2.97]:
 for z,r,h,m in [(0,.37,.12,'slate'),(.12,.29,.12,'gold'),(.55,.246,.78,'honey'),(.96,.32,.095,'gold')]:ring((x,-.73,z),r,h,m)
 ring((x,-.73,1.16),.389,.33,'berry',.05)
 for k in range(4):ring((x+.27*cos(.785+k*pi/2),-.73+.27*sin(.785+k*pi/2),.55),.024,.8,'slate',ol=.01)
ring((-.85,-.62,.08),.94,.112,'berry')
ring((-.85,-.62,.153),.88,.064,'cream')
block((-1.46,-1.329,.098),(.067,.077,.048),'gold')
# Half roll resting against the thief's near mitten
actor(0,'The last half',0)
p.location=(.05,-.92,.89)
p.rotation_euler=(.18,.12,.48)
loaf=bead((0,0,0),(.591,.474,.407),'bread')
for v in loaf.data.vertices:v.co.x=max(-.18,v.co.x)
bead((-.108,-.014,.001),(.042,.445,.385),'cream',.012)
for i in [0,.176,.34]:bead((i,-.031,.393-i*i*.66),(.039,.214,.024),'cream',0)
for i in range(6):bead((-.15,-.23*cos(i),.265*sin(i*2)),(.011,.036,.034),'bread',0)
exec(src[src.index('sun=bpy'):src.index('sc.render.resolution_x')])
co.location=(0,-14,4.60);co.rotation_euler=(pi/2-.225,0,0)
cam.ortho_scale=6.8
sc.render.resolution_x=1536;sc.render.resolution_y=864;sc.render.resolution_percentage=100
sc.eevee.taa_render_samples=24
out=base_dir.parents[1]/'build/lantern'
out.mkdir(exist_ok=True,parents=True)
sc.render.filepath=str(out/'return.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'return.blend'))
bpy.ops.render.render(write_still=True)
