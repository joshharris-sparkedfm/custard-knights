from pathlib import Path
import json,re
base=Path(__file__).resolve().parents[1]/'build'
out=base/'Steam-coronet'
head=(base/'Steam-lanterns/index.html').read_text('utf8').split('<header>')[0].replace('The Seventh Guest · Beta 33','The Tournament Grounds · Beta 34')
content="""<style>
header {background:linear-gradient(90deg,#1a0f23 8%,#240d1de8 40%,#240d1d44),url(../../game/tour-grass.webp) center/cover}
header h1{font-size:clamp(42px,6.7vw,82px)}
button:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #ffda79;outline-offset:3px}
select{background:#412035;border:1px solid #bf7857;padding:10px;color:#ffe7bc;border-radius:7px;font:800 16px Nunito,system-ui;display:block;min-width:0;width:100%}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:18px 0}
video{aspect-ratio:16/9}
@media(max-width:640px){.three,.two{grid-template-columns:1fr}}
</style>
<header><div><small>PRIVATE PLAYTEST &nbsp; / &nbsp; WINDOWS &nbsp; / &nbsp; BETA 34</small>
<h1>Custard <span>Knights</span></h1>
<p>Six courts have opened for the tournament. Follow the Custard Knights in Story, or pick a rival house and fight for supper.</p>
<a class="cta" href="Custard-Knights-0.3.0-beta.34-Windows.zip">Windows build</a> &nbsp; <a href="#courts">Compare all arenas</a>
</div></header>
<main>
<h2>From the hall to the battlefield</h2>
<video controls playsinline preload="metadata" src="Tournament.mp4" poster="../coronet/display/pick-angel.png"></video>
<p>41 seconds of packaged game footage with scripted controls and bots, scored with <em>A Very Noble Food Fight</em>. The final three battles use local practice armies.</p>
<h2 id="courts">The tournament grounds</h2>
<p>Choose any of the 48 match settings. Drag the divider left to reveal Beta 34. The teams played separate matches, so positions and scores vary.</p>
<div class="two"><label>ARENA<select id="arena">
<option value="courtyard">Castle Courtyard</option><option value="frost">Frosty Keep</option><option value="dungeon">Dragon’s Larder</option><option value="bog">Custard Bog</option><option value="factory">Pie Factory</option><option value="roof">Rooftop Rumble</option>
</select></label>
<label>MODE<select id="mode"><option value="ffa">Free-for-all</option><option value="teams">Red vs Blue</option><option value="lks">Last Knight Standing</option><option value="kotp">King of the Pie</option><option value="race">Chicken Racing</option><option value="flags">Flag Frenzy</option><option value="heist">Pie Heist</option><option value="hotpie">Hot Pie</option></select></label></div>
<div id="compare" class="compare"><img id="old" alt="Earlier court"><img id="current" class="new" alt="Rebuilt court"><div class="edge"></div></div>
<div class="envelope"><small>BETA 33</small><input id="split" aria-label="Before and after divider" type="range" min="0" max="100" value="32"><small>BETA 34</small></div>
<p><a id="full">View full resolution</a></p>
<h2>Choose your colours</h2>
<p>Quick Brawl previews your equipped knight. On a controller, LB and RB cycle the three houses. Story always puts you in the Custard Knights.</p>
<nav id="houses"></nav><img id="show" class="plate" alt="Live menus">
<h2>Faction Front</h2>
<p>The bar under the score shows control of the square in Brawl, share of captures in Capture the Flag and keep health in Siege.</p>
<nav id="muster"></nav><img id="army" class="plate" alt="Practice match">
<h2>The armoury</h2>
<p>Thirty contact sheets cover 20,640 rendered views. Each sheet samples 240 armour combinations and 448 gear combinations. Open the image to inspect the full sheet.</p>
<div class="three"><label>HOUSE<select id="house"><option value="custardia">Custard Knights</option><option value="rice">Rice Pudding</option><option value="angel">Angel Delight</option></select></label>
<label>MOUNT<select id="mount"><option value="grid">On foot</option><option value="pony">Horse</option><option value="steve">Steve</option></select></label>
<label>VIEW<select id="angle"></select></label></div>
<a id="sheetLink"><img id="sheet" class="plate" alt="Outfit contact sheet" loading="lazy"></a>
<footer><small>17 DECEMBER 2026 &nbsp; / &nbsp; INTERNAL REVIEW</small>
<p>Extract the entire ZIP to a fresh folder and open Custard Knights.exe. The cause of the original intermittent crash remains unconfirmed. Keep the previous build available for comparison.</p>
<a href="manifest.json">Hashes</a> · <a href="../../release/ART-TO-STEAM.md">Steam plan</a> · <a href="../Steam-lanterns/index.html">Beta 33</a> · <a href="../Steam-lanterns/The-seventh-guest.mp4">Story edit with spoilers</a></footer>
</main>
<script>
const el=k=>document.getElementById(k);
const path='../coronet/';
function update(){
 const img=el('mode').value+'-'+el('arena').value+'.png';
 el('old').src=path+'baseline/'+img;el('full').href=el('current').src=path+'worlds/'+img;
}
el('mode').onchange=el('arena').onchange=update;update();
el('split').oninput=()=>el('compare').style.setProperty('--split',el('split').value+'%');el('split').oninput();
function options(id,target,items){
 const bar=el(id);
 for(const [label,img] of Object.entries(items)){
  const b=document.createElement('button');b.textContent=label;bar.append(b);
  b.onclick=()=>{for(const t of bar.children)t.setAttribute('aria-pressed',String(t===b));el(target).src=path+img+'.png'};
 }
 bar.firstChild.click()
}
options('houses','show',{'Custard Knights':'display/pick-custardia','Rice Pudding':'display/pick-rice','Angel Delight':'display/pick-angel','Friends':'display/party','Custom':'display/setup','Handheld':'menu/menu-640-360'});
options('muster','army',{'8 · Brawl':'fronts/brawl','40 · Capture the Flag':'fronts/ctf','100 · Siege':'fronts/siege'});
function dress(){el('sheetLink').href=el('sheet').src=path+el('mount').value+'/'+el('house').value+'-'+el('angle').value+'.jpg'}
el('house').onchange=el('angle').onchange=dress;
el('mount').onchange=()=>{
 const labels=el('mount').value==='grid'?['Front','Back']:['Right','Left','Guard','Back'];
 el('angle').replaceChildren(...labels.map((label,i)=>new Option(label,i)));dress()
};el('mount').onchange();
</script>"""
(out/'index.html').write_text(head+content,'utf8')
for ref in re.findall(r'(?:src|href|poster)="([^"]+)"',head+content):
 if not ref.startswith('#'):assert (out/ref).exists(),ref
