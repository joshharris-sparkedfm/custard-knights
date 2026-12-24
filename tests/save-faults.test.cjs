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
 const r=end(t,{id:'bake',wave:9});a.deepEqual([r.before,r.beaten],[4,true]);a.deepEqual(plain(r.table.runs),{});
});
test('a new best is measured against the same number of people, whoever comes back to the watch',()=>{
 const start=()=>end(end(null,{id:'one',wave:3}).table,{id:'four',wave:12,players:4}).table;
 let t=hold(start(),{id:'w',wave:2});t=hold(t,{id:'w',wave:6,players:4});let r=end(t,{id:'w',wave:6,players:4});a.deepEqual([r.before,r.beaten],[12,false]);
 t=end(end(null,{id:'one',wave:12}).table,{id:'four',wave:3,players:4}).table;t=hold(t,{id:'w',wave:2});t=hold(t,{id:'w',wave:8,players:4});r=end(t,{id:'w',wave:8,players:4});a.deepEqual([r.before,r.beaten],[3,true]);
 // One, then four, then one again: what one person held earlier tonight is not the mark to beat.
 t=hold(start(),{id:'w',wave:5});t=hold(t,{id:'w',wave:6,players:4});r=end(t,{id:'w',wave:6});a.deepEqual([r.before,r.beaten],[3,true]);
});
test('each kitchen keeps one note, whatever is started and left in the others, and rubbish is thrown away',()=>{
 let t=end(null,{id:'first',wave:4}).table;t=hold(t,{id:'bake',wave:9});for(let i=0;i<20;i++)t=hold(t,{id:'w'+i,wave:2,kitchen:['hightea','shoulder'][i%2]});
 a.deepEqual(Object.keys(t.runs).sort(),['bakehouse','hightea','shoulder']);const r=end(t,{id:'bake',wave:9});a.deepEqual([r.before,r.beaten],[4,true]);
 a.deepEqual(Object.keys(r.table.runs).sort(),['hightea','shoulder'],'finishing one leaves the others waiting');
 for(const runs of [null,7,'x',[{id:'a'}],{bakehouse:null},{bakehouse:{}},{bakehouse:{id:7}},{bakehouse:{id:'a',before:'x',from:-1}},{cellar:{id:'a'}}])for(const r of Object.values(R.normalize({runs}).runs))a.deepEqual(plain(r),{id:'a',from:0,before:[null,null,null,null]});
});
test('the sergeant and the coop are only beaten if they came',()=>{
 const round=(completed,roast)=>F.round(F.normalize({got:{'oven-pilot':{n:1},'oven-fine':{n:1}}}),{id:'x'+completed+roast,kind:'horde',mine:[{id:0,name:'',score:0,hens:0,work:0,deaths:0}],watch:{completed,near:false,wood:0,roast}});
 a.ok(round(5,[]).state.got['oven-peck']);a.ok(!round(5,[5]).state.got['oven-peck']);a.ok(round(5,[10]).state.got['oven-peck']);
 a.ok(!round(10,[10]).state.got['oven-coop']);
 // Ask the kitchen itself: on a later watch the Roast takes one of the two, and never on a first.
 const s=H.create({x:206,y:440},['wall','wall','cannon','trap','trap','trap'].map((kind,i)=>({kind,x:400+i,y:240})),9);a.deepEqual([5,10].filter(n=>H.guest(s,n)),[]);H.menu(s);a.equal([5,10].filter(n=>H.guest(s,n)).length,1);
 a.match(read('game/finds-ui.js'),/roast:\[5,10\]\.filter\(n=>root\.CKHorde\?\.guest\(s,n\)\)/);
});
test('a close shave counts before the oven is mended, survives a break, and is not carried into the night',()=>{
 const sites=['wall','wall','cannon','trap','trap','trap'].map((kind,i)=>({kind,x:400+i,y:240}));
 for(const [wave,hp,near] of [[5,4,1],[5,6,undefined],[9,5,1],[10,2,1]]){
  const s=H.create({x:206,y:440},sites,9);Object.assign(s,{wave,completed:wave-1,phase:'wave',pending:0,hens:[],show:0,time:60});s.oven.hp=hp;let now='';for(let i=0;i<400&&now!=='build';i++)now=H.tick(s,1/30);
  a.equal(now,'build','wave '+wave+' ended');a.equal(s.near,near,'wave '+wave+' on '+hp);
 }
 const s=H.create({x:206,y:440},sites,9);Object.assign(s,{phase:'won',wave:15,completed:15,near:1});a.ok(H.stay(s,3));a.ok(!s.near);
});
const kitchen=()=>{const arena=sim.open(path.join(__dirname,'..')),W=arena.world.CKWatch,C=arena.world.CKHorde;Object.assign(arena.cfg,{players:1,map:'courtyard',mode:'ffa',diff:'easy',length:180});arena.random(()=>.5);
 return {W,start(n=1){arena.newGame(false);const g=arena.G;W.reset(g,77);g.roundId=id(n);C.menu(g.horde);Object.assign(g.horde,{wave:4,completed:3,phase:'build'});for(const w of [2,3])g.horde.picks[w]='wood';return g}}};
test('a saved watch keeps its close shave and the hens already in the book',()=>{
 const {W,start}=kitchen();let g=start(),raw=W.pack(g);a.equal(JSON.parse(raw).near,undefined);a.equal(JSON.parse(raw).counted,undefined,'nothing extra until there is something to say');
 g.horde.near=1;g.ents[0].score=80;g.ents[0].hensCounted=60;raw=W.pack(g);const run=W.unpack(raw);a.equal(run.state.near,1);a.deepEqual(plain(run.counted),[60,0,0,0]);
 g=start();W.resume(g,run);a.deepEqual([g.ents[0].score,g.ents[0].hensCounted],[80,60]);
 for(const bad of [[81,0,0,0],[1],'x',[0,0,0,-1],null])a.equal(W.unpack(JSON.stringify({...JSON.parse(raw),counted:bad})),null);a.equal(W.unpack(JSON.stringify({...JSON.parse(raw),near:2})),null);
});
test('every hen goes in the Big Book once: through breaks, a change of crew, a watch left for good, and the night',()=>{
 const {W,start}=kitchen(),ui=vm.createContext({CKFinds:F,CKFindsArt:{sticker:()=>({setAttribute(){}}),look:()=>({setAttribute(){}})},CKHorde:H,console});
 const el=()=>({children:[],style:{setProperty(){}},append(){},replaceChildren(){},setAttribute(){},classList:{add(){}},hidden:false,textContent:''});ui.document={getElementById:()=>el(),createElement:el};
 vm.runInContext(read('game/finds-ui.js'),ui);let book=F.normalize(null),g=null;
 const page=ui.CKFindsUI.mount({get:()=>book,set:s=>{book=s;return true},game:()=>g,mine:()=>g.ents.filter(e=>e.human),sofa:()=>false,coins:()=>0,seat:()=>1,sfx(){},wear(){},prizeName:()=>'',tip:()=>({})});
 const again=(n,score)=>{const raw=W.pack(g);g=start(n);W.resume(g,W.unpack(raw));g.ents[0].score=score;};
 g=start(1);g.ents[0].score=48;page.held(g);page.held(g);a.equal(book.hens,48,'asked twice at one break');
 again(1,60);a.equal(book.hens,48);page.held(g);a.equal(book.hens,60);
 // Somebody else carries it on. Scores start again and the sixty stay in the book.
 let raw=W.pack(g);g=start(1);g.ents[1].human=2;const run=W.unpack(raw);W.resume(g,run);a.equal(g.horde.changedCrew,true);a.equal(g.ents[0].score,0);g.ents[0].score=3;g.ents[1].score=2;Object.assign(g.horde,{phase:'lost'});page.round();a.equal(book.hens,65);
 // A watch left at a break and never finished.
 g=start(2);g.ents[0].score=10;page.held(g);g=start(3);g.ents[0].score=2;g.horde.phase='lost';page.round();a.equal(book.hens,77);
 // The night goes on under a new round with the same score.
 g=start(4);g.ents[0].score=120;Object.assign(g.horde,{phase:'won',completed:15});page.round();a.equal(book.hens,197);g.roundId=id(5);g.ents[0].score=127;Object.assign(g.horde,{phase:'lost',completed:17,night:{seed:1}});page.round();a.equal(book.hens,204);
 // Practice hens are not hens.
 g=start(6);g.practice=true;g.ents[0].score=50;page.held(g);a.equal(book.hens,204);
});
test('saving at the second try saves the lot, and the night names the right kitchen',()=>{
 a.match(page,/othersFirst\(\);grantMatch\(CKProgress\.apply\(PROG,G\.roundId,G\.earners\)\);\n  if\(!G\.pendingWatch\)\{markWatch\(\);findsUI\.late\(\);/);
 a.match(page,/Best on this door frame: wave '\+\(watchMark\(people\.length,s\.spice,s\.kitchen\)/);
 a.match(read('game/finds-ui.js'),/a\.set\(r\.state\);if\(!r\.applied\)return;/);
 const cut=from=>{const at=page.indexOf(from);a.ok(at>=0,from);return page.slice(at,page.indexOf('\n',at))},store={},c={CKWatchRecords:R,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{if(c.full)throw Error('full');store[k]=v}},full:true,G:{roundId:'r',ents:[{human:1},{}],horde:{completed:7,kills:9,spice:0,kitchen:'hightea'}}};
 vm.createContext(c);vm.runInContext(cut('function markWatch(')+';globalThis.go=markWatch',c);a.ok(c.go().beaten);a.deepEqual(store,{});c.full=false;c.go();a.equal(R.rows(R.read(c.localStorage),0,'hightea')[0].wave,7);a.equal(c.go().applied,false,'asking again changes nothing');
});
// Two tabs on one store, each running the page's own saving code. Only a real browser tells one about the other, so say() does that by hand.
const C=require('../game/campaign.js'),CKProgress=require('../game/progression.js'),CKCollection=require('../game/collection.js');
function tab(store){
 const heard=[],c={CKProgress,CKCollection,CKFinds:F,CKCampaign:C,ADVENTURE:null,G:null,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}},addEventListener:(k,f)=>heard.push(f)};
 const from=page.indexOf('let FINDS=CKFinds.read(localStorage)'),code=page.slice(from,page.indexOf('const tierOf=',from));a.ok(from>0);
 vm.createContext(c);vm.runInContext(code+";globalThis.now=()=>({PROG,COLLECTION,FINDS});globalThis.brawl=n=>{othersFirst();const r=CKProgress.apply(PROG,n,[{id:0,mode:'ffa',coins:12,won:true,parries:0,lava:0,ringouts:0}]);Object.assign(PROG,r.progress);saveProg();};globalThis.first=othersFirst;globalThis.book={"+/set:s=>\{const k=CKFinds\.keep.*?return k\.saved;\}/.exec(page)[0]+","+/tip:\(id,coins\)=>\{.*?return r;\}/.exec(page)[0]+"};",c);
 a.equal(heard.length,1);c.ADVENTURE={campaign:C.create({storage:c.localStorage})};c.say=key=>heard[0]({key});return c;
}
const coins=s=>JSON.parse(s['ck-progress']||'{"earned":0}').earned;
test('two tabs open: neither writes over what the other earned',()=>{
 const store={},one=tab(store),two=tab(store);one.brawl('r1');const each=coins(store);a.ok(each>0);one.brawl('r2');two.brawl('r3');one.brawl('r4');a.equal(coins(store),each*4);a.equal(JSON.parse(store['ck-progress']).matches,4);
 // A chapter saves its sticker first and then its pay. The first must not hide what the other tab earned.
 one.brawl('r5');two.book.set(two.now().FINDS);two.book.tip('finds:c1',25);a.equal(coins(store),each*5+25);one.first();a.equal(one.now().PROG.earned,each*5+25);
 // A full store: what this tab earned and could not save is still its own.
 const s2={},full=tab(s2);full.brawl('a');const had=coins(s2);full.localStorage.setItem=()=>{throw Error('full')};full.brawl('b');a.equal(full.now().PROG.earned,had*2);full.first();a.equal(full.now().PROG.earned,had*2);
 // The book, and rubbish.
 store[F.KEY]=JSON.stringify({got:{'went-floor':{n:2}}});one.say(F.KEY);a.equal(one.now().FINDS.got['went-floor'].n,2);store['ck-progress']='{';one.say('ck-progress');a.equal(one.now().PROG.earned,0);
});
test('a wipe in one tab is a wipe in all of them',()=>{
 const store={},other=tab(store);other.brawl('r1');other.ADVENTURE.campaign.assist(true);a.ok(store[C.KEY]);
 for(const k of Object.keys(store)){delete store[k];other.say(k)}a.deepEqual(store,{},'reading must never write');a.equal(other.now().PROG.earned,0);a.equal(other.ADVENTURE.campaign.save.assist,false);
 // Never under somebody in the middle of a chapter.
 const busy=tab(store);busy.ADVENTURE.campaign.assist(true);busy.G={campaign:true};delete store[C.KEY];busy.say(C.KEY);a.equal(busy.ADVENTURE.campaign.save.assist,true);
 // And the wipe itself says so, last of all, so every other tab starts again with nothing to write.
 const heard=[],calls=[],root={localStorage:{removeItem:k=>calls.push('-'+k),setItem:k=>calls.push('+'+k)},sessionStorage:{removeItem(){}},Storage:function(){},location:{reload:()=>calls.push('reload')},addEventListener:(k,f)=>k==='storage'&&heard.push(f)};
 const about=read('game/about.js');a.ok(about.indexOf("setItem('ck-wiped'")>about.indexOf('removeItem(key)'));a.match(about,/if\(e\.key==='ck-wiped'&&e\.newValue\)leave\(\)/);
});
test('Faction Front reads its purse again before it adds a battle',()=>{a.match(read('game/mass-battle-ui.js'),/function earnHonours\(me\)\{\n   if\(career&&stored\)loadHonours\(\);/)});
// Codex found the first of these on 24th December: Story open in two windows, won in one, lost in the other, and the spoons were gone.
const Tale=require('../game/campaign.js');
function windows(first={}){
 const store={text:Object.keys(first).length?JSON.stringify(first):null,full:false},storage={getItem:()=>store.text,setItem:(k,v)=>{if(store.full)throw Error('full');store.text=v}};
 const open=()=>{const c=Tale.create({storage}),api={makeKnight:p=>({r:22,fx:{},...p}),redraw(){},steer(){},hurt(){}};
  return {c,play(chapter,name,resume=false){c.begin(chapter,{roundId:name,ents:[api.makeKnight({id:0,human:1,hp:3})],flows:new Map()},api,resume);return c}}};
 return {store,open,at:()=>normal(store.text)};
}
const normal=text=>Tale.normalize(JSON.parse(text||'{}')),won=(...ids)=>Object.fromEntries(ids.map(k=>[k,{spoons:[true,false,false],attempts:1,best:50,assisted:false}]));
const before=k=>{const out=[];const walk=x=>{for(const r of Tale.byId[x].requires)if(!out.includes(r)){walk(r);out.push(r)}};walk(k);return won(...out)};
test('Story in two windows: a loss in one never wipes out a win in the other',()=>{
 const w=windows(),one=w.open(),two=w.open();one.play('banquet','one');two.play('banquet','two');one.c.finish(true);a.deepEqual(w.at().results.banquet.spoons,[true,true,true]);
 two.c.finish(false,'out of time');const r=w.at().results.banquet;a.deepEqual([r.spoons,r.attempts],[[true,true,true],2]);
 // And the other way round, in another chapter altogether.
 one.play('banquet','three');two.play('puddings','four');two.c.stop();const next=Tale.nodes.find(n=>n.id!=='banquet'&&Tale.unlocked(w.at(),n.id)).id;two.play(next,'five');one.c.finish(false,'out of time');a.equal(w.at().results.banquet.attempts,3);two.c.finish(false,'out of time');a.equal(w.at().results.banquet.attempts,3);a.equal(w.at().results[next].attempts,1);
});
test('Story in two windows: each fight keeps its own checkpoint, and an idle window never loses a newer one',()=>{
 const w=windows({results:before('rind')}),one=w.open(),two=w.open();two.play('banquet','two');one.play('rind','one');one.c.save.checkpoint={id:'rind',phase:1};one.c.assist(false);a.deepEqual(w.at().checkpoint,{id:'rind',phase:1});
 two.c.finish(false,'out of time');a.deepEqual(w.at().checkpoint,{id:'rind',phase:1},'a loss somewhere else leaves it alone');
 two.play('rind','three');a.equal(w.at().checkpoint,null,'started again from the top');const r=one.c.finish(false,'fell');a.deepEqual(r.checkpoint,{id:'rind',phase:1},'the fight that reached it can go back to it');
});
test('Story in two windows: a wipe stays wiped',()=>{
 const w=windows({results:before('rind')}),one=w.open();one.play('rind','one');w.store.text=null;one.c.finish(false,'fell');a.deepEqual(plain(w.at().results),{});a.equal(w.at().checkpoint,null);
 const x=windows({results:won('banquet','puddings','guard')}),two=x.open();two.play('banquet','two');x.store.text=null;two.c.finish(true);a.deepEqual(Object.keys(x.at().results),['banquet'],'only what was won since');
});
test('Story in two windows: a win saved early counts once, whatever the other window did with that chapter',()=>{
 const w=windows({results:before('biscuit')}),one=w.open(),two=w.open();const early=(o,name,n)=>{o.play('biscuit',name);o.c.run.reflects=n;o.c.run.elapsed=20;o.c.tick(1/60)};
 early(one,'one',3);a.deepEqual([w.at().results.biscuit.spoons,w.at().results.biscuit.attempts],[[true,false,false],1]);
 two.c.assist(true);one.c.run.reflects=5;let r=one.c.finish(true);a.deepEqual([w.at().results.biscuit.spoons,w.at().results.biscuit.attempts,r.added],[[true,true,true],1,[0,1,2]],'a setting changed next door takes nothing away');a.equal(w.at().assist,false,'the fight kept its own settings');
 const y=windows({results:before('biscuit')}),p=y.open(),q=y.open();early(p,'one',3);q.play('biscuit','two');q.c.run.reflects=5;q.c.run.elapsed=9;q.c.run.hits=1;q.c.finish(true);p.c.run.hits=1;r=p.c.finish(true);
 a.deepEqual([y.at().results.biscuit.spoons,y.at().results.biscuit.attempts,y.at().results.biscuit.best],[[true,true,false],2,9]);a.deepEqual(r.added,[0]);
});
test('Story in two windows: what a full disk refused is kept and written later, on top of what the other won',()=>{
 const w=windows(),one=w.open(),two=w.open();one.play('banquet','one');w.store.full=true;one.c.finish(true);a.ok(one.c.saveError);a.equal(normal(w.store.text).results.banquet,undefined);
 w.store.full=false;two.play('banquet','two');two.c.finish(false,'out of time');one.c.assist(false);a.ok(!one.c.saveError);a.deepEqual(w.at().results.banquet.spoons,[true,true,true]);
});
test('Story in two windows: leaving a chapter shows what the other has won',()=>{
 const w=windows(),one=w.open(),two=w.open();two.play('banquet','two');one.play('banquet','one');one.c.finish(true);two.c.stop();a.equal(two.c.save.results.banquet?.spoons[0],true);
});
