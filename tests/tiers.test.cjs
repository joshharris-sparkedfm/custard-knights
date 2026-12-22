'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),P=require('../game/progression.js');
const row=(coins,o={})=>[{id:0,mode:'ffa',won:false,coins,...o}];
test('the page and the tier rules hold the same eighteen prizes',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),list=JSON.parse(html.match(/TRACK=(\[\[.*?\]\])/)[1].replaceAll("'",'"'));
 a.deepEqual(list.map(x=>x.join(':')),P.track);
});
test('a tier never pays out a prize that was already won',()=>{
 let p=P.apply(null,'w',row(8,{won:true})).progress;a.deepEqual(p.unlocked,['blade:wooden']);
 const r=P.apply(P.apply(p,'x',row(20)).progress,'y',row(30));
 a.equal(r.after,2);a.deepEqual(r.got,[['chick','rooster']]);
});
test('all eighteen prizes arrive once each, with something at every tier until they run out',()=>{
 let p=P.apply(null,'first',row(0,{won:true})).progress;const seen=new Set(p.unlocked);
 for(let i=0;i<18;i++){const r=P.apply(p,'r'+i,row(25));p=r.progress;for(const x of r.got.map(x=>x.join(':'))){a.ok(!seen.has(x),x+' paid twice');seen.add(x)}if(i<17)a.ok(r.got.length,'tier '+(i+1)+' was empty')}
 a.equal(seen.size,18);
});
test('a prize won early survives saving and loading',()=>{
 const p=P.normalize(JSON.parse(JSON.stringify({unlocked:['chick:custard','blade:excalibur']})));a.deepEqual(p.unlocked,['chick:custard']);
});
