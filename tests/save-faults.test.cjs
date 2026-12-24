'use strict';
// Faults found by hunting through every save in the joined Beta 149 on 24th December 2026. Each of these happened.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html');
const R=require('../game/watch-records.js'),P=require('../game/pantry-upgrades.js'),F=require('../game/finds.js'),H=require('../game/horde.js'),sim=require('./arena-sim.cjs');
const plain=x=>JSON.parse(JSON.stringify(x)),id=n=>String(n).repeat(8)+'-1111-4111-8111-111111111111';
const hold=(t,o)=>R.hold(t,{players:1,foes:9,...o}).table,end=(t,o)=>R.apply(t,{players:1,foes:9,...o});
test('waves held in any kitchen open the dishes that ask for them',()=>{
 for(const kitchen of [undefined,'hightea','shoulder']){const t=end(null,{id:'k',wave:12,kitchen,spice:1}).table,left=P.book.shut(null,t).filter(l=>/wave/i.test(l.say));a.deepEqual(plain(left),[],kitchen);}
 a.ok(P.book.shut(null,end(null,{id:'k',wave:4,kitchen:'hightea'}).table).some(l=>/wave/i.test(l.say)&&l.now===4));
});
test('a watch left waiting in one kitchen still knows its best after another was played',()=>{
 let t=end(null,{id:'first',wave:4}).table;t=hold(t,{id:'bake',wave:9});t=hold(t,{id:'tea',wave:1,kitchen:'hightea'});t=end(t,{id:'tea',wave:1,kitchen:'hightea'}).table;
 const r=end(t,{id:'bake',wave:9});a.deepEqual([r.before,r.beaten],[4,true]);a.deepEqual(r.table.runs,[]);
});
test('a new best is measured against the same number of people, whoever comes back to the watch',()=>{
 const start=()=>end(end(null,{id:'one',wave:3}).table,{id:'four',wave:12,players:4}).table;
 let t=hold(start(),{id:'w',wave:2});t=hold(t,{id:'w',wave:6,players:4});let r=end(t,{id:'w',wave:6,players:4});a.deepEqual([r.before,r.beaten],[12,false]);
 t=end(end(null,{id:'one',wave:12}).table,{id:'four',wave:3,players:4}).table;t=hold(t,{id:'w',wave:2});t=hold(t,{id:'w',wave:8,players:4});r=end(t,{id:'w',wave:8,players:4});a.deepEqual([r.before,r.beaten],[3,true]);
 // One, then four, then one again: what one person held earlier tonight is not the mark to beat.
 t=hold(start(),{id:'w',wave:5});t=hold(t,{id:'w',wave:6,players:4});r=end(t,{id:'w',wave:6});a.deepEqual([r.before,r.beaten],[3,true]);
});
test('the notes for waiting watches stay few and survive rubbish',()=>{
 let t=null;for(let i=0;i<20;i++)t=hold(t,{id:'w'+i,wave:2});a.equal(t.runs.length,6);
 for(const runs of [null,7,'x',[null],[{}],[{id:7}],[{id:'a',before:'x',from:-1}]])a.ok(R.normalize({runs}).runs.every(r=>r.before.length===4&&r.from===0));
});
test('the sergeant and the coop are only beaten if they came',()=>{
 const round=(completed,roast)=>F.round(F.normalize({got:{'oven-pilot':{n:1},'oven-fine':{n:1}}}),{id:'x'+completed+roast,kind:'horde',mine:[{id:0,name:'',score:0,hens:0,work:0,deaths:0}],watch:{completed,near:false,wood:0,roast}});
 a.ok(round(5,[]).state.got['oven-peck']);a.ok(!round(5,[5]).state.got['oven-peck']);a.ok(round(5,[10]).state.got['oven-peck']);
 a.ok(!round(10,[10]).state.got['oven-coop']);
 // Ask the kitchen itself: on a later watch the Roast takes one of the two, and never on a first.
 const s=H.create({x:206,y:440},['wall','wall','cannon','trap','trap','trap'].map((kind,i)=>({kind,x:400+i,y:240})),9);a.deepEqual([5,10].filter(n=>H.guest(s,n)),[]);H.menu(s);a.equal([5,10].filter(n=>H.guest(s,n)).length,1);
 a.match(read('game/finds-ui.js'),/roast:\[5,10\]\.filter\(n=>root\.CKHorde\?\.guest\(s,n\)\)/);
});
test('a break keeps the close shave, and the night never counts the day twice',()=>{
 const arena=sim.open(path.join(__dirname,'..')),W=arena.world.CKWatch,C=arena.world.CKHorde;Object.assign(arena.cfg,{players:1,map:'courtyard',mode:'ffa',diff:'easy',length:180});arena.random(()=>.5);
 const start=()=>{arena.newGame(false);const g=arena.G;W.reset(g,77);g.roundId=id(1);return g};
 let g=start();C.menu(g.horde);Object.assign(g.horde,{wave:4,completed:3,phase:'build',near:g.roundId});for(const w of [2,3])g.horde.picks[w]='wood';
 let raw=W.pack(g),run=W.unpack(raw);a.equal(JSON.parse(raw).near,1);a.equal(run.state.near,id(1));a.equal(run.counted,undefined);
 g.horde.near=id(9);a.equal(JSON.parse(W.pack(g)).near,undefined,'an older watch is not this one');
 g.horde.near=null;g.ents[0].score=80;g.ents[0].hensCounted=60;raw=W.pack(g);run=W.unpack(raw);a.deepEqual(plain(run.counted),[60,0,0,0]);
 g=start();W.resume(g,run);a.deepEqual([g.ents[0].score,g.ents[0].hensCounted],[80,60]);
 for(const bad of [[81,0,0,0],[1],'x',[0,0,0,-1],null])a.equal(W.unpack(JSON.stringify({...JSON.parse(raw),counted:bad})),null);a.equal(W.unpack(JSON.stringify({...JSON.parse(raw),near:2})),null);
});
test('saving at the second try saves the lot, and the night names the right kitchen',()=>{
 a.match(page,/if\(!G\.pendingWatch\)\{if\(G\.horde\.record\?\.applied\)CKWatchRecords\.write\(localStorage,G\.horde\.record\.table\);findsUI\.late\(\);/);
 a.match(page,/Best on this door frame: wave '\+\(watchMark\(people\.length,s\.spice,s\.kitchen\)/);
 a.match(read('game/finds-ui.js'),/a\.set\(r\.state\);if\(!r\.applied\)return;/);
});
test('what another tab saves is read at once, so a round here cannot write over it, and a wipe stays wiped',()=>{
 const code=page.slice(page.indexOf("addEventListener('storage'"),page.indexOf('const tierOf=')),store={},heard=[],story=[];
 const c={CKProgress:require('../game/progression.js'),CKCollection:require('../game/collection.js'),CKFinds:F,CKCampaign:{KEY:'ck-campaign-v1'},ADVENTURE:{campaign:{restore:x=>story.push(x)}},G:null,localStorage:{getItem:k=>store[k]??null},addEventListener:(k,f)=>heard.push(f)};
 vm.createContext(c);vm.runInContext('let PROG=CKProgress.normalize(null),COLLECTION=CKCollection.normalize(),FINDS=CKFinds.normalize(null);'+code+';globalThis.now=()=>({PROG,COLLECTION,FINDS});',c);a.equal(heard.length,1);const say=key=>heard[0]({key});
 store['ck-progress']=JSON.stringify({...c.CKProgress.normalize(null),earned:90});say('ck-progress');a.equal(c.now().PROG.earned,90);
 store[F.KEY]=JSON.stringify({got:{'went-floor':{n:2}}});say(F.KEY);a.equal(c.now().FINDS.got['went-floor'].n,2);say('something-else');a.deepEqual(story,[]);
 store['ck-campaign-v1']='{"whisk":"joined"}';say('ck-campaign-v1');a.deepEqual(plain(story),[{whisk:'joined'}]);c.G={campaign:true};say('ck-campaign-v1');a.equal(story.length,1,'never under somebody playing a chapter');
 c.G=null;for(const k of Object.keys(store))delete store[k];say(null);a.equal(c.now().PROG.earned,0);a.deepEqual(plain(c.now().FINDS.got),{});
 store['ck-progress']='{';say('ck-progress');a.equal(c.now().PROG.earned,0,'rubbish changes nothing');
 // The Front keeps a purse of its own.
 a.match(read('game/mass-battle-ui.js'),/function earnHonours\(me\)\{\n   if\(career&&stored\)loadHonours\(\);/);
});
