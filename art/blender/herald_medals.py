"""Twelve pudding medals for the Herald, in one strip for the big captions.

Rebuild the whole strip from nothing, from the repository root:

  blender --background --factory-startup --python art/blender/herald_medals.py

It writes game/herald-medals.webp: 3072 by 256, twelve 256 pixel cells, clear
background, in the order of MEDALS at the foot of this file (which is the order
of CALLS in game/herald.js). It needs nothing but Blender: every shape is made
here, and no other script, picture or model is read.

While working on one medal, name it and keep the big renders to look at:

  ... --python art/blender/herald_medals.py -- --only triple,curdled --work <folder>

With --only the strip is left alone.
"""
import bpy, bmesh, math, random, shutil, sys, tempfile
import numpy as np
from contextlib import contextmanager
from math import sin, cos, pi, radians
from mathutils import Vector, Euler, noise
from pathlib import Path

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def option(name, other=None):
    return args[args.index(name) + 1] if name in args else other
ROOT = Path(__file__).resolve().parents[2]
STRIP = Path(option('--strip', ROOT / 'game' / 'herald-medals.webp'))
ONLY = [n for n in option('--only', '').split(',') if n]
KEEP = option('--work')
WORK = Path(KEEP) if KEEP else Path(tempfile.mkdtemp(prefix='herald-medals-'))
WORK.mkdir(parents=True, exist_ok=True)
CELL, OVER = 256, 3                 # each cell is drawn three times too big, then shrunk
SAMPLES = int(option('--samples', 160))
INK, EDGE = 5.0, 3.6                # outline widths in finished pixels
INK_COLOUR, EDGE_COLOUR = '1b0f1f', 'fff1d2'

# ---------------------------------------------------------------- the kitchen
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.cycles.seed = 7
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'     # as the knights are: anything softer turns custard pink
sc.view_settings.exposure = -.45
def use_graphics_card():
    """A graphics card is only quicker. Without one the same picture comes off the processor."""
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
            try: prefs.compute_device_type = kind
            except TypeError: continue
            prefs.get_devices()
            cards = [d for d in prefs.devices if d.type == kind]
            if cards:
                for d in prefs.devices: d.use = d.type == kind
                sc.cycles.device = 'GPU'
                return kind
    except Exception as e:
        print('processor only:', e)
    return 'CPU'
print('medals: drawing on', use_graphics_card())

def srgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def linear(h): return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in srgb(h))

def mat(name, colour, metal=0, rough=.4, glow=0, coat=0, flesh=0, crumb=None, deep=None):
    """crumb=(scale, strength) roughens the surface. deep is the colour in the creases of a crumb."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; s = b.inputs
    c = (*linear(colour), 1)
    s['Base Color'].default_value = c; s['Metallic'].default_value = metal; s['Roughness'].default_value = rough
    s['Emission Color'].default_value = c; s['Emission Strength'].default_value = glow
    s['Coat Weight'].default_value = coat; s['Coat Roughness'].default_value = .08
    if flesh:
        s['Subsurface Weight'].default_value = flesh
        s['Subsurface Radius'].default_value = (1, .55, .2); s['Subsurface Scale'].default_value = .12
    if crumb:
        t = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); k = nt.nodes.new('ShaderNodeBump')
        n.inputs['Scale'].default_value = crumb[0]; n.inputs['Detail'].default_value = 3
        k.inputs['Strength'].default_value = crumb[1]; k.inputs['Distance'].default_value = .06
        nt.links.new(t.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], k.inputs['Height'])
        nt.links.new(k.outputs[0], s['Normal'])
        if deep:
            r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
            e[0].position = .36; e[0].color = (*linear(deep), 1); e[1].position = .58; e[1].color = c
            nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], s['Base Color'])
    return m

custard = mat('Custard', 'ffc01f', 0, .16, .10, .8, .25)
hot = mat('Hot custard', 'ffa410', 0, .16, .55, .8, .2)
cream = mat('Whipped cream', 'fbecca', 0, .34, .03, .25, .15)
froth = mat('Custard bubbles', 'ffdf86', 0, .12, .1, 1, .2)
snow = mat('Cream snow', 'e6e9f3', 0, .36, 0, .3, .08)
porcelain = mat('Porcelain', 'fff0c9', 0, .2, 0, .8)
crust = mat('Shortcrust', 'e0852c', 0, .42, 0, .35, .1, (7, .25), 'b9581a')
crimped = mat('Crimped edge', 'f2a63c', 0, .62, .03, .08, 0, (5, .3), 'd98420')
baked = mat('Deep bake', 'c2601f', 0, .42, 0, .35, 0, (7, .25), '93400f')
crumble = mat('Crumble', 'f6bd5e', 0, .6, .04, 0, 0, (6, .7), 'c9792a')
brass = mat('Brass', 'e8a035', .85, .24)
gilt = mat('Bright gilt', 'ffc24a', .8, .2, .05)
helmet_brass = mat('Helmet brass', 'd0702a', .8, .2)
polished = mat('Polished brass', 'ffbe3c', .8, .2, .07)
bronze = mat('Old brass', 'a85c22', .7, .34)
copper = mat('Copper', 'e0703a', .85, .22)
copper_dark = mat('Copper base', '9c4524', .75, .32)
steel = mat('Pewter', 'e6ecf7', .6, .2, .08)
pewter_shade = mat('Spoon hollow', 'aab4d2', .5, .22)
enamel = mat('Teal enamel', '1f8a86', .05, .2, 0, .9)
garnet = mat('Garnet', 'b01e3a', 0, .32, 0, .5)
jam = mat('Jam', 'd81e3c', 0, .12, .06, .9, .2)
jelly = mat('Raspberry jelly', 'd3123a', 0, .08, .16, 1, .2)
berry = mat('Blackberry', '6d1f63', 0, .14, .04, .9)
cherry = mat('Cherry', 'e01226', 0, .1, .08, 1)
ink = mat('Iron', '23182d', .35, .35)
dark = mat('Pupil', '120a18', 0, .12, 0, 1)
choc = mat('Chocolate rock', '5a2b26', 0, .5, 0, .3, 0, (5, .6), '35161c')
burnt = mat('Burnt crust', '2b1b20', 0, .6, 0, .2, 0, (8, .7), '120a10')
ember = mat('Ember', 'ff5a14', 0, .4, 2.6)
flame = mat('Flame', 'ff7a12', 0, .35, 1.3)
flame_core = mat('Flame heart', 'ffd23c', 0, .35, 1.9)
steam = mat('Steam', 'e3e9f6', 0, .8, .03, 0, .1)
sky = mat('High cloud', 'b4d2ef', 0, .8, .04, 0, .1)
smoke = mat('Smoke', '8a7f96', 0, .85, .02)
smoke_dark = mat('Dark smoke', '5a4f66', 0, .85, .01)
timber = mat('Oak beam', '8a4a28', 0, .45, 0, .3)
plastic = mat('Alarm shell', 'fff6e2', 0, .28, .04, .5)
lamp = mat('Alarm lamp', 'ff1f1f', 0, .2, 2.2)
hose_red = mat('Hose', 'c3203a', 0, .5, 0, .2, 0, (16, .3))
sky_blue = mat('Dairy blue', '2f6fc4', 0, .2, 0, .8)
curd = mat('Curds', 'f0e79c', 0, .38, .02, .5, .2, (2.6, .4), 'cfc262')
whey = mat('Whey', 'c9cf52', 0, .08, .08, 1, .2)
feather = mat('Hen white', 'f3eeea', 0, .55, .03, .1, .15)
feather_shade = mat('Hen tail', 'e9dfe6', 0, .55, .04)
golden = mat('Golden feather', 'f0a63c', 0, .5, .06)
comb = mat('Comb', 'e3202e', 0, .28, .06, .5)
beak = mat('Beak', 'ff9414', 0, .3, .05, .5)
stuffing = mat('Sage and onion', 'b9742e', 0, .7, .02, 0, 0, (8, .9), '7c451a')
sage = mat('Sage', '5f9a3c', 0, .5, .04)
wind = mat('Whirl', '6fb6c9', 0, .4, .05, .3)
wind_pale = mat('Pale whirl', 'b9e2ea', 0, .4, .07, .3)

# ---------------------------------------------------------------- toy shapes
STACK = [[]]
def add(ob):
    sc.collection.objects.link(ob); STACK[-1].append(ob); return ob
@contextmanager
def group(at=(0, 0, 0), rot=(0, 0, 0), size=1):
    """Everything made inside moves together. rot is in degrees."""
    STACK.append([])
    yield
    made = STACK.pop()
    e = bpy.data.objects.new('group', None); add(e)
    e.location = at; e.rotation_euler = Euler([radians(a) for a in rot])
    e.scale = (size,) * 3 if isinstance(size, (int, float)) else size
    for o in made: o.parent = e

def mesh(name, bm, m, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), smooth=True, bevel=0, sharp=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for x in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(x)
    if smooth:
        for p in me.polygons: p.use_smooth = True
        if sharp: me.set_sharp_from_angle(angle=radians(sharp))
    ob = add(bpy.data.objects.new(name, me))
    ob.location = at; ob.rotation_euler = Euler([radians(a) for a in rot]); ob.scale = size
    if bevel:
        b = ob.modifiers.new('Soft edge', 'BEVEL'); b.width = bevel; b.segments = 4; b.harden_normals = True
    return ob

def ball(at, r, m, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=20, radius=1)
    return mesh('ball', bm, m, at, rot, (r, r, r) if isinstance(r, (int, float)) else r)

def box(at, size, m, rot=(0, 0, 0), bevel=.04):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return mesh('box', bm, m, at, rot, bevel=min(bevel, min(size) * .45))

def curve(points, steps=8):
    """A smooth line through the points. Say a point twice for a hard corner."""
    P = [Vector(p) for p in points]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        if (c - b).length < 1e-6: continue
        for k in range(steps):
            t = k / steps
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-1]); return out

def thick(points, r, steps):
    """The same, with a thickness carried along. r is one number or one for each point."""
    if isinstance(r, (int, float)): r = [r] * len(points)
    line = curve([(*p, q) for p, q in zip(points, r)], steps)
    return [v.xyz for v in line], [max(1e-4, v.w) for v in line]

def lathe(profile, m, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), turns=72, wob=None, steps=6, bands=None, sharp=50):
    """Spin a profile of (radius, height). wob(angle, along, r, z) may bend it. bands=[(z0, z1, material)]."""
    prof = [(max(0, p.x), p.y) for p in curve([(r, z, 0) for r, z in profile], steps)] if steps else profile
    bm = bmesh.new(); rows = []
    for i in range(turns):
        a = 2 * pi * i / turns; row = []
        for j, (r, z) in enumerate(prof):
            x, y = 0, 0
            if wob:
                w = wob(a, j / (len(prof) - 1), r, z); r, z = w[0], w[1]
                if len(w) > 2: x, y = w[2], w[3]
            row.append(bm.verts.new((r * cos(a) + x, r * sin(a) + y, z)))
        rows.append(row)
    for i in range(turns):
        A, B = rows[i], rows[(i + 1) % turns]
        for j in range(len(prof) - 1):
            f = bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
            mid = (prof[j][1] + prof[j + 1][1]) / 2
            for lo, hi, k in bands or []:
                if lo <= mid <= hi: f.material_index = k
    if prof[0][0] > 1e-4: bm.faces.new([r[0] for r in rows])
    if prof[-1][0] > 1e-4: bm.faces.new([r[-1] for r in rows])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    return mesh('turned', bm, m, at, rot, size, sharp=sharp)

def tube(points, r, m, steps=8, sides=20, closed=False, flat=1.0):
    """A round bar along a smooth line. r may be a list, one for each point."""
    P, R = thick(points, r, steps)
    bm = bmesh.new(); rings = []; up = Vector((0, 0, 1))
    if closed: P = P[:-1]; R = R[:-1]
    for i, p in enumerate(P):
        t = (P[(i + 1) % len(P)] - P[i - 1]) if closed else P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
        t.normalize()
        if abs(t.dot(up)) > .97: up = Vector((0, 1, 0))
        side = t.cross(up).normalized(); up = side.cross(t).normalized()
        rings.append([bm.verts.new(p + R[i] * (cos(a) * side + flat * sin(a) * up)) for a in (2 * pi * k / sides for k in range(sides))])
    n = len(rings)
    for i in range(n if closed else n - 1):
        for k in range(sides):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % sides], rings[(i + 1) % n][(k + 1) % sides], rings[(i + 1) % n][k]))
    ob_caps = []
    if not closed:
        bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        ob_caps = [(P[0], R[0]), (P[-1], R[-1])]
    ob = mesh('bar', bm, m, sharp=60)
    for p, q in ob_caps:
        if q > .02 and flat == 1.0: ball(p, q * .999, m)
    return ob

def ring(at, r, t, m, rot=(0, 0, 0), wave=0, waves=0, start=0, end=360):
    """A hoop lying flat. wave and waves pinch it into a pie crimp. start and end leave an arc."""
    whole = end - start >= 360; n = 120
    pts = []
    for i in range(n if whole else n + 1):
        a = radians(start + (end - start) * i / n); k = cos(waves * a) if waves else 0
        pts.append((a, t * (1 + wave * k), t * wave * .5 * k))
    bm = bmesh.new(); rings = []
    for a, q, lift in pts:
        rings.append([bm.verts.new(((r + q * cos(b)) * cos(a), (r + q * cos(b)) * sin(a), q * sin(b) + lift)) for b in (2 * pi * k / 18 for k in range(18))])
    count = len(rings)
    for i in range(count if whole else count - 1):
        for k in range(18): bm.faces.new((rings[i][k], rings[(i + 1) % count][k], rings[(i + 1) % count][(k + 1) % 18], rings[i][(k + 1) % 18]))
    if not whole: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return mesh('hoop', bm, m, at, rot)

def goo(blobs, m, fine=.045):
    """Runny shapes. Each blob is (x, y, z, radius) and close ones flow together."""
    d = bpy.data.metaballs.new('goo'); d.resolution = d.render_resolution = fine; d.threshold = .6
    for x, y, z, r in blobs:
        e = d.elements.new(); e.co = (x, y, z); e.radius = r * 1.6
    o = bpy.data.objects.new('goo', d); sc.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); bpy.data.metaballs.remove(d)
    me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    ob = add(bpy.data.objects.new('goo', me))
    s = ob.modifiers.new('Settle', 'SMOOTH'); s.iterations = 4; s.factor = .5
    return ob

def run(points, radii, gap=.55):
    """Blobs along a line, for rivers and drips. Feed it to goo."""
    P, R = thick(points, radii, 14)
    out = [(*P[0], R[0])]
    for p, r in zip(P, R):
        if (p - Vector(out[-1][:3])).length > r * gap: out.append((*p, r))
    return out
def drip(x, y, top, foot, r):
    return run([(x, y, top), (x, y, (top + foot) / 2), (x, y, foot)], [r, r * .8, r * 1.18])

def spoonful(at, r, m, flip=1):
    """Two fat folds and a nodding tip, the way thick custard leaves a spoon."""
    x, y, z = at
    ball((x, y, z + r * .42), (r, r * .95, r * .56), m, (0, 5 * flip, 0))
    ball((x + .06 * r * flip, y - .02, z + r * .98), (r * .74, r * .72, r * .46), m, (0, -8 * flip, 0))
    tube([(x - .1 * r * flip, y, z + r * 1.1), (x - .02 * r * flip, y, z + r * 1.42), (x + .2 * r * flip, y - .05, z + r * 1.74), (x + .52 * r * flip, y - .1, z + r * 1.8), (x + .7 * r * flip, y - .12, z + r * 1.62)],
         [r * .5, r * .42, r * .27, r * .16, r * .05], m)

def teardrop(at, r, h, m, rot=(0, 0, 0), sway=0):
    return lathe([(0, 0), (r * .75, .05 * h), (r, .27 * h), (r * .72, .52 * h), (r * .3, .78 * h), (0, h)], m, at, rot,
                 wob=lambda a, u, q, z: (q, z, sway * sin(u * 4.4) * r, 0), size=(1, .6, 1), sharp=None)

def cloud(blobs, m):
    for x, y, z, r in blobs: ball((x, y, z), r, m)

def plume(at, length, width, m, rot=(0, 0, 0), curl=.25, quill=None):
    """One big soft feather, root at the bottom, broad round end at the top."""
    bend = lambda u: curl * length * u * u
    with group(at, rot):
        bm = bmesh.new(); rows = []
        for i in range(27):
            u = i / 26; w = width * max(.02, sin(pi * min(1, .04 + .96 * u ** 1.35))) ** .62
            rows.append([bm.verts.new((bend(u) + w * cos(a), w * .32 * sin(a), u * length)) for a in (2 * pi * k / 20 for k in range(20))])
        for A, B in zip(rows, rows[1:]):
            for k in range(20): bm.faces.new((A[k], A[(k + 1) % 20], B[(k + 1) % 20], B[k]))
        bm.faces.new(rows[0]); bm.faces.new(rows[-1])
        mesh('plume', bm, m)
        if quill:
            tube([(bend(u), -.33 * width * sin(pi * min(1, .06 + .9 * max(0, u))) , u * length) for u in (-.24, 0, .25, .5, .8)], [.03, .035, .035, .03, .012], quill)

def slab(points, depth, m, at=(0, 0, 0), rot=(0, 0, 0), bevel=.03):
    """A flat cut-out: points are (x, z), thickness runs front to back."""
    bm = bmesh.new()
    front = [bm.verts.new((x, -depth / 2, z)) for x, z in points]; back = [bm.verts.new((x, depth / 2, z)) for x, z in points]
    bm.faces.new(front); bm.faces.new(back[::-1])
    for i in range(len(points)): bm.faces.new((front[i], back[i], back[(i + 1) % len(points)], front[(i + 1) % len(points)]))
    return mesh('slab', bm, m, at, rot, bevel=bevel)

# ---------------------------------------------------------------- shared props
def pie(at=(0, 0, 0), r=1, h=.5, top=.34, tin=None, lid=None, edge=None, slits=jam, waves=13, rot=(0, 0, 0), cuts=3):
    with group(at, rot):
        lathe([(0, 0), (0, 0), (r * .76, 0), (r * .76, 0), (r * .8, .04 * h), (r * .97, h * .9), (r * .97, h * .9), (0, h * .9)], tin or brass, steps=3)
        ring((0, 0, h), r * .97, .135 * r, edge or crimped, wave=.27, waves=waves)
        lathe([(r * .95, h * .85), (r * .9, h + .08 * r), (r * .66, h + top * .72), (r * .34, h + top * .96), (0, h + top)], lid or crust, sharp=None)
        for i in range(cuts):
            a = -pi / 2 + (i - (cuts - 1) / 2) * .82
            ball((r * .52 * cos(a), r * .52 * sin(a), h + top * .84), (r * .075, r * .21, r * .07), slits, (12, 0, math.degrees(a) + 90))

def flames(r, n, size, y=0, z=0, seed=1):
    rnd = random.Random(seed)
    for i in range(n):
        a = pi + pi * (i + .5) / n
        s = size * (.82 + .36 * rnd.random()); x, d = r * cos(a), y + r * .55 * sin(a)
        teardrop((x, d, z), .21 * s, .72 * s, flame, sway=.35 * (-1) ** i)
        teardrop((x, d - .13 * s, z + .02), .115 * s, .4 * s, flame_core, sway=.3 * (-1) ** i)

def pan():
    """The copper pan both boiling medals share. Rim at height 1.12, one unit wide each side."""
    lathe([(0, 0), (0, 0), (.86, 0), (.95, .05), (1, .2), (1.0, 1.02), (1.04, 1.1), (1.04, 1.1), (.93, 1.12), (.93, 1.12), (.9, .8), (0, .8)], copper, steps=5)
    ring((0, 0, 1.1), 1.02, .07, gilt)
    ring((0, 0, .1), .94, .055, copper_dark)
    for s in (-1, 1):
        tube([(s * .97, -.02, .84), (s * 1.3, -.04, .92), (s * 1.42, -.04, .72), (s * 1.3, -.04, .52), (s * .97, -.02, .58)], .085, gilt)
        for z in (.84, .58): ball((s * .985, -.12, z), .085, brass)

def pan_lid():
    lathe([(0, .02), (.98, 0), (1.07, .03), (1.06, .09), (.96, .13), (.7, .28), (.36, .37), (0, .39)], copper)
    ring((0, 0, .06), 1.04, .06, gilt)
    lathe([(0, .36), (.12, .36), (.09, .46), (.17, .54), (.19, .62), (.12, .71), (0, .73)], gilt)

def hen(gape=.5, fright=1.0, feet=True):
    """A round hen looking at us, about two units tall. Wings stay tucked away."""
    goo([(0, .1, .62, .74), (0, .24, .56, .74), (0, -.1, 1.15, .42), (0, -.14, 1.45, .44)], feather, .06)
    for x, ang, l in ((-.2, -26, .82), (.2, 26, .82), (0, 0, 1.0)):
        plume((x, .66, .72), l, .27, feather if x else feather_shade, (-46, ang, 0), 0)
    face(gape, fright)
    if feet:
        for s in (-1, 1):
            tube([(s * .24, 0, .05), (s * .27, -.05, -.2)], .06, beak)
            for d in (-32, 0, 32):
                a = radians(d); tube([(s * .27, -.05, -.21), (s * .27 + .26 * sin(a), -.05 - .26 * cos(a), -.23)], .06, beak)

def face(gape=.5, fright=1.0, at=(0, -.14, 1.45), turn=55):
    """Comb, beak, wattles and two very worried eyes, round a head of radius .44."""
    x, y, z = at; c, q = cos(radians(turn)), sin(radians(turn))
    for d, dz, r in ((-.24, .42, .13), (.0, .53, .175), (.24, .43, .14)): ball((x + d * q, y + .05 + d * c, z + dz), (r, r * .9, r * 1.4), comb)
    lift = 26 * gape
    lathe([(.2, 0), (.18, .1), (.08, .3), (0, .38)], beak, (x, y - .36, z + .02), (90 - lift, 0, 0), (1.1, .62, 1), sharp=None)
    lathe([(.18, 0), (.15, .09), (.07, .24), (0, .3)], beak, (x, y - .33, z - .06 - .16 * gape), (90 + lift * 1.5, 0, 0), (1.05, .55, 1), sharp=None)
    if gape > .3: ball((x, y - .37, z - .05 - .05 * gape), (.14, .12, .12 * gape + .02), jam)
    for s in (-1, 1):
        ball((x + s * .1, y - .36, z - .36 - .14 * gape), (.09, .07, .15), comb)
        e = .15 * fright
        ball((x + s * .21, y - .33 - e * .36, z + .185), e * 1.05, snow)
        ball((x + s * .2, y - .33 - e * 1.24, z + .17), e * .5, dark)

# ---------------------------------------------------------------- the twelve
def double():
    pie(r=1.26, h=.6, top=.1, slits=jam, waves=15, cuts=0)
    lathe([(0, .62), (1.0, .62), (1.08, .7), (.94, .78), (0, .8)], custard, sharp=None)
    spoonful((-.5, .1, .74), .64, custard)
    spoonful((.56, -.22, .68), .6, custard)
    goo(drip(-.66, -1.16, .7, .28, .13) + drip(.5, -1.24, .7, .2, .14) + drip(.86, -1.02, .7, .42, .11)
        + run([(-.8, -.86, .73), (-.3, -1.04, .73), (.2, -1.1, .7), (.9, -.86, .72)], [.14, .14, .13, .15]), custard)

def triple():
    glass = [(.5, .72), (.7, .98), (.8, 1.45), (.86, 2.2)]
    def fill(lo, hi, m, r_more, wave, turn):
        pts = []
        for i in range(9):
            z = lo + (hi - lo) * i / 8
            r = next(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) for a, b in zip(glass, glass[1:]) if a[1] <= z <= b[1] + 1e-6)
            pts.append((r + r_more, z))
        lathe([(0, lo), (0, lo)] + [pts[0]] * 2 + pts[1:-1] + [pts[-1]] * 2 + [(0, hi)] * 2, m, steps=3,
              wob=lambda a, u, r, z: (r, z + (wave * sin(5 * a + turn) if z > hi - .02 else 0)))
    fill(.72, 1.3, jelly, .016, .045, 0); fill(1.1, 1.76, custard, .008, .045, 2); fill(1.6, 2.2, cream, 0, 0, 0)
    lathe([(0, 0), (0, 0), (.62, 0), (.66, .05), (.6, .11), (.26, .2), (.13, .34), (.16, .46), (.13, .55), (.36, .66), (.53, .74), (.5, .78), (0, .78)], brass, steps=5)
    ring((0, 0, 2.2), .87, .075, gilt)
    ring((0, 0, .74), .52, .055, gilt)
    lathe([(0, 2.1), (.84, 2.2), (.86, 2.38), (.66, 2.58), (.62, 2.66), (.6, 2.78), (.4, 2.94), (.36, 3.0), (.3, 3.1), (0, 3.2)], cream, wob=lambda a, u, r, z: (r * (1 + .07 * cos(6 * a + z * 3.4)), z), sharp=None)
    ball((.02, -.08, 3.3), .27, cherry)
    tube([(.04, -.06, 3.5), (.1, -.06, 3.74), (.28, -.06, 3.9)], .036, mat('Stalk', '4c7a2a', 0, .5))

def quadruple():
    lathe([(0, 0), (0, 0), (.98, 0), (1.1, .06), (1.36, .62), (1.42, .74), (1.42, .74), (1.28, .74), (1.28, .74), (1.2, .5), (0, .5)], enamel, steps=5)
    ring((0, 0, .74), 1.37, .1, gilt)
    ring((0, 0, .08), 1.06, .07, brass)
    rnd = random.Random(4)
    ball((0, 0, .5), (1.27, 1.27, .5), jam)
    for i in range(46):
        a = i * 2.4; r = 1.13 * math.sqrt((i + .4) / 46); s = .12 + .16 * rnd.random()
        ball((r * cos(a), r * sin(a), .98 - .27 * r * r + .05 * rnd.random()), (s * 1.15, s, s * .85), crumble, (rnd.random() * 40, 0, rnd.random() * 180))
    for x, y, r in ((-.66, -.86, .23), (.06, -1.02, .29), (.76, -.8, .21), (-.28, -1.02, .13), (.44, -1.02, .14), (-.1, -.55, .17), (-.95, -.5, .15), (1.0, -.5, .15)): ball((x, y, .92 - .13 * abs(x)), r, jam)
    for x, lean in ((-.66, -34), (-.23, -11), (.23, 11), (.66, 34)):
        with group((x, .1, .85), (6, lean, 0)):
            tube([(0, 0, -.2), (0, 0, .4), (0, 0, 1.0), (0, 0, 1.3)], [.085, .085, .1, .15], steel, flat=.7)
            ball((0, 0, 1.4), (.26, .13, .35), steel)
            ball((0, -.085, 1.42), (.18, .07, .26), pewter_shade)

def custardgeddon():
    lathe([(0, 0), (0, 0), (1.66, 0), (1.78, .07), (1.8, .16), (1.66, .2), (0, .2)], brass, steps=5)
    ring((0, 0, .15), 1.76, .085, gilt)
    def rock(a, u, r, z):
        k = 1 + .2 * noise.noise(Vector((2.4 * cos(a), 2.4 * sin(a), z * 1.9))) + .06 * cos(7 * a + z * 3)
        return r * k, z
    lathe([(0, .12), (1.56, .14), (1.46, .32), (1.12, .74), (.86, 1.14), (.68, 1.5), (.6, 1.62), (.44, 1.6), (.36, 1.4), (0, 1.36)], choc, wob=rock, steps=8, sharp=None)
    def slope(z): return 1.5 - (z - .2) * .66 if z < 1 else .97 - (z - 1) * .58
    rivers = []
    for deg, foot, r in ((-122, .56, .17), (-88, .2, .22), (-52, .72, .16), (-22, .24, .19), (-162, .24, .19)):
        a = radians(deg); rows = [1.62, 1.35, 1.0, (1 + foot) / 2, foot]
        rivers += run([((slope(z) + .02) * cos(a + .12 * sin(z * 6)), (slope(z) + .02) * sin(a + .12 * sin(z * 6)), z) for z in rows], [r, r * .8, r * .72, r * .85, r * 1.4])
    rivers += [(.52 * cos(a), .52 * sin(a), 1.62, .17) for a in (pi * k / 6 for k in range(12))]
    goo(rivers, hot, .05)
    cloud([(-.7, .5, 2.2, .5), (.72, .5, 2.2, .5), (-1.3, .5, 2.62, .56), (1.3, .5, 2.6, .56), (-1.0, .6, 3.3, .66), (.98, .6, 3.32, .64), (0, .7, 3.72, .72), (0, .5, 2.8, .9), (-1.7, .4, 2.24, .3), (1.72, .4, 2.2, .3)], smoke)
    jet = run([(0, -.1, 1.5), (0, -.15, 1.95), (0, -.2, 2.4)], [.56, .5, .62]) + [(-.34, -.25, 2.66, .5), (.36, -.25, 2.7, .5), (0, -.25, 2.86, .5)]
    for deg, far, r in ((-8, 1.5, .19), (22, 1.36, .15), (50, 1.62, .2), (76, 1.3, .15), (101, 1.56, .22), (128, 1.34, .15), (152, 1.66, .2), (186, 1.44, .17)):
        a = radians(deg); at = lambda q, drop=0: (q * cos(a), -.35, 2.55 + q * sin(a) - drop)
        jet += run([at(.4), at(far * .62), at(far, .1)], [.36, .17, r])
    goo(jet, hot, .05)
    for deg, far, r in ((8, 1.86, .13), (63, 1.96, .13), (90, 1.86, .1), (115, 1.9, .14), (170, 1.92, .12)): ball((far * cos(radians(deg)), -.45, 2.55 + far * sin(radians(deg))), r, hot)
    for x, z, r, t in ((-1.62, 1.66, .17, 20), (1.66, 1.72, .19, 60)): box((x, -.3, z), (r * 1.7, r * 1.5, r * 1.5), choc, (t, 30, t), .09)

def pielimanjaro():
    lathe([(0, -.8), (0, -.8), (2.0, -.8), (2.2, -.7), (1.8, -.52), (1.5, -.38), (2.5, -.2), (3.4, -.12), (3.52, -.02), (3.44, .08), (3.3, .12), (0, .12)], brass, steps=5)
    ring((0, 0, 0), 3.46, .17, gilt); ring((0, 0, -.7), 2.1, .13, gilt)
    ring((0, 0, -.23), 2.6, .19, garnet)
    for i in range(20):
        a = 2 * pi * (i + .5) / 20; ball((3.55 * cos(a), 3.55 * sin(a), 0), .16, cherry)
    looks = [dict(tin=brass, slits=jam), dict(tin=enamel, slits=berry), dict(tin=garnet, slits=custard), dict(tin=steel, slits=jam)]
    k = 1
    for count, R, r, z, turn in ((9, 2.5, 1.0, .12, .5), (7, 1.86, .98, 1.02, 0), (5, 1.2, .96, 1.94, .5), (3, .58, .94, 2.84, 0)):
        for i in range(count):
            a = -pi / 2 + 2 * pi * (i + turn) / count; k += 1
            pie((R * cos(a), R * sin(a), z), r=r, h=.64, top=.38, waves=8, rot=(-9 * sin(a), 9 * cos(a), math.degrees(a) + 90), **looks[k % 4])
        lathe([(0, 0), (R, 0), (R, .8), (0, .8)], baked, (0, 0, z))
    with group((0, 0, .34)):
        # Cream does not hang like cloth: it sits in fat folds, leans, and slides off in tongues.
        drifts = [(1.3 * cos(q), 1.3 * sin(q), 3.72, .62) for q in (2 * pi * i / 9 for i in range(9))] + [(0, 0, 4.0, 1.25)]
        for deg, top, foot, r in ((-158, 1.5, 2.9, .27), (-126, 1.6, 3.3, .25), (-100, 1.64, 2.72, .3), (-70, 1.64, 3.3, .24), (-38, 1.56, 2.8, .28), (-8, 1.5, 3.25, .25), (172, 1.5, 3.25, .25)):
            q = radians(deg); low = top + .22 * (3.6 - foot)
            drifts += run([(1.2 * cos(q), 1.2 * sin(q), 3.9), (top * cos(q), top * sin(q), 3.55), (low * cos(q), low * sin(q), foot)], [.4, r, r * 1.2])
        goo(drifts, snow, .07)
        for x, z, r, h, tip in ((.0, 4.16, 1.5, .66, 5), (-.1, 4.78, 1.16, .56, -7), (.02, 5.3, .8, .46, 8)):
            lathe([(0, -h), (r * .6, -h * .86), (r * .94, -h * .4), (r, 0), (r * .92, h * .42), (r * .6, h * .84), (0, h)], snow, (x, 0, z), (0, tip, 0), wob=lambda a, u, q, y: (q * (1 + .06 * sin(5 * a + z * 3) + .04 * sin(3 * a)), y + .05 * sin(4 * a + z)), sharp=None)
        tube([(-.1, 0, 5.5), (-.12, 0, 5.8), (.02, 0, 6.12), (.3, 0, 6.28), (.52, 0, 6.14)], [.56, .42, .27, .16, .05], snow)
        with group((-.12, -.1, 5.9), (0, -10, 0)):
            tube([(0, 0, 0), (0, 0, 1.0)], .07, gilt); ball((0, 0, 1.04), .13, gilt)
            slab([(0, .98), (-.36, .94), (-.98, .7), (-.36, .46), (0, .42)], .1, comb, (-.06, 0, 0), bevel=.03)
    for x, z, s, y in ((-2.66, 4.1, 1.8, -1.3), (2.62, 5.0, 1.7, -1.3), (3.02, 3.0, 1.1, -1.9)):
        cloud([(x - .46 * s, y, z, .27 * s), (x - .06, y - .05, z + .17 * s, .42 * s), (x + .42 * s, y, z + .04, .31 * s), (x + .12, y - .12, z - .08, .32 * s), (x - .24 * s, y - .1, z - .1, .26 * s)], sky)

def on_the_boil():
    pan()
    ball((0, 0, .98), (.95, .95, .16), custard)
    with group((-.06, 0, 1.3), (0, -17, 0)): pan_lid()
    cloud([(.98, -.3, 1.42, .17), (1.2, -.28, 1.66, .24), (1.0, -.2, 1.98, .3), (1.36, -.2, 2.1, .3), (1.12, -.1, 2.42, .4), (.72, -.1, 2.52, .3), (1.5, -.1, 2.56, .3), (1.0, 0, 2.86, .33), (1.36, 0, 2.86, .28)], steam)

def boiling_over():
    flames(1.0, 8, .98, -.26, -.44, 3)
    pan()
    foam = [(.62 * cos(a), .62 * sin(a), 1.22, .42) for a in (2 * pi * k / 8 for k in range(8))] + [(0, 0, 1.4, .6), (-.3, 0, 1.62, .4), (.34, 0, 1.56, .42)]
    for deg, foot, r in ((-168, .62, .19), (-140, .22, .23), (-112, .66, .2), (-86, .1, .25), (-56, .52, .2), (-32, .2, .22), (-8, .66, .19)):
        a = radians(deg); R = 1.1
        foam += run([(.75 * cos(a), .75 * sin(a), 1.3), (R * cos(a), R * sin(a), 1.2), (R * cos(a), R * sin(a), (1.1 + foot) / 2), (R * cos(a), R * sin(a), foot)], [.26, .24, r * .85, r * 1.2])
    goo(foam, custard, .05)
    rnd = random.Random(8)
    for i in range(34):
        a = pi + pi * rnd.random(); u = rnd.random(); r = 1.06 * math.sqrt(1 - u * .75)
        ball((r * 1.04 * cos(a), r * 1.04 * sin(a), 1.2 + .52 * u), .08 + .12 * rnd.random(), froth)
    with group((.08, .05, 1.92), (8, 21, 0)): pan_lid()
    for x, z, r in ((-1.22, 1.72, .2), (-1.0, 2.2, .15), (-1.42, 2.24, .12), (1.36, 1.52, .16), (1.5, 1.94, .2), (1.24, 2.34, .12)): ball((x, -.1, z), r, froth)

def smoke_alarm():
    pie(r=1.24, h=.5, top=.3, tin=steel, lid=burnt, edge=burnt, slits=ember, waves=11)
    goo([(0, -.05, .92, .3), (.16, 0, 1.2, .36), (-.2, 0, 1.48, .42), (.24, .05, 1.74, .42), (-.4, .1, 1.98, .4), (.7, .1, 2.06, .38), (-.98, .15, 2.24, .36), (0, .1, 2.1, .4), (1.24, .15, 2.36, .34)], smoke, .06)
    cloud([(-.2, -.12, 1.42, .4), (.42, -.12, 1.62, .42), (-.62, -.1, 1.86, .4), (.98, -.05, 2.04, .4), (-1.16, 0, 2.2, .36), (1.44, .05, 2.34, .3), (.1, -.1, 1.1, .3), (-1.52, .05, 2.4, .24)], smoke)
    cloud([(-.62, -.2, 1.3, .15), (.92, -.2, 1.5, .16)], smoke_dark)
    box((0, .5, 4.0), (4.5, 1.1, .26), timber, bevel=.08)
    box((0, .5, 3.82), (4.3, 1.0, .14), porcelain, bevel=.05)
    with group((0, -.25, 3.16), (126, 0, 0)):
        lathe([(0, -.55), (0, -.55), (1.2, -.55), (1.3, -.4), (1.32, 0), (1.2, .14), (.96, .24), (.5, .31), (0, .32)], plastic)
        ring((0, 0, -.12), 1.32, .1, gilt)
        for i in range(20):
            with group((0, 0, 0), (0, 0, 18 * i)): box((.9, 0, .25), (.34, .085, .1), ink, (0, 20, 0), .035)
        ring((0, 0, .27), .56, .045, gilt); ball((0, 0, .28), (.27, .27, .2), lamp)
    for s in (-1, 1):
        for r, w in ((1.72, 15), (2.1, 17)): ring((0, -.5, 2.9), r, .1, comb, (90, 0, 0), start=-w if s > 0 else 180 - w, end=w if s > 0 else 180 + w)

def fire_brigade():
    # Side on, so the tall comb and the long brim down the neck make the shape.
    with group((-.12, 0, 1.0), (0, 0, 0), 1.2):
        with group((0, 0, 0), (-9, 0, -62)):
            lathe([(.86, 0), (.9, .1), (.9, .34), (.82, .74), (.58, 1.08), (.28, 1.22), (0, 1.25)], helmet_brass, size=(.94, 1.12, 1), sharp=None)
            def brim(a, u, r, z):
                k = .5 - .5 * sin(a); reach = .17 + .26 * k ** 3 + .5 * (1 - k) ** 3
                return .84 + (r - .84) / .4 * reach, z - (.3 + .5 * (1 - k)) * reach * max(0, (r - .84) / .4) ** 1.4
            lathe([(.84, .2), (1.0, .2), (1.18, .17), (1.24, .11), (1.2, .05), (1.0, .06), (.84, .06)], polished, size=(.94, 1.12, 1), wob=brim, sharp=None)
            ring((0, 0, .24), .9, .08, bronze).scale = (.94, 1.12, 1)
            sweep = [pi * (.07 + .84 * i / 22) for i in range(23)]
            arch = [(-1.14 * cos(t), .24 + 1.5 * sin(t)) for t in sweep]
            inner = [(-.84 * cos(t), .24 + .98 * sin(t)) for t in sweep]
            slab(arch + inner[::-1], .2, polished, rot=(0, 0, 90), bevel=.06)
            for t in (pi * q for q in (.3, .42, .54, .66, .78)): ball((0, cos(t) * 1.0, .24 + 1.25 * sin(t)), (.14, .085, .085), helmet_brass)
            with group((0, -1.04, .5), (-12, 0, 0)):
                slab([(-.32, .0), (0, -.32), (.32, .0), (.34, .36), (.15, .32), (0, .56), (-.15, .32), (-.34, .36)], .14, polished, bevel=.045)
                ball((0, -.08, .06), (.18, .09, .18), garnet)
    pool = []
    for i in range(16):
        a = 2 * pi * i / 16; pool += [(.86 * cos(a) - .1, .86 * sin(a), .84, .4), (.86 * cos(a) - .1, .86 * sin(a), .42, .4)]
    for deg, r, z in ((-172, 1.1, .2), (-146, 1.18, .12), (-116, 1.14, .2), (-88, 1.24, .1), (-58, 1.14, .2), (-28, 1.12, .14)):
        a = radians(deg); pool += run([(1.04 * cos(a) - .1, 1.04 * sin(a), .92), (1.02 * r * cos(a) - .1, 1.02 * r * sin(a), .5), (r * cos(a) - .1, r * sin(a), z)], [.27, .22, .29])
    goo(pool, custard, .05)
    tube([(1.0, .5, .1), (-.4, 1.1, .1), (-1.6, .4, .1), (-1.42, -.75, .12), (-.4, -1.42, .12), (.7, -1.4, .16), (1.42, -1.0, .42), (1.6, -.9, .9), (1.56, -.9, 1.45)], .185, hose_red)
    with group((1.56, -.9, 1.42), (0, 7, 0)):
        lathe([(0, 0), (.23, 0), (.24, .1), (.16, .2), (.11, .5), (.18, .54), (.18, .63), (0, .63)], polished)
        jet = run([(0, 0, .56), (0, 0, .8), (0, 0, 1.05)], [.14, .17, .27]) + [(0, 0, 1.3, .38)]
        for deg, far, r in ((4, .74, .11), (32, .66, .09), (58, .86, .12), (88, .72, .09), (116, .9, .12), (146, .7, .09), (174, .84, .12)):
            a = radians(deg); at = lambda q: (q * cos(a), -.05, 1.3 + q * sin(a))
            jet += run([at(.2), at(far * .6), at(far)], [.22, .1, r])
        goo(jet, custard, .035)
        for deg, far, r in ((20, 1.04, .1), (74, 1.14, .09), (131, 1.12, .11)): ball((far * cos(radians(deg)), -.05, 1.3 + far * sin(radians(deg))), r, custard)

def curdled():
    rnd = random.Random(12)
    shell = [(0, 0), (0, 0), (.6, 0), (.62, .1), (.95, .3), (1.24, .7), (1.36, 1.16), (1.4, 1.24), (1.4, 1.24), (1.26, 1.24), (1.26, 1.24), (1.16, .74), (.86, .42), (0, .3)]
    bowl = lathe(shell, [porcelain, sky_blue], bands=[(.5, .72, 1), (.88, 1.08, 1), (1.2, 1.3, 1)], steps=7, turns=120)
    zig = [(.06, .12), (.26, .34), (.02, .52), (.3, .78), (.04, .98), (.22, 1.6), (.86, 1.6), (.44, 1.04), (.62, .82), (.3, .54), (.44, .36)]
    cut = slab(zig, 2, porcelain, (0, -1.1, 0), bevel=0)
    b = bowl.modifiers.new('Crack', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    cut.hide_render = True
    for pts, w in (([(.05, .96), (-.2, .84), (-.3, .98), (-.56, .84), (-.66, .92)], .035), ([(.6, .8), (.76, .66), (.86, .8), (1.02, .72)], .03), ([(.04, .5), (-.14, .4), (-.26, .5)], .03)):
        P = []
        for x, z in pts:
            r = 1.0 + (z - .3) * .62; P.append((x, -math.sqrt(max(.01, r * r - x * x)) - .02, z))
        tube(P, w, ink, steps=1, sides=8)
    lathe([(0, .4), (.72, .4), (.98, .74), (1.12, 1.1), (0, 1.14)], ink, steps=2)
    for i in range(50):
        a = i * 2.4; r = 1.08 * math.sqrt((i + .3) / 50); s = .14 + .16 * rnd.random()
        ball((r * cos(a), r * sin(a), 1.28 - .16 * r * r + .16 * rnd.random()), (s * 1.12, s, s * .92), curd, (0, 0, rnd.random() * 180))
    for x, z, s in ((.42, 1.08, .2), (.34, .82, .15), (.5, 1.28, .2)): ball((x, -1.0, z), s, curd)
    goo(run([(.36, -1.12, .86), (.3, -1.02, .5), (.28, -1.0, .1)], [.1, .11, .2]) + [(-.02, -1.1, .02, .22), (.62, -1.15, .02, .24), (.98, -1.0, .02, .17), (-.36, -1.0, .02, .15)], whey, .04)
    for x, y, s in ((1.12, -.95, .17), (.7, -1.25, .15), (-.62, -1.05, .16)): ball((x, y, .1), s, curd)

def stuffed():
    rnd = random.Random(5)
    goo([(0, .2, .82, .98), (-.3, .2, .75, .8), (.3, .2, .75, .8), (0, -.02, 1.6, .5), (0, -.1, 1.98, .5)], feather, .06)
    for x, ang, l in ((.98, 62, .8), (.95, 38, .95), (.86, 14, .8)): plume((x - .1, .5, 1.0), l, .24, feather_shade if ang == 38 else feather, (-8, ang, 0), .1)
    with group((0, -.1, 1.98), size=1.14): face(1.0, 1.35, (0, 0, 0))
    for i in range(12):
        a = 2 * pi * i / 12; r = .56
        lathe([(.15, 0), (.1, .16), (0, .34)], feather, (r * cos(a) * 1.05, -.72 + .1 * sin(a), .74 + r * sin(a)), (90 - 52 * sin(a), 52 * cos(a), 0), (1, .5, 1), sharp=None)
    for i in range(44):
        a = i * 2.4; r = .54 * math.sqrt(i / 44); s = .13 + .08 * rnd.random()
        ball((r * cos(a) * 1.05, -1.08 + .5 * r * r, .72 + r * sin(a)), s, sage if i % 9 == 4 else stuffing)
    for x, y, z, s in ((-.3, -1.3, .22, .2), (.05, -1.42, .12, .23), (.4, -1.3, .2, .19), (-.66, -1.2, .06, .17), (.76, -1.2, .06, .18), (-.05, -1.3, .42, .2), (.3, -1.5, -.04, .15), (-.36, -1.5, -.04, .16)):
        ball((x, y, z), s, stuffing)
    for x, z, s in ((-1.3, 1.1, .17), (-1.42, .55, .13), (1.34, 1.04, .16), (1.46, .5, .14), (-1.18, 1.62, .12), (1.2, 1.6, .13)): ball((x, -.6, z), s, sage if s < .125 else stuffing)
    for s in (-1, 1):
        for d in (-34, 0, 34):
            a = radians(d); tube([(s * .72, -.95, .02), (s * (.95 + .1), -1.2, .12 + .0), (s * .98 + .26 * sin(a), -1.3, .16 + .26 * cos(a))], .06, beak)

def hendemonium():
    P, R = [], []
    for i in range(56):
        u = i / 55; a = -u * 2 * pi * 5.4; r = .1 + 1.2 * u ** 1.25
        P.append((r * cos(a) + .16 * sin(u * 5), r * sin(a) * .9, u * 3.1 - .5)); R.append(.1 + .17 * u)
    tube(P, R, wind, steps=5)
    tube([(x * 1.08, y * 1.08, z + .2) for x, y, z in P[4:-1]], [r * .45 for r in R[4:-1]], wind_pale, steps=5)
    for at, rot, s in (((.05, -.3, 2.3), (-6, -7, 10), 1.12), ((-.92, -.95, .98), (0, -30, -48), .96), ((.98, -1.05, 1.2), (0, 96, 30), .92)):
        with group(at, rot, s): hen(.8, 1.15)
    for x, z, rot, l, m, q in ((-1.05, 2.72, -38, 1.0, golden, porcelain), (1.2, 2.5, 58, 1.0, feather, golden), (-1.0, -.02, -104, .95, feather, golden), (.62, -.12, 98, .95, golden, porcelain)):
        plume((x, -.4, z), l, .24, m, (0, rot, 0), .22, q)

# name, maker, how much of the cell it fills, how far the camera looks down
MEDALS = [
    ('double', double, .8, 24), ('triple', triple, .88, 14), ('quadruple', quadruple, .9, 24),
    ('custardgeddon', custardgeddon, .95, 14), ('pielimanjaro', pielimanjaro, 1.0, 12),
    ('on-the-boil', on_the_boil, .84, 16), ('boiling-over', boiling_over, .9, 16), ('smoke-alarm', smoke_alarm, .94, 16),
    ('fire-brigade', fire_brigade, 1.0, 18), ('curdled', curdled, .9, 24), ('stuffing', stuffed, .89, 12), ('hendemonium', hendemonium, 1.0, 12),
]

# ---------------------------------------------------------------- light and camera
def light(at, target, size, power, colour):
    d = bpy.data.lights.new('Lamp', 'AREA'); d.energy = power; d.color = colour
    if isinstance(size, tuple): d.shape = 'RECTANGLE'; d.size, d.size_y = size
    else: d.shape = 'DISK'; d.size = size
    o = bpy.data.objects.new('Lamp', d); sc.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()
light((-5, -7, 9), (0, 0, 1), 4.5, 1500, (1, .80, .56))      # the warm lamp, upper left, as every prop has
light((6, 2, 6), (0, 0, 1), 4, 900, (.50, .66, 1))           # cool window behind the right shoulder
light((1.5, -10, 2.5), (0, 0, 1), 6, 260, (1, .74, .70))     # a little fill so the feet are not lost
light((-3, 5, 7), (0, 0, 1.4), 3, 700, (1, .72, .42))        # warm edge along the top
light((-4.5, -6, .6), (0, 0, .8), (.7, 5), 170, (1, .90, .74))  # a tall window for pots and glass to shine at
sc.world = bpy.data.worlds.new('Kitchen'); sc.world.use_nodes = True
nt = sc.world.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); rampn = nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], rampn.inputs[0]); nt.links.new(rampn.outputs[0], nt.nodes['Background'].inputs[0])
e = rampn.color_ramp.elements; e[0].position = 0; e[0].color = (.34, .17, .16, 1); e[1].position = .85; e[1].color = (.95, .72, .5, 1)
mid = e.new(.32); mid.color = (.42, .22, .24, 1)
nt.nodes['Background'].inputs[1].default_value = .75

cam = bpy.data.cameras.new('Camera'); cam.type = 'ORTHO'
eye = bpy.data.objects.new('Camera', cam); sc.collection.objects.link(eye); sc.camera = eye

def read(path):
    im = bpy.data.images.load(str(path), check_existing=False); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    w, h = im.size; a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1]
def write(path, a, kind='PNG', quality=100):
    h, w = a.shape[:2]; im = bpy.data.images.new('out', w, h, alpha=True, float_buffer=False)
    im.colorspace_settings.name = 'sRGB'; im.alpha_mode = 'STRAIGHT'
    im.pixels.foreach_set(np.ascontiguousarray(a[::-1], dtype=np.float32).ravel()); im.update()
    im.file_format = kind; im.save(filepath=str(path), quality=quality); bpy.data.images.remove(im)
def snap(path, px, samples):
    sc.render.resolution_x = sc.render.resolution_y = px; sc.cycles.samples = samples
    sc.cycles.use_denoising = samples > 8
    sc.render.filepath = str(path); bpy.ops.render.render(write_still=True); return read(path)

def frame(fill, pitch):
    """Look once with a tiny picture, then move the camera so the medal sits dead centre at its own size."""
    a = radians(pitch); back = Vector((0, -cos(a), sin(a)))
    eye.rotation_euler = (-back).to_track_quat('-Z', 'Y').to_euler(); eye.location = back * 30 + Vector((0, 0, 2)); cam.ortho_scale = wide = 14
    px = 420; al = snap(WORK / '_find.png', px, 4)[..., 3] > .2
    ys, xs = np.where(al)
    assert min(xs.min(), ys.min()) > 0 and max(xs.max(), ys.max()) < px - 1, 'this medal is too big for the first look'
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    u = wide / px; right = Vector((1, 0, 0)); up = eye.rotation_euler.to_matrix() @ Vector((0, 1, 0))
    eye.location += right * ((x0 + x1 - px) / 2 * u) + up * (-(y0 + y1 - px) / 2 * u)
    room = (CELL - 2 * (INK + EDGE + 1.5)) / CELL * fill
    cam.ortho_scale = max(x1 - x0, y1 - y0) * u / room

def grown(alpha, r):
    """Swell a shape by r pixels with a round brush."""
    out = alpha.copy(); H, W = alpha.shape
    for q in (r, r * .66, r * .33):
        for k in range(max(12, int(q * 5))):
            dx, dy = round(q * cos(2 * pi * k / max(12, int(q * 5)))), round(q * sin(2 * pi * k / max(12, int(q * 5))))
            ys, yd = slice(max(0, -dy), H - max(0, dy)), slice(max(0, dy), H - max(0, -dy))
            xs, xd = slice(max(0, -dx), W - max(0, dx)), slice(max(0, dx), W - max(0, -dx))
            np.maximum(out[yd, xd], alpha[ys, xs], out=out[yd, xd])
    return out

def finish(a):
    """Lift the colour a touch, put the dark line and its cream edge behind, and shrink to one cell."""
    rgb, al = a[..., :3].copy(), a[..., 3]
    grey = (rgb @ np.array([.299, .587, .114], dtype=np.float32))[..., None]
    rgb = np.clip(grey + (rgb - grey) * 1.08, 0, 1)
    solid = np.clip((al - .08) / .5, 0, 1)
    line, edge = grown(solid, INK * OVER), grown(solid, (INK + EDGE) * OVER)
    out = np.zeros(rgb.shape, np.float32) + np.array(srgb(EDGE_COLOUR), np.float32) * edge[..., None]
    out = out * (1 - line[..., None]) + np.array(srgb(INK_COLOUR), np.float32) * line[..., None]
    out = out * (1 - al[..., None]) + rgb * al[..., None]
    full = np.dstack([out, np.maximum(edge, al)])
    small = full.reshape(CELL, OVER, CELL, OVER, 4).mean((1, 3))
    small[..., :3] /= np.maximum(small[..., 3:], 1e-4); small[small[..., 3] < .004] = 0
    return np.clip(small, 0, 1)

cells = []
for name, make, fill, pitch in MEDALS:
    if ONLY and name not in ONLY: continue
    STACK[:] = [[]]; keep = set(sc.objects)
    make()
    bpy.context.view_layer.update()
    frame(fill, pitch)
    cell = finish(snap(WORK / '_big.png', CELL * OVER, SAMPLES))
    cells.append(cell)
    if KEEP: write(WORK / f'{name}.png', cell); shutil.copyfile(WORK / '_big.png', WORK / f'{name}-raw.png')
    for ob in [o for o in sc.objects if o not in keep]: bpy.data.objects.remove(ob, do_unlink=True)
    for me in [x for x in bpy.data.meshes if not x.users]: bpy.data.meshes.remove(me)
    print('medal:', name, flush=True)
if not ONLY:
    write(STRIP, np.concatenate(cells, axis=1), 'WEBP', 90)
    print('strip:', STRIP, STRIP.stat().st_size, 'bytes', flush=True)
for junk in ('_find.png', '_big.png'): (WORK / junk).unlink(missing_ok=True)
if not KEEP: shutil.rmtree(WORK, ignore_errors=True)
