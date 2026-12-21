"""Collect only the selected QA images and private review films. Never include player data or game binaries."""
from pathlib import Path
import hashlib, json, re, shutil, zipfile

root=Path(__file__).resolve().parents[1]
dest=root/'build'/'Steam-highhall'
source=root/'build'/'lantern'
gallery=(dest/'index.html').read_text(encoding='utf8')
out=dest/'Review'
out.mkdir(exist_ok=True)
assets={}
def include(path,target):
    local=out/target
    local.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(path,local)
    assets[target]=hashlib.sha256(local.read_bytes()).hexdigest()

shots=set(re.findall(r"""['"]((?:before|cpu|trio|softtrio|fields|company|direct|softplay)/[A-Za-z0-9-]+)['"]""",gallery))
assert len(shots)==39,len(shots)
shots.update(x.replace('before/','live/') for x in sorted(shots) if x.startswith('before/'))
for mode in ('ffa','teams','lks','kotp','heist','race','flags','hotpie'):
    for arena in ('courtyard','factory','frost','roof','bog','dungeon'):
        shots.add('allScenes64/'+mode+'-'+arena)
assert len(shots)==94
for shot in sorted(shots):
    include(source/(shot+'.png'),'shots/'+shot+'.png')
gallery=gallery.replace('../lantern/','shots/')
gallery=re.sub(r'<a href="[^"]+\.(?:zip|md)">[^<]+</a>', '', gallery)
for film in re.findall(r'href="([^"]+\.mp4)"',gallery):
    include(dest/film,'films/'+Path(film).name)
    gallery=gallery.replace('href="'+film+'"','href="films/'+Path(film).name+'"')
assert len(assets)==98 and '../' not in gallery
gallery=gallery.replace('File hashes','Review file hashes')
gallery=gallery.replace('</footer>',"""</footer>
<p>The arena tour uses this build. The prologue and Last Oven are silent story excerpts from Betas 61 and 62. Combat uses Beta 63. The music was added for the edits. Gameplay footage uses fixed simulation steps.</p>
<p>Private review only. Extract the entire folder and open index.html in a browser. This collection contains spoilers and does not include the Windows game.</p>""")
(out/'index.html').write_text(gallery,encoding='utf8')
assets['index.html']=hashlib.sha256((out/'index.html').read_bytes()).hexdigest()
(out/'manifest.json').write_text(json.dumps(assets,indent=2),encoding='utf8')
archive=dest/'Custard-Knights-Review-64.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_STORED) as z:
    for file in ['index.html','manifest.json']+sorted(set(assets)-{'index.html'}):
        z.write(out/file,arcname='Custard Knights Review/'+file)
with zipfile.ZipFile(archive) as z:
    assert len(z.namelist())==100 and z.testzip() is None
    for name,digest in assets.items():
        assert hashlib.sha256(z.read('Custard Knights Review/'+name)).hexdigest()==digest
print(archive.name,archive.stat().st_size,hashlib.sha256(archive.read_bytes()).hexdigest())