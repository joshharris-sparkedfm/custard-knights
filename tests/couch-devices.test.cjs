'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const fn=name=>source.split(/\r?\n/).find(l=>l.startsWith('function '+name+'('));
function fixture(role=null){
 const els={},el=id=>els[id]||(els[id]={hidden:true,dataset:{},children:[],contains(){return false;},replaceChildren(){this.children=[];},appendChild(x){this.children.push(x);},setAttribute(k,v){this[k]=v;}});
 const c={cancelReplacement(){},recoveryHome:undefined,CKControls:require('../game/controls.js'),CONTROLS:require('../game/controls.js').fresh(),PADS:[{index:0,id:'same-model'},{index:3,id:'same-model'}],padPrev:{},knownPads:new Map(),recoveryArmed:new Set(),blockedArenaPads:new Map(),classicDevices:new Map(),classicPads:new WeakMap(),heldArenaKeys:new Set(),blockedArenaKeys:new Set(),keys:{},arenaTaps:new Set(),SEATS:[{dev:'pad',idx:0,padId:'same-model'},{dev:'pad',idx:3,padId:'same-model'}],PARTY:{seats:[]},cfg:{players:2},G:{demo:false,over:false,ents:[{human:1},{human:2}]},NET:{role,menuOpen:false},massBattleUI:null,classicSeatCount:2,recoverySeat:0,recoverySignature:'',paused:false,party:false,$:el,document:{createElement:()=>el('b'+Math.random())},padStateIdx:idx=>({index:idx,mx:0,my:0,aimX:0,aimY:0,...c.inputs[idx]}),inputs:{},partyOpen:()=>c.party,renderParty(){},setPause(p){c.paused=p;},resetMouse(){},clearArenaInput(){for(const k in c.keys)c.keys[k]=false;},isMine:e=>e.human};
 vm.createContext(c);for(const name of ['bindDevice','deviceSeats','missingDevices','padAtRest','loseDevice','reconcileDevices','deferSeatPrompt','renderDeviceRecovery','reclaimDevice','recoveryPad','gameplayPad','prepareArenaSeats','classicPad','seatInput']){
  if(name==='deferSeatPrompt'||name==='renderDeviceRecovery'){
   const begin=source.indexOf('function '+name+'(');
   const end=source.indexOf(name==='deferSeatPrompt'?'const recoveryHome=':'function reclaimDevice(',begin);
   assert.ok(begin>=0&&end>begin);vm.runInContext(source.slice(begin,end),c);
  }else if(name==='seatInput')vm.runInContext(source.slice(source.indexOf('function seatInput('),source.indexOf('function humanInput(')),c);else vm.runInContext(fn(name),c);
 }
 c.reconcileDevices();return {c,els};
}
test('offline disconnect reserves every knight and pauses without compacting seats',()=>{const {c,els}=fixture();c.PARTY.seats=c.SEATS.map(s=>({...s}));c.loseDevice(0);assert.equal(c.paused,true);assert.equal(c.SEATS.length,2);assert.equal(c.SEATS[1].idx,3);assert.equal(c.PARTY.seats[0].missing,true);assert.match(els.deviceRecoveryStatus.textContent,/paused until every/);});
test('host controller loss keeps online simulation and unaffected local inputs running',()=>{const {c,els}=fixture('host');c.inputs[3]={mx:1,atk:true};c.loseDevice(0);assert.equal(c.paused,false);assert.equal(c.NET.menuOpen,false);assert.equal(c.seatInput(c.SEATS[0]).atk,false);assert.equal(c.seatInput(c.SEATS[1]).mx,1);assert.equal(c.seatInput(c.SEATS[1]).atk,true);assert.match(els.deviceRecoveryStatus.textContent,/only missing seats/);});
test('polling notices absence without a browser event; a returning model/index stays missing',()=>{const {c}=fixture();c.PADS=c.PADS.filter(g=>g.index!==0);c.reconcileDevices();assert.equal(c.SEATS[0].missing,true);c.PADS.push({index:0,id:'same-model'});c.reconcileDevices();assert.equal(c.SEATS[0].missing,true);assert.equal(c.reclaimDevice({dev:'pad',idx:0}),true);assert.equal(c.SEATS[0].missing,false);});
test('replacement model at the same browser index also requires deliberate reclaim',()=>{const {c}=fixture();c.PADS[0].id='replacement';c.reconcileDevices();assert.equal(c.SEATS[0].missing,true);assert.equal(c.SEATS[1].missing,undefined);});
test('filtered list reorder preserves explicit ownership and never reports loss',()=>{const {c}=fixture();c.PADS.reverse();c.reconcileDevices();assert.deepEqual(c.SEATS.map(s=>s.idx),[0,3]);assert.equal(c.missingDevices().length,0);});
test('an occupied controller cannot take a missing knight',()=>{const {c}=fixture();c.loseDevice(0);assert.equal(c.reclaimDevice({dev:'pad',idx:3}),false);assert.equal(c.SEATS[0].missing,true);assert.equal(c.recoveryPad(3,{a:true}),false);});
test('multiple missing seats use an explicit selection and preserve the other reservation',()=>{const {c}=fixture();c.loseDevice(0);c.loseDevice(3);c.PADS=[{index:6,id:'same-model'}];c.recoveryPad(6,{});c.recoveryPad(6,{right:true});assert.equal(c.recoverySeat,2);c.recoveryPad(6,{a:true});assert.equal(c.SEATS[1].idx,6);assert.equal(c.SEATS[0].missing,true);assert.equal(c.SEATS[1].missing,false);});
test('held A on reconnect does not reclaim until neutral then a deliberate press',()=>{const {c}=fixture();c.loseDevice(0);c.inputs[0]={atk:true,a:true};c.recoveryPad(0,{a:true});assert.equal(c.SEATS[0].missing,true);c.inputs[0]={};c.recoveryPad(0,{});c.inputs[0]={atk:true,a:true};c.recoveryPad(0,{a:true});assert.equal(c.SEATS[0].missing,false);assert.equal(c.gameplayPad(c.padStateIdx(0)).atk,false);c.inputs[0]={mx:1};assert.equal(c.gameplayPad(c.padStateIdx(0)).mx,0);c.inputs[0]={};c.gameplayPad(c.padStateIdx(0));c.inputs[0]={atk:true};assert.equal(c.gameplayPad(c.padStateIdx(0)).atk,true);});
test('keyboard recovery rejects an occupied half and blocks physically held keys',()=>{const {c}=fixture();c.SEATS[1]={dev:'kb1'};c.loseDevice(0);assert.equal(c.reclaimDevice({dev:'kb1'}),false);c.heldArenaKeys.add('KeyJ');assert.equal(c.reclaimDevice({dev:'kb2'}),true);assert.equal(c.blockedArenaKeys.has('KeyJ'),true);assert.equal(c.SEATS[1].dev,'kb1');});
test('offline seats survive setup, five rematches and Cup preparation; count change is deliberate',()=>{const {c}=fixture();const seats=c.SEATS;for(let i=0;i<8;i++){c.prepareArenaSeats();assert.equal(c.SEATS,seats);}c.cfg.players=1;c.prepareArenaSeats();assert.equal(c.SEATS,null);});
test('classic pad allocation reserves lost owners and avoids taking occupied controllers',()=>{const {c}=fixture();c.SEATS=null;const a=c.G.ents[0],b=c.G.ents[1];assert.equal(c.classicPad(1,a).index,0);assert.equal(c.classicPad(2,b).index,3);c.loseDevice(0);c.PADS=[{index:3,id:'same-model'},{index:5,id:'same-model'}];assert.equal(c.classicPad(1,a),null);assert.equal(c.classicPad(2,b).index,3);c.recoverySeat=1;assert.equal(c.reclaimDevice({dev:'kb1'}),true);assert.equal(c.seatInput(c.classicDevices.get(1)).atk,false);});
test('controller edge history follows browser index after list reorder',()=>{const {c}=fixture();c.SEATS=[];c.G.demo=true;c.recoveryPad=()=>false;c.calls=[];c.menuActivate=()=>c.calls.push('activate');c.menuBack=()=>{};c.menuNav=()=>{};c.shout=()=>{};c.padState=i=>c.padStateIdx(c.PADS[i].index);vm.runInContext(source.slice(source.indexOf('function padEdges(){'),source.indexOf("addEventListener('gamepaddisconnected'")),c);
// A wake press must not activate the currently focused action.
 c.inputs[0]={a:true};c.padEdges();assert.equal(c.calls.length,0);
 c.inputs[0]={};c.padEdges();
 c.inputs[0]={a:true};c.padEdges();assert.equal(c.calls.length,1);
 c.PADS.reverse();c.padEdges();assert.equal(c.calls.length,1);
 c.inputs[0]={};c.padEdges();
 c.inputs[0]=c.inputs[3]={a:true};c.padEdges();c.padEdges();
 assert.equal(c.calls.length,2);
});
test('resume cannot bypass missing controllers offline',()=>{const {c}=fixture();c.loseDevice(0);c.clearArenaInput=()=>{};vm.runInContext(fn('setPause'),c);c.setPause(false);assert.equal(c.paused,true);});
test('Cup cannot advance readiness or consume a round while a controller is missing',()=>{const {c}=fixture();c.loseDevice(0);c.CUP={round:0};c.CKCup={advance(){throw new Error('Must not advance');}};vm.runInContext(fn('nextCupRound'),c);c.nextCupRound();assert.equal(c.CUP.round,0);});
