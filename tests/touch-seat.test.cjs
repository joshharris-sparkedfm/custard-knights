'use strict';
// Whoever holds the phone can always play, and a thumb never moves somebody else's knight.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Controls=require('../game/controls.js');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
const line=name=>page.split('\n').find(l=>l.startsWith('function '+name+'('));
const between=(from,to)=>page.slice(page.indexOf(from),page.indexOf(to,page.indexOf(from)));
const still=()=>({mx:0,my:0,atk:false,dash:false,block:false,heavy:false,faceTo:null});
function game({seats=null,people=[1],phone=true,pads=[],input=phone?'touch':'kbm',role=null}={}){
 const c={touchFirst:phone,keyboardSeen:!phone,INPUT:input,touchWanted:true,NET:{role,me:0,menuOpen:false,inputs:{},latch:{}},SEATS:seats,partyGo:false,cfg:{players:people.length},
  G:{ents:people.map(n=>({human:n,face:0,x:0,y:0})),demo:false,over:false},PADS:pads.map(index=>({index,id:'pad-'+index})),classicDevices:new Map(),classicPads:new WeakMap(),
  joy:{id:null,mx:0,my:0},touch:{atk:false,dash:false,block:false},keys:{},arenaTaps:new Set(),CKControls:Controls,CONTROLS:Controls.fresh(),states:{},
  mousePlayable:()=>true,rememberAim:(e,out)=>out,gameplayPad:pd=>pd,padStateIdx:i=>c.states[i]||null,inputChanged(){},document:{body:{dataset:{}}},performance:{now:()=>0}};
 vm.createContext(c);
 for(const name of ['bindDevice','prepareArenaSeats','classicPad','seatInput','keyboardProfile','controlLine','setInput','thumbsOn'])vm.runInContext(line(name),c);
 vm.runInContext(between('function humanInput(','/* ---------- bots ---------- */'),c);
 c.push=(mx,my,more={})=>{c.joy.id=7;c.joy.mx=mx;c.joy.my=my;Object.assign(c.touch,more)};
 c.at=n=>c.humanInput(n,c.G.ents.find(e=>e.human===n));
 return c;
}
test('the only person on the screen moves by touch from any seat they took',()=>{
 for(const seat of [{dev:'kb1'},{dev:'kb2'},{dev:'pad',idx:0},{dev:'pad',idx:4,missing:true},{dev:'touch'}])for(const at of [0,2]){
  const seats=[null,null,null,null];seats[at]=seat;
  const c=game({seats,people:[at+1],pads:[0]});c.states[0]=still();c.push(.8,-.4,{atk:true});
  const out=c.at(at+1);
  assert.equal(out.mx,.8,seat.dev);assert.equal(out.my,-.4,seat.dev);assert.equal(out.atk,true,seat.dev);assert.equal(c.thumbsOn(),true,seat.dev);
 }
});
test('a solo player whose controller drops out carries on by touch',()=>{
 const c=game();c.classicDevices.set(1,{dev:'pad',idx:0,missing:true});c.push(1,0);assert.equal(c.at(1).mx,1);
});
test('with company, thumbs move the touch seat and nobody else',()=>{
 const c=game({seats:[{dev:'pad',idx:0},{dev:'touch'},{dev:'kb1'},null],people:[1,2,3],pads:[0]});
 c.states[0]=still();c.push(1,0,{atk:true,dash:true,block:true});
 assert.deepEqual({...c.at(1)},still());assert.equal(c.at(2).mx,1);assert.equal(c.at(2).block,true);
 assert.equal(c.at(3).mx,0);assert.equal(c.at(3).atk,false);
 c.keys.KeyF=true;assert.equal(c.at(3).atk,true);
 c.joy.id=null;Object.assign(c.touch,{atk:false,dash:false,block:false});assert.equal(c.at(2).atk,false,'a friend’s key is not a tap');
});
test('two keyboard or controller seats ignore the screen, and draw no buttons that do nothing',()=>{
 const c=game({seats:[{dev:'kb1'},{dev:'kb2'},null,null],people:[1,2],phone:false,input:'touch'});c.push(1,1,{atk:true});
 for(const n of [1,2]){assert.equal(c.at(n).mx,0);assert.equal(c.at(n).atk,false);}
 assert.equal(c.touchSeat(),0);assert.equal(c.thumbsOn(),false);
});
test('a friend’s controller cannot clear the stick off the phone',()=>{
 const c=game({seats:[{dev:'touch'},{dev:'pad',idx:0},null,null],people:[1,2],pads:[0]});
 c.setInput('pad');assert.equal(c.INPUT,'touch');c.setInput('kbm');assert.equal(c.INPUT,'touch');assert.equal(c.thumbsOn(),true);
 c.touchWanted=false;c.setInput('pad');assert.equal(c.INPUT,'pad','menus still follow the last device used');
 const solo=game({pads:[0]});solo.setInput('pad');assert.equal(solo.INPUT,'pad','alone, the last device used wins');
});
test('two people on a phone with one controller each get a way to play',()=>{
 const c=game({people:[1,2],pads:[0]});c.states[0]={...still(),mx:-1};c.push(1,0);
 assert.equal(c.at(1).mx,1);assert.equal(c.at(2).mx,-1);
 const both=game({people:[1,2],pads:[0,3]});both.states[0]={...still(),mx:-1};both.states[3]={...still(),mx:.5};both.at(1);both.at(2);both.push(1,0);
 assert.equal(both.at(1).mx,-1);assert.equal(both.at(2).mx,.5);
});
test('one leftover couch seat never follows you into another mode, and a rematch keeps it',()=>{
 const c=game({seats:[{dev:'kb1'},null,null,null]});c.prepareArenaSeats();assert.equal(c.SEATS,null);
 const again=game({seats:[{dev:'kb1'},null,null,null]});again.partyGo=true;again.prepareArenaSeats();assert.ok(again.SEATS);assert.equal(again.partyGo,false);
 const two=game({seats:[{dev:'kb1'},{dev:'kb2'},null,null],people:[1,2]});two.prepareArenaSeats();assert.ok(two.SEATS,'two seats are still a couch');
});
test('Quick Brawl starts one person with every way of playing open',()=>{
 const code=page.split('\n').find(l=>l.startsWith("$('quickStart').onclick="));let started=0;
 const els={},c={$:id=>els[id]||(els[id]={}),SEATS:[{dev:'pad',idx:0},{dev:'kb1'},null,null],cfg:{players:2,mode:'ffa'},MODES:{ffa:{}},localStorage:{getItem:()=>'9'},saveCfg(){},start(){started++;}};
 vm.createContext(c);vm.runInContext(code,c);els.quickStart.onclick();assert.equal(c.SEATS,null);assert.equal(c.cfg.players,1);assert.equal(started,1);
});
test('prompts name the stick for the touch seat only',()=>{
 const c=game({seats:[{dev:'kb1'},{dev:'touch'},null,null],people:[1,2]});
 assert.match(c.controlLine(2),/^P2 · Stick moves/);assert.match(c.controlLine(1),/Swing: F/);
});
test('a guest online always has the stick',()=>{
 const c=game({role:'client',seats:[{dev:'kb1'},{dev:'kb2'},null,null]});c.push(0,1);assert.equal(c.humanInput(1).my,1);
});
test('the couch screen speaks for the device in your hands',()=>{
 const words=(phone,keyboard,taken,tap)=>{const c={keyboardSeen:keyboard,touchFirst:phone};vm.createContext(c);vm.runInContext(between('function joinHint(','function renderParty('),c);return c.joinHint(d=>taken.includes(d),tap);};
 assert.equal(words(false,true,[],false),'Press F, J or A on a controller');
 assert.equal(words(false,true,['kb1'],false),'Press J or A on a controller');
 assert.equal(words(false,true,['kb1','kb2'],false),'Press A on a controller');
 assert.equal(words(true,false,[],true),'or press A on a controller');
 assert.equal(words(true,false,['touch'],false),'Connect a controller, then press A');
 assert.doesNotMatch(between('<div id="friendsRoute"','<div id="quitDialog"'),/this PC\b/);
 const order=[],mark={},el=id=>mark[id]||(mark[id]={classList:{add:k=>order.push(id+'+'+k),remove:k=>order.push(id+'-'+k)},before:x=>order.push(x.id+' before '+id),id,querySelector:()=>({})});
 const code=page.split('\n').find(l=>l.startsWith("if(touchFirst){$('tParty').before("));
 for(const phone of [true,false]){order.length=0;const c={touchFirst:phone,HERE:'phone',$:el};vm.createContext(c);vm.runInContext(code,c);
  assert.deepEqual(order,phone?['tOnline before tParty','tParty-primary','tOnline+primary']:[]);}
});
