'use strict';
// One saved Horde run for each kitchen. Trying the new kitchen used to wipe a wave 6 run in the old one.
const test=require('node:test'),a=require('node:assert/strict'),sim=require('./arena-sim.cjs'),path=require('node:path');
const arena=sim.open(path.join(__dirname,'..')),world=arena.world,W=world.CKWatch,KEYS={bakehouse:'ck-oven-watch-1',hightea:'ck-oven-watch-2',shoulder:'ck-oven-watch-3'};
const plain=x=>JSON.parse(JSON.stringify(x)),id=n=>String(n).repeat(8)+'-1111-4111-8111-111111111111';
let clock=1000;
function shop(){clock=1000;const m={};world.localStorage={getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}};world.Date.now=()=>clock++;return m;}
function run(kitchen,wave,n){
 Object.assign(arena.cfg,{players:1,map:'courtyard',mode:'ffa',diff:'easy',length:180});arena.random(()=>.5);arena.newGame(false);const g=arena.G;
 W.reset(g,77+n,kitchen);g.roundId=id(n);const s=g.horde;world.CKHorde.menu(s);Object.assign(s,{wave,completed:wave-1,phase:'build'});
 for(let w=2;w<wave;w++)s.picks[w]='wood';return g;
}
const waves=()=>plain(Object.fromEntries(Object.entries(W.saved()).map(([k,r])=>[k,r.state.wave])));
test('each kitchen keeps its own run, and playing one leaves the others alone',()=>{
 const m=shop();a.ok(W.remember(run(undefined,6,1)));const first=m[KEYS.bakehouse];
 a.ok(W.remember(run('hightea',3,2)));a.ok(W.remember(run('shoulder',4,3)));
 a.deepEqual(waves(),{bakehouse:6,hightea:3,shoulder:4});a.equal(m[KEYS.bakehouse],first);a.deepEqual(Object.keys(m).sort(),Object.values(KEYS));
 a.ok(W.remember(run('hightea',4,2)));a.deepEqual(waves(),{bakehouse:6,hightea:4,shoulder:4});a.equal(m[KEYS.bakehouse],first);
});
test('with no kitchen named you get the run you played last, and each can be asked for by name',()=>{
 shop();a.equal(W.read(),null);a.equal(W.read([],'hightea'),null);
 W.remember(run(undefined,6,1));W.remember(run('hightea',3,2));a.equal(W.read().id,id(2));W.remember(run(undefined,7,1));a.equal(W.read().id,id(1));
 a.equal(W.read([],'hightea').state.wave,3);a.equal(W.read([],'bakehouse').state.wave,7);a.equal(W.read([],'shoulder'),null);
 a.equal(W.read([id(1)]).id,id(2),'a run already paid for is not offered again');
});
test('finishing or erasing one run clears that one only',()=>{
 const m=shop();W.remember(run(undefined,6,1));W.remember(run('hightea',3,2));W.clear(id(2));a.deepEqual(waves(),{bakehouse:6});a.equal(m[KEYS.hightea],undefined);W.clear(id(9));a.deepEqual(waves(),{bakehouse:6});
});
test('a run saved by an older copy still opens, whichever shelf it is on and with no time on it',()=>{
 const m=shop();W.remember(run('hightea',5,4));const {at,...old}=JSON.parse(m[KEYS.hightea]);a.ok(at>=1000);delete m[KEYS.hightea];m[KEYS.bakehouse]=JSON.stringify(old);
 a.equal(W.read([],'hightea').state.wave,5);a.equal(W.read([],'bakehouse'),null);
 // Once it is played again it moves to its own shelf, and the newer one wins.
 W.remember(run('hightea',6,4));a.equal(W.read([],'hightea').state.wave,6);W.clear(id(4));a.deepEqual(waves(),{});a.deepEqual(m,{});
});
test('a broken shelf costs that kitchen its run and no other',()=>{
 const m=shop();W.remember(run(undefined,6,1));W.remember(run('hightea',3,2));for(const bad of ['{','null','7','{"at":9}']){m[KEYS.hightea]=bad;a.deepEqual(waves(),{bakehouse:6},bad);a.equal(W.read().id,id(1));W.clear(id(5));}
 world.localStorage={getItem(){throw Error('shut')},setItem(){throw Error('shut')},removeItem(){throw Error('shut')}};a.equal(W.read(),null);a.equal(W.remember(run(undefined,6,1)),false);W.clear(id(1));W.jot(run(undefined,6,1));
});

// ---------- the screens, walked through with the page's own functions ----------
const vm=require('node:vm'),fs=require('node:fs'),page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replaceAll('\r','');
const block=head=>{const from=page.indexOf(head);a.ok(from>0,head);return page.slice(from,page.indexOf('\n}',from)+2)},line=head=>{const from=page.indexOf(head);a.ok(from>0,head);return page.slice(from,page.indexOf('\n',from))};
function walk(at='menu'){
 const cells={},$=id=>cells[id]??={id,hidden:true,textContent:'',childNodes:[],focus(){c.document.activeElement=cells[id]}},went=[];let pick=null,dealt=null;
 const c={$,NET:{},PROG:{receipts:[]},PARTY:{seats:[{},{},null,null]},cfg:{spice:0},CKWatch:{read:W.read,saved:W.saved,briefing:()=>'',K:W.K},CKHorde:world.CKHorde,CKCookbook:{row(){}},cueMusic(){},queueMicrotask(){},HERE:'PC',document:{activeElement:null},
  menuFocus:new Map(),screenReturn:new Map(),CKKitchenMenu:{deal:o=>{dealt=o;pick=o.pick;return null}},launchWatch:(couch,run,replace)=>went.push({kitchen:run?run.state.kitchen||'bakehouse':c.watchKitchen||'bakehouse',wave:run?run.state.wave:1,replace,couch}),watchKitchen:undefined,
  visibleScreen:()=>cells[c.at],at,SCREENS:[]};
 c.showScreen=id=>{if(id!==c.at&&['menu','quickRoute'].includes(c.at)&&id!=='menu')c.screenReturn.set(id,c.at);$(c.at).hidden=true;c.at=id;$(id).hidden=false;};$(at).hidden=false;
 vm.createContext(c);vm.runInContext(['function pickKitchen(','function watchChoice(','function cancelReplacement(','function chooseWatch(','function warmWatch('].map(block).join('\n')+'\n'+line('function startKitchen('),c);
 return {c,went,press:id=>$(id).onclick(),text:id=>$(id).textContent,shown:id=>!$(id).hidden,open:(couch=false)=>c.chooseWatch(couch),pick:id=>pick(id),dealt:()=>dealt,back:()=>c.showScreen(c.screenReturn.get(c.at)||'menu')};
}
test('with nothing saved you go straight to the kitchens, and the first press starts',()=>{
 shop();const w=walk();w.open();a.equal(w.c.at,'kitchens');w.pick('hightea');a.deepEqual(plain(w.went),[{kitchen:'hightea',wave:1,replace:null,couch:false}]);
});
test('trying another kitchen wipes nothing and never asks',()=>{
 const m=shop();W.remember(run(undefined,6,1));const before=JSON.stringify(m),w=walk();w.open();a.equal(w.c.at,'ovenReturn');a.match(w.text('warmResume'),/^Return to wave 6/);a.equal(w.text('warmWhere'),'The Bakehouse');a.equal(w.text('warmNew'),'New watch');a.equal(w.text('warmWarning'),'Each kitchen keeps its own save.');
 w.press('warmNew');a.equal(w.c.at,'kitchens');a.deepEqual(Object.keys(w.dealt().saves),['bakehouse']);w.pick('shoulder');a.deepEqual(plain(w.went),[{kitchen:'shoulder',wave:1,replace:null,couch:false}]);a.equal(JSON.stringify(m),before);
});
test('a kitchen with a run in it asks: carry on, or start again after a second press',()=>{
 shop();W.remember(run('hightea',3,2));W.remember(run(undefined,6,1));const w=walk('quickRoute');w.open();w.press('warmNew');w.pick('hightea');
 a.equal(w.c.at,'ovenReturn');a.match(w.text('warmResume'),/^Return to wave 3/);a.equal(w.text('warmWhere'),'High Tea');w.press('warmResume');a.deepEqual(plain(w.went.pop()),{kitchen:'hightea',wave:3,couch:false});
 a.equal(w.text('warmNew'),'Start again');w.press('warmNew');a.match(w.text('warmWarning'),/Erase wave 3/);a.equal(w.text('warmNew'),'Keep save');a.ok(w.shown('warmReplace'));a.deepEqual(w.went,[]);
 w.press('warmNew');a.equal(w.text('warmNew'),'Start again','keeping it puts the same words back');w.press('warmNew');w.press('warmReplace');a.deepEqual(plain(w.went),[{kitchen:'hightea',wave:1,replace:id(2),couch:false}]);
});
test('Back always leads out, never round in a circle',()=>{
 for(const [at,couch] of [['menu',false],['quickRoute',false],['party',true]]){
  shop();W.remember(run(undefined,6,1));const w=walk(at);w.open(couch);w.press('warmNew');w.pick('bakehouse');a.equal(w.c.at,'ovenReturn');w.back();a.equal(w.c.at,'kitchens');w.back();a.equal(w.c.at,at,at);
  w.open(couch);w.back();a.equal(w.c.at,at);
 }
});
test('the cards say what is saved in each kitchen',()=>{
 const code=fs.readFileSync(path.join(__dirname,'../game/kitchen-menu.js'),'utf8');a.match(code,/run\?'Saved: wave '\+run:'New'/);a.match(code,/open&&!been&&!run/,'a kitchen with a run in it is not new');
 a.match(fs.readFileSync(path.join(__dirname,'../game/kitchen-menu.css'),'utf8'),/:is\(\.fresh,\.kept\) \.kitchenNew\{display:block\}/);
});
