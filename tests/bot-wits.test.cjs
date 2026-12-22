'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const W=require('../game/bot-wits.js'),{profiles}=require('../game/difficulty.js'),sim=require('./arena-sim.cjs');
const arena=sim.open(process.env.CK_SIM_ROOT),mean=(l,f)=>l.reduce((n,x)=>n+f(x),0)/l.length;
const kept={},play=(o,n=7)=>kept[JSON.stringify([o,n])]??=Array.from({length:n},(_,i)=>sim.round(arena,{...o,length:150,seed:9001+i}));
const show=l=>l.map(x=>x.place).join();

test('walking up and swinging no longer beats Hard and STEVE',()=>{
 for(const diff of ['hard','steve']){
  const rounds=play({diff,player:'masher'});
  a.ok(rounds.filter(x=>x.place===1).length<=3,diff+' lost to a masher: '+show(rounds));
  a.ok(mean(rounds,x=>x.place)>2.4,diff+' let a masher finish '+show(rounds));
 }
});
test('blocking, stepping back and answering beats mashing',()=>{
 for(const diff of ['hard','steve']){
  const good=play({diff,player:'skilled'}),bad=play({diff,player:'masher'});
  a.ok(mean(good,x=>x.place)<mean(bad,x=>x.place)-.5,diff+': '+show(good)+' against '+show(bad));
  a.ok(mean(good,x=>x.deaths)<mean(bad,x=>x.deaths),diff+' punished the careful player more');
 }
});
test('the best rivals still pick a fight, and spread it out',()=>{
 for(const diff of ['hard','steve']){
  const rounds=play({diff},4);a.ok(mean(rounds,x=>x.perMinute)>36,diff+' went quiet');
  a.ok(mean(play({diff,player:'masher'}),x=>x.gang)<.02,diff+' ganged up');
 }
});
test('Easy and Medium knights never use any of it',()=>{
 for(const diff of ['easy','medium']){
  a.equal(profiles[diff].see,undefined);
  sim.round(arena,{seed:9100,diff,player:'masher',length:40});
  a.ok(arena.G.ents.every(e=>!e.ai.wit&&!e.ai.shove));
 }
 sim.round(arena,{seed:9100,diff:'steve',length:20});a.ok(arena.G.ents.some(e=>e.ai.wit));
});

// Two identical moments, except that in one of them the player presses Swing.
function firstReaction(diff,seed){
 const skill=profiles[diff],press=1.4,run=swings=>{
  const random=sim.seeded(seed),e={ai:{},atkCd:0,swing:0,dashCd:0,dashT:0,bashCd:0,guard:1.5,strikeId:0},o={id:4,hp:3,stun:0,slip:0,swings:[],blocking:false},out=[];
  for(let f=0;f<180;f++){const now=f/60;if(swings&&now>=press&&!o.swings.length)o.swings.push(now);
   out.push(JSON.stringify(W.duel(e,o,{now,random,skill,trick:'',d:96,near:68,far:68,facing:true,unarmed:false,dashIn:true,dashOut:true})));}
  return out;};
 const calm=run(false),hit=run(true),at=calm.findIndex((x,i)=>x!==hit[i]);
 return at<0?Infinity:at/60-press;
}
test('a rival cannot act on a swing sooner than a person could have seen it',()=>{
 for(const [diff,soonest] of [['steve',.18],['hard',.24]]){
  const seen=Array.from({length:120},(_,i)=>firstReaction(diff,i+1)).filter(Number.isFinite);
  a.ok(seen.length>40,diff+' hardly ever answered');a.ok(Math.min(...seen)>=soonest,diff+' answered after '+Math.min(...seen));
 }
});
test('a steady beat is noticed and a single swing is not',()=>{
 const beat={swings:[1,1.6,2.2]};
 a.equal(W.read(beat,2.3,.2).n,2,'the newest swing has not been seen yet');
 a.equal(W.read(beat,2.3,.2).mashing,false);a.equal(W.read(beat,2.45,.2).mashing,true);
 a.equal(W.read({swings:[1,2.1,3.2]},3.5,.2).mashing,false);a.equal(W.read({},3,.2).mashing,false);
});
test('every named rival has a trick of their own that they reach for more often',()=>{
 a.deepEqual(Object.keys(W.tricks).sort(),[...arena.NAMES].sort());
 const share=(trick,plan)=>{const r=sim.seeded(5);let n=0;for(let i=0;i<3000;i++)if(W.choose('masher',trick,[],r)===plan)n++;return n/3000;};
 for(const trick of new Set(Object.values(W.tricks))){
  a.ok(W.lines[trick]?.length>1,trick+' has nothing to say');
  a.ok(share(trick,trick)>share('',trick)*1.4&&share(trick,trick)<.85,trick);
 }
});
test('a plan that is not possible is never chosen',()=>{
 const r=sim.seeded(8);for(let i=0;i<500;i++)a.ok(!['bash','through','lunge'].includes(W.choose('calm','bash',['bash','through','lunge'],r)));
});
test('a third attacker looks for somebody else',()=>{
 const at=(target,x)=>({x,y:0,dead:false,ai:{target}}),o={x:0,y:0},me={x:90,y:0};
 a.equal(W.crowd(me,o,[me,at(o,20)]),1);a.ok(W.crowd(me,o,[me,at(o,20),at(o,40)])>1.3);
 a.equal(W.crowd(me,o,[me,at(o,20),at(o,400)]),1,'someone still far away does not count');
});
