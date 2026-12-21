const assert=require('node:assert/strict'),test=require('node:test');
const core=require('../game/mass-battle.js');
function setup(mode,team='custardia',size=4){
 const s=core.create({mode,teamSize:size,seed:88});
 Object.assign(s.bell,{owner:team,left:12});
 const p=s.players.find(q=>q.team===team&&q.slot===2);
 Object.assign(p,{x:s.bell.x,y:s.bell.y});
 return {s,p};
}
test('the squad crosses towards the opposing half, in both directions and at every size',()=>{
 for(const mode of ['siege','brawl','ctf'])for(const team of ['custardia','rice'])for(const size of [4,20,50]){
  const {s,p}=setup(mode,team,size);core.step(s,.02);
  assert.equal(p._intent,'flank');
  assert.ok(p._ai.moveX*(team==='custardia'?1:-1)>0);
  assert.ok(s.players.every(q=>q._intent!=='flank'||q.team===team&&q.slot%5===2));
  p.x=team==='custardia'?2550:650;p.aiTimer=0;core.step(s,.02);
  assert.notEqual(p._intent,'flank');
  p.x=1600;p.aiTimer=0;core.step(s,.02);assert.notEqual(p._intent,'flank');
 }
});
test('bell orders cannot displace an escort, carrier, home repair or a human',()=>{
 const {s,p}=setup('ctf');
 const f=s.flags.find(b=>b.team==='rice');
 f.carrier=s.players[1].id;core.step(s,.02);assert.equal(p._intent,'escort');
 f.carrier=p.id;p.aiTimer=0;core.step(s,.02);assert.equal(p._intent,'return');
 const {s:war,p:engineer}=setup('siege');
 war.castles[0].hp=50;core.step(war,.02);assert.equal(engineer._intent,'repair');
 const {s:field,p:hero}=setup('brawl');hero.bot=false;hero.humanId='me';
 core.step(field,.02,{me:{moveX:-1}});assert.ok(hero.vx<0);
});
test('order expires and follows the next bell when the lane changes',()=>{
 const {s,p}=setup('siege');s.bell.left=.01;
 core.step(s,.02);assert.equal(s.bell.owner,null);p.aiTimer=0;core.step(s,.02);
 assert.equal(p._intent,'bell');
 s.bell.owner='custardia';s.bell.left=12;p.aiTimer=0;core.step(s,.02);
 assert.equal(p._intent,'flank');assert.ok(p._ai.moveY>0);
});
