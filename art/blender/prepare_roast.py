import bpy,bmesh,math,colorsys,sys
from mathutils import Vector
from collections import Counter
# Give the folder that holds the original Meshy download as the last argument.
out=sys.argv[-1].replace('\\','/').rstrip('/')+'/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=out+'sunday-roast.glb')
o=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
me=o.data
img=[i for i in bpy.data.images if i.size[0]>0][0];W,H=img.size;px=list(img.pixels)
uv=me.uv_layers[0].data
def sample(u,v):
    x=int(u%1*W)%W;y=int(v%1*H)%H;i=(y*W+x)*4;return px[i:i+3]
# weld to find loose parts
key={};rep=[]
for v in me.vertices:
    k=tuple(round(c,5) for c in v.co);rep.append(key.setdefault(k,len(key)))
par=list(range(len(key)))
def find(a):
    while par[a]!=a:par[a]=par[par[a]];a=par[a]
    return a
for p in me.polygons:
    vs=[rep[i] for i in p.vertices]
    for a in vs[1:]:par[find(a)]=find(vs[0])
comp={}
for p in me.polygons:comp.setdefault(find(rep[p.vertices[0]]),[]).append(p.index)
PAL={'roast':(.90,.50,.13),'crisp':(.50,.20,.07),'spud':(.93,.72,.30),'herb':(.24,.42,.15),'sage':(.66,.60,.25),'linen':(1,.97,.91),'gold':(.95,.58,.14),'cream':(1,.9,.68),'twine':(.85,.66,.45),'eyew':(1,1,1),'pupil':(.06,.01,.1)}
names=list(PAL);mats=[]
me.materials.clear()
for n in names:
    m=bpy.data.materials.new(n);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*[c**2.2 for c in PAL[n]],1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.45;me.materials.append(m)
stats=Counter();kinds={}
for root,faces in comp.items():
    cs=[me.polygons[f].center for f in faces];lo=Vector([min(c[i] for c in cs) for i in range(3)]);hi=Vector([max(c[i] for c in cs) for i in range(3)])
    if len(faces)>2000:kind='main'
    elif len(faces)>700:kind='hat'
    elif len(faces)>500:kind='spud'
    elif len(faces)>400:kind='wing'
    elif len(faces)>200:kind='frill'
    elif lo.z>.3:kind='sprig'
    elif hi.z<-.1:kind='knot'
    else:kind='mouth'
    for f in faces:
        p=me.polygons[f];us=[uv[l].uv for l in p.loop_indices];c=[0,0,0]
        for w in [(1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)]:
            s=sample(sum(a*q[0] for a,q in zip(w,us)),sum(a*q[1] for a,q in zip(w,us)))
            for k in range(3):c[k]+=s[k]/4
        h,s,v=colorsys.rgb_to_hsv(*c);h*=360;P=p.center
        if kind=='sprig':m='herb'
        elif kind=='frill':m='linen'
        elif kind=='knot':m='twine'
        elif kind=='hat':m='gold' if s>.33 and v>.35 and 20<h<60 else 'linen'
        elif kind=='spud':m='twine' if (h<38 and s<.62) else 'spud'
        elif kind=='wing':m='crisp' if (h<24 or v<.62) else 'roast'
        elif kind=='mouth':m='herb' if (h>72 and v<.6) else 'cream' if s<.4 and v>.7 else 'sage'
        else:
            front=P.y<-.1
            if front and P.z>-.02 and s<.2 and v>.5:m='eyew'
            elif front and -.02<P.z<.1 and v<.3:m='pupil'
            elif front and -.1<P.z<.02 and h>44:m='sage' if h<75 else 'herb'
            elif P.z<-.36:m='crisp' if (s>.72 and v<.75) else 'cream'
            elif s<.62 and v>.6 and h<45 and -.22<P.z<0 and s>.2:m='twine'
            elif (h<23 and v<.72 and s>.55) or v<.5:m='crisp'
            else:m='roast'
        if kind=='main' and P.y<-.1:
            ax=abs(P.x)
            if -.075<P.z<.02 and ax<.135 and m in('crisp','cream','twine'):m='sage'
            elif m=='crisp' and P.z>-.02:m='roast'
        p.material_index=names.index(m);kinds[f]=kind
        p.use_smooth=True
edges={}
for p in me.polygons:
    for a,b in p.edge_keys:edges.setdefault(tuple(sorted((rep[a],rep[b]))),[]).append(p.index)
def grow(kind,mat,need=2,limit=None):
    i=names.index(mat);hit=[]
    for p in me.polygons:
        if kinds[p.index]!=kind or p.material_index==i or (limit and not limit(p.center)):continue
        n=sum(1 for a,b in p.edge_keys if any(q!=p.index and me.polygons[q].material_index==i for q in edges[tuple(sorted((rep[a],rep[b])))]))
        if n>=need:hit.append(p)
    for p in hit:p.material_index=i
grow('hat','gold');grow('main','twine',2,lambda c:-.2<c.z<0);grow('main','twine',2,lambda c:-.2<c.z<0);grow('spud','twine')
grow('main','eyew',2,lambda c:c.y<-.1)
for p in me.polygons:stats[(kinds[p.index],names[p.material_index])]+=1
for k in sorted(stats):print('ST',k,stats[k])
attr=me.attributes.new('_JOINT','FLOAT','POINT')
# 0 body, 1 left leg, 2 right leg, 3 left wing, 4 right wing, 5 gravy boat, 6 rosemary
owner={'hat':5,'sprig':6}
for p in me.polygons:
    k=kinds[p.index]
    for i in p.vertices:
        v=me.vertices[i].co;side=v.x>0
        if k in('hat','sprig'):j=owner[k]
        elif k=='wing':j=4 if side else 3
        elif k=='frill':j=2 if side else 1
        elif k=='main' and v.z<-.02 and ((v.x/.216)**2+(v.y/.232)**2+(v.z/.25)**2>1.03 or v.z<-.255) and abs(v.x)>.055:j=2 if side else 1
        else:j=0
        attr.data[i].value=j
def blob(name,pos,size,mat,joint=0,seg=10,ring=6):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=ring,location=pos);b=bpy.context.object;b.scale=size;bpy.ops.object.transform_apply(location=True,scale=True,rotation=True)
    b.name=name;b.data.materials.append(bpy.data.materials[mat]);a=b.data.attributes.new('_JOINT','FLOAT','POINT')
    for x in a.data:x.value=joint
    for p in b.data.polygons:p.use_smooth=True
    return b
def front(x,z):
    hit,loc,n,i=o.ray_cast(Vector((x,-1,z)),Vector((0,1,0)));return loc.y if hit else -.18
new=[]
for s in(-1,1):
    x=s*.069;z=.047;y=front(x,z)
    new.append(blob('eye',(x,y+.012,z),(.047,.028,.045),'eyew',0,16,10))
    new.append(blob('pupil',(x-s*.009,y-.0135,z-.004),(.0185,.007,.0195),'pupil',0,12,6))
    new.append(blob('glint',(x-s*.009-.006,y-.0205,z+.006),(.006,.003,.006),'eyew',0,8,4))
# Two crusty chunks a side. The frown has to survive at a hundred pixels.
for s in(-1,1):
    for ax,z,L,T,tilt in((.098,.127,.034,.0175,.30),(.056,.100,.042,.0205,.56)):
        x=s*ax;y=front(x,z)
        b=blob('brow',(0,0,0),(L,.019,T),'crisp',0,10,6)
        b.rotation_euler=(0,-s*tilt,0);b.location=(x,y-.004,z);bpy.context.view_layer.update()
        bpy.ops.object.select_all(action='DESELECT');b.select_set(True);bpy.context.view_layer.objects.active=b;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);new.append(b)
import random;random.seed(7)
for i in range(17):
    t=(i+.5)/17*2-1;x=t*.108;z=-.012-.034*abs(t)**1.6+(.009 if i%2 else -.013)
    new.append(blob('stuffing',(x,front(x,z)-.001,z),(.0155,.013,.0135),('sage','sage','cream','herb','sage')[i%5],0,7,5))
for b in new:b.select_set(True)
o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.join()
print('TRIS',sum(len(p.vertices)-2 for p in me.polygons))
while me.uv_layers:me.uv_layers.remove(me.uv_layers[0])
bpy.ops.wm.save_as_mainfile(filepath=out+'prep.blend')
o.name='SundayRoast'
bpy.ops.export_scene.gltf(filepath=out+'sunday-roast-game.glb',use_selection=True,export_attributes=True,export_image_format='NONE',export_yup=True)
sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.view_settings.view_transform='Standard'
sc.render.resolution_x=sc.render.resolution_y=700
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.7,.7,.75,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));sun.data.energy=2.2;sun.rotation_euler=(.8,.2,.5);sc.collection.objects.link(sun)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.05
for n,az,el in [('p_front',-90,5),('p_quarter',-50,38),('p_back',90,20)]:
    a=math.radians(az);e=math.radians(el);d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)));cam.location=d*6;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();sc.render.filepath=out+n+'.png';bpy.ops.render.render(write_still=True)
cam.data.ortho_scale=.42;d=Vector((0,-1,.05));cam.location=Vector((0,0,.03))+d*6;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();sc.render.filepath=out+'p_face.png';bpy.ops.render.render(write_still=True)
