'use strict';
// All pads are local fixtures. Use the normal frame loop, including the
// first frame after a new index appears or the browser loses a poll.
const assert=require('node:assert/strict');
async function prepare(){
 const $=id=>document.getElementById(id);
 const pad=(index,id='spare')=>({index,id,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
 const slots=[];
 let denied=false;
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
  if(denied)throw new DOMException('Pad read interrupted','SecurityError');
  return slots;
 }});
 const wait=async(n=3)=>{while(n-->0)await new Promise(requestAnimationFrame);};
 const press=(i,b,on)=>Object.assign(slots[i].buttons[b],{pressed:on,value:+on});
 const tap=async(i,b)=>{press(i,b,true);await wait();press(i,b,false);await wait();};
 const read=()=>({pause:!$('pause').hidden,focus:document.activeElement.id,clock:CK.G().clock,
  wave:CK.G().horde?.wave||0,menu:!$('menu').hidden,options:!$('settings').hidden});
 CK.toMenu();await wait();
 window.pauseTest={$,wait,slots,pad,press,tap,read,deny:v=>denied=v};
}
async function enter({$,slots,pad,press,wait,deny,read},spec){
 const [mode,action,key]=spec;
 slots.length=0;CK.setSeats(null);CK.toMenu();await wait();
 if(mode==='watch'){
  $('tQuick').click();$('quickHorde').click();
  if(!$('ovenReturn').hidden)$('warmResume').click();
 }else if(mode==='practice'){
  $('tHowto').click();$('bombStart').click();
 }else{
  CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(false);
 }
 // Pin the keyboard so a resumed match cannot adopt the spare
 // and carry its missing seat over to the next trial.
 if(mode!=='practice')CK.setSeats([{dev:'kb1'}]);
 await wait();CK.setPause(true);await wait();
 if(action==='quit')$('quitBtn').focus();
 if(action==='retry')$('practicePauseRetry').focus();
 if(action==='options'){$('matchOptions').click();await wait();}
 if(['lost','swap','gap'].includes(action)){
  slots[0]=pad(0);await wait();
  if(action==='lost'){slots[0]=null;await wait();}
  if(action==='gap'){deny(true);await wait(2);deny(false);}
 }
 const start=read();
 slots[0]=pad(0,action==='swap'?'replacement':'spare');
 press(0,key,true);await wait(5);
 const held=read();
 press(0,key,false);await wait();
 const released=read();
 return {spec,start,held,released};
}
async function crew({$,slots,pad,wait,press,tap,read}){
 CK.toMenu();CK.toMenu();CK.setSeats(null);
 slots[0]=pad(0,'red');slots[1]=pad(1,'green');await wait();
 $('tFriends').click();$('friendsHorde').click();await wait();
 for(const on of [true,false]){press(0,0,on);press(1,0,on);await wait();}
 const joins=CK.partySeats().filter(Boolean).map(p=>p.idx);
 $('partyHorde').click();if(!$('ovenReturn').hidden)$('warmResume').click();await wait();
 const timer=CK.G().clock;
 // Drop the second player's controller and immediately replace it with
 // a different model at the same index. Its wake press must not reclaim.
 slots[1]=pad(1,'blue');press(1,0,true);await wait();
 const lost=CK.deviceRecovery(),frozen=read();
 press(1,0,false);await wait();const idle=CK.deviceRecovery();
 await tap(1,0);const claimed=CK.deviceRecovery(),back=read();
 // One directional press with Confirm must never choose Quit.
 $('resumeBtn').focus();
 for(const on of [true,false]){press(0,15,on);press(0,0,on);await wait();}
 const selection=read();
 $('resumeBtn').focus();await tap(1,0);
 const resumed=read();
 for(const i of [0,1])press(i,2,true);
 await wait();
 const shields=CK.G().ents.filter(e=>e.human).map(e=>e.blocking);
 for(const i of [0,1])press(i,2,false);
 return {joins,timer,lost, idle,claimed,frozen,back,selection,resumed,shields};
}
module.exports=async({run,send,snap,errors})=>{
 const record=process.argv.includes('--record-only');
 const call=(fn,spec)=>run('('+fn+')(window.pauseTest,'+JSON.stringify(spec)+')');
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await call(prepare);
 const cases=[['watch','fresh',0],['watch','fresh',9],['watch','fresh',1],['watch','quit',0],
  ['watch','swap',0],['watch','lost',9],['watch','gap',0],['watch','options',1],['watch','fresh',15],
  ['arena','fresh',0],['arena','lost',9],['arena','gap',1],['practice','retry',0]];
 let changed=0;
 for(const spec of cases){
  const {start,held,released}=await call(enter,spec);
  assert(start.pause||start.options,JSON.stringify({spec,start}));
  if(spec[0]==='watch')assert.equal(start.wave,1);
  const match=JSON.stringify(start)===JSON.stringify(held)&&JSON.stringify(start)===JSON.stringify(released);
  console.log(spec.join('/'),match?'held':JSON.stringify({start,held,released}));
  if(!match)changed++;
  if(spec[1]==='quit'&&!process.argv.includes('--no-stills'))await snap('quit');
  if(record)continue;
  assert(start.pause||start.options,JSON.stringify(start));
  assert.deepEqual(held,start);assert.deepEqual(released,start);
  const after=await call(async({tap,read,$,wait})=>{
   if(!$('settings').hidden){await tap(0,1);await wait();}
   $('resumeBtn').focus();await tap(0,0);return read();
  });
  assert(!after.pause&&!after.menu&&after.clock>start.clock,JSON.stringify({spec,start,after}));
 }
 console.log('Unexpected changes',changed,'of',cases.length);
 if(!record){
  const c=await call(crew);
  console.log('Two controllers',JSON.stringify(c));
  assert.deepEqual(c.joins,[0,1]);
  assert(c.lost.paused&&c.idle.paused&&c.claimed.paused);
  assert.equal(c.lost.missing.length,1);assert.equal(c.idle.missing.length,1);assert.deepEqual(c.claimed.missing,[]);
  assert.equal(c.frozen.clock,c.back.clock);assert.equal(c.back.clock,c.selection.clock);
  assert.equal(c.selection.focus,'quitBtn');assert(c.selection.pause&&c.resumed.clock>c.back.clock&&c.resumed.wave===1);
  assert.deepEqual(c.shields,[true,true]);
 }
 assert.deepEqual(errors,[]);
};
