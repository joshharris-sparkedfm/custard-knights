const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../game/horde.js');
const room=()=>H.create({x:100,y:220},[{x:160,y:140,kind:'wall'},{x:160,y:360,kind:'cannon'}]);
test('only every fifth wave brings a boss and each flock grows',()=>{
 const s=room(),bosses=[];
 for(let n=1;n<=15;n++){
  assert.equal(s.wave,n);
  assert.equal(H.tick(s,30),'start');
  if(s.boss)bosses.push([n,s.boss.name]);
  assert.equal(s.pending,4+n*2);
  while(s.pending){
   const chick=H.hatch(s);
   assert.ok(chick);s.hens.push(chick);
   assert.ok(s.spawnIn>0&&s.spawnIn<3);
   assert.equal(H.hatch(s),null);
   H.tick(s,s.spawnIn);s.hens.pop();
  }
  if(s.boss){H.tick(s,1);assert.equal(s.phase,'attack');s.boss=null}
  H.tick(s,.016);assert.equal(s.completed,n);
 }
 assert.deepEqual(bosses,[[5,'Sergeant Peck'],[10,'The Siege Coop'],[15,'Motherclukka']]);
 assert.equal(s.phase,'won');assert.equal(H.start(s),false);
});
test('shared wood buys only valid repairs, and simultaneous hits never double charge',()=>{
 const s=room(),[wall,cannon]=s.sites;
 assert.ok(H.build(s,cannon));assert.ok(!H.build(s,cannon));assert.equal(s.wood,4);
 assert.ok(H.build(s,wall));wall.hp--;assert.ok(!H.build(s,wall));assert.equal(s.wood,1);
 s.wood+=5;s.oven.hp-=5;assert.ok(H.build(s,s.oven));assert.equal(s.oven.hp,s.oven.max);
 assert.ok(H.build(s,wall));assert.equal(s.repairs,2);
 H.start(s);s.wood=10;wall.hp=0;assert.ok(!H.build(s,wall));
});
test('lane order survives a JSON snapshot and the oven breaking overrides wave clear',()=>{
 const s=room();H.start(s);H.hatch(s);H.tick(s,2);
 const snapshot=JSON.parse(JSON.stringify(s));assert.deepEqual(H.hatch(s),H.hatch(snapshot));
 s.oven.hp=-1;s.pending=0;assert.equal(H.tick(s,1),'lost');
 assert.equal(s.completed,0);assert.equal(H.hatch(s),null);
});
test('signs predict actual enemy types and lanes without consuming the spawn seed',()=>{
 for(const seed of [0,136,546199,4294967295]){
  const s=room();s.seed=seed;
  for(let n=1;n<=15;n++){
   const before=JSON.stringify(s),counts=H.forecast(s);
   assert.equal(JSON.stringify(s),before);
   assert.equal(counts[1].boss,H.BOSSES[n]?.name||null);
   H.start(s);
   const entrants=s.pending;
   for(let i=0;i<entrants;i++){
    if(i===2&&s.boss)s.pending+=7;
    const nxt=H.peek(s),bird=H.hatch(s);
    assert.equal(bird.lane,nxt.lane);assert.equal(bird.type,nxt.type);
    const row=counts[bird.lane];row.total--;row[bird.type]--;H.tick(s,s.spawnIn);
   }
   for(const row of counts)assert.deepEqual([row.total,row.hen,row.runner,row.heavy],[0,0,0,0]);
   if(s.boss){
    assert.equal(H.forecast(s).reduce((a,x)=>a+x.total,0),7);
    while(s.pending){H.hatch(s);H.tick(s,s.spawnIn)}
    s.boss=null;H.tick(s,.01);
   }
  }
  assert.equal(s.phase,'won');
 }
});

test('only deliberate safe shield bashes can stoke and a double purchase never drains the party',()=>{
 const s=room(),[p,cannon]=s.sites;
 const e={human:1,x:p.x,y:p.y,hitSet:[],swingKind:'bash'};
 H.build(s,p);
 assert.equal(H.stoke(s,e),null);
 H.start(s);p.hp=6;
 for(const bad of [{human:0},{hitSet:[1]},{dead:true},{swingKind:'light'},{x:p.x+95}])
  assert.equal(H.stoke(s,{...e,...bad}),null);
 s.hens.push({x:e.x-92,y:e.y});assert.equal(H.stoke(s,e),null);s.hens.length=0;
 s.boss={x:e.x+134,y:e.y};assert.equal(H.stoke(s,e),null);s.boss=null;
 assert.equal(s.wood,7);assert.equal(H.stoke(s,e),p);assert.equal(p.fuel,3);
 assert.equal(p.hp,10);
 assert.equal(H.stoke(s,{...e,human:2,hitSet:[]}),null);
 assert.equal(s.wood,6);s.pending=0;H.tick(s,1);
 assert.equal(p.fuel,0);assert.ok(H.build(s,cannon));H.start(s);
 assert.equal(H.stoke(s,{...e,hitSet:[],y:cannon.y}),cannon);
 assert.equal(cannon.fuel,2);s.wood=0;
 assert.equal(H.stoke(s,{...e,hitSet:[]}),null);
 s.wood=1;assert.equal(H.stoke(s,{...e,hitSet:[]}),p);assert.equal(s.wood,0);
});

// Put these cards on the table for the break the crew is in, and swing at one by name.
const serve=(s,...ids)=>{s.offer={wave:s.wave,ids}},pick=(s,id)=>H.choose(s,H.RECIPES.findIndex(r=>r.id===id));
test('one shared dish a break applies to repairs and new construction',()=>{
 const s=room(),[p,cannon]=s.sites;
 assert.equal(H.choose(s,0),null);
 H.build(s,p);p.hp=5;
 s.wave=5;H.start(s);s.pending=0;s.boss=null;H.tick(s,.1);
 assert.equal(s.time,30);
 serve(s,'crust','cream','slick');
 assert.equal(pick(s,'brew'),null,'only what is on the table');
 assert.equal(pick(s,'crust').id,'crust');
 assert.equal(pick(s,'cream'),null,'one a break');
 assert.equal(p.hp,11);assert.equal(p.max,18);assert.equal(cannon.max,11);
 H.build(s,p);assert.equal(p.hp,18);
 s.wave=11;serve(s,'jam','brew');assert.equal(pick(s,'brew').id,'brew');assert.equal(s.respawn,2.5);
 assert.equal(pick(s,'jam'),null);H.start(s);
 assert.deepEqual(s.picks,{5:'wood',6:'crust',11:'brew'});
});
test('a player who rings early keeps wood, active sites get the benefit immediately and empty kits remain empty',()=>{
 const s=room();s.wave=6;
 assert.ok(H.start(s));assert.equal(s.wood,13);
 assert.equal(H.start(s),false);assert.equal(s.wood,13);
 assert.equal(H.choose(s,0),null);
 const g=H.create({x:0,y:0},[{kind:'cannon'},{kind:'trap'},{kind:'trap'}]);
 g.wave=6;serve(g,'cream');pick(g,'cream');
 assert.equal(g.sites[0].hp,0);H.build(g,g.sites[0]);assert.equal(g.sites[0].hp,16);
 g.wave=11;H.build(g,g.sites[1]);serve(g,'jam');pick(g,'jam');
 assert.deepEqual(g.sites.map(p=>p.hp),[16,9,0]);
 assert.equal(g.sites[2].max,9);
});

test('watch rewards scale with waves held and pay the whole party for a win',()=>{
 const s=room();s.phase='lost';assert.equal(H.earnings(s),0);
 s.completed=4;assert.equal(H.earnings(s),4);
 s.completed=5;assert.equal(H.earnings(s),8);
 s.completed=14;assert.equal(H.earnings(s),20);
 s.completed=15;s.phase='won';assert.equal(H.earnings(s),30);
});

test('the coop and Motherclukka open both flanks without changing the forecast',()=>{
 for(const [wave,count,limit] of [[10,4,4],[15,8,5]]){
  const s=room();s.wave=wave;H.start(s);
  const forecast=H.forecast(s),ids=new Set();
  for(let batch=1;batch<=limit;batch++){
   assert.ok(H.rally(s));assert.equal(H.rally(s),false);
   assert.equal(s.boss.batch,batch);
   H.tick(s,1);assert.equal(H.sideHatch(s),null);
   const birds=[];
   for(let i=0;i<count;i++){
    H.tick(s,1);
    const bird=H.sideHatch(s);assert.ok(bird);
    assert.equal(bird.lane,i%2?2:0);
    assert.equal(bird.type,i<2?'heavy':'runner');
    birds.push(bird);ids.add(bird.id);
   }
   assert.equal(s.brood,null);assert.deepEqual(H.forecast(s),forecast);
   assert.equal(ids.size,batch*count);
  }
  assert.equal(H.rally(s),false);
  assert.ok(!ids.has(H.hatch(s).id));
 }
 const s=room();s.wave=5;H.start(s);assert.equal(H.rally(s),false);
});

test('full gates queue reinforcements and the final wave cannot end mid-call',()=>{
 const s=room();s.wave=15;H.start(s);H.rally(s);
 s.pending=0;s.boss=null;s.hens=Array(H.wave(15).cap).fill({});
 H.tick(s,3);assert.equal(H.sideHatch(s),null);
 s.hens.length=0;
 for(let i=0;i<8;i++){
  assert.equal(H.tick(s,1),undefined);assert.equal(s.phase,'attack');
  assert.ok(H.sideHatch(s));
 }
 assert.equal(H.tick(s,1),'won');
});

test('a single wood runner precedes each boss and is advertised at the correct gate',()=>{
 for(const seed of [136,217,1023,334405]){
  const s=room();s.seed=seed;
  for(let n=1;n<=15;n++){
   s.wave=n;s.phase='build';s.boss=null;
   const signs=H.forecast(s).flatMap((r,i)=>r.bundle?[i]:[]);
   assert.equal(signs.length,n%5===4?1:0);
   H.start(s);
   const marked=[];
   while(s.pending){
    s.spawnIn=0;
    const hen=H.hatch(s);
    if(hen.bundle){
     assert.equal(hen.type,'runner');marked.push(hen.lane);
     assert.ok(!H.forecast(s).some(q=>q.bundle));
    }
   }
   assert.deepEqual(marked,signs);
  }
 }
});
test('one early wood advances the normal payout and only the next stoke gets a bonus',()=>{
 for(const kind of ['wall','trap','cannon']){
  const s=room(),[first,second]=s.sites;s.wave=9;s.wood=0;s.picks[9]='wood';
  first.kind=kind;first.hp=second.hp=1;H.start(s);
  const e={human:1,x:first.x,y:first.y,hitSet:[],swingKind:'bash'};
  const bird={bundle:true};assert.equal(H.intercept(s,bird,{human:0}),false);
  assert.equal(H.intercept(s,bird,e),true);assert.equal(bird.bundle,false);
  assert.equal(H.intercept(s,{bundle:true},{human:2}),false);
  assert.equal(s.wood,1);assert.equal(s.earned,1);
  const resumed=JSON.parse(JSON.stringify(s));
  const site=H.stoke(resumed,e);
  assert.equal(site.fuel,kind==='wall'?4:3);assert.ok(site.hp>=site.fuel);
  assert.equal(resumed.wood,0);assert.equal(resumed.kindling,'spent');
  resumed.wood++;
  H.stoke(resumed,{...e,hitSet:[],y:second.y});
  assert.equal(resumed.sites[1].fuel,2);
  resumed.pending=0;H.tick(resumed,.016);
  assert.equal(resumed.wood,4);assert.equal(resumed.earned,5);
  assert.equal(resumed.kindling,null);assert.equal(resumed.wave,10);
 }
});
test('no second payment on defeat and no out-of-range wood at the checkpoint',()=>{
 for(const lost of [false,true])for(const stock of [0,999,1000]){
  const s=room();s.wave=14;s.wood=stock;s.picks[14]='wood';H.start(s);
  assert.equal(H.intercept(s,{bundle:true},{human:1}),stock<1000);
  s.pending=0;if(lost)s.oven.hp=0;
  assert.equal(H.tick(s,.01),lost?'lost':'build');
  assert.equal(s.wood,Math.min(1000,stock+(lost?1:5)));
  assert.equal(s.kindling,null);
  const after=s.wood;H.tick(s,.01);assert.equal(s.wood,after);
 }
});

test('a call forecast counts possible reinforcements separately from seeded arrivals',()=>{
 for(let wave=1;wave<=15;wave++){
  const s=room();s.wave=wave;
  const amount=wave===10?2:wave===15?4:0;
  for(const seed of [17352,206681,136,1849,0,4294967295]){
   s.seed=seed;
   const rows=H.forecast(s);
   assert.deepEqual(rows.map(r=>r.perCall||0),[amount,0,amount]);
   assert.equal(rows.reduce((n,r)=>n+r.total,0),H.wave(wave).total);
   assert.equal(s.seed,seed);
  }
 }
});
test('one bash per warning buys exactly 48 ticks and cannot suppress a call',()=>{
 for(const wave of [10,15]){
  for(const when of [0,1,24,42,68]){
   const s=room();s.wave=wave;H.start(s);
   const b=s.boss;
   assert.equal(H.holdCall(s,b),false);assert(H.rally(s));
   const count=s.brood.left;
   for(let frame=0;frame<117;frame++){
    if(frame===when){
     assert.equal(H.holdCall(s,{...b}),false);
     assert(H.holdCall(s,b));
     assert.equal(H.holdCall(s,b),false);
    }
    assert.equal(H.sideHatch(s),null);
    H.tick(s,1/60);
   }
   assert.equal(s.brood.delay,0);
   assert.equal(H.sideHatch(s).lane,0);
   assert.equal(H.holdCall(s,b),false);
   // A fallen boss cannot cancel the rest of the paid-for brood.
   s.boss=null;s.pending=0;
   for(let i=1;i<count;i++){
    assert.equal(H.tick(s,1),undefined);
    assert.equal(H.sideHatch(s).lane,i%2?2:0);
   }
   assert.equal(H.tick(s,.1),wave===10?'build':'won');
  }
 }
});
test('no hold before a call, after the first pair or while a full gate is waiting for space',()=>{
 for(const wave of [5,10,15]){
  const s=room();s.wave=wave;H.start(s);
  const b=s.boss;
  assert.equal(H.holdCall(s,b),false);
  if(wave===5){assert.equal(H.rally(s),false);continue;}
  assert(H.rally(s));H.tick(s,1.2);
  s.hens.length=H.wave(wave).cap;
  assert.equal(H.sideHatch(s),null);assert.equal(H.holdCall(s,b),false);
  s.hens.length=0;H.sideHatch(s);
  assert.equal(H.holdCall(s,b),false);
  while(s.brood){H.tick(s,1);H.sideHatch(s);}
  assert(H.rally(s));assert(H.holdCall(s,b));
 }
});
