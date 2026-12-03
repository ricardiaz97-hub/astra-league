# chibi capybara for the Capi FX: one smooth mesh (metaballs -> mesh), grey so the game tints it. Facing -Y in Blender = +Z forward in glTF.
import bpy, sys, math
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
PREV = sys.argv[sys.argv.index('--') + 2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

parts = []
def ball(co, r, sx=1, sy=1, sz=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=co, segments=32, ring_count=16)
    o = bpy.context.active_object; o.scale = (sx, sy, sz); parts.append(o)
# body: a fat loaf (capybaras are barrels on legs)
ball((0, 0.1, 0.5), 0.5, 0.95, 1.3, 0.85)
# head: boxy, big for chibi, at the front (-Y)
ball((0, -0.55, 0.72), 0.4, 0.95, 1.05, 0.9)
# snout: the blunt square nose
ball((0, -0.88, 0.62), 0.27, 1.0, 0.8, 0.8)
# ears
for x in (-0.22, 0.22): ball((x, -0.45, 1.06), 0.09, 1.0, 0.6, 1.0)
# stubby legs
for x in (-0.24, 0.24):
    for y in (-0.3, 0.5): ball((x, y, 0.14), 0.16, 1.0, 1.0, 1.3)
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
body = bpy.context.active_object; body.name = 'capybara'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
r = body.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.025
sm = body.modifiers.new('s', 'SMOOTH'); sm.factor = 0.8; sm.iterations = 6
bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
dc = body.modifiers.new('d', 'DECIMATE'); dc.ratio = 0.15; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth()
# UVs: the game's energy shader scrolls noise over them
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15); bpy.ops.object.mode_set(mode='OBJECT')

def mat(name, col):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = 0.8
    return m
body.data.materials.append(mat('fur', (0.62, 0.62, 0.62)))
# eyes: small dark beads, sleepy capybara look (separate dark material, so the tint keeps them dark)
dark = mat('eye', (0.03, 0.03, 0.03))
for x in (-0.2, 0.2):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.055, location=(x, -0.86, 0.86), segments=16, ring_count=8)
    e = bpy.context.active_object; e.scale = (1, 0.6, 0.8); e.data.materials.append(dark)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(0, -1.1, 0.68), segments=16, ring_count=8)
n = bpy.context.active_object; n.scale = (1.4, 0.6, 0.8); n.data.materials.append(dark)
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = body; bpy.ops.object.join()
body = bpy.context.active_object
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
dims = body.dimensions; print('DIMS', tuple(round(d, 3) for d in dims), 'FACES', len(body.data.polygons))
assert len(body.data.polygons) > 200 and dims.y > dims.x and body.data.uv_layers, 'capybara mesh looks wrong'

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True)

# preview render, three-quarter view
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (2.6, -3.0, 1.9); cam.rotation_euler = (Vector((0, -0.3, 0.45)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4; sun.rotation_euler = (0.8, 0.2, 0.6); sc.collection.objects.link(sun)
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.25, 0.3, 0.4)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 512
sc.render.filepath = PREV; bpy.ops.render.render(write_still=True)
print('OK')
