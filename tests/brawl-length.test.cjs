'use strict';
// Pie Heist, Chicken Racing, Last Knight Standing, Hot Pie and the Duel used to be over in 20 to 60 seconds. These keep them a proper round.
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8'),ribbon=require('../game/match-ribbon.js'),Ledger=require('../game/ledger.js'),sim=require('./arena-sim.cjs');
const arena=sim.open(root,code=>code.replaceAll('endMatch()','(G.over=true)'));
const [laps,pies,lives]=page.match(/const RACE_LAPS=(\d+),PIES=(\d+),LIVES=(\d+);/).slice(1).map(Number),said=['none','one','two','three','four','five','six','seven','eight','nine'];
const desc=m=>new RegExp('\\n '+m+":\\{name:'[^']*',desc:'([^']*)'").exec(page)[1];
test('every place that names the target names the one the game uses',()=>{
 const word=n=>new RegExp('\\b'+said[n]+'\\b','i');
 a.match(desc('race'),word(laps));a.match(desc('heist'),new RegExp('First to '+pies+'\\.'));a.match(desc('lks'),word(lives));a.match(/id="quickDuel"[^\n]*/.exec(page)[0],word(lives));
 const me={laps:2,cp:1,team:'red'},race={mode:'race',cps:[{},{}],ents:[]},heist={mode:'heist',pies:[{team:'red',home:true},{team:'blue'}]};
 a.match(ribbon.orders(race,me)[0],new RegExp('^Lap 3 / '+laps+' '));a.match(ribbon.orders(race,{...me,laps:laps})[0],new RegExp('^Lap '+laps+' / '+laps+' '),'and never one lap too many');
 a.match(ribbon.orders(race,null)[0],word(laps));a.match(ribbon.orders(heist,me)[0],new RegExp('First to '+pies+'$'));a.match(ribbon.orders(heist,null)[0],word(pies));
 const source=fs.readFileSync(path.join(root,'game/match-ribbon.js'),'utf8');a.ok(source.includes("race?'"+laps+" LAPS'"));a.equal(source.split('Math.min('+laps+',p.laps+1)').length,3);
});
const played=(mode,o={})=>[1000,1111,1222].map(seed=>{let G;sim.round(arena,{seed,diff:'medium',map:sim.maps[seed%6],mode,length:180,watch:g=>{G=g},...o});return G;});
const middle=list=>list.map(G=>G.clock).sort((x,y)=>x-y)[1];
for(const [mode,least,o] of [['heist',75],['race',55],['lks',60],['hotpie',60],['lks',32,{knights:2}]])test((o?'a duel':mode)+' is a proper round, and still ends before the clock',()=>{
 const list=played(mode,o),t=middle(list);a.ok(t>=least&&t<=175,(o?'duel':mode)+' took '+list.map(G=>Math.round(G.clock)));
 if(mode==='race')for(const G of list){const first=G.ents.find(e=>e.finished);a.equal(first.laps,laps);a.ok(G.ents.every(e=>e===first||e.score<first.score),'the winner scores the most, however slow the race was');}
 if(mode==='lks')for(const G of list)a.ok(G.ents.every(e=>e.lives<=lives));
});
test('a finish counts for more than any unfinished race, even at the last second of the longest match',()=>{
 const line=/e\.score=(e\.laps\*4\+e\.cp\+[^;]*);/.exec(page)[1],score=e=>Function('e','return '+line)(e);
 a.ok(score({laps,cp:0,finished:599})>score({laps:laps-1,cp:3,finished:0}));
});
test('an old four-lap time stays in the save but is not the one to beat',()=>{
 const old={best:{race:{mark:31,by:'You',map:'Rooftop'}}},r=Ledger.apply(old,{id:'x',mode:'race',length:180,map:'Rooftop',mapKey:'roof',players:[{name:'You',mark:72,won:true}],deeds:[]});
 a.equal(r.news.first,true);a.equal(r.table.best.race.mark,31);a.equal(r.table.best[Ledger.slot('race',180)].mark,72);
 a.match(page,/k=>m==='race'\?k===CKLedger\.slot\(m\)/,'and the ledger page shows the new one');
});
