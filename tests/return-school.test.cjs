'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const drill=require('../game/return-school.js');
function setup(){
 const g={ents:[{human:1},{},{}],proj:[],grid:Array.from({length:18},()=>Array(32).fill('#'))};
 const sound=[];
 const lesson=drill.create(g,{fire:e=>g.proj.push({life:.82,owner:e}),sound:k=>sound.push(k)});
 const until=phase=>{
  for(let i=0;i<250&&lesson.state().phase!==phase;i++)lesson.tick(1/60);
  assert.equal(lesson.state().phase,phase);return g.proj[0];
 };
 return {lesson,g,sound,until};
}
test('the return drill needs a real reflection, then an aimed hit on Rose',()=>{
 const {lesson,g,until,sound}=setup(),[me,moss,rose]=g.ents;
 const first=until('incoming');
 lesson.shield(first,me,false);lesson.contact(first,moss);until('clear');
 until('ready');assert.equal(lesson.state().stage,'turn');
 for(const [timed,partner,why] of [[false,moss,/early/],[true,moss,/timing/]]){
  const shot=until('incoming');lesson.shield(shot,me,timed);lesson.contact(shot,partner);
  assert.match(lesson.state().feedback,why);until('ready');
 }
 const last=until('incoming');
 lesson.shield(last,me,true);lesson.contact(last,rose);until('done');
 assert.equal(lesson.state().attempts,4);assert.deepEqual(sound,['unlock','unlock']);
 lesson.tick(10);assert.equal(lesson.state().completed,true);
});
test('idle, misses and unrelated shots never award a practice hit',()=>{
 const {lesson,g,until,sound}=setup(),[me,moss,rose]=g.ents;
 const bolt=until('incoming');
 lesson.shield(bolt,moss,true);lesson.contact({},rose);
 assert.equal(lesson.state().phase,'incoming');
 lesson.contact(bolt,me);assert.equal(lesson.state().phase,'retry');
 until('ready');until('incoming');g.proj.length=0;until('retry');
 assert.match(lesson.state().feedback,/dodged/);
 assert.equal(lesson.state().stage,'catch');assert.deepEqual(sound,[]);
});

test('Moss responds to an early guard before it runs out, only on the first lesson',()=>{
 for(const delay of [0,48,85]){
  const {g,lesson,until}=setup(),[me,moss]=g.ents;
  for(let i=0;i<delay;i++)lesson.tick(1/60);
  me.blocking=true;
  for(let i=0;i<35;i++)lesson.tick(1/60);
  assert.equal(lesson.state().phase,'incoming');
  const bolt=g.proj[0];lesson.shield(bolt,me,false);lesson.contact(bolt,moss);
  until('ready');for(let i=0;i<35;i++)lesson.tick(1/60);
  assert.equal(lesson.state().phase,'ready');assert.equal(lesson.state().stage,'turn');
 }
});

function volley(){
 const g={ents:[{human:1},{ai:{}},{ai:{}}],proj:[],bombs:[],grid:Array.from({length:18},()=>Array(32).fill('#'))};
 const [me,moss,rose]=g.ents,sounds=[];
 const lesson=drill.create(g,{bombs:true,fire:e=>g.bombs.push({owner:e,t:0,fl:.55,fuse:.6}),sound:k=>sounds.push(k)});
 const tick=(dt=1/60)=>{lesson.tick(dt);return lesson.state();};
 const serve=()=>{
  me.face=lesson.state().stage==='rose'?Math.PI:0;me.blocking=true;
  assert.equal(tick().phase,'incoming');
  return g.bombs[0];
 };
 return {me,moss,rose,g,sounds,lesson,tick,serve};
}

test('bomb practice waits for the shield, correct facing and enough guard before either serve',()=>{
 const {me,moss,g,tick,serve}=volley();
 assert.equal(tick(60).attempts,0);
 me.x=440;me.blocking=true;
 assert.equal(tick().phase,'centre');
 me.x=640;me.guard=.3;assert.equal(tick().phase,'rest');
 me.guard=1.5;me.atkWas=true;assert.equal(tick().phase,'rest');
 me.atkWas=false;me.face=Math.PI;assert.equal(tick().phase,'turn');assert.equal(g.bombs.length,0);
 const b=serve();assert.equal(b.owner,moss);
 assert.equal(moss.wpn.kind,'bombs');assert.equal(moss.ai.aimX,682);
 b.t=b.fl;assert.equal(tick().phase,'landed');
 b.done=true;assert.equal(tick().phase,'retry');
});

test('air swings, unsafe late hits and dodges retry without old bombs, score or cooldowns',()=>{
 const {me,g,sounds,lesson,tick,serve}=volley();
 for(const error of ['early','late','dodge']){
  const b=serve();
  if(error==='early'){me.bashCd=1.2;tick();}
  if(error==='late'){Object.assign(b,{owner:me,returned:true});assert.equal(tick().phase,'return');}
  b.done=true;
  if(error!=='dodge')lesson.blast(me);
  const s=tick();assert.equal(s.phase,'retry');
  assert.match(s.feedback,error==='early'?/early/:error==='late'?/late/:/Block/);
  assert.equal(tick(2.1).stage,'moss');assert.equal(g.bombs.length,0);assert.equal(me.bashCd,0);
 }
 assert.deepEqual(sounds,[]);
});

test('the second serve needs a real return to Rose and no self hit',()=>{
 const {me,rose,lesson,sounds,tick,serve}=volley();
 const complete=(...hits)=>{
  const b=serve();
  Object.assign(b,{owner:me,returned:true});
  lesson.blast(rose);
  b.done=true;hits.forEach(p=>lesson.blast(p));
  return tick().phase;
 };
 assert.equal(complete(),'clear');assert.equal(tick(2.1).stage,'rose');
 assert.equal(complete(),'retry');assert.equal(rose.ai.aimX,598);
 tick(2.1);assert.equal(complete(rose,me),'retry');
 tick(2.1);assert.equal(complete(rose),'clear');
 assert(tick(2.1).completed);assert(tick(50).completed);
 assert.deepEqual(sounds,['unlock','unlock']);
});
