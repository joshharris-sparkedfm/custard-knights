"""Private review packet. Run after node qa/chapel-gallery.cjs from project root."""
from pathlib import Path
import hashlib, json, re, zipfile
from datetime import datetime, timezone

base = Path('build/Steam-chapel')
photos = base.parent/'chapel'
root = 'Custard Knights Review'
zip_path = base/'Custard-Knights-Review-83.zip'
extract = base/'review-extracted'
assert not zip_path.exists() and not extract.exists()
files = {}
pages = {}
for name in ('index.html', 'Wardrobe.html', 'Oven-Watch.html'):
    html = (base/name).read_text(encoding='utf-8')
    for item in re.findall(r'(?:href|src)="\.\./chapel/([^"]+)"', html):
        files['views/'+item] = photos/item
    html = html.replace('../chapel/', 'views/').replace('../../release/ART-TO-STEAM.md', 'Playtest.txt').replace('>Steam plan</a>', '>Playtest notes</a>')
    assert '../' not in html
    pages[name] = html.encode('utf-8')
groups = json.JSONDecoder().raw_decode(pages['index.html'].decode().split('const groups=')[1])[0]
assert len(groups)==32 and sum(len(row['list']) for row in groups)==341
for row in groups:
    assert '83' in row['now']
    for folder in (row['old'], row['now']):
        for name in row['list']:
            files['views/'+folder+'/'+name] = photos/folder/name
for mount in ('foot82', 'pony82', 'steve82'):
    for sheet in (photos/mount).glob('*.jpg'):
        files['views/'+mount+'/'+sheet.name] = sheet
assert len([p for p in files if p.endswith('.jpg')])==30
for film in ('Embers-Tour.mp4', 'The-Seventh-Place.mp4'):
    files[film] = base/film
pages['Playtest.txt'] = """CUSTARD KNIGHTS   /   EMBERS   /   PRIVATE WINDOWS PLAYTEST
18 December 2026

Extract the entire folder and open index.html in a browser.
This packet contains the offline review. The playable game is a separate ZIP.

Start with the one-minute film. The first 48 seconds compare the Great Hall,
six arenas and 50 vs 50 Siege. The last 12 seconds show Oven Watch bosses.
Both games ran in fixed time steps. The film uses the game's score.
The ending film reveals the story outcome.

Choose a collection, then a scene. Drag the picture or the slider. The
version numbers under the picture identify the earlier reference and the
Embers capture. The two arrow buttons move between views.
All 341 pairs use the Beta 83 package for the later view. Earlier versions
vary where a feature first appeared after Beta 65. Some outcomes and camera
poses were staged for comparison. The 30 wardrobe sheets are from Beta 82.
The rig and outfit data were checked against Beta 83.

In the Windows game try Quick Brawl > Horde for solo with three bots.
For local co-op use Play with Friends > Horde. Join with F and J. Swing
near a build site. Protect the oven and beat a boss every fifth wave.
The three house choices return in Quick Brawl. Story follows Custard Knights.

Please record the build, display size, mode, wave, inputs, and last action
if a fault occurs. Test the difficulty of the oven with a second player.
Check the timing of pecks, the story choices, and the way the party returns
after a loss. Pressing Down from Resume can focus Quit. Confirm deliberately.

Independent networks, physical pads, lower-end PCs and the originally
reported intermittent crash still need verification. Private review only.
""".replace('\n','\r\n').encode()
def digest(b):
    return hashlib.sha256(b).hexdigest()
checks = {}
with zipfile.ZipFile(zip_path,'x') as z:
    for name in sorted(set(pages)|set(files)):
        assert '..' not in name and not Path(name).is_absolute()
        data = pages[name] if name in pages else files[name].read_bytes()
        checks[name] = digest(data)
        z.writestr(root+'/'+name, data)
extract.mkdir()
with zipfile.ZipFile(zip_path) as z:
    assert len(z.namelist())==len(checks)
    z.extractall(extract)
for name, expected in checks.items():
    assert digest((extract/root/name).read_bytes())==expected
with zip_path.open('rb') as stream:
    h=hashlib.sha256()
    for chunk in iter(lambda:stream.read(1048576),b''):h.update(chunk)
report=dict(verifiedUTC=datetime.now(timezone.utc).isoformat(), filename=zip_path.name,
            bytes=zip_path.stat().st_size,sha256=h.hexdigest(),files=len(checks),pairs=341,
            sheets=30,films=2)
print(report)
with (base/'review-manifest.json').open('x') as f:json.dump(dict(**report,checks=checks),f,indent=2)
