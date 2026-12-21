from pathlib import Path
import json,re
base=Path(__file__).resolve().parents[1]/'build'
out=base/'Steam-mantle'
zipname=json.loads((out/'manifest.json').read_text())['file']
labels=['The Uninvited Guest','The Last Oven','The Borrowed Shield','The Biscuit Test','Half a Bun','The Millers’ Price','A Very Bad Horse','The Seventh Place']
ids=json.loads((base/'mantle/edition/review.json').read_text())['chapters']
assert len(ids)==len(labels)==8
groups=[
 ('Inside the chapter book','Later chapters show an unlocked test save. The opening uses a fresh profile.',{'First visit':'edition/opening',**{name:'edition/page-'+k for name,k in zip(labels,ids)},'Bran':'edition/story-guard','Rind':'edition/story-rind'}),
 ('The bakery promise','Choose the flour for Alf or water for Pip. Their barricade blocks the first hit. The next blow costs one health point.',{'Choose':'pairedstory/aftermath-phase-0','Flour':'pairedstory/aftermath-phase-1','Defence':'pairedstory/puddings-phase-0','Bridge':'pairedstory/bridge-leg-3','Winch':'pairedstory/rind-phase-3'}),
 ('Two players, three battlefields','Two scripted game clients on one PC with the other seats played by bots. The second client had 90 ms added round-trip delay.',{label+' · '+who:'verification/'+mode+'-'+cam for mode,label in [('brawl','Brawl'),('ctf','Flags'),('siege','Siege')] for cam,who in [('host','Bran'),('swing','Pip')]}),
 ('The armour and the keeps','Three variants of the Blender keep, followed by practice in each district.',{'The three houses':'tour-mantle','Bramley Fair':'live/brawl','Three Mills Ford':'live/ctf','The Twin Locks':'live/siege'})]
content="""<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Seventh Place · Custard Knights</title>
<style>
*{box-sizing:border-box}body{background:#170f1c;color:#fff0d5;font:17px/1.5 system-ui;margin:0}
main{width:min(1120px,94vw);margin:0 auto 70px}header{background:linear-gradient(90deg,#170e20 2%,#281425dc 38%,transparent 97%),url('../mantle/edition/opening.png') center/cover;padding:clamp(35px,7vw,95px) 5%;border-bottom:1px solid #bf8653}
small{color:#f2bf7b;letter-spacing:2px;font-weight:800}h1,h2{font-family:Georgia,serif;font-weight:600;color:#ffdf9c;line-height:1.03;margin:.3em 0}h1{font-size:clamp(38px,7vw,83px)}h2{font-size:clamp(28px,4.6vw,45px);margin-top:54px}
p{max-width:780px;color:#e4ccbc}header p{max-width:490px;color:#fff3df;text-shadow:0 1px 4px black}
a{color:#ffcd86}button,.play{cursor:pointer;display:inline-block;border-radius:7px;border:1px solid #84594d;color:#ffebce;background:#352033;padding:10px 15px;font:700 15px system-ui;text-decoration:none}
button[aria-pressed=true],.play{background:#982f26;border-color:#edb858}button:focus-visible,a:focus-visible{outline:3px solid #ffcc7f}nav{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:15px}img,video{display:block;width:100%;height:auto;border-radius:12px;background:#221625;border:1px solid #82543d}footer{margin-top:40px;border-top:1px solid #80573c;padding-top:14px}
</style><main><header><small>PRIVATE WINDOWS PLAYTEST &nbsp; / &nbsp; BETA 35</small><h1>The Seventh Place</h1>
<p>Six places at the royal banquet. Mabel always sets seven. Tonight someone has come to claim the spare.</p>
<a class="play" href="ARCHIVE">Get the Windows build</a></header>
<h2>Play as a Custard Knight</h2><p>30 seconds of scripted Story gameplay from the Windows package, scored with The Seventh Tray. Includes the final siege.</p>
<video controls preload="metadata" poster="../mantle/edition/story-guard.png" src="Seventh-Place.mp4"></video>
<h2>One set of controls</h2><p>Quick Brawl and Faction Front share Swing, Dash and Block. Hold Swing through recovery, then release for a heavy sword strike. Faction abilities use Q or Y by default. See the pause menu for your current bindings.</p>""".replace('ARCHIVE',zipname)
for title,body,items in groups:
 content+='<section><h2>'+title+'</h2><p>'+body+'</p><nav>'
 first=None
 for name,img in items.items():
  src='../mantle/'+img+'.png'
  content+='<button aria-pressed="'+str(first is None).lower()+'" data-img="'+src+'">'+name+'</button>'
  first=first or src
 content+='</nav><a href="'+first+'"><img src="'+first+'" alt="'+title+'"></a></section>'
content+="""<footer><p>Extract the full archive and launch Custard Knights.exe. The intermittent native crash is still under investigation. The 100-client timing target is still open.</p>
<a href="manifest.json">File hashes</a> · <a href="../../release/ART-TO-STEAM.md">Steam plan</a> · <a href="../Steam-coronet/index.html">Earlier build</a></footer>
</main><script>
for(const section of document.querySelectorAll('section')){
 const buttons=section.querySelectorAll('button');
 for(const b of buttons)b.onclick=()=>{
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===b));
  const img=section.querySelector('img');img.alt=b.textContent;img.src=section.querySelector('a').href=b.dataset.img;
 };
}
</script></html>"""
for ref in re.findall(r'(?:data-img|src|href|poster)="([^"]+)"',content):assert (out/ref).is_file(),ref
(out/'index.html').write_text(content,'utf8')
