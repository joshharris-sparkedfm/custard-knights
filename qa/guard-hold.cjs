'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function trial({mode,device,variant='bash',stop=136,role='vanguard',size=50,battle='siege'}){
 const field=mode==='field',watch=mode==='watch',pad=device.includes('pad'),remap=device.includes('custom'),guest=device==='guest';
 const seat={index:0,id:'sample',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const keys=remap?['KeyQ','KeyR']:['KeyF','KeyH'],buttons=remap?[3,1]:[0,2];
 const blade=CKControls.swordInput(),binds=CKControls.battleBindings(CK.controls());
 let s,a;
 const net=CK.NET,peer={peer:'fixture',open:true,send(){}};
 if(field){
  s=CKMassBattle.create({mode:battle,teamSize:size,seed:174});
  a=s.players[0];
  for(const p of s.players)Object.assign(p,{bot:false,humanId:p.id,alive:false,respawn:99});
  Object.assign(a,{alive:true,role,x:1000,y:900,angle:0,protection:0});
 }else{
  CK.toMenu();CK.setSeats(null);
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pad?[seat]:[]});
  CK.pollPads();
  if(watch){CK.cfg.players=1;CK.start(true);}
  else CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});
  CK.setSeats([pad?{dev:'pad',idx:0}:{dev:'kb1'}]);CK.freeze(false);
  s=CK.G();a=s.ents[0];
  for(const bot of s.ents.slice(1))Object.assign(bot,{dead:true,respawn:99});
  s.countdown=0;s.clock=3;s.banner=null;s.hitstop=0;s.pickups=[];s.tips=[];
  if(watch){s.horde.time=.001;CK.adv(1);s.horde.show=0;s.horde.spawnIn=10;}
  Object.assign(a,{x:375,y:426,vx:0,vy:0,face:0,inv:0,protect:0,stun:0,attackCd:0,wpn:null});
  if(guest){net.role='host';net.conns.set(peer.peer,peer);a.netId=peer.peer;delete net.latch[peer.peer];}
 }
 if(variant==='cooldown')a.bashCd=.65;
 if(variant==='locked')a.guardLock=.24;
 if(variant==='lose')a.wpn={kind:'bow',ammo:4,lvl:1};
 const actions=[];
 let high=0,old=null,charged=false,shots=0;
 const delay=guest?5:0;
 for(let i=0;i<stop+delay;i++){
  const t=i-delay,attack=t>=5&&t<82||t===128;
  const guard=variant==='draw'?t>=54&&t<68:variant==='cancel'?t>=11&&t<16:t>=0&&t<20;
  if(variant==='swap'&&t===35)a.wpn={kind:'crossbow',lvl:1,ammo:4};
  if(variant==='lose'&&t===35)a.wpn=null;
  if(variant==='stun'&&t===14)a.stun=.24;
  const state={[keys[0]]:attack,[keys[1]]:guard};
  for(const [j,on] of [attack,guard].entries())Object.assign(seat.buttons[buttons[j]],{pressed:on,value:+on});
  if(field){
   const cmd=pad?CKControls.padInput(binds.pad,seat.buttons.map(p=>p.pressed)):CKControls.keyInput(binds.kb,state);
   const input=blade.sample({attack:cmd.atk,guard:cmd.block,aimX:1},s.elapsed,a);
   CKMassBattle.step(s,1/60,{[a.id]:input});
  }else{
   if(guest){
    if(t>=0){
     const packet={t:'in',roundId:s.roundId,seq:t+1,i:[0,0,+attack,0,+guard,t>=128?2:t>=5?1:0,0,0],guardPress:+(t>=(variant==='draw'?54:variant==='cancel'?11:0))};
     CK.hostRecv(peer,packet);CK.hostRecv(peer,packet);
    }
   }else if(pad)CK.pollPads();
   else Object.assign(CK.keys,state);
   CK.adv(1);shots=s.stats.shots.h;
  }
  const current=field?a.attack:a.strikeId;
  if(current&&current!==old){
   actions.push([t,field?current.kind:a.swingKind]);
   if(field?current.releaseCharge>=.35:a.heavyReach)charged=true;
   old=current;
  }
  high=Math.max(high,a.charge||0);
 }
 if(!field){
  if(guest){net.conns.delete(peer.peer);net.role=null;delete net.inputs[peer.peer];delete net.latch[peer.peer];a.netId=null;}
  for(const k of keys)CK.keys[k]=false;
  CK.freeze(true);CK.draw();
 }
 return {mode,device,variant,role,size,battle,actions,high,charged,shots,ammo:a.wpn?.ammo};
}
module.exports=async({OUT,errors,run,send,snap,sleep})=>{
 const rows=[],play=opts=>run('('+trial+')('+JSON.stringify(opts)+')');
 if(!process.argv.includes('--no-stills')){
  for(const [stop,name] of [[12,'bash'],[78,'held'],[91,'released']]){
   await play({mode:'quick',device:'keys',stop});await snap(name);
  }
 }
 async function matrix(devices){
  for(const mode of ['quick','watch','field'])for(const device of devices){
   if(device==='guest'&&mode!=='quick')continue;
   for(const variant of ['bash','locked','cooldown','stun','cancel','draw','swap','lose']){
    if(mode==='field'&&['swap','lose'].includes(variant))continue;
    rows.push(await play({mode,variant,device}));
   }
  }
 }
 await matrix(['keys','pad','guest']);
 for(const battle of ['brawl','ctf','siege'])for(const size of [4,20,50])for(const role of ['engineer','support','vanguard','ranger']){
  rows.push(await play({mode:'field',device:'keys',role,battle,size,variant:'stun'}));
 }
 await run("(()=>{const c=CK.controls();for(const k of ['kb1','solo']){c.keyboard[k].atk=['KeyQ'];c.keyboard[k].block=['KeyR'];}c.pads[0]={atk:[3],dash:[5],block:[1],shout:[0]};localStorage.setItem(CKControls.KEY,JSON.stringify(c));return true;})()");
 await send('Page.reload',{ignoreCache:true});await sleep(1400);
 await matrix(['custom-keys','custom-pad']);
 fs.writeFileSync(path.join(OUT,'guard.json'),JSON.stringify(rows,null,2));
 const failures=rows.filter(({variant,actions,high,shots,ammo,role,charged})=>{
  const opening={draw:'light',cancel:'light',cooldown:'',locked:''}[variant]??'bash';
  const expected=[opening,variant==='draw'?'heavy':'',variant==='swap'?'':role==='ranger'?'arrow':'light'].filter(Boolean);
  return actions.map(c=>c[1]).join()!==expected.join()||actions.some(([t])=>![5,82,128].includes(t))||
   (variant==='draw'?high<.35||!charged:high>0)|| (variant==='swap'?shots!==1||ammo!==3:shots>0);
 });
 console.log('trials',rows.length,'failed',failures.length,JSON.stringify(failures.slice(0,2)));
 assert.deepEqual(errors,[]);
 if(!process.argv.includes('--record-only'))assert.equal(failures.length,0);
};
