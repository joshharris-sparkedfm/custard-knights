'use strict';
// Real key presses on the real Cup vote screen: the page's own key listener, pad reader and buttons.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Cup=require('../game/cup.js'),Controls=require('../game/controls.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r','');
const page=read('index.html'),lines=page.split('\n');
const slice=(from,to)=>{const at=page.indexOf(from);assert.ok(at>=0,from);const end=page.indexOf(to,at);assert.ok(end>at,to);return page.slice(at,end);};
const line=start=>lines.find(l=>l.startsWith(start))||'';

// Just enough of a page for one screen of buttons.
function dom(){
 const doc={activeElement:null};
 class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.kids=[];this.parent=null;this.dataset={};this.attrs={};this.words='';this.hidden=false;this.disabled=false;const names=new Set();
   this.classList={add:n=>names.add(n),toggle:(n,on)=>{on?names.add(n):names.delete(n);},contains:n=>names.has(n)};}
  append(...list){for(const n of list){const k=typeof n==='string'?Object.assign(new Node('#text'),{words:n}):n;k.parent=this;this.kids.push(k);}}
  after(){}
  replaceChildren(){if(this.contains(doc.activeElement))doc.activeElement=doc.body;this.kids=[];}
  set textContent(t){this.kids=[];this.words=String(t);} get textContent(){return this.words+this.kids.map(k=>k.textContent).join('');}
  setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return k in this.attrs?this.attrs[k]:null;} hasAttribute(k){return k==='data-back'&&this.dataset.back!==undefined;}
  contains(n){for(;n;n=n.parent)if(n===this)return true;return false;}
  matches(q){return q.split(',').some(s=>{const [,tag,at,key,op,val,on]=s.trim().match(/^(\w*)(\[data-([\w-]+)(?:([$]?=)"?([^\]"]*)"?)?\])?(:enabled)?$/)||[];
   if(!s||tag&&this.tagName!==tag.toUpperCase()||on&&this.disabled||!tag&&!at)return false;if(!at)return true;
   const has=this.dataset[key.replace(/-(\w)/g,(_,c)=>c.toUpperCase())];return has!==undefined&&(!op||(op==='='?has===val:has.endsWith(val)));});}
  all(){return this.kids.flatMap(k=>[k,...k.all()]);}
  querySelectorAll(q){return this.all().filter(n=>n.matches(q.replace('#cupResults ','').replace(',[tabindex="0"]','')));}
  querySelector(q){return this.querySelectorAll(q)[0]||null;}
  getClientRects(){return [{}];} scrollIntoView(){} closest(){return null;}
  focus(){if(this.disabled)return;const was=doc.activeElement;doc.activeElement=this;if(was!==this)was?.onblur?.();}
  click(){if(!this.disabled)this.onclick?.();}
 }
 doc.createElement=t=>new Node(t);doc.body=new Node('body');doc.activeElement=doc.body;
 doc.querySelector=q=>doc.body.querySelector(q);
 return doc;
}
// Two people at one keyboard unless told otherwise, with a round just finished and the screen settled.
function cup(devs=[{dev:'kb1'},{dev:'kb2'}],{role=null,solo=false}={}){
 const document=dom(),timers=[],listeners={};let now=5000,nav=0;
 const c={document,window:{},CKCup:Cup,CKControls:Controls,CONTROLS:Controls.fresh(),NET:{role,peer:{id:'me'}},cfg:{players:devs.length},SEATS:role||solo?null:devs,classicDevices:new Map(solo&&devs[0]?[[1,devs[0]]]:[]),
  performance:{now:()=>now},queueMicrotask:f=>timers.push(f),addEventListener:(type,f)=>(listeners[type]||=[]).push(f),massBattleUI:null,G:{demo:false,over:true},paused:false,
  MAPS:new Proxy({},{get:(_,k)=>({name:String(k)})}),mapThumb:()=>document.createElement('canvas'),musicCue:'defeat',cueMusic(){},productEvent(){},showCollectionReward(){},findsUI:{again(){}},sofaTally:null,seatDevice:n=>c.SEATS?.[n-1],
  missingDevices:()=>[],askForSeat(){},broadcast(){},toMenu(){c.left=true;},partyLeave(){},menuNav(){nav++;},menuBack(){},menuFocus:new Map(),runCupRound(){c.started=(c.started||0)+1;cupScreen().hidden=true;},
  PADS:[],padPrev:{},padStates:{},padAtRest:()=>true,partyOpen:()=>false,recoveryPad:()=>false,lossBusy:()=>false,stillSwinging:()=>false,aloneHere:()=>solo};
 c.padState=i=>c.padStates[c.PADS[i].index];
 const stage=document.createElement('div'),box=Object.assign(document.createElement('aside'),{hidden:true}),other={hidden:true};document.body.append(stage);
 const cupScreen=()=>stage.kids[0];
 c.$=id=>({stage,deviceRecovery:box,cupResults:cupScreen()})[id]||other;
 c.visibleScreen=()=>cupScreen().hidden?undefined:cupScreen();
 c.showScreen=()=>{cupScreen().hidden=false;timers.push(()=>c.focusScreen(cupScreen()));};
 vm.createContext(c);
 vm.runInContext('let CUP=null;',c);
 vm.runInContext([read('game/cup-ui.js'),'const {CKCupUI}=window;',line('function localSeatNumbers('),line('function keyboardProfile('),line('function menuControls('),line('function focusScreen('),line('const cupLocalKeys='),line('const cupUI='),slice('function showCup(){','\nfunction receiveCup('),line('function cupReady('),line('function nextCupRound('),slice('// Everyone votes and readies up','function restoreCupRules(){'),slice('function menuActivate(){','\nfunction menuBack('),slice('let lateSaid=0;','// One press that ends it'),slice('function padEdges(){',"addEventListener('gamepaddisconnected'"),
  slice("addEventListener('keydown',ev=>{\n if(massBattleUI?.active())return;\n const sc=visibleScreen();if(!sc",'\n},true);')+'\n},true);'].join('\n'),c);
 const players=devs.map((d,i)=>({key:role==='client'?'peer:me':'local:'+(i+1),name:'Player '+(i+1),seat:role==='client'?0:i+1,peer:role==='client'?'me':null}));
 if(role==='client'){players.push({key:'local:1',name:'Host',seat:1});c.NET.conn={open:true,send:m=>{Cup.ready(state,'peer:me',m.choice,m.ready);vm.runInContext('showCup()',c);tick();}};}
 const state=Cup.create('c',players);if(solo)state.solo=true;Cup.finish(state,'r1',players.map((p,i)=>({key:p.key,score:9-i})));
 const tick=()=>{while(timers.length)timers.shift()();};
 c.state=state;const open=()=>{vm.runInContext('CUP=state;showCup()',c);tick();};
 const wait=ms=>now+=ms;
 const key=(code,more={})=>{const ev={code,target:document.activeElement,preventDefault(){ev.held=true;},stopImmediatePropagation(){},...more};
  for(const f of listeners.keydown||[])f(ev);
  if(!ev.held&&/Enter$/.test(code)&&document.activeElement.tagName==='BUTTON')document.activeElement.click(); // what a browser does by itself
  tick();return ev.held;};
 const pad=(index,name)=>{const rest={buttons:[]};c.padStates[index]=rest;c.padEdges();c.padStates[index]={...rest,[name]:true};c.padEdges();c.padStates[index]=rest;c.padEdges();tick();};
 const view={c,state,key,pad,wait,tick,open,get nav(){return nav;},at:()=>document.activeElement.dataset.cupFocus||document.activeElement.textContent,find:id=>document.querySelector('[data-cup-focus="'+id+'"]'),
  votes:()=>players.filter(p=>p.key!=='local:1'||role!=='client').map(p=>state.votes[p.key]||0),ready:()=>players.filter(p=>p.key!=='local:1'||role!=='client').map(p=>!!state.ready[p.key])};
 open();wait(2000);return view;
}
test('A, D and F vote for Player 1, the arrows and J for Player 2',()=>{
 const s=cup();assert.equal(s.at(),'local:1-vote-0');
 assert.equal(s.key('KeyD'),true);assert.deepEqual(s.votes(),[1,0]);
 s.key('ArrowRight');assert.deepEqual(s.votes(),[1,1]);s.key('ArrowLeft');assert.deepEqual(s.votes(),[1,0]);
 s.key('KeyJ');assert.deepEqual(s.ready(),[false,true]);s.key('KeyF');assert.deepEqual(s.ready(),[true,true]);
 assert.equal(s.c.started,undefined);assert.equal(s.nav,0,'no key also moved the menu');
});
test('Enter starts the round once everyone is ready, and the start button says so',()=>{
 for(const code of ['Enter','NumpadEnter','Space']){
  const s=cup();s.key('KeyD');s.key('ArrowRight');s.key('KeyF');
  assert.equal(s.find('next').disabled,true);assert.equal(s.find('next').textContent,'Start round 2');
  s.key('KeyJ');assert.equal(s.at(),'next','the highlight goes to the button that starts it');
  assert.deepEqual(s.find('next').kids.filter(k=>k.tagName==='KBD').map(k=>[k.dataset.in,k.textContent]),[['kbm','Enter'],['pad','A']]);
  s.key(code);assert.equal(s.c.started,undefined,'the same press twice cannot skip the last look');
  s.wait(700);s.key(code,{repeat:true});assert.equal(s.c.started,undefined,'nor can a held key');
  s.key(code);assert.equal(s.c.started,1,code);assert.equal(s.state.choice,1,'with the votes as they were cast');
 }
});
test('Enter never undoes a vote or a Ready',()=>{
 const s=cup();s.key('KeyD');assert.equal(s.at(),'local:1-vote-1','the highlight goes with the vote');s.key('KeyF');
 for(const id of ['local:1-vote-0','local:1-vote-1','local:1-ready'])for(const code of ['Enter','NumpadEnter','Space']){
  s.find(id).focus();s.key(code);s.wait(700);assert.deepEqual([s.votes(),s.ready()],[[1,0],[true,false]],id+' '+code);
 }
 s.key('KeyJ');s.wait(700);s.find('local:1-vote-0').focus();s.key('Enter');
 assert.equal(s.c.started,1,'started from wherever the highlight was');assert.equal(s.state.round,1);
});
test('a tap on the arena you chose keeps you ready, and a tap on the other one is a new vote',()=>{
 const s=cup([{dev:'touch'},{dev:'pad',idx:0}]);s.find('local:1-ready').click();s.tick();assert.deepEqual(s.ready(),[true,false]);
 s.find('local:1-vote-0').click();assert.deepEqual([s.votes(),s.ready()],[[0,0],[true,false]]);
 s.find('local:1-vote-1').click();assert.deepEqual([s.votes(),s.ready()],[[1,0],[false,false]]);
});
test('one player picks with the arrows and Enter, or a controller, and the same button then starts it',()=>{
 for(const press of [s=>s.key('Enter'),s=>s.pad(0,'a')]){
  const s=cup([{dev:'pad',idx:0}],{solo:true});s.c.PADS=[{index:0}];
  s.key('ArrowRight');assert.equal(s.nav,1,'arrows walk the menu');s.find('local:1-vote-1').focus();press(s);assert.deepEqual(s.votes(),[1]);
  s.find('local:1-ready').focus();press(s);assert.deepEqual([s.ready(),s.at()],[[true],'next']);
  press(s);assert.equal(s.c.started,undefined);s.wait(700);s.find('local:1-vote-0').focus();press(s);assert.equal(s.c.started,1,'from a vote as well');assert.equal(s.state.choice,1,'and the vote stands');
 }
});
test('a guest at their own screen can be ready, stay ready, and still change their mind',()=>{
 const s=cup([null],{role:'client'});assert.equal(s.find('next'),null);
 s.find('peer:me-ready').focus();s.key('Enter');assert.deepEqual(s.ready(),[true]);s.wait(700);s.key('Enter');assert.deepEqual(s.ready(),[true]);
 s.find('peer:me-vote-1').focus();s.key('Enter');assert.deepEqual([s.votes(),s.ready()],[[1],[false]]);
});
test('Leave Cup and the menu still answer to Enter when the highlight is taken there',()=>{
 const s=cup();s.key('KeyF');s.key('KeyJ');s.wait(700);s.c.document.querySelector('[data-back]').focus();s.key('Enter');
 assert.equal(s.c.left,true);assert.equal(s.c.started,undefined);
});
test('players still swinging when the round ends cannot skip the standings',()=>{
 for(const gap of [150,250,400])for(const devs of [[{dev:'kb1'},{dev:'kb2'}],[{dev:'pad',idx:0},{dev:'pad',idx:1}]]){
  const s=cup(devs);s.c.PADS=[{index:0},{index:1}];const swing=n=>devs[0].dev==='pad'?s.pad(n,'a'):s.key(n?'KeyJ':'KeyF');
  s.c.visibleScreen().hidden=true;s.open();
  for(let t=0;t<9000;t+=gap){swing(0);swing(1);s.wait(gap);}
  assert.deepEqual([s.ready(),s.c.started],[[false,false],undefined],'a swing every '+gap);
  s.wait(700);swing(0);swing(1);assert.deepEqual(s.ready(),[true,true],'once they stop, a press counts at once');
  for(let t=0;t<3000;t+=gap){s.wait(gap);swing(0);swing(1);}assert.equal(s.c.started,undefined,'and swinging on does not start it either');
  s.wait(700);swing(1);assert.equal(s.c.started,1);
 }
});
test('a thumb still on Swing cannot leave the Cup as the standings open',()=>{
 const s=cup([{dev:'touch'},{dev:'pad',idx:0}]);s.c.visibleScreen().hidden=true;s.open();
 const leave=()=>s.c.document.querySelector('[data-back]').click();
 leave();assert.equal(s.c.left,undefined);s.wait(1300);leave();assert.equal(s.c.left,true);
});
test('a player whose controller is lost is shown as away, with no vote to cast',()=>{
 const s=cup();s.c.SEATS[1]={dev:'pad',idx:0,missing:true,away:true};vm.runInContext('syncCup()',s.c);s.tick();
 assert.equal(s.find('local:2-ready'),null);assert.match(s.c.visibleScreen().textContent,/Away/);
 s.key('KeyF');s.wait(700);s.key('Enter');assert.equal(s.c.started,1);
});
