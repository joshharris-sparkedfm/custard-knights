'use strict';
const assert=require('node:assert/strict');
function play({test,device='keyboard',lvl=1,stop=80}){
 CK.toMenu();CK.setSeats(null);
 const pad={index:0,id:'sample',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const controller=device==='pad';
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>controller?[pad]:[]});
 CK.pollPads();CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});
 CK.setSeats([controller?{dev:'pad',idx:0}:{dev:'kb1'},{dev:'kb2'}]);CK.freeze(false);
 const g=CK.G(),[a,b,...bots]=g.ents,net=CK.NET;
 g.clock=3;g.countdown=0;g.pickups=[];g.hitstop=0;g.banner=null;g.tips=[];g.floaters=[];
 for(const e of bots)Object.assign(e,{dead:true,respawn:50});
 for(const e of [a,b])Object.assign(e,{x:test==='wall'?297:225,y:426,face:0,vx:0,vy:0,hitLock:0,inv:0,protect:0,stun:0,atkCd:0,wpn:null,fx:{},hp:3});
 b.x=915;b.face=Math.PI;
 a.wpn={kind:'croissant',ammo:test==='last'?1:3,lvl};
 const peer={peer:'runner',open:true,send:()=>{}},remote=device==='guest';
 if(remote){net.role='host';net.conns.set(peer.peer,peer);a.netId=peer.peer;delete net.latch[peer.peer];net.fxq=[];}
 let turned=-1,guardAt=-1,done=-1,cd=null,guardAge=null,dist=0,ds=0,oldGuard=false,raises=0,feedback=[],before=0;
 const idle=test==='still',reflected=test==='reflect',runner=reflected?b:a;
 if(reflected)b.x=438;
 for(let i=0;i<stop;i++){
  const shot=g.proj[0],d=shot?Math.hypot(shot.x-runner.x,shot.y-runner.y):999;
  if(shot?.returning&&turned===-1){turned=i-1;dist=Math.round(d);}
  if(shot?.returning&&d<80&&guardAt===-1)guardAt=i;
  const atk=i===0||test==='held'&&i<70;
  const dash=!idle&&!reflected&&(i===10||done>=0&&i===done+3);
  const guardStart={early:21,stun:21,buffer:9,edge:29,outside:28,late:37}[test];
  const guard=reflected||test==='open'?false:guardStart!==undefined?i>=guardStart:guardAt>=0&&done<0;
  if(reflected){
   CK.keys.KeyL=i<31||guardAt>=0&&done<0;
   CK.keys.KeyK=i===34||done>=0&&i===done+3;
  }
  if(test==='stun'&&i===28)a.stun=.083;
  if(test==='out'&&i===30)Object.assign(a,{dead:true,respawn:40});
  if(test==='double'&&i===33)g.proj.push({...shot});
  if(test==='swap'&&i===23)a.wpn={kind:'crossbow',ammo:2,lvl:1};
  if(test==='back'&&i>22)a.face=Math.PI;
  const exit=dash&&done>=0?-1:0;
  if(remote){
   if(dash)ds++;
   if(guard&&!oldGuard)raises++;
   oldGuard=guard;
   const cmd={t:'in',roundId:g.roundId,seq:i+1,i:[exit,0,+atk,+dash,+guard,1,ds,exit?Math.PI:a.face],guardPress:raises};
   CK.hostRecv(peer,cmd);CK.hostRecv(peer,cmd);
  }else if(controller){
   pad.axes[0]=exit;
   [atk,dash,guard].forEach((pressed,k)=>Object.assign(pad.buttons[k],{pressed,value:+pressed}));
   CK.pollPads();
  }else Object.assign(CK.keys,{KeyA:!!exit,KeyF:atk,KeyG:dash,KeyH:guard});
  if(shot)before=runner.dashCd;
  CK.adv(1);
  if(shot&&shot.life<=0&&done<0){
   done=i;cd=runner.dashCd;guardAge=runner.blockAge;
   feedback=g.floaters.map(f=>f.text);
  }
 }
 const sounds=remote?net.fxq.filter(q=>q[0]==='sfx').map(q=>q[1][0]):[];
 if(remote){net.conns.delete(peer.peer);net.role=null;delete net.inputs[peer.peer];delete net.latch[peer.peer];a.netId=null;}
 CK.keys.KeyA=CK.keys.KeyF=CK.keys.KeyG=CK.keys.KeyH=CK.keys.KeyL=CK.keys.KeyK=false;
 CK.freeze(true);CK.draw();
 return {device,test,lvl,turned,dist,guardAt,done,guardAge,cd,before,feedback,sounds,catcher:g.floaters.find(f=>f.text==='DASH RESET')?.itemId,dashes:g.stats.dashes,shots:g.stats.shots.h,ammo:a.wpn?.ammo??0,hp:b.hp,x:Math.round(a.x),riposte:a.riposte};
}
module.exports=async({run,snap,errors})=>{
 const trial=async opt=>{
  const row=await run('('+play+')('+JSON.stringify(opt)+')');
  console.log(JSON.stringify(row));
  if(opt.stop||process.argv.includes('--record-only'))return;
  const reset=['good','last','swap','held','double','reflect','edge'].includes(row.test);
  assert.equal(row.shots,1);
  assert.equal(row.ammo,row.test==='last'?0:2);
  assert.equal(row.riposte,0);
  assert.equal(row.dashes,reset?2:row.test==='still'?0:1);
  assert.equal(row.feedback.includes('DASH RESET'),reset);
  if(reset){
   assert.equal(row.catcher,row.test==='reflect'?1:0);
   assert.equal(row.cd,0);
   assert(row.before>.4&&row.guardAge<.12);
   if(row.test!=='reflect')assert(Math.abs(row.x-225)<4);
  }
  if(row.device==='guest')assert.deepEqual(row.sounds.filter(x=>x==='catchCrust'),['catchCrust']);
  if(row.test==='wall')assert.equal(row.turned,-1);
  if(row.test==='still')assert(row.cd<0);
 };
 for(const test of ['still','good','early','back','open','swap','last','held','wall','out','buffer','reflect','stun','edge','outside','late'])await trial({test,lvl:test==='wall'?3:1});
 for(const lvl of [2,3])await trial({test:'good',lvl});
 for(const device of ['guest','pad'])await trial({test:'good',device});
 await trial({test:'double',device:'guest'});
 for(const stop of [30,40,55]){
  await trial({test:'good',stop});await snap('tick'+stop);
 }
 assert.deepEqual(errors,[]);
};
