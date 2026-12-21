"""Pack the rendered sheet frames into tight atlases and write sprites/knight.js for the game.

Every layer is 85 frames (5 directions x 17). Each frame is cropped to its visible pixels and shelf-packed, so a small
part such as an emblem costs a few KB of decoded memory instead of a full 160px cell per frame. A layer is
{u: WebP data URL, r: [[x, y, w, h, ox, oy], ...]}: frame i is atlas rect (x, y, w, h) drawn at (ox, oy) inside its cell.
Layers:
  helms[h]  = {base, mask, metal}   body + helm; team parts grey (base), team coverage (mask), steel coverage (metal)
  plumes[p] = layer                 team-grey plume, held out by the body and a standard helm
  blades[b] = layer                 blade + hilt in true colours, held out by body, helm and cape
  cape      = layer                 team-grey cape, held out by body, helm and sword
  pats[p]   = layer                 cape pattern coverage (white)
  embs[k]   = layer                 chest and shield emblem in true colours
Data URLs keep file:// working and the canvas untainted."""
import base64, io, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'sheet')
OUTNAME = sys.argv[2] if len(sys.argv) > 2 else 'knight.js'; KEY = sys.argv[3] if len(sys.argv) > 3 else 'knight'
OUT = os.path.abspath(sys.argv[4]) if len(sys.argv) > 4 else os.path.join(HERE, '..', '..', 'sprites')
os.makedirs(OUT, exist_ok=True)
meta = json.load(open(os.path.join(SRC, 'sheet.json')))
n = len(meta['frames']); cell = meta['cell']
total = 0; decoded = 0

def frames(prefix, fname, white=False):
    out = []
    for i in range(n):
        f = os.path.join(SRC, f'{prefix}_{fname}_{i:03d}.png')
        if not os.path.exists(f):
            if i == 0: return None
            raise FileNotFoundError(f'Missing frame {i}/{n} from {prefix}_{fname}: {f}')
        with Image.open(f) as source:
            if source.size != (cell, cell):
                raise ValueError(f'Wrong cell size in {f}: {source.size}, expected {cell}x{cell}')
            im = source.convert('RGBA')
        if white: im = Image.merge('RGBA', (*[Image.new('L', im.size, 255)] * 3, im.split()[3]))
        out.append(im)
    return out

def pack(ims):
    """crop each frame to its alpha bbox (1px pad) and shelf-pack into a 1024-wide atlas"""
    global total, decoded
    crops = []
    for i, im in enumerate(ims):
        bb = im.split()[3].point(lambda a: 255 if a > 2 else 0).getbbox()
        if not bb: crops.append((i, None, None)); continue
        x0, y0, x1, y1 = max(0, bb[0] - 1), max(0, bb[1] - 1), min(cell, bb[2] + 1), min(cell, bb[3] + 1)
        crops.append((i, im.crop((x0, y0, x1, y1)), (x0, y0)))
    W = 2048 if cell > 200 else 1024; x = y = sh = 0; place = {}
    for i, c, o in sorted([c for c in crops if c[1] is not None], key=lambda c: -c[1].height):
        w, h = c.size
        if x + w > W: x = 0; y += sh; sh = 0
        place[i] = (x, y); x += w; sh = max(sh, h)
    H = max(1, y + sh); A = Image.new('RGBA', (W, H), (0, 0, 0, 0)); rects = []
    for i, c, o in crops:
        if c is None: rects.append([0, 0, 0, 0, 0, 0]); continue
        px, py = place[i]; A.paste(c, (px, py)); rects.append([px, py, c.width, c.height, o[0], o[1]])
    b = io.BytesIO(); A.save(b, 'WEBP', quality=92, method=6); total += len(b.getvalue()); decoded += W * H * 4
    return {'u': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), 'r': rects}, A

def build_layer(prefix, fname, white=False, need=True):
    ims = frames(prefix, fname, white)
    if ims is None:
        if need: print('missing', prefix, fname)
        return None, None
    return pack(ims)

# Optional parallel WebP encoding for full production bakes. Assemble the
# results below in metadata order, independent of completion order.
pending = {}
workers = int(os.environ.get('CK_PACK_WORKERS','1'))
if workers > 1:
    from concurrent.futures import ThreadPoolExecutor
    pool = ThreadPoolExecutor(max_workers=workers)
    for file in os.listdir(SRC):
        if not file.endswith('_000.png'): continue
        prefix, suffix = file[:-8].rsplit('_',1)
        white = suffix in ('mask','metal','armfreeMetal','armfreeMask')
        pending[prefix,suffix,white] = pool.submit(build_layer,prefix,suffix,white)

def layer(prefix, fname, white=False, need=True):
    job = pending.pop((prefix,fname,white),None)
    if job: return job.result()
    return build_layer(prefix,fname,white,need)

K = {'cell': cell, 'dirs': meta['dirs'], 'per': 0, 'anims': {}, 'helms': {}, 'plumes': {}, 'blades': {}, 'pats': {}, 'embs': {}}
o = 0
for an, cnt in meta['anims']: K['anims'][an] = [o, cnt]; o += cnt
K['per'] = o
anchor = None
for h in meta.get('helms', []):
    base, A = layer('helm_' + h, 'base')
    if base is None: continue
    if h == 'great':  # feet and head top from the south idle frame, in cell space
        r = base['r'][0]; anchor = (r[5] + r[3] - 6, r[5])
    ent = {'base': base, 'mask': layer('helm_' + h, 'mask', True)[0]}
    met = layer('helm_' + h, 'metal', True, need=False)[0]
    if met: ent['metal'] = met
    if meta.get('rig', {}).get('version') == 1:
        for suffix, white in (('armfreeBase', False), ('armfreeMask', True), ('armfreeMetal', True)):
            arm_layer = layer('helm_' + h, suffix, white)[0]
            if arm_layer is None:
                raise FileNotFoundError(f'Missing required arm-free layer for {h}: {suffix}')
            ent[suffix] = arm_layer
    K['helms'][h] = ent
for p in meta.get('plumes', []):
    L = layer('plume_' + p, 'plume')[0]
    if L: K['plumes'][p] = L
for b in meta.get('blades', []):
    L = layer('blade_' + b, 'solo')[0]
    if L: K['blades'][b] = L
L = layer('cape', 'solo')[0]
if L: K['cape'] = L
for p in meta.get('pats', []):
    L = layer('capepat_' + p, 'mask', True)[0]
    if L: K['pats'][p] = L
for k in meta.get('embs', []):
    L = layer('emb_' + k, 'solo')[0]
    if L: K['embs'][k] = L
for c in meta.get('chicks', []):
    base = layer('chick_' + c, 'base')[0]
    if base is None: continue
    if anchor is None: r = base['r'][0]; anchor = (r[5] + r[3] - 4, r[5])
    K.setdefault('chicks', {})[c] = {'base': base, 'mask': layer('chick_' + c, 'mask', True)[0]}
if 'scale' in meta: K['scale'] = meta['scale']
for key in ('faceRevision', 'visorStyle', 'motionRevision'):
    if key in meta: K[key] = meta[key]
if 'rig' in meta: K['rig'] = meta['rig']
K['anchorY'], K['topY'] = anchor
js = '// generated by art/blender/pack.py from art/blender/knight.py. Do not edit.\nwindow.CK_SPRITES=Object.assign(window.CK_SPRITES||{},' + json.dumps({KEY: K}, separators=(',', ':')) + ');\n'
open(os.path.join(OUT, OUTNAME), 'w').write(js)
print(f"packed {len(K['helms'])} helms, {len(K['plumes'])} plumes, {len(K['blades'])} blades, cape {'cape' in K}, {len(K['pats'])} patterns, {len(K['embs'])} emblems; "
      f"images {total // 1024} KB, js {len(js) // 1024} KB, all atlases decoded {decoded // 1048576} MB, anchor {anchor}")
