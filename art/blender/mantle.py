"""House keeps and festival stands. Run with field.py -- tour-mantle."""
def sculpt(name,x,y,z,w,stone,colour):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(base/(name+'.glb')))
 obj=next(o for o in bpy.context.selected_objects if o.type=='MESH')
 obj.data.transform(obj.matrix_world)
 obj.parent=None;obj.matrix_world.identity()
 verts=obj.data.vertices
 lo=Vector(tuple(min(v.co[k] for v in verts) for k in range(3)))
 hi=Vector(tuple(max(v.co[k] for v in verts) for k in range(3)))
 for v in verts:v.co=(v.co-Vector(((lo.x+hi.x)*.5,(lo.y+hi.y)*.5,lo.z)))*w/(100*(hi.x-lo.x))
 obj.rotation_mode='XYZ';obj.rotation_euler=(0,0,0);obj.scale=(1,1,1);obj.location=point(x,y,z)
 obj.data.update();obj.data.materials.clear()
 for m in (stone,colour,'leather','brass','lamp','gold'):obj.data.materials.append(mat[m])
 peak=max(v.co.z for v in verts)
 for face in obj.data.polygons:
  a,b,h=face.center;a=abs(a)*100/w;h/=peak
  face.material_index=(3 if h>.86 else 5) if name=='supper-bell' else 1 if h>.69 and a>.165 else 3 if .61<h<.68 else 2 if a<.18 and h<.51 else 0
 return peak*100

def city():
 sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
 for j,(cloth,roof,stone,edge) in enumerate([('wine','berry','sand','peach'),('teal','nightblue','stone','icecap'),('pink','violet','clay','linen')]):
  x=213+427*j;y=233
  for material,z,w,d in [('deep',0,365,172),('brass',7,361,166),(stone,14,354,159)]:
   slab(material,x,y,z,w,d,10,5)
  for i in range(5):
   slab('bronze' if i==0 else edge,x,y+60+i*10,19-i*4,146+i*9,14,6,1)
   slab(cloth,x,y+60+i*10,23-i*4,86,12,3)
  for side in [-1,1]:
   u=x+side*151
   for m,z,r,h in [('iron',52,40,77),('gold',93,42,6),(stone,115,37,40),('bronze',140,42,7)]:drum(m,u,y,z,r,h)
   for a in range(6):
    angle=a*pi/3
    drum('lamp',u+32*sin(angle),y+24*cos(angle),109,5,23)
   geom(roof,'cap',u,y,191,93,93,100)
   ball('brass',u,y,245,13,13,15)
   slab(cloth,u,y+32,63,33,4,67)
   slab('gold',u,y+35,62,15,3,15,1)
   lantern(x+side*108,y+66,19,.92)
  top=sculpt('guild-gate',x,y+4,20,253,stone,roof)
  print('Gate height',top)
  for side in (-1,1):
   slab('oak',x+side*37,y+68,93,8,9,149)
   for h in (35,142,166):slab('brass',x+side*37,y+68,h,12,13,6)
  slab('brass',x,y+68,167,84,12,8)
  drum('bronze',x,y+68,147,3,36)
  sculpt('supper-bell',x,y+68,77,49,'bronze','gold')
  light(x,y+89,83,22,(1,.51,.18))
  # A gallery of shaded windows, hand-painted timber and warm brass.
  v=462+145*j
  for k in range(8):
   u=80+160*k
   slab('oak',u,v,57,160,51,106)
   for f in (-1,0,1):
    a=u+f*46
    slab('deep',a,v+26,56,38,3,60)
    slab('lamp',a,v+29,59,30,3,43)
    slab('oak',a,v+31,59,4,3,44)
    slab('bronze',a,v+31,57,32,3,4)
   for h in [9,90]:slab('wood',u,v+34,h,160,13,12)
   for f in range(8):
    geom(roof if k%2 else cloth,'box',u-70+f*20,v+10,113,20,90,10,1,.41)
   slab('gold',u,v+42,96,160,7,5)
   for dy in (0,18):
    slab('bronze',u,v+dy,126-dy*.53,160,4,5)
   if k%2:
    slab('brick',u+44,v,142,18,16,36)
    slab('bronze',u+44,v,157,24,22,6)
    slab('deep',u+44,v,161,14,12,3)
   else:
    slab('wood',u,v+22,120,40,16,40)
    slab('lamp',u,v+32,121,26,3,19)
    slab('bronze',u,v+35,121,4,3,22)
    geom('jade','cap',u,v+22,149,71,60,25)
    ball('gold',u,v+22,165,7,7,9)
   for f in [-1,1]:slab('oak',u+f*73,v+34,50,9,10,92)
   if k%2==0:
    for f in range(5):
     a=u-44+f*22
     slab(cloth if f%2==0 else 'cream',a,v+43,87,22,13,18,3)
   else:
    slab(cloth,u,v+43,63,38,5,65)
    drum('brass',u,v+49,64,11,10)
   lantern(u-63,v+39,13,.68)
  print('Gallery',v)
