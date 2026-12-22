const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../game/campaign.js'),S=require('../game/story-scenes.js');
function harness(save={}){
 let hooks,transition=null,round=0;const events=[];
 const root={CKCampaign:C,CKCampaignUI:{mount(o){hooks=o;return {close(){},refresh(){},ended(){},brief(){},disruption(done){transition=done;}};}}};
 const engine={boot(){return {roundId:'story-'+(++round),ents:[{id:0,human:1}],flows:new Map()};},makeKnight:o=>({r:22,dead:false,falling:0,fx:{},...o}),redraw(){},play(){},sceneStarted(){}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../game/campaign-integration.js'),'utf8'),{globalThis:root});
 const a=root.CKCampaignIntegration.connect(engine,{storage:null,onProductEvent:(name)=>events.push(name)});a.campaign.restore(save);
 function interact(x,y){a.campaign.run.player.x=x;a.campaign.run.player.y=y;a.playerInput({atk:false});a.playerInput({atk:true});a.tick(.016);}
 function deliver(){a.opening();interact(455,424);interact(605,550);a.tick(2);interact(1130,500);}
 return {a,events,deliver,get hooks(){return hooks;},get transition(){return transition;}};
}
test('natural first delivery pauses before combat without changing rewards or reporting a combat round',()=>{
 const h=harness();h.deliver();assert.equal(h.a.campaign.run,null);assert.equal(typeof h.transition,'function');assert.equal(h.events.length,0);assert.deepEqual(h.a.campaign.save.results,{});assert.deepEqual(h.a.campaign.save.receipts,[]);
 h.transition();assert.equal(h.a.campaign.run.node.id,'banquet');assert.equal(h.a.campaign.run.prelude,undefined);assert.deepEqual(h.events,['round_started']);
});
function uiHarness(){
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attributes={};this.hidden=false;this.disabled=false;this.value='';}
  set textContent(value){this.text=String(value);this.children=[];}
  get textContent(){return (this.text||'')+this.children.map(e=>e.textContent).join('');}
  append(...items){this.children.push(...items);}appendChild(e){this.append(e);return e;}
  replaceChildren(...items){this.text='';this.children=items;}setAttribute(k,v){this.attributes[k]=v;}
  querySelector(){return null;}focus(){doc.activeElement=this;}remove(){}
 }
 const doc={hidden:false,createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),querySelector:()=>null,getElementById:()=>null,addEventListener(){},removeEventListener(){},defaultView:{requestAnimationFrame:()=>1,cancelAnimationFrame(){}}};doc.head=new Element('head');doc.body=new Element('body');
 const campaign=C.create({storage:null});campaign.restore({results:Object.fromEntries(C.nodes.map(n=>[n.id,{spoons:[true,true,true]}]))});const launches=[],presented=[];
 const paints=[];
 const root={CKCampaign:C,CKStoryScenes:{...S,render:(canvas,t)=>{paints.push(t);return true;}}};vm.runInNewContext(fs.readFileSync(require.resolve('../game/campaign-ui.js'),'utf8'),{globalThis:root});
 const ui=root.CKCampaignUI.mount({campaign,document:doc,start:(...args)=>launches.push(args),startFinale:()=>launches.push(['rind',false,true]),interactLabel:()=> 'Q',aftermath:()=>launches.push(['aftermath']),homecoming:()=>launches.push(['homecoming']),replayHomecoming:()=>launches.push(['replay-homecoming']),resultPresented:(r,panel,unlocks)=>presented.push({r,panel,unlocks})});
 const find=(predicate,node=doc.body)=>predicate(node)?node:node.children.map(e=>find(predicate,e)).find(Boolean);
 const button=text=>{const b=find(e=>e.tag==='button'&&e.textContent===text);assert.ok(b,'Button exists: '+text);return b;};
 const canvas=()=>find(e=>e.tag==='canvas'&&!find(p=>p.id==='campaignStory').hidden);
 return {ui,doc,find,button,canvas,launches,campaign,presented,paints};
}
// On a small phone the tip sat under the last button, off the bottom of the card.
test('after a loss the tip is read first, then both ways to try again, and only then the spoons',()=>{
 const h=uiHarness();
 for(const n of C.nodes)for(const assisted of [false,true]){
  h.ui.ended({id:n.id,won:false,assisted,help:1,reason:'You were bonked.',checkpoint:n.id==='rind'?{id:'rind',phase:1}:null,added:[],receipt:'r',next:null,outro:[]});
  const panel=h.find(e=>e.id==='campaignResult').children[0],kids=panel.children,at=f=>kids.findIndex(f);
  const tip=at(e=>e.className==='note'),retry=at(e=>e.tag==='button'&&/^Retry(:| now)/.test(e.textContent)),help=at(e=>e.textContent==='Retry with assistance'),spoons=at(e=>e.className==='result-ledger');
  assert.ok(tip>0&&kids[tip].textContent.length>10,n.id);assert.ok(tip<retry,n.id+' tip first');
  assert.equal(help,assisted?-1:retry+1);assert.ok(spoons>Math.max(retry,help),n.id+' spoons last');
  assert.equal(kids.filter(e=>e.className==='result-ledger').length,1);assert.equal(kids.at(-1).textContent,'Story map');
 }
 // A win keeps its spoons above the button that goes on.
 h.ui.ended({id:'guard',won:true,added:[1],receipt:'w',next:'biscuit',outro:[]});
 const kids=h.find(e=>e.id==='campaignResult').children[0].children;
 assert.ok(kids.findIndex(e=>e.className==='result-ledger')<kids.findIndex(e=>e.tag==='button'));
 // The short card lays the two retries side by side, with the picture beside the title.
 const css=fs.readFileSync(require.resolve('../game/seventh-place.css'),'utf8').replaceAll('\r',''),at=css.indexOf('@media(max-height:433px){\n #campaignResult'),short=css.slice(at,css.indexOf('\n}',at));
 assert.match(short,/flex-flow:row wrap/);assert.match(short,/>button\.btn\{flex:1 1 0;min-width:40%/);assert.match(short,/\.result-banner\{position:absolute/);
});
// Enter used to land on Pause, so a beginner pressing it to move on stopped the film.
test('a film always offers one next step, by button or by touching the picture, and never pauses for it',()=>{
 for(const [id,label] of [['banquet','Start encounter'],['guard','Start encounter']]){
  const h=uiHarness();h.ui.brief(id,false);
  const said=()=>h.find(e=>e.className==='campaign-captions').textContent,cues=S.scenes[id].intro.cues,gold=h.button('Next'),picture=h.canvas();
  const active=()=>h.doc.activeElement;
  assert.equal(active(),gold);assert.equal(gold.disabled,false);
  for(let i=1;i<cues.length;i++){
   if(i===1)h.button('Pause scene').onclick();
   if(i%2){active().focus();picture.onclick();}else gold.onclick();
   assert.equal(said(),cues[i].speaker+cues[i].text);assert.equal(picture.dataset.playback,'playing','a press moves on, paused or not');
   assert.equal(active(),gold,'the focus never leaves the next step');assert.equal(gold.disabled,false);
  }
  assert.equal(gold.textContent,label);assert.deepEqual(h.launches,[]);
  gold.onclick();gold.onclick();assert.deepEqual(h.launches,[[id,false]],'the last press starts the chapter once');
 }
});
// Pause kept the focus, so the next Enter stopped the film again. Replay kept it too, and the slider swallowed it.
test('Enter always moves a film on, after a pause, a replay or the slider',()=>{
 const h=uiHarness();h.ui.brief('guard',false);
 const cues=S.scenes.guard.intro.cues,gold=h.button('Next'),picture=h.canvas(),said=()=>h.find(e=>e.className==='campaign-captions').textContent;
 const line=i=>assert.equal(said(),cues[i].speaker+cues[i].text),press=(b,detail)=>{b.focus();b.onclick({detail});};
 press(h.button('Pause scene'),1);assert.equal(picture.dataset.playback,'paused');assert.equal(h.doc.activeElement,gold,'a mouse or a thumb hands the focus back');
 press(h.button('Resume scene'),1);assert.equal(h.doc.activeElement,gold);
 const pause=h.button('Pause scene');press(pause,0);assert.equal(h.doc.activeElement,pause,'paused from the keys: the same key starts it again');
 press(pause,0);assert.equal(picture.dataset.playback,'playing');assert.equal(h.doc.activeElement,gold);
 gold.onclick();line(1);press(h.button('Replay scene'),0);line(0);assert.equal(h.doc.activeElement,gold);
 const seek=h.find(e=>e.tag==='input'&&e.type==='range');let stopped=0;const key=(k,repeat)=>seek.onkeydown({key:k,repeat,preventDefault(){stopped++;}});
 seek.focus();seek.value='0.4';seek.oninput();seek.onpointerup();assert.equal(h.doc.activeElement,gold,'let go of the slider');
 seek.focus();key('ArrowRight');assert.equal(h.doc.activeElement,seek,'arrows still move it');key('Enter',true);line(0);assert.equal(stopped,0);
 key('Enter');line(1);assert.equal(stopped,1);assert.equal(h.doc.activeElement,gold);
 // A click on an empty part of the panel leaves nothing focused. A pad's A button cannot press a slider either.
 const page=require('node:fs').readFileSync(require.resolve('../index.html'),'utf8'),from=page.indexOf('function menuActivate');
 let next=0;const c={$:()=>null,visibleScreen:()=>({contains:()=>false,querySelector:q=>q==='[data-next]'?{click:()=>next++}:null}),document:{activeElement:{tagName:'BODY',matches:()=>false}}};
 vm.runInNewContext(page.slice(from,page.indexOf('\n',from))+'\n;menuActivate();',c);assert.equal(next,1);assert.equal(gold.dataset.next,'true');
});
// Phones on their side hide every note, and the tall picture pushed the help off the screen.
test('a lost chapter offers both retries and its tip, on a phone as well',()=>{
 const lost=(assisted,help)=>{const h=uiHarness();h.ui.ended({id:'puddings',next:null,won:false,reason:'All three puddings got smashed.',spoons:[false,false,false],added:[],outro:[],assisted,help});return h;};
 let h=lost(false,0);h.button('Retry now');h.button('Retry with assistance');
 assert.equal(h.find(e=>e.dataset?.lost==='true').dataset.lost,'true');
 h=lost(true,2);h.button('Retry now');assert.ok(h.find(e=>e.className==='note'&&e.textContent==='Next try: tougher puddings and slower raiders.'));
 const css=require('node:fs').readFileSync(require.resolve('../game/seventh-place.css'),'utf8').replace(/\r/g,'');
 const small=css.slice(css.indexOf('After a loss on a small phone'),css.indexOf('A phone on its side'));
 assert.match(css,/#campaignResult \.campaign-panel\[data-lost=true\]>\.note\{display:block/);assert.match(small,/max-height:433px/);assert.match(small,/\.result-banner\{position:absolute[^}]*min-height:0/);
});
// The rule for short screens stopped at 600 pixels wide, so the smallest phone kept the tall picture and lost the words and Next.
test('a film keeps its words over the picture and Next on show on every phone held sideways',()=>{
 const css=require('node:fs').readFileSync(require.resolve('../game/seventh-place.css'),'utf8').replace(/\r/g,'');
 const at=css.indexOf('/* A phone on its side'),rule=css.slice(at,css.indexOf('\n}',at)),head=rule.slice(rule.indexOf('@media'),rule.indexOf('{'));
 const fits=(w,h)=>[...head.matchAll(/\((min|max)-(width|height):(\d+)px\)/g)].every(([,end,side,n])=>end==='min'?(side==='width'?w:h)>=+n:(side==='width'?w:h)<=+n)&&(!/orientation:landscape/.test(head)||w>=h);
 for(const [w,h] of [[568,320],[667,331],[667,375],[780,310],[740,360],[844,390],[932,430]])assert.equal(fits(w,h),true,w+'x'+h);
 assert.equal(fits(320,568),false,'upright keeps the words below');assert.equal(fits(1280,720),false);
 assert.match(rule,/\.campaign-theatre\{grid-area:2\/1\/3\/-1;height:calc\(100vh - 146px\);min-height:0\}/);
 assert.match(css.slice(at),/@media\(max-width:600px\) and \(orientation:landscape\)\{#campaignStory \.campaign-timeline output\{display:none\}\}/);
});
// The first chapter opens with two guards, and its tip only told you about the barricade.
test('bonked in the first chapter, the card says how to beat a guard',()=>{
 const tip=reason=>{const h=uiHarness();h.ui.ended({id:'banquet',next:null,won:false,reason,spoons:[false,false,false],added:[],outro:[]});return h.find(e=>e.className==='note').textContent;};
 assert.equal(tip('You were bonked.'),'Guards lift their swords before they swing. Block, then Swing back.');
 assert.match(tip('Time ran out.'),/^Swing at the wooden barricade/);
 // The words have to be the ones the game gives.
 assert.match(require('node:fs').readFileSync(require.resolve('../game/campaign.js'),'utf8'),/:'You were bonked\.'\);/);
});
test('the tip after a loss follows the player from the keys to a pad and back',()=>{
 let keys={atk:'Space',dash:'Shift',block:'E'};
 const h=uiHarness();h.campaign.named=t=>t.replace(/Dash/,'Dash ('+keys.dash+')');
 h.ui.ended({id:'bridge',next:null,won:false,reason:'You fell from the route.',spoons:[false,false,false],added:[],outro:[]});
 const tip=()=>h.find(e=>e.className==='note').textContent;
 assert.match(tip(),/^Dash \(Shift\) straight/);keys={dash:'B'};h.ui.controlsChanged();assert.match(tip(),/^Dash \(B\) straight/);
 assert.match(require('node:fs').readFileSync(require.resolve('../index.html'),'utf8'),/function inputChanged\(\)\{.*ADVENTURE\?\.ui\.controlsChanged\(\)/);
});
test('unchanged encounters retain full authored outro and next briefing on default Continue',()=>{
 for(const [id,next] of [['bridge','stirling'],['stirling','steve'],['steve','rind']]){
  const h=uiHarness();h.ui.ended({id,next,won:true,added:[],outro:C.byId[id].outro});h.button('Continue: '+C.byId[next].title).onclick();
  assert.equal(h.canvas().dataset.scene,id);assert.equal(h.canvas().dataset.phase,'outro');
  assert.equal(h.find(e=>e.className==='campaign-captions').textContent,S.captions(id,'outro',0).speaker+S.captions(id,'outro',0).text);
  h.button('Skip story').onclick();assert.equal(h.canvas().dataset.scene,next);assert.equal(h.canvas().dataset.phase,'intro');assert.equal(h.launches.length,0,'next encounter waits for its retained briefing');
 }
});
test('Rind result returns to the map while the earned diversion scene stays replayable',()=>{
 const h=uiHarness(),r={id:'rind',next:null,won:true,added:[],outro:C.byId.rind.outro};h.ui.ended(r);h.button('Continue: Story map').onclick();assert.equal(h.find(e=>e.id==='campaignMap').hidden,false);assert.equal(h.launches.length,0);
 h.ui.ended(r);h.button('Replay aftermath scene').onclick();assert.equal(h.canvas().dataset.scene,'rind');assert.equal(h.canvas().dataset.phase,'outro');const seek=h.find(e=>e.tag==='input'&&e.type==='range');seek.value=String(S.duration('rind','outro'));seek.oninput();const last=S.captions('rind','outro',S.duration('rind','outro')-.001);assert.equal(h.find(e=>e.className==='campaign-captions').textContent,last.speaker+last.text);h.button('Open story map').onclick();assert.equal(h.find(e=>e.id==='campaignMap').hidden,false);assert.equal(h.launches.length,0);
});
test('explicit opening skip and a delivery replay after an attempt intentionally enter combat directly',()=>{
 const h=harness();h.a.opening();h.hooks.skipQuiet();assert.equal(h.transition,null);assert.equal(h.a.campaign.run.node.id,'banquet');
 h.a.campaign.finish(false,'retry fixture');h.deliver();assert.equal(h.transition,null);assert.equal(h.a.campaign.run.node.id,'banquet');assert.deepEqual(h.events,['round_started','round_completed','round_started']);
});
test('crossing identity and optional practice retain the eight-node save and spoon contract',()=>{
 const h=harness({results:{banquet:{spoons:[true]},puddings:{spoons:[true]}}});h.a.launch('guard');assert.equal(h.a.campaign.run.guard.name,C.crossingGuard.name);assert.equal(h.a.campaign.run.guard.crossingGuard,true);
 assert.equal(C.byId.biscuit.optional,true);assert.deepEqual(C.byId.bridge.requires,['guard']);assert.equal(C.nodes.length,8);assert.equal(C.KEY,'ck-campaign-v1');
 assert.equal(S.duration('banquet','disruption'),8);assert.equal(S.duration('guard','consequence'),12);assert.equal(S.duration('rind','consequence'),0,'untouched encounters use the concise text card, never silently replay a full intro');
 assert.ok(C.byId.guard.dialogue.some(line=>line.startsWith('Bran:')&&/service crossing/.test(line)),'text fallback keeps the same crossing guard as theatre');assert.ok(C.byId.guard.outro.some(line=>/channel bridge/.test(line)&&/optional/.test(line)),'text fallback keeps the same onward route as theatre');
 assert.ok(S.scenes.puddings.intro.cues.some(c=>c.speaker==='Mabel'));assert.ok(S.scenes.puddings.intro.cues.some(c=>c.speaker==='Alf'));assert.ok(S.scenes.puddings.outro.cues.some(c=>/cooling channel/.test(c.text)));assert.ok(S.scenes.guard.consequence.cues.some(c=>c.speaker==='Bran'&&/winch/.test(c.text)));assert.ok(S.scenes.biscuit.intro.cues.some(c=>/Optional/.test(c.text)));
});

test('old completed map exposes a guarded finale replay and checkpoint3 briefing uses the actual sluice scene',()=>{
 const h=uiHarness(),old=JSON.stringify(h.campaign.save.results);h.ui.open('rind');assert.ok(h.button('Replay encounter from beginning'));assert.ok(h.button('Replay finale'));assert.match(h.find(e=>e.className==='campaign-brief').textContent,/Spoons earned in earlier versions stay earned/);assert.equal(JSON.stringify(h.campaign.save.results),old);h.button('Replay finale').onclick();assert.deepEqual(h.launches,[['rind',false,true]]);
 h.campaign.restore({...h.campaign.save,checkpoint:{id:'rind',phase:3}});h.ui.brief('rind',true);assert.equal(h.canvas().dataset.phase,'finale');assert.match(h.find(e=>e.className==='campaign-captions').textContent,/tools.*old pudding skin/i);assert.equal(JSON.stringify(h.campaign.save.results),old);
 const save={...h.campaign.save,results:{...h.campaign.save.results},checkpoint:null};delete save.results.rind;h.campaign.restore(save);h.ui.open('rind');assert.equal(h.find(e=>e.tag==='button'&&e.textContent==='Replay finale'),undefined);
});
test('finale replay guard boots and reports nothing until owned; rescue-to-diversion remains one reported round',()=>{
 const denied=harness();assert.equal(denied.a.launchFinale(),null);assert.equal(denied.a.campaign.run,null);assert.deepEqual(denied.events,[]);
 const save={results:Object.fromEntries(C.nodes.filter(n=>n.id!=='rind').map(n=>[n.id,{spoons:[true,false,false]}])),checkpoint:{id:'rind',phase:2}};
 const h=harness(save);h.a.launch('rind',true);const c=h.a.campaign,r=c.run,g=r.g;assert.deepEqual(h.events,['round_started']);const q=r.cage;g.grid[q.r][q.c]='.';c.event('crate',{c:q.c,r:q.r,destroyed:true});h.a.tick(3);assert.equal(c.run.phase,3);assert.deepEqual(h.events,['round_started']);assert.equal(c.save.results.rind,undefined);
 const f=c.run.finale;g.grid[f.jam.r][f.jam.c]='.';c.event('crate',{c:f.jam.c,r:f.jam.r,destroyed:true});g.ents.filter(e=>!e.human).forEach(e=>e.dead=true);h.a.tick(3);Object.assign(r.player,f.winch);h.a.playerInput({atk:false});h.a.playerInput({atk:true});h.a.tick(4);assert.equal(f.channelOpen,true);assert.deepEqual(h.events,['round_started']);h.a.tick(2);assert.deepEqual(h.events,['round_started','round_completed']);assert.equal(c.save.results.rind.spoons[0],true);c.finish(true);assert.deepEqual(h.events,['round_started','round_completed']);
 const owned=harness({results:Object.fromEntries(C.nodes.map(n=>[n.id,{spoons:[true,true,true]}]))});owned.a.launchFinale();assert.equal(owned.a.campaign.run.phase,3);assert.equal(owned.a.campaign.run.resumed,true);assert.equal(owned.a.campaign.run.guardsHit,0);assert.deepEqual(owned.events,['round_started']);
});

test('homecoming hook scene skip completes once and Back invalidates a detached old scene callback',()=>{
 const h=uiHarness();let done=0;h.ui.homecomingHook(()=>done++,true);assert.equal(h.canvas().dataset.phase,'homecoming');const skip=h.button('Skip story');skip.onclick();skip.onclick();assert.equal(done,1);
 h.ui.homecomingHook(()=>done++,false);const stale=h.button('Skip story');h.button('Back to map').onclick();stale.onclick();assert.equal(done,1);assert.equal(h.find(e=>e.id==='campaignStory').hidden,true);assert.equal(h.find(e=>e.id==='campaignMap').hidden,false);
});
test('result presentation hands only the visible panel and its receipt to the explicit reward hook',()=>{
 const h=uiHarness(),r={id:'rind',receipt:'original-receipt',roundId:'original-round',next:null,won:true,added:[],outro:C.byId.rind.outro};h.ui.ended(r,['saved-unlock']);assert.equal(h.presented.length,1);const p=h.presented[0];assert.equal(p.panel.dataset.resultReceipt,'original-receipt');assert.equal(h.find(e=>e.id==='campaignResult').hidden,false);assert.deepEqual([...p.unlocks],['saved-unlock']);h.button('Continue: Story map').onclick();assert.equal(h.find(e=>e.id==='campaignMap').hidden,false);assert.equal(h.presented.length,1);assert.equal(h.launches.length,0);
});

test('the first win shows the choice before the walk home and a stale skip cannot repeat it',()=>{
 const h=uiHarness();
 h.ui.ended({id:'banquet',won:true,added:[],next:'puddings',outro:C.byId.banquet.outro});
 h.button('Continue: Return to the bakery').onclick();
 assert.equal(h.canvas().dataset.phase,'outro');
 assert.equal(h.canvas().dataset.scene,'banquet');
 assert.equal(h.launches.length,0);
 const proceed=h.button('Skip story').onclick;
 proceed();proceed();
 assert.deepEqual(h.launches,[['aftermath']]);
 assert.equal(h.presented.length,1);
});

test('Continue plays the short story beat for every early chapter with a consequence',()=>{
 for(const [id,next] of [['puddings','guard'],['guard','bridge'],['biscuit','bridge']]){
  const h=uiHarness();
  if(next==='bridge'){
   const save=h.campaign.save;delete save.results.bridge;h.campaign.restore(save);
  }
  h.ui.ended({id,next,won:true,added:[],outro:C.byId[id].outro});
  h.button('Continue: '+C.byId[next].title).onclick();
  assert.equal(h.canvas().dataset.phase,'consequence');
  assert.equal(h.canvas().dataset.scene,id);
  if(next==='bridge'){
   h.button('Skip story').onclick();
   assert.equal(h.canvas().dataset.scene,'bridge');
   assert.equal(h.canvas().dataset.phase,'intro');
   h.button('Skip story').onclick();
   assert.equal(h.launches.at(-1)[0],'bridge');
  }
 }
});

test('the visible receipt follows the defended cook, the outcome and the next crossing',()=>{
 const words=new Set();
 for(const cook of ['pip','alf'])for(const result of ['kept','lost']){
  const meal=C.supper({ovenMemory:cook+'-'+result});
  const line=(t,phase='consequence')=>S.captions('puddings',phase,t,false,null,meal);
  assert.equal(line(.2).speaker,meal.speaker);
  assert.deepEqual(line(.2),line(.2,'outro'));
  assert.match(line(4.9).text,/Thirty sacks.*Rind/);
  assert.match(line(8.3).text,/Bran.*shield/);
  words.add(line(.2).text);
 }
 assert.equal(words.size,4);
 const h=uiHarness();
 h.ui.open('puddings');
 const before=JSON.stringify(h.campaign.save);
 h.button('Read the receipt').onclick();
 assert.equal(h.canvas().dataset.scene,'puddings');
 assert.equal(h.canvas().dataset.phase,'outro');
 h.button('Skip story').onclick();
 assert.equal(JSON.stringify(h.campaign.save),before);
 assert.equal(h.launches.length,0);
});

test('a restored story repaints at the pause point and ignores detached scenes',()=>{
 const h=uiHarness();h.ui.brief('banquet',false);
 const shot=h.canvas();
 h.button('Pause scene').onclick();
 const slider=h.find(e=>e.tag==='input'&&e.type==='range');
 slider.value='16.8';slider.oninput();
 assert.equal(shot.dataset.playback,'paused');
 h.paints.length=0;shot.oncontextlost();shot.oncontextrestored();
 assert.deepEqual(h.paints,[16.8]);assert.equal(shot.dataset.playback,'paused');
 h.ui.brief('guard',false);h.paints.length=0;
 shot.oncontextlost();shot.oncontextrestored();
 assert.deepEqual(h.paints,[]);assert.equal(h.canvas().dataset.scene,'guard');
 assert.deepEqual(h.launches,[]);
});

test('the biscuit changes the ride conversation without changing the film cut or the direct route',()=>{
 const line=(t,earned)=>S.captions('steve','intro',t,false,null,null,earned);
 for(const t of [1,6,10,13]){
  const old=line(t,false),gift=line(t,true);
  assert.deepEqual([old.start,old.end],[gift.start,gift.end]);
  assert.deepEqual(S.captions('steve','intro',t),old);
 }
 assert.match(line(1,true).text,/Bran’s boy/);
 assert.match(line(6,true).text,/bells/);
 assert.match(line(13,true).text,/crumbs/);
 assert.equal(line(6,false).speaker,'Steve');
});
