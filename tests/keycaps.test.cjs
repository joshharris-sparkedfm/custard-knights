'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const CKControls=require('../game/controls.js');
const src=fs.readFileSync(require.resolve('../index.html'),'utf8');
const fn=name=>src.slice(src.indexOf('function '+name+'('),src.indexOf('\nfunction ',src.indexOf('function '+name+'(')));
function fixture(seats,role,input,classic=new Map()){
 const settings=CKControls.fresh();
 settings.pads[1].atk=[10];settings.keyboard.solo.atk=['KeyQ'];
 return Function('CKControls','CONTROLS','NET','SEATS','INPUT','classicDevices','isChicken',
 fn('keyboardProfile')+'\n'+fn('quickKeys')+';return quickKeys')(CKControls,settings,{role},seats,input,classic,e=>e.chick);
}
test('opening pad prompts have stick labels and use the selected seat bindings',()=>{
 const keys=fixture([{dev:'kb1'},{dev:'pad'}],null,'kbm');
 assert.deepEqual(keys(2,{},true).slice(0,3),[['L stick','Move'],['R stick','Aim'],['L3','Swing']]);
 assert.deepEqual(keys(1,{chick:true},true),[['WASD','Move'],['F','Peck']]);
});
test('guest hints use the guest solo profile, independent of host or previous local seats',()=>{
 const keys=fixture([{dev:'pad'},{dev:'kb2'}],'client','kbm');
 assert.deepEqual(keys(1,{wpn:{}},false)[1],['Q','Fire']);
});
