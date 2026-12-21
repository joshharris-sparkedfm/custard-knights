"""Build the shared bakery cast. Run Blender 5.2 -b -P art/blender/bakery_cast.py"""
from pathlib import Path
base_dir=Path(__file__).resolve().parent
# Use the actual rig's three-tone materials, ink shells and modelling tools.
lib=(base_dir/'knight.py').read_text(encoding='utf8').split('# ------------------------------------------------------------------ the knight (')[0]
exec(compile(lib,'knight.py shared materials','exec'))
bpy.ops.import_scene.gltf(filepath=str(base_dir/'bakery-toque.glb'))
hat=next(o for o in bpy.context.selected_objects if o.type=='MESH')
hat.data.transform(hat.matrix_world)
hat.parent=None
hat.matrix_world.identity()
hat.hide_render=True
hat.hide_set(True)
for name,cols in {
 'rose':('#ff8fb1','#b04b73','#ffd8d8'),'honey':('#ffcb38','#b86a26','#fff0a8'),
 'mint':('#2ec4b6','#287989','#8cf2db'),'skin':('#f0ae78','#bd6955','#ffdc9f'),
 'brown':('#b47151','#7d443c','#efb078'),'peach':('#ffc896','#cc7856','#fff1c5'),
 'umber':('#633449','#372133','#9a5452'),'blush':('#f08075','#b44157','#ffbf8d')
}.items():
    PAL[name]=cols;M[name]=toon(name,name)
def actor(row,col,name,coat,skin):
    p=bpy.data.objects.new(f'{name} {col}',None);sc.collection.objects.link(p)
    # Bake four different poses. Project local vertical onto the image plane.
    p.location=((col-1.5)*3.5,0,(1-row)*3.5-1.39)
    p.rotation_euler=(math.radians(19),0,math.radians([6,-6,27,24][col]))
    lean=[0,-.035,.045,.055][col]
    stride=[0,0,.21,-.21][col]
    def ball(n,pos,dim,material,ol=.028):
        return sphere(n,pos,dim,M[material],parent=p,sub=0,outline=ol)
    for side in [-1,1]:
        ball('clog',(.21*side,-.10+side*stride,.119+max(0,side*stride)*.54),(.188,.235,.135),'leather')
    ball('coat',(0,0,.625+lean),(.53,.405,.533),coat)
    ball('bib',(0,-.334,.63+lean),(.34,.11,.377),'cream')
    ball('pin',(0,-.467,.84+lean),(.086,.038,.086),'gold',.014)
    for side in [-1,1]:
        ball('sleeve',(side*.462,-.02-side*stride,.79+lean),(.193,.205,.225),coat)
        ball('mitten',(side*.535,-.15-side*stride,.59+lean),(.155,.175,.166),skin)
    ball('hair',(0,.08,1.412+lean),(.623,.565,.565),'umber')
    ball('cheeks',(0,-.115,1.355+lean),(.576,.505,.518),skin)
    for side in [-1,1]:
        ball('ear',(side*.55,-.095,1.4+lean),(.106,.109,.133),skin,.019)
        ball('eye',(side*.192,-.592,1.441+lean),(.061,.037,.093),'pupil',0)
        ball('spark',(side*.192-.016,-.626,1.481+lean),(.021,.014,.026),'cream',0)
        ball('cheek',(side*.324,-.53,1.324+lean),(.075,.044,.039),'blush',0)
        if row==0:
            ball('curl',(side*.474,-.26,1.653+lean),(.158,.191,.212),'umber')
        if row==1:
            ball('whiskers',(side*.12,-.605,1.264+lean),(.167,.066,.089),'umber',.012)
        if row==2:
            ball('plait',(side*.532,.05,1.14+lean),(.14,.14,.205),'umber')
            ball('tie',(side*.555,.02,1.075+lean),(.143,.154,.067),coat,.012)
    ball('nose',(0,-.631,1.348+lean),(.084,.064,.064),skin,.012)
    ball('smile',(0,-.592,1.212+lean),(.081,.029,.029),'pupil',0)
    cyl('ribbon',(0,0,1.805+lean),.576,.172,M[coat],r2=.545,sub=0,parent=p,outline=.022)
    puff=bpy.data.objects.new('Toque',hat.data.copy());sc.collection.objects.link(puff)
    puff.scale=(2.44,2.44,[1.05,.88,.94][row])
    puff.location=(0,0,2.19+lean)
    puff.rotation_euler.y=[-.1,.07,.18][row]
    smooth=puff.modifiers.new('Soft pastry folds','SMOOTH')
    smooth.factor=.75;smooth.iterations=6
    finish(puff,M['cream'],sub=0,parent=p,outline=.019)
for row,profile in enumerate([('Mabel','rose','brown'),('Alf','honey','peach'),('Pip','mint','skin')]):
    for col in range(4):actor(row,col,*profile)
sun=bpy.data.lights.new('Bakery light','SUN');sun.energy=3.2;sun.use_shadow=False
so=bpy.data.objects.new('Key',sun);sc.collection.objects.link(so)
so.rotation_euler=Euler((math.radians(50),math.radians(-25),math.radians(-35)))
cam=bpy.data.cameras.new('Camera');cam.type='ORTHO';cam.ortho_scale=14
co=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(co);sc.camera=co
co.location=(0,-14,0);co.rotation_euler=(math.pi/2,0,0)
sc.render.resolution_x=1024;sc.render.resolution_y=768;sc.render.resolution_percentage=100
sc.render.filepath=str(base_dir.parents[1]/'game'/'bakery-cast.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base_dir.parents[1]/'build/remodel/bakery-cast.blend'))
bpy.ops.render.render(write_still=True)
