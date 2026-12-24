'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Cup=require('../game/cup.js'),Controls=require('../game/controls.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const fn=name=>source.split(/\r?\n/).find(l=>l.startsWith('function '+name+'('));
function fixture(){
 const profiles=[1,2,3,4].map(n=>({name:'Knight '+n,color:'color-'+n,helm:'helm-'+n,visor:n%2?'open':'closed'})),c={stopBonk(){},heraldStage:{clear(){}},heraldHush(){},BONK:null,SEATS:null,PARTY:{seats:Array(4).fill(null)},party:false,partyOpen:()=>c.party,cfg:{players:4,mode:'ffa',map:'test',diff:'medium',length:180,chaosSpeed:'normal',arenaSize:'classic'},CUP:null,cupRules:null,partyGo:false,NET:{role:null,players:[],inputs:{},latch:{},menuOpen:false},G:null,sfxMixer:null,syncWarningAudio(){},warningCueKeys:require('../game/warnings.js').cueKeys(),CKCup:Cup,CKRoster:require('../game/roster.js'),CKControls:Controls,CONTROLS:Controls.fresh(),classicDevices:new Map(),PADS:[0,3,6,9].map(index=>({index,id:'pad-'+index})),padPrev:{},blockedArenaPads:new Map(),recoveryArmed:new Set(),massBattleUI:null,classicSeatCount:4,keys:{},arenaTaps:new Set(),inputs:{},practice:null,firstFight:null,firstFightLaunching:false,firstFightFinish(){},restorePractice(){},sfx(){},performance:{now:()=>0},partyRing(){},renderParty(){},renderDeviceRecovery(){},syncCup(){},feed(){},setArenaGeometry(){},arenaSize:()=> 'classic',cupAllowsPeer:id=>!c.CUP||c.CUP.players.some(p=>p.peer===id&&p.connected),NAMES:Array(8).fill('Bot'),MAPS:{test:{q:[],theme:'test'}},THEMES:{test:{}},buildGrid:()=>[Array(8).fill('S')],T:60,OY:0,W:480,H:60,ROWS:1,COLS:8,SOLID:new Set(),shuffle:a=>a.slice(),pick:a=>a[0],rand:(a,b)=>a,crypto:{randomUUID:()=> 'id-'+(++c.ids)},ids:0,DIFFS:{medium:{react:1}},CKPreferences:{difficulty:x=>x},KITS:Array(8).fill(['great','plain','steel']),EMBLEMS:Array(8).fill('cross'),CAPES:['plain'],BLADES:['steel'],CHICKS:['hen'],FFA_COLS:Array.from({length:8},(_,i)=>'color-'+(i+1)),RED_COLS:['red'],BLUE_COLS:['blue'],CUST:'color-1',PINK:'pink',isTeams:m=>m==='teams',LIVES_MODES:new Set(),drawBg(){},loadProfile:n=>profiles[n-1],localName:n=>profiles[n-1]?.name||'',myName:()=>profiles[0].name,applyKit:(e,p)=>{e.kit={helm:p.helm,visor:p.visor};e.color=p.color;},mousePlayable:()=>true,rememberAim:(e,out)=>out,padStateIdx:i=>c.inputs[i]||null,gameplayPad:(pd,n)=>pd?{...pd,...Controls.padInput(c.CONTROLS.pads[n-1],pd.buttons||[])}:null,localAim:new WeakMap(),mouse:{active:false},INPUT:'pad',keyboardProfile:()=> 'solo'};
 vm.createContext(c);for(const name of ['clearBanner','oldRoomGuest','prepareArenaSeats','localSeatNumbers','deviceSeats','bindDevice','partyJoin','partyLeave','seatLook','seatInput','controlLine'])vm.runInContext(fn(name),c);
 vm.runInContext(source.slice(source.indexOf('function humanInput('),source.indexOf('/* ---------- bots ---------- */')),c);
 vm.runInContext(source.slice(source.indexOf('function newGame('),source.indexOf('/* ---------- helpers ---------- */')),c);
 vm.runInContext(source.slice(source.indexOf('function startCup('),source.indexOf('function runCupRound(')),c);
 c.missingDevices=()=>c.deviceSeats().filter(({st})=>st.missing);c.lobbyMsg=()=>{};c.runCupRound=()=>{Object.assign(c.cfg,Cup.config(c.CUP));c.newGame(false);};
 for(const r of Cup.rounds)for(const map of r.maps)c.MAPS[map]=c.MAPS.test;c.centerOf=(col,row)=>({x:col*60+30,y:row*60+30});c.openSpot=(x,y)=>({x,y});c.profiles=profiles;return c;
}
function joinFour(c){c.party=true;for(const idx of [0,3,6,9])assert.equal(c.partyJoin({dev:'pad',idx}),true);c.SEATS=c.PARTY.seats.map(st=>({...st}));c.party=false;}
test('a fresh arena drops prior warnings and live cue keys before preserving room seats',()=>{
 const c=fixture();joinFour(c);c.G={banner:{key:'mayhem:trapdoor',kind:'hazard',t:2,max:2}};
 c.warningCueKeys.admit('mayhem:trapdoor',0,2);let stopped=0;c.sfxMixer={stopWarnings(){stopped++;}};
 c.newGame(false);assert.equal(c.G.banner,null);assert.equal(c.warningCueKeys.size,0);assert.equal(stopped,1);
 assert.deepEqual(Array.from(c.localSeatNumbers()),[1,2,3,4]);
});
test('middle Leave keeps logical slots, profiles, device bindings and logical control maps',()=>{
 const c=fixture();joinFour(c);c.CONTROLS.pads[2].atk=[10];c.inputs[6]={mx:1,buttons:[]};c.inputs[6].buttons[10]=true;c.newGame(false);const before=c.G.ents.find(e=>e.human===3);assert.equal(c.partyLeave(1),true);assert.equal(c.SEATS.length,4);assert.equal(c.SEATS[1],null);assert.equal(c.SEATS[2].idx,6);assert.equal(c.cfg.players,3);c.prepareArenaSeats();assert.ok(c.SEATS);c.newGame(false);const after=c.G.ents.find(e=>e.human===3);assert.deepEqual(after.kit,before.kit);assert.equal(after.color,before.color);assert.equal(c.humanInput(3,after).atk,true);assert.deepEqual(Array.from(c.localSeatNumbers()),[1,3,4]);assert.match(c.controlLine(3),/P3.*L3/);
});
test('vacant local input never falls back to keyboard or takes an occupied pad',()=>{const c=fixture();joinFour(c);c.partyLeave(1);c.keys.KeyJ=true;c.classicPad=()=>{throw Error('Vacancy must never allocate a classic pad');};c.newGame(false);assert.equal(c.humanInput(2).atk,false);assert.match(c.controlLine(2),/Seat vacant/);assert.equal(c.partyJoin({dev:'pad',idx:6}),false);assert.equal(c.SEATS[1],null);});
test('sparse P4 with seven guests uses eight unique bounded actors and correct local appearance',()=>{const c=fixture();joinFour(c);[0,1,2].forEach(i=>c.partyLeave(i));c.NET.role='host';c.NET.players=[{id:'host'},...Array.from({length:7},(_,i)=>({id:'guest-'+i,name:'Guest '+i,kit:{helm:'guest-helm',color:'guest-color'}}))];c.newGame(false);assert.equal(c.G.ents.filter(e=>e.human).length,8);assert.deepEqual(Array.from(c.G.ents.map(e=>e.human).sort((a,b)=>a-b)),[1,2,3,4,5,6,7,8]);const local=c.G.ents.find(e=>!e.netId);assert.equal(local.human,4);assert.equal(local.name,'Knight 4');assert.equal(local.kit.helm,'helm-4');assert.equal(c.G.ents.filter(e=>e.netId).length,7);});
test('Cup departure preserves points, excludes readiness/scoring, and rejoin waits for a fresh Cup',()=>{
 const c=fixture();joinFour(c);c.startCup();Cup.finish(c.CUP,'r1',c.CUP.players.map((p,i)=>({key:p.key,score:4-i})));Cup.ready(c.CUP,'local:2',1);const past=c.CUP.players[1].points;assert.equal(c.partyLeave(1),true);assert.equal(c.CUP.players[1].connected,false);assert.equal(c.CUP.players[1].points,past);assert.equal(c.CUP.ready['local:2'],undefined);assert.equal(c.CUP.votes['local:2'],undefined);assert.equal(c.partyJoin({dev:'pad',idx:3}),true);assert.deepEqual(Array.from(c.localSeatNumbers()),[1,3,4]);assert.equal(Cup.ready(c.CUP,'local:2',0),false);
 for(const key of ['local:1','local:3','local:4'])Cup.ready(c.CUP,key,0);assert.equal(Cup.advance(c.CUP),true);c.runCupRound();assert.equal(c.G.ents.some(e=>e.human===2&&!e.netId),false);Cup.finish(c.CUP,'r2',[{key:'local:2',score:100},{key:'local:1',score:2}]);assert.equal(c.CUP.players[1].points,past);for(const key of ['local:1','local:3','local:4'])Cup.ready(c.CUP,key,1);Cup.advance(c.CUP);c.runCupRound();Cup.finish(c.CUP,'r3',[]);c.startCup();assert.deepEqual(Array.from(c.CUP.players.map(p=>p.key)),['local:1','local:2','local:3','local:4']);assert.equal(c.CUP.players.every(p=>p.points===0&&p.connected),true);assert.equal(c.G.ents.find(e=>e.human===4).kit.helm,'helm-4');assert.equal(c.cupRules.length,180);assert.equal(c.cfg.length,120);
});
test('all local departures remain four vacancies and cannot recreate P1 or advance Cup',()=>{const c=fixture();joinFour(c);c.startCup();Cup.finish(c.CUP,'r1',[]);[0,1,2,3].forEach(i=>c.partyLeave(i));assert.equal(c.cfg.players,0);assert.deepEqual(Array.from(c.SEATS),[null,null,null,null]);assert.equal(Cup.canAdvance(c.CUP),false);const id=c.CUP.id;c.startCup();assert.equal(c.CUP.id,id);assert.equal(c.CUP.status,'between');});
test('custom player-count changes deliberately select classic policy and do not compact old room slots',()=>{const c=fixture();joinFour(c);c.partyLeave(1);c.cfg.players=2;c.prepareArenaSeats();assert.equal(c.SEATS,null);assert.deepEqual(Array.from(c.localSeatNumbers()),[1,2]);assert.equal(c.PARTY.seats[1],null);assert.equal(c.PARTY.seats[2].idx,6);});
test('sparse arena rematch cannot bypass a reserved missing controller',()=>{const c=fixture();joinFour(c);c.partyLeave(1);c.SEATS[2].missing=true;let recovery=0;c.askForSeat=()=>recovery++;vm.runInContext(source.slice(source.indexOf('function start('),source.indexOf('function toMenu(')),c);c.start();assert.equal(recovery,1);assert.equal(c.G,null);c.start(true);assert.equal(recovery,2);assert.equal(c.G,null);});
test('duplicate pink profiles get unused preview colours through a vacancy, three rounds and another Cup',()=>{
 const c=fixture();c.profiles[0].color=c.profiles[1].color=c.FFA_COLS[3];c.profiles[2].color=c.FFA_COLS[4];const saved=c.profiles.map(p=>({...p}));joinFour(c);
 // Exercise the real actor colour swap rule: a collision would recolour the earlier local.
 c.applyKit=(e,p,ents)=>{const other=ents.find(x=>x!==e&&x.color===p.color);if(other)other.color=e.color;e.color=p.color;e.kit={helm:p.helm,visor:p.visor};};
 const expected=[0,1,2,3].map(i=>c.seatLook(i).color);assert.equal(new Set(expected).size,4);assert.equal(expected[0],c.FFA_COLS[3]);assert.notEqual(expected[1],c.FFA_COLS[3]);
 const check=()=>{for(const e of c.G.ents.filter(e=>e.human&&!e.netId))assert.equal(e.color,expected[e.human-1]);};c.newGame(false);check();c.partyLeave(1);c.newGame(false);check();c.startCup();
 for(let round=0;round<3;round++){check();Cup.finish(c.CUP,'pink-'+round,c.CUP.players.map(p=>({key:p.key,score:1})));if(round<2){for(const p of c.CUP.players)Cup.ready(c.CUP,p.key,round%2);assert.equal(Cup.advance(c.CUP),true);c.runCupRound();}}
 c.startCup();check();assert.deepEqual(c.profiles,saved);assert.deepEqual(Array.from(c.CUP.players.map(p=>p.key)),['local:1','local:3','local:4']);
});

test('leaving a couch seat retains the held button until release',()=>{
 const c=fixture();
 c.party=true;
 for(const key of ['back','a']){
  assert.equal(c.partyJoin({dev:'pad',idx:0}),true);
  c.padPrev[0]={[key]:true};
  assert.equal(c.partyLeave(0),true);
  assert.equal(c.padPrev[0]?.[key],true);
 }
});
