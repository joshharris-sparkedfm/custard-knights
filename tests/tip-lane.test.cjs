'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
test('a tip steps clear of every timed bar on the bottom edge',()=>{
 const count=html.match(/const bottomBars=\(\)=>(.+?);\r?\n/),lifts=html.match(/const lift=(\[[\d,]+\])\[bottomBars\(\)\]/);
 assert.ok(count&&lifts,'the tip asks how many bars are up');
 const bars=G=>Function('G','return '+count[1])(G),lift=JSON.parse(lifts[1]);
 assert.equal(bars({}),0);assert.equal(bars({mayhem:{kind:'supply'}}),0);
 assert.equal(bars({ev:{}}),1);assert.equal(bars({rareEvent:{}}),1);assert.equal(bars({ev:{},mayhem:{kind:'bounty'}}),2);
 // Tip card is 40 high round HUD_H-52. Bars start at 26 and 64 up, with a 17 px label 14 above.
 const tipFoot=n=>52+lift[n]-20,labelTop=n=>[0,26,64][n]+14+9;
 for(const n of [1,2])assert.ok(tipFoot(n)>=labelTop(n),n+' bars: '+tipFoot(n)+' against '+labelTop(n));
});
