"""Bran's Rice Pudding sentries. Brass gallery rail at the service crossing."""
from pathlib import Path
src=Path(__file__).with_name('vespers.py').read_text()
exec(compile(src[:src.index('for i in range(-6,9)')],'vespers.py','exec'))
sc.cycles.samples=15;sc.render.film_transparent=True
sc.render.resolution_x=720;sc.render.resolution_y=288
sc.render.threads=7
blue=mat('Millers enamel','196077',.35,.31)
silk=mat('Sapphire silk','217d95',.14,.51)
box(0,0,.12,4.46,.845,.236,oak,.065)
box(0,0,.23,4.46,.805,.085,brass,.032)
for i in range(-6,7):
 x=i*.333
 cyl(x,0,.59,.054,.82,gold,16)
 cyl(x,0,.321,.09,.156,brass)
 ball(x,0,.719,.078,.078,.092,brass)
for s in [-1,1]:
 x=2.05*s
 box(x,0,.582,.372,.496,.92,blue,.065)
 for z in [.343,.91,1.093]:box(x,0,z,.409,.51,.093,brass,.027)
 cyl(x,0,1.228,.116,.262,gold)
 ball(x,0,1.382,.178,.178,.158,honey)
box(0,0,1.019,4.36,.276,.125,wood,.052)
box(0,-.078,1.095,4.36,.207,.057,gold)
box(0,-.19,.64,.93,.127,.92,blue,.036)
for s in [-1,1]:
 box(.426*s,-.257,.64,.048,.046,.903,gold)
 for i in range(3):
  ball(.099*s,-.279,.439+.148*i,.061,.057,.128,cream).rotation_euler.y=-.72*s
ball(0,-.278,.888,.062,.059,.108,cream)
area(-4,-6,6,(0,0,.7),4,1222,(1,.72,.46))
area(4,2,6,(0,0,1),4,878,(.49,.73,1))
bpy.ops.object.camera_add(location=(0,-10,4.8))
cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=4.78
cam.rotation_euler=(Vector((0,0,.742))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out/'watch-box.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Watch Box.blend'))
bpy.ops.render.render(write_still=True)
