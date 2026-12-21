'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {orders,clock}=require('../game/match-ribbon.js');
const controls=require('../game/controls.js');
test('heist prioritises recovering a missing pie before scoring',()=>{
 const me={team:'red',carry:'blue'},carrier={x:700,y:120};
 const own={team:'red',home:false,carrier,hx:80,hy:300};
 const g={mode:'heist',pies:[own,{team:'blue',carrier:me}]};
 assert.deepEqual(orders(g,me),['Stop their carrier',carrier]);
 own.home=true;own.carrier=null;
 assert.deepEqual(orders(g,me)[1],{x:80,y:300});
 assert.equal(orders(g,null)[1],undefined);
});
test('flag guidance chooses a nearby contested objective and leaves the snapshot untouched',()=>{
 const flags=[{x:3,y:2,name:'A',own:'red'},{x:35,y:2,name:'B'},{x:10,y:2,name:'C',own:'red',contested:true}];
 const g={flags,mode:'flags'},before=JSON.stringify(g);
 assert.equal(orders(g,{team:'red',x:0,y:0})[1],flags[2]);assert.equal(JSON.stringify(g),before);
});
test('race and hot pie guidance respect possession, finish and couch input',()=>{
 const me={laps:3,cp:2},g={mode:'race',cps:[{},{},{x:4,y:5}]};
 assert.equal(orders(g,me)[1],g.cps[2]);me.finished=1;assert.equal(orders(g,me)[1],undefined);
 const pie={mode:'hotpie',hot:{holder:me}};assert.match(orders(pie,me)[0],/pass/);
 assert.equal(clock(.01),'0:01');assert.equal(clock(-1),'0:00');
});
test('a short press survives until the next sample with remapped and shared keyboards',()=>{
 const profile=controls.fresh(),one=controls.keyboard(profile,'kb1',true),two=controls.keyboard(profile,'kb2',true);
 const taps=new Set(['KeyF','KeyK']);
 assert.ok(controls.keyInput(one,{},taps).atk);assert.ok(controls.keyInput(two,{},taps).dash);
 assert.equal(controls.keyInput(two,{},taps).atk,false);
 taps.clear();assert.equal(controls.keyInput(one,{},taps).atk,false);
 one.atk=['KeyB'];taps.add('KeyB');assert.ok(controls.keyInput(one,{},taps).atk);
});