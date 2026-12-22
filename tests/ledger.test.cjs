'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),L=require('../game/ledger.js'),A=require('../game/silly-awards.js');
const round=(o={})=>({id:'r'+Math.random(),mode:'ffa',length:180,map:'Castle Courtyard',mapKey:'courtyard',players:[{name:'You',mark:8,won:true,title:'clean'}],deeds:[],...o});
test('a best is only ever raised, and a near miss says how near',()=>{
 let r=L.apply(null,round());assert.equal(r.news.text,'First mark in the ledger: 8 KOs');
 r=L.apply(r.table,round({players:[{name:'You',mark:7}]}));assert.equal(r.news.text,'Your best is 8 KOs. One short!');assert.equal(r.table.best['ffa:180'].mark,8);
 r=L.apply(r.table,round({players:[{name:'You',mark:11,won:true}]}));assert.equal(r.news.text,'New best: 11 KOs');
});
test('a race best is the fastest time',()=>{
 let r=L.apply(null,round({mode:'race',players:[{name:'You',mark:61.24}]}));r=L.apply(r.table,round({mode:'race',players:[{name:'You',mark:70}]}));
 assert.equal(r.table.best.race.mark,61.24);assert.match(r.news.text,/61\.2 seconds\. 8\.8 seconds off/);
 assert.equal(L.apply(r.table,round({mode:'race',players:[{name:'You',mark:58}]})).news.beaten,true);
});
test('short and long matches keep separate bests',()=>{
 const r=L.apply(L.apply(null,round({length:300,players:[{name:'You',mark:20}]})).table,round({length:90,players:[{name:'You',mark:5}]}));
 assert.equal(r.news.first,true);assert.equal(Object.keys(r.table.best).length,2);
});
test('the same match is never counted twice',()=>{
 const one=round({id:'same'}),r=L.apply(L.apply(null,one).table,one);assert.equal(r.applied,false);assert.equal(r.table.rounds,1);
});
test('rivals remember who owes whom',()=>{
 let t=null,r;for(let i=0;i<4;i++){r=L.apply(t,round({deeds:[{you:false,name:'Baron Von Bap'},{you:false,name:'Baron Von Bap'},{you:true,name:'Sir Loin'}]}));t=r.table}
 assert.deepEqual(t.rivals['Baron Von Bap'],{you:0,them:8});assert.equal(L.nemesis(t).name,'Baron Von Bap');assert.match(r.rival.text,/leads 8 to 0\. You owe them one/);
});
test('one bonk is not called a rivalry',()=>{
 assert.equal(L.apply(null,round({deeds:[{you:false,name:'Earl Grey'}]})).rival,null);
});
test('a damaged or hostile save opens as an empty ledger',()=>{
 for(const bad of [null,5,'x',[],{best:{ffa:{mark:'lots'}},rivals:{'__proto__':{you:1}},wins:{ffa:-3},titles:[1],seen:[{}]}]){const t=L.normalize(bad);assert.deepEqual(t.best,{});assert.equal(t.rounds,0);assert.deepEqual(t.seen,[])}
 assert.equal({}.you,undefined);assert.equal(L.write({setItem(){throw Error('full')}},{}),false);
});
const knights=[{id:0,name:'You',human:1,score:4,walk:200},{id:1,name:'Sir Loin',score:2,walk:90},{id:2,name:'Earl Grey',score:0,walk:20},{id:3,name:'Lady Bug',score:1,walk:120}];
test('every knight gets a different title, and people pick first',()=>{
 const deeds=[{t:1,byId:0,victimId:1,src:'sword'},{t:9,byId:0,victimId:1,src:'pit'},{t:20,byId:1,victimId:2,src:'bombs'},{t:30,byId:0,victimId:3,src:'pit'},{t:40,byId:-1,victimId:2,self:true,src:'bombs'}],a=A.award(knights,deeds);
 assert.equal(a.size,4);assert.equal(new Set([...a.values()].map(x=>x.id)).size,4);assert.equal(a.get(0).name,'Hole Manager');assert.equal(a.get(2).name,'Own Worst Enemy');
});
test('titles hold up with nothing happening and with eight idle knights',()=>{
 const idle=Array.from({length:8},(_,i)=>({id:i,name:'K'+i,score:0,walk:0})),a=A.award(idle,[]);assert.equal(a.size,8);for(const x of a.values())assert.ok(x.name&&x.why);
});
test('a grudge needs three of the same knight',()=>{
 const hit=t=>({t,byId:1,victimId:0,src:'sword'});assert.equal(A.award(knights,[hit(1),hit(9),hit(19)]).get(0).name,'Favourite Snack');assert.notEqual(A.award(knights,[hit(1),hit(9)]).get(0).name,'Favourite Snack');
});
test('every title can be written to the ledger',()=>{
 for(const t of A.TITLES){const r=L.apply(null,round({players:[{name:'You',mark:1,title:t.id}]}));assert.equal(L.normalize(r.table).titles[t.id],1)}
 assert.equal(new Set(A.TITLES.map(t=>t.id)).size,A.TITLES.length);
});
test('Story chapters, spoons and tries reach the ledger page, old saves included',()=>{
 const C=require('../game/campaign.js'),win=(id,spoons,attempts)=>[id,{spoons,attempts,best:60,assisted:false}];
 const save=C.normalize({results:Object.fromEntries([win('banquet',[true,true,false],3),win('puddings',[true,false,false],1),win('guard',[false,false,false],2)])});
 assert.deepEqual(L.story?.(save),{done:2,spoons:3,tries:6});
 for(const bad of [undefined,null,{},{results:null},{results:{banquet:null,guard:{spoons:'yes',attempts:-4}}}])assert.deepEqual(L.story(bad),{done:0,spoons:0,tries:0});
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replaceAll('\r','');
 const node=()=>({kids:[],append(...k){this.kids.push(...k)},style:{setProperty(){}},get words(){return [this.textContent,...this.kids.map(k=>k.words)].filter(Boolean).join(' ')}}),boxes={};
 const start=page.indexOf('function openLedger('),run=new Function('$','document','localStorage','CKLedger','CKWatchRecords','CKHorde','CKAwards','CKCampaign','MODES','MAPS','ADVENTURE','showScreen',page.slice(start,page.indexOf('\n}',start)+2)+'\nopenLedger();');
 const kept={},storage={getItem:k=>kept[k]??null,setItem(){throw Error('opening the ledger must not write')}};kept[L.KEY]=JSON.stringify(L.apply(L.apply(null,round()).table,round({players:[{name:'You',mark:2}]})).table);
 run(id=>boxes[id]??=node(),{createElement:node},storage,L,{read:()=>({}),rows:()=>[{wave:0}]},{SPICES:[{name:'Mild'},{name:'Hot'},{name:'Extra hot'}]},A,C,{ffa:{name:'Free-for-all'}},{courtyard:1},{campaign:{save}},()=>{});
 assert.ok(boxes.ledgerBest.kids.some(r=>r.words==='Story 2/8 chapters 3 spoons'),boxes.ledgerBest.words);
 assert.match(boxes.ledgerSum.words,/^8 rounds 3 wins /);
});
