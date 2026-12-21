const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../game/mass-battle.js');
function pass(s,n){for(let i=0;i<n;i++)core.step(s,.1,{})}
function room(mode='brawl'){
 const s=core.create({mode});
 for(const p of s.players){p.bot=false;p.humanId=p.id;p.hp-=25}
 return s;
}
for(const mode of Object.keys(core.fields)){
 test(mode+' side objective rotates even after a tie',()=>{
  const s=room(mode),a=s.players[0],b=s.players[4];
  for(const [p,x] of [[a,1560],[b,1640]])Object.assign(p,{x,y:s.bell.y});
  pass(s,50);assert.ok(s.bell.contested);assert.equal(s.bell.progress,0);
  pass(s,210);assert.equal(s.bell.y,core.fields[mode].lanes[2]);assert.equal(s.bell.owner,null);
  const shot=core.snapshot(s);shot.bell.left=0;assert.equal(s.bell.left,26);
 });
 test(mode+' splits the squad but keeps the primary objective staffed',()=>{
  const s=core.create({mode});pass(s,1);
  for(const team of ['custardia','rice'])assert.equal(s.players.filter(p=>p.team===team&&p._intent==='bell').length,1);
 });
}
test('award heals living allies once, shortens dash cooldown and leaves team points alone',()=>{
 const s=room('ctf'),[a,b,c]=s.players;Object.assign(a,{x:1600,y:s.bell.y});
 c.alive=false;c.respawn=20;
 pass(s,39);assert.equal(s.bell.owner,null);pass(s,1);
 assert.equal(s.bell.owner,'custardia');assert.equal(b.hp,b.maxHp-7);assert.equal(c.hp,c.maxHp-25);
 assert.equal(s.players[4].hp,s.players[4].maxHp-25);assert.equal(a.score,50);assert.equal(s.scores.custardia,0);
 b.dashCooldown=2;pass(s,10);assert.ok(Math.abs(b.dashCooldown-.5)<1e-5);
 pass(s,110);assert.equal(s.bell.owner,null);assert.equal(b.hp,b.maxHp-7);
});
test('an abandoned ring drains and can be claimed by the other team',()=>{
 const s=room(),a=s.players[1],b=s.players[4];
 Object.assign(a,{x:1600,y:s.bell.y});pass(s,20);a.x=300;pass(s,35);
 assert.equal(Math.abs(s.bell.progress),0);Object.assign(b,{x:1600,y:s.bell.y});pass(s,40);
 assert.equal(s.bell.owner,'rice');
});

test('retaking the square interrupts charging but cannot undo a pie in flight',()=>{
 const s=room('siege'),base=s.castles[1];s.control.owner='custardia';s.control.progress=1;
 pass(s,60);s.control.owner=null;s.control.progress=0;pass(s,1);assert.equal(s.control.tick,0);
 s.control.owner='custardia';s.control.progress=1;pass(s,120);assert.equal(s.delivery.team,'custardia');
 s.control.owner='rice';s.control.progress=-1;pass(s,21);assert.equal(base.hp,base.maxHp-Math.round(base.maxHp*.09));
 assert.equal(s.delivery,null);
});
test('an escort must be alive, nearby and on the flag carrier’s team',()=>{
 const s=room('ctf'),p=s.players[0],q=s.players[1];s.flags[1].carrier=p.id;
 Object.assign(p,{x:1600,y:900});assert.ok(!core.escorted(s,p));
 Object.assign(q,{x:1600,y:975});assert.ok(core.escorted(s,p));
 q.alive=false;assert.ok(!core.escorted(s,p));
});
