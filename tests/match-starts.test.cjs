'use strict';
// Every button that starts a match, run for real. Only the arena builder is a stand-in: it notes the rules it was given.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../game/roster.js'),P=require('../game/preferences.js'),Cup=require('../game/cup.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),lines=source.split('\n');
const part=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>=0&&b>a,'missing '+from+' to '+to);return source.slice(a,b);};
const line=start=>{const l=lines.find(l=>l.startsWith(start));assert.ok(l,'missing '+start);return l;};
const own={mode:'heist',players:1,diff:'hard',map:'bog',chaosPlus:false,chaosSpeed:'normal',length:300,teamSplit:false,spice:1,bots:'few',arenaSize:'classic'};
function page(saved={},store={}){
 const all=new Map(),none=()=>{},segs=[],kept={'ck-cfg':JSON.stringify({...own,...saved}),'ck-played':'9',...store},dealt=[];
 const node=id=>({id,hidden:true,textContent:'',dataset:{},style:{},classList:{add:none,remove:none,toggle:none},children:[],focus:none,setAttribute:none,appendChild(k){this.children.push(k);},replaceChildren(){this.children.length=0;},querySelector:()=>null,querySelectorAll:()=>[]});
 const $=id=>all.get(id)||all.set(id,node(id)).get(id);
 for(const k of ['bots','diff'])segs.push({dataset:{k},querySelectorAll:()=>[],addEventListener(_,f){this.press=v=>f({target:{closest:()=>({dataset:{v},setAttribute:none})}});}});
 const seen={screen:null},c={$,dealt,segs,seen,kept,localStorage:{getItem:k=>kept[k]??null,setItem:(k,v)=>{kept[k]=String(v);}},document:{querySelectorAll:q=>q==='.seg[data-k]'?segs:[],createElement:()=>node()},location:{search:''},URLSearchParams,queueMicrotask:none,
  CKRoster:R,CKPreferences:P,CKCup:{...Cup,dressRivals:none},CKWatchRecords:{read:()=>({})},CKCookbook:{shut:()=>['kettle']},CKWatch:{reset:G=>{G.horde={};}},CKHorde:{menu:none},CKChaos:{settings:()=>({})},CKOnboarding:{create:()=>({})},CKReturnSchool:{},
  NET:{role:null,players:[],conns:new Map()},SEATS:null,CUP:null,G:null,ADVENTURE:null,practice:null,firstFight:null,firstFightResult:null,firstFightLaunching:false,massBattleUI:null,cupStarting:false,partyGo:false,partyCupRequested:false,paused:false,classicSeatCount:1,classicDevices:new Map(),TAUGHT:new Set(),hitsLanded:0,collectionUnlocks:[],terrainDirty:false,
  MODES:Object.fromEntries(['ffa','teams','lks','heist','race'].map(k=>[k,{name:k}])),MAPS:{courtyard:{name:'Castle Courtyard'},bog:{name:'Custard Bog'}},DIFFS:{chill:{},easy:{},medium:{},hard:{},steve:{}},CUST:'#fff',W:1280,H:800,OY:80,cupUI:{hide:none},
  arenaSize:v=>v==='roomier'?'roomier':'classic',isTeams:m=>['teams','heist','flags'].includes(m),isMine:e=>!!e.human,parseV:v=>v,openSpot:()=>({x:1,y:1}),nearestFloor:(x,y)=>({x,y}),watchMark:()=>0,watchKitchen:undefined,CKKitchenMenu:{remember:none},CKKitchenArt:{load:none},localMatch:()=>true,partyOpen:()=>false,visibleScreen:()=>null,cupAllowsPeer:()=>true,cleanKit:k=>k,loadProfile:()=>({}),seatLook:()=>({}),myName:()=>'Pal',
  rememberMenuFocus:()=>null,SCREENS:['setup','menu'],screenReturn:new Map(),modeCards:null,
  newGame(demo){if(demo){c.G={demo:true,ents:[]};return;}dealt.push({...c.cfg});c.G={mode:c.cfg.mode,diff:c.DIFFS[c.cfg.diff],map:c.MAPS.bog,ents:Array.from({length:8},(_,id)=>({id,human:id?0:1})),pads:[],pickups:[]};}};
 for(const name of ['renderDeviceRecovery','restorePractice','resetMouse','firstFightFinish','clearArenaInput','cancelCup','prepareArenaSeats','phoneFullscreen','audio','menuMusic','drawBg','cueMusic','matchMusic','showTouch','initArenaChaos','firstFightAccepted','productArenaStart','productEvent','showBanner','clearBanner','practiceRender','syncCup','syncWarningAudio','syncSettings','refreshControlHelp','prepareHonours','refreshHome','refreshHouses','refreshQuick','refreshSetup','renderParty','buildSetup','toMenu','openParty','sfx','focusScreen','sendLobby','lobbyMsg','showLobby','openEarly','endForAll'])c[name]=none;
 c.heraldOpening=()=>({text:'GO!',hold:2});vm.createContext(c);
 vm.runInContext('var warningAudioBlocked=false,controlsDraft=null;\n'+part('let cfg={mode:','\ntry{ const saved').replace('let cfg=','var cfg=')+'\n'+line('try{ const saved=JSON.parse(localStorage')+'\n'+part('let lent=null;','function returnRules(').replace('let ','var ')+line('function returnRules(')+'\n'+
  line("document.querySelectorAll('.seg[data-k]')")+'\n'+line('function quickRules(')+'\n'+line('function showScreen(')+'\n'+line("$('quickStart').onclick")+'\n'+line('const DUEL=').replace('const ','var ')+'\n'+line("$('quickDuel').onclick")+'\n'+
  part('const PARTY=','ents:[').replace('const ','var ')+'};\n'+part('function partyStart(','\nfunction seatLook(')+'\n'+part("$('setupBtn').onclick=",'/* ---------- settings')+part('function startPractice(','\nfunction ')+'\n'+part('function start(watch','\nfunction toMenu(')+'\n'+part('function rematch(){','\n// A match')+'\n'+line("$('startBtn').onclick")+'\n'+line('function runCupRound('),c);
 c.disk=()=>JSON.parse(kept['ck-cfg']);return c;
}
test('the Duel button starts a duel: one against one, first to run out of lives loses',()=>{
 const c=page();c.$('quickDuel').onclick();
 assert.equal(c.dealt.length,1);assert.equal(c.dealt[0].mode,'lks');assert.equal(c.dealt[0].bots,'none');assert.equal(c.dealt[0].players,1);assert.equal(c.G.duel,true);
 assert.deepEqual(c.disk(),own,'the saved rules are untouched');assert.deepEqual({...c.cfg},own);
 const cold=page({},{'ck-played':'0'});cold.$('quickDuel').onclick();assert.equal(cold.dealt[0].diff,'easy','a first timer meets a gentle bot');assert.equal(cold.disk().diff,'hard');
});
test('Quick Brawl, Story, Horde, Practice and the solo Cup are always a full house',()=>{
 for(const bots of ['none','few']){
  const run=go=>{const c=page({bots});go(c);assert.equal(c.dealt.length,1);return c;};
  assert.equal(run(c=>c.$('quickStart').onclick()).dealt[0].bots,'full','Quick Brawl');
  const horde=run(c=>c.start(true));assert.equal(horde.dealt[0].bots,'full','Horde');assert.deepEqual(horde.G.horde.shut,['kettle'],'the dishes this device has not met yet');assert.equal(horde.disk().bots,bots);
  const school=run(c=>c.startPractice('menu'));assert.equal(school.dealt[0].bots,'full','Practice');assert.equal(school.cfg.bots,bots);
  const story=run(c=>vm.runInContext('({'+line(' boot:map=>')+'})',c).boot('bog'));assert.equal(story.dealt[0].bots,'full','Story');assert.equal(story.cfg.bots,bots);
  const cup=run(c=>{c.CUP=Cup.create('cup',[{key:'local:1',name:'You',seat:1}]);c.CUP.solo=true;c.runCupRound();});assert.equal(cup.dealt[0].bots,'full','solo Cup');
 }
});
test('the bots choice on the party screen reaches the match',()=>{
 for(const bots of ['full','few','none']){
  const c=page({bots:'full'});Object.assign(c.PARTY,{seats:[{dev:'kb1'},{dev:'kb2'},null,null],style:'versus',mode:'ffa',map:'bog',bots});
  c.partyStart();assert.equal(c.dealt[0].bots,bots);assert.equal(c.dealt[0].players,2);assert.equal(c.disk().bots,bots);
 }
});
test('looking at the setup after a Duel never costs the player their own rules',()=>{
 const c=page();c.$('quickDuel').onclick();c.$('setupBtn').onclick();
 assert.deepEqual([c.cfg.mode,c.cfg.bots,c.cfg.diff],['lks','none','hard'],'the setup shows the duel just played');assert.deepEqual(c.disk(),own);
 c.showScreen('menu');assert.deepEqual({...c.cfg},own,'going back gives them back');assert.deepEqual(c.disk(),own);assert.equal(c.lent,null);
});
test('Start straight from that setup is another duel, and keeps nothing',()=>{
 const c=page();c.$('quickDuel').onclick();c.$('setupBtn').onclick();c.$('startBtn').onclick();
 assert.equal(c.dealt.length,2);assert.equal(c.G.duel,true);assert.equal(c.dealt[1].mode,'lks');assert.equal(c.dealt[1].bots,'none');assert.deepEqual(c.disk(),own);assert.deepEqual({...c.cfg},own);
 const cold=page({},{'ck-played':'0'});cold.$('quickDuel').onclick();cold.$('setupBtn').onclick();assert.equal(cold.cfg.diff,'easy','the skill shown is the one played');
 cold.segs[1].press('steve');cold.$('startBtn').onclick();assert.equal(cold.dealt[1].diff,'steve','a chosen skill is used');assert.equal(cold.G.duel,true);assert.equal(cold.disk().diff,'steve');assert.equal(cold.disk().mode,'heist');
});
test('a rule the player changes there is theirs, and is kept',()=>{
 const c=page();c.$('quickDuel').onclick();c.$('setupBtn').onclick();c.segs[0].press('full');
 assert.equal(c.disk().bots,'full');assert.equal(c.disk().mode,'heist','a rule they did not touch is still their own');
 c.$('startBtn').onclick();assert.equal(c.G.duel,undefined);assert.equal(c.dealt[1].mode,'lks','the match is the one on the screen');assert.equal(c.dealt[1].bots,'full');
 // Start used to save the whole screen, so one change cost the player every rule the Duel had lent.
 assert.deepEqual(c.disk(),{...own,bots:'full'},'only what they changed');assert.deepEqual({...c.cfg},{...own,bots:'full'});
});
test('after that match Rematch and Change setup still show it, and still keep only what was changed',()=>{
 const c=page();c.$('quickDuel').onclick();c.$('setupBtn').onclick();c.segs[0].press('few');c.$('startBtn').onclick();const kept={...own,bots:'few'};
 for(let i=0;i<2;i++){c.rematch();assert.equal(c.dealt.at(-1).mode,'lks','the same match again');assert.equal(c.dealt.at(-1).bots,'few');assert.equal(c.G.duel,undefined);assert.deepEqual(c.disk(),kept);}
 c.$('setupBtn').onclick();assert.deepEqual([c.cfg.mode,c.cfg.bots],['lks','few'],'the setup shows the match just played');assert.deepEqual(c.disk(),kept);
 c.segs[1].press('steve');c.$('startBtn').onclick();assert.equal(c.dealt.at(-1).diff,'steve');assert.equal(c.dealt.at(-1).mode,'lks');assert.deepEqual(c.disk(),{...kept,diff:'steve'});
 c.$('setupBtn').onclick();c.showScreen('menu');assert.deepEqual({...c.cfg},{...kept,diff:'steve'},'and going back gives the rest back');assert.equal(c.lent,null);
 const plain=page();plain.start();plain.$('setupBtn').onclick();assert.equal(plain.lent,null,'nothing is on loan after an ordinary match');plain.rematch();assert.deepEqual(plain.disk(),own);
});
test('a friend says which version they have, so the host may leave seats empty',()=>{
 const said=[],guest=page(),conn={peer:'pal',send:m=>said.push(m),on:(name,f)=>{if(name==='open')f();}};
 Object.assign(guest,{peer:1,conn});guest.NET.peer=1;vm.runInContext(line("  conn.on('open',()=>{if(NET.peer!==peer){conn.close();return;}try{conn.send({t:'hello'"),guest);assert.equal(said[0]?.t,'hello');
 const host=(hello)=>{const c=page();c.NET={role:'host',players:[{id:'host'}],conns:new Map()};vm.runInContext(line('function oldRoomGuest(')+line('function dropOldLine('),c);Object.assign(c,{d:hello,conn:{peer:'pal',send(){},close(){}}});vm.runInContext('(()=>{'+line(" if(d.t==='hello')")+'})()',c);assert.equal(c.NET.players.length,2);return c.oldRoomGuest();};
 assert.equal(host(JSON.parse(JSON.stringify(said[0]))),false);
 const {rosterVersion,...old}=said[0];assert.equal(rosterVersion,1);assert.equal(host(old),true,'a friend on an old version still gets a full house');
});
