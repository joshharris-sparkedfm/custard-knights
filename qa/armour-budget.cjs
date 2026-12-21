'use strict';
const assert=require('node:assert/strict');
// Compare the same posed models at the game's world scale. Read pixels
// only once after a batch so the browser doesn't switch the destination
// to a CPU backing store in response to repeated pixel reads.
function setup(){
 CK.toMenu();CK.setSeats(null);
 CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});CK.freeze(true);
 const g=CK.G(),[a,b,...bots]=g.ents;
 g.clock=3;g.banner=null;g.shake=0;g.hitstop=0;
 for(const e of bots)e.dead=true;
 for(const [i,e] of [a,b].entries()){
  Object.assign(e,{x:506+i*233,y:443,face:i?Math.PI:0,vx:0,vy:0,inv:0,protect:0,hitLock:0,flash:0,
   kit:{...a.kit,metal:i?'dark':'steel',plume:i?'brush':'feather',helm:i?'riceGuard':'great'},
   hp:3,fx:{},blade:'steel',cape:'plain',emblem:'star',house:i?'rice':'custardia'});
 }
 const rig=CKArmour;
 function cell(e){
  let box;
  if(!rig.draw({drawImage(sheet,x,y,w,h,dx,dy,dw,dh){box={x,y,w,h,dx,dy,dw,dh};}},e,22,false))throw Error('missing rig '+e.id);
  return box;
 }
 window.armourPose=kind=>{
  for(const e of [a,b]){
   e.swing=0;e.charge=0;e.cutStep=0;e.fx={};e.wpn=null;e.blocking=kind==='guard';
   if(kind==='thrust'){e.swingKind='stab';e.swingDur=.18;e.swing=.09;}
   if(kind==='bow'){e.wpn={kind:'crossbow',lvl:1,ammo:4};}
   if(kind==='ride')e.fx.steve=3;
  }
  CK.draw();return [cell(a),cell(b)];
 };
 window.measureArmour=(count,seats,mount,cycles)=>{
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
  const c=canvas.getContext('2d'),actors=Array.from({length:count},(_,i)=>({
   ...(i%2?b:a),id:i,human:i<seats?i+1:0,x:64+i%10*121,y:66+Math.floor(i/10)*66,
   swing:0,fx:{},wpn:null,guard:1.5,netId:null,factionSpriteCache:count>8,
   vx:i<seats?123:0,vy:0,face:i%2?Math.PI:0
  }));
  const options={mounted:()=>mount,winner:()=>false,beat:CK.combatBeat,scene:'ctf',world:{width:1280,height:720}};
  const times=[],boxes=[];
  let triangles=0,reuses=0;
  let start;
  for(let k=-4;k<cycles;k++){
   if(k===0){start=performance.now();triangles=rig.stats().cpu?.triangles||0;reuses=rig.stats().reuses;}
   const t=performance.now();
   for(const e of actors)if(e.human){
    e.walk=k*.4;e.face=.18*Math.sin(k*.5);
    e.swingKind='stab';e.swingDur=.18;e.swing=k%2?.09:0;
   }
   if(!rig.prepare(actors,10+k/60,false,options))throw Error('prepare');
   c.clearRect(0,0,1280,720);
   for(const e of actors){
    c.save();c.translate(e.x,e.y);
    if(!rig.draw(c,e,22,false))throw Error('missing model');
    c.restore();
   }
   if(k===cycles-1)c.getImageData(55,48,2,2);
   if(k>=0)times.push(performance.now()-t);
  }
  const batchMs=+((performance.now()-start)/cycles).toFixed(2);
  for(const e of actors){
   const r=cell(e);
   if(r.x<0||r.y<0||r.x+r.w>1536||r.y+r.h>1440||r.w!==r.h)throw Error('bounds');
   for(const o of boxes)if(r.x<o.x+o.w&&o.x<r.x+r.w&&r.y<o.y+o.h&&o.y<r.y+r.h)throw Error('collision');
   boxes.push(r);
  }
  const stats=rig.stats(),ms=times.sort((x,y)=>x-y);
  return {count,seats,mount,cycles,batchMs,renderer:stats.renderer,player:boxes[0].w,other:boxes.at(-1).w,
   median:+ms[Math.floor(cycles/2)].toFixed(2),p90:+ms[Math.floor(cycles*.9)].toFixed(2),
   triangles:Math.round(((stats.cpu?.triangles||0)-triangles)/cycles),reuses:stats.reuses-reuses};
 };
 return true;
}
module.exports=async({OUT,run,snap,errors,sleep,software})=>{
 const rows=[],poses={},record=process.argv.includes('--record-only');
 await run('('+setup+')()');await sleep(250);
 for(const name of ['guard','thrust','bow','ride']){
  poses[name]=await run('armourPose("'+name+'")');
  await snap(name);
 }
 for(const [total,human,ride,n] of [[2,2,'',26],[8,1,'',24],[8,4,'',20],[20,1,'pony',14],[56,1,'pony',8],[100,1,'',8]]){
  const r=await run('measureArmour('+[total,human,JSON.stringify(ride),n].join(',')+')');
  console.log(JSON.stringify(r));rows.push(r);
 }
 require('node:fs').writeFileSync(require('node:path').join(OUT,'budget.json'),JSON.stringify({poses,rows}));
 assert.deepEqual(errors,[]);
 if(record)return;
 for(const r of rows){
  assert.equal(r.renderer,software?'fallback':'webgl2');
  if(r.count<=20)assert.ok(r.player>(software?100:182));
  if(software&&r.count>=56)assert.ok(r.reuses>0);
 }
 for(const cells of Object.values(poses))for(const p of cells)assert.ok(p.w>(software?100:182));
};
