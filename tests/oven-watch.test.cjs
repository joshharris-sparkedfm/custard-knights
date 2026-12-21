'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const rules=require('../game/horde.js');
const ctx={CKHorde:rules,Image:class{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../game/oven-watch.js'),'utf8'),ctx);
function rehearsal(kind,options={}){
 const g={ents:Array.from({length:4},(_,id)=>({id,human:id===0?1:0,hitSet:[]})),grid:[]};
 ctx.CKWatch.reset(g,136);
 const noop=()=>{};
 const watch=ctx.CKWatch.install({alive:()=>false,angle:()=>0,sound:noop,spark:noop,float:noop,music:noop,...options});
 const s=g.horde,p=s.sites.find(row=>row.kind===kind),e=g.ents[0];
 rules.build(s,p);rules.start(s);s.spawnIn=30;
 Object.assign(e,{x:p.x,y:p.y,swingKind:'bash'});
 watch.swing(s,e,48,-.5,.5,0);assert.ok(p.fuel);
 const hen=(dx,dy=0)=>{
  const b={x:p.x+dx,y:p.y+dy,r:16,speed:80,walk:0,id:s.nextId++,hp:1,max:1,cd:0,lock:0,lane:1};
  s.hens.push(b);return b;
 };
 const advance=n=>{for(let j=0;j<n;j++)watch.step(g,1/60)};
 return {s,p,g,e,hen,advance};
}
test('stoked wall burns attackers while still taking damage',()=>{
 const {s,p,hen,advance}=rehearsal('wall');
 hen(31);advance(1);
 assert.equal(p.hp,10);assert.equal(s.kills,1);assert.equal(p.fuel,2);
});
test('sticky pie catches a second rank without damaging it',()=>{
 const {s,p,hen,advance}=rehearsal('trap');
 hen(56);const follower=hen(125);advance(1);
 assert.equal(s.kills,1);assert.ok(follower.sticky>2);assert.equal(p.fuel,1);
 assert.ok(Math.abs(follower.vx)<40);
});
test('cannon burst hits a cluster, not an entire lane',()=>{
 const {s,p,hen,advance}=rehearsal('cannon');
 hen(110);hen(170);hen(313);advance(20);
 assert.equal(s.kills,2);assert.equal(p.fuel,1);assert.equal(s.shots.length,0);
});
test('finishing blow cannot also buy a plot or ring the bell',()=>{
 const {s,p,e,advance}=rehearsal('wall');
 e.swing=.08;s.pending=0;advance(1);
 assert.equal(p.fuel,0);assert.equal(s.phase,'build');assert.ok(e.hitSet.includes('bench'));
});

function standGround(parrying=false){
 const hits=[];
 const r=rehearsal('wall',{alive:e=>e.id<2&&!e.dead,damage:e=>hits.push(e.id),
  blocks:()=>parrying,parry:()=>parrying,block:()=>{}});
 r.g.stats={parries:0};
 const b=r.hen(30);b.type='heavy';b.hp=b.max=4;
 return {...r,b,hits};
}
test('a fresh hen commits to player zero and shows a warning before the hit',()=>{
 const {advance,b,hits}=standGround();
 advance(1);assert.equal(b.windTarget,0);
 advance(12);assert.deepEqual(hits,[]);assert.ok(b.peckWind>.8);
 advance(2);assert.deepEqual(hits,[0]);assert.equal(b.peckStrike,1);
 advance(16);assert.equal(b.peckStrike,0);assert.deepEqual(hits,[0]);
});
test('a sideways dodge does not redirect a peck into another defender',()=>{
 const {advance,b,hits,e,g}=standGround();
 advance(7);Object.assign(g.ents[1],{x:e.x,y:e.y});e.y+=72;
 advance(9);assert.deepEqual(hits,[]);assert.ok(b.cd>1);assert.equal(b.windTarget,null);
});
test('a parry holds the armoured hen for the full counter window',()=>{
 const {advance,b,hits,g,e}=standGround(true);
 advance(15);assert.equal(b.hp,3);assert.equal(g.stats.parries,1);
 assert.equal(b.stun,1.2);assert.equal(e.riposte,1.5);
 advance(60);assert.ok(b.stun>.18);assert.equal(b.windTarget,null);assert.deepEqual(hits,[]);
});
test('an interrupted warning must start again when the hen wakes up',()=>{
 const {advance,b,hits}=standGround();
 advance(12);b.stun=.2;advance(16);assert.deepEqual(hits,[]);
 assert.ok(b.peckWind<.4);advance(14);assert.deepEqual(hits,[0]);
});

test('a paid defence still lands while a sword contact is cooling down',()=>{
 for(const [kind,dx] of [['wall',31],['trap',20],['cannon',110]]){
  const {s,p,hen,advance}=rehearsal(kind);
  const b=hen(dx);b.lock=.5;
  advance(kind==='cannon'?19:1);
  assert.equal(s.kills,1,kind);
  assert.equal(p.fuel,kind==='wall'?2:1);
 }
});
test('return restores the exact forecast and valid upgrades from a clean slate',()=>{
 const {g,s,p}=rehearsal('wall');
 g.roundId='12345678-1234-4567-8901-123456789012';
 s.phase='build';s.wave=6;rules.choose(s,0);s.wave=11;rules.choose(s,3);
 s.completed=14;s.wave=15;s.oven.hp=19;s.wood=4;p.hp=16;
 const raw=ctx.CKWatch.pack(g),save=ctx.CKWatch.unpack(raw);
 assert.ok(save);assert.equal(save.state.sites[0].hp,16);
 assert.equal(save.state.sites[0].max,18);assert.equal(save.state.respawn,2.5);
 assert.deepEqual(rules.forecast(save.state),rules.forecast(s));
 assert.equal(ctx.CKWatch.unpack(raw,[g.roundId]),null);
 assert.equal(ctx.CKWatch.unpack('not json'),null);
 assert.equal(ctx.CKWatch.unpack('x'.repeat(2049)),null);
 for(const bad of [{sites:[13]},{v:3},{id:'not an id'},{wave:-1},{books:['jam','brew']},
  {books:['cream','brew']},{wood:-10},{crew:[1,2]},{seed:1.23},{oven:0}]){
  assert.equal(ctx.CKWatch.unpack(JSON.stringify({...JSON.parse(raw),...bad})),null);
 }
});
test('failed storage cannot block the next wave',()=>{
 const {g,s}=rehearsal('wall');
 g.roundId='12345678-1234-4567-8901-123456789012';s.wave=2;s.completed=1;s.phase='build';
 assert.equal(ctx.CKWatch.remember(g),false);assert.equal(ctx.CKWatch.read([]),null);
 assert.equal(rules.start(s),true);
});

test('last scrap of durability still delivers both paid trap or cannon charges',()=>{
 for(const kind of ['trap','cannon']){
  const {s,p,e,hen,advance}=rehearsal(kind);
  p.stoked=0;p.hp=1;p.fuel=0;e.hitSet=[];s.wood=1;
  assert.equal(rules.stoke(s,e),p);
  assert.equal(s.wood,0);
  const dx=kind==='trap'?20:110;
  hen(dx);advance(105);hen(dx);advance(30);
  assert.equal(s.kills,2,kind);assert.equal(p.hp,0);assert.equal(p.fuel,0);
 }
});

test('a last hit by hot iron ends the charge without a false stun prompt',()=>{
 const {s,p,advance}=rehearsal('wall');
 p.hp=3;
 s.boss={...rules.BOSSES[5],hp:2,x:p.x+34,y:p.y,r:45,face:Math.PI,walk:0,state:'rush',timer:.4,rushed:[]};
 advance(1);
 assert.equal(s.boss,null);assert.equal(s.kills,1);
 assert.equal(s.message,'Sergeant Peck retreats!');assert.equal(p.fuel,0);
});

test('a simultaneous oven hit does not hide a live boss warning',()=>{
 const {s,hen,advance}=rehearsal('wall');
 const b=hen(0);b.x=s.oven.x+12;b.y=s.oven.y;
 s.boss={...rules.BOSSES[15],x:884,y:410,r:55,state:'tell',timer:1,walk:0,special:7};
 s.show=1;s.message='Dodge Motherclukka!';
 advance(1);assert.ok(s.heat>0);assert.equal(s.oven.hp,34);
 assert.equal(s.message,'Dodge Motherclukka!');
 s.boss=null;b.cd=0;advance(1);assert.equal(s.message,'Hens at the oven!');
});
