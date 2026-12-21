'use strict';
const assert=require('node:assert/strict');
async function start(choice){
 CK.toMenu();const a=CK.adventure,c=a.campaign;
 c.save.results.banquet={spoons:[true,false,false],attempts:1};
 c.save.promise=choice;
 a.launch('puddings',false);CK.freeze(true);
 await CKChapterArt.ready('bakery');
 const r=c.run;
 window.track=()=>{
  const raiders=r.g.ents.slice(1);
  const counter=choice==='pip'?2:1;
  return {t:+r.elapsed.toFixed(2),hp:r.stands.map(s=>s.hp),covered:r.stands[counter].barricade,
   raiders:raiders.map(e=>[Math.round(e.x),Math.round(e.y),r.stands.indexOf(e.standTarget),+(e.stun||0).toFixed(2)])};
 };
 window.waitForRaid=(impact=false)=>{
  for(let i=0;i<420;i++){
   const b=r.stands[choice==='pip'?2:1];
   if(impact?!b.barricade:r.warnings.some(w=>w.x===b.x&&w.t<.35))break;
   CK.adv(1);
  }
  a.ui.refresh();CK.draw();return track();
 };
 return track();
}
module.exports=async({run,snap,send,sleep,errors})=>{
 const old=process.argv.includes('--record-only');
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 for(const choice of ['pip','alf']){
  const house=choice==='pip'?'angel':'rice';
  await run("CK.saveProfile(1,{...CK.loadProfile(1),house:'"+house+"'});0");
  await run('('+start+')('+JSON.stringify(choice)+')');
  const before=await run('waitForRaid()');
  console.log(choice+' raid',JSON.stringify(before));
  await sleep(250);await run('CK.draw();0');await snap(choice+'-raid');
  const impact=await run('waitForRaid(true)');
  console.log(choice+' hit',JSON.stringify(impact));
  const after=await run('CK.adv(11);CK.draw();track()');
  console.log(choice+' after',JSON.stringify(after));await snap(choice+'-hit');
  const wall=await run(`(async()=>{
   CK.toMenu();
   const a=CK.adventure,c=a.campaign;
   for(const k of CKCampaign.nodes)c.save.results[k.id]={spoons:[true,false,false],attempts:1};
   c.save.ovenMemory='${choice}-kept';c.save.promise='${choice==='pip'?'alf':'pip'}';
   a.launch('rind',false);CK.freeze(true);await CKChapterArt.ready('rind');
   const r=c.run;
   r.boss.hp=4;CK.adv(1);CK.adv(64);CK.draw();
   return [r.phase,r.aid?.cook];
  })()`);
  await sleep(180);await run('CK.draw();0');await snap(choice+'-throw');
  const result=await run(`(()=>{
   CK.adv(29);CK.draw();
   const r=CK.adventure.campaign.run;
   return {crew:r.g.ents.slice(2).map(e=>[e.hp,Math.round(e.x),Math.round(e.y),+(e.stun||0).toFixed(2)]),credit:r.guardsHit};
  })()`);
  console.log('shield wall',choice,wall,JSON.stringify(result));
  await snap(choice+'-wall');
  const restored=await run(`(()=>{
   const story=CK.G().ents.find(p=>p.human).house;
   CK.toMenu();CK.begin({mode:'ffa',map:'courtyard',humans:1});CK.freeze(true);CK.draw();
   return [story,CK.loadProfile(1).house,CK.G().ents.find(p=>p.human).house];
  })()`);
  assert.deepEqual(restored,['custardia',house,house]);
  if(!old){
   assert.deepEqual(wall,[1,choice==='pip'?'Pip':'Alf']);
   assert.equal(result.credit,0);
   assert.equal(result.crew.length,2);
   assert.ok(result.crew[0][3]<=0&&result.crew[1][3]>0&&result.crew.every(row=>row[0]===2));
   assert.ok(before.covered&&!impact.covered);
   assert.ok(impact.t<6);
   assert.equal(impact.hp[choice==='pip'?2:1],4);
   assert.ok(after.raiders.some(e=>e[3]>0));
  }
 }
 assert.deepEqual(errors,[]);
};
