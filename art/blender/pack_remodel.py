"""Stage complete sprites. The two visor styles share the same accessory animations."""
from pathlib import Path
import sys, json, subprocess, os
os.environ.setdefault('CK_PACK_WORKERS','6')
here = Path(__file__).resolve().parent
work = here.parents[1] / 'build' / 'remodel'
out = work / 'sprites'
def pack(name):
    key = name.replace('-open','Open')
    src = work / name
    meta = json.loads((src/'sheet.json').read_text())
    if name.endswith('-open'):
        common = work / name.split('-')[0]
        ref = json.loads((common/'sheet.json').read_text())
        assert meta['frames']==ref['frames'] and meta['rig']==ref['rig']
        for f in common.glob('*.png'):
            if not f.name.startswith('helm_') and not (src/f.name).exists():
                (src/f.name).hardlink_to(f)
    subprocess.run([sys.executable,str(here/'pack.py'),str(src),name+'.js',key,str(out)],check=True)
    s=(out/(name+'.js')).read_text()
    sheet=json.loads(s.split('||{},',1)[1].rsplit(');',1)[0])[key]
    if name=='chicken':
        assert set(sheet['chicks'])==set(meta['chicks'])
    else:
        for k in ('helms','plumes','pats','embs','blades'):
            assert set(sheet[k])==set(meta[k])
        for h in sheet['helms'].values():
            assert all(len(h[k]['r'])==len(meta['frames']) for k in ('base','mask','metal','armfreeBase','armfreeMask','armfreeMetal'))
        assert sheet['cape'] and sheet['rig']['version']==1
for name in sys.argv[1:] or ['chicken','hero','hero-open','knight','knight-open']:
    pack(name)
