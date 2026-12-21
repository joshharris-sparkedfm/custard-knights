'use strict';
// Standard gamepad fixtures only. Run the normal match loop, clock and menu.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function({send,run,snap,OUT,errors}){
 const rows=[];
 await run(`(()=>{
  CK.toMenu();
  const pad=index=>({index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))});
  const pads=[pad(0),pad(1)],slots=[pads[0]];
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>slots});
  const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  window.padCase={pads,slots,wait};
 })()`);
 for(const [mode,width,height,other] of [['brawl',1280,720,false],['ctf',800,600,true],['siege',1280,800,false]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await run(`(async({pads,slots,wait})=>{
   slots.length=0;slots.push(pads[0]);if(${other})slots.push(pads[1]);
   tFactionBattle.click();CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:20,role:'vanguard'});
   await wait();
  })(padCase)`);
  const observe=cmd=>run(`(async({pads,slots,wait})=>{
   const pad=pads[${+other}];${cmd};await wait();
   const modal=document.querySelector('.ck-battle-modal'),focus=document.activeElement,box=focus.getBoundingClientRect();
   return {time:CK.massBattle().qa.practiceState().elapsed,paused:!modal.hidden,title:modal.querySelector('h2')?.textContent,
    resume:focus.textContent==='Resume battle'&&box.top>=0&&box.bottom<=innerHeight,pad:CK.massBattle().qa.aimState().padIndex};
  })(padCase)`);
  const start=await observe('');
  const loss=await observe((other?'pad.buttons[0].pressed=true;pad.axes[1]=1;':'')+'slots[0]=null');
  await snap(mode+'-lost');
  const held=await observe('pad.buttons[0].pressed=true;pad.axes[1]=1;slots[pad.index]=pad');
  const neutral=await observe('pad.buttons[0].pressed=false;pad.axes[1]=0');
  await snap(mode+'-ready');
  const resumed=await observe('pad.buttons[0].pressed=true');
  const after=await observe('pad.buttons[0].pressed=false');
  rows.push({mode,start,loss,held,neutral,resumed,after});
  await run('CK.massBattle().close();0');
 }
 fs.writeFileSync(path.join(OUT,'recovery.json'),JSON.stringify({rows,errors},null,2));
 console.log(rows.map(r=>[r.mode,r.loss.paused,r.neutral.time-r.loss.time,r.neutral.resume,r.after.time>r.neutral.time]));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 for(const {mode,start,loss,held,neutral,resumed,after} of rows){
  assert.equal(start.pad,0);assert.equal(start.paused,false);assert.ok(start.time>0);
  for(const frame of [loss,held,neutral]){
   assert.ok(frame.paused&&frame.resume,mode+' lost Resume focus');
   assert.equal(frame.time,loss.time,mode+' advanced during recovery');
  }
  assert.equal(neutral.pad,mode==='ctf'?1:0);
  assert.ok(!resumed.paused&&after.time>neutral.time,mode+' failed to resume');
 }
};
