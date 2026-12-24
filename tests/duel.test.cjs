'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r','');
const source=read('index.html'),fn=name=>source.split('\n').find(l=>l.startsWith('function '+name+'('));
const part=(from,to)=>{const a=source.indexOf(from);assert.ok(a>=0,'missing '+from);return source.slice(a,source.indexOf(to,a));};
const nodes=()=>{const all=new Map();return id=>{if(!all.has(id))all.set(id,{id,hidden:true,textContent:'',style:{},focus(){},querySelector:()=>({})});return all.get(id);};};

test('a duel borrows its rules and gives the saved ones back',()=>{
 const c={cfg:{mode:'heist',bots:'full',map:'bog'},duel:true,lent:null,quickRules:()=>({first:false}),G:null,matchMusic(){},newGame(){c.G={mode:c.cfg.mode,bots:c.cfg.bots};}};vm.createContext(c);
 vm.runInContext('var '+part('DUEL={','\n')+'\nif(!duel){}'+part('else if(duel){','else{newGame(false)'),c);
 assert.equal(c.G.mode,'lks');assert.equal(c.G.bots,'none');assert.equal(c.G.duel,true);assert.equal(c.cfg.mode,'heist');assert.equal(c.cfg.bots,'full');
 c.G=null;c.newGame=()=>{throw Error('no floor');};
 assert.throws(()=>vm.runInContext('if(!duel){}'+part('else if(duel){','else{newGame(false)'),c),/no floor/);assert.equal(c.cfg.bots,'full','a failed start leaves the setup alone');
});
test('a rematch of a duel is a duel, and nothing else becomes one',()=>{
 const run=G=>{const calls=[],c={G,SEATS:null,NET:{},productEvent(){},start:(...a)=>calls.push(a)};vm.createContext(c);vm.runInContext(part('function rematch(){','\n// A match'),c);c.rematch();return calls;};
 assert.deepEqual(run({duel:true,over:true}),[['duel']]);
 assert.equal(run({over:true})[0][0],false);assert.equal(run({horde:{spice:2},over:true})[0][0],true);
});
test('pause offers Restart and Change setup only in a match this PC owns',()=>{
 const $=nodes(),c={$,G:{},NET:{role:null},CUP:null,practice:null,paused:false,menuFocus:new Set(),missingDevices:()=>[],calmCard(){},renderDeviceRecovery(){},clearArenaInput(){},showTouch(){},showScreen(){},matchMusic(){},cueMusic(){},syncRareMusic(){},checkRotate(){}};
 vm.createContext(c);for(const name of ['localMatch','setPause'])vm.runInContext(fn(name),c);
 const shown=change=>{Object.assign(c,{G:{},NET:{role:null},CUP:null,practice:null},change);$('pauseRestart').hidden=$('pauseSetup').hidden=null;c.setPause(true);assert.equal($('pauseRestart').hidden,$('pauseSetup').hidden);return !$('pauseRestart').hidden;};
 assert.equal(shown({}),true);assert.equal(shown({G:{duel:true}}),true);
 for(const away of [{NET:{role:'host'}},{NET:{role:'client'}},{CUP:{}},{practice:{}},{G:{campaign:{}}},{G:{horde:{}}},{G:{firstFight:{}}}])assert.equal(shown(away),false,JSON.stringify(away));
 const deals=[],setups=[];Object.assign(c,{rematch:()=>deals.push(1)});$('setupBtn').onclick=()=>setups.push(1);
 vm.runInContext(part("$('pauseRestart').onclick","$('startBtn').onclick"),c);
 c.G={};$('pauseRestart').onclick();$('pauseSetup').onclick();c.G={horde:{}};$('pauseRestart').onclick();$('pauseSetup').onclick();
 assert.equal(deals.length,1);assert.equal(setups.length,1);
});
test('the menu shows today’s coins without waiting for the hall painting',()=>{
 const $=nodes(),c={$,localStorage:{getItem:()=>'Pip'},PROG:{earned:4,matches:2},TIER_COST:10,TRACK:Array(30),tierOf:()=>Math.floor(c.PROG.earned/10),COLLECTION:{progress:{crest:3}},CKCollection:{items:[{id:'crest',name:'Biscuit crest',goal:5}],aim:()=>({pinned:'crest'})},homeStory:()=>null,refreshQuick(){}};
 vm.createContext(c);vm.runInContext(part('function refreshHome(){','function openQuit('),c);
 c.refreshHome();assert.equal($('plateTier').textContent,'Tier 0 of 30 · 4 Custard Coins');assert.equal($('plateGoal').textContent,'Next: Biscuit crest in 2 rounds');
 c.PROG.earned=14;c.COLLECTION.progress.crest=4;c.refreshHome();
 assert.equal($('plateTier').textContent,'Tier 1 of 30 · 14 Custard Coins');assert.equal($('plateBar').style.width,'40%');assert.equal($('plateGoal').textContent,'Next: Biscuit crest in 1 round');
});
test('the Horde party screen hides every match choice, the bots row too',()=>{
 const css=read('game/great-hall.css').split('\n').find(l=>l.startsWith('#party.watch>.panel>')&&l.includes('display:none'));
 assert.match(css,/\.field/);assert.match(css,/\.pairs/);
 const party=part('id="party"','id="partyMsg"');assert.match(party,/class="grid2 pairs">\s*<div class="field"><span class="lab">How you play/);assert.match(party,/data-p="bots"/);
});
test('Couch party: just us and together never contradict each other',()=>{
 const heard={},segs={style:{addEventListener:(_,f)=>heard.style=f},bots:{addEventListener:(_,f)=>heard.bots=f}};
 const c={PARTY:{style:'together',bots:'full'},renderParty(){},document:{querySelector:q=>segs[q.match(/data-p="(\w+)"/)[1]]}};vm.createContext(c);
 vm.runInContext(source.split('\n').filter(l=>/^document\.querySelector\('\.seg\[data-p="(style|bots)"\]'\)/.test(l)).join('\n'),c);
 const press=(k,v)=>heard[k]({target:{closest:()=>({dataset:{v}})}});
 press('bots','none');assert.deepEqual({...c.PARTY},{style:'versus',bots:'none'});press('style','together');assert.deepEqual({...c.PARTY},{style:'together',bots:'full'});
 press('bots','few');assert.deepEqual({...c.PARTY},{style:'together',bots:'few'});press('style','versus');assert.deepEqual({...c.PARTY},{style:'versus',bots:'few'});
});
test('second of two is not a podium, and a full house still pays its top three',()=>{
 const line=source.split('\n').find(l=>l.startsWith('  let coins=3+(won?5:0)'));
 const pay=(n,place,small)=>vm.runInNewContext(line+';coins',{won:place===1,place,G:{small,ents:Array(n)}});
 assert.deepEqual([1,2,3,4].map(p=>pay(8,p,false)),[10,5,5,3]);assert.deepEqual([1,2].map(p=>pay(2,p,true)),[10,3]);assert.deepEqual([1,2,3].map(p=>pay(4,p,true)),[10,5,3]);
 assert.equal(pay(4,3,false),5,'the oven watch keeps its own four knights and its old pay');
});
test('a bot in a small flag match goes for the flag its rival is not on',()=>{
 const line=source.split('\n').find(l=>l.startsWith('   const errand=')),near={x:100,y:0,r:50},far={x:300,y:0,r:50};
 const first=(small,foes)=>vm.runInNewContext(line+';[near,far].sort((a,b)=>errand(a)-errand(b))[0].x',{G:{small},e:{x:0,y:0},foes,near,far});
 assert.equal(first(true,[{x:110,y:0}]),300);assert.equal(first(true,[]),100);assert.equal(first(false,[{x:110,y:0}]),100,'a full house still piles in');
});
test('on the party screen Down never skips a row, however short the row is',()=>{
 // A 1280 by 720 screen: bots on the right, three modes on the far left, arenas right across.
 const doc={},els=[],box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
 const add=(name,left,top,width,height=40,bar=false)=>els.push({name,parentElement:null,tagName:'BUTTON',getBoundingClientRect:()=>box(left,top,width,height),focus(){doc.activeElement=this;},scrollIntoView(){},matches:()=>false,closest:q=>q==='.partygo'&&bar?{}:null});
 add('together',82,325,263);add('versus',351,325,279);add('full',640,325,199);add('few',845,325,165);add('none',1016,325,172);
 for(const [i,n] of ['red','heist','flags'].entries())add(n,84+100*i,399,92,76);
 for(const [i,n] of ['surprise','courtyard','frosty','factory','larder','rooftop','bog'].entries())add(n,82+160*i,515,145);
 add('classic',82,588,479);add('roomier',567,588,621);
 // The bar stays at the foot of the screen, over whatever is scrolled behind it.
 add('go',393,520,256,40,true);add('cup',660,520,256,40,true);
 const c={document:doc,visibleScreen:()=>({id:'party'}),menuControls:()=>els,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};vm.createContext(c);vm.runInContext(part('function menuNav(','\nfunction menuActivate'),c);
 const walk=(from,dy,n)=>{doc.activeElement=els.find(e=>e.name===from);return Array.from({length:n},()=>{c.menuNav(0,dy);return doc.activeElement.name;}).join(' ');};
 for(const from of ['full','few','none'])assert.equal(walk(from,1,5),'flags courtyard classic go go',from);
 assert.equal(walk('red',1,1),'surprise');assert.equal(walk('cup',-1,4),'roomier rooftop flags together');
});
test('the three bots choices stay on one line in custom setup',()=>{
 assert.match(source,/@media\(min-width:1000px\)\{#botsField\{grid-column:span 2\}\}/);assert.match(source,/id="botsField"><span class="lab">How many bots/);
});
test('the party button names what it does for one person, as custom setup does',()=>{
 const says=part('function renderParty(','const cast=').split('\n').find(l=>l.includes('data-p="bots"')),label=n=>{const b={},c={PARTY:{seats:Array.from({length:4},(_,i)=>i<n?{dev:'kb1'}:null)},document:{querySelector:()=>b}};vm.runInNewContext(says,c);return b.textContent;};
 assert.deepEqual([0,1,2,4].map(label),['Just us','Duel','Just us','Just us']);
});
test('nothing promises bots that the players switched off',()=>{
 assert.doesNotMatch(part('const MODES={','const isTeams='),/[Bb]ots/);assert.doesNotMatch(part('id="tOnline"','</button>')+part('id="hostBlock"','</div></div>').split('Arena, mode')[0],/bots fill/i);
});
test('arrow keys step from the factions to Start, Duel and the Horde without skipping one',()=>{
 const code=part('function menuNav(','\nfunction menuActivate'),doc={},heat={getBoundingClientRect:()=>box(71,450,520)},els=[];
 function box(left,top,width,height=44){return {left,top,width,height,right:left+width,bottom:top+height};}
 const add=(name,rect,kind)=>els.push({name,parentElement:null,tagName:'BUTTON',getBoundingClientRect:()=>rect,focus(){doc.activeElement=this;},scrollIntoView(){},matches:q=>q==='.mbtn'&&kind==='wide',closest:q=>q==='#quickRoute .heat'&&kind==='heat'?heat:null});
 for(const [i,n] of ['custard','rice','angel'].entries())add(n,box(71+176*i,128,170,57));
 for(const [i,n] of ['start','duel','horde'].entries())add(n,box(71,255+68*i,520,60),'wide');
 for(const [i,n] of ['mild','hot','extra'].entries())add(n,box(158+136*i,454,130,40),'heat');add('custom',box(71,502,520,60),'wide');
 heat.querySelectorAll=()=>els.filter(e=>e.closest('#quickRoute .heat'));heat.querySelector=()=>els.find(e=>e.name==='hot');
 const c={document:doc,visibleScreen:()=>({id:'quickRoute'}),menuControls:()=>els,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};vm.createContext(c);vm.runInContext(code,c);
 for(const from of ['custard','rice','angel']){
  doc.activeElement=els.find(e=>e.name===from);const seen=[];for(let i=0;i<5;i++){c.menuNav(0,1);seen.push(doc.activeElement.name);}
  assert.equal(seen.join(' '),'start duel horde hot custom',from);
 }
});
test('down from Resume goes to Restart, not across to Change setup on a rounding error',()=>{
 // The five buttons exactly where a 1280 wide screen puts them.
 const at={resume:[636.9375,346.78125,423.796875],restart:[636.9375,393.328125,207.890625],setup:[852.828125,393.328125,207.90625],options:[636.9375,439.875,207.890625],quit:[852.828125,439.875,207.90625]},doc={};
 const els=Object.entries(at).map(([name,[left,top,width]])=>({name,parentElement:null,tagName:'BUTTON',getBoundingClientRect:()=>({left,top,width,height:38.546875,right:left+width,bottom:top+38.546875}),focus(){doc.activeElement=this;},scrollIntoView(){},matches:()=>false,closest:()=>null}));
 const c={document:doc,visibleScreen:()=>({id:'pause'}),menuControls:()=>els,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};vm.createContext(c);vm.runInContext(part('function menuNav(','\nfunction menuActivate'),c);
 const walk=keys=>{doc.activeElement=els[0];return keys.map(k=>{c.menuNav(...{D:[0,1],U:[0,-1],L:[-1,0],R:[1,0]}[k]);return doc.activeElement.name;}).join(' ');};
 assert.equal(walk(['D','D','R','U','L','U']),'restart options quit setup restart resume');
});
