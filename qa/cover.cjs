'use strict';
const assert=require('node:assert/strict');
// Stage the last moments of a committed attack. The two keyboard seats
// use the normal arena update, collision, timing, damage and render code.
function arrange(wave,reverse,fixture,late){
 CK.toMenu();CK.setSeats(null);
 document.getElementById('tFriends').click();document.getElementById('friendsHorde').click();
 CK.partyJoin({dev:'kb1'});CK.partyJoin({dev:'kb2'});
 document.getElementById('partyHorde').click();CK.freeze(true);
 const g=CK.G(),s=g.horde,[p1,p2]=g.ents.filter(e=>e.human),bots=g.ents.filter(e=>!e.human);
 if(!s||bots.length!==2||p1.human!==1||p2.human!==2)throw Error('Expected two keyboard defenders');
 for(const bot of bots)Object.assign(bot,{dead:true,respawn:50});
 s.wave=wave;s.time=.001;CK.adv(1);s.spawnIn=20;s.show=0;
 const b=s.boss,shield=reverse?p1:p2,mark=reverse?p2:p1,ram=wave===10;
 const anchor=fixture==='oven'?s.oven:fixture?s.sites[0]:null;
 const x=anchor?anchor.x+74:770,y=anchor?anchor.y:440;
 if(anchor)anchor.hp=anchor.max;
 const key=reverse?'KeyH':'KeyL';
 for(const e of [shield,mark])Object.assign(e,{x,y,face:0,vx:0,vy:0,stun:0,protect:0,inv:0,hitLock:0,guard:1.5,blocking:false,hp:3});
 Object.assign(b,{x:ram?x:x+8.4,y,face:Math.PI,special:5,state:ram?'walk':'rush',cd:0,timer:.4,rushed:[],chargeSeat:mark.human});
 if(ram){
  b.windTarget=anchor?(fixture==='oven'?'oven':'wall:0'):mark.id;b.windLeft=.055;b.peckWind=.86;
  Object.assign(shield,{x:x-(anchor?49:30),y:y+18});
  Object.assign(mark,{x:x-(anchor?156:67),y:y-(anchor?80:0)});
 }else{
  Object.assign(shield,{x:x-b.r-19,y:y+18});
  Object.assign(mark,{x:x-b.r-21,y:y-20});
 }
 if(late){shield.blocking=true;shield.blockAge=.35;}
 CK.draw();
 window.intercept=()=>{
  CK.freeze(false);CK.keys[key]=true;
  try{CK.adv(ram?4:1);}finally{CK.keys[key]=false;CK.freeze(true);}
  CK.draw();
  return {wave,reverse,fixture,late,hp:mark.hp,shield:shield.hp,wall:anchor?.hp,parries:g.stats.parries,
   stun:b.stun,riposte:shield.riposte,call:s.show>0?s.message:''};
 };
 return CKWatch.warning(g);
}
module.exports=async({run,errors,send,snap,sleep})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 const rows=[];
 for(const [wave,fixture] of [[5,''],[10,''],[15,''],[10,'wall'],[10,'oven']]){
  for(const [reverse,late] of [[false,false],[true,false],[false,true]]){
   await run('('+arrange+')('+[wave,reverse,JSON.stringify(fixture),late].join(',')+')');
   const shot=!reverse&&!late;
   if(shot){await sleep(180);await run('CK.draw();0');await snap('before'+wave+fixture);}
   const row=await run('intercept()');rows.push(row);console.log(JSON.stringify(row));
   if(shot){await sleep(100);await run('CK.draw();0');await snap('after'+wave+fixture);}
  }
 }
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 for(const r of rows){
  assert.equal(r.shield,3);
  assert.equal(r.parries,r.late?0:1);
  assert.equal(r.hp,r.late&&!r.fixture?1:3);
  if(r.fixture)assert.equal(r.wall,(r.fixture==='wall'?12:36)-(r.late?4:0));
  if(!r.late){
   assert.equal(r.stun,2);assert.equal(r.riposte,1.5);
   assert.ok(r.call.includes(r.reverse?'P1':'P2'));
  }
 }
};
