'use strict';
// Between the lip of a pit and the knock-out there are seven tenths of a second in which a knight still moves.
// Anything that shoves it in that time used to carry it clean off the floor, where it stayed until it came back.
// Found by Codex's long runs on 24th December 2026: Frosty Keep, Flag Frenzy, seed 9389103, knight 5.
const {test}=require('node:test'),assert=require('node:assert/strict'),sim=require('./arena-sim.cjs');
let arena=null;
function round(seed=9389103){
 const a=arena??=sim.open();
 Object.assign(a.cfg,{players:1,mode:'flags',map:'frost',arenaSize:'classic',bots:'full',diff:'easy',length:90});
 a.random(sim.seeded(seed));a.newGame(false);a.initArenaChaos();
 const G=a.G;return {a,G,floor:{left:0,top:a.OY,right:G.grid[0].length*a.T,low:a.OY+G.grid.length*a.T}};
}
const onFloor=(k,f)=>k.x>f.left&&k.x<f.right&&k.y>f.top&&k.y<f.low;
// A whole fall from here with this shove. Says how long it took and where the knight was at the end of it.
function fall(at,push,by=null){
 const {a,G,floor}=round(),k=G.ents[5];
 Object.assign(k,{x:at[0],y:at[1],vx:push[0],vy:push[1],falling:.7,dead:false,lastHit:by===null?null:{by:G.ents[by],t:G.clock}});
 let frames=0;
 for(;frames<90&&!k.dead;frames++){a.update(1/60);assert.ok(onFloor(k,floor),'off the floor at '+Math.round(k.x)+','+Math.round(k.y)+' after '+(frames+1)+' frames')}
 return {k,G,floor,frames};
}

test('the tick Codex recorded: a knight shoved while falling near the bottom edge stays on the floor',()=>{
 const {a,G,floor}=round(),k=G.ents[5];
 Object.assign(k,{x:618,y:793,vx:248,vy:438,falling:.38,dead:false});
 a.update(1/60);
 assert.ok(k.y<floor.low,'the knight left the floor while falling, at y='+k.y);
 assert.ok(Math.abs(k.x-(618+248/60))<1e-9,'and still slid along it as far as before');
});

test('a fall at any edge, shoved outward as hard as anything shoves, ends on the floor, on time, and to the right person',()=>{
 const {floor}=round(),midX=(floor.left+floor.right)/2,midY=(floor.top+floor.low)/2;
 const plain=fall([midX,midY],[0,0]);
 assert.ok(plain.frames===42||plain.frames===43,'a fall is seven tenths of a second: '+plain.frames+' frames');
 const edges=[[[midX,floor.low-6],[120,900]],[[midX,floor.top+6],[-120,-900]],[[floor.left+6,midY],[-900,120]],[[floor.right-6,midY],[900,-120]],[[floor.right-6,floor.low-6],[900,900]]];
 for(const [at,push] of edges){
  const {k,G,frames}=fall(at,push,2);
  assert.equal(frames,plain.frames,'the fall takes as long as it always did');
  assert.ok(k.dead&&k.falling===0);
  assert.equal(k.lastKO.src,'pit');assert.equal(k.lastKO.by,G.ents[2].name,'whoever knocked it in gets the credit');
 }
});

test('a fall in the open drifts exactly as it did: nothing is held back that had room to move',()=>{
 const {floor}=round(),x=(floor.left+floor.right)/2,y=(floor.top+floor.low)/2,{k,frames}=fall([x,y],[60,-45]);
 assert.ok(Math.abs(k.x-(x+60*frames/60))<1e-6&&Math.abs(k.y-(y-45*frames/60))<1e-6,'ended at '+k.x+','+k.y);
});
