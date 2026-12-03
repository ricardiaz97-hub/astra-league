# circus tent for Mario's "Se Acabó el Circo" energy FX: drum walls, scalloped valance, peaked roof, pole and flag. Radius 1, ~2.1 tall, origin on the ground.
# run: blender -b --factory-startup --python tools/circus_tent_blender.py -- <out.glb> <preview.png>
import bpy, sys, math
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
PREV = sys.argv[sys.argv.index('--') + 2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
parts = []
def keep(): parts.append(bpy.context.active_object)
# walls: open drum
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=1, depth=0.9, location=(0, 0, 0.45), end_fill_type='NOTHING'); keep()
# roof: a cone that overhangs the walls, slightly concave by a second, steeper cone on top
bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1.12, radius2=0.35, depth=0.55, location=(0, 0, 1.17), end_fill_type='NOTHING'); keep()
bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.36, radius2=0.0, depth=0.55, location=(0, 0, 1.72), end_fill_type='NOTHING'); keep()
# scalloped valance under the roof edge: little half-discs all around
for i in range(24):
    a = i / 24 * math.tau
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.16, segments=10, ring_count=6, location=(math.cos(a) * 1.1, math.sin(a) * 1.1, 0.88))
    o = bpy.context.active_object; o.scale = (1, 0.25, 0.7); o.rotation_euler = (0, 0, a + math.pi / 2); keep()
# pole and pennant
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.025, depth=0.5, location=(0, 0, 2.2)); keep()
bpy.ops.mesh.primitive_plane_add(size=0.3, location=(0.17, 0, 2.33)); o = bpy.context.active_object; o.scale = (1, 1, 0.5); o.rotation_euler = (math.pi / 2, 0, 0); keep()
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
tent = bpy.context.active_object; tent.name = 'circus_tent'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.shade_smooth()
# UVs: the game's energy shader scrolls noise over them
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15); bpy.ops.object.mode_set(mode='OBJECT')
d = tent.dimensions; print('DIMS', tuple(round(x, 3) for x in d), 'FACES', len(tent.data.polygons))
assert 2.0 < d.x < 2.5 and 2.2 < d.z < 2.7 and tent.data.uv_layers, 'tent looks wrong'
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (3.6, -4.2, 2.8); cam.rotation_euler = (Vector((0, 0, 1.1)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.25, 0.3, 0.4)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 512
sc.render.filepath = PREV; bpy.ops.render.render(write_still=True)
print('OK')
