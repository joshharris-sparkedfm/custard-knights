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
// Every tag that shows: inside the view, off every other tag, and plainly over (or under) its own knight.
function verify(entries,right=1200){
 const slots=layout(entries,30,right,90,760);
 assert.equal(slots.size,entries.length);
 const seen=[];
 for(const p of entries){
  const q=slots.get(p.e);if(q.hidden){assert.ok(!p.mine,'your own tag never hides');continue;}
  const left=q.x-q.span/2,end=q.x+q.span/2,top=q.y-q.above,bottom=q.y+q.below;
  assert.ok(left>=30-.001&&end<=right+.001&&top>=90-.001&&bottom<=760+.001,'in view');
  for(const o of seen)assert.ok(left>=o.end-.001||end<=o.left+.001||top>=o.bottom||bottom<=o.top,'tags overlap');
  seen.push({left,end,top,bottom});
  if(p.mine)continue;
  const over=(o,low)=>Math.abs(q.x-o.e.x)<43&&q.y-9<low&&bottom>o.head+8;
  if(q.worn){
   assert.ok(q.x===p.e.x&&q.y-9>p.head+30&&bottom<=p.e.y+6,'round its own middle');
   for(const o of entries)if(o!==p&&o.e.y>p.e.y)assert.ok(!over(o,o.e.y),'nobody stands in front of a worn bar');
   continue;
  }
  assert.ok(Math.abs(q.x-p.e.x)<=27,'stays in its own column');
  if(q.under){assert.ok(top>p.e.y);continue;}
  assert.ok(bottom<=p.e.y-14&&q.y>=p.head-p.below-15,'over its own helmet');
  if(p.above<=20)for(const o of entries)if(o!==p)assert.ok(!over(o,o.e.y-22),'overhead, but on somebody else');
  const mine=Math.hypot(q.x-p.e.x,q.y-p.head);
  for(const o of entries)if(o!==p)assert.ok(Math.hypot(q.x-o.e.x,q.y-o.head)>=mine-.001,'nearer to another helmet');
 }
 return slots;
}
test('a giant beside an armed rival never drags the other bar up to his own crest',()=>{
 const a=entry(5,620,426,64,335,48,37),b=entry(0,684,430,88,322,14,8);
 for(const order of [[a,b],[b,a]]){
  const slots=verify(order),x=slots.get(a.e),y=slots.get(b.e);
  assert.equal(x.y,335-40);assert.equal(y.y,322-11);assert.ok(Math.abs(x.x-620)<=27&&Math.abs(y.x-684)<=27);
 }
});
test('one knight behind the scoreboard does not flip the whole crowd under its boots',()=>{
 const top=entry(1,300,120,56,30,13,3),clear=[2,3].map(i=>entry(i,250+i*31,205+i*20,56,undefined,13,3)),other=entry(5,610,418);
 const slots=verify([top,...clear,other]);
 for(const p of clear){const q=slots.get(p.e);assert.ok(!q.hidden&&!q.under,'the others keep their bars overhead');}
 assert.equal(slots.get(other.e).x,610);assert.equal(slots.get(other.e).under,false);
 const own=Object.freeze({...entry(7,330,330),mine:true}),mate=entry(8,350,205,56,60,13,3);
 assert.equal(verify([own,mate]).get(own.e).under,false,'your tag stays overhead when a rival is at the top wall');
});
test('eight knights in one spot show the bars that fit and no wrong ones',()=>{
 const entries=Array.from({length:8},(_,id)=>entry(id,289,424,114));
 const shown=[...verify(entries,570).values()].filter(t=>!t.hidden);
 assert.ok(shown.length>=1);assert.ok(shown.every(t=>Math.abs(t.x-289)<=27));
});
test('no crowd, wall or ribbon ever puts a tag on somebody else',()=>{
 let s=345;
 const roll=n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s%n;};
 for(let k=0;k<500;k++){
  const row=[],people=roll(5);
  for(let i=0;i<8;i++){
   const y=107+roll(595);
   const p=entry(i,32+roll(805),y,56+roll(61),y-72-roll(20),i<people?48:13,3+roll(20));
   row.push(i<people?Object.freeze({...p,mine:true}):p);
  }
  verify(row,850);
 }
});
test('a crowd costs a rival their name before their health',()=>{
 const named=(id,x,y)=>Object.freeze({...entry(id,x,y,84,undefined,34,3),name:true,slim:{name:false,span:56,above:13}});
 assert.equal([...verify([named(1,500,400)]).values()][0].name,true);
 const pair=[named(1,500,400),named(2,556,404)],slots=verify(pair);
 for(const p of pair)assert.equal(slots.get(p.e).hidden,false);
 assert.ok(pair.some(p=>slots.get(p.e).name===false));
});
test('your own tag stays on your own knight in a pile, and rivals keep off your body',()=>{
 let seed=9;const roll=(a,b)=>{seed=seed*48271%2147483647;return a+seed/2147483647*(b-a)};
 let hidden=0,shown=0;
 for(let n=0;n<400;n++){
  const x=roll(180,1020),y=roll(260,640),own=entry(0,x,y);
  const all=[Object.freeze({...own,mine:true})];
  for(let i=1;i<8;i++)all.push(Object.freeze({...entry(i,x+roll(-150,150),y+roll(-110,110),84,undefined,34,3),name:true,slim:{name:false,span:56,above:13}}));
  const slots=layout(all,30,1200,90,760),mine=slots.get(own.e);
  assert.ok(!mine.hidden);assert.ok(Math.abs(mine.x-x)<1);assert.ok(Math.abs(mine.y-own.head)<20,'above the head');
  for(const p of all.slice(1)){
   const q=slots.get(p.e);if(q.hidden){hidden++;continue;}shown++;
   const across=Math.abs(q.x-x),apart=(q.span+mine.span)/2;
   assert.ok(across>=apart-.01||q.y+q.below<=mine.y-mine.above||q.y-q.above>=mine.y+mine.below);
   assert.ok(across>=(q.worn?49:q.span/2+27)-.01||q.y+q.below<=own.head-6||q.y-q.above>=y||q.worn&&p.e.y>=y,'over the body');
  }
 }
 assert.ok(shown>hidden*2.5,'most rivals still show their health: '+shown+' / '+hidden);
});
test('a knight in front of another wears his bar instead of hanging it on the one behind',()=>{
 // Copied from a real pile: the front knight stands 41 below and 8 to the side.
 const back=entry(6,654,324,56,234,13,3),front=entry(7,662,365,56,275,13,3);
 for(const row of [[back,front],[front,back]]){
  const slots=verify(row),b=slots.get(back.e),f=slots.get(front.e);
  assert.ok(!b.hidden&&!b.worn&&b.y<back.head);assert.ok(!f.hidden&&f.worn);assert.equal(f.x,662);
 }
 // Side by side there is nothing to dodge, so both stay overhead.
 const l=entry(1,500,400,56,310,13,3),r=entry(2,560,400,56,310,13,3),pair=verify([l,r]);
 assert.ok(!pair.get(l.e).worn&&!pair.get(r.e).worn&&!pair.get(l.e).hidden&&!pair.get(r.e).hidden);
});
test('with one friend in front of the other, the front tag hangs under its own boots',()=>{
 // P2 stands 75 behind P1. Overhead, the front tag would cover P2 from crest to belt.
 const mine=(id,x,y,was)=>Object.freeze({...entry(id,x,y),mine:true,was}),at=(gap,was,x=606)=>{const a=mine(0,600,440,was),b=mine(1,x,440-gap),s=layout([a,b],30,1200,90,760);return [s.get(a.e),s.get(b.e)];};
 for(const gap of [30,41,75]){const [a,b]=at(gap);assert.ok(a.under&&a.x===600&&a.y-a.above>440,'gap '+gap);assert.ok(!b.under&&!b.hidden&&b.x===606);}
 assert.ok(!at(75,'',700)[0].under,'a friend off to the side is no reason to move');
 // On the edge a tag stays where it was, so it does not flicker.
 assert.ok(!at(15,'')[0].under);assert.ok(at(15,'under')[0].under);assert.ok(!at(5,'under')[0].under);
});
test('two people on one sofa both keep their tags',()=>{
 const a=Object.freeze({...entry(0,600,400),mine:true}),b=Object.freeze({...entry(1,612,410),mine:true}),c=entry(2,606,430);
 const slots=layout([a,b,c],30,1200,90,760);
 for(const p of [a,b]){const q=slots.get(p.e);assert.ok(!q.hidden);assert.ok(Math.abs(q.x-p.e.x)<45);}
 assert.ok(slots.get(a.e).x<slots.get(b.e).x);
});
