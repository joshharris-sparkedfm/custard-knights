const {test}=require('node:test');
const assert=require('node:assert/strict');
const bakery=require('../game/bakery-opening.js');

test('two raiders leave one counter clock with the earliest impact, clear of the controls',()=>{
 const q={x:460,y:620,hp:2},bars=[],text=[];
 const r={player:{x:90,y:201},staff:[{name:'Pip',color:'#2ec4b6'}],
  warnings:[{...q,actor:1,max:1.4,t:.35},{...q,actor:2,max:1.4,t:1.33},{actor:3,x:640,y:440,t:.01,max:1}]};
 let cy;
 const c=new Proxy({
  measureText:()=>({width:55}),translate:(_,y)=>cy=y,
  fillText:label=>text.push(label),
  fillRect:(x,y,w,h)=>{if(h===5)bars.push({width:w,bottom:cy+y+h});}
 },{get:(o,k)=>o[k]||(()=>{})});
 bakery.stationName(c,r,q,0);
 assert.deepEqual(text,['Save Pip']);
 assert.deepEqual(bars,[{width:60,bottom:564}]);
 r.warnings.length=0;
 bakery.stationName(c,r,q,0);
 assert.equal(bars.length,1);
 assert.equal(text.at(-1),'Pip');
});