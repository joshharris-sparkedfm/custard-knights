'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const rules=require('../game/horde.js');
const ctx={CKHorde:rules,Image:class{}};
for(const f of ['kitchens','kitchen-tricks','boss-acts','oven-watch'])vm.runInNewContext(fs.readFileSync(require.resolve('../game/'+f+'.js'),'utf8'),ctx);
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
  const b={x:p.x+dx,y:p.y+dy,r:16,speed:80,walk:0,id:s.nextId++,hp:1,max:1,cd:0,lane:1};
  s.hens.push(b);return b;
 };
 const advance=n=>{for(let j=0;j<n;j++)watch.step(g,1/60)};
 return {s,p,g,e,hen,advance,watch};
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
test('a teammate clearing the target leaves a fired bun headed for its last aim, with splash only when hot',()=>{
 for(const hot of [true,false]){
  const sounds=[];
  const {s,p,g,hen,advance,watch}=rehearsal('cannon',{sound:k=>sounds.push(k)});
  if(!hot)p.fuel=0;
  const target=hen(190),inside=hen(316),outside=hen(190,130);
  for(const b of [target,inside,outside])b.speed=0;
  inside.hp=outside.hp=3;
  advance(1);
  const shot=s.shots[0],x=shot.x;
  const ally=Object.assign(g.ents[1],{human:2,x:target.x-22,y:target.y,score:0});
  watch.swing(s,ally,48,-.5,.5,1);
  assert.equal(ally.score,1);
  advance(1);
  assert.equal(s.shots.length,1);assert.ok(shot.x>x);
  assert.equal(inside.hp,3);
  advance(42);
  assert.equal(s.shots.length,0);
  assert.equal(sounds.filter(k=>k==='boom').length,hot?1:0);
  assert.equal(inside.hp,hot?1:3);assert.equal(outside.hp,3);
  assert.equal(p.hp,p.max-1);assert.equal(p.fuel,hot?1:0);
 }
});
test('separate defenders can land simultaneous hits, with one contact per swing and a personal cooldown',()=>{
 const {s,p,g,hen,advance,watch}=rehearsal('wall');
 const b=hen(30);b.hp=b.max=5;
 const [a,c]=g.ents;
 for(const e of [a,c])Object.assign(e,{human:e.id+1,x:p.x,y:p.y,hitSet:[],swingKind:'light'});
 const swing=e=>watch.swing(s,e,48,-.5,.5,1);
 swing(a);swing(c);assert.equal(b.hp,3);
 assert.deepEqual(a.hitSet,[b.id]);assert.deepEqual(c.hitSet,[b.id]);
 a.hitSet=[];swing(a);assert.equal(b.hp,3);
 advance(10);swing(c);assert.equal(b.hp,3);
 swing(a);assert.equal(b.hp,2);
});
test('finishing blow cannot also buy a plot or ring the bell',()=>{
 const {s,p,e,advance}=rehearsal('wall');
 e.swing=.08;s.pending=0;advance(1);
 assert.equal(p.fuel,0);assert.equal(s.phase,'build');assert.ok(e.hitSet.includes('bench'));
});

function standGround(parrying=false){
 const hits=[],sounds=[];
 const r=rehearsal('wall',{counter:require('../game/mass-battle.js').combat.takeCounter,alive:e=>e.id<2&&!e.dead,damage:e=>hits.push(e.id),
  blocks:()=>parrying,parry:()=>parrying,block:()=>{},sound:k=>sounds.push(k)});
 r.g.stats={parries:0};
 const b=r.hen(30);b.type='heavy';b.hp=b.max=4;
 return {...r,b,hits,sounds};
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
 const {advance,b,hits,g,e,sounds}=standGround(true);
 advance(15);assert.equal(b.hp,3);assert.equal(g.stats.parries,1);
 assert.equal(b.stun,1.2);assert.equal(e.riposte,1.5);
 assert.equal(sounds.filter(k=>k==='parry').length,1);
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
  const b=hen(dx);b.meleeUntil=[s.time+.5];
  advance(kind==='cannon'?19:1);
  assert.equal(s.kills,1,kind);
  assert.equal(p.fuel,kind==='wall'?2:1);
 }
});
test('return restores the exact forecast and valid upgrades from a clean slate',()=>{
 const {g,s,p}=rehearsal('wall');
 g.roundId='12345678-1234-4567-8901-123456789012';
 const cook=(wave,id)=>{s.wave=wave;s.offer={wave,ids:[id]};assert.ok(rules.choose(s,rules.RECIPES.findIndex(r=>r.id===id)),id)};
 s.phase='build';cook(6,'crust');cook(11,'brew');
 s.completed=14;s.wave=15;s.oven.hp=19;s.wood=4;p.hp=16;
 const raw=ctx.CKWatch.pack(g),save=ctx.CKWatch.unpack(raw);
 assert.ok(save);assert.equal(save.state.sites[0].hp,16);
 assert.equal(save.state.sites[0].max,18);assert.equal(save.state.respawn,2.5);
 assert.deepEqual(rules.forecast(save.state),rules.forecast(s));
 assert.equal(ctx.CKWatch.unpack(raw,[g.roundId]),null);
 assert.equal(ctx.CKWatch.unpack('not json'),null);
 assert.equal(ctx.CKWatch.unpack('x'.repeat(2049)),null);
 for(const bad of [{sites:[13]},{v:3},{id:'not an id'},{wave:-1},{picks:',,,,crust,,,,,brew,,,brew'},{picks:',,,,crust,,,,,brew,,'},{picks:',,,,crust,,,,,custard,,,'},
  {picks:',,,,,,,,,brew,,,'},{picks:7},{offer:['crust','crust']},{offer:['nonsense']},{offer:['a','b','c','d']},{wood:-10},{crew:[1,2]},{seed:1.23},{oven:0}]){
  assert.equal(ctx.CKWatch.unpack(JSON.stringify({...JSON.parse(raw),...bad})),null);
 }
});
test('a saved break keeps the menu that run was dealt',()=>{
 for(const seed of [4,77,9001]){
  const {g,s}=rehearsal('wall');g.roundId='12345678-1234-4567-8901-123456789012';s.wave=1;s.phase='build';rules.menu(s,seed);
  s.wave=6;rules.choose(s,rules.recipes(s)[1].index);s.wave=11;rules.choose(s,rules.recipes(s)[1].index);s.completed=11;s.wave=12;
  const cards=rules.recipes(s).map(r=>r.id).join(),raw=ctx.CKWatch.pack(g),save=ctx.CKWatch.unpack(raw);
  assert.ok(save,'seed '+seed);assert.equal(rules.recipes(save.state).map(r=>r.id).join(),cards);assert.equal(save.state.menu.seed,s.menu.seed);assert.equal(save.state.picks[11],s.picks[11]);
  for(let n=12;n<15;n++)assert.equal(rules.mood(save.state,n),rules.mood(s,n));
  assert.equal(ctx.CKWatch.unpack(JSON.stringify({...JSON.parse(raw),menu:-1})),null);
  const early=JSON.parse(raw);early.picks='slick'+early.picks;
  assert.ok(ctx.CKWatch.unpack(JSON.stringify(early)),'later watches serve before wave 2');
  assert.equal(ctx.CKWatch.unpack(JSON.stringify({...early,menu:undefined})),null,'the taught watch never does');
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

test('hot iron stops a charge and opens the boss up, but leaves the last crumb for a person',()=>{
 const {s,p,advance}=rehearsal('wall');
 p.hp=3;
 const b=s.boss={...rules.BOSSES[5],hp:2,max:44,x:p.x+34,y:p.y,r:45,face:Math.PI,walk:0,state:'rush',timer:.4,rushed:[]};
 advance(1);
 assert.equal(s.boss,b);assert.equal(b.hp,1);assert.equal(s.kills,0);
 assert.equal(s.message,'Beak stuck! Strike now.');assert.ok(b.stun>2);assert.equal(p.fuel,0);
});

test('a simultaneous oven hit does not hide a live boss warning',()=>{
 const {s,hen,advance}=rehearsal('wall');
 const b=hen(0);b.x=s.oven.x+12;b.y=s.oven.y;
 s.boss={...rules.BOSSES[15],x:884,y:410,r:55,state:'tell',timer:1,walk:0,special:7};
 s.show=1;s.message='Dodge Motherclukka!';
 advance(1);assert.ok(s.heat>0);assert.equal(s.oven.hp,35,'on Mild a hen only nibbles while a boss is up');
 assert.equal(s.message,'Dodge Motherclukka!');
 s.boss=null;b.cd=0;advance(1);assert.equal(s.message,'Hens at the oven!');
});

test('turret tracks out of range without firing and locks the actual nearest target',()=>{
 const sounds=[];
 const {s,p,hen,advance}=rehearsal('cannon',{sound:k=>sounds.push(k)});
 const far=hen(316,-285);far.speed=0;
 advance(10);
 assert.equal(s.shots.length,0);assert.equal(p.hp,p.max);
 assert.ok(ctx.CKWatch.mechanism(p).angle<-.65);
 const left=hen(-177,125);hen(330,0);
 advance(1);
 assert.equal(s.shots.length,1);
 const shot=s.shots[0],aim=ctx.CKWatch.mechanism(p);
 assert.equal(shot.enemy,left.id);assert.equal(sounds.filter(k=>k==='blob').length,1);
 assert.equal(aim.angle,Math.atan2(148,-177));
 assert.equal(aim.angle,ctx.CKWatch.mechanism(shot).angle);
 assert.ok(Math.abs(Math.hypot(shot.x-p.x,shot.y-p.y+23)-395/60)<1e-6);
 assert.equal('angle' in p,false);assert.equal('angle' in shot,false);
 const saved=aim.angle;
 p.cd=0;s.hens.length=0;advance(3);
 assert.equal(aim.angle,saved);assert.equal(aim.age,3/60);
});
test('last charges and broken timber finish animating without blocking or firing again',()=>{
 for(const kind of ['cannon','trap','wall']){
  const {p,hen,g,s,advance}=rehearsal(kind);
  p.hp=1;p.fuel=0;
  hen(kind==='cannon'?175:28);advance(1);
  assert.equal(p.hp,0);assert.ok(ctx.CKWatch.props(g).includes(p));
  assert.equal(ctx.CKWatch.mechanism(p).age,0);
  const cd=p.cd;
  advance(35);
  assert.equal(p.cd,cd);assert.ok(!ctx.CKWatch.props(g).includes(p));
  s.phase='build';assert.ok(ctx.CKWatch.props(g).includes(p));
 }
});
test('a launched pie settles independently of cooldown in the workshop break',()=>{
 const {p,s,hen,advance}=rehearsal('trap');
 hen(44);advance(1);s.phase='build';s.time=12;
 const cd=p.cd;
 advance(60);
 assert.ok(ctx.CKWatch.mechanism(p).age>.9);
 assert.equal(p.cd,cd);
});

test('all 24 headings match the fired barrel and reduced motion holds the carriage still',()=>{
 const watch=ctx.CKWatch,plate=watch.workshop;
 const cells=[];
 const c={save(){},restore(){},translate(){},scale(){},fillRect(){},
  createRadialGradient(){return {addColorStop(){}}},
  drawImage(img,x,y,w,h){assert.equal(img,plate);assert.equal(w,320);assert.equal(h,320);cells.push(x/w+y/h*8);}
 };
 try{
  plate.naturalWidth=2560;plate.naturalHeight=2560;
  for(let i=0;i<24;i++){
   const {g,s,p,hen,advance}=rehearsal('cannon');
   p.fuel=0;
   const a=i*Math.PI/12;
   hen(180*Math.cos(a),180*Math.sin(a)-23);
   advance(1);assert.equal(s.shots.length,1);
   cells.length=0;
   watch.paintProp(c,g,p,1);
   watch.paintProp(c,g,p,0);
   watch.paintShots(c,g,true);
   assert.deepEqual(cells,[24+i,i,56]);
   advance(10);watch.paintProp(c,g,p,1.2);
   assert.equal(cells.at(-1),i);
  }
 }finally{delete plate.naturalWidth;delete plate.naturalHeight;}
});

function ramTrial(count,defence='none'){
 const hits=[];
 const g={ents:Array.from({length:4},(_,id)=>({id,human:id<count?id+1:0,hitSet:[]})),grid:[],stats:{parries:0}};
 ctx.CKWatch.reset(g,136);
 const s=g.horde;s.wave=10;s.time=.001;
 const noop=()=>{},watch=ctx.CKWatch.install({
  alive:e=>!!e.human,sound:noop,spark:noop,music:noop,float:noop,block:noop,
  blocks:()=>['block','parry'].includes(defence),parry:()=>defence==='parry',
  damage:(e,n,amount)=>hits.push([e.id,amount])
 });
 const advance=n=>{for(let i=0;i<n;i++)watch.step(g,1/60);};
 advance(1);
 const b=s.boss;
 Object.assign(b,{x:765,y:432,special:10,cd:0});
 s.spawnIn=10;
 for(const e of g.ents)Object.assign(e,{x:250,y:608,guard:1});
 return {b,g,s,hits,advance};
}
test('the Coop shows 400 ms of warning on eight bearings and never transfers a dodged strike',()=>{
 for(let i=0;i<8;i++)for(const count of [1,4])for(const defence of ['none','block','dodge','parry','range']){
  const {b,g,hits,advance}=ramTrial(count,defence),id=count-1;
  const target=g.ents[id],angle=i*Math.PI/4;
  const place=(e,r)=>Object.assign(e,{x:b.x+r*Math.cos(angle),y:b.y+r*Math.sin(angle)});
  place(target,63);advance(1);
  assert.equal(b.windTarget,id);assert.equal(b.windLeft,.4);
  if(count===4)place(g.ents[1],48);
  advance(23);
  assert.ok(b.peckWind>.95);assert.deepEqual(hits,[]);assert.equal(g.stats.parries,0);
  if(defence==='dodge')target.dashT=.25;
  if(defence==='range')place(target,73);
  advance(1);
  assert.equal(b.windTarget,null);assert.equal(b.peckStrike,1);
  assert.deepEqual(hits,defence==='none'?[[id,2]]:[]);
  assert.equal(target.guard,defence==='block'?.72:1);
  assert.equal(g.stats.parries,defence==='parry'?1:0);
  if(defence==='parry'){
   assert.equal(b.stun,2);assert.equal(target.riposte,1.5);
  }
 }
});
test('a committed ram warns before hitting timber or the oven and cannot smash a replacement target',()=>{
 for(const kind of ['oven','wall','broken']){
  const {b,s,advance}=ramTrial(0);
  const fixture=kind==='oven'?s.oven:s.sites[0];
  fixture.hp=fixture.max;
  b.x=fixture.x+58;b.y=fixture.y;
  advance(1);assert.equal(b.windTarget,kind==='oven'?'oven':'wall:0');
  advance(23);assert.equal(fixture.hp,fixture.max);
  if(kind==='broken')fixture.hp=0;
  advance(1);assert.equal(b.windTarget,null);
  // One peck at the oven costs less on Mild. Timber is timber.
  assert.equal(fixture.hp,kind==='broken'?0:fixture.max-(kind==='oven'?2:4));
  if(kind==='broken')assert.equal(s.oven.hp,36);
 }
});
test('a parry drops the wing signal but both announced side gates still hatch',()=>{
 const {b,s,g,advance}=ramTrial(1,'parry');
 b.special=0;advance(1);
 assert.equal(s.brood.left,4);assert.ok(b.signal);
 g.ents[0].x=b.x-55;g.ents[0].y=b.y;
 advance(25);assert.equal(b.signal,0);assert.equal(b.stun,2);
 advance(64);
 assert.deepEqual(Array.from(s.hens,e=>e.lane),[0,2]);
 assert.equal(s.brood.left,2);
});

test('oven facade tracks health, hit and recovery, including a cold oven and missing art',()=>{
 const watch=ctx.CKWatch,plate=watch.hearth,old=watch.workshop;
 const {g,s}=rehearsal('wall'),p=s.oven;
 let frame;
 const pen={save(){},restore(){},translate(){},scale(){},fillRect(){},
  createRadialGradient(){return {addColorStop(){}}},
  drawImage(img,x,y,w){frame=[img===plate,x/w,y/w];}};
 try{
  plate.naturalWidth=plate.naturalHeight=1536;old.naturalWidth=old.naturalHeight=2560;
  for(const [hp,row] of [[36,0],[25,0],[24,1],[12,1],[11,2],[1,2],[0,3]]){
   p.hp=hp;
   s.heat=.2;
   assert(watch.props(g).includes(p));
   watch.paintProp(pen,g,p,.28);
   assert.deepEqual(frame,[true,3,row]);
   watch.paintProp(pen,g,p,0);
   assert.deepEqual(frame,[true,0,row]);
   s.heat=0;
   watch.paintProp(pen,g,p,.28);
   assert.deepEqual(frame,[true,2,row]);
  }
  p.hp=11;s.phase='build';s.wood=3;
  assert(rules.build(s,p));
  watch.paintProp(pen,g,p,0);assert.deepEqual(frame,[true,0,1]);
  plate.naturalWidth=0;
  watch.paintProp(pen,g,p,0);assert.deepEqual(frame,[false,6,6]);
 }finally{for(const a of [plate,old]){delete a.naturalWidth;delete a.naturalHeight;}}
});

test('the boss warning identifies a committed player or structure even when the party moves',()=>{
 const {b,g,s,advance}=ramTrial(2);
 const read=()=>ctx.CKWatch.warning(g);
 b.windTarget=0;assert.equal(read(),'P1 · Parry or dodge');
 b.windTarget='oven';assert.equal(read(),'Ram aimed at the oven');
 for(const [id,lane] of [[0,'upper'],[1,'lower']]){
  b.windTarget='wall:'+id;s.sites[id].hp=3;
  assert.equal(read(),'Ram aimed at '+lane+' wall');
  s.sites[id].hp=0;assert.equal(read(),'');
 }
 for(const id of ['peck','mother']){
  Object.assign(b,{id,special:0,windTarget:null,state:'walk',stun:0});
  Object.assign(g.ents[0],{x:b.x+48,y:b.y});g.ents[1].x=150;
  advance(1);assert.equal(read(),'P1 · Dodge the charge');
  const angle=b.face;
  g.ents[0].x=250;Object.assign(g.ents[1],{x:b.x,y:b.y+20});
  advance(23);assert.equal(read(),'P1 · Dodge the charge');assert.equal(b.face,angle);
  b.stun=1;assert.equal(read(),'');
 }
});

test('a bash clears space without direct damage, armoured birds travel less and a heavy still cuts',()=>{
 for(const [kind,type,distance,damage] of [['bash','hen',97.5,0],['bash','heavy',58.5,0],['heavy','runner',123,1]]){
  const {s,e,hen,advance,watch}=rehearsal('wall');
  const bird=Object.assign(hen(50),{type,hp:3,max:3,windTarget:0});
  const x=bird.x,wood=s.wood;
  Object.assign(e,{swingKind:kind,hitSet:[],score:0});
  watch.swing(s,e,55,-.5,.5,damage,kind==='bash'?650:820);
  assert.equal(bird.windTarget,null);assert.equal(s.wood,wood);
  advance(9);
  assert.ok(bird.shove&&bird.x>x+distance*.7);
  advance(10);
  assert.ok(Math.abs(bird.x-x-distance)<.01);
  assert.equal(bird.hp,3-damage);assert.equal(bird.shove,null);
  assert.equal(e.score,0);assert.equal(s.kills,0);
 }
});
test('a driven hen hits one neighbour, grants credit once and cannot chain through the line',()=>{
 const {s,e,hen,advance,watch}=rehearsal('wall');
 const bird=hen(51),next=hen(117),third=hen(165);
 next.speed=third.speed=0;
 const wood=s.wood;s.kills=8;
 Object.assign(e,{hitSet:[],score:0});
 watch.swing(s,e,55,-.5,.5,0,650);
 watch.swing(s,e,55,-.5,.5,0,650);
 e.dead=true;
 advance(21);
 assert.equal(bird.hp,0);assert.equal(next.hp,0);assert.equal(third.hp,1);
 assert.equal(e.score,2);assert.equal(s.kills,10);assert.equal(s.wood,wood+1);
 assert.equal(s.hens.length,1);
});
test('a bash cannot shove the boss or pass the hit to a hen behind it',()=>{
 const {s,e,p,hen,watch}=rehearsal('wall');
 const b=s.boss={...rules.BOSSES[10],x:p.x+60,y:p.y,r:45,windTarget:0};
 const other=hen(117);e.hitSet=[];
 watch.swing(s,e,55,-.5,.5,0,650);
 assert.equal(b.hp,23);assert.equal(b.windTarget,0);assert.ok(!b.shove);
 assert.equal(other.hp,1);
});
test('the closest available helper turns back while other helpers hold the front',()=>{
 const {s,g,hen,watch}=rehearsal('wall',{alive:e=>!e.dead});
 const [,one,two,three]=g.ents;
 for(const e of g.ents)Object.assign(e,{x:361,y:440});
 g.ents[0].x=260;
 const leak=Object.assign(hen(30),{x:262,y:440,type:'runner'});
 Object.assign(hen(42),{x:520,y:440,lane:1});
 const dir=e=>Math.sign(watch.bot(g,e).mx);
 assert.deepEqual([one,two,three].map(dir),[-1,1,1]);
 one.dead=true;assert.deepEqual([two,three].map(dir),[-1,1]);
 leak.hp=0;assert.deepEqual([two,three].map(dir),[1,1]);
});

test('two players can hit the courier together, advance one wood and preserve the ninth kill',()=>{
 const saves=[];
 for(const human of [true,false]){
  const {s,p,g,hen,advance,watch}=rehearsal('wall');
  g.roundId='12345678-1234-4567-8901-123456789012';
  Object.assign(s,{wave:4,completed:3,pending:0,wood:0,kills:8});
  p.hp=0;
  const runner=Object.assign(hen(50),{type:'runner',bundle:true,hp:2,max:2});
  for(const e of g.ents.slice(0,2)){
   Object.assign(e,{x:p.x,y:p.y,swingKind:'light',hitSet:[],score:0,human:human?e.id+1:0});
   watch.swing(s,e,55,-.5,.5,1,420);
  }
  assert.equal(runner.hp,0);
  assert.equal(s.wood,human?2:1);assert.equal(s.earned,human?1:0);
  assert.equal(ctx.CKWatch.pack(g),null);
  advance(1);
  assert.equal(s.wave,5);assert.equal(s.wood,6);assert.equal(s.earned,5);
  const restored=ctx.CKWatch.unpack(ctx.CKWatch.pack(g)).state;
  assert.ok(!restored.kindling);
  saves.push([restored.wood,restored.earned,restored.kills,restored.seed,restored.nextId]);
 }
 assert.deepEqual(saves[0],saves[1]);
});
test('a trap or cannon can beat the runner without losing the wood or blocking the next wave',()=>{
 for(const kind of ['trap','cannon']){
  const {s,p,hen,advance}=rehearsal(kind);
  Object.assign(s,{wave:4,completed:3,pending:0,wood:0});
  const bird=Object.assign(hen(50),{speed:0,type:'runner',hp:2,max:2,bundle:true});
  advance(24);
  assert.ok(bird.hp<=0);assert.equal(s.phase,'build');assert.equal(s.wave,5);
  assert.equal(s.wood,5);assert.equal(s.earned,5);assert.ok(!s.kindling);
 }
});

test('three light swings scatter a flock once and never launch the boss',()=>{
 const {combat}=require('../game/mass-battle.js'),heard=[];
 const {s,e,watch,hen}=rehearsal('wall',{sound:k=>heard.push(k),cut:p=>combat.landCut(p,s.time),finishPush:combat.finishPush});
 const flock=[hen(35),hen(48,12)];
 for(const bird of flock)bird.hp=6;
 const boss=s.boss={id:'mother',hp:23,x:e.x+44,y:e.y+8,r:55,stun:0};
 e.swingKind='light';
 for(let n=1;n<=3;n++){
  e.hitSet=[];s.time=n*.46;combat.beginCut(e,'light',s.time);
  watch.swing(s,e,55,-.5,.5,1,420);
  assert.equal(e.combo,n%3);
  for(const bird of flock){
   assert.equal(bird.hp,6-n);
   assert.equal(!!bird.shove,n===3);
  }
  assert.ok(!boss.shove);
 }
 assert.equal(boss.hp,20);
 assert.equal(heard.filter(k=>k==='finish').length,1);
 assert.equal(flock[0].shove.bash,false);
});

function intercept(wave,i,reverse=false){
 const g={ents:[0,1,2,3].map(id=>({id,human:id<2?id+1:0,hitSet:[]})),grid:[],stats:{parries:0}};
 ctx.CKWatch.reset(g,136);
 const s=g.horde,hits=[],blocks=[];
 s.wave=wave;s.time=.001;
 const noop=()=>{};
 const watch=ctx.CKWatch.install({
  alive:e=>!e.dead,sound:noop,spark:noop,music:noop,float:noop,
  blocks:(e,x,y)=>e.blocking&&Math.cos(e.face-Math.atan2(y-e.y,x-e.x))>Math.cos(1),
  parry:e=>e.blockAge<.12,block:e=>blocks.push(e.id),damage:(e,n,d)=>hits.push([e.id,d])
 });
 const advance=n=>{for(let j=0;j<n;j++)watch.step(g,1/60)};
 advance(1);s.spawnIn=10;
 const b=s.boss,t=i*Math.PI/4,x=Math.cos(t),y=Math.sin(t);
 Object.assign(b,{x:720,y:430,special:9,cd:0,face:t});
 const [mark,guard,spare,other]=g.ents;
 spare.dead=other.dead=true;
 if(reverse)g.ents.reverse();
 function place(e,along,side){
  Object.assign(e,{x:720+along*x-side*y,y:430+along*y+side*x,face:t+Math.PI,r:22,guard:1.5});
 }
 if(wave===10){
  place(mark,67,0);place(guard,160,0);advance(1);
  assert.equal(b.windTarget,0);advance(23);place(guard,30,18);
 }else{
  place(guard,b.r+19,18);place(mark,b.r+21,-20);
  Object.assign(b,{x:720-x*8.4,y:430-y*8.4,state:'rush',timer:.5,rushed:[],chargeSeat:1});
 }
 Object.assign(guard,{blocking:true,blockAge:.08});
 return {g,s,b,mark,guard,spare,advance,hits,blocks,place};
}
test('a teammate can catch the boss on all eight bearings regardless of seat order',()=>{
 for(const wave of [5,10,15])for(const reverse of [false,true])for(let i=0;i<8;i++){
  const {g,s,b,guard,advance,hits,blocks}=intercept(wave,i,reverse);
  advance(1);
  assert.deepEqual(hits,[]);assert.deepEqual(blocks,[guard.id]);
  assert.equal(s.message,'P2 covered P1');assert.equal(g.stats.parries,1);
  assert.equal(guard.riposte,1.5);assert.equal(b.stun,2);assert.equal(b.state,'walk');
  advance(30);assert.equal(g.stats.parries,1);assert.deepEqual(hits,[]);
 }
});
test('interception requires a live, facing, timed shield between the ram and its original target',()=>{
 for(const problem of ['behind','wide','stun','late','dead','wrongWay','immune','dash','bot','unarmed']){
  const {g,b,guard,advance,hits,place}=intercept(10,3);
  if(problem==='behind')place(guard,69,1);
  if(problem==='wide')place(guard,35,23);
  if(problem==='stun')guard.stun=.1;
  if(problem==='late')guard.blockAge=.12;
  if(problem==='dead')guard.dead=true;
  if(problem==='wrongWay')guard.face=b.face;
  if(problem==='immune')guard.inv=.2;
  if(problem==='dash')guard.dashT=.08;
  if(problem==='bot')guard.human=0;
  if(problem==='unarmed')guard.blocking=false;
  advance(1);
  assert.deepEqual(hits,[[0,2]],problem);assert.equal(g.stats.parries,0);
 }
});
test('a missed ram cannot give a free counter or hit the covering knight',()=>{
 for(const reason of ['dash','dead','range','immune','turned']){
  const {g,mark,hits,advance,place,blocks}=intercept(10,0);
  if(reason==='dash')mark.dashT=.15;
  if(reason==='dead')mark.dead=true;
  if(reason==='range')place(mark,78,0);
  if(reason==='immune')mark.protect=1;
  if(reason==='turned')place(mark,-62,0);
  advance(1);
  assert.deepEqual(hits,[]);assert.deepEqual(blocks,[]);assert.equal(g.stats.parries,0);
 }
});
test('a second shield never duplicates a riposte or redirects a broken barricade',()=>{
 for(const broken of [false,true]){
  const {g,b,s,guard,spare,advance,hits,blocks}=intercept(10,0,true);
  const wall=s.sites[0];wall.hp=broken?0:10;
  Object.assign(b,{windTarget:'wall:'+wall.id,x:wall.x-72,y:wall.y});
  Object.assign(guard,{x:b.x+51,y:b.y+18});
  Object.assign(spare,{x:b.x+34,y:b.y-18,human:3,dead:false,face:Math.PI,blocking:true,blockAge:0});
  advance(1);
  assert.deepEqual(hits,[]);assert.deepEqual(blocks,broken?[]:[2]);
  assert.equal(wall.hp,broken?0:10);assert.equal(g.stats.parries,broken?0:1);
 }
});

test('a shield behind a rushed knight cannot undo damage or take credit for a rescue',()=>{
 for(const wave of [5,15])for(const reverse of [false,true]){
  const {g,b,s,mark,guard,advance,hits,place}=intercept(wave,0,reverse);
  place(mark,b.r+19,18);place(guard,b.r+21,-20);
  advance(1);assert.deepEqual(hits,[[mark.id,2]]);assert.equal(g.stats.parries,1);
  assert.doesNotMatch(s.message,/covered/);
 }
});
test('ordinary guarding still costs stamina and one charge contacts each defender once',()=>{
 for(const wave of [5,15]){
  const {b,guard,advance,hits,blocks}=intercept(wave,4);
  guard.blockAge=.18;
  const before=guard.guard;advance(3);
  assert.equal(b.stun,0);assert.equal(guard.guard,before-.28);
  assert.deepEqual(hits,[[0,2]]);assert.deepEqual(blocks,[guard.id]);
 }
});
test('clustered seat labels clear the score ribbon and stay inside both edges of the kitchen',()=>{
 const slots=ctx.CKWatch.coverPlates;
 for(const x of [28,640,1250])for(const y of [160,440,730])for(const n of [2,3,4]){
  const people=Array.from({length:n},(_,i)=>({human:i+1,x,y:y-i*38,falling:0}));
  const layout=slots(people,e=>e.y-84,0,1280,120);
  assert.equal(layout.size,n);
  const positions=people.map(e=>layout.get(e));
  for(const [i,p] of positions.entries()){
   assert.ok(p.x>=25&&p.x<=1255);
   assert.ok(p.y>120&&p.y<780);
   assert.equal(p.below,y===160);
   if(i)assert.ok(p.x-positions[i-1].x>=54);
  }
 }
});

test('the first answer after a peck lands immediately and only the nearest hen is driven',()=>{
 const {advance,b,e,watch,s,hen}=standGround(true);
 advance(15);
 const far=hen(49);far.hp=4;s.hens.reverse();
 e.swingKind='light';e.hitSet=[];
 watch.swing(s,e,50,-1,1,1,420);
 assert.equal(e.riposte,0);assert.equal(b.hp,2);assert.equal(far.hp,3);
 assert.equal(Math.round(Math.hypot(b.shove.x,b.shove.y)),378);
 assert.equal(far.shove,undefined);assert.equal(b.shove.bash,false);
 e.hitSet=[];watch.swing(s,e,50,-1,1,1,420);assert.equal(b.hp,2);
});
test('an answer cannot move a stunned boss or stack extra damage onto its weakness',()=>{
 const {e,s,watch,b}=standGround(true);
 s.hens=[];s.boss=b;b.hp=16;b.stun=2;
 e.riposte=1;e.hitSet=[];e.swingKind='heavy';
 watch.swing(s,e,55,-1,1,2,820);
 assert.equal(b.hp,12);assert.equal(b.shove,undefined);assert.equal(e.riposte,0);
});

test('Mabel calls the seeded gate and quotes a real trap without spending wood or moving the hatch stream',()=>{
 const watch=ctx.CKWatch,orders=new Set(),seen=new Set();
 for(let seed=0;seed<128;seed++){
  const g={ents:[{},{},{},{}],grid:[]};watch.reset(g,seed);
  const s=g.horde;
  for(let n=2;n<=15;n++){
   s.wave=n;const copy=JSON.stringify(s),text=watch.briefing(s);
   assert.equal(JSON.stringify(s),copy);
   const rows=rules.forecast(s);
   if(n%5===0){assert.ok(text.includes(rules.wave(n).boss.name));continue;}
   const gate=['top','middle','bottom'].findIndex(name=>text.includes(' '+name+' '));
   assert.ok(gate>=0,text);seen.add(gate);
   if(n%5===4){assert.ok(rows[gate].bundle);continue;}
   assert.ok(rows[gate].total>0);
   if(text.startsWith('Build')){
    const plot=s.sites.find(p=>p.kind==='trap'&&p.y===watch.lanes[gate]);
    assert.ok(rows[gate].runner&&text.includes(rules.quote(s,plot).cost+' wood'));
    plot.hp=1;assert.match(watch.briefing(s),/^Repair .*2 wood/);
    s.wood=1;assert.doesNotMatch(watch.briefing(s),/ wood/);
    s.wood=10;plot.hp=0;
   }
   orders.add(text.split(' ')[0]);
  }
 }
 assert.equal(seen.size,3);
 for(const action of ['Build','Armoured','Hold'])assert.ok(orders.has(action));
});
test('an oven in danger gets an affordable repair call and a full bin needs no wood runner',()=>{
 const g={ents:[{},{},{},{}],grid:[]},watch=ctx.CKWatch;watch.reset(g,136);
 const s=g.horde;s.wave=8;s.oven.hp=9;s.wood=3;
 assert.match(watch.briefing(s),/3 wood to repair the oven/);
 s.wood=2;assert.doesNotMatch(watch.briefing(s),/repair the oven/);
 s.wave=9;assert.match(watch.briefing(s),/wood runner/);
 s.wood=rules.WOOD_LIMIT;assert.doesNotMatch(watch.briefing(s),/wood runner/);
});

function gateCrew(humanLanes,{wave=1,ring=false,reverse=false,dead=[],seed=136}={}){
 const noop=()=>{},alive=e=>!e.dead;
 const watch=ctx.CKWatch.install({alive,sound:noop,music:noop,spark:noop,float:noop});
 const g={grid:[],ents:Array.from({length:4},(_,id)=>({id,human:id<humanLanes.length?id+1:0,
  hitSet:[],dead:dead.includes(id),atkCd:0,swing:0}))};
 ctx.CKWatch.reset(g,seed);const s=g.horde;
 const humans=g.ents.filter(p=>p.human),bots=g.ents.filter(p=>!p.human);
 for(const p of g.ents){
  const lane=humanLanes[p.id];
  Object.assign(p,{x:p.human?596:470+p.id*32,y:p.human?240+200*lane:440});
  if(lane===-1)Object.assign(p,{x:s.bell.x,y:s.bell.y});
 }
 if(reverse)g.ents.reverse();
 s.wave=wave;s.time=.001;
 if(ring)watch.swing(s,humans[0],46,-1,1,1,420);
 watch.step(g,1/60);
 assert.equal(s.phase,'attack');
 const posts=()=>bots.map(p=>1+Math.sign(watch.bot(g,p).my));
 return {g,s,humans,bots,watch,posts};
}
test('helpers leave no avoidable opening across all 39 lineups and either roster order',()=>{
 for(let n=1;n<=3;n++)for(let k=0;k<3**n;k++){
  const lanes=Array.from({length:n},(_,i)=>Math.floor(k/3**i)%3);
  const {posts}=gateCrew(lanes);
  assert.deepEqual(posts(),gateCrew(lanes,{reverse:true}).posts());
  assert.equal(new Set([...lanes,...posts()]).size,Math.min(3,new Set(lanes).size+4-n));
  if(n===1)assert.deepEqual(posts(),[0,1,2]);
 }
 assert.deepEqual(gateCrew([0,0,1,2]).posts(),[]);
});
test('the bell ringer and fallen defenders do not claim gates, and the bell agrees with the clock',()=>{
 for(const wave of [1,4,5,10,15]){
  const early=gateCrew([-1,0],{wave,ring:true}),timer=gateCrew([-1,0],{wave});
  assert.deepEqual(early.posts(),[1,2]);assert.deepEqual(timer.posts(),early.posts());
  assert.equal(early.s.hatched,1);assert.equal(timer.s.hatched,0);
  assert.equal(early.s.wood,timer.s.wood);
  if(wave%5===0)assert.equal(timer.s.boss.id,rules.BOSSES[wave].id);
 }
 assert.deepEqual(gateCrew([1,0],{dead:[0]}).posts(),[1,2]);
 const spare=gateCrew([2,2],{dead:[2]});
 assert.deepEqual(spare.posts(),[0,1]);
 spare.bots[0].dead=false;
 assert.deepEqual(spare.posts(),[0,1]);
});

test('one reserve picks forecast pressure, stays put after players move and answers a breach',()=>{
 const {g,s,bots,humans,watch,posts}=gateCrew([2,2,2]);
 assert.deepEqual(posts(),[1]);
 humans[1].y=440;assert.deepEqual(posts(),[1]);
 const p=bots[0];s.time=2.15;
 const byDoor={x:729,y:240,r:16,hp:1,lane:0};
 s.hens.push(byDoor);
 const calm=watch.bot(g,p);
 assert.equal(calm.atk,false);assert.equal(calm.mx,0);assert.equal(calm.faceTo,0);
 assert.ok(p.watchRaise>.99);
 byDoor.x=510;byDoor.y=440;assert.ok(watch.bot(g,p).atk);assert.equal(p.watchRaise,0);
 byDoor.x=220;byDoor.y=454;assert.ok(watch.bot(g,p).mx<0);
 const mostlyTop=gateCrew([2,2,2],{wave:4});
 assert.deepEqual(mostlyTop.posts(),[0]);
});
test('the next break clears assignments and a returning crew picks its own gates',()=>{
 const {g,s,watch,posts,humans}=gateCrew([2,2]);
 assert.deepEqual(posts(),[0,1]);
 s.hens=[];s.pending=0;s.wood=7;g.roundId='12345678-1234-4567-8901-123456789012';
 for(const e of g.ents)Object.assign(e,{score:0,work:0,deaths:0});
 watch.step(g,1/60);assert.equal(s.phase,'build');
 const raw=ctx.CKWatch.pack(g),checkpoint=ctx.CKWatch.unpack(raw);
 assert.ok(checkpoint);assert.doesNotMatch(raw,/post|guard|watchRaise/);
 for(const p of humans)p.y=240;
 s.time=.001;watch.step(g,1/60);assert.deepEqual(posts(),[1,2]);
 const away=gateCrew([0,1,1]);
 ctx.CKWatch.resume(away.g,checkpoint);checkpoint.state.time=.001;
 away.watch.step(away.g,1/60);
 assert.ok(checkpoint.state.changedCrew);
 assert.deepEqual(away.posts(),[2]);
});

test('a spare covers a side door with no regular flock if a boss can call through it',()=>{
 for(const [wave,seed] of [[10,17352],[15,206681]]){
  for(const ring of [false,true]){
   const {posts,s}=gateCrew([ring?-1:2,1,2],{wave,seed,ring});
   assert.equal(rules.forecast(s)[0].total,0);
   assert.deepEqual(posts(),[0]);
   assert.deepEqual(gateCrew([1],{wave,seed}).posts(),[0,1,2]);
  }
 }
});

test('a scheduled hatch opens its own bar while the summoned pair waits',()=>{
 const {s,b,advance}=ramTrial(0);
 b.special=0;advance(1);
 assert(rules.holdCall(s,b));advance(25);
 assert.equal(s.doors[0].brace,1);
 assert.equal(s.doors[2].brace,1);
 while(rules.peek(s).lane!==2)s.seed++;
 s.spawnIn=.3;advance(18);
 assert.equal(s.doors[0].brace,1);assert.equal(s.doors[0].lift,0);
 assert.equal(s.doors[2].brace,0);assert.equal(s.doors[2].lift,1);
 advance(2);assert.equal(s.hens.length,1);assert.equal(s.hens[0].lane,2);
 assert.equal(s.brood.left,4);
});
test('a boss defeated before calling has no pending flock or bars',()=>{
 const {s,advance}=ramTrial(0);
 s.boss=null;s.pending=0;
 assert.equal(rules.rally(s),false);
 advance(1);
 assert.equal(s.phase,'build');assert.equal(s.wave,11);
 assert(s.doors.every(d=>!d.brace));assert(!s.brood);
});

test('a paid break stays closed if storage rejects the final cleanup',()=>{
 const {g,s}=rehearsal('wall'),watch=ctx.CKWatch;
 g.roundId='12345678-1234-4567-8901-123456789012';s.wave=2;s.completed=1;s.phase='build';
 let raw=null;
 ctx.localStorage={getItem:()=>raw,setItem:(_,v)=>raw=v,removeItem(){throw Error('offline')}};
 try{
  assert.ok(watch.remember(g));
  const progress=require('../game/progression.js'),result=[{id:0,won:false,mode:'ffa',coins:2}];
  const paid=progress.apply(null,g.roundId,result);
  assert.ok(paid.applied);
  watch.clear(g.roundId);
  assert.equal(watch.read([]).id,g.roundId);
  assert.equal(watch.read(paid.progress.receipts),null);
  assert.equal(progress.apply(paid.progress,g.roundId,result).applied,false);
 }finally{delete ctx.localStorage;}
});
test('a collection receipt survives a retry without advancing the same pinned goal twice',()=>{
 const collection=require('../game/collection.js'),state=collection.normalize();
 const event={roundId:'oven-wave-15',participated:true};
 const id=collection.items.find(it=>it.goal>1).id;
 const first=collection.apply(collection.pin(state,id),event);
 const again=collection.apply(JSON.parse(JSON.stringify(first.state)),event);
 assert.ok(first.applied&&!again.applied);
 assert.equal(again.state.completed,1);assert.equal(again.state.progress[id],1);
});
