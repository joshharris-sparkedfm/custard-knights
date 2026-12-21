"""The eight miniatures on the hall tables. Reuse the marshal's materials.
blender -b -t 6 -P art/blender/doorways.py
ffmpeg -i build/chapel/doorways.png -c:v libwebp -quality 96 game/doorways.webp
"""
from pathlib import Path
src=Path(__file__).with_name('war_table.py').read_text(encoding='utf8')
exec(compile(src[:src.index('for i in range(8):')],'war_table.py','exec'))
sc.render.resolution_x=1536
sc.render.resolution_y=768
sc.render.threads=6
sc.cycles.samples=24
sc.world.color=(.22,.20,.28)
def badge(x,y,z,r,col):
 for shift,size,m in [(0,1,brass),(-.054,.974,gold),(-.112,.85,col)]:
  ball(x,y+shift,z,r*size,.112,r*size,m)
 crest(x,y-.23,z,r*1.14)
# A real cup, with the handles attached to the bowl below the lip.
x=-6
for i in [-1,1]:
 ring(x+i*.946,0,.435,.52,.114,gold,True)
 ball(x+i*1.444,0,.694,.129,.129,.129,honey)
cyl(x,0,-1.33,.886,.304,oak)
cyl(x,0,-1.175,.881,.085,gold)
cyl(x,0,-1.061,.706,.176,red)
box(x,-.869,-1.304,.885,.076,.228,gold,.029)
cyl(x,0,-.755,.24,.739,gold)
ball(x,0,-.858,.342,.342,.209,honey)
ball(x,0,.449,.975,.975,1.035,gold)
cyl(x,0,.728,.978,.596,gold)
ring(x,0,1,.953,.095,honey)
ball(x,0,1.04,.945,.945,.244,honey)
ball(x,0,1.215,.531,.531,.184,honey)
ball(x+.092,0,1.425,.199,.199,.212,jam)
badge(x,-.94,.517,.405,red)
# A pair of champions at a shared table.
for side,m in [(-1,lapis),(1,red)]:
 x,y,z=-2+side*.64,.18*side,.22*side
 sword(x,y+.49,z,-side*.657)
 badge(x,y-.085,z-.294,.863,m)
# A sealed invitation with a quill, read in silhouette.
x=2
box(x,0,-.16,2.714,.49,1.95,wood,.14)
box(x,-.128,-.12,2.71,.377,1.956,cream,.097)
for side in [-1,1]:
 rod(x+side*.622,-.353,.214,side*.92,1.596,.106,gold)
 rod(x+side*.915,-.348,-.703,-side*.942,.958,.073,brass)
badge(x,-.399,-.329,.458,red)
rod(x+.755,-.455,.733,.79,1.96,.078,gold)
for i in range(12):
 u=i/11
 for d in [-1,1]:
  length=.373*sin(u*pi)**.48+.063
  rod(x+.42+u*.98+.14*d,-.455,.41+u*.98-.14*d,.79+1.36*d,length,.145,lapis if d==1 else jade)
# A small fortress and garnet standard for arena customisation.
x=6
box(x,0,-.68,2.43,1.04,1.4,stone,.092)
box(x,-.513,-.81,.622,.2,.994,ink,.094)
box(x,0,.036,2.67,1.218,.15,gold,.032)
for side in [-1,1]:tower(x+1.016*side,0,-1.354,.88)
cyl(x,0,.399,.67,.75,stone)
cyl(x,0,.784,.74,.146,gold)
for j in [-1,0,1]:box(x+j*.447,-.48,.951,.255,.312,.39,cream,.023)
box(x,-.73,.329,.44,.075,.645,red,.018)
crest(x,-.807,.45,.29)
# Reserve the top row for play modes, the lower one for the doorway signs.
for ob in list(sc.objects):ob.location.z+=2.077
# Story. Red leather binding, clasp, bookmark, thick bevelled pages.
x,z=-6,-2.077
box(x,.32,z,2.43,.201,3.035,brass,.1)
box(x,.04,z,2.35,.545,2.94,cream,.088)
box(x,-.289,z,2.492,.155,3.06,red,.087)
box(x-.985,-.357,z,.22,.18,3.029,oak,.046)
for side in [-1,1]:
 for j in [-1,1]:
  box(x+side*1.07,-.406,z+j*1.361,.31,.088,.224,gold,.045)
 box(x+.1,-.378,z+side*1.11,1.78,.082,.072,honey)
box(x+.54,-.116,z-1.512,.319,.06,.55,lapis)
badge(x+.085,-.391,z,.666,lapis)
box(x+1.157,-.386,z,.361,.253,.49,brass,.066)
# Films. A twin spool magic lantern with an illuminated lens.
x=-2
box(x-.189,0,z-.334,2.222,1.264,1.552,lapis,.235)
for j in [-1,1]:
 box(x-.209,0,z-.334+j*.694,2.264,1.289,.144,brass,.057)
 box(x-.209+j*.607,0,z-1.196,.355,.83,.221,ink,.042)
 for ax in [0,.17]:
  reel=cyl(x-.246+j*.697,-ax,z+.943,.645,.169,gold if ax else ink)
  reel.rotation_euler.x=pi/2
 for i in range(5):
  a=2*pi*i/5
  ball(x-.246+j*.697+.373*sin(a),-.28,z+.943+.373*cos(a),.147,.035,.147,oak)
cyl(x+1.137,0,z-.276,.391,.575,ink).rotation_euler.y=pi/2
cyl(x+1.5,0,z-.276,.66,.272,gold).rotation_euler.y=pi/2
ball(x+1.657,0,z-.276,.13,.58,.56,amber)
badge(x-.25,-.643,z-.28,.412,red)
# The same standards and swords used on the war table.
pennon(1.127,.34,z-.042,red)
pennon(2.1,-.35,z-.185,lapis)
for j in [-1,1]:sword(6,.28*j,z,j*.785)
area(-4,-7,7,(0,0,0),8,1400,(1,.72,.42))
area(4,-6,1,(0,0,0),6,980,(.67,.8,1))
area(5,2,6,(0,0,0),6,1750,(1,.48,.16))
bpy.ops.object.camera_add(location=(0,-16,4.5))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=16
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'doorways.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Doorways.blend'))
bpy.ops.render.render(write_still=True)
