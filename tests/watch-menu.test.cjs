'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),H=require('../game/horde.js');
const oven={x:206,y:440},sites=['wall','wall','cannon','trap','trap','trap'].map((kind,i)=>({kind,x:400+i,y:240}));
const run=seed=>{const s=H.create(oven,sites,seed);H.menu(s,seed);return s};
const at=(s,wave)=>Object.assign(s,{wave,phase:'build'});
test('the first watch keeps the taught waves and recipes',()=>{
 const s=H.create(oven,sites,136);
 for(let n=1;n<=15;n++)a.equal(H.mood(s,n),null);
 a.deepEqual(H.recipes(at(s,6)).map(r=>r.index),[0,1]);a.deepEqual(H.recipes(at(s,11)).map(r=>r.index),[2,3]);
});
test('later watches have two different themed waves, never early and never on a boss',()=>{
 const plans=new Set();
 for(let seed=0;seed<400;seed++){
  const s=run(seed*7919),found=[];for(let n=1;n<=15;n++){const m=H.mood(s,n);if(m)found.push([n,m])}
  a.equal(found.length,2);a.ok(found[0][0]>=6&&found[0][0]<=9);a.ok(found[1][0]>=11&&found[1][0]<=14);a.notEqual(found[0][1],found[1][1]);plans.add(JSON.stringify(found));
 }
 a.ok(plans.size>100,plans.size+' plans');
});
test('recipe pairs differ between runs and never repeat a choice',()=>{
 const pairs=new Set();
 for(let seed=0;seed<200;seed++){
  const s=run(seed*104729),first=H.recipes(at(s,6)).map(r=>r.index);a.equal(new Set(first).size,2);a.ok(first.every(i=>i<4));
  H.choose(s,first[seed%2]);const second=H.recipes(at(s,11)).map(r=>r.index);
  a.equal(new Set(second).size,2);a.ok(second[0]<4&&!first.includes(second[0]));a.ok(H.RECIPES[second[1]].night);
  a.ok(H.choose(s,second[1]));pairs.add([first,second].join('|'));
 }
 a.ok(pairs.size>40,pairs.size+' menus');
});
test('the gate boards still count every hen on a themed wave',()=>{
 for(let seed=0;seed<60;seed++){
  const s=run(seed*6151);for(let n=6;n<15;n++){if(!H.mood(s,n))continue;at(s,n);const rows=H.forecast(s);
   a.equal(rows.reduce((t,r)=>t+r.total,0),H.now(s).total);s.picks[n]='wood';}
 }
});
test('a guest recipe is not offered again in the Long Night',()=>{
 for(let seed=0;seed<80;seed++){
  const s=run(seed*31337);at(s,11);const guest=H.recipes(s)[1].index;H.choose(s,guest);s.phase='won';s.wave=15;H.stay(s);
  a.ok(!H.recipes(s).some(r=>r.index===guest));
 }
});
