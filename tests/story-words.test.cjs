'use strict';
// Beginners did not know that Dash crosses the water, or what baiting a swing is.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../game/campaign.js'),K=require('../game/controls.js');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r/g,'');
const cut=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i+from.length);assert.ok(i>0&&j>i,from);return page.slice(i,j);};
const KEYS={atk:'Space',dash:'Shift',block:'E'};
function chapter(id,controlLabel=action=>KEYS[action]){
 const save=C.normalize({});for(const n of C.nodes)save.results[n.id]={spoons:[true,false,false],attempts:1,best:100,assisted:false};
 const said=[],c=C.create({storage:null});c.restore(save);
 const api={controlLabel,makeKnight:o=>({r:22,dead:false,falling:0,stun:0,inv:0,protect:0,dashT:0,swing:0,guard:1.5,guardLock:0,vx:0,vy:0,face:0,fx:{},...o}),redraw(){},hurt(){},steer:()=>({x:0,y:0}),
  showBanner(b,kind,key){said.push(b);g.banner={...b,kind,key};},clearBanner(){g.banner=null;}};
 const g={roundId:'w',ents:[api.makeKnight({id:0,human:1,hp:3})],flows:new Map()};c.begin(id,g,api);
 return {c,g,api,said,p:g.ents[0],line:()=>c.objective()};
}
test('chapter five says that Dash crosses the water, on the counter and beside the water, until it has',()=>{
 const h=chapter('bridge');assert.equal(h.line(),'Dash (Shift) over the water · 0/3 landings · 3 falls left');
 const signs=[],ctx=new Proxy({measureText:t=>({width:t.length*8}),fillText:t=>signs.push(String(t))},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:()=>true});
 h.c.draw(ctx);assert.ok(signs.includes('Dash (Shift) over the water'),signs.join('|'));
 h.c.run.gapDash=true;h.c.run.route=1;h.c.run.falls=2;assert.equal(h.line(),'1/3 landings · 1 fall left');
});
test('the boss fight names one plain move at each beat',()=>{
 const h=chapter('rind'),b=h.c.run.boss;
 // "Shield up" described his shield and read as an order to block, which loses.
 assert.match(h.line(),/Get ready to Dash \(Shift\)!$/);assert.doesNotMatch(h.line(),/shield up|block/i);
 h.c.tick(2.5);assert.equal(b.step,'warn');assert.match(h.line(),/Dash \(Shift\) out of the cracks!$/);
 h.c.tick(b.timer+.01);assert.equal(b.step,'exhausted');assert.match(h.line(),/Swing \(Space\) at him!$/);
 for(const x of h.said)assert.doesNotMatch(x.title+x.sub,/bait/i);
});
test('a block does nothing against the marshal\'s spoon, and a dash gets you out',()=>{
 const slam=o=>{const h=chapter('rind'),hurt=[];h.api.hurt=(e,by,n)=>hurt.push(n);h.c.tick(2.5);Object.assign(h.p,{inv:0,protect:0},o);h.c.tick(h.c.run.boss.timer+.01);return hurt.length;};
 assert.equal(slam({blocking:true}),1);assert.equal(slam({dashT:.1}),0);
});
test('the Last Oven tip names the sign and the bar that are really drawn on a pudding',()=>{
 const h=chapter('puddings'),q=h.c.run.stands[1],signs=[],bars=[];
 h.c.run.warnings=[{x:q.x,y:q.y,t:.5,max:1,actor:1}];
 const ctx=new Proxy({fillStyle:'',measureText:t=>({width:t.length*8}),fillText:t=>signs.push(String(t)),fillRect(){bars.push(this.fillStyle);}},{get:(o,k)=>k in o?typeof o[k]==='function'?o[k].bind(o):o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
 require('../game/bakery-opening.js').stationName(ctx,h.c.run,q,1);
 assert.deepEqual(signs,['Save Alf']);assert.ok(bars.includes('#ff664b'),'a red bar');
 assert.ok(C.byId.puddings.tip.includes(signs[0]));assert.match(C.byId.puddings.tip,/bar/);assert.doesNotMatch(C.byId.puddings.tip,/clock/i);
});
test('every chapter opens with one short line that does not repeat its counter',()=>{
 for(const n of C.nodes){
  const h=chapter(n.id),first=h.said.at(-1);assert.equal(first.title,n.title);
  assert.ok(first.sub.length<=50,n.id+': '+first.sub);assert.ok(h.line().length<=80,n.id+': '+h.line());
  const words=s=>s.toLowerCase().replace(/[^a-z ]/g,'').trim();
  assert.ok(!words(h.line()).includes(words(first.sub)),n.id+' says it twice');
 }
});
test('touch keeps the plain word, because the button wears it',()=>{
 assert.equal(chapter('bridge',()=>'').line(),'Dash over the water · 0/3 landings · 3 falls left');
 const h=chapter('bridge');assert.equal(h.c.named('Swing, then Swing again. Dashboard.'),'Swing (Space), then Swing again. Dashboard.');
});
test('no Story text uses an em dash',()=>{
 for(const file of ['campaign.js','campaign-ui.js','story-scenes.js','bakery-opening.js'])
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../game',file),'utf8').replace(/^\s*\/\/.*$/gm,''),/\u2014/,file);
});
test('the page names the control on whatever the player last used',()=>{
 const c={CKControls:K,CONTROLS:K.fresh(),SEATS:null,classicDevices:new Map(),INPUT:'kbm'};
 vm.runInNewContext(cut('function storyKey','ADVENTURE=CKCampaignIntegration')+';this.key=storyKey;',c);
 const all=()=>['atk','dash','block'].map(a=>c.key(a));
 assert.deepEqual(all(),['Space','Shift','E']);
 c.INPUT='touch';assert.deepEqual(all(),['','','']);
 c.INPUT='pad';assert.deepEqual(all(),['atk','dash','block'].map(a=>K.label(c.CONTROLS.pads[0][a][0])));
 c.INPUT='kbm';c.CONTROLS.keyboard.solo.dash=['KeyQ'];assert.equal(c.key('dash'),'Q');
});
// The first pad plugged in takes seat one, even when nobody ever touches it.
test('a pad that is only plugged in never puts its buttons on a keyboard or a touch player\'s card',()=>{
 const c={CKControls:K,CONTROLS:K.fresh(),SEATS:null,classicDevices:new Map([[1,{dev:'pad',idx:0}]]),INPUT:'kbm',NET:{role:null},G:{ents:[{human:1}]},touchSeat:()=>1};
 vm.runInNewContext(cut('function storyKey','ADVENTURE=CKCampaignIntegration')+cut('function keyboardProfile','// Timed bars')+
  ';this.key=storyKey;this.line=controlLine;this.interact='+page.match(/ interactLabel:(.+),\n/)[1]+';',c);
 const all=()=>['atk','dash','block'].map(a=>c.key(a));
 assert.deepEqual(all(),['Space','Shift','E']);assert.equal(c.interact(),'Space / left click');assert.match(c.line(1),/Dash: Left Shift/);
 const h=chapter('bridge',c.key);assert.match(h.line(),/^Dash \(Shift\) over the water/);
 c.INPUT='pad';assert.match(h.line(),/^Dash \(B\) over the water/);assert.equal(c.interact(),'A');assert.match(c.line(1),/Dash: B/);
 c.INPUT='touch';assert.deepEqual(all(),['','','']);assert.match(h.line(),/^Dash over the water/);assert.equal(c.interact(),'Interact');assert.match(c.line(1),/^Stick moves/);
 c.INPUT='kbm';assert.match(h.line(),/^Dash \(Shift\)/,'and back again');
});
test('a notice already on screen changes its button when the player changes theirs',()=>{
 let keys={atk:'Space',dash:'Shift',block:'E'};const h=chapter('rind',a=>keys[a]);
 assert.equal(h.g.banner.sub,'Swing (Space) when his spoon gets stuck.');
 keys={atk:'A',dash:'B',block:'X'};h.c.tick(.01);assert.equal(h.g.banner.sub,'Swing (A) when his spoon gets stuck.');
 keys={atk:'',dash:'',block:''};h.c.tick(.01);assert.equal(h.g.banner.sub,'Swing when his spoon gets stuck.');
 // Somebody else's banner is left alone.
 h.g.banner={title:'x',sub:'Dash!',key:'other'};h.c.tick(.01);assert.equal(h.g.banner.sub,'Dash!');
});
test('a pad takes over when something on it moves, not for resting there with a stuck stick',()=>{
 const c={};vm.runInNewContext(cut('const padSeen','function pollPads')+';this.used=padUsed;',c);
 const pad=(on,axes)=>c.used({index:0,buttons:[0,1,2].map(i=>({pressed:i===on})),axes});
 assert.equal(pad(-1,[0,0,-1,1]),false,'plugged in, with two axes that rest at the ends');assert.equal(pad(-1,[0,0,-1,1]),false);
 assert.equal(pad(1,[0,0,-1,1]),true,'pressed');assert.equal(pad(1,[0,0,-1,1]),false,'one press counts once');assert.equal(pad(-1,[0,0,-1,1]),false);
 // A slow push still counts, however many frames it takes.
 let took=false;for(let x=0;x<=1;x+=.02)took=pad(-1,[x,0,-1,1])||took;assert.equal(took,true);
 assert.equal(pad(-1,[1,0,-1,1]),false,'held still');assert.equal(pad(-1,[0,0,-1,1]),false);assert.equal(pad(-1,[-1,0,-1,1]),true);
 assert.match(page,/if\(PADS\.filter\(padUsed\)\.length\)setInput\('pad'\)/);
});
test('INTERACT shows exactly where Interact works, at the flour, the water and the road out',()=>{
 const was={art:globalThis.CKTournamentArt,road:globalThis.CKBakeryOpening};
 globalThis.CKTournamentArt=new Proxy({},{get:()=>()=>null});globalThis.CKBakeryOpening=require('../game/bakery-opening.js');let shown=0;
 try{for(const phase of [0,1])for(let x=400;x<=1200;x+=25)for(const y of [420,505,590,640]){
  const h=chapter('banquet');h.c.beginAftermath(h.g,h.api);
  const r=h.c.run;r.phase=phase;Object.assign(r.player,{x,y});
  const signs=[],ctx=new Proxy({measureText:t=>({width:t.length*8}),fillText:t=>signs.push(String(t))},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:()=>true});
  h.c.draw(ctx);shown+=signs.includes('INTERACT');h.c.playerInput({atk:false});h.c.playerInput({atk:true});h.c.tick(.001);
  assert.equal(signs.includes('INTERACT'),r.phase!==phase||r.status==='quiet-complete',`phase ${phase} at ${x},${y}`);
 }}finally{for(const [k,v] of [['CKTournamentArt',was.art],['CKBakeryOpening',was.road]])if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
 assert.ok(shown>20,'the sign was really drawn: '+shown);
});
test('a solo knight is You, so the words around it change too',()=>{
 const c={CKLedger:require('../game/ledger.js')};vm.runInNewContext(cut('const nm=(e,mid)','function logEv')+';this.did=did;this.some=some;',c);
 const lines={'was chased out by hens':'You were chased out by hens','was flattened by Big Cluck':'You were flattened by Big Cluck','blew themselves up':'You blew yourself up',
  'is out. Cluck cluck.':'You are out. Cluck cluck.','has one life left.':'You have one life left.','is a chicken. They can still peck people.':'You are a chicken. You can still peck people.',
  'takes the crown':'You take the crown','took a lava bath':'You took a lava bath','got spiked':'You got spiked'};
 for(const [how,you] of Object.entries(lines)){assert.equal(c.did('You',how),you);assert.equal(c.did('Rose',how),'Rose '+how);}
 assert.deepEqual([0,1,2].map(n=>c.some(n,'lap')),['0 laps','1 lap','2 laps']);
 // No screen may go back to joining the name and the words by hand.
 assert.doesNotMatch(page,/`You \$\{k\.how\}`|\$\{b\.name\} \$\{how\}|\.name\+' (?:is|has) (?:a |one |30 )/);
});
test('one of a thing is never written as many',()=>{
 for(const file of ['../index.html','../game/match-ribbon.js','../game/mass-battle-ui.js']){
  const text=fs.readFileSync(path.join(__dirname,file),'utf8');
  for(const m of text.matchAll(/.{60}\+' (laps|lives|KOs|waves held|repairs|defences|jobs|shots|knights left|points)\b/g))
   assert.match(m[0],/===1\?/,file+': '+m[0]);
  assert.doesNotMatch(text,/honours\.wins\+' wins'/);assert.doesNotMatch(text,/\$\{(?:me|e)\.score\} (?:KOs|points|pies)/,file);
 }
});
// A phone's card has no room for the task, so the line under the title has to make sense alone.
test('no opening line in Story starts half way through a sentence',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../game/campaign.js'),'utf8').replace(/\r/g,''),at=src.indexOf('const starts='),starts=src.slice(at,src.indexOf('});',at));
 assert.match(starts,/bridge:'Hop the water, or walk round the edge\.'/);assert.doesNotMatch(src,/'(?:Or|And|But) [a-z]/);
 assert.match(page,/tip\('pit',\(G\.campaign\?'That water':'That hole'\)\+' is a long drop/);
});
test('the Wardrobe says where Steve and Bramble turn up',()=>{
 const help={dataset:{}},c={wardPreview:'helm',wardRide:'',fitting:null,INPUT:'kbm',rideBindings:K.rideBindings(K.fresh()),lockText:()=>'50 coins',$:()=>help};
 vm.runInNewContext(cut('function wardNote()','function wardAngle')+';this.note=wardNote;',c);
 const say=o=>{Object.assign(c,o);c.note();return help.textContent;};
 assert.match(say({}),/^Try any locked item/);
 assert.equal(say({wardRide:'steve'}),'Grab his golden egg in a brawl. Not Horde, not Simple chaos.');
 assert.equal(say({wardRide:'pony'}),'Ride Bramble in a match: R or left stick click.');
 assert.equal(say({INPUT:'touch'}),'To ride Bramble, tick the box in Options.');
 assert.match(say({wardRide:'steve',wardPreview:'chick'}),/^Try any locked item/,'the chicken has no mount');
 assert.equal(say({fitting:{key:'helm',value:'x'}}),'Unlock with 50 coins.');
 // A phone on its side hides every note, so this one has to ask to be seen.
 const css=fs.readFileSync(path.join(__dirname,'../game/gallery.css'),'utf8').replace(/\r/g,'');
 assert.match(css,/#wardHelp\[data-ride\]:not\(\[data-ride=""\]\)\{display:block\}/);assert.doesNotMatch(css,/#wardHelp\{display:none\}/);
 // It hung below the panel on every short phone, so it takes the helm name's place under the picture, and the picture gives way.
 const short=css.slice(css.indexOf('@media(max-height:400px) and (orientation:landscape)'));
 assert.match(short,/#wardCv\{width:min\(100%,100vh - 212px\);width:min\(100%,100dvh - 212px\)\}/);
 assert.match(short,/#wardHelp\[data-ride\]:not\(\[data-ride=""\]\)\{order:-1\}/);
 assert.match(short,/\.inspect:has\(>#wardHelp\[data-ride\]:not\(\[data-ride=""\]\)\)>#wardFinish\{display:none\}/);
 // The egg is dropped in one place. It skips the Horde and Simple chaos and asks nothing else of the mode.
 const body=page.slice(page.indexOf('\nfunction update(dt){')),drop=body.indexOf('!G.steveDone&&G.time<=G.steveAt'),horde=body.indexOf(' if(!G.horde){');
 assert.ok(horde>0&&drop>horde);assert.match(body.slice(drop-120,drop),/if\(!G\.demo&&!G\.rareEvent&&\(!G\.chaosPolicy\|\|G\.chaosPolicy\.specialPickups\)&&$/);
 const chaos=require('../game/chaos.js');for(const mode of ['ffa','teams','lks','kotp','heist','race','flags','hotpie'])
  assert.deepEqual(['simple','normal','insane'].map(k=>chaos.settings(k,mode).specialPickups),[false,true,true],mode);
});
