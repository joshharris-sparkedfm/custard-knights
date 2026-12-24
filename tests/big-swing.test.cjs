// Big swings: hold Swing, or tap the big swing button. Played with the page's own rules, two knights on a sofa.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Big=require('../game/big-swing.js'),Controls=require('../game/controls.js'),sim=require('./arena-sim.cjs');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r',''),STEP=1/60;
const arena=sim.open();
// Two people with nothing else about. A is on F, Q, Shift and E. B is on J, U, K and L, 64 away, looking back.
function pair({gap=64,face=Math.PI}={}){
 arena.random(sim.seeded(5));Object.assign(arena.cfg,{players:2,map:'courtyard',mode:'ffa',diff:'medium',length:180,chaosSpeed:'normal',teamSplit:false});
 for(const k in arena.keys)arena.keys[k]=false;
 arena.SEATS=[{dev:'kb1'},{dev:'kb2'}];arena.newGame(false);arena.initArenaChaos();const G=arena.G,[a,b]=G.ents.filter(e=>e.human).sort((p,q)=>p.human-q.human);
 G.ents.length=0;G.ents.push(a,b);[a,b].forEach((e,i)=>e.id=i);G.spawnT=G.mayhemAt=G.norrAt=1e9;G.steveDone=true;for(const p of G.pads){p.item=null;p.cd=1e9}
 const spot=G.floor.filter(p=>[-120,-80,-40,40,80,120,160,200].every(x=>G.floor.some(f=>Math.abs(f.x-p.x-x)<4&&Math.abs(f.y-p.y)<4)))[0];
 const put=(e,x,f)=>Object.assign(e,{x:spot.x+x,y:spot.y,vx:0,vy:0,hp:3,face:f,woke:true,protect:0,inv:0,hitLock:0,stun:0,wpn:null,fx:{},atkCd:0,charge:0,swing:0});
 put(a,0,0);put(b,gap,face);
 const run=(seconds,each)=>{for(let i=0;i<Math.round(seconds/STEP);i++){arena.update(STEP);each?.(i*STEP);}};
 return {G,a,b,keys:arena.keys,run};
}
const press=(s,key,seconds,each)=>{s.keys[key]=true;s.run(seconds,each);s.keys[key]=false;};
// Runs until a says so. Freezes do not count: they are pauses, not play.
function until(s,done,most=4){let t=0;while(t<most){const before=s.G.clock;arena.update(STEP);if(s.G.clock>before)t+=STEP;if(done())return t;}return null;}
function tapBig(s){press(s,'KeyQ',.05);return until(s,()=>s.a.swing>0);}

test('a quick tap of Swing is still a light swing on the very same step',()=>{
 const s=pair();s.keys.KeyF=true;arena.update(STEP);
 assert.ok(s.a.swing>0);assert.equal(s.a.swingKind,'light');s.keys.KeyF=false;s.run(.4);
 assert.equal(s.b.hp,2);assert.equal(s.a.charge,0,'and nothing starts winding up after it');
});
test('holding Swing starts to wind up inside a third of a second and is ready inside one',()=>{
 const s=pair({gap:200});s.keys.KeyF=true;let start=null,full=null;
 s.run(1.4,t=>{if(start===null&&s.a.charge>0)start=t;if(full===null&&Big.ready(s.a))full=t;});
 assert.ok(start!==null&&start<=.55,'started at '+start);assert.ok(full!==null&&full<=1.1,'ready at '+full);assert.ok(full-start>=Big.WIND-.03,'the warning is never shorter than the wind-up');
 assert.ok(s.a.swing<=0,'it waits for you');s.keys.KeyF=false;arena.update(STEP);assert.equal(s.a.swingKind,'heavy');assert.ok(s.a.swing>0);
});
test('one tap of the big swing button winds up and swings by itself',()=>{
 const s=pair(),t=tapBig(s);assert.ok(Math.abs(t+.05-Big.WIND)<.08,'after '+t);assert.equal(s.a.swingKind,'heavy');s.run(.3);assert.equal(s.b.hp,1);
});
test('holding the big swing button waits, and lets go when you do',()=>{
 const s=pair();press(s,'KeyQ',1.5);assert.equal(s.b.hp,3);assert.ok(Big.ready(s.a));s.run(.3);assert.equal(s.b.hp,1);
});
test('a full one takes two hearts, half of one takes one, and less than that never swings',()=>{
 for(const [charge,hp,kind] of [[Big.FULL,1,'heavy'],[Big.HALF+.02,2,'heavy']]){
  const s=pair();s.a.charge=charge-.01;s.a.holdT=1;s.a.atkWas=true;s.keys.KeyF=true;arena.update(STEP);s.keys.KeyF=false;s.run(.4);
  assert.equal(s.b.hp,hp);assert.equal(s.a.swingKind,kind);}
 const s=pair();s.a.charge=.05;s.a.holdT=1;s.a.atkWas=true;s.keys.KeyF=true;arena.update(STEP);s.keys.KeyF=false;s.run(.4);assert.equal(s.b.hp,3);assert.equal(s.a.charge,0);
});
test('nobody is sent off from full health by one swing, whatever full health is',()=>{
 for(const most of [2,3,8])assert.equal(most-Big.hearts(Big.blow(Big.FULL),most,most,false)>0,true,'full is '+most);
 assert.equal(Big.hearts(Big.blow(Big.FULL),2,3,false),2,'a hurt one can go');
 const s=pair();tapBig(s);s.run(.5);assert.ok(!s.b.dead);
});
test('a quick cut and then a big one cannot finish somebody who had every heart a second ago',()=>{
 for(const giant of [false,true]){
  const s=pair();s.keys.KeyF=true;arena.update(STEP);s.keys.KeyF=false;until(s,()=>s.b.hp<3);const from=s.G.clock;assert.equal(s.b.hp,2);
  if(giant)s.a.fx.giant=9;s.keys.KeyQ=true;s.run(.05);s.keys.KeyQ=false;s.b.x=s.a.x+64;until(s,()=>{s.b.x=s.a.x+64;s.b.y=s.a.y;s.b.vx=s.b.vy=0;return s.a.swing>0&&s.a.swingKind==='heavy'&&s.a.hitLanded;},1.2);
  assert.ok(s.G.clock-from<1,'it landed '+(s.G.clock-from).toFixed(2)+' s after the first');assert.equal(s.b.hp,1,giant?'a giant did it':'');assert.ok(!s.b.dead);
 }
 // The same two blows with time between them do finish it, and so does a big one on the last heart.
 for(const hp of [2,1]){const s=pair();s.b.hp=hp;s.b.fullAt=s.G.clock-1.2;tapBig(s);s.run(.4);assert.ok(s.b.dead,hp+' left');}
});
test('nobody at all can finish them inside a second of a big one from full health',()=>{
 const s=pair();tapBig(s);until(s,()=>s.b.hp<3);const from=s.G.clock;let gone=null;assert.equal(s.b.hp,1);
 s.run(1.6,t=>{s.b.x=s.a.x+50;s.b.y=s.a.y;s.keys.KeyF=Math.floor(t*30)%2===0;if(gone===null&&s.b.dead)gone=s.G.clock-from;});
 assert.ok(gone!==null,'the test can see it happen');assert.ok(gone>=Big.FRESH-.04,'gone after '+gone.toFixed(2));
});
test('it breaks a shield and still takes one heart; a light swing takes none',()=>{
 const s=pair();s.keys.KeyL=s.keys.KeyH=false;const block=Controls.fresh().keyboard.kb2.block[0];
 press(s,'KeyQ',.4);s.keys[block]=true;s.run(.1);assert.ok(s.b.blocking);until(s,()=>s.b.hp<3,1);
 assert.equal(s.b.hp,2);assert.ok(s.b.guardLock>0,'the shield is down');
 const l=pair();l.keys[block]=true;l.run(.3);press(l,'KeyF',.05);l.run(.3);assert.equal(l.b.hp,3);
});
test('a landed one sends them much further than a light swing',()=>{
 const went=key=>{const s=pair(),x=s.b.x;press(s,key,.05);s.run(1.4);return s.b.x-x;};
 const light=went('KeyF'),big=went('KeyQ');assert.ok(big>light*1.8&&big>90,`${big.toFixed(0)} against ${light.toFixed(0)}`);
});
test('whoever it hits cannot be hit again until they can answer',()=>{
 const s=pair();tapBig(s);until(s,()=>s.b.hp<3);let free=null,open=null;
 const from=s.G.clock;s.run(1.2,()=>{if(free===null&&s.b.stun<=0)free=s.G.clock-from;if(open===null&&s.b.hitLock<=0&&s.b.inv<=0)open=s.G.clock-from;});
 assert.ok(open>=Big.MERCY-.04,'left alone for '+open);assert.ok(open-free>=.15,'and on their feet '+(open-free).toFixed(2)+' s before that ends');
});
test('two people taking turns cannot keep one knight on the floor',()=>{
 // The soonest a second big swing can possibly land after the first.
 const s=pair();tapBig(s);until(s,()=>s.b.hp<3);const from=s.G.clock;s.keys.KeyQ=true;s.b.hp=3;let again=null;
 s.run(2,()=>{s.b.x=s.a.x+64;s.b.y=s.a.y;if(Big.ready(s.a))s.keys.KeyQ=false;else if(!(s.a.charge>0)&&s.a.swing<=0)s.keys.KeyQ=!s.keys.KeyQ;if(again===null&&s.b.hp<3)again=s.G.clock-from;});
 assert.ok(again>=.85,'the next one lands after '+again);
});
test('someone who has just come back cannot be hit by one',()=>{
 const s=pair();s.b.protect=3;tapBig(s);s.run(.4);assert.equal(s.b.hp,3);
});
test('being hit while winding up loses it, and it does not start again by itself',()=>{
 const s=pair();s.keys.KeyQ=true;s.run(.3);assert.ok(s.a.charge>0);press(s,'KeyJ',.05);until(s,()=>s.a.hp<3,1);
 assert.equal(s.a.hp,2);assert.equal(s.a.charge,0);
 const t=pair();press(t,'KeyQ',.05);t.run(.2);press(t,'KeyJ',.05);t.run(1.2);assert.equal(t.b.hp,3,'the button forgets it as well');
});
test('a dash gets you out of a wind-up',()=>{
 const s=pair({gap:200});press(s,'KeyQ',.05);s.run(.2);assert.ok(s.a.charge>0);press(s,'ShiftLeft',.02);press(s,'KeyG',.02);assert.equal(s.a.charge,0);s.run(.8);assert.notEqual(s.a.swingKind,'heavy');
});
test('you walk slower while winding up',()=>{
 const far=hold=>{const s=pair({gap:190,face:0});if(hold){s.keys.KeyQ=true;s.run(.1);}const x=s.a.x;s.keys.KeyD=true;s.run(.5);return s.a.x-x;};
 const free=far(false),slow=far(true);assert.ok(slow<free*.75,`${slow.toFixed(0)} against ${free.toFixed(0)}`);
});
test('missing one leaves you with no shield and no swing for half a second',()=>{
 const s=pair({gap:200});tapBig(s);until(s,()=>s.a.swing<=0);assert.ok(s.a.guardLock>=.45&&s.a.atkCd>=.45);
 s.keys.KeyE=s.keys.KeyH=true;s.run(.3);assert.ok(!s.a.blocking);s.run(.3);assert.ok(s.a.blocking);
 const hit=pair();tapBig(hit);until(hit,()=>hit.a.swing<=0);assert.ok(!(hit.a.guardLock>.05),'landing it does not');
});
test('sent into a wall they go bonk, and lose no heart for it',()=>{
 const s=pair();const x=s.b.x;let wall=x;while('.S'.includes(s.G.grid[Math.floor((s.b.y+4-arena.OY)/arena.T)][Math.floor(wall/arena.T)]))wall+=4;
 s.a.x+=wall-x-70;s.b.x=s.a.x+64>wall-20?wall-22:s.a.x+64;tapBig(s);until(s,()=>s.b.hp<3);const hp=s.b.hp;let most=0;until(s,()=>{most=Math.max(most,s.b.stun);return s.b.flung===0;},.6);
 assert.equal(s.b.flung,0,'the wall was found');assert.equal(s.b.hp,hp);
});

/* ---------- rivals ---------- */
test('every rival gives at least as much warning as you do, and Easy gives nearly twice as much',()=>{
 for(const [name,l] of Object.entries(Big.levels)){assert.ok(l.slow>=1,name);assert.ok(l.see>=.2,name+' reacts no faster than a person');assert.ok(l.poke+l.dodge<1,name+' misses some');}
 const L=Big.levels;assert.ok(L.easy.slow>=1.7&&L.easy.poke===0);assert.ok(L.easy.see>L.medium.see&&L.medium.see>L.hard.see&&L.hard.see>L.steve.see);
});
test('rivals wind up for as long as their level says before any big swing leaves their arm',()=>{
 for(const diff of ['easy','medium','hard','steve']){
  arena.SEATS=null;const since=new Map(),waits=[];
  for(const seed of [31,32,33])sim.round(arena,{seed,diff,length:90,watch(G){for(const e of G.ents){if(e.charge>0){if(!since.has(e))since.set(e,G.clock);}else{if(e.swing>0&&e.swingKind==='heavy'&&since.has(e))waits.push({full:e.heavyReach,t:G.clock-since.get(e)});since.delete(e);}}}});
  const full=waits.filter(w=>w.full);assert.ok(full.length>=6,`${diff} tried ${full.length}`);
  assert.ok(Math.min(...full.map(w=>w.t))>=Big.WIND*Big.levels[diff].slow-.05,`${diff}: ${Math.min(...full.map(w=>w.t)).toFixed(2)}`);
  assert.equal(waits.length,full.length,diff+' never lets go early');
 }
});
test('a rival notices yours late, then answers it once and sticks to it',()=>{
 const e={ai:{}},o={id:4,charge:.1},level=Big.levels.hard,at=(now,r)=>Big.spot(e,o,{now,random:()=>r,d:60,far:90,level});
 assert.equal(at(0,.1),'');assert.equal(at(level.see-.02,.1),'');assert.equal(at(level.see+.02,.1),'poke');assert.equal(at(level.see+.3,.99),'poke');
 e.ai={};at(0,.6);assert.equal(at(1,.6),'dodge');e.ai={};at(0,.99);assert.equal(at(1,.99),'','some are missed');
 e.ai={};at(0,.1);assert.equal(Big.spot(e,o,{now:1,random:()=>0,d:400,far:90,level}),'','and not from across the room');
});

/* ---------- controls ---------- */
test('every device has a big swing button, and nothing chosen before Beta 149 changes',()=>{
 const d=Controls.fresh();for(const p of [...Object.values(d.keyboard),...d.pads])assert.ok(p.heavy.length>0);
 const old=structuredClone(d);for(const p of [...Object.values(old.keyboard),...old.pads])delete p.heavy;for(const p of old.pads)p.block=[2,5,6];
 old.keyboard.solo.dash=['KeyQ'];old.pads[1].atk=[5];old.pads[1].block=[2];
 const now=Controls.normalize(old);
 assert.deepEqual(now.keyboard.solo.dash,['KeyQ']);assert.deepEqual(now.keyboard.solo.heavy,['KeyU'],'the spare one is left');
 assert.deepEqual(now.pads[1].atk,[5]);assert.ok(!now.pads[1].heavy.includes(5));
 assert.deepEqual(now.pads[0].heavy,[5]);assert.deepEqual(now.pads[0].block,[2,6],'RB was a third Block');
 for(const [name,p] of Object.entries(now.keyboard)){const used=Object.values(p).flat();assert.equal(new Set(used).size,used.length,name);}
});
test('two people sharing a keyboard keep every key they chose before Beta 149, Q and U included',()=>{
 const acts=['up','down','left','right','atk','dash','block'],before=()=>{const s=structuredClone(Controls.fresh());for(const p of [...Object.values(s.keyboard),...s.pads])delete p.heavy;return s;};let tried=0;
 for(const half of ['kb1','kb2'])for(const act of acts)for(const key of Controls.keys){
  const old=before();old.keyboard[half][act]=[key];if(Controls.conflict(old.keyboard[half])||Controls.conflict(Controls.keyboard(old,'kb1',true),old.keyboard.kb2))continue;tried++;
  const now=Controls.normalize(old),what=`${half} ${act} on ${key}`;
  for(const h of ['kb1','kb2'])for(const a of acts)assert.deepEqual(now.keyboard[h][a],old.keyboard[h][a],what);
  assert.ok(now.keyboard.kb1.heavy.length&&now.keyboard.kb2.heavy.length,what);assert.equal(Controls.conflict(Controls.keyboard(now,'kb1',true),now.keyboard.kb2),'',what);
 }
 assert.ok(tried>200,'only '+tried);
});
test('the Faction Front never sees the button and keeps RB for Block',()=>{
 const b=Controls.battleBindings(Controls.fresh());assert.equal(b.kb.heavy,undefined);assert.equal(b.pad.heavy,undefined);assert.deepEqual(b.pad.block,[2,5,6]);assert.equal(b.skill,'KeyQ');
});

/* ---------- online ---------- */
test('a friend on either build can play with a friend on the other',()=>{
 const vm=require('node:vm'),body=(name,from,to)=>{const f=page.indexOf('function '+name+'('),a=page.indexOf(from,f),b=page.indexOf(to,a);assert.ok(f>=0&&a>f&&b>a,name);return page.slice(a,b+to.length);};
 // This build sends 2 for the big button. Beta 148 only asks whether it is there, and swings.
 const send=body('clientSend','const mv=[','],').slice(0,-1),sent=i=>vm.runInNewContext(send+';mv',{r1:v=>v,clamp:v=>v,NET:{an:0,dn:0},Number,Math,i});
 assert.equal(sent({heavy:true,atk:false})[2],2);assert.equal(sent({heavy:false,atk:true})[2],1);assert.equal(sent({atk:false})[2],0);assert.equal(sent({heavy:true}).length,8,'the packet is the length Beta 148 expects');
 const get=body('humanInput','const i=NET.inputs[ent.netId]','return out;'),seat=(row,latch={})=>vm.runInNewContext('(()=>{'+get+'})()',{NET:{inputs:{g:row}},L:latch,ent:{netId:'g'},Number,Math});
 const old=seat([1,0,1,0,0,.5]);assert.equal(old.atk,true);assert.equal(old.heavy,false,'an older friend holds Swing instead');
 const now=seat([1,0,2,0,0,.5]);assert.equal(now.atk,false);assert.equal(now.heavy,true);
 const latch={h:1};assert.equal(seat([0,0,0,0,0,null],latch).heavy,true,'a tap between two steps is kept');assert.equal(latch.h,0,'and used once');
});

/* ---------- Story and the Horde ---------- */
const cut=name=>{const at=page.indexOf('\nfunction '+name+'(')+1;assert.ok(at>0,name);return page.slice(at,page.indexOf('\n}',at)+2);};
test('in Story the button talks and turns winches wherever Swing does, and swings in a fight',()=>{
 const vm=require('node:vm'),c={busy:true,ADVENTURE:{playerInput:i=>c.busy?{...i,atk:false}:i}};vm.createContext(c);vm.runInContext(cut('storyInput'),c);
 const talk=c.storyInput({heavy:true,atk:false,mx:1});assert.equal(talk.heavy,false,'no blade comes out over the buns');assert.equal(talk.atk,false);
 c.busy=false;const fight={heavy:true,atk:false};assert.equal(c.storyInput(fight),fight);const light={atk:true};assert.equal(c.storyInput(light),light);
 assert.match(page,/if\(e\.human&&G\.campaign&&ADVENTURE\)inp=storyInput\(inp\);/);
});
test('against one foe with any number of hearts, big swings are no faster than quick ones',()=>{
 const rate=(key,on)=>{const s=pair();s.b.campaignMaxHp=s.b.hp=1e4;let f=0;s.run(20,()=>{Object.assign(s.b,{x:s.a.x+60,y:s.a.y,vx:0,vy:0});s.a.vx=s.a.vy=0;s.keys[key]=on(s,f++);});return (1e4-s.b.hp)/20;};
 const quick=rate('KeyF',(s,f)=>f%8<4),held=rate('KeyF',s=>!Big.ready(s.a)),button=rate('KeyQ',(s,f)=>f%8<4);
 assert.ok(held<=quick*1.02&&button<=quick*1.02,`${quick} quick, ${held} held, ${button} by button`);assert.ok(button>quick*.6,'and worth doing');
});

/* ---------- what you see ---------- */
test('the glowing patch is exactly what it hits, whichever way you face and however you move',()=>{
 // How much clear floor there is between somebody and the patch. Nought or less is standing on it.
 const clear=(p,b)=>{const dx=b.x-p.x,dy=b.y-p.y,off=Math.atan2(dy,dx)-p.face,a=Math.abs(Math.atan2(Math.sin(off),Math.cos(off)));if(a<=1.4)return Math.hypot(dx,dy)-p.r-b.r;
  return Math.min(...[-1.4,1.4].map(s=>{const x=Math.cos(p.face+s),y=Math.sin(p.face+s),t=Math.max(0,Math.min(p.r,dx*x+dy*y));return Math.hypot(dx-x*t,dy-y*t);}))-b.r;};
 // Standing still, walking on at them, walking off sideways, and swinging the mouse round after letting go.
 let hits=0,misses=0;for(const how of ['still','on','side','spin'])for(let deg=0;deg<360;deg+=15)for(const gap of [44,60,76,92,108,124]){
  const s=pair({gap:200});s.G.grid=s.G.grid.map((row,y)=>y>0&&y<s.G.grid.length-1?row.map((t,x)=>x>0&&x<row.length-1?'.':t):row);
  if(how==='on')s.keys.KeyD=true;if(how==='side')s.keys.KeyW=true;s.keys.KeyQ=true;s.run(.05);s.keys.KeyQ=false;let patch=null;
  const hold=()=>{const p=patch||arena.bigPatch(s.a);if(!(s.a.swing>0))patch=arena.bigPatch(s.a);Object.assign(s.b,{x:p.x+Math.cos(p.face+deg*Math.PI/180)*gap,y:p.y+Math.sin(p.face+deg*Math.PI/180)*gap,vx:0,vy:0});};
  hold();until(s,()=>{hold();return s.a.swing>0&&s.a.swingKind==='heavy';});assert.equal(s.a.face,patch.face,'letting go does not turn you');if(how==='spin')s.a.face+=1.6;
  let hit=false,room=1e9;for(let i=0;i<20&&s.a.swing>0;i++){if(how==='spin')s.a.face+=.2;hold();room=clear(patch,s.b);arena.update(STEP);assert.equal(s.a.face,patch.face,'the sword goes where the patch was');if(s.b.hp<3){hit=true;break;}}
  if(Math.abs(room)<1.5)continue; // Right on the line.
  assert.equal(hit,room<0,`${how}, ${deg} degrees round, ${gap} away, ${room.toFixed(0)} clear`);hit?hits++:misses++;
 }
 assert.ok(hits>100&&misses>100,hits+' and '+misses);assert.match(cut('drawWindUps'),/CKBigSwing\.floor\(ctx,\{\.\.\.bigPatch\(e\),y:e\.y\+6,/,'and it is that patch that is drawn');
});
test('letting go early lands shorter than the whole patch',()=>{
 const far=held=>{let last=0;for(let gap=60;gap<150;gap+=2){const s=pair({gap});s.keys.KeyF=true;let big=false;for(let i=0;i<100;i++){s.keys.KeyF=i*STEP<held;big||=s.a.swingKind==='heavy';s.b.x=big||s.a.charge>0?s.a.x+gap:s.a.x+300;s.b.y=s.a.y;s.b.vx=s.b.vy=0;arena.update(STEP);}if(s.b.hp<3)last=gap;}return last;};
 const early=far(.55),full=far(1);assert.ok(early>=70,'early '+early);assert.ok(full-early>=12,early+' and then '+full);
});
const pen=()=>{const log=[],c=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{log.push([k,...a.map(v=>typeof v==='number'?+v.toFixed(3):v)]);},set:(t,k,v)=>{log.push([k,typeof v==='number'?+v.toFixed(3):v]);return true;}});return {c,log};};
test('it fills as it builds, changes when it is ready, and keeps still for calm settings',()=>{
 const floor=(fill,clock,calm)=>{const p=pen();Big.floor(p.c,{x:0,y:0,face:0,r:100,fill,clock,calm,col:'red'});return p.log;},arcs=log=>log.filter(r=>r[0]==='arc').map(r=>r[3]);
 assert.ok(Math.min(...arcs(floor(.3,0)))<Math.min(...arcs(floor(.8,0))));assert.deepEqual([...new Set(arcs(floor(1,0)))],[100]);
 assert.notDeepEqual(floor(.99,0).filter(r=>r[0]==='strokeStyle'),floor(1,0).filter(r=>r[0]==='strokeStyle'));
 assert.notDeepEqual(floor(1,.1,false),floor(1,.16,false));assert.deepEqual(floor(1,.1,true),floor(1,.16,true));
 const glint=(age,clock,calm)=>{const p=pen();Big.glint(p.c,{x:0,y:0,size:10,age,clock,calm});return p.log;};
 assert.notDeepEqual(glint(.05,.1,false),glint(.3,.2,false));assert.deepEqual(glint(.05,.1,true),glint(.3,.2,true));
});
test('the sword grows with the wind-up and is its own size again afterwards',()=>{
 const vm=require('node:vm'),c={CKBigSwing:Big,Math};vm.createContext(c);vm.runInContext(cut('bladeSize'),c);
 const at=o=>c.bladeSize({charge:0,swing:0,...o});assert.equal(at({}),1);assert.ok(at({charge:.1})>1&&at({charge:.3})>at({charge:.1})&&at({charge:Big.FULL})>=1.8);
 assert.equal(at({swing:.2,swingKind:'light'}),1);assert.ok(at({swing:.2,swingKind:'heavy',heavyReach:true})>=1.8);assert.ok(at({swing:.01,swingKind:'heavy',heavyReach:true})<1.2);
 assert.match(fs.readFileSync(path.join(__dirname,'../game/armour.js'),'utf8'),/if\(e\.bigBlade>1&&!weapon/);
 assert.match(cut('drawWindUps'),/e\.bigBlade=e\.wpn\?1:bladeSize\(e\)/);
});
test('on a phone the Swing button fills, then says to let go',()=>{
 const vm=require('node:vm'),marks=new Set(),style={},b={classList:{toggle:(k,on)=>on?marks.add(k):marks.delete(k)},style:{setProperty:(k,v)=>style[k]=v},textContent:'Swing'},e={human:1,charge:0},pad={hidden:false};
 const c={$:id=>id==='touch'?pad:b,touchSeat:()=>1,NET:{role:null},G:{ents:[{human:0,charge:.35},e],quietStory:false},windingUp:o=>o.charge>0,CKBigSwing:Big,Math};vm.createContext(c);vm.runInContext(cut('swingDial'),c);
 const say=charge=>{e.charge=charge;c.swingDial();return [b.textContent,+style['--wind'],[...marks].join()];};
 assert.deepEqual(say(0),['Swing',0,'']);assert.deepEqual(say(Big.HALF),['Swing',.5,'winding']);assert.deepEqual(say(Big.FULL),['Let go!',1,'winding,ready']);assert.deepEqual(say(0),['Swing',0,'']);
 c.G.quietStory=true;c.swingDial();assert.equal(b.textContent,'Interact');
 const css=fs.readFileSync(path.join(__dirname,'../game/thumb-pad.css'),'utf8');assert.match(css,/#bSwing::after\{[^}]*var\(--wind,0\)/s);assert.match(css,/#bSwing\.ready\{/);
});
test('it has words and sounds of its own, and an older friend sees a plain star',()=>{
 const F=require('../game/flock-fx.js');assert.equal(F.BLOWS.length,4);F.BLOWS.forEach((w,i)=>assert.equal(F.said(F.BIG+i),w));assert.equal(F.said(-1),'');assert.ok(F.WORDS.length<=F.BIG,'no number means two things');assert.equal(F.said(0),F.WORDS[0]);
 for(const k of ['charge','bigReady','bigSwing','wallop'])assert.ok(page.includes("k==='"+k+"')"),k);
});
test('the first match says how, once, for whatever is in your hands',()=>{
 const vm=require('node:vm'),c={NET:{role:null},G:{ents:[{human:1}]},INPUT:'touch',SEATS:null,classicDevices:new Map(),CONTROLS:Controls.fresh(),CKControls:Controls,touchSeat:()=>1,keyboardProfile:()=>'solo'};vm.createContext(c);vm.runInContext(cut('bigKey')+page.split('\n').find(l=>l.startsWith('function bigTip(')),c);
 assert.match(c.bigTip({human:1}),/^Hold Swing/);c.INPUT='kbm';assert.match(c.bigTip({human:1}),/^Press Q /);c.INPUT='pad';c.classicDevices.set(1,{dev:'pad',idx:0});assert.match(c.bigTip({human:1}),/^Press RB /);
 for(const i of ['touch','kbm','pad']){c.INPUT=i;assert.ok(c.bigTip({human:1}).length<70);}
});
test('somebody back from Beta 148 is told once too, and a pad is told where Block went',()=>{
 const vm=require('node:vm'),line=n=>page.split('\n').find(l=>l.startsWith('function '+n+'('));
 const back=({input='kbm',pads,dev,hits=3,taught=['pit','heavy'],campaign=null,horde=null,quietStory=false,clock=0}={})=>{
  const s=Controls.fresh();if(pads)s.pads[0]={...s.pads[0],...pads};
  const c={NET:{role:null},G:{ents:[{human:1}],tips:[],tipT:0,tipGap:0,feed:[],clock,campaign,horde,quietStory},INPUT:input,SEATS:null,classicDevices:new Map(dev?[[1,{dev:'pad',idx:0}]]:[]),CONTROLS:s,CKControls:Controls,touchSeat:()=>1,keyboardProfile:()=>'solo',TAUGHT:new Set(taught),hitsLanded:hits,isMine:e=>!!e.human};
  c.taught=k=>c.TAUGHT.add(k);vm.createContext(c);vm.runInContext(['bigKey','blockHint','teachBig'].map(cut).join('\n')+'\n'+['bigTip','tip','feed'].map(line).join('\n'),c);
  const said=[];for(let t=0;t<240;t++){c.G.clock+=STEP;c.teachBig();said.push(...c.G.tips.splice(0),...c.G.feed.splice(0).map(f=>f.text));}return {said,c};
 };
 assert.deepEqual(back().said,['Press Q for a big swing. Two hearts, and off they go.']);assert.match(back({input:'touch'}).said.join(),/^Hold Swing/);
 assert.deepEqual(back({input:'pad',dev:true}).said,['RB is your big swing now. Block is on X or LT.']);
 // RB stayed a Block for anybody who had chosen their own buttons, so nobody tells them it moved.
 assert.match(back({input:'pad',dev:true,pads:{block:[5],heavy:[11]}}).said.join(),/^Press R3 /);
 // A new player hears it after three hits, not before, and nobody hears it twice, or in the middle of a story.
 assert.deepEqual(back({hits:2}).said,[]);assert.match(back({input:'pad',dev:true,clock:20}).said.join(),/^Press RB /);assert.deepEqual(back({taught:['big']}).said,[]);assert.deepEqual(back({campaign:{}}).said,[]);
 const {c,said}=back();Object.assign(c.G,{tip:said[0],tipT:2.2});c.tip('hole','Hole',true);assert.deepEqual([...c.G.tips],['Hole',said[0]]);Object.assign(c.G,{tips:[],tipT:1});c.tip('hole2','Hole',true);assert.deepEqual([...c.G.tips],['Hole']);
 // Story and Horde only pass on that Block moved, and never over a quiet scene.
 for(const place of [{campaign:{}},{horde:{}}]){assert.deepEqual(back({input:'pad',dev:true,...place}).said,['RB is your big swing now. Block is on X or LT.']);assert.deepEqual(back(place).said,[]);assert.deepEqual(back({input:'pad',dev:true,clock:20,...place}).said,[]);}
 assert.deepEqual(back({input:'pad',dev:true,campaign:{},quietStory:true}).said,[]);
 assert.match(cut('update'),/\n stepBanner\(dt\);teachBig\(\);/);for(const i of [true,false])assert.ok(back({input:'pad',dev:true,clock:i?0:20}).said[0].length<70);
});
test('the big word is drawn once, over the names and hearts',()=>{
 const F=require('../game/flock-fx.js'),vm=require('node:vm'),drawn=[],c={CKFlockFx:{BIG:F.BIG,drawStar:(x,p)=>drawn.push(p.word)},G:{parts:[{kind:'bonk',word:F.BIG+1},{kind:'bonk',word:2},{kind:'bonk',word:-1},{kind:'star'}]},ctx:{},SET:{flash:true},quietScenery:{matches:false}};
 vm.createContext(c);vm.runInContext(page.split('\n').find(l=>l.startsWith('function drawBigWords(')),c);c.drawBigWords();assert.deepEqual(drawn,[F.BIG+1]);
 assert.match(cut('drawParts'),/if\(p\.kind==='bonk'\)\{if\(!\(p\.word>=CKFlockFx\.BIG\)\)/);
 const from=page.indexOf('\nfunction draw(){'),order=['drawParts();','drawYou(e)','drawBigWords();','drawHUD();'].map(k=>page.indexOf(k,from));assert.deepEqual([...order].sort((p,q)=>p-q),order);
});
