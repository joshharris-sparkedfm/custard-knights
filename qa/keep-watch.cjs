'use strict';
const assert=require('node:assert/strict');
// Use a synthetic wave-six break. Never load or clear a real player profile.
async function setup(){
 const $=id=>document.getElementById(id);
 const pad=index=>({index,id:'standard '+index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
 const slots=[];
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>slots});
 const wait=async(n=3)=>{while(n-->0)await new Promise(requestAnimationFrame)};
 const press=(i,b,on)=>Object.assign(slots[i].buttons[b],{pressed:on,value:+on});
 const tap=async(i,b)=>{press(i,b,true);await wait();press(i,b,false);await wait()};
 const remove=async i=>{
  const gamepad=slots[i];slots[i]=null;
  dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad}));await wait();
 };
 const read=()=>({wave:CKWatch.read([])?.state.wave??0,screen:!$('ovenReturn').hidden,focus:document.activeElement.id,
  asked:!$('ovenReturn').hidden&&($('warmReplace')?!$('warmReplace').hidden:$('warmNew').textContent.includes('Replace')),
  running:CK.G()?.horde?.wave||0});
 const open=()=>$('tQuick').click()||$('quickHorde').click();
 CK.freeze(true);CK.toMenu();open();
 const s=CK.G().horde;
 Object.assign(s,{wave:5,phase:'attack',hens:[],pending:0,boss:null,wood:14});s.oven.hp=16;
 CK.adv(1);CK.toMenu();open();CK.freeze(false);await wait();
 slots.push(pad(0),pad(1));await wait();
 $('warmNew').focus();
 window.spares={slots,read,wait,press,tap,remove,pad};
 return read();
}
async function double({read,wait,press}){
 press(0,0,true);press(1,0,true);await wait();
 const held=read();press(0,0,false);press(1,0,false);await wait();
 return {held,after:read()};
}
module.exports=async({run,send,snap,errors})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 const call=fn=>run('('+fn+')(window.spares)');
 const initial=await call(setup);
 assert.equal(initial.wave,6);
 const simultaneous=await call(double);
 console.log('two controllers',JSON.stringify(simultaneous));
 await snap('joint');
 if(process.argv.includes('--record-only'))return;
 assert.equal(simultaneous.held.wave,6);assert.ok(simultaneous.after.asked);
 const steps=await call(async({slots,read,wait,press,tap,remove,pad})=>{
  const out={};await tap(0,15);out.choose=read();
  dispatchEvent(new Event('blur'));await wait();dispatchEvent(new Event('focus'));await wait();
  out.blur=read();
  await tap(0,0);await tap(0,15);out.reopen=read();
  await remove(1);out.lost=read();
  await tap(0,0);await tap(0,15);
  slots[1]=pad(1);press(1,0,true);await wait(6);out.reconnected=read();
  press(1,0,false);await wait();await tap(1,1);out.back=read();
  document.getElementById('warmNew').click();document.getElementById('warmNew').click();
  out.doubleClick=read();
  return out;
 });
 console.log('keep',JSON.stringify(steps));
 assert.equal(steps.choose.focus,'warmReplace');assert.equal(steps.reopen.focus,'warmReplace');
 for(const step of Object.values(steps))assert.equal(step.wave,6);
 for(const key of ['blur','lost','back','doubleClick'])assert.ok(steps[key].screen&&!steps[key].asked,key);
 assert.ok(steps.reconnected.asked&&steps.reconnected.focus==='warmReplace');
 await run('document.getElementById("warmNew").click();0');
 for(const [width,height] of [[1280,720],[960,540],[640,360],[390,844],[1920,1080]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await run('spares.wait(4)');
  const fit=await run(`(()=>{
   const box=document.getElementById('ovenReturn'),button=document.getElementById('warmReplace'),r=button.getBoundingClientRect();
   return [box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight,button.scrollWidth-button.clientWidth,r.bottom<=innerHeight];
  })()`);
  console.log(width,fit);
  assert.deepEqual(fit,[0,0,0,true]);
  if(width===640||width===390)await snap('keep-'+width);
 }
 const final=await call(async({tap,read})=>{
  await tap(1,15);const chosen=read();await tap(1,0);
  return {chosen,after:read()};
 });
 console.log('new',JSON.stringify(final));
 assert.equal(final.chosen.focus,'warmReplace');
 assert.equal(final.after.running,1);assert.equal(final.after.wave,0);
 const joined=await call(async({press,wait})=>{
  CK.toMenu();document.getElementById('tFriends').click();document.getElementById('friendsHorde').click();await wait();
  for(const on of [true,false]){press(0,0,on);press(1,0,on);await wait();}
  const devices=CK.partySeats().filter(Boolean).map(s=>s.idx);
  document.getElementById('partyHorde').focus();
  for(const on of [true,false]){press(0,0,on);press(1,0,on);await wait();}
  return {devices,players:CK.G().ents.filter(p=>p.human).length,oven:CK.G().horde?.wave};
 });
 console.log('joined',joined);assert.deepEqual(joined,{devices:[0,1],players:2,oven:1});
 assert.deepEqual(errors,[]);
};
