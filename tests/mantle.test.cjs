'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const graphics=require('../game/renderer.js');
const Battle=require('../game/mass-battle.js'),Wire=require('../game/mass-battle-wire.js');
test('unchanged surfaces survive repeated resize events',()=>{
 let widths=0,heights=0,w=3200,h=1800;
 const target={get width(){return w},set width(v){w=v;widths++},get height(){return h},set height(v){h=v;heights++}};
 graphics.fitSurface(target,3200,1800);
 graphics.fitSurface(target,1280,1800);
 graphics.fitSurface(target,1280,720);
 assert.deepEqual([widths,heights,w,h],[1,1,1280,720]);
});
test('interrupted tick offers one recovery without repeating the command or exposing paths',t=>{
 t.mock.method(console,'error',()=>{});
 const calls=[];let ticks=0;
 const frame=graphics.protectLoop('front',()=>{ticks++;throw {stack:'failure in game/mass-battle.js:12:13'}},(...args)=>calls.push(args));
 frame(200);frame(300);assert.equal(ticks,1);assert.deepEqual(calls,[['front','mass-battle.js:12:13']]);
});
test('wire accepts the authored field and rejects mismatched dimensions before paint',()=>{
 const snap=Battle.snapshot(Battle.create({mode:'siege',teamSize:4,seed:7}));
 assert.equal(Wire.validate(snap),true);
 for(const [width,height] of [[3200,1801],[2000,1800],[3200.2,1800]]){
  assert.equal(Wire.validate({...snap,world:{width,height,obstacles:[]}}),false);
 }
});
const controls=require('../game/controls.js');
test('the faction profiles share solo and pad bindings and reserve a free skill key',()=>{
 const saved=controls.fresh();
 for(const code of ['Space','KeyJ','KeyF'])assert.ok(controls.battleBindings(saved).kb.atk.includes(code));
 saved.keyboard.solo.atk=['KeyQ'];saved.pads[0].dash=[7];saved.pads[0].atk=[1];
 const front=controls.battleBindings(controls.normalize(saved));
 assert.equal(front.skill,'KeyC');assert.deepEqual(front.pad.dash,[7]);assert.deepEqual(front.kb.atk,['KeyQ']);
});
test('a sword swings on press and charges after recovery, with no heavy on a short tap or pause',()=>{
 const blade=controls.swordInput(),player={alive:true,role:'vanguard',abilityCooldown:0};
 const sample=(t,attack,guard=false)=>blade.sample({attack,guard,heavy:false},t,player);
 assert.ok(sample(0,true).attack);assert.ok(!sample(.05,false).heavy);
 assert.ok(sample(.1,true).attack);assert.ok(!sample(.33,true).attack);
 assert.ok(!sample(.8,true).attack);assert.ok(blade.charged());
 assert.ok(sample(.81,false).heavy);assert.ok(!sample(.82,false).heavy);
 const bash=sample(1,true,true);assert.ok(bash.attack&&bash.guard&&!bash.ability);blade.reset();assert.ok(!sample(2,false).heavy);
});
test('a delayed opening swing cannot show the release cue before the host is ready',()=>{
 const blade=controls.swordInput(),p={alive:true,role:'vanguard',charge:0};
 blade.sample({attack:true},0,p);
 assert.equal(blade.sample({attack:true},.61,p).charging,true);
 assert.equal(blade.ready(p),false);
 p.charge=.02;assert.equal(blade.ready(p),true);
 for(const stop of [{dashing:true},{guarding:true},{attack:{kind:'light'}},{stun:.02},{alive:false}]){
  assert.equal(blade.ready({...p,...stop}),false);
 }
 assert.equal(blade.sample({attack:false},.73,p).heavy,true);
 assert.equal(blade.ready(p),false);
});
test('a late release cannot replay a swing, skill or dash between packets',()=>{
 const {queue,consume}=require('../server/battle-input.cjs'),inputs=new Map();
 const sample={attack:true,heavy:true,dash:true,ability:true,moveX:1,guard:true,aimY:-1,charging:true};
 queue(inputs,'a',sample);
 assert.deepEqual(consume(inputs).a,sample);
 for(let i=0;i<10;i++)assert.deepEqual(consume(inputs).a,{...sample,triggerDown:true,attack:false,heavy:false,dash:false,ability:false});
 queue(inputs,'a',sample);
 assert.deepEqual(consume(inputs).a,sample);
});

test('a tap between two server ticks survives once and uses the latest movement',()=>{
 const {queue,consume}=require('../server/battle-input.cjs'),inputs=new Map();
 for(const key of ['attack','dash','heavy','ability']){
  queue(inputs,'a',{[key]:true,moveX:1});
  queue(inputs,'a',{[key]:false,moveX:0});
  const next=consume(inputs);
  assert.equal(next.a[key],true);assert.equal(next.a.moveX,0);
  assert.equal(consume(inputs).a[key],false);
  queue(inputs,'a',{[key]:true});inputs.set('a',{[key]:false});
  assert.equal(consume(inputs).a[key],false);
 }
});

test('a stun during a bash never turns one held press into a second cut or arrow',()=>{
 for(const role of ['support','engineer','vanguard','ranger']){
  const blade=controls.swordInput(),player={alive:true,role};
  const sample=(now,attack,guard=false,stun=0)=>blade.sample({attack,guard},now,{...player,stun});
  assert.ok(sample(0,true,true).attack);
  for(const cmd of [sample(.1,true,false,.1),sample(.24,true),sample(1,true),sample(1.5,true,true),sample(2,false)]){
   assert.ok(!cmd.attack&&!cmd.charging&&!cmd.heavy);
  }
  assert.ok(sample(2.05,true).attack);
 }
});
test('letting go during a stun clears a blocked attack without losing the next press',()=>{
 const blade=controls.swordInput(),player={alive:true,role:'vanguard',stun:.2};
 assert.ok(!blade.sample({attack:true,guard:true},0,player).attack);
 blade.sample({attack:false},.1,player);
 player.stun=0;
 assert.ok(blade.sample({attack:true},.25,player).attack);
});
