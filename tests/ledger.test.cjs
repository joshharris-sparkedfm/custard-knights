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
 assert.equal(r.table.best[L.slot('race')].mark,61.24);assert.match(r.news.text,/61\.2 seconds\. 8\.8 seconds off/);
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
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r',''),css=fs.readFileSync(path.join(__dirname,'../game/ledger.css'),'utf8');
test('one of a thing is one round and one win',()=>{
 assert.deepEqual([0,1,2].map(n=>L.plural(n,'round')),['rounds','round','rounds']);assert.equal(L.plural(1,'win'),'win');
 const open=page.slice(page.indexOf('function openLedger('),page.indexOf('\nfunction finalResults('));
 assert.doesNotMatch(open,/\[t\.rounds,'rounds'\]|\[sum\(t\.wins\),'wins'\]/);assert.match(open,/plural\(t\.rounds,'round'\)/);assert.match(open,/plural\(sum\(t\.wins\),'win'\)/);assert.match(open,/plural\(t\.wins\[m\],'win'\)/);
});
test('every title has its own seal in the picture, in wax and pressed',()=>{
 // Eight across, three rows of wax and the same three pressed into paper.
 assert.ok(A.TITLES.length<=24,'draw more seals before adding a title');
 const file=fs.readFileSync(path.join(__dirname,'../game/seals.webp')),at=file.indexOf('VP8X');assert.ok(at>0);
 const wide=1+file.readUIntLE(at+12,3),high=1+file.readUIntLE(at+15,3);assert.equal(wide/8,high/6,'square cells, 8 by 6');
 assert.match(css,/calc\(8\*var\(--s\)\) calc\(6\*var\(--s\)\)/);
 for(const f of ['parchment.webp','seals.webp'])assert.ok(css.includes('url('+f+')'),f);
});
test('a rival is painted once, looks the same every time and never like the next one',()=>{
 const code=page.slice(page.indexOf('const COURT={'),page.indexOf('\nfunction openLedger(')).replace('const COURT=','var COURT='),one=n=>page.match(new RegExp('const '+n+'=(\\[.*?\\]);'))[1];
 const drawn=[],walls=[],c={window:{devicePixelRatio:2},NAMES:eval(one('NAMES')),ctx:null,live:true,liveCast:()=>c.live,stageCast(){},mkKnight:o=>o,
  drawKnight:e=>drawn.push(e),document:{createElement:()=>({setAttribute(){},getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){if(typeof this.fillStyle==='string')walls.push(this.fillStyle)},setTransform(){}})})}};
 vm.createContext(c);vm.runInContext(code,c);
 const all=c.NAMES,first=c.rivalFace(all),again=c.rivalFace(all);
 assert.equal(drawn.length,all.length,'the second look costs nothing');assert.equal(first(all[0]),again(all[0]));
 assert.equal(new Set(drawn.map(e=>e.house+JSON.stringify(e.kit)+e.color)).size,all.length);
 assert.equal(c.ctx,null,'the game canvas is handed back');
 // Told apart at a glance, 50 px across: another wall behind them, and another
 // pudding, helm or metal on their head. The old ones shared all of it.
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),apart=(a,b)=>Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));
 assert.deepEqual(Object.keys(c.COURT).sort(),[...all].sort(),'one look for every bot');assert.equal(walls.length,all.length);
 for(const [i,a] of all.entries())for(const [j,b] of all.entries())if(i<j){
  const [x,y]=[c.COURT[a],c.COURT[b]],head=[0,1,3].filter(k=>x[k]!==y[k]).length;assert.ok(apart(walls[i],walls[j])>=45,a+' and '+b+' share a wall '+apart(walls[i],walls[j]).toFixed());assert.ok(head>=1&&(x[0]!==y[0]||x[1]!==y[1]),a+' and '+b);
 }
 const trio=['Earl Grey','Count Custard','Baron Von Bap'].map(n=>c.COURT[n]);for(const k of [0,1,3,7])assert.equal(new Set(trio.map(t=>t[k])).size,3,'the three who used to look alike');
});
test('ink on the parchment is dark enough to read',()=>{
 const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 const paper=lum('#d9c08e');// the darkest part of a page that carries words
 for(const name of ['ink','faint','red']){const c=css.match(new RegExp('--'+name+':(#[0-9a-f]{6})'))[1],ratio=(paper+.05)/(lum(c)+.05);assert.ok(ratio>=4.5,name+' '+ratio.toFixed(2))}
});
test('Films wears the crimson and gold of the ledger',()=>{
 const rules=page.split('\n').filter(l=>/^(#cinema|\.ck-reel|@media.*\.ck-reel)/.test(l)).join('\n');
 assert.ok(rules.length>800);assert.match(rules,/great-hall\.webp/);assert.match(rules,/#bd8750/);
 // The frame must not cost the film any size: these are what it had before. --big is only set by Large text.
 assert.doesNotMatch(page,/(?:^|\n):root\{[^}]*--big:/);const normal=rules.replaceAll('/var(--big,1)','');
 for(const room of ['216px','156px'])assert.ok(normal.includes('calc((100vh - '+room+')*1.778)'),room);
 assert.match(rules,/\.ck-reel\{display:grid;grid-template-columns:minmax\(0,1fr\)/,'nothing may push the page sideways');
 for(const old of ['#51314a','#160f22','#392650','#af8395','#ffcf62'])assert.ok(!rules.includes(old),old);
 // No colour in these rules may be a purple: blue must never lead red, near black aside.
 for(const [hex] of rules.matchAll(/#[0-9a-f]{6}/g)){const [r,,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));assert.ok(b<=r+4,hex)}
});
test('Story chapters, spoons and tries reach the ledger page, old saves included',()=>{
 const C=require('../game/campaign.js'),win=(id,spoons,attempts)=>[id,{spoons,attempts,best:60,assisted:false}];
 const save=C.normalize({results:Object.fromEntries([win('banquet',[true,true,false],3),win('puddings',[true,false,false],1),win('guard',[false,false,false],2)])});
 assert.deepEqual(L.story?.(save),{done:2,spoons:3,tries:6});
 for(const bad of [undefined,null,{},{results:null},{results:{banquet:null,guard:{spoons:'yes',attempts:-4}}}])assert.deepEqual(L.story(bad),{done:0,spoons:0,tries:0});
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').replaceAll('\r','');
 const node=()=>({kids:[],get children(){return this.kids},append(...k){this.kids.push(...k)},replaceChildren(...k){this.kids=k},style:{setProperty(){}},get words(){return [this.textContent,...this.kids.map(k=>k.words)].filter(Boolean).join(' ')}}),boxes={};
 const start=page.indexOf('function openLedger('),run=new Function('$','document','localStorage','CKLedger','CKWatchRecords','CKHorde','CKAwards','CKCampaign','CKCookbook','findsUI','MODES','MAPS','ADVENTURE','showScreen','rivalFace','othersFirst',page.slice(start,page.indexOf('\n}',start)+2)+'\nopenLedger();');
 const kept={},storage={getItem:k=>kept[k]??null,setItem(){throw Error('opening the ledger must not write')}};kept[L.KEY]=JSON.stringify(L.apply(L.apply(null,round()).table,round({players:[{name:'You',mark:2}]})).table);
 run(id=>boxes[id]??=node(),{createElement:node},storage,L,{read:()=>({}),rows:()=>[{wave:0}]},{SPICES:[{name:'Mild'},{name:'Hot'},{name:'Extra hot'}]},A,C,{page(){}},{page(){}},{ffa:{name:'Free-for-all'}},{courtyard:1},{campaign:{save}},()=>{},()=>node,()=>{});
 assert.ok(boxes.ledgerBest.kids.some(r=>r.words==='Story 2/8 chapters 3 spoons'),boxes.ledgerBest.words);
 assert.match(boxes.ledgerSum.words,/^8 rounds 3 wins /);
});
test('Back and the title stay in view however far down the book you are',()=>{
 const sheet=css.replaceAll('\r',''),head=sheet.match(/^#ledger \.head\{([\s\S]*?)\}/m)[1];assert.match(head,/position:sticky;top:0;z-index:[2-9]/);assert.match(head,/background:[^;]*parchment/,'the pages must not show through it');
 assert.match(sheet,/#ledger>\.panel\{[\s\S]*?overflow:hidden auto/);assert.match(sheet,/scroll-padding-top:calc\(58px/,'a tab you step to with a pad must not stop underneath it');
 assert.match(sheet,/#ledger \.head \.btn\{[^}]*min-height:44px/);
 const book=page.slice(page.indexOf('<div class="book">'));assert.ok(book.indexOf('data-back')<book.indexOf('<section'),'and it is inside the part that scrolls');
});
