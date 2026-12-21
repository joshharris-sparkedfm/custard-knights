const test=require('node:test'),assert=require('node:assert/strict');
const {uniform}=require('../game/faction-art.js');
test('faction uniforms survive snapshot reordering and expose role devices',()=>{
 for(const house of ['custardia','rice','angel']){
  const devices=new Set();
  for(const role of ['vanguard','ranger','engineer','support']){
   const variants=new Set();
   for(let i=0;i<50;i++){
    const kit=uniform(house,role,'c-'+i);
    assert.equal(kit,uniform(house,role,'r-'+i));assert.ok(Object.isFrozen(kit));
    assert.equal(kit.metal,({custardia:'gold',rice:'steel',angel:'dark'})[house]);
    assert.equal(kit.blade,'steel');devices.add(kit.emblem);variants.add(kit);
   }
   assert.equal(variants.size,3);
  }
  assert.equal(devices.size,4);
 }
 assert.equal(uniform('toString','nope','?').helm,'great');
});
