# puffy heart for Stef's energy FX (Corazoncito, Te Quiero Mucho drones): two lobes + a point, fused by voxel remesh. ~1 m tall, centred on the origin.
# run: blender -b --factory-startup --python tools/heart_blender.py -- <out.glb> <preview.png>
import bpy, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
PREV = sys.argv[sys.argv.index('--') + 2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
# outline: the classic parametric heart, as a filled curve that is extruded and bevelled into a puffy shape
import math
cu = bpy.data.curves.new('heart', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
sp = cu.splines.new('POLY'); N = 72; sp.points.add(N - 1)
for i in range(N):
    t = i / N * math.tau
    x = 16 * math.sin(t) ** 3; y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
    sp.points[i].co = (x / 34, y / 34, 0, 1)
sp.use_cyclic_u = True
# no bevel: it spikes at the two cusps; thickness here, then remesh + smooth round the edges into a pillow
cu.extrude = 0.12
h = bpy.data.objects.new('heart', cu); sc.collection.objects.link(h)
bpy.context.view_layer.objects.active = h; h.select_set(True)
h.rotation_euler = (math.pi / 2, 0, 0)
bpy.ops.object.convert(target='MESH'); h = bpy.context.active_object
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
r = h.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.015
sm = h.modifiers.new('s', 'SMOOTH'); sm.factor = 1.0; sm.iterations = 18
bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
dc = h.modifiers.new('d', 'DECIMATE'); dc.ratio = 0.25; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth()
# UVs: the game's energy shader scrolls noise over them
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15); bpy.ops.object.mode_set(mode='OBJECT')
# centre the bounding box on the origin so it spins in place
c = sum((Vector(b) for b in h.bound_box), Vector()) / 8; h.data.transform(__import__('mathutils').Matrix.Translation(-c))
d = h.dimensions; print('DIMS', tuple(round(x, 3) for x in d), 'FACES', len(h.data.polygons))
assert 0.9 < d.x < 1.4 and 0.8 < d.z < 1.2 and d.y < 0.4 and h.data.uv_layers, 'heart looks wrong'
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (1.2, -2.6, 0.6); cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.25, 0.3, 0.4)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 384
sc.render.filepath = PREV; bpy.ops.render.render(write_still=True)
print('OK')
