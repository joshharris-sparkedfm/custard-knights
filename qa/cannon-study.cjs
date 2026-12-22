'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function play({test='bank',lvl=1,device='keys',stop=102,size='classic'}){
 CK.toMenu();CK.setSeats(null);
 const pad={index:0,id:'sample',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const controller=device==='pad',guest=device==='guest';
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>controller?[pad]:[]});
 CK.pollPads();CK.begin({mode:'ffa',map:['crate','hedge'].includes(test)?'courtyard':'roof',humans:2,chaosSpeed:'simple',arenaSize:size});
 CK.setSeats([controller?{dev:'pad',idx:0}:{dev:'kb1'},{dev:'kb2'}]);CK.freeze(false);
 const g=CK.G(),[a,b,...bots]=g.ents,net=CK.NET,t=g.arenaSize==='roomier'?44:40;
 Object.assign(g,{clock:3,countdown:0,pickups:[],hitstop:0,banner:null,tips:[],floaters:[],proj:[]});
 for(const e of bots)Object.assign(e,{dead:true,respawn:50});
 for(const e of [a,b])Object.assign(e,{vx:0,vy:0,hitLock:0,inv:0,protect:0,stun:0,atkCd:0,wpn:null,fx:{},hp:3});
 // The rooftop pillar blocks the direct route. Aim at the stone above it.
 const wall=10.5*t,edge=80+7*t,gap=4.25*t;
 let dx=1,dy=-1;
 Object.assign(a,{x:wall-gap,y:edge+gap,wpn:{kind:'cannon',lvl,ammo:4}});
 Object.assign(b,{x:wall+gap,y:edge+gap,face:test==='parry'?Math.PI:-Math.PI*.75});
 if(test==='direct')dy=0;
 if(test==='square'){a.x=wall;dx=0;}
 if(test==='crate'){a.x=8.5*t-gap;a.y=80+5*t+gap;}
 if(test==='hedge'){a.x=12.5*t-gap;a.y=80+7*t+gap;}
 a.face=Math.atan2(dy,dx);
 const peer={peer:'shooter',open:true,send(){}};
 if(guest){net.role='host';net.conns.set(peer.peer,peer);a.netId=peer.peer;delete net.latch[peer.peer];net.fxq=[];}
 const path=[];
 let speed,returned,skip=-1,end=-1,guarded=false,impacts=0,peak=0;
 for(let i=0;i<stop;i++){
  if(guest){
   const cmd={t:'in',roundId:g.roundId,seq:i+1,i:[0,0,+(i===0),0,0,1,0,a.face],guardPress:0};
   CK.hostRecv(peer,cmd);CK.hostRecv(peer,cmd);
  }else if(controller){
   pad.axes[2]=dx;pad.axes[3]=dy;
   Object.assign(pad.buttons[0],{pressed:!i,value:+!i});CK.pollPads();
  }else Object.assign(CK.keys,{KeyW:!i&&dy<0,KeyD:!i&&dx>0,KeyF:!i});
  const p=g.proj[0];
  if(test==='block'||test==='parry'){
   if(p&&(test==='block'||Math.hypot(b.x-p.x,b.y-p.y)<72))guarded=true;
   CK.keys.KeyL=guarded;
  }
  CK.adv(1);
  const q=g.proj[0];
  if(q){
   if(i%5===0)path.push([i,Math.round(q.x),Math.round(q.y)]);
   if(q.banked&&skip<0){skip=i;speed=Math.round(Math.hypot(q.vx,q.vy));}
   if(q.owner===b){impacts++;returned=[Math.round(q.vx),Math.round(q.vy)];}
  }else if(end<0)end=i;
  peak=Math.max(peak,g.parts.filter(p=>p.kind==='skipCustard').length);
 }
 const sounds=guest?net.fxq.filter(q=>q[0]==='sfx').map(q=>q[1][0]):[];
 if(guest){net.conns.delete(peer.peer);net.role=null;delete net.inputs[peer.peer];delete net.latch[peer.peer];a.netId=null;}
 for(const key of ['KeyL','KeyW','KeyD','KeyF'])CK.keys[key]=false;
 CK.freeze(true);CK.draw();
 return {test,size:g.arenaSize,device,lvl,skip,speed,end,peak,shooter:a.hp,hp:b.hp,slip:b.slip,ammo:a.wpn?.ammo,shots:g.stats.shots.h,hits:g.stats.shotHits.h,blocks:g.stats.blocks,crate:g.crateHp[136],sounds,impacts,returned,path};
}
// Place one diagonal and one head-on shot three pixels before each exposed
// face. Take a single real simulation tick and inspect the original shots.
function materials(map,arenaSize){
 CK.toMenu();CK.setSeats(null);
 CK.begin({mode:'ffa',map,humans:1,arenaSize,chaosSpeed:'simple'});
 CK.freeze(false);
 const g=CK.G(),tile=arenaSize==='roomier'?44:40,grid=g.grid;
 g.countdown=0;g.hitstop=0;g.proj=[];g.clock=3;
 for(const e of g.ents)e.inv=e.protect=2;
 const batch=[];
 for(let r=0;r<grid.length;r++)for(let c=0;c<grid[r].length;c++){
  const material=grid[r][c];
  if(!'#wh'.includes(material))continue;
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const next=grid[r-v]?.[c-u];
   if(!next||'#whx'.includes(next))continue;
   for(const diagonal of [true,false]){
    const vx=(u-(diagonal?v:0))*(diagonal?560/Math.SQRT2:560);
    const vy=(v+(diagonal?u:0))*(diagonal?560/Math.SQRT2:560);
    const x=(c+.5-u*.5)*tile-u*3,y=80+(r+.5-v*.5)*tile-v*3;
    const shot={k:'blob',owner:g.ents[0],life:1,x,y,r:16,lvl:1,vx,vy};
    batch.push({shot,material,c,r,u,v,diagonal});g.proj.push(shot);
   }
  }
 }
 CK.adv(1);CK.freeze(true);
 const bad=batch.filter(({shot,material,diagonal,u,v})=>{
  const turn=diagonal&&material==='#';
  return !!shot.banked!==turn||g.proj.includes(shot)!==turn||turn&&(shot.vx*u+shot.vy*v>=0||Math.round(Math.hypot(shot.vx,shot.vy))!==448);
 });
 return {map:g.mapKey,size:g.arenaSize,count:batch.length,turns:g.proj.length,bad:bad.length};
}
module.exports=async({run,snap,OUT,errors})=>{
 const rows=[],go=o=>run('('+play+')('+JSON.stringify(o)+')');
 for(const stop of [18,25,33,44,53,60]){
  await go({stop});await snap('bank'+stop);
 }
 for(const size of ['classic','roomier'])for(const device of ['keys','pad','guest']){
  for(const test of ['bank','square','crate','hedge','direct','parry','block']){
   for(const lvl of test==='bank'?[1,2,3]:[1]){
    const row=await go({test,lvl,size,device});rows.push(row);
   }
  }
 }
 const faces=[];
 if(!process.argv.includes('--record-only')){
  for(const size of ['classic','roomier'])for(const map of ['courtyard','roof','dungeon','factory','frost','bog']){
   const face=await run('('+materials+')('+JSON.stringify(map)+','+JSON.stringify(size)+')');
   assert.equal(face.map,map);assert.equal(face.size,size);faces.push(face);
  }
  fs.writeFileSync(path.join(OUT,'faces.json'),JSON.stringify(faces,null,2));
  console.log('Face checks',faces.reduce((n,r)=>n+r.count,0),'banks',faces.reduce((n,r)=>n+r.turns,0));
  assert.deepEqual(faces.filter(r=>!r.turns||r.bad),[]);
 }
 fs.writeFileSync(path.join(OUT,'study.json'),JSON.stringify(rows,null,2));
 console.log('Trials',rows.length,JSON.stringify(rows[0]));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 for(const r of rows){
  const skip=['bank','parry','block'].includes(r.test),id=JSON.stringify(r);
  assert.equal(r.shots,1,id);assert.equal(r.ammo,3,id);
  assert.equal(r.peak,+skip,id);assert.equal(r.skip>=0,skip,id);
  if(skip)assert.equal(r.speed,448,id);
  assert.equal(r.hp,r.test==='bank'?2:3,id);
  assert.equal(r.hits,+['bank','parry'].includes(r.test),id);
  assert.equal(r.shooter,r.test==='parry'?2:3,id);
  if(r.test==='crate')assert.equal(r.crate,1,id);
  if(['parry','block'].includes(r.test)){
   assert.ok(r.impacts&&r.blocks===1&&r.end>r.skip,id);
   assert.deepEqual(r.returned,r.test==='parry'?[-448,0]:[-317,-317],id);
  }
  if(r.device==='guest'){
   assert.equal(r.sounds.filter(k=>k==='skipCustard').length,+skip,id);
   assert.equal(r.sounds.includes('parry'),r.test==='parry',id);
  }
 }
};
