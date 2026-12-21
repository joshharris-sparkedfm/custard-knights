"""Build a self-contained comparison from both Windows review directories."""
from pathlib import Path
import json
import shutil

build = Path(__file__).resolve().parents[1] / 'build'
base = build / 'hearth'
destination = build / 'Steam-hearth' / 'audit'
destination.mkdir(parents=True, exist_ok=True)
shots = sorted((base / 'storyshots').glob('*.png'))
assert len(shots) == 13
for folder in ['storyshots', 'matrix']:
    shutil.copytree(base / folder, destination / folder, dirs_exist_ok=True)
shutil.copytree(build / 'lantern' / 'chapters', destination / 'before', dirs_exist_ok=True)
shutil.copy2(base / 'completion' / 'rounds.json', destination)
report = json.loads((destination / 'rounds.json').read_text())
assert report['packaged'] and not report['errors']
results = {r['mode'] + '-' + r['map']: r['seconds'] for r in report['finished'] if r['over'] and r['finite']}
assert len(results) == 48

html = """<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Custard Knights • The bakery to the winch</title>
<style>
@font-face{font-family:house;src:url('../REVIEWFONT')}
body{margin:0 auto 6rem;background:#21172f;color:#fcedd5;width:min(94%,1500px);font:17px/1.5 system-ui}
nav{padding:1rem 0;display:flex;gap:1.2rem;flex-wrap:wrap;border-bottom:1px solid #64445d}
h1,h2,a{color:#ffda88}h1,h2{font-family:house,Georgia,serif;line-height:1.1}h1{font-size:clamp(2rem,5vw,4rem);margin-bottom:.2em}
main{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
img{display:block;width:100%;margin-top:.5rem;border-radius:.4rem}img:hover{outline:2px solid #ffce72}
p{max-width:82ch}a{text-decoration:none}a:hover{text-decoration:underline}
small{font:700 13px system-ui;letter-spacing:.1em;color:#f5a697}
@media(max-width:740px){main{grid-template-columns:1fr}}
</style>
<nav><a href="../index.html">← Review gallery</a><a href="#venues">Arena matches</a>
<a href="storyshots/route.json">Campaign results</a><a href="rounds.json">Match results</a></nav>
<h1>From the bakery to the winch</h1>
<p>The same thirteen checkpoints across two builds. Select a frame for a full-size view. Compare the delivery table, the three pudding stands and the bridge gates.</p>
<p>Beta 20 was captured in Chrome. Beta 21 used the packaged renderer. A fresh save reached homecoming with eight victories. The test launched unlocked encounters in sequence and scripted movement, incoming projectiles and damage. It used the game’s objective and reward logic.</p>"""
def tile(folder, name, label):
    assert (destination / folder / name).is_file()
    return f'<a href="{folder}/{name}"><small>{label}</small><img loading="lazy" src="{folder}/{name}" alt="{label}"></a>'
for shot in shots:
    heading = shot.stem.split('-', 1)[1].replace('-', ' ').title()
    html += f'<h2>{heading}</h2><main>' + tile('before',shot.name,'BETA 20') + tile('storyshots',shot.name,'BETA 21') + '</main>'
html += """<h1 id="venues">Eight modes, six venues</h1>
<p>Each frame shows a match after 275 simulation steps. Elapsed times come from a separate accelerated run with one idle player and bots. All 48 matches reached a result.</p>"""
for mode,title in [('ffa','Free-for-all'),('teams','Red vs Blue'),('lks','Last Knight Standing'),('kotp','King of the Pie'),('heist','Pie Heist'),('race','Chicken Racing'),('flags','Flag Frenzy'),('hotpie','Hot Pie')]:
    html += f'<h2>{title}</h2><main>'
    for arena in ['courtyard','factory','frost','roof','bog','dungeon']:
        key = mode + '-' + arena
        html += tile('matrix',key+'.png',f'{arena.upper()} · {results[key]:.1f} s')
    html += '</main>'
font = next((destination.parent).glob('*.woff2'))
(destination / 'index.html').write_text(html.replace('REVIEWFONT',font.name)+'</html>',encoding='utf8')

