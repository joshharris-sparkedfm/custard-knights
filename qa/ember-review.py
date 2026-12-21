from pathlib import Path
import json,re
base=Path(__file__).resolve().parents[1]/'build'
out=base/'Steam-ember'
zipname=json.loads((out/'manifest.json').read_text())['file']
labels=['The Uninvited Guest','The Last Oven','The Borrowed Shield','The Biscuit Test','Half a Bun','The Millers’ Price','A Very Bad Horse','The Seventh Place']
ids=json.loads((base/'ember/edition/review.json').read_text())['chapters']
assert len(ids)==len(labels)==8
from shutil import copyfile
copyfile(Path(__file__).with_name('windows-faults.ps1'),out/'windows-faults.ps1')
guide=(base.parent/'release/RELAY-PLAYTEST.md').read_text('utf8').split('## Operator notes')[0].replace('# ','').replace('**','')
guide+='If the game closes unexpectedly, note the time and last action. The optional windows-faults.ps1 file reads local Custard Knights error records. It sends nothing. If your PowerShell policy allows it, run .\\windows-faults.ps1 from this folder and review the output before sharing it.\n'
(out/'Two-PC-playtest.txt').write_text(guide.replace('\n#A','\nA'),'utf8')
for js in ('armour-kit.js','armour.js','collection-art.js'):
 copyfile(base.parent/'game'/js,out/js)
grid=json.loads((base/'ember/matrix/matrix.json').read_text())['grid']
bench=Path(__file__).with_name('ember-fitting.html').read_text(encoding='utf8').replace('GRIDDATA',json.dumps(grid))
groups=[
 ('Plate, cloth and motion','The Blender shading pass is baked into each plate. Compare the spoon from both sides, inspect the plume silhouettes and check how the sword hand moves.',{label:'outfits/'+k for label,k in [('Turn','turn'),('Armour','gear'),('Combat','motion'),('Birds and riders','companions'),('Spoon and salutes','salutes'),('Story','story')]}),
 ('The costume sheets','Select a house and mount, then open the image at full size. These 30 sheets show 20,640 samples. The separate 64 × 64 pixel scan assessed 63,866,880 static views.',{h+' · '+m+' '+str(i+1):folder+'/'+house+'-'+str(i)+'.jpg' for h,house in [('Custard','custardia'),('Rice','rice'),('Angel','angel')] for m,folder,n in [('Foot','foot',2),('Bramble','pony',4),('Steve','steve',4)] for i in range(n)}),
 ('Inside the chapter book','Later chapters show an unlocked test save. The opening uses a fresh profile.',{'First visit':'edition/opening',**{name:'edition/page-'+k for name,k in zip(labels,ids)},'Bran':'edition/story-guard','Rind':'edition/story-rind'}),
 ('What you brought home','Your campaign starts with a promise to protect the Golden Spoon. Choose who gets cover. Leave a bun on the bridge. At home, check the covered tray before speaking to Mabel to see what came back.',{'Pip safe':'story/outcome-banquet','Your choice':'story/aftermath-phase-0','Receipt':'story/outcome-puddings','The bridge':'story/bridge-leg-3','Winch':'story/rind-phase-3','Parcel · spoiler':'story/parcel','Supper · spoiler':'story/spoon'}),
 ('Two players, three battlefields','Two scripted game clients on one PC with the other seats played by bots. The second client had 90 ms added round-trip delay.',{label+' · '+who:'verification/'+mode+'-'+cam for mode,label in [('brawl','Brawl'),('ctf','Flags'),('siege','Siege')] for cam,who in [('host','Bran'),('swing','Pip')]}),
 ('The battlefield','Practice at three team sizes. The same movement, blade and shield rules carry through the field. Faction objectives and specialist roles remain.',{'Bramley Fair':'live/brawl','Three Mills Ford':'live/ctf','The Twin Locks':'live/siege'}),
 ('The six arenas','Choose a setting to inspect the in-game lighting.',{key.title():'gpu/ffa-'+key for key in ['courtyard','factory','frost','roof','bog','dungeon']})]
content="""<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Armour and light · Custard Knights</title>
<style>
*{box-sizing:border-box}body{background:#170f1c;color:#fff0d5;font:17px/1.5 system-ui;margin:0}
main{width:min(1120px,94vw);margin:0 auto 70px}header{background:linear-gradient(90deg,#170e20 2%,#281425dc 38%,transparent 97%),url('../ember/story/outcome-banquet.png') center/cover;padding:clamp(35px,7vw,95px) 5%;border-bottom:1px solid #bf8653}
small{color:#f2bf7b;letter-spacing:2px;font-weight:800}h1,h2{font-family:Georgia,serif;font-weight:600;color:#ffdf9c;line-height:1.03;margin:.3em 0}h1{font-size:clamp(38px,7vw,83px)}h2{font-size:clamp(28px,4.6vw,45px);margin-top:54px}
p{max-width:780px;color:#e4ccbc}header p{max-width:490px;color:#fff3df;text-shadow:0 1px 4px black}
a{color:#ffcd86}button,.play{cursor:pointer;display:inline-block;border-radius:7px;border:1px solid #84594d;color:#ffebce;background:#352033;padding:10px 15px;font:700 15px system-ui;text-decoration:none}
button[aria-pressed=true],.play{background:#982f26;border-color:#edb858}button:focus-visible,a:focus-visible{outline:3px solid #ffcc7f}nav{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:15px}img,video{display:block;width:100%;height:auto;border-radius:12px;background:#221625;border:1px solid #82543d}footer{margin-top:40px;border-top:1px solid #80573c;padding-top:14px}
select{background:#402331;border:1px solid #b87e51;color:#fff1ce;font-size:16px;padding:.6em;border-radius:6px;margin:0 12px}
</style><main><header><small>PRIVATE WINDOWS PLAYTEST &nbsp; / &nbsp; BETA 37</small><h1>Custard Knights</h1>
<p>Six places at the royal banquet. Mabel always sets seven. Tonight someone has come to claim the spare.</p>
<a class="play" href="ARCHIVE">Get the Windows build</a> <a class="play" href="#armoury">Try the armour</a></header>
<h2>From Quick Brawl to the siege</h2>
<p>Three playable houses, eight arena modes and three 100-fighter practices. This 41-second recording uses scripted controls and the track Banners of Buttergold.</p>
<video controls preload="metadata" poster="../ember/live/siege.png" src="Field-Tour.mp4"></video>
<h2>Play as a Custard Knight</h2><p>30 seconds of scripted Story gameplay from the Windows package, scored with The Seventh Tray. Includes the final siege.</p>
<video controls preload="metadata" poster="../ember/edition/story-guard.png" src="Seventh-Place.mp4"></video>
<h2>One set of controls</h2><p>Quick Brawl and Faction Front share Swing, Dash and Block. Hold Swing through recovery, then release for a heavy sword strike. Swing as a dash lands for a thrust. Press Swing while blocking for a shield bash. Faction abilities use Q or Y by default. See the pause menu for your current bindings.</p>""".replace('ARCHIVE',zipname)
content+=bench
content+='<h2>Try a remote room</h2><p>Use two Windows PCs on separate networks. On both, open Play with Friends → Online room. Select Host a room on the first. On the other, enter its code and choose Join. Check the connection label and round-trip time, then start the brawl. <a href="Two-PC-playtest.txt">Full instructions</a></p>'
for title,body,items in groups:
 content+='<section><h2>'+title+'</h2><p>'+body+'</p><nav>'
 first=None
 for name,img in items.items():
  src='../ember/'+img+('' if img.endswith('.jpg') else '.png')
  content+='<button aria-pressed="'+str(first is None).lower()+'" data-img="'+src+'">'+name+'</button>'
  first=first or src
 content+='</nav><a href="'+first+'"><img src="'+first+'" alt="'+title+'"></a></section>'
content+="""<section id="matrix"><h2>Inspect all 48 matchups</h2>
<p>Pick a mode and arena to see a full frame from the Windows build. <a href="../ember/overview.jpg">View all 48 together</a></p>
<nav><label>Mode <select id="rules"></select></label><label>Arena <select id="arena"></select></label></nav>
<a id="full"><img id="match" alt="Arena inspection"></a></section>
<footer><p>Extract the full archive and launch Custard Knights.exe. The intermittent native crash is still under investigation. Separate-machine testing and a wider internet playtest are still due.</p>
<a href="manifest.json">File hashes</a> · <a href="../../release/ART-TO-STEAM.md">Steam plan</a> · <a href="../Steam-bell/index.html">Earlier build</a></footer>
</main><script>
const rules=document.getElementById('rules'),arena=document.getElementById('arena');
for(const [key,name] of Object.entries({ffa:'Free for all',teams:'Teams',lks:'Last knight',kotp:'King of the pudding',heist:'Heist',race:'Race',flags:'Flags',hotpie:'Hot pie'}))rules.add(new Option(name,key));
for(const key of ['courtyard','factory','frost','roof','bog','dungeon'])arena.add(new Option(key[0].toUpperCase()+key.slice(1),key));
function inspect(){
 const img=document.getElementById('match');
 img.alt=rules.selectedOptions[0].text+' on '+arena.selectedOptions[0].text;
 img.src=document.getElementById('full').href='../ember/gpu/'+rules.value+'-'+arena.value+'.png';
}
rules.onchange=arena.onchange=inspect;inspect();
for(const section of document.querySelectorAll('section:not(#matrix)')){
 const buttons=section.querySelectorAll('button');
 for(const b of buttons)b.onclick=()=>{
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===b));
  const img=section.querySelector('img');img.alt=b.textContent;img.src=section.querySelector('a').href=b.dataset.img;
 };
}
</script></html>"""
for mode in ['ffa','teams','lks','kotp','heist','race','flags','hotpie']:
 for arena in ['courtyard','factory','frost','roof','bog','dungeon']:assert (base/'ember/gpu'/(mode+'-'+arena+'.png')).is_file()
for ref in re.findall(r'(?:data-img|src|href|poster)="([^"]+)"',content):assert ref.startswith('#') or (out/ref).is_file(),ref
(out/'index.html').write_text(content,'utf8')
