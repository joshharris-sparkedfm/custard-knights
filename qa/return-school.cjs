'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async({run,send,snap,errors,OUT})=>{
 const trace=[];
 if(process.argv.includes('--small'))await send('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});
 await run(`CK.toMenu();document.getElementById("tHowto").click();0`);
 await snap('help');
 await run(`(()=>{
  const $=id=>document.getElementById(id);
  const save=()=>JSON.stringify(['ck-progress','ck-collection','ck-campaign-v1','ck-profile','ck-taught'].map(k=>localStorage.getItem(k)));
  const before=save(),rules=JSON.stringify(CK.cfg),seats=JSON.stringify(CK.seats());
  window.verifySchool=()=>({save:before===save(),rules:rules===JSON.stringify(CK.cfg),seats:seats===JSON.stringify(CK.seats()),focus:document.activeElement.id});
  $('returnStart').focus();$('returnStart').click();CK.freeze(true);
  window.lesson=(stop,keys=[],steps=240)=>{
   CK.freeze(false);
   for(const k of keys)CK.keys[k]=true;
   for(let i=0;i<steps;i++){
    CK.adv(1);
    if(CK.practice()?.phase===stop)break;
   }
   for(const k of keys)CK.keys[k]=false;
   CK.draw();CK.freeze(true);
   const s=CK.practice(),g=CK.G();
   return {...s,face:g.ents[0].face,guard:g.ents[0].blocking,hp:g.ents.map(e=>e.hp),clock:g.clock,shot:g.proj[0]?.x,prompt:$('practicePrompt').textContent};
  };
 })()`);
 const step=async(phase,keys=[],n=240)=>{
  const r=await run('lesson('+JSON.stringify(phase)+','+JSON.stringify(keys)+','+n+')');
  trace.push(r);fs.writeFileSync(path.join(OUT,'lesson.json'),JSON.stringify(trace,null,2));
  assert.deepEqual(r.hp,[3,3,3]);if(phase)assert.equal(r.phase,phase,JSON.stringify(r));return r;
 };
 await step(null,[],5);await snap('setup');
 await step('retry');await snap('miss');
 await step('ready');await step('incoming');
 await step('clear',['KeyE']);await step('ready');
 await step('incoming');await step('return',['KeyE']);
 const early=await step('retry');assert.match(early.feedback,/early/);
 await step('ready');await step(null,['KeyW','KeyD'],2);await step('incoming');
 await step(null,[],20);await snap('approach');
 const turned=await step('return',['KeyE'],6);assert.ok(turned.aimed);
 await step(null,[],5);await snap('turned');
 await step('clear');await step('done');await snap('passed');
 assert.equal(await run("!document.getElementById('practiceResult').hidden"),true);
 await run("document.getElementById('practiceRetry').click();CK.freeze(true);0");
 assert.equal((await step(null,[],2)).stage,'catch');
 // The first hold must survive both the initial wind-up and a retry.
 for(const start of ['prompt','reading','retry']){
  if(start==='reading')await step(null,[],48);
  if(start==='retry')await step('retry');
  const caught=await step('clear',['KeyE'],260);
  assert.equal(caught.attempts,start==='retry'?2:1,start);
  await run("CK.setPause(true);document.getElementById('practicePauseRetry').click();CK.freeze(true);0");
 }
 await run("CK.setPause(true);document.getElementById('quitBtn').click();0");
 const proof=await run('verifySchool()');
 assert.ok(proof.save&&proof.seats&&proof.rules,JSON.stringify(proof));
 assert.equal(await run("!document.getElementById('howto').hidden"),true);
 assert.equal(proof.focus,'returnStart');
 // The pad is polled at the navigator boundary. Release before leaving so
 // a held guard cannot also select a result button on the next frame.
 const pad=await run(`(async()=>{
  const fake={index:0,id:'Practice test',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[fake]});
  const frame=()=>new Promise(requestAnimationFrame);
  await frame();await frame();
  document.getElementById('returnStart').click();CK.freeze(true);
  const move=(phase,down,n=240)=>{
   Object.assign(fake.buttons[2],{pressed:down,value:+down});
   const r=lesson(phase,[],n);Object.assign(fake.buttons[2],{pressed:false,value:0});return r;
  };
  move('incoming',false);
  const held=move('clear',true);
  move('ready',false);
  fake.axes[2]=.86;fake.axes[3]=-.86;await frame();await frame();
  move('incoming',false);move(null,false,20);
  const bank=move('return',true,6);
  fake.axes[2]=fake.axes[3]=0;
  const done=move('done',false);
  return {held,bank,done};
 })()`);
 assert.equal(pad.held.phase,'clear',JSON.stringify(pad));
 assert.ok(pad.bank.aimed&&pad.done.completed,JSON.stringify(pad));
 await run("document.getElementById('practiceLeave').click();0");
 assert.deepEqual(errors,[]);
 console.log('Return school passed',proof,'pad',pad.done.completed);
};
