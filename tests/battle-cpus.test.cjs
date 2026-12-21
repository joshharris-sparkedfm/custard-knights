const test=require('node:test'),assert=require('node:assert/strict');
const mask=require('../scripts/battle-cpus.cjs');
const host=Array(32).fill({model:'Intel(R) Core(TM) i9-14900K'});
test('battle launcher protects the reproduced topology without local build files',()=>{
 assert.equal(mask('win32',host,{}),4294901760);
 assert.equal(mask('win32',host,{CK_ALL_CORES:'1'}),null);
});
test('no affinity override for different CPUs, systems or thread counts',()=>{
 for(const [os,cpus] of [['win32',host.slice(0,16)],['linux',host],['win32',Array(32).fill({model:'i9-14900KS'})],['darwin',host]])assert.equal(mask(os,cpus,{}),null);
});
