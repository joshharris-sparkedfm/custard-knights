'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
test('a field header cannot be cached as painted scenery before decoding',async()=>{
 const pending=new Map();
 class Image{
  set src(path){this.path=path;this.naturalWidth=path.includes('small')?800:3200;this.naturalHeight=this.naturalWidth*9/16;}
  decode(){return new Promise(r=>pending.set(this.path,r))}
 }
 const c={Image};
 vm.runInNewContext(fs.readFileSync(require.resolve('../game/faction-art.js'),'utf8'),c);
 const art=c.CKFactionArt;
 assert.equal(art.landscape('brawl'),null);assert.equal(art.available('brawl'),null);
 pending.get('game/front-brawl-small.webp')();await Promise.resolve();
 assert.equal(art.available('brawl').naturalWidth,800);
 assert.equal(art.landscape('ctf'),null);
 pending.get('game/front-brawl.webp')();await Promise.resolve();
 assert.equal(art.landscape('ctf'),null);
 pending.get('game/front-ctf.webp')();await Promise.resolve();
 assert.equal(art.landscape('ctf').naturalWidth,3200);
 art.leave();assert.equal(art.landscape('ctf'),null);
});
const {locomotion}=require('../game/faction-art.js');
test('rider gait follows presented travel and clears on a warp or new round',()=>{
 const p={x:32,y:40,elapsed:1,vx:265};
 const a=locomotion(p);
 const b=locomotion({...p,elapsed:1.05},a);
 assert.equal(b.walk,0);
 const c=locomotion({...p,x:35,y:44,elapsed:1.05},b);
 assert.equal(c.walk,5*.055);
 assert.equal(locomotion({...p,x:400,elapsed:1.1},c).walk,0);
 assert.equal(locomotion({...p,elapsed:0},c).walk,0);
});
test('ranger bow release starts when the windup finishes and ends after recoil',()=>{
 // Treat the network snapshot and attack timing as read-only inputs.
 const frame=t=>locomotion(Object.freeze({x:0,y:0,hp:100,elapsed:10+t,attack:Object.freeze({kind:'arrow',elapsed:t,windup:.26})}));
 assert.equal(frame(.25).fired,null);assert.equal(frame(.26).fired,'bow');
 assert.ok(Math.abs(frame(.38).firedAt-frame(.26).firedAt)<1e-9);assert.equal(frame(.50).fired,null);
});
