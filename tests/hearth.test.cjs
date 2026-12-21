'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const controls=require('../game/controls.js');
test('Mount leaves H available to solo and shared guard',()=>{
 const c=controls.fresh();
 assert.deepEqual(controls.rideBindings(c),{key:'KeyR',button:10,help:'R or left stick click'});
 for(const name of ['solo','kb1']){
  const profile=controls.keyboard(c,name,name!=='solo');
  assert.ok(controls.keyInput(profile,{KeyH:true}).block);
  assert.equal(controls.keyInput(profile,{KeyR:true}).block,false);
 }
});
test('Mount follows remaps without overwriting saved controls or borrowing a combat button',()=>{
 const c=controls.fresh();c.keyboard.kb2.atk=['KeyR'];c.pads[2].dash=[10];
 const x=controls.normalize(c),saved=JSON.stringify(x);
 assert.deepEqual(controls.rideBindings(x),{key:'KeyV',button:11,help:'V or right stick click'});
 assert.equal(JSON.stringify(x),saved);
 x.pads[3].shout=[11];
 assert.equal(controls.rideBindings(x).button,null);
});
