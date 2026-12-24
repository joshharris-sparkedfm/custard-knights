'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),H=require('../game/horde.js');
const oven={x:206,y:440},sites=['wall','wall','cannon','trap','trap','trap'].map((kind,i)=>({kind,x:400+i,y:240}));
const run=seed=>{const s=H.create(oven,sites,seed);H.menu(s,seed);return s};
const at=(s,wave)=>Object.assign(s,{wave,phase:'build'});
test('the first watch keeps the taught waves and eases into the menu',()=>{
 const s=H.create(oven,sites,136);
 for(let n=1;n<=15;n++)a.equal(H.mood(s,n),null);
 // Build first. Then two easy ones to choose from, and three from wave 6.
 a.deepEqual([1,2,3,4,5,6,7,15].map(n=>H.recipes(at(s,n)).length),[0,0,2,0,2,3,3,3]);
 for(const n of [3,5])a.ok(H.recipes(at(s,n)).every(r=>H.pantry.EASY.includes(r.id)));
});
test('later watches have two different themed waves, never early and never on a boss',()=>{
 const plans=new Set();
 for(let seed=0;seed<400;seed++){
  const s=run(seed*7919),found=[];for(let n=1;n<=15;n++){const m=H.mood(s,n);if(m)found.push([n,m])}
  a.equal(found.length,2);a.ok(found[0][0]>=6&&found[0][0]<=9);a.ok(found[1][0]>=11&&found[1][0]<=14);a.notEqual(found[0][1],found[1][1]);plans.add(JSON.stringify(found));
 }
 a.ok(plans.size>100,plans.size+' plans');
});
test('every break after wave 1 has three different dishes, and no two runs are dealt alike',()=>{
 const runs=new Set();
 for(let seed=0;seed<200;seed++){
  const s=run(seed*104729),dealt=[];
  for(let n=2;n<=15;n++){
   const ids=H.recipes(at(s,n)).map(r=>r.id);a.equal(new Set(ids).size,3);dealt.push(ids.join());
   a.deepEqual(H.recipes(s).map(r=>r.id),ids,'looking twice changes nothing');
   for(const id of ids)a.ok(H.level(s,id)<H.pantry.byId[id].max);
   a.ok(H.choose(s,H.RECIPES.findIndex(r=>r.id===ids[seed%3])));a.equal(H.recipes(s).length,0);
  }
  runs.add(dealt.join('|'));
 }
 a.equal(runs.size,200);
});
test('the gate boards still count every hen on a themed wave',()=>{
 for(let seed=0;seed<60;seed++){
  const s=run(seed*6151);for(let n=6;n<15;n++){if(!H.mood(s,n))continue;at(s,n);const rows=H.forecast(s);
   a.equal(rows.reduce((t,r)=>t+r.total,0),H.now(s).total);s.picks[n]='wood';}
 }
});
test('a finished dish is never offered again, even in the Long Night',()=>{
 for(let seed=0;seed<80;seed++){
  const s=run(seed*31337),D=H.pantry;for(const id of ['spoon','crois','twin'])while(D.grant(s,id));
  s.phase='won';s.wave=15;H.stay(s);
  for(let n=16;n<60;n++)a.ok(!H.recipes(at(s,n)).some(r=>['spoon','crois','twin'].includes(r.id)));
 }
});
