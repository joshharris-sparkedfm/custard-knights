'use strict';
// Sergeant Peck, the Siege Coop and Motherclukka: how big they are, who may finish them and what each new move does.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/horde.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx={CKHorde:H,Image:class{}};for(const f of ['kitchens','kitchen-tricks','boss-acts','oven-watch'])vm.runInNewContext(read('game/'+f+'.js'),ctx);
const W=ctx.CKWatch,B=ctx.CKBossActs,ID='8c6c637a-130a-4d73-b79b-fa1cee3df19a',near=(a,b,d=.01)=>assert.ok(Math.abs(a-b)<d,a+' is not '+b);
const WAVES={peck:5,coop:10,mother:15};
// A boss in the middle of the floor, one person beside it and everybody else parked in the corner.
function court({id='peck',humans=1,shield=null,spice=0,stage=1,built=false,wave=WAVES[id]}={}){
 const hits=[],said=[],cheers=[],noop=()=>{};
 const g={roundId:ID,grid:[],stats:{parries:0},ents:Array.from({length:4},(_,i)=>({id:i,human:i<humans?i+1:0,hitSet:[],r:22,hp:99,guard:1.5,face:0,score:0,inv:0,vx:0,vy:0,x:260+i*30,y:680}))};
 W.reset(g,136);const s=g.horde;s.spice=spice;
 const watch=W.install({alive:e=>!e.dead,sound:noop,music:noop,spark:noop,float:(x,y,t)=>said.push(t),finish:noop,cheer:(b,line)=>cheers.push(line),
  angle:(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),blocks:e=>!!e.blocking,block:noop,parry:e=>shield==='timed'&&e.human>0,damage:(e,n,d,o)=>{e.hp-=d;hits.push([e.id,d,o.how])}});
 const advance=n=>{for(let i=0;i<n;i++)watch.step(g,1/60)};
 Object.assign(s,{wave,completed:wave-1,time:.001});if(built)for(const p of s.sites)p.hp=p.max;advance(1);
 for(const e of g.ents)Object.assign(e,{x:260+e.id*30,y:680,vx:0,vy:0});
 s.spawnIn=999;s.pending=0;const b=s.boss;Object.assign(b,{x:760,y:440,special:9,cd:9});
 for(let i=0;i<9&&b.stage<stage;i++){b.hp=B.floorOf(b)+1;b.stun=0;swat(1);b.reel=0}
 b.special=9;b.stun=b.wary=0;b.down=0;
 // One plain blow, from a person or from the staff.
 function swat(hp,e=g.ents[0],kind='light'){const was=[e.x,e.y];Object.assign(e,{x:b.x-b.r-18,y:b.y,face:0,swingKind:kind,hitSet:[]});b.meleeUntil=[];const left=b.hp;watch.swing(s,e,70,-1,1,hp);[e.x,e.y]=was;return left-b.hp}
 return {g,s,b,watch,hits,said,cheers,advance,swat,me:g.ents[0],staff:g.ents[3]};
}
const until=(c,f,n=900)=>{for(let i=0;i<n;i++){if(f(c.b,c.s))return i;c.advance(1)}assert.fail('never happened: '+f)};
// Start one move now, aimed at somebody standing at this distance to the left.
function act(c,move,at=230){Object.assign(c.me,{x:c.b.x-at,y:c.b.y});const deck=B.CAST[c.b.id].deck[c.b.stage-1];c.b.turns=deck.indexOf(move);assert.ok(c.b.turns>=0);c.b.special=0;c.b.cd=9;c.advance(1);assert.equal(c.b.move,move)}

test('a boss is sized for the heat, the people and the recipes, and every one of them counts',()=>{
 const size=(wave,o={})=>{const s=H.create({x:206,y:440},[],136);Object.assign(s,{wave,completed:wave-1},o);H.start(s);return s.boss.hp};
 for(const wave of [5,10,15]){
  const plain=size(wave);assert.ok(plain>H.BOSSES[wave].hp*2.5);
  assert.ok(size(wave,{spice:1})>plain);assert.ok(size(wave,{spice:2})>size(wave,{spice:1}));
  assert.ok(size(wave,{people:4})>plain*3);assert.ok(size(wave,{people:2})>plain*1.6);
  const six=Object.fromEntries(['brew','glaze','cream','bricks','apron','leftovers'].map((id,i)=>[i+1,id]));
  assert.ok(size(wave,{picks:six})>plain*1.1);
  assert.equal(size(wave,{picks:{6:'wood',11:'wood'}}),plain,'wood is not a recipe');
 }
 assert.equal(H.upgrades({picks:{6:'wood',11:'cream',12:'glaze'}}),2);assert.equal(H.upgrades({}),0);
 // BOSSES keeps the plain numbers, which the Long Night and the Roast still grow from.
 assert.deepEqual([5,10,15].map(n=>H.BOSSES[n].hp),[15,23,30]);
 const roast=H.create({x:206,y:440},[],136);Object.assign(roast,{wave:5,completed:4,people:4,spice:2,menu:{seed:[...Array(99).keys()].find(k=>H.guest({menu:{seed:k}},5))}});
 H.start(roast);assert.equal(roast.boss.id,'roast');assert.equal(roast.boss.hp,25,'the Roast keeps its own rules');
});
test('Long Night bosses grow each time they come back, by less than the flock does',()=>{
 const size=(wave,o={})=>{const s=H.create({x:206,y:440},[],136);Object.assign(s,{wave,completed:wave-1,...o});return H.heft(s,H.wave(wave).boss)};
 for(const first of [20,25,30]){const a=[0,15,30,45].map(k=>size(first+k));for(let i=1;i<a.length;i++){assert.ok(a[i]>a[i-1]);assert.ok(a[i]<a[0]*1.6)}}
 assert.equal(size(20,{spice:0}),size(20,{spice:2}),'one heat for everybody');
});
test('the people on the watch are counted before the wave and kept for the whole of it',()=>{
 const solo=court().b.max,four=court({humans:4}).b.max;assert.ok(four>solo*3,four+' '+solo);
});
test('helpers, cannons and traps can never take more than their share, and never the last crumb',()=>{
 for(const id of ['peck','coop','mother']){
  const c=court({id}),{b,s,staff}=c;
  let took=0;for(let i=0;i<400;i++)took+=c.swat(1,staff);
  assert.equal(b.stage,1);assert.ok(took>0&&took<=Math.ceil(b.max*.32*.3)+1e-6,id+' '+took);assert.ok(b.hp>B.floorOf(b));assert.ok(B.spared(b));
  b.stun=2;assert.equal(c.swat(5,staff),0,'not even flat on its face');b.stun=0;
  // Down to the last crumb of the last round.
  Object.assign(b,{stage:3,staffed:0,hp:4});for(let i=0;i<50;i++)c.swat(2,staff);
  assert.equal(b.hp,1);assert.equal(s.boss,b);
  c.swat(1);assert.equal(s.boss,null);assert.equal(s.kills,1);
 }
});
test('with every defence built and nobody at the controls a boss still stands, and the watch ends instead',()=>{
 for(const id of ['peck','coop','mother'])for(const humans of [0,1]){
  const c=court({id,humans,built:true}),{s,g,b}=c;s.pending=0;b.special=2;b.cd=0;
  let i=0;for(;i<60*180&&s.phase==='attack'&&s.boss;i++)c.advance(1);
  assert.equal(s.boss,b,id+' fell to nobody');assert.equal(s.phase,'lost',id+' waited for ever');assert.ok(b.hp>b.max*.5);
 }
});
test('three rounds: each one stops at its notch, staggers, and nothing gets through while it does',()=>{
 for(const id of ['peck','coop','mother']){
  const c=court({id}),{b,s}=c,seen=[];s.oven.hp=10;
  for(const stage of [1,2]){
   const floor=B.floorOf(b);b.stun=5;c.swat(999);
   assert.equal(b.hp,floor,'a big blow cannot skip a round');assert.equal(b.stage,stage+1);assert.equal(b.stun,0);
   near(b.reel,B.RULES.reel);seen.push(s.message);assert.equal(s.oven.hp,10+Math.round(s.oven.max*B.RULES.warm[0]),'a round won warms the oven');s.oven.hp=10;
   assert.equal(c.swat(9),0);assert.equal(b.hp,floor);
   c.advance(Math.ceil(B.RULES.reel*60)+1);assert.equal(b.reel,0);assert.ok(c.swat(1)>0);
  }
  assert.equal(new Set(seen).size,2);assert.equal(b.max*B.RULES.notch[2],0);
 }
});
test('a round won pushes everybody back a step, and hurts nobody',()=>{
 const c=court({humans:2}),{b,g}=c,[a,far]=g.ents;b.hp=B.floorOf(b)+1;c.swat(1);Object.assign(a,{x:b.x-70,y:b.y,vx:0,vy:0});Object.assign(far,{x:b.x-400,y:b.y,vx:0,vy:0});c.advance(1);
 assert.ok(a.vx<-300);assert.equal(far.vx,0);assert.deepEqual(c.hits,[]);a.vx=0;c.advance(1);assert.equal(a.vx,0,'once only');
});
test('every mark, look and card can be painted in every round, and leaves the brush as it found it',()=>{
 const pen=()=>{const c={depth:0,n:0,words:[]};return new Proxy(c,{get:(o,k)=>k in o?o[k]:k==='save'?()=>o.depth++:k==='restore'?()=>{o.depth--;assert.ok(o.depth>=0)}:k==='measureText'?w=>({width:String(w).length*9}):k==='fillText'?w=>o.words.push(w):(...a)=>{o.n++;for(const v of a)if(typeof v==='number')assert.ok(Number.isFinite(v),String(k)+' got '+v);return {addColorStop(){}}},set:(o,k,v)=>(o[k]=v,true)})};
 const paint=(c,motion)=>{const p=pen(),{g,s,b}=c;g.clock=s.time;B.floor(p,g,s.time);for(const front of [false,true])B.trim(p,g,b,front,motion);B.above(p,g,motion);B.bar(p,0,0,200,Math.max(0,b.hp/b.max),b.stage,b.reel>0);B.card(p,g);assert.equal(p.depth,0);return p};
 for(const id of ['peck','coop','mother'])for(const stage of [1,2,3]){
  const deck=B.CAST[id].deck[stage-1];
  for(const move of deck){const c=court({id,stage});if(['charge','bell'].includes(move)){c.b.special=0;c.advance(1)}else act(c,move);for(let i=0;i<40;i++){paint(c,i%2===0);c.advance(9)}}
 }
 const c=court({stage:1});c.b.age=1;assert.ok(paint(c,true).words.join(' ').includes('SERGEANT PECK'));
 c.b.hp=B.floorOf(c.b)+1;c.swat(1);c.advance(20);assert.ok(paint(c,true).words.join(' ').includes('ROUND TWO'));
 for(const id of ['peck','coop','mother']){const d=court({id,stage:3});d.b.hp=1;d.swat(1);d.advance(30);const p=pen();B.floor(p,d.g,1);B.card(p,d.g);assert.equal(p.depth,0);assert.ok(p.words.includes(B.CAST[id].cheer))}
});
test('each round changes the look: a helmet and a plate come off, hatches fly open, and she puffs up',()=>{
 const peck=court();peck.advance(1);assert.equal(peck.b.bare,0);
 for(const n of [2,3]){const c=court({stage:n});c.advance(1);assert.equal(c.b.bare,n-1);assert.ok(c.b.lid,'something flies off')}
 const coop=court({id:'coop',stage:2});coop.advance(1);assert.ok(coop.b.agape>.3);
 const a=B.grow(court({id:'mother'}).b),z=B.grow(court({id:'mother',stage:3}).b);assert.ok(z>a*1.1);
});
test('double damage while it is dazed, and only a flinch if you try it again straight away',()=>{
 const c=court({shield:'timed'}),{b,me}=c;assert.equal(c.swat(1),1);
 const peck=()=>{Object.assign(me,{x:b.x-b.r-14,y:b.y,blocking:true,guard:1.5});b.cd=0;b.special=9;b.windTarget=null;let i=0;while(!(b.stun>0)&&i++<200)c.advance(1);me.blocking=false;Object.assign(me,{x:260,y:680});return b.stun};
 near(peck(),2,.05);assert.equal(c.swat(1),2);
 until(c,q=>!(q.stun>0));c.advance(1);assert.ok(b.wary>3);assert.ok(peck()<=B.RULES.flinch+.01,'still on guard');
 c.advance(Math.ceil(B.RULES.wary*60)+40);near(peck(),2,.05);
});
test('a charge that flattened somebody earns the crew far less than one that missed',()=>{
 const c=court({stage:1}),{b,me}=c;const run=hit=>{b.stun=b.wary=b.smug=0;b.down=0;Object.assign(b,{x:760,y:440,special:0,turns:0});Object.assign(me,{x:600,y:440});c.advance(1);assert.equal(b.state,'tell');if(!hit)me.y=640;until(c,q=>q.stun>0);return b.stun};
 const missed=run(false),hit=run(true);assert.ok(c.hits.length);assert.ok(missed>1.5&&hit<=B.RULES.smug,missed+' '+hit);
});
test('Peck calls a parade: three lanes, a slow warning, and bonking both recruits stops the lot',()=>{
 const c=court({stage:2}),{b,s,me}=c;act(c,'parade');
 assert.equal(b.squad.length,2);assert.equal(B.marks(s).length,3);assert.ok(b.timer>1.2);
 assert.ok(B.danger(s,me.x,me.y));assert.equal(B.danger(s,me.x,me.y+260),null);
 for(const q of [...b.squad]){Object.assign(me,{x:q.x-30,y:q.y,face:0,hitSet:[],swingKind:'light'});c.watch.swing(s,me,60,-2,2,1)}
 assert.equal(b.squad.length,0);c.advance(1);assert.ok(b.stun>2);assert.equal(b.move,null);assert.deepEqual(c.hits,[]);
 const d=court({stage:2});act(d,'parade');until(d,(q)=>q.state==='rush');until(d,(q)=>!q.move);
 assert.deepEqual(d.hits.map(h=>h[0]),[0],'standing in the lane hurts once');
});
test('the last lane is run twice, there and back, and only then is he dizzy',()=>{
 const c=court({stage:3}),{b,me}=c;act(c,'turn');const from=b.x;me.y=640;
 until(c,q=>q.leg===1);const far=b.x;assert.ok(from-far>150);assert.ok(!(b.stun>0));
 until(c,q=>q.stun>0);assert.ok(Math.abs(b.x-from)<30);assert.ok(b.stun>2);assert.deepEqual(c.hits,[]);
});
test('the spoon sweeps the ring once: outside is safe, a timed block sticks it, and hens get stirred too',()=>{
 const c=court({id:'coop',stage:2}),{s,b,me}=c;act(c,'spoon',120);const at=c.hits.length;
 s.hens=[{id:70,type:'hen',hp:4,max:4,x:b.x+90,y:b.y,r:16,speed:0,walk:0,cd:99,stun:0,lane:0,vx:0,vy:0,face:0}];
 assert.equal(B.marks(s)[0].kind,'ring');until(c,q=>q.state==='rush');until(c,q=>!q.move);
 assert.equal(c.hits.length-at,1);assert.ok(s.hens[0].hp<4);assert.ok(b.stun<=B.RULES.smug);
 const out=court({id:'coop',stage:2});act(out,'spoon',B.RULES.spoon+40);until(out,q=>q.state==='rush');until(out,q=>!q.move);assert.deepEqual(out.hits,[]);assert.ok(out.b.stun>1.5);
 const held=court({id:'coop',stage:2,shield:'timed'});act(held,'spoon',120);held.me.blocking=true;until(held,q=>q.stun>0);assert.ok(held.b.stun>2.5);assert.deepEqual(held.hits,[]);
});
test('the runaway hen house is tipped by a barricade, a timed block, a bash or a heavy swing',()=>{
 const roll=()=>{const c=court({id:'coop',stage:3});act(c,'roll',300);c.me.y=640;until(c,q=>q.state==='rush');return c};
 for(const kind of ['bash','heavy']){const c=roll();c.swat(1,c.me,kind);assert.equal(c.b.tipped,1,kind);assert.ok(c.b.stun>3);c.advance(20);assert.ok(c.b.tip>.9)}
 const light=roll();light.swat(1);assert.ok(!light.b.tipped);
 const block=court({id:'coop',stage:3,shield:'timed'});act(block,'roll',300);block.me.blocking=true;until(block,q=>q.stun>0);assert.equal(block.b.tipped,1);assert.deepEqual(block.hits,[]);
 const wall=roll(),p=wall.s.sites.find(q=>q.kind==='wall');Object.assign(p,{hp:p.max,x:wall.b.x-120,y:wall.b.y});until(wall,q=>q.stun>0);assert.equal(wall.b.tipped,1);assert.ok(p.hp<p.max);
 const missed=roll();until(missed,q=>!q.move);assert.ok(!missed.b.tipped);assert.ok(missed.b.stun>0&&missed.b.stun<1.5);
});
test('giant eggs roll in three lanes, hurt whoever they meet, and go back to sender off a sword',()=>{
 const c=court({id:'mother',stage:2}),{b,s,me}=c;act(c,'eggs',300);assert.equal(B.marks(s).length,3);
 until(c,q=>q.rollers?.length===3);const q=b.rollers[1];
 c.advance(6);Object.assign(me,{x:q.x-34,y:q.y,face:0,hitSet:[],swingKind:'light'});c.watch.swing(s,me,60,-2,2,1);
 assert.equal(q.back,0);const hp=b.hp;Object.assign(me,{x:260,y:680});until(c,z=>z.hp<hp);assert.ok(hp-b.hp>=3);assert.ok(b.stun>1.5);
 const d=court({id:'mother',stage:2});act(d,'eggs',300);until(d,z=>z.rollers?.length===3);until(d,z=>!z.rollers.length);assert.equal(d.hits.length,1);assert.match(d.hits[0][2],/egg/);
});
test('Motherclukka sits by the oven and blows it out. A shield holds you still, and enough blows stop her',()=>{
 const c=court({id:'mother',stage:3}),{b,s,me}=c;act(c,'brood',200);assert.ok(b.mark);
 until(c,q=>q.storm>0);const oven=s.oven.hp;Object.assign(me,{x:b.x+110,y:b.y,vx:0,vy:0});c.advance(20);assert.ok(me.vx>200,'blown away '+me.vx);
 Object.assign(me,{vx:0,vy:0,blocking:true});c.advance(20);assert.equal(me.vx,0);
 until(c,q=>s.oven.hp<=oven-2);
 for(let i=0;i<60&&!(b.stun>0);i++){c.swat(1);c.advance(1)}
 assert.ok(b.stun>2.5);const left=s.oven.hp;c.advance(120);assert.equal(s.oven.hp,left);
 const d=court({id:'mother',stage:3});act(d,'brood',200);until(d,q=>q.storm>0);until(d,q=>!q.move);assert.ok(d.s.oven.hp>=d.s.oven.max-6,'one storm never empties the oven');
});
test('it wants people more than the oven, until nobody bothers with it',()=>{
 const c=court({built:false}),{b,me,s}=c;Object.assign(b,{x:560,y:440,special:99});Object.assign(me,{x:760,y:440,inv:99});
 const x=b.x;c.advance(60);assert.ok(b.x>x+20,'follows a person two paces off');
 b.special=99;me.x=1100;me.y=600;until(c,q=>q.bored,60*30);assert.match(s.message,/bored/);
 Object.assign(b,{x:560,y:440});Object.assign(me,{x:680,y:440});const from=b.x;c.advance(60);assert.ok(b.x<from-20,'off to the oven');
 c.swat(1);c.advance(1);assert.equal(b.bored,false);
});
test('past its time a slow crew hits harder, a quick one does not, and a round still ends at its notch',()=>{
 const c=court(),{b}=c;b.stage=3;b.hp=10;b.age=B.RULES.late.peck-1;b.seen=b.age;b.dealt=30;assert.equal(c.swat(1),1);
 b.age=B.RULES.late.peck+20;assert.ok(c.swat(1)>1);
 b.hp=10;b.dealt=600;assert.equal(c.swat(1),1,'they are quick enough already');
 b.hp=9;b.dealt=1;const took=c.swat(1);assert.ok(took<=B.RULES.most,'never more than the cap');
});
test('half the flock waits for round two and the rest for round three, then all of it comes',()=>{
 const s=H.create({x:206,y:440},[],136);Object.assign(s,{wave:15,completed:14});H.start(s);const total=H.now(s).total;s.boss.stage=1;
 const come=()=>{let n=0;for(let i=0;i<400;i++){s.spawnIn=0;s.hens=[];if(!H.hatch(s))break;n++}return n};
 const one=come();near(one,total/2,2);assert.ok(H.held(s));assert.equal(come(),0);
 s.boss.stage=2;assert.ok(!H.held(s));const two=come();assert.ok(two>0);s.boss.stage=3;const three=come();assert.ok(three>0);assert.equal(s.pending,0);
 const n=H.create({x:206,y:440},[],136);Object.assign(n,{wave:30,completed:29,night:{seed:1}});H.start(n);n.boss.stage=3;const t=n.pending;let k=0;while(!H.held(n)&&k++<400){n.spawnIn=0;n.hens=[];H.hatch(n)}
 assert.ok(n.pending>t*.5,'most of a Long Night flock waits to see who wins');n.boss=null;assert.ok(!H.held(n));
});
test('a round won warms the oven more the gentler the heat',()=>{
 const won=spice=>{const c=court({id:'mother',spice});c.s.oven.hp=10;c.swat(999);return c.s.oven.hp-10};
 const [mild,hot,extra]=[0,1,2].map(won);assert.ok(mild>hot&&hot>extra&&extra>0,[mild,hot,extra].join());
});
test('on Mild the flock nibbles while a boss is up, and bites as usual when it is gone or the heat is on',()=>{
 const peck=(spice,boss,type='hen')=>{
  const c=court({id:'mother',spice}),{s,g}=c;if(!boss){s.boss=null;s.pending=9}else Object.assign(c.b,{x:1100,y:200});
  for(const e of g.ents)Object.assign(e,{x:1100,y:680});s.hens=[{id:900,lane:1,type,hp:9,max:9,speed:80,r:16,x:s.oven.x+58,y:s.oven.y,vx:0,vy:0,walk:0,face:Math.PI,cd:0,stun:0,flash:0,fx:{}}];
  const was=s.oven.hp;let i=0;while(s.oven.hp===was&&i++<240)c.advance(1);return was-s.oven.hp;
 };
 assert.equal(peck(0,true),1);assert.equal(peck(0,false),2);assert.equal(peck(1,true),2);assert.equal(peck(2,true),2);
 assert.equal(peck(0,true,'heavy'),2);assert.equal(peck(0,false,'heavy'),3);
});
test('a crew that has all chased the bird is called home once a round. One at home, or one alone, is not',()=>{
 const call=(humans,home,low=true)=>{
  const c=court({id:'mother',humans}),{s,g,b}=c;for(const e of g.ents)Object.assign(e,{x:1000,y:500});if(home)Object.assign(g.ents[0],{x:s.oven.x+90,y:s.oven.y});
  s.oven.hp=Math.floor(s.oven.max*(low?.45:.9));let n=0;for(let i=0;i<120;i++){c.advance(1);if(/run home/.test(s.message))n++;s.message=''}
  return n;
 };
 assert.equal(call(4,false),1);assert.equal(call(2,false),1);assert.equal(call(4,true),0);assert.equal(call(1,false),0);assert.equal(call(4,false,false),0);
});
test('a finish: a cheer, a card, a breather and a warmer oven before the next wave',()=>{
 const c=court({stage:3}),{b,s}=c;s.oven.hp=10;b.hp=1;c.swat(1);
 assert.equal(s.boss,null);assert.deepEqual(c.cheers,['curdled']);assert.ok(s.fallen.cheer);assert.match(s.message,/Sergeant Peck/);
 assert.equal(s.oven.hp,10+Math.round(s.oven.max*B.RULES.stoke));
 c.advance(60);assert.equal(s.phase,'attack','the washing up can wait');c.advance(150);assert.equal(s.fallen,null);assert.equal(s.phase,'build');assert.equal(s.wave,6);
});
test('the shout for each finish is one the herald already owns',()=>{
 const herald=read('game/herald.js');for(const id of Object.keys(B.CAST))assert.ok(herald.includes(B.CAST[id].line),B.CAST[id].line);
 assert.match(read('index.html'),/cheer:\(b,line\)=>/);
});
test('helpers step out of the marks, and take the long way if they were not looking',()=>{
 const c=court({stage:2}),{s,g,b}=c;act(c,'parade');const e=g.ents[2];Object.assign(e,{x:b.x-150,y:b.y+4});b.timer=b.windFor*.1;
 const d=B.danger(s,e.x,e.y);assert.ok(d.y>.9||d.y<-.9||Math.hypot(d.x,d.y)>.99);assert.equal(B.danger(s,e.x,e.y+300),null);
});
test('a watch saved on Beta 148 opens on the wave of a boss and the boss is the new one',()=>{
 for(const wave of [5,10,15,20]){
  const c=court();Object.assign(c.s,{phase:'build',boss:null,wave,completed:wave-1,picks:wave>10?{6:'wood',11:H.RECIPES[2].id}:wave>5?{6:H.RECIPES[0].id}:{},...(wave>15?{night:{seed:9}}:{})});delete c.s.people;delete c.s.fallen;
  const saved=W.pack(c.g);assert.ok(!/people|fallen|stage/.test(JSON.stringify(saved)),'nothing new goes into a save');
  const back=W.unpack(saved);assert.ok(back,'wave '+wave);H.start(back.state);assert.ok(back.state.boss.hp>=H.now(back.state).boss.hp);
 }
 // One already on the floor from before it had rounds is put in the round its health says.
 const b={...H.BOSSES[15],hp:9,max:30};B.ready(b);assert.equal(b.stage,3);
});
test('without the new file the old fight still runs',()=>{
 const old={CKHorde:H,Image:class{}};vm.runInNewContext(read('game/kitchens.js')+read('game/kitchen-tricks.js')+read('game/oven-watch.js'),old);assert.ok(old.CKWatch.install({alive:()=>true,sound(){},music(){},spark(){},float(){},angle:()=>0}).step);
 const page=read('index.html');assert.ok(page.indexOf('game/boss-acts.js')<page.indexOf('game/oven-watch.js'));
});
