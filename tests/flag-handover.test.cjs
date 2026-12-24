'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const battle=require('../game/mass-battle.js');
const {flagTask}=require('../game/faction-art.js');

for(const team of ['rice','custardia']){
 for(const scenario of ['return','expire','steal','both'])test(team+' home stand and '+scenario+' settle together in either flag order',()=>{
  for(const reverse of [false,true]){
   const s=battle.create({mode:'ctf',teamSize:4});
   for(const p of s.players)Object.assign(p,{bot:false,alive:false,respawn:100,humanId:p.id});
   if(reverse)s.flags.reverse();
   const home=s.flags.find(f=>f.team===team),away=s.flags.find(f=>f.team!==team);
   const me=s.players.find(p=>p.team===team);
   const helper=s.players.find(p=>p!==me&&p.team===team);
   const rival=s.players.find(p=>p.team!==team);
   Object.assign(me,{alive:true,x:home.homeX+38,y:home.homeY});away.carrier=me.id;
   s.scores[team]=s.scoreLimit-1;
   if(scenario==='return'||scenario==='expire'){
    Object.assign(home,{x:1600,y:900,dropped:true,returnTimer:scenario==='expire'?.01:15});
    if(scenario==='return')Object.assign(helper,{alive:true,x:home.x,y:home.y});
   }else if(scenario==='steal'){
    Object.assign(rival,{alive:true,x:home.homeX,y:home.homeY});
   }else{
    Object.assign(rival,{alive:true,x:away.homeX,y:away.homeY});home.carrier=rival.id;
   }
   battle.step(s,1/60);
   const score=scenario==='return'||scenario==='expire';
   assert.equal(s.scores[team],s.scoreLimit-(score?0:1));
   assert.equal(s.winner,score?team:null);
   assert.equal(away.carrier,score?null:me.id);
   assert.equal(me.score,score?500:0);
   assert.equal(helper.score,scenario==='return'?75:0);
   assert.equal(s.effects.filter(e=>e.kind==='capture').length,score?1:0);
  }
 });
 test(team+' runner keeps the flag through a join until only that slot remains',()=>{
  const s=battle.create({mode:'ctf',teamSize:4});
  const carrier=s.players.find(p=>p.team===team);
  const flag=s.flags.find(f=>f.team!==team);
  Object.assign(carrier,{x:886,y:615});flag.carrier=carrier.id;
  for(let i=0;i<6;i++){
   const result=battle.join(s,{id:'player'+i});
   assert.ok(result.ok);assert.notEqual(result.slot,carrier.id);
   assert.equal(flag.carrier,carrier.id);assert.ok(carrier.bot);
  }
  const joined=[6,7].map(i=>battle.join(s,{id:'player'+i}));
  assert.ok(joined.some(r=>r.slot===carrier.id));
  assert.deepEqual([flag.carrier,flag.dropped,flag.x,flag.y,flag.returnTimer],[null,true,886,615,20]);
 });
}
test('the fourth slot takes the same bridge on either team',()=>{
 const s=battle.create({mode:'ctf',teamSize:4});
 const pair=s.players.filter(p=>p.slot===3);
 for(const p of pair)p.y=330;
 battle.step(s,1/60);
 for(const p of pair)assert.equal(p._ai.moveY,0);
});
test('siege guidance points at the action that can change the next delivery',()=>{
 const {siegeTask}=require('../game/faction-art.js');
 const s=battle.create({mode:'siege',teamSize:4}),me=s.players[0],home=s.castles[0];
 const task=()=>siegeTask(s,me,battle.deliveryInterval(s));
 assert.equal(task().x,s.control.x);
 s.control.owner='rice';s.control.tick=3.5;
 assert.equal(task().title,'Retake the centre');assert.match(task().message,/9s/);
 s.delivery={team:'custardia',left:1};
 assert.match(task().message,/Take the centre/);
 me.role='engineer';home.hp=120;me.x=1600;
 assert.equal(task().x,home.x);assert.equal(task().label,'REPAIR');
 me.x=home.x;me.y=home.y;assert.equal(task().title,'Bomb to repair');
 home.supplies=0;assert.equal(task().label,'BELL');assert.equal(task().y,s.bell.y);
 s.bell.owner='rice';assert.equal(task().label,'CENTRE');
});

test('directions follow the local objective through a flag exchange',()=>{
 const s=battle.create({mode:'ctf',teamSize:4}),me=s.players[0];
 const [home,away]=s.flags;
 const task=()=>flagTask(s.flags,me,false);
 assert.equal(task().label,'ENEMY FLAG');
 Object.assign(away,{x:720,y:850,dropped:true,returnTimer:6.1});
 assert.equal(task().label,'PICK UP');assert.match(task().message,/7s/);
 Object.assign(away,{carrier:'c-1',dropped:false});
 assert.equal(task().label,'ESCORT');assert.equal(task().team,me.team);
 Object.assign(home,{carrier:'r-0',x:1450,y:600});
 assert.equal(task().label,'INTERCEPT');assert.equal(task().x,1450);
 Object.assign(home,{carrier:null,dropped:true,returnTimer:18});
 assert.equal(task().label,'RECOVER');assert.match(task().message,/18s/);
 away.carrier=me.id;
 assert.equal(task().label,'HOLD HERE');assert.equal(task().x,home.homeX);
 home.dropped=false;
 assert.equal(task().label,'RETURN HOME');
 assert.match(flagTask(s.flags,me,true).message,/Escorted/);
});
test('a large stand-off retains an escort and sends two squads to intercept',()=>{
 const s=battle.create({mode:'ctf',teamSize:50});
 const [home,away]=s.flags;
 home.carrier='r-0';away.carrier='c-0';
 battle.step(s,1/60);
 for(const team of ['custardia','rice']){
  const squad=s.players.filter(p=>p.team===team);
  assert.equal(squad.filter(p=>p._intent==='intercept').length,32);
  assert.equal(squad.filter(p=>p._intent==='escort').length,17);
  assert.equal(squad.filter(p=>p._intent==='return').length,1);
 }
});
