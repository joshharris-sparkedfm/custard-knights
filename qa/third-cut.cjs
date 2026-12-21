'use strict';
const assert=require('node:assert/strict');
function trial(){
 CK.toMenu();CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(true);
 const g=CK.G(),[a,...targets]=g.ents;
 const initial={x:550,y:405,vx:0,vy:0,face:0,inv:0,protect:0,hitLock:0,aiming:true,
  stun:0,atkCd:0,blocking:false,hp:3,flash:0,guard:1.5,blockAge:.4,fx:{}};
 g.clock=4;g.countdown=0;g.banner=null;
 function setup(kind='light',count=1,dt=.45){
  g.clock+=dt;g.parts=[];g.shake=0;
  Object.assign(a,initial,{fx:{}});
  targets.forEach((b,i)=>Object.assign(b,initial,{x:596,y:405-i*18,face:Math.PI,fx:{},dead:i>=count}));
  CK.startSwing(a,kind);
 }
 function hit(){
  a.swing=a.swingDur-.09;CK.doHit(a,.09);
  return targets.slice(0,3).map(b=>Math.round(Math.hypot(b.vx,b.vy)));
 }
 function land(...args){setup(...args);return hit()[0]}
 const sweep=land('light',3),wide=targets.slice(0,3).map(b=>Math.round(Math.hypot(b.vx,b.vy)));
 const afterWide=land(),late=land('light',1,1.3);
 function prime(){land('light',1,1.3);land()}
 prime();land('light',0);const miss=land();
 prime();setup();targets[0].blocking=true;const shield=hit()[0],afterShield=land();
 prime();setup();targets[0].blocking=true;targets[0].blockAge=.02;targets[0].ai.parryOk=true;hit();const parry=a.stun,afterParry=land();
 prime();setup();targets[0].fx.shield=1;const bubble=hit()[0],afterBubble=land();
 prime();land('heavy');const heavy=land();
 prime();setup('light',3);const role=CK.NET.role;CK.NET.role='host';CK.NET.fxq=[];
 const third=hit(),packet=CK.snapshot();CK.NET.role=role;
 const sounds=packet.fx.filter(f=>f[0]==='sfx'&&f[1][0]==='finish').length;
 a.cutStep=0;
 CK.applySnap({...packet,seq:20});
 const guest=a.cutStep||0,particles=g.parts.length;
 CK.applySnap({...packet,seq:20});CK.applySnap({...packet,seq:19});
 const replay=g.parts.length-particles;
 const fourth=land();
 prime();setup('light',3);a.riposte=1.5;
 const counter=hit().sort((a,b)=>a-b);
 prime();setup();g.banners=[];g.countdown=0;g.floaters=[];
 Object.assign(a,{face:0,x:525,y:410,vx:0,vy:0,say:null});
 Object.assign(targets[0],{x:604,y:410,name:"Rook",say:null,blocking:false});
 window.pose=el=>{g.parts=[];g.shake=0;a.swing=a.swingDur-el;CK.draw();return [a.x,a.y,a.cutStep||0]};
 window.fan=el=>{
  g.ents.forEach((b,i)=>Object.assign(b,{dead:false,x:244+i%4*198,y:346+Math.floor(i/4)*166,
   face:i*Math.PI/4,swingKind:'light',swingDur:.22,swing:.22-el,cutStep:3,vx:0,vy:0,
   blocking:false,stun:0,inv:0,protect:0,flash:0,fx:{},name:'',say:null}));
  CK.draw();return 1;
 };
 return {sweep,wide,afterWide,late,miss,shield,afterShield,parry,afterParry,bubble,afterBubble,heavy,third,sounds,guest,replay,fourth,counter};
}
module.exports=async({run,errors,send,snap,sleep})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 const row=await run('('+trial+')()');
 console.log(JSON.stringify(row));await sleep(420);
 for(const [name,el] of Object.entries({wind:.056,impact:.105,out:.166})){
  await run('pose('+el+')');await sleep(90);await run('pose('+el+')');await snap(name);
 }
 for(const [name,el] of Object.entries({lift:.059,slice:.12,rest:.165})){
  await run('fan('+el+')');await sleep(100);await run('fan('+el+')');await snap(name);
 }
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.deepEqual(row,{sweep:420,wide:[420,420,420],afterWide:420,late:420,miss:420,shield:100,afterShield:420,
  parry:.5,afterParry:420,bubble:420,afterBubble:420,heavy:420,third:[700,700,700],sounds:1,guest:3,replay:0,fourth:420,counter:[700,700,1050]});
};
