'use strict';
// "Retry with assistance" gave the knight more hearts. It was the puddings
// that kept getting smashed.
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../game/campaign.js');
function oven({difficulty='medium',assist=false,lost=0,won=false}={}){
 const save=C.normalize({difficulty,assist});save.results.banquet={spoons:[true,false,false],attempts:1,best:90,assisted:false};
 if(lost||won)save.results.puddings={spoons:[won,false,false],attempts:lost+(won?1:0),best:won?60:null,assisted:false};
 const done=[],c=C.create({storage:null,onFinish:r=>done.push(r)});c.restore(save);
 const api={makeKnight:o=>({r:22,dead:false,falling:0,stun:0,swing:0,guard:1.5,guardLock:0,vx:0,vy:0,face:0,fx:{},...o}),redraw(){},steer:(e,x,y)=>{const d=Math.hypot(x-e.x,y-e.y)||1;return {x:(x-e.x)/d,y:(y-e.y)/d};}};
 let serial=0;const h={c,done,start(){h.g={roundId:'oven'+(++serial),ents:[api.makeKnight({id:0,human:1,hp:3})],flows:new Map()};c.begin('puddings',h.g,api);h.g.ents[0].x=150;return h;}};
 h.foes=()=>h.g.ents.slice(1).filter(e=>!e.dead);
 // How long one raider takes to smash one hit out of a pudding.
 h.smash=()=>{const e=h.foes()[0],s=c.run.stands[0],hp=s.hp;e.x=s.x;e.y=s.y;let t=0;while(s.hp===hp&&t<20){c.input(e,.01);t+=.01;}return t;};
 h.pace=()=>{const e=h.foes()[0];e.x=1100;e.y=520;const i=c.input(e,.01);return Math.hypot(i.mx,i.my);};
 h.lose=()=>{c.run.stands.forEach(s=>s.hp=0);c.tick(.01);};
 return h.start();
}
test('without assistance every difficulty keeps its puddings, its pace and its pair of raiders',()=>{
 for(const [difficulty,seconds] of [['easy',1.75],['medium',1.4],['hard',1.4/1.18],['steve',1]])for(const lost of [0,5]){
  const h=oven({difficulty,lost});
  assert.deepEqual(h.c.run.stands.map(s=>s.hp),[4,4,4],difficulty);assert.equal(h.foes().length,2);
  assert.ok(Math.abs(h.pace()-1)<1e-9);assert.ok(Math.abs(h.smash()-seconds)<.03,difficulty+' '+h.smash());
 }
});
test('assistance makes the puddings tougher and the raiders slower, a little more with each lost try',()=>{
 let last={hp:4,smash:1.4,pace:1};
 for(const lost of [0,1,2,3]){
  const h=oven({assist:true,lost}),hp=h.c.run.stands[0].hp,pace=h.pace(),smash=h.smash();
  assert.equal(hp,last.hp+1);assert.ok(pace<last.pace&&pace>last.pace-.15);assert.ok(smash>last.smash+.3&&smash<last.smash+.7);
  last={hp,pace,smash};
 }
 assert.equal(oven({assist:true,lost:40}).c.run.stands[0].hp,last.hp,'it stops growing');
});
test('with assistance the raiders come fewer at once, and both waves still have to be beaten',()=>{
 const early=oven({assist:true});assert.equal(early.foes().length,1);
 early.c.tick(3.9);assert.equal(early.foes().length,1);early.c.tick(.2);assert.equal(early.foes().length,2,'the second hangs back four seconds');
 const late=oven({assist:true,lost:3});late.c.tick(60);assert.equal(late.foes().length,1,'he waits for the first to fall');
 for(let beaten=1;beaten<=4;beaten++){
  assert.equal(late.c.run.status,'playing');assert.equal(late.foes().length,1);
  late.foes()[0].dead=true;late.c.tick(.01);
  if(beaten===2){assert.equal(late.c.run.wave,2);}
 }
 assert.equal(late.done[0].won,true);assert.equal(late.done[0].spoons[1],true,'untouched puddings still earn the spoon');
});
test('help grows from try to try, starts again after a win, and never touches the saved shape',()=>{
 const h=oven({assist:true,won:true});assert.equal(h.c.run.help,1,'old tries do not count once the oven is safe');
 h.lose();assert.equal(h.done[0].help,1);h.start();assert.equal(h.c.run.help,2);h.lose();h.start();assert.equal(h.c.run.help,3);
 for(let i=0;i<2;i++){h.foes().forEach(e=>e.dead=true);h.c.tick(.01);h.foes().forEach(e=>e.dead=true);h.c.tick(.01);}
 assert.equal(h.done.at(-1).won,true);h.start();assert.equal(h.c.run.help,1);
 assert.deepEqual(h.c.save,C.normalize(h.c.save));
 h.c.assist(false);h.start();assert.equal(h.c.run.help,0);assert.equal(h.c.run.stands[0].hp,4);
});
test('the Last Oven says one short thing at a time',()=>{
 const h=oven(),said=[h.g.banner];const e=h.foes()[0],s=h.c.run.stands[1];
 e.x=s.x;e.y=s.y;h.c.input(e,.01);said.push(h.g.banner);assert.equal(h.g.banner.title,'SAVE ALF’S PUDDING!');
 h.c.input(e,2);said.push(h.g.banner);assert.equal(h.g.banner.title,'BONK THAT RAIDER!');
 h.foes().forEach(e=>e.dead=true);h.c.tick(.01);said.push(h.g.banner);
 for(const b of said){assert.ok(b.title.length<=24,b.title);assert.ok((b.sub||'').length<=50,b.sub);}
 assert.equal(h.c.objective(),'Wave 2 of 2 · 3 puddings left');
 h.c.run.stands[0].hp=h.c.run.stands[1].hp=0;assert.equal(h.c.objective(),'Wave 2 of 2 · 1 pudding left');
 h.lose();assert.equal(h.done[0].reason,'All three puddings got smashed.');
});
