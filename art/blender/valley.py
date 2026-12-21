"""Orthographic stage for the Custardia skyline, generated locally in Blender."""
from pathlib import Path
import random
base=Path(__file__).resolve().parent
lib=(base/'knight.py').read_text(encoding='utf8').split('# ------------------------------------------------------------------ the knight (')[0]
exec(compile(lib,'knight.py shared materials','exec'))
random.seed(41)
for name,colors in {
 'wall':('#b79183','#746081','#efd19c'),
 'roof':('#93506a','#513f6c','#d16e6c'),
 'slate':('#72618e','#504165','#af93be'),
 'field':('#648677','#494b68','#b5a975'),
 'far':('#957c91','#695c80','#c69186'),
 'pine':('#456467','#40405d','#839963')
}.items():
    PAL[name]=colors;M[name]=toon(name,name)
M['light']=flat('Candle',hexs('#ffd783'))
def block(x,y,z,w,d,h,m,b=.02,ol=0):
    obj=cube('block',(0,0,0),(w,d,h),M[m],bevel=b,sub=0,outline=ol)
    obj.location=(x,y,z)
    return obj
def spire(x,y,z,r,m):
    cyl('spire',(x,y,z+r*.78),r,r*1.65,M[m],r2=.024,verts=10,sub=0,outline=.015)
    cyl('gutter',(x,y,z),r,.055,M['slate'],sub=0,outline=.012)
def keep(x,y,z,r,h):
    cyl('tower',(x,y,z+h/2),r,h,M['wall'],sub=0,outline=.017,verts=12)
    for a in [-.83,0,.83]:
        block(x+r*.98*math.sin(a),y-r*.975*math.cos(a),z+h-.33,.046,.032,.095,'light',.018)
    for dz in [.14,.55]:
        cyl('ledge',(x,y,z+h-dz),r+.03,.069,M['wall'],sub=0,outline=.012)
    spire(x,y,z+h,r*1.25,'slate' if x>0 else 'roof')
    tip=z+h+r*2.06
    sphere('gold',(x,y,tip),(.054,.054,.054),M['gold'],sub=0,outline=.009)
    if h>1.35:
        block(x,y,tip+.15,.013,.013,.15,'leather')
        block(x+.137,y,tip+.257,.141,.016,.061,'roof')
for i in range(13):
    x=-6+i
    sphere('hill',(x,2,.32),(1.8,1,random.uniform(.82,1.73)),M['far'],outline=0,sub=0)
for x,r,h in [(-4.6,.27,.81),(-3.63,.34,1.11),(-2,.29,1.03),(-1.52,.21,1.48),(-.99,.38,1.75),(-.52,.24,1.13),(1.1,.23,1.08),(3.66,.3,1.34),(4,.18,.94)]:
    keep(x,0,.56,r,h)
for i in range(24):
    x=i*.445-5.1;z=random.uniform(.52,1.03)
    block(x,-.6,z-.35,.245,.27,.37,'wall',ol=.014)
    for side in [-1,1]:
        ob=block(x+side*.142,-.6,z+.14,.209,.33,.056,random.choice(['slate','roof']),ol=.011)
        ob.rotation_euler.y=side*.69
    block(x+.12,-.9,z-.13,.036,.014,.066,'light')
    block(x-.13,-.9,z-.13,.036,.014,.066,'light')
for i in range(20):
    x=i*.58-5.5
    sphere('meadow',(x,-1.6,.12),(.89,.7,random.uniform(.43,.75)),M['field'],sub=0,outline=.011)
    if i%4!=0:
        for j in range(2):
            cyl('fir',(x,-2,.7+.20*j),.213-j*.04,.7,M['pine'],r2=.01,verts=8,sub=0,outline=.011)
sun=bpy.data.lights.new('Sun','SUN');sun.energy=3.2;sun.use_shadow=False
so=bpy.data.objects.new('Key',sun);sc.collection.objects.link(so)
so.rotation_euler=Euler((math.radians(50),math.radians(-25),math.radians(-35)))
cam=bpy.data.cameras.new('Cam');cam.type='ORTHO';cam.ortho_scale=10
co=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(co);sc.camera=co
co.location=(0,-14,1.8);co.rotation_euler=(math.pi/2,0,0)
sc.render.resolution_x=2000;sc.render.resolution_y=720;sc.render.resolution_percentage=100
sc.render.filepath=str(base.parents[1]/'game'/'custardia-valley.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base.parents[1]/'build/remodel/custardia-valley.blend'))
bpy.ops.render.render(write_still=True)
