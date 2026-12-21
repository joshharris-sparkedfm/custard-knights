const test=require('node:test'),assert=require('node:assert/strict');
const career=require('../game/faction-career.js'),core=require('../game/mass-battle.js');
const round={action:true,roundId:'one'},me={team:'rice'},game={status:'finished',mode:'siege',winner:'rice'};
test('seals promote on first victory and are only earned once per mode',()=>{
 const first=career.finish(null,round,game,me);
 assert.equal(first.xp,75);assert.equal(career.badge(first.data).name,'Squire');
 assert.equal(career.finish(first.data,round,game,me),null);
 const second=career.finish(first.data,{...round,roundId:'two'},{...game,winner:'custardia'},me);
 assert.equal(second.xp,30);assert.equal(second.data.xp,105);assert.equal(second.data.wins,1);
 assert.equal(first.data.games,1);assert.deepEqual(second.data.seals,['siege']);
});
test('no progress for spectators, abandoned matches or forfeits',()=>{
 for(const [r,g,p] of [[{},game,me],[round,{...game,status:'playing'},me],[round,{...game,finishReason:'forfeit'},me],[round,game,{bot:true}]]){
  assert.equal(career.finish(null,r,g,p),null);
 }
 assert.deepEqual(career.read({xp:-4,seals:['siege','siege','other']} ).seals,['siege']);
});
test('repairs cannot exceed stores and a bell capture replenishes them',()=>{
 const s=core.create({mode:'siege',teamSize:4});
 for(const p of s.players){p.bot=false;p.humanId=p.id}
 const k=s.castles[0],p=s.players[0];
 Object.assign(p,{role:'engineer',x:k.x,y:k.y+90,abilityCooldown:0});
 k.hp-=80;k.supplies=9;
 core.step(s,.05,{[p.id]:{ability:true}});
 assert.equal(k.hp,k.maxHp-71);assert.equal(k.supplies,0);
 Object.assign(p,{x:s.bell.x,y:s.bell.y});
 for(let j=0;j<44;j++)core.step(s,.1,{});
 assert.equal(k.supplies,Math.round(k.maxHp*.035));
 assert.equal(core.snapshot(s).castles[0].supplies,k.supplies);
});
test('faster delivery only kicks in after four minutes of full armies',()=>{
 for(const [teamSize,elapsed,expected] of [[50,239,12],[20,241,12],[50,240,8]]){
  assert.equal(core.deliveryInterval({teamSize,elapsed}),expected);
 }
});
