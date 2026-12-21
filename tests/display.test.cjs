'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {frameGuard}=require('../game/renderer.js');
test('a transient paint error yields one fresh frame without immediate replay',t=>{
 t.mock.method(console,'warn',()=>{});
 let repairs=0,attempts=0,now=0;
 const draw=frameGuard('front',()=>repairs++,()=>assert.fail(),()=>now);
 for(let i=0;i<4;i++){
  assert.ok(draw(()=>{attempts++;throw new RangeError()}));
  assert.equal(attempts,i+1);assert.ok(draw(()=>{}));now+=11000;
 }
 assert.equal(repairs,4);
});
test('persistent faults stop scheduling and offer one recovery',t=>{
 t.mock.method(console,'warn',()=>{});
 let offers=0,repairs=0;
 const draw=frameGuard('hall',()=>repairs++,()=>offers++,()=>5);
 assert.deepEqual([1,2,3,4].map(()=>draw(()=>{throw Error()})),[true,true,false,false]);
 assert.equal(offers,1);assert.equal(repairs,2);
});