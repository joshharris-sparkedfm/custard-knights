"""The Sunday Roast. A dinner that has come back for the oven.
Shape by Meshy, faces, joints and materials by prepare_roast.py. Faces local -Y,
stands on the floor at its two knuckles. Each vertex carries its own joint, so
the thighs stretch from the hip instead of opening a gap."""
for name,colour in {'roast':(.90,.50,.13),'crisp':(.50,.20,.07),'spud':(.93,.72,.30),'herb':(.24,.42,.15),'sage':(.66,.60,.25),'twine':(.85,.66,.45)}.items():
 M[name]=flat(name,colour)
# body, left leg, right leg, left wing, right wing, gravy boat, rosemary
ROAST_LINKS=[10,11,12,13,14,17,18]
def sunday_roast():
 bpy.ops.import_scene.gltf(filepath=str(base/'sunday-roast.glb'))
 ob=next(o for o in bpy.context.selected_objects if o.type=='MESH')
 bpy.context.view_layer.objects.active=ob
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 me=ob.data
 for i,m in enumerate(me.materials):me.materials[i]=M[m.name.split('.')[0]]
 floor=min(v.co.z for v in me.vertices)
 for v in me.vertices:v.co=Vector((v.co.x,v.co.y,v.co.z-floor))*2.9
 source=next(me.attributes[k] for k in ('joint','_JOINT','_joint') if k in me.attributes)
 links=me.attributes.new('link','INT','POINT')
 for i,v in enumerate(source.data):links.data[i].value=ROAST_LINKS[round(v.value)]
group('sundayRoast',sunday_roast)
