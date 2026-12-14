"""Build the 3D pizza in Blender from the restaurant's photo layers (made by source/photo3d.py).
Run:  blender -b -P pizza_build.py -- <photos dir> <out dir>      (or: python pizza_build.py ... with the bpy module)
Writes <out>/pizza.glb (geometry, UVs, baked ambient occlusion in vertex colours), <out>/pizza.blend and preview renders.
The photos stay out of the .glb: the page already carries them, and the materials are matched by name.

Layers, Blender units (pizza radius 1 = about 15 cm):
  dough   real crust shape from the photo's height map, with a floury underside and a rim wall (solidified)
  cheese  a thin melted sheet with its own thickness
  rocket  every leaf cut out of the photo as real geometry (no transparency tricks), lifted on the heap
  parm    every parmesan shaving as its own little solid piece, tilted and lifted
  tom1-7  cherry tomatoes, real spheres wearing their own photo
"""
import os, sys, re, math
import numpy as np
import bpy
from PIL import Image
from scipy import ndimage as nd

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
PH, OUT = argv[0], argv[1]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)

def img(name, mode='RGBA'):
    return np.asarray(Image.open(os.path.join(PH, name)).convert(mode)).astype(np.float32) / 255

def sampler(arr):
    """bilinear lookup of an image (row 0 = top) at Blender x, y in [-1, 1]"""
    H, W = arr.shape[:2]
    def f(x, y):
        r = (1 - (np.asarray(y) + 1) / 2) * (H - 1); c = (np.asarray(x) + 1) / 2 * (W - 1)
        return nd.map_coordinates(arr, [r, c], order=1, mode='nearest')
    return f

BASE, TOP = .17 * .2, .17 * .2 + .02     # same stacking as the WebGL scene

def grid(name, G, alpha, height, thresh=.5, min_faces=4, islands=None):
    """A G x G sheet over the photo frame, keeping only the faces where the layer exists in the photo."""
    xs = np.linspace(-1, 1, G + 1)
    X, Y = np.meshgrid(xs, xs[::-1])                         # row 0 = top of the photo = +y
    A = sampler(alpha)(X, Y)
    keep = (A[:-1, :-1] + A[1:, :-1] + A[:-1, 1:] + A[1:, 1:]) / 4 > thresh
    lab, n = nd.label(keep); sizes = nd.sum(keep, lab, range(1, n + 1))
    keep &= np.isin(lab, 1 + np.where(sizes >= min_faces)[0])
    lab = np.where(keep, lab, 0)
    Z = height(X, Y)
    if islands: Z = islands(X, Y, Z, lab)
    fi, fj = np.nonzero(keep)
    vid = lambda i, j: i * (G + 1) + j
    faces = np.stack([vid(fi + 1, fj), vid(fi + 1, fj + 1), vid(fi, fj + 1), vid(fi, fj)], 1)   # counter-clockwise from above
    used, inv = np.unique(faces, return_inverse=True); faces = inv.reshape(-1, 4)
    co = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)[used]
    me = bpy.data.meshes.new(name); me.vertices.add(len(co)); me.vertices.foreach_set('co', co.astype(np.float32).ravel())
    me.loops.add(faces.size); me.loops.foreach_set('vertex_index', faces.ravel().astype(np.int32))
    me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4, dtype=np.int32))
    uvl = me.uv_layers.new(name='UVMap'); uvsrc = np.stack([(X.ravel() + 1) / 2, (Y.ravel() + 1) / 2], 1)[used]
    uvl.data.foreach_set('uv', uvsrc[faces.ravel()].astype(np.float32).ravel())
    me.update(); me.validate()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    print(name, 'faces', len(faces))
    return ob

def polar(name, alpha, height, rings=110, segs=720, edge_pow=.6):
    """A disc whose outline follows the layer's real edge in the photo, angle by angle (smooth, no grid steps)."""
    A = sampler(alpha); th = np.linspace(0, 2 * np.pi, segs, endpoint=False); Rr = np.full(segs, .5)
    for k, t in enumerate(th):
        rr = np.linspace(.2, 1.0, 400); a = A(np.cos(t) * rr, np.sin(t) * rr); out = np.nonzero(a < .5)[0]
        Rr[k] = rr[out[0]] if len(out) else 1.0
    Rr = nd.gaussian_filter1d(nd.median_filter(Rr, 5, mode='wrap'), 1.2, mode='wrap')
    sfrac = 1 - (1 - np.linspace(0, 1, rings + 1)[1:]) ** (1 / edge_pow)   # rings crowd towards the rim, where the crust is
    X = np.cos(th)[None] * Rr[None] * sfrac[:, None]; Y = np.sin(th)[None] * Rr[None] * sfrac[:, None]
    co = np.concatenate([[[0, 0]], np.stack([X.ravel(), Y.ravel()], 1)]); Z = height(co[:, 0], co[:, 1])
    vid = lambda i, k: 1 + i * segs + (k % segs)
    faces = [(0, vid(0, k), vid(0, k + 1)) for k in range(segs)]
    quads = [(vid(i, k), vid(i + 1, k), vid(i + 1, k + 1), vid(i, k + 1)) for i in range(rings - 1) for k in range(segs)]
    me = bpy.data.meshes.new(name); me.from_pydata(np.column_stack([co, Z]).tolist(), [], faces + quads)
    uvl = me.uv_layers.new(name='UVMap'); li = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
    uvl.data.foreach_set('uv', ((co[li] + 1) / 2).astype(np.float32).ravel()); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); print(name, 'faces', len(me.polygons)); return ob

def apply_mod(ob, kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear(); old = ob.data; ob.data = me; bpy.data.meshes.remove(old)

def mat(name, rgb=(.8, .7, .5)):
    m = bpy.data.materials.new(name); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*rgb, 1)
    return m

def smooth(ob):
    for p in ob.data.polygons: p.use_smooth = True

lum = lambda rgb: rgb[..., :3] @ np.array([.3, .59, .11], np.float32)
hp = lambda a, s1, s2: nd.gaussian_filter(a, s1) - nd.gaussian_filter(a, s2)

# ---------- I dough ----------
d = img('p3-dough.webp'); dh = img('p3-dough-h.webp', 'L')
det = hp(lum(d), 1.2, 7) * (d[..., 3] > .5)
h_d, det_d = sampler(dh), sampler(det)
dough = polar('dough', d[..., 3], lambda x, y: h_d(x, y) * .17 + det_d(x, y) * .02, rings=120, segs=640)
dough.data.materials.append(mat('dough_top', (.85, .6, .3))); dough.data.materials.append(mat('dough_under', (.9, .8, .6)))
n0 = len(dough.data.vertices)
apply_mod(dough, 'SOLIDIFY', thickness=.012, offset=-1, use_rim=True, material_offset=1, material_offset_rim=1, use_even_offset=False)
co = np.zeros(len(dough.data.vertices) * 3, np.float32); dough.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
co[n0:, 2] = np.minimum(co[n0:, 2], -.004) - .008 + rng.normal(0, .0006, len(co) - n0)   # a flat, slightly uneven underside
dough.data.vertices.foreach_set('co', co.ravel()); dough.data.update()
apply_mod(dough, 'DECIMATE', ratio=.075)
smooth(dough)

# ---------- II cheese ----------
c = img('p3-cheese.webp'); ch = img('p3-cheese-h.webp', 'L'); h_c = sampler(ch)
cheese = polar('cheese', c[..., 3], lambda x, y: BASE + .004 + h_c(x, y) * .012, rings=60, segs=480, edge_pow=1)
cheese.data.materials.append(mat('cheese', (.95, .85, .55)))
apply_mod(cheese, 'SOLIDIFY', thickness=.005, offset=-1, use_rim=True)
apply_mod(cheese, 'DECIMATE', ratio=.09)
smooth(cheese)

# ---------- III rocket: the leaves as real cut geometry ----------
r_ = img('p3-rocket.webp'); rh = img('p3-rocket-h.webp', 'L'); h_r = sampler(rh)
leaf = sampler(nd.gaussian_filter(hp(lum(r_), .8, 5), .6) * (r_[..., 3] > .5))
def vlab(lab, shape):   # face labels -> vertex labels (a vertex takes the label of any face that uses it)
    v = np.zeros(shape, dtype=int); v[:-1, :-1] = lab; v[1:, :-1] = np.maximum(v[1:, :-1], lab); v[:-1, 1:] = np.maximum(v[:-1, 1:], lab); v[1:, 1:] = np.maximum(v[1:, 1:], lab)
    return v
def curl(X, Y, Z, lab):   # each separate bunch of leaves gets its own small tilt, so the heap is not one smooth blanket
    out = Z.copy(); idx = vlab(lab, Z.shape)
    for k in range(1, lab.max() + 1):
        m = idx == k
        if not m.any(): continue
        cx, cy = X[m].mean(), Y[m].mean(); tx, ty = rng.normal(0, .06, 2)
        out[m] += (X[m] - cx) * tx + (Y[m] - cy) * ty + rng.uniform(0, .01)
    return out
rocket = grid('rocket', 340, r_[..., 3], lambda x, y: TOP + h_r(x, y) * .15 + leaf(x, y) * .05, thresh=.5, min_faces=6, islands=curl)
rocket.data.materials.append(mat('rocket', (.2, .45, .15)))
apply_mod(rocket, 'DECIMATE', ratio=.26)
smooth(rocket)

# ---------- IV parmesan: every shaving its own solid piece ----------
p_ = img('p3-parm.webp'); pmh = img('p3-parm-h.webp', 'L'); h_p = sampler(pmh)
def shave(X, Y, Z, lab):
    out = Z.copy(); idx = vlab(lab, Z.shape)
    for k in range(1, lab.max() + 1):
        m = idx == k
        if not m.any(): continue
        cx, cy = X[m].mean(), Y[m].mean(); tx, ty = rng.normal(0, .35, 2); bend = rng.normal(0, 6)
        dx, dy = X[m] - cx, Y[m] - cy
        out[m] += dx * tx + dy * ty + (dx * dx + dy * dy) * bend + rng.uniform(.004, .016)
    return out
parm = grid('parm', 400, p_[..., 3], lambda x, y: TOP + .014 + h_p(x, y) * .15, thresh=.45, min_faces=2, islands=shave)
parm.data.materials.append(mat('parm', (.95, .92, .8)))
apply_mod(parm, 'SOLIDIFY', thickness=.004, offset=0, use_rim=True)
apply_mod(parm, 'DECIMATE', ratio=.3)
smooth(parm)

# ---------- V tomatoes ----------
html = open(os.path.join(PH, 'p3d.html')).read()
toms = [dict(re.findall(r'data-(\w)="([-\d.]+)"', t), src=re.search(r'IMG:([^}]+)', t).group(1)) for t in html.splitlines() if 'data-k="tom"' in t]
tm = mat('tomato', (.7, .08, .05))
for i, t in enumerate(toms, 1):
    x, z, r, hh = float(t['x']), float(t['z']), float(t['r']), float(t['h'])
    me = bpy.data.meshes.new(f'tom{i}'); import bmesh; bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=18, radius=r); bm.to_mesh(me); bm.free()
    uv = me.uv_layers.new(name='UVMap'); w = Image.open(os.path.join(PH, t['src'])).width; f = r * 512 / w
    vco = np.array([v.co[:] for v in me.vertices]); li = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
    f *= .9   # keep the sphere's side inside the tomato's own skin
    uv.data.foreach_set('uv', np.stack([.5 + vco[li, 0] / r * f, .5 + vco[li, 1] / r * f], 1).astype(np.float32).ravel())
    ob = bpy.data.objects.new(f'tom{i}', me); bpy.context.scene.collection.objects.link(ob)
    ob.location = (x, -z, TOP + hh * .15 + r * .62); ob.scale = (1, 1, .86); ob.data.materials.append(tm); smooth(ob)
    ob['photo'] = t['src']

# ---------- bake ambient occlusion into vertex colours, each part on its own ----------
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.device = 'CPU'
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; world.node_tree.nodes['Background'].inputs[1].default_value = 1
parts = [o for o in sc.objects if o.type == 'MESH']
for o in parts:
    o.data.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER'); o.data.color_attributes.active_color_name = 'AO'
    o.data.attributes.default_color_name = 'AO'
for o in parts:
    for q in parts: q.hide_render = q is not o; q.select_set(q is o)
    bpy.context.view_layer.objects.active = o
    sc.render.bake.target = 'VERTEX_COLORS'
    with bpy.context.temp_override(active_object=o, selected_objects=[o], object=o):
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    print('baked', o.name)
for q in parts: q.hide_render = False

# ---------- export ----------
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'pizza.blend'))
for q in parts: q.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'pizza.glb'), export_format='GLB', export_image_format='NONE', export_materials='EXPORT',
                          export_vertex_color='ACTIVE', export_normals=True, export_texcoords=True, export_yup=True, export_apply=True)
print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts})
print('glb bytes', os.path.getsize(os.path.join(OUT, 'pizza.glb')))
