'use strict';
const assert=require('node:assert/strict');
function drill(mode){
 const qa=CK.massBattle().qa;
 qa.captureMode(true);
 const s=qa.practiceState(),me=s.players.find(p=>!p.bot),helper=s.players.find(p=>p.bot&&p.team===me.team);
 for(const p of s.players){p.alive=p===me||p===helper;p.respawn=100;p.protection=0;}
 helper.bot=true;helper.stun=90;
 function stand(p,x,y){Object.assign(p,{x,y,vx:0,vy:0})}
 function use(){qa.captureStep(1/60,{[me.humanId]:{ability:true}})}
 if(mode==='siege'){
  const home=s.castles.find(c=>c.team===me.team),away=s.castles.find(c=>c!==home);
  const side=away.x>home.x?1:-1;
  home.hp-=55;stand(me,home.x+165*side,home.y);use();
  away.hp=26;stand(me,away.x-165*side,away.y);
  qa.captureStep(.25,{[me.humanId]:{heavy:true,aimX:side}});
 }else{
  const {x,y}=s.control;
  stand(me,x,y);stand(helper,x,y+70);helper.hp-=30;use();
  if(mode==='ctf'){
   const home=s.flags.find(f=>f.team===me.team),away=s.flags.find(f=>f!==home);
   away.carrier=helper.id;qa.captureStep(1);qa.captureStep(1);
   Object.assign(home,{dropped:true,x,y,returnTimer:8});
   qa.captureStep(.1);s.scores[me.team]=2;
   stand(helper,home.homeX,home.homeY);qa.captureStep(.1);
  }else{
   for(let i=0;i<6;i++)qa.captureStep(1);
   s.scores[me.team]=s.scoreLimit-1;
   for(let i=0;i<4;i++)qa.captureStep(1);
  }
 }
 qa.captureMode(false);
 return [s.status,s.winner===me.team,me.score];
}
module.exports=async({run,send,snap,sleep,errors})=>{
 const old=process.argv.includes('--record-only'),small=process.argv.includes('--small');
 await send('Emulation.setDeviceMetricsOverride',{width:small?800:1280,height:small?600:720,deviceScaleFactor:1,mobile:false});
 await run("CK.toMenu();CK.massBattle().open();0");
 for(const mode of ['siege','ctf','brawl']){
  await run("CK.massBattle().qa.startPractice("+JSON.stringify({mode,teamSize:50,role:mode==='siege'?'engineer':'support'})+");0");
  for(const type of ['keyDown','keyUp']){
   await send('Input.dispatchKeyEvent',{type,code:'KeyD',key:'d',windowsVirtualKeyCode:68});await sleep(220);
  }
  const result=await run('('+drill+')('+JSON.stringify(mode)+')');
  console.log(mode,result);
  assert.deepEqual(result.slice(0,2),['finished',true]);
  await sleep(1250);
  const info=await run(`(()=>{
   const card=document.querySelector('.ck-battle-modal .ck-battle-card');
   const line=card.querySelector('.ck-triumph .ck-service')?.textContent;
   return {line,fit:card.scrollHeight<=card.clientHeight+1&&card.scrollWidth<=card.clientWidth+1,
    rows:card.querySelectorAll('tbody tr').length,me:card.querySelector('tr[data-local=true] .ck-service')?.textContent};
  })()`);
  console.log(info);
  await snap(mode);
  if(mode==='ctf'){
   await run("document.querySelector('.ck-result-table summary').click();document.querySelector('.ck-result-table').scrollIntoView({block:'center'});0");
   await sleep(250);await snap('table');
  }
  if(!old){
   assert.ok(info.fit);assert.equal(info.rows,100);
   for(const t of [info.line,info.me]){
    assert.match(t,mode==='siege'?/55.*26/:mode==='ctf'?/1.*2s/:/square/i);
   }
  }
 }
 assert.deepEqual(errors,[]);
};
