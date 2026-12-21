const test=require('node:test'),assert=require('node:assert/strict');
const career=require('../game/faction-career.js');
const play=(data,mode,id,house,winner='rice',reason='score')=>career.finish(data,
 {action:true,roundId:id},{mode,status:'finished',winner,finishReason:reason},{team:'rice'},house);
test('house pennants use actual livery even on the visiting team and respect mode',()=>{
 let award=play(null,'ctf','a','angel');
 assert.equal(award.honour,'Capture the flag pennant');
 assert.deepEqual(career.banner(award.data,'rice').won,[]);
 assert.deepEqual(career.banner(award.data,'angel').won,['ctf']);
 assert.equal(play(award.data,'ctf','a','angel'),null);
 award=play(award.data,'ctf','b','angel');assert.equal(award.honour,null);
 award=play(award.data,'brawl','c','angel');assert.match(career.banner(award.data,'angel').goal,/Castle siege/);
 award=play(award.data,'siege','d','angel');assert.equal(award.honour,'Marshal of the Rose');
 assert.equal(career.banner(award.data,'angel').won.length,3);
 assert.equal(award.data.xp,275);
});
test('completion seals survive earlier saves and never masquerade as house victories',()=>{
 const old={xp:85,seals:['brawl','ctf'],games:2,wins:1};
 for(const winner of ['draw','custardia']){
  const outcome=play(old,'siege',winner,'custardia',winner);
  assert.equal(outcome.honour,null);
  assert.equal(outcome.data.seals.length,3);
  assert.deepEqual(career.banner(outcome.data,'custardia').won,[]);
 }
 assert.equal(play(old,'brawl','a','custardia','rice','forfeit'),null);
 assert.equal(career.banner(old,'toString'),null);
 const damaged={honours:{custardia:['siege','siege','bad'],angel:'ctf'}};
 assert.deepEqual(career.banner(damaged,'custardia').won,['siege']);
 assert.deepEqual(career.banner(damaged,'angel').won,[]);
});

test('house decorations require three different modes and persist across a reload',()=>{
 let data=career.read();
 for(const house of ['custardia','angel','rice']){
  assert.equal(career.banner(data,house).next,'Gate lanterns');
  for(const [index,mode] of ['siege','ctf','brawl'].entries()){
   const expected=career.banner(data,house).next;
   data=play(data,mode,house+'-'+mode,house).data;
   data=career.read(JSON.parse(JSON.stringify(data)));
   const row=career.banner(data,house);
   assert.equal(row.reward,expected);assert.equal(row.won.length,index+1);
   const duplicate=play(data,mode,house+'-again-'+mode,house);
   assert.equal(duplicate.honour,null);
   assert.equal(career.banner(duplicate.data,house).reward,expected);
  }
  assert.equal(career.banner(data,house).next,'');
 }
});

test('each banner points at a missing mode even when all account seals are complete',()=>{
 const modes=['brawl','ctf','siege'];
 for(const house of ['rice','angel','custardia']){
  for(let mask=0;mask<8;mask++){
   const won=modes.filter((m,i)=>mask&(1<<i));
   const data=career.read({seals:modes,honours:{[house]:won}});
   const banner=career.banner(data,house);
   assert.equal(banner.nextMode,modes.find(m=>!won.includes(m))||null);
   assert.equal(!!banner.next,won.length!==3);
   assert.deepEqual(data.honours[house],won);
  }
 }
});
test('rank fill measures progress within the current rank and caps at the highest honour',()=>{
 for(const [xp,progress] of [[0,0],[74,74/75],[75,0],[100,.2],[200,0],[310,.5],[420,0],[610,.5],[799,379/380],[800,1],[3000,1]]){
  assert.equal(career.badge(career.read({xp})).progress,progress);
 }
});

test('result scores name the assigned houses and resolve close siege finishes in HP before points',()=>{
 const sides={custardia:{short:'Rice'},rice:{short:'Angel'}};
 const s={status:'finished',mode:'siege',finishReason:'time',scores:{custardia:5,rice:13},
  castles:[{team:'rice',hp:413},{team:'custardia',hp:414}]};
 assert.equal(career.verdict(s,sides),'Keep HP · Rice 414  –  413 Angel');
 s.castles[0].hp=414;
 assert.match(career.verdict(s,sides),/414 HP each .*Rice 5 .* 13 Angel/);
 s.scores.rice=5;
 assert.equal(career.verdict(s,sides),'Keep HP · Rice 414  –  414 Angel');
 s.mode='brawl';assert.match(career.verdict(s,sides),/^Points/);
 s.mode='ctf';assert.match(career.verdict(s,sides),/^Flags/);
 s.finishReason='forfeit';assert.equal(career.verdict(s,sides),'Won by forfeit');
 s.status='playing';assert.equal(career.verdict(s,sides),'');
});
