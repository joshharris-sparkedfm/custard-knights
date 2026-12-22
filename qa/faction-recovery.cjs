'use strict';
// Standard gamepad fixtures only. Run the normal match loop, clock and menu.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function({send,run,snap,OUT,errors}){
 const rows=[];
 await run(`(()=>{
  CK.toMenu();
  const pad=index=>({index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))});
  const pads=[pad(0),pad(1)],slots=[pads[0]];
  const deny=()=>{padCase.failures++;throw new DOMException('Controller access blocked','SecurityError')};
  const poll=()=>{
   if(padCase.fault==='once'){padCase.fault='';deny();}
   if(padCase.fault==='denied')deny();
   return slots;
  };
  const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  window.padCase={pads,slots,wait,fault:'',failures:0};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,get(){
   if(padCase.fault==='getter')deny();
   return poll;
  }});
 })()`);
 for(const [mode,width,height,other,fault=''] of [
  ['brawl',1280,720,false],['ctf',800,600,true],['siege',1280,800,false],
  ['siege',1280,800,false,'swap'],['siege',1280,800,false,'once'],['siege',1280,800,false,'getter']
 ]){
  const name=mode+(fault?'-'+fault:'');
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await run(`(async({pads,slots,wait})=>{
   padCase.failures=0;
   slots.length=0;slots.push(pads[0]);if(${other})slots.push(pads[1]);
   tFactionBattle.click();CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:${fault?50:20},role:'vanguard'});
   await wait();
  })(padCase)`);
  const observe=cmd=>run(`(async({pads,slots,wait})=>{
   const pad=pads[${+other}];${cmd};await wait();
   const modal=document.querySelector('.ck-battle-modal'),focus=document.activeElement,box=focus.getBoundingClientRect();
   return {time:CK.massBattle().qa.practiceState().elapsed,paused:!modal.hidden,title:modal.querySelector('h2')?.textContent,
    resume:focus.textContent==='Resume battle'&&box.top>=0&&box.bottom<=innerHeight,pad:CK.massBattle().qa.aimState().padIndex};
  })(padCase)`);
  const start=await observe('');
  const loss=await observe(fault==='swap'?
   "slots[0]=pads[0]={...pad,id:'replacement',axes:[0,1,0,0]};pads[0].buttons[0].pressed=true;":
   fault?`pad.buttons[0].pressed=true;pad.axes[1]=1;padCase.fault='${fault}'`:
   (other?'pad.buttons[0].pressed=true;pad.axes[1]=1;':'')+'slots[0]=null');
  await snap(name+'-lost');
  const held=await observe("padCase.fault='';pad.buttons[0].pressed=true;pad.axes[1]=1;slots[pad.index]=pad");
  const neutral=await observe('pad.buttons[0].pressed=false;pad.axes[1]=0');
  await snap(name+'-ready');
  const resumed=await observe('pad.buttons[0].pressed=true');
  const after=await observe('pad.buttons[0].pressed=false');
  rows.push({mode,name,fault,failures:await run('padCase.failures'),start,loss,held,neutral,resumed,after});
  await run('CK.massBattle().close();0');
 }
 // Persistent denial must leave the keyboard usable on entry, focus reset and exit.
 const denied=await run(`(async()=>{
  padCase.fault='denied';padCase.failures=0;
  const battle=CK.massBattle();
  tFactionBattle.click();battle.qa.startPractice({mode:'brawl',teamSize:4});
  await padCase.wait();
  const start=battle.qa.practiceState().elapsed;
  const key=type=>document.dispatchEvent(new KeyboardEvent(type,{code:'KeyD',bubbles:true}));
  key('keydown');const moving=battle.qa.readInput().moveX;
  document.dispatchEvent(new Event('visibilitychange'));
  const stopped=battle.qa.readInput().moveX;key('keyup');
  await padCase.wait();
  const after=battle.qa.practiceState().elapsed;
  battle.close();padCase.fault='';
  return {start,after,moving,stopped,failures:padCase.failures,closed:!battle.active(),halted:!!document.getElementById('displayFailure')};
 })()`);
 fs.writeFileSync(path.join(OUT,'recovery.json'),JSON.stringify({rows,denied,errors},null,2));
 console.log(rows.map(r=>[r.name,r.loss.paused,r.neutral.time-r.loss.time,r.neutral.resume,r.after.time>r.neutral.time]));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.ok(denied.failures>0&&denied.closed&&!denied.halted&&denied.after>denied.start,JSON.stringify(denied));
 assert.ok(denied.moving>0&&denied.stopped===0,JSON.stringify(denied));
 for(const {mode,fault,failures,start,loss,held,neutral,resumed,after} of rows){
  if(fault==='once')assert.equal(failures,1);
  if(fault==='getter')assert.ok(failures>1);
  assert.equal(start.pad,0);assert.equal(start.paused,false);assert.ok(start.time>0);
  for(const frame of [loss,held,neutral]){
   assert.ok(frame.paused&&frame.resume,mode+' lost Resume focus');
   assert.equal(frame.time,loss.time,mode+' advanced during recovery');
  }
  assert.equal(neutral.pad,mode==='ctf'?1:0);
  assert.ok(!resumed.paused&&after.time>neutral.time,mode+' failed to resume');
 }
};
