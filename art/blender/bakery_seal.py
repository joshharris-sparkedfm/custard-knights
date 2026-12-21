"""blender -b --factory-startup -P art/blender/bakery_seal.py"""
import bpy, math
from pathlib import Path
from mathutils import Vector
here = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(here/'bakery-seal.glb'))
scene = bpy.context.scene
gold = bpy.data.materials.new('Honey enamel')
gold.diffuse_color = (1, .50, .055, 1)
gold.metallic = .38
gold.use_nodes = True
bsdf = gold.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (1, .43, .036, 1)
bsdf.inputs["Roughness"].default_value = .37
bsdf.inputs["Metallic"].default_value = .62
for obj in scene.objects:
    if obj.type == 'MESH':
        obj.data.materials.clear()
        obj.data.materials.append(gold)
        for face in obj.data.polygons:
            face.use_smooth = True
def aim(obj):
    obj.rotation_euler = (-obj.location).to_track_quat('-Z','Y').to_euler()
for pos, power, size, color in [
        ((-1.5,-2.1,2.8),145,1.55,(1,.91,.76)),
        ((1.4,-1.8,-1),38,2,(.68,.58,1)),
        ((2,-.4,2),62,1.1,(1,.82,.55))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    light=bpy.context.object
    light.data.energy,light.data.size,light.data.color=power,size,color
    aim(light)
bpy.ops.object.camera_add(location=(0,-3,0))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=1.02
aim(cam)
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.resolution_percentage=100
scene.render.resolution_x=scene.render.resolution_y=384
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(here.parents[1]/'game'/'bakery-seal.png')
bpy.ops.render.render(write_still=True)

