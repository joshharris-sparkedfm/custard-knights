const {test}=require('node:test');
const assert=require('node:assert/strict');
const battle=require('../game/mass-battle.js');
for(const [mode,f] of Object.entries(battle.fields)){
 test(mode+' terrain is mirrored and the three routes are open',()=>{
  for(let x=0;x<=3200;x+=8){
   for(const y of f.lanes){
    assert.ok(battle.terrain(mode,x,y)>=1);
    assert.equal(battle.terrain(mode,x,y),battle.terrain(mode,3200-x,y));
    for(const b of f.props)assert.ok(Math.abs(b.y-y)>b.r+f.road);
   }
  }
  for(const x of f.rivers){
   assert.ok(battle.terrain(mode,x,900)>battle.terrain(mode,x,600));
  }
 });
 test(mode+' formations stay clear of landmark footprints',()=>{
  const s=battle.create({mode,teamSize:50,seed:396});
  for(let step=0;step<110;step++){
   battle.step(s,.1,{});
   for(const p of s.players)if(p.alive)for(const b of f.props)
     assert.ok(Math.hypot(b.x-p.x,b.y-p.y)>=b.r+13.99);
  }
 });
}
test('speed modifier changes simulation motion while crossing the ford',()=>{
 function distance(y){
  const s=battle.create({mode:'ctf'}),p=s.players[0];
  Object.assign(p,{bot:false,humanId:'test',x:1599,y});
  battle.step(s,.1,{test:{moveX:1}});
  return p.x-1599;
 }
 assert.ok(distance(900)>distance(600)*1.5);
});
