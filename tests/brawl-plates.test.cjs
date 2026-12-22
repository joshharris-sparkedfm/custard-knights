'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const env={Image:class{}};env.window=env;
vm.runInNewContext(fs.readFileSync(require.resolve('../game/tournament-art.js'),'utf8'),env);
const layout=env.CKTournamentArt.brawlPlates;
function entry(id,x,y,span=56,head=y-90,above=48,below=13){
 return Object.freeze({e:Object.freeze({id,x,y}),head,span,above,below});
}
function verify(entries,right=1200){
 const slots=layout(entries,30,right,90,760);
 assert.equal(slots.size,entries.length);
 const seen=[];
 for(const {e} of entries){
  const p=slots.get(e);
  assert.ok(p.min>=90&&p.max<=760);
  const left=p.x-p.span/2,end=p.x+p.span/2,top=p.y-p.above,bottom=p.y+p.below;
  assert.ok(left>=30-.001&&end<=right+.001&&top>=p.min&&bottom<=p.max);
  for(const q of seen)assert.ok(left>=q.end-.001||end<=q.left+.001||top>=q.bottom||bottom<=q.top);
  seen.push({left,end,top,bottom});
 }
 return slots;
}
test('a giant and an armed player share a row, independent of player order',()=>{
 const a=entry(5,620,426,64,335,48,37),b=entry(0,627,458,88,312,14,8);
 for(const order of [[a,b],[b,a]]){
  const slots=verify(order),x=slots.get(a.e),y=slots.get(b.e);
  assert.equal(x.y,y.y);assert.equal(x.x+76,y.x);assert.ok(x.max<312);
 }
});
test('the scoreboard moves a crowded party below the lowest boots and a distant rival stays put',()=>{
 const players=[1,2,3,4].map(i=>entry(i,48,130+i*6,88)),other=entry(5,610,418);
 const slots=verify([...players,other]);
 for(const p of players){
  const tag=slots.get(p.e);assert.ok(tag.under&&tag.min>=174);
 }
 assert.equal(slots.get(other.e).x,610);assert.equal(slots.get(other.e).under,false);
});
test('a narrow view wraps eight wide names and preserves every seat',()=>{
 const entries=Array.from({length:8},(_,id)=>entry(id,289,424,114));
 const tags=[...verify(entries,570).values()];
 assert.equal(new Set(tags.map(t=>t.y)).size,2);
});
test('separate groups do not collide after merging, clamping or moving below the ribbon',()=>{
 let s=345;
 const roll=n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s%n;};
 for(let k=0;k<500;k++){
  const row=[];
  for(let i=0;i<8;i++){
   const y=107+roll(595);
   row.push(entry(i,32+roll(805),y,56+roll(61),y-72-roll(92),i===0?112:48,3+roll(36)));
  }
  verify(row,850);
 }
});
test('your own tag stays on your own knight in a pile, and rivals keep off your body',()=>{
 let seed=9;const roll=(a,b)=>{seed=seed*48271%2147483647;return a+seed/2147483647*(b-a)};
 let hidden=0,shown=0;
 for(let n=0;n<400;n++){
  const x=roll(180,1020),y=roll(260,640),own=entry(0,x,y);
  const all=[Object.freeze({...own,mine:true})];
  for(let i=1;i<8;i++)all.push(entry(i,x+roll(-90,90),y+roll(-80,80),84,undefined,34));
  const slots=layout(all,30,1200,90,760),mine=slots.get(own.e);
  assert.ok(!mine.hidden);assert.ok(Math.abs(mine.x-x)<1);assert.ok(Math.abs(mine.y-own.head)<20,'above the head');
  for(const p of all.slice(1)){
   const q=slots.get(p.e);if(q.hidden){hidden++;continue;}shown++;
   const across=Math.abs(q.x-x),apart=(q.span+mine.span)/2;
   assert.ok(across>=apart-.01||q.y+q.below<=mine.y-mine.above||q.y-q.above>=mine.y+mine.below);
   assert.ok(across>=q.span/2+27-.01||q.y+q.below<=own.head-6||q.y-q.above>=y,'over the body');
  }
 }
 assert.ok(shown>hidden,'most rivals still show their health: '+shown+' / '+hidden);
});
test('two people on one sofa both keep their tags',()=>{
 const a=Object.freeze({...entry(0,600,400),mine:true}),b=Object.freeze({...entry(1,612,410),mine:true}),c=entry(2,606,430);
 const slots=layout([a,b,c],30,1200,90,760);
 for(const p of [a,b]){const q=slots.get(p.e);assert.ok(!q.hidden);assert.ok(Math.abs(q.x-p.e.x)<45);}
 assert.ok(slots.get(a.e).x<slots.get(b.e).x);
});
