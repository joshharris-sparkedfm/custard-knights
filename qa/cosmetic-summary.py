"""Verify complete coverage. Only sample sheets are retained by the renderer."""
from pathlib import Path
import json
from PIL import Image
d=Path(__file__).resolve().parents[1]/'build/gilded/cosmetics'
cfg=json.loads((d/'grid.json').read_text())
rows=sorted([json.loads(line) for path in d.glob('worker-*.jsonl') for line in path.read_text().splitlines()],key=lambda row:row['i'])
size=cfg['size']
batch=cfg['N']**2
assert [r['i'] for r in rows]==list(range((cfg['count']+batch-1)//batch))
assert sum(r['num'] for r in rows)==cfg['count']
issues=[(r['i']*batch+j,n,e) for r in rows for j,n,e in r['bad']]
out=Image.new('RGB',(size*14,size*7),'#846889')
for i,r in enumerate(rows[::192]):
 with Image.open(d/('sheet-%s.png'%r['i'])) as im:
  assert im.width==size*cfg['N']
  for j in range(2):
   n=i*2+j
   row,col=divmod(n*71%batch,cfg['N'])
   c=im.crop((col*size,row*size,(col+1)*size,(row+1)*size))
   out.paste(c,(n%14*size,n//14*size),c)
out.save(d/'inspection.png')
stats=dict(count=cfg['count'],batches=len(rows),issues=issues,minimum=min(r['low'] for r in rows),maximum=max(r['high'] for r in rows),portraitJump=cfg['maxJump'])
(d/'summary.json').write_text(json.dumps(stats,indent=2))
print(stats)
assert not issues
