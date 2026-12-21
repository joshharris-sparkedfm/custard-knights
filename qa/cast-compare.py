"""Check CPU and WebGL coverage after exporting both sets with --understudy."""
from pathlib import Path
import sys
from PIL import Image,ImageChops
import json
root=Path(sys.argv[1] if len(sys.argv)>1 else "build/raster");rows=[]
for p in sorted((root/'gpuCast').glob('*.webp')):
 a,b=[Image.open(root/k/p.name).getchannel("A").point(lambda v:255 if v>64 else 0) for k in ['gpuCast','cpuCast']]
 for j in range(6):
  for i in range(8):
   box=(384*i,384*j,(i+1)*384,(j+1)*384)
   gpu=a.crop(box);cpu=b.crop(box)
   intersection=ImageChops.darker(gpu,cpu).histogram()[255]
   union=ImageChops.lighter(gpu,cpu).histogram()[255]
   bounds=cpu.getbbox()
   assert bounds and union
   rows.append(dict(actor=p.stem,position=j,angle=i,coverage=round(intersection/union,5),gap=min(*bounds[:2],384-bounds[2],384-bounds[3])))
print(len(rows),min(x['gap'] for x in rows),min(x['coverage'] for x in rows),sum(x['coverage'] for x in rows)/len(rows))
print(sorted(rows,key=lambda x:x['coverage'])[:3])
(root/'cast-compare.json').write_text(json.dumps(rows,indent=1))
assert len(rows)==384 and all(x['gap']>0 and x['coverage']>.90 for x in rows)