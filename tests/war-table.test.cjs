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
