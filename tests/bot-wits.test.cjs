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
  // Fifteen rounds each: with seven, one lucky round could turn this over.
  const good=play({diff,player:'skilled'},15),bad=play({diff,player:'masher'},15);
  a.ok(mean(good,x=>x.place)<mean(bad,x=>x.place)-.5,diff+': '+show(good)+' against '+show(bad));
  a.ok(mean(good,x=>x.deaths)<mean(bad,x=>x.deaths),diff+' punished the careful player more');
 }
});
test('two buttons on a beat, or dashing in without looking, does not beat them either',()=>{
 for(const [diff,most,least] of [['hard',7,2.7],['steve',4,3.8]]){
  const rounds=['rhythm','hider','dasher'].flatMap(player=>play({diff,player}));
  a.ok(rounds.filter(x=>x.place===1).length<=most,diff+' lost to somebody who never looks: '+show(rounds));
  a.ok(mean(rounds,x=>x.place)>least,diff+' let them finish '+show(rounds));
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
// The same again, but a stumble or a turned back is what changes. ready: whether the rival could swing at once.
function firstChance(diff,seed,what,ready){
 const skill=profiles[diff],at=1.4,run=on=>{
  const random=sim.seeded(seed),e={ai:{},atkCd:ready?0:9,swing:0,dashCd:0,dashT:0,bashCd:0,guard:1.5,strikeId:ready?0:1,swingDur:.22,hitLanded:true},o={id:4,hp:3,stun:0,slip:0,swings:[],blocking:false},out=[];
  for(let f=0;f<150;f++){const now=f/60,hit=on&&now>=at;o.stun=what==='stun'&&hit?.3:0;o.blocking=what==='shield'&&hit;
   out.push(JSON.stringify(W.duel(e,o,{now,random,skill,trick:'',d:80,near:68,far:68,facing:!(what==='turn'&&hit),unarmed:false,dashIn:true,dashOut:true})));}
  return out;};
 const calm=run(false),seen=run(true),i=calm.findIndex((x,j)=>x!==seen[j]);return i<0?Infinity:i/60-at;
}
test('a stumble, a turned back and a shield take as long to notice as a swing',()=>{
 for(const [diff,soonest] of [['steve',.18],['hard',.24]])for(const what of ['stun','turn','shield'])for(const ready of [true,false]){
  const seen=Array.from({length:160},(_,i)=>firstChance(diff,i+1,what,ready)).filter(Number.isFinite);
  a.ok(seen.length>5||what!=='turn'&&!ready,diff+' never noticed a '+what);
  for(const t of seen)a.ok(t>=soonest,diff+' answered a '+what+' after '+t.toFixed(3));
 }
});
test('a rival with a bow does not see you turn away sooner either',()=>{
 for(const [diff,soonest] of [['steve',.18],['hard',.24]])for(let seed=1;seed<60;seed++){
  const run=on=>{const random=sim.seeded(seed),e={ai:{},bashCd:0,guard:1.5},out=[];for(let f=0;f<120;f++)out.push(W.crowded(e,{id:2},{now:f/60,random,skill:profiles[diff],d:70,near:68,far:68,facing:!(on&&f>=60)}));return out;};
  const calm=run(false),seen=run(true),i=calm.findIndex((x,j)=>x!==seen[j]);if(i>=0)a.ok(i/60-1>=soonest,diff+' after '+(i/60-1));
 }
});
// Somebody who swings every gap seconds, with the shield up after some of them.
const habit=(gap,n,hides)=>({swings:Array.from({length:n},(_,i)=>1+i*gap),shields:Array.from({length:n},(_,i)=>1.2+i*gap).filter((_,i)=>hides(i)),knocks:[]});
const watch=(o,until,lag=.2)=>{const h={share:.5,seen:-9,hides:false};for(let now=0;now<=until;now+=1/60){const i=o.swings.filter(t=>t<=now).slice(-8);W.notice(h,{swings:i,shields:o.shields.filter(t=>t<=now),knocks:o.knocks},now,lag);}return h;};
test('hiding after every swing is noticed, and picking your moments is not',()=>{
 const every=habit(.7,12,()=>true);
 a.equal(watch(every,2.5).hides,false,'two or three times is not a habit');a.equal(watch(every,9).hides,true);
 a.equal(watch(habit(.7,40,i=>i%2===0),30).hides,false,'half the time is just careful');
 a.equal(watch(habit(.7,40,()=>false),30).hides,false);
 const hurt=habit(.7,12,()=>false);hurt.knocks=hurt.swings.map(t=>t+.3);
 a.equal(watch(hurt,9).share,.5,'someone who was knocked about had no chance to hide');
});
test('the next swing is worked out from the ones already seen, never from the one to come',()=>{
 const o={id:1,...habit(.7,6,()=>true)},e={ai:{wit:{}}},s=W.read(o,4.65,.2);
 a.ok(Math.abs(s.beat-.7)<.01);a.ok(Math.abs(W.next(e,o,s,{beat:s.beat},4.65)-5.2)<.02);
 const more={...o,swings:[...o.swings,4.55]};a.deepEqual(W.read(more,4.65,.2),s,'a swing 50 ms ago has not been seen yet');
 a.equal(W.read({swings:[1,1.5,2.9,3.6]},4,.2).beat,0,'no beat, no guess');
});
test('someone who keeps dashing in is met with the shield, once he has had time to dash again',()=>{
 const o={dashes:[1,2.2,3.4]};a.equal(W.rush(o,4.4,.2),true);a.equal(W.rush(o,3.5,.2),false);a.equal(W.rush(o,9,.2),false);
 a.equal(W.rush({dashes:[1,3.4]},4.4,.2),false,'two is not a habit');a.equal(W.rush({},4.4,.2),false);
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
