'use strict';
const assert=require('node:assert/strict');
function start(){
 const $=id=>document.getElementById(id);
 CK.toMenu();$('tHowto').click();
 CK.setSeats([{dev:'kb1'},{dev:'kb2'}]);
 const save=()=>JSON.stringify(['ck-progress','ck-collection','ck-campaign-v1','ck-profile','ck-taught','ck-controls-v1'].map(k=>localStorage.getItem(k)));
 const before=save(),rules=JSON.stringify(CK.cfg),seats=JSON.stringify(CK.seats());
 window.checkBombDrill=()=>({save:before===save(),rules:rules===JSON.stringify(CK.cfg),seats:seats===JSON.stringify(CK.seats()),focus:document.activeElement.id});
 if(!$('bombStart'))return false;
 $('bombStart').focus();return true;
}
function open(){
 document.getElementById('bombStart').focus();document.getElementById('bombStart').click();CK.freeze(true);
 window.advanceDrill=(phase,keys=[],ticks=200)=>{
  CK.freeze(false);
  for(const k of keys)CK.keys[k]=true;
  for(let i=0;i<ticks;i++){
   CK.adv(1);
   if(CK.practice().phase===phase)break;
  }
  for(const k of keys)CK.keys[k]=false;
  CK.draw();CK.freeze(true);
  const g=CK.G(),b=g.bombs[0],e=g.ents[0];
  return {...CK.practice(),hp:g.ents.map(e=>e.hp),count:g.bombs.length,bash:e.bashCd,face:e.face,guard:e.blocking,swing:e.swingKind,
    x:e.x,bomb:b&&[b.x,b.y,b.z,b.t],prompt:document.getElementById('practicePrompt').textContent};
 };
 return advanceDrill('ready',[],2);
}
module.exports=async({run,send,snap,errors,sleep})=>{
 const picture=async tag=>{if(!process.argv.includes('--no-stills'))await snap(tag);};
 if(process.argv.includes('--small'))await send('Emulation.setDeviceMetricsOverride',{width:800,height:500,deviceScaleFactor:1,mobile:false});
 const exists=await run('('+start+')()');
 await picture('help');
 if(process.argv.includes('--record-only'))return;
 assert(exists);
 const step=async(phase,keys=[],ticks=200)=>{
  const r=await run('advanceDrill('+JSON.stringify(phase)+','+JSON.stringify(keys)+','+ticks+')');
  console.log(JSON.stringify(r));assert.deepEqual(r.hp,[3,3,3]);if(phase)assert.equal(r.phase,phase,JSON.stringify(r));return r;
 };
 const block=['KeyE'],bash=['KeyE','Space'];
 await run('('+open+')()');
 const idle=await step(null,[],205);assert.equal(idle.attempts,0);await picture('ready');
 await step('incoming',block);await step(null,bash,2);
 assert.match((await step('retry')).feedback,/early/);await picture('early');
 let reset=await step('ready');assert.equal(reset.count,0);assert(reset.bash<=0);
 await step('incoming',block);await step('landed',block);await step(null,block,28);
 await step(null,bash,1);assert.match((await step('retry')).feedback,/late/);
 await step('ready');await step('incoming',block);await step(null,block,16);await picture('lob');
 const time=await run("CK.setPause(true);CK.G().bombs[0].t");
 await sleep(250);
 assert.equal(await run("CK.G().bombs[0].t"),time);
 await run("document.getElementById('resumeBtn').click();CK.freeze(true);0");
 await step('landed',block);await picture('landed');
 await step('return',bash,8);await step(null,[],8);await picture('return');
 await step('clear');assert.equal((await step('ready')).stage,'rose');
 await step('turn',block);await step(null,['KeyA'],2);
 await step('incoming',block);await step('landed',block);
 await step('return',bash,10);await step(null,[],9);await picture('rose');
 await step('clear');await step('done');await picture('passed');
 assert(await run("!document.getElementById('practiceResult').hidden"));
 await run("document.getElementById('practiceRetry').click();CK.freeze(true);0");
 assert.equal((await step('incoming',block)).stage,'moss');
 await run("CK.setPause(true);document.getElementById('practicePauseRetry').click();CK.freeze(true);0");
 assert.equal((await step(null,[],2)).count,0);
 await run("CK.setPause(true);document.getElementById('quitBtn').click();0");
 assert.deepEqual(await run('checkBombDrill()'),{save:true,seats:true,rules:true,focus:'bombStart'});
 await run(`(()=>{
  const c=CK.controls();c.keyboard.solo.atk=['KeyQ'];c.keyboard.solo.block=['KeyR'];
  c.pads[0]={atk:[3],dash:[5],block:[1],shout:[0]};
  localStorage.setItem(CKControls.KEY,JSON.stringify(c));return true;
 })()`);
 await send('Page.reload',{ignoreCache:true});await sleep(1350);
 assert(await run('('+start+')()'));const custom=await run('('+open+')()');
 assert.match(custom.prompt,/Hold R/);
 const landing=await step('landed',['KeyR']);
 assert.match(landing.prompt,/Tap Q/);
 await step('return',['KeyR','KeyQ'],8);await step('clear');
 await run("CK.setPause(true);document.getElementById('quitBtn').click();0");
 const pad=await run(`(async()=>{
  const fake={index:0,id:'School pad',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[fake]});
  const frame=()=>new Promise(requestAnimationFrame);
  await frame();await frame();
  (${open})();
  const play=(phase,guard=false,attack=false,ticks=200)=>{
   Object.assign(fake.buttons[1],{pressed:guard,value:+guard});
   Object.assign(fake.buttons[3],{pressed:attack,value:+attack});
   CK.pollPads();return advanceDrill(phase,[],ticks);
  };
  play('ready');play('incoming',true,false,2);
  const prompt=play('landed',true),batted=play('return',true,true,8),first=play('clear');
  play('ready');fake.axes[2]=-1;await frame();await frame();
  const next=play('landed',true);play('return',true,true,8);
  fake.axes[2]=0;const last=play('done');
  return {prompt,batted,first,next,last};
 })()`);
 console.log('pad',JSON.stringify(pad));
 assert.equal(pad.first.phase,'clear');assert.equal(pad.last.completed,true);assert.deepEqual(pad.last.hp,[3,3,3]);
 assert.match(pad.prompt.prompt,/Tap Y/);
 await run("document.getElementById('practiceLeave').click();0");
 assert.deepEqual(await run('checkBombDrill()'),{save:true,seats:true,rules:true,focus:'bombStart'});
 assert.deepEqual(errors,[]);
};
