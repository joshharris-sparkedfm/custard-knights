'use strict';
const assert=require('node:assert/strict');
// The hall and battlefield have independent input loops. Never reload the
// page between modes. All controller devices in this test are synthetic.
function install(){
 const pad=index=>({index,id:'local '+index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
 const pads=[pad(0),pad(1)],slots=[pads[0]],front=CK.massBattle(),qa=front.qa;
 const modal=document.querySelector('.ck-battle-modal');
 const wait=async(n=4)=>{while(n-->0)await new Promise(resolve=>requestAnimationFrame(resolve))};
 const press=(p,i,on)=>Object.assign(p.buttons[i],{pressed:on,value:+on});
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{swap.polls++;return slots}});
 const read=()=>({front:front.active(),hall:!menu.hidden,quick:!quickRoute.hidden,focus:document.activeElement.id||document.activeElement.textContent.slice(0,26),
  dialog:!!document.querySelector('#displayFailure'),result:!modal.hidden&&!!modal.querySelector('.ck-triumph'),error:CKArmour.stats().fault||''});
 window.swap={polls:0,pads,slots,front,qa,wait,press,read,modal};
 CK.toMenu();CK.freeze(false);
}
async function background({slots,front,qa,wait,press,read},field){
 if(front.active())front.close();
 CK.toMenu();await wait();
 const p=slots.find(Boolean);
 if(field){tFactionBattle.focus();tFactionBattle.click();await wait();}
 else tQuick.focus();
 dispatchEvent(new Event('blur'));press(p,0,true);await wait();
 const away=field?!!qa.practiceState():!quickRoute.hidden;
 dispatchEvent(new Event('focus'));await wait();
 const back=field?!!qa.practiceState():!quickRoute.hidden;
 press(p,0,false);await wait();
 press(p,0,true);await wait();press(p,0,false);await wait();
 const fresh=field?!!qa.practiceState():!quickRoute.hidden;
 if(front.active())front.close();CK.toMenu();await wait();
 return {away,back,fresh};
}
async function siege({pads,slots,qa,wait,read}){
 tFactionBattle.focus();tFactionBattle.click();qa.startPractice({mode:'siege',teamSize:50});
 await wait();const s=qa.practiceState(),p=slots.find(Boolean);
 p.axes[0]=1;await wait(8);p.axes[0]=0;
 const start=s.elapsed;
 s.castles.find(c=>c.team!==s.players.find(k=>!k.bot).team).hp=0;
 await wait(8);
 return {...read(),start,count:s.players.length};
}
async function another({slots,press,read,wait,modal,front}){
 const button=[...modal.querySelectorAll('button')].find(b=>b.textContent==='Choose another battle');
 const pad=slots.find(Boolean);
 button.focus();press(pad,0,true);press(pad,1,true);await wait();
 const state=read();
 press(pad,0,false);press(pad,1,false);await wait();
 if(front.active())front.close();await wait();
 return state;
}
async function change({slots,pads,wait,press,read,modal},next){
 const prior=slots.find(Boolean);slots[prior.index]=null;
 dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:prior}));
 await wait();
 const replacement=pads[next];
 press(replacement,0,true);replacement.axes[1]=1;slots[next]=replacement;
 await wait(6);const held=read();
 press(replacement,0,false);replacement.axes[1]=0;await wait();
 const exit=[...modal.querySelectorAll('button')].find(b=>b.textContent==='Back to main menu');
 exit.focus();press(replacement,0,true);await wait(8);
 const back=read();
 press(replacement,0,false);await wait();
 return {held,back,release:read()};
}
async function repeat({slots,wait,front,read,press}){
 const p=slots.find(Boolean),cycles=[];
 for(let i=0;i<3;i++){
  if(!front.active()){tFactionBattle.focus();tFactionBattle.click();}
  await wait();
  swap.polls=0;await wait(6);
  const ticks=swap.polls;
  const exit=[...document.querySelectorAll('.ck-battle-setup button')].find(b=>b.textContent==='Back to main menu');
  exit.focus();press(p,0,true);await wait();press(p,0,false);await wait();
  cycles.push({ticks,...read()});
 }
 return cycles;
}
async function firstPad({slots,pads,wait,front,read,press,qa}){
 if(front.active())front.close();slots.length=0;await wait();
 tFactionBattle.focus();tFactionBattle.click();qa.startPractice({mode:'siege',teamSize:4});
 await wait();qa.practiceState().castles[1].hp=0;await wait();
 await new Promise(resolve=>setTimeout(resolve,820));
 const p=pads[0];press(p,0,true);slots[0]=p;await wait();
 const held=read();press(p,0,false);await wait();
 press(p,0,true);await wait();press(p,0,false);await wait();
 const replay=qa.practiceState()?.status==='playing'&&!read().result;
 front.close();await wait();return {held,replay};
}
async function watch({slots,wait,press,read}){
 const p=slots.find(Boolean);
 const confirm=async element=>{
  element?.focus();press(p,0,true);await wait(3);press(p,0,false);await wait(3);
 };
 const before=CK.deviceRecovery().missing.length;
 if(before)await confirm();
 const missing=CK.deviceRecovery().missing.length;
 await confirm(tQuick);
 if(quickRoute.hidden)return {before,missing,where:read()};
 await confirm(quickHorde);
 const g=CK.G(),s=g.horde;
 if(!s||g.demo)return {before,missing,where:read()};
 const me=g.ents.find(p=>p.human===1);
 const initial=[me.charge,me.swing,me.dashT];
 // Shorten only the build timer, then play through the first arrivals.
 s.time=.04;
 for(let i=0;i<180&&!(s.phase==='attack'&&s.hens.length);i++)await wait(1);
 const time=g.clock,hens=s.hens.length,wave=s.wave;
 p.axes[0]=1;const x=me.x;await wait(7);p.axes[0]=0;
 const moved=me.x>x;
 dispatchEvent(new Event('blur'));await wait();
 const paused=CK.deviceRecovery().paused;
 dispatchEvent(new Event('focus'));await wait();
 if(paused)await confirm(resumeBtn);
 await wait(5);
 return {before,missing,initial,moved,wave,hens,paused,ticking:g.clock>time&&!CK.deviceRecovery().paused,...read()};
}
async function tour({slots,wait,press,read}){
 const pad=slots.find(Boolean),second={...pad,index:2,id:'spare',buttons:pad.buttons.map(b=>({...b}))};
 slots[2]=second;await wait();
 const screens=[];
 async function tap(button,code=0,both=false){
  if(button)button.focus();
  for(const on of [true,false]){
   press(pad,code,on);if(both)press(second,code,on);await wait();
  }
  screens.push([...document.querySelectorAll('.overlay:not([hidden])')].map(s=>s.id).join(','));
 }
 await tap(tWardrobe,0,true);
 await tap(null,1);
 await tap(tAdventure);
 const projector=[...document.querySelectorAll('#campaignMap button')].find(b=>b.textContent==='Watch cinematics');
 await tap(projector);
 await tap(cinemaBridge);
 await tap(null,1,true);
 const returned=document.activeElement===projector;
 await tap(null,1);
 await tap(tCinema);
 await tap(cinemaReturn);
 await tap(null,1);
 slots[2]=null;await wait();
 return {screens,returned,...read()};
}
async function leaveWatch({wait,press,slots,read}){
 const p=slots.find(Boolean),g=CK.G();
 if(!g.horde||g.demo)return read();
 g.horde.oven.hp=0;await wait(8);
 await new Promise(resolve=>setTimeout(resolve,920));
 const over=g.over;
 menuBtn.focus();press(p,0,true);await wait();press(p,0,false);await wait();
 return {...read(),over};
}
module.exports=async({send,run,snap,sleep,errors})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await run('('+install+')();0');await sleep(300);
 const call=(fn,...args)=>run('('+fn+')(swap,'+args.map(a=>JSON.stringify(a)).join(',')+')');
 const focus=[];
 for(const field of [false,true])focus.push(await call(background,field));
 console.log('background',JSON.stringify(focus));
 const first=await call(siege);
 console.log('siege',JSON.stringify(first));
 assert.ok(first.result&&first.start>0&&first.count===100);
 await sleep(820);
 const setup=await call(another);
 console.log('choose another with both face buttons',JSON.stringify(setup));
 if(!process.argv.includes('--record-only'))assert.ok(setup.front&&!setup.hall&&!setup.result);
 await call(siege);await sleep(820);
 const data=await call(change,1);
 console.log('change',JSON.stringify(data));await snap('hall');
 const ring=await run("document.hasFocus()&&document.activeElement.matches(':focus')&&getComputedStyle(document.activeElement).outlineStyle!=='none'");
 console.log('visible focus',ring);
 const cycles=await call(repeat);
 console.log('six frames per visit',cycles.map(c=>c.ticks),cycles.map(c=>c.focus));
 const plugged=await call(firstPad);console.log('first pad',JSON.stringify(plugged));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.deepEqual(focus,Array(2).fill({away:false,back:false,fresh:true}));
 assert.ok(ring);
 assert.ok(plugged.held.result&&plugged.replay);
 assert.ok(cycles.every(c=>c.ticks===6&&c.hall&&!c.front));
 assert.ok(data.held.result&&!data.held.dialog);
 assert.equal(data.held.focus,'Play again');assert.equal(data.release.focus,'tFactionBattle');
 assert.ok(data.back.hall&&data.release.hall&&!data.release.front&&!data.release.quick);
 for(let i=0;i<2;i++){
  const oven=await call(watch);
  console.log('oven',i,JSON.stringify(oven));
  await snap('watch'+i);
  assert.equal(oven.before,i);
  assert.ok(!oven.missing&&oven.moved&&oven.ticking&&oven.wave===1&&oven.hens>0&&!oven.dialog);
  assert.deepEqual(oven.initial,[0,0,0]);
  const left=await call(leaveWatch);
  console.log('lost',i,JSON.stringify(left));assert.ok(left.hall&&left.over);
  const trip=await call(tour);
  console.log('hall circuit',i,JSON.stringify(trip));
  assert.deepEqual(trip.screens,['wardrobe','menu','campaignMap','cinema','cinema','campaignMap','menu','cinema','cinema','menu']);
  assert.ok(trip.hall&&trip.returned&&!trip.dialog);
  const round=await call(siege);
  assert.ok(round.result&&round.start>0&&round.count===100);
  await sleep(810);const swap=await call(change,1);
  assert.ok(swap.held.result&&swap.back.hall&&swap.release.hall);
 }
 assert.deepEqual(errors,[]);
};
