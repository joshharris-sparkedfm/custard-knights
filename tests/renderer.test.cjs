const test=require('node:test'),assert=require('node:assert/strict');
const {framePool,watch}=require('../game/renderer.js');
test('sprites share a bounded LRU and forget blank restored frames',()=>{
 let allocations=0;
 const pool=framePool(32,()=>{
  allocations++;
  return {getContext:()=>({drawImage:()=>{}})};
 });
 const src={width:2,height:2};
 const a=pool.retain('a',src),b=pool.retain('b',src);
 assert.equal(pool.get('a'),a);
 assert.equal(pool.retain('c',src),b);
 assert.equal(allocations,2);
 assert.equal(pool.get('b'),null);
 assert.equal(pool.stats().bytes,32);
 b.oncontextlost();
 assert.equal(pool.get('c'),null);
 assert.equal(pool.stats().bytes,16);
 const large={width:5,height:4};
 assert.equal(pool.retain('a',large),large);
 assert.equal(pool.stats().bytes,0);
});
test('a partial restore does not expose an empty map or minimap',()=>{
 let count=0;
 const surfaces=[new EventTarget(),new EventTarget()];
 const ready=watch(surfaces,()=>count++);
 for(const s of surfaces)s.dispatchEvent(new Event('contextlost'));
 assert.equal(ready(),false);
 surfaces[1].dispatchEvent(new Event('contextrestored'));
 assert.equal(ready(),false);
 surfaces[0].dispatchEvent(new Event('contextrestored'));
 assert.equal(ready(),true);
 assert.equal(count,4);
});
