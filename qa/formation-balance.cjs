'use strict';
// Paired siege or capture-the-flag trials. Choose widely separated reproducible 32-bit seeds.
// node qa/formation-balance.cjs output.json [source] [first] [count] [standard|reversed] [4|20|50] [siege|ctf]
if(require.main===module&&require('../scripts/battle-runtime.cjs').relaunchIfNeeded('formation'))return;
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const [output,source='game/mass-battle.js',first='0',count='128',order='standard',size='4',mode='siege']=process.argv.slice(2);
assert.ok(['siege','ctf'].includes(mode));
const file=path.resolve(source);
const b=require(file),rows=[];
assert.ok(['standard','reversed'].includes(order));
assert.ok([4,20,50].includes(+size));
assert.ok(Number.isSafeInteger(+first)&&+first>=0&&Number.isSafeInteger(+count)&&+count>0&&+count<=1024);
const stats={rice:0,custardia:0,draw:0,under60:0,firstHit:{custardia:0,rice:0,tie:0},seconds:0};
if(mode==='ctf'){
 delete stats.firstHit;
 stats.firstPickup={rice:0,custardia:0,tie:0,none:0};
 stats.firstScore={...stats.firstPickup};
}
for(let i=+first;i<+first + +count;i++){
 const seed=Math.imul(i+1,0x9e3779b1)>>>0;
 const state=b.create({mode,teamSize:+size,seed});
 if(order==='reversed')state.players.push(...state.players.splice(0,+size));
 let firstHit=null,firstPickup=null,firstScore=null;
 for(let tick=0;state.status==='playing'&&tick<36002;tick++){
  b.step(state,1/60);
  if(mode==='ctf'){
   if(!firstPickup){
    const [home,away]=state.flags;
    if(home.carrier||away.carrier)firstPickup=home.carrier&&away.carrier?'tie':home.carrier?'rice':'custardia';
   }
   if(!firstScore){
    const {rice,custardia}=state.scores;
    if(rice||custardia)firstScore=rice&&custardia?'tie':rice?'rice':'custardia';
   }
  }else if(!firstHit){
   const [home,away]=state.castles.map(c=>c.hp<c.maxHp);
   if(home||away)firstHit=home&&away?'tie':home?'rice':'custardia';
  }
 }
 assert.equal(state.status,'finished');
 const seconds=Math.round(state.elapsed);
 stats[state.winner]++;stats.seconds+=seconds;stats.under60+=seconds<60;
 const row={seed,winner:state.winner,seconds,reason:state.finishReason};
 if(mode==='ctf'){
  stats.firstPickup[firstPickup||'none']++;
  stats.firstScore[firstScore||'none']++;
  rows.push({...row,firstPickup,firstScore,scores:state.scores});
 }else{
  stats.firstHit[firstHit||'tie']++;
  rows.push({...row,firstHit});
 }
}
stats.meanSeconds=+(stats.seconds/rows.length).toFixed(2);
const data={mode,hash:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),order,teamSize:+size,stats,rows};
fs.writeFileSync(output,JSON.stringify(data,null,2));
console.log(output,JSON.stringify(stats));
