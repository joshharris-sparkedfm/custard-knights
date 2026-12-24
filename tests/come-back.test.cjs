'use strict';
// The tenth evening should not look like the first: silly titles you have not had.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../game/silly-awards.js'),sim=require('./arena-sim.cjs'),page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
// Rounds with the same mix of ways to go as 120 real ones: mostly swords, some pudding, some holes, the odd accident.
const WAYS=['sword','sword','sword','sword','heavy','heavy','pit','bombs','cannon','croissant','bow','catapult','steve','bees','chickens','meteor'];
function brawl(seed,kos=110){
 const r=sim.seeded(seed),knights=Array.from({length:8},(_,id)=>({id,name:'K'+id,human:id===0,score:0,parries:Math.floor(r()*6),walk:180+Math.floor(r()*240)})),deeds=[];
 for(let t=3;deeds.length<kos;t+=r()*3.2){const v=Math.floor(r()*8),self=r()<.05,b=(v+1+Math.floor(r()*7))%8;deeds.push({t,victimId:v,byId:self?-1:b,self,src:self?'bombs':WAYS[Math.floor(r()*WAYS.length)],sky:r()<.18});if(!self)knights[b].score++}
 return {knights,deeds};
}
function evening(n,rule){
 const had={},got=[];for(let i=0;i<n;i++){const b=brawl(i+1),t=A.award(b.knights,b.deeds,rule?had:undefined).get(0);got.push(t.id);had[t.id]=(had[t.id]||0)+1}
 let run=1,long=1;for(let i=1;i<n;i++){run=got[i]===got[i-1]?run+1:1;long=Math.max(long,run)}
 return {kinds:new Set(got).size,first10:new Set(got.slice(0,10)).size,long,got};
}
test('thirty brawls bring at least fourteen different titles, and never the same one three times running',()=>{
 const now=evening(30,true);a.ok(now.kinds>=14,now.kinds+' kinds');a.ok(now.first10>=7,now.first10+' in the first ten');a.ok(now.long<=2,now.long+' running');
 const old=evening(30,false);a.ok(old.kinds<=8&&old.long>=3,'the same rounds were samey before: '+old.kinds+' kinds, '+old.long+' running');
});
test('it is still true after three hundred, when every title has been had many times',()=>{
 const g=evening(300,true).got;for(let i=0;i+30<=g.length;i+=30){const part=g.slice(i,i+30);a.ok(new Set(part).size>=12,'brawls '+i+': '+new Set(part).size);}
 for(let i=2;i<g.length;i++)a.ok(!(g[i]===g[i-1]&&g[i]===g[i-2]),g[i]+' three times running at '+i);
});
test('a new title is never made up: only what the knight really did',()=>{
 const true_={enemy:p=>p.self>0,grudge:p=>p.prey.n>=3,snack:p=>p.hunter.n>=3,down:p=>p.pits>=2,holes:p=>p.shoved>=2,poultry:p=>p.birds>=1,baker:p=>p.pies>=2,bees:p=>p.bees>=1,sky:p=>p.sky>=2,full:p=>p.burst>=3,notoday:p=>p.parries>=3,clean:p=>!p.deaths&&p.score>0,buffet:p=>!p.deaths&&!p.bonks,objector:p=>!p.bonks&&p.deaths>0,orders:p=>p.last,first:p=>p.first,even:p=>p.bonks>0&&p.bonks===p.deaths,steady:p=>p.bonks>p.deaths,support:p=>p.deaths>p.bonks,hat:()=>true};
 const had={};let checked=0;for(let i=0;i<120;i++){const b=brawl(i+500,20+i),rows=A.profile(b.knights,b.deeds),t=A.award(b.knights,b.deeds,had);
  for(const r of rows){const id=t.get(r.id).id;if(true_[id]){a.ok(true_[id](r),id+' for '+JSON.stringify(r));checked++}}had[t.get(0).id]=(had[t.get(0).id]||0)+1;
  a.equal(new Set([...t.values()].map(x=>x.id).filter(x=>x!=='hat')).size,[...t.values()].filter(x=>x.id!=='hat').length,'two knights share a title')}
 a.ok(checked>600);
});
test('what you have had changes nothing for the bots or for rubbish in the store',()=>{
 const b=brawl(3),none=A.award(b.knights,b.deeds);for(const had of [undefined,null,{},{enemy:0},{nonsense:9},{enemy:-4,grudge:NaN,snack:'x'}])a.deepEqual([...A.award(b.knights,b.deeds,had)],[...none]);
 const bots=b.knights.map(k=>({...k,human:false}));a.deepEqual([...A.award(bots,b.deeds,{enemy:9,grudge:9})],[...A.award(bots,b.deeds)]);
});
test('online the host hands them out for everybody, so nobody’s own ledger changes them',()=>{
 const body=page.slice(page.indexOf('function writeLedger(roster){'),page.indexOf('function writeLedger(roster){')+900);
 a.match(body,/G\.finalWord\?\.titles\|\|CKAwards\.award\([^;]*,deeds,NET\.role\?null:CKLedger\.read\(localStorage\)\.titles\)/);
 const word=page.slice(page.indexOf('function finalWord(sorted){'),page.indexOf('function finalWord(sorted){')+400);a.doesNotMatch(word,/CKLedger/);
});
