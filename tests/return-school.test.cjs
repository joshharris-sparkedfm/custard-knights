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
