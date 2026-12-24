'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {schedule,checkPlayer,playArena,openArena,untilFinished}=require('../qa/long-runs.cjs');
test('the long run visits every distinct arena combination and every Front size and level',()=>{
 const {arena,front}=schedule();
 const keys=arena.map(({mode,map,size,diff,players})=>[mode,map,size,diff,players].join('/'));
 assert.equal(arena.length,8*6*2*4*4);
 assert.equal(new Set(keys).size,arena.length);
 assert.deepEqual(new Set(arena.map(r=>r.players)),new Set([1,2,3,4]));
 assert.equal(new Set(front.map(r=>[r.mode,r.size,r.level].join('/'))).size,3*3*4);
});
test('reject an invalid coordinate, an off-floor knight or a round without a whistle',()=>{
 const knight={x:140,y:160,vx:0,vy:0,hp:3,score:1};
 checkPlayer(knight,1280,80,800);
 for(const value of [NaN,Infinity,-Infinity])assert.throws(()=>checkPlayer({...knight,vx:value},1280,80,800),/finite/);
 for(const xy of [{x:-1},{x:1281},{y:79},{y:801}])assert.throws(()=>checkPlayer({...knight,...xy},1280,80,800),/floor/);
 let steps=0;
 assert.throws(()=>untilFinished(()=>false,()=>steps++,20),/never finished/);
 assert.equal(steps,20);
});
test('a short check exercises the actual whistle, geometry and each local seat',()=>{
 const game=openArena();
 for(const players of [1,2,3,4]){
  const row=playArena(game,{seed:93,players,mode:'ffa',map:'courtyard',size:players%2?'classic':'roomier',diff:'easy',length:1});
  assert.equal(row.humans,players);assert.equal(row.driven,players);assert.equal(row.frames,60);
 }
});
