'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
const fn=name=>{const all=source.split(/\r?\n/),at=all.findIndex(l=>l.startsWith('function '+name+'('));return /\}\s*$/.test(all[at])?all[at]:all.slice(at,all.indexOf('}',at)+1).join('\n');};
function fixture(role=null,seats=[{dev:'pad',idx:0,padId:'same-model'},{dev:'pad',idx:3,padId:'same-model'}],more={}){
 const els={},el=id=>els[id]||(els[id]={hidden:true,dataset:{},children:[],contains(){return false;},querySelector:()=>({focus(){c.focused=id;}}),replaceChildren(){this.children=[];},appendChild(x){this.children.push(x);},setAttribute(k,v){this[k]=v;}});
 const c={touchFirst:false,keyboardSeen:true,INPUT:'pad',cancelReplacement(){},CKControls:require('../game/controls.js'),CONTROLS:require('../game/controls.js').fresh(),PADS:[{index:0,id:'same-model'},{index:3,id:'same-model'}],padPrev:{},knownPads:new Map(),recoveryArmed:new Set(),blockedArenaPads:new Map(),classicDevices:new Map(),classicPads:new WeakMap(),heldArenaKeys:new Set(),blockedArenaKeys:new Set(),keys:{},arenaTaps:new Set(),SEATS:seats,PARTY:{seats:[]},cfg:{players:seats.filter(Boolean).length},G:{demo:false,over:false,ents:seats.flatMap((d,i)=>d?[{human:i+1}]:[])},CUP:null,NET:{role,menuOpen:false},massBattleUI:null,classicSeatCount:2,recoverySeat:0,recoverySignature:'',paused:false,party:false,at:'pause',time:5000,said:[],$:el,document:{getElementById:el,createElement:()=>el('b'+Math.random())},performance:{now:()=>c.time},padStateIdx:idx=>({index:idx,mx:0,my:0,aimX:0,aimY:0,...c.inputs[idx]}),inputs:{},partyOpen:()=>c.party,visibleScreen:()=>c.at?{id:c.at}:undefined,feed:t=>c.said.push(t),touchWanted:true,showTouch(on){c.thumbs=on;},sfx(){},syncCup(){c.synced=true;},renderParty(){},setPause(p){c.paused=p;c.at=p?'pause':'';},resetMouse(){},clearArenaInput(){for(const k in c.keys)c.keys[k]=false;},isMine:e=>e.human,...more};
 vm.createContext(c);el('online');
 for(const name of ['bindDevice','deviceSeats','lostSeats','missingDevices','seatAway','localSeatNumbers','padAtRest','loseDevice','reconcileDevices','reclaimDevice',...(source.includes('function padSeat(')?['padSeat']:[]),'recoveryPad','gameplayPad','prepareArenaSeats','classicPad','latePad','peopleHere','aloneHere'])vm.runInContext(fn(name),c);
 vm.runInContext(source.split(/\r?\n/).find(l=>l.startsWith('const seatDevice='))+'\nlet lateSaid=0;\n'+source.slice(source.indexOf("let seatAsk=''"),source.indexOf('function reclaimDevice(device){'))+'\n'+source.slice(source.indexOf('function seatInput('),source.indexOf('function humanInput(')),c);
 vm.runInContext(source.split(/\r?\n/).find(l=>l.startsWith("document.getElementById('deviceRecoveryGo').onclick=")),c);
 c.reconcileDevices();
 // Let go of the box's calm, then press one of its buttons the way a finger would.
 return {c,els,press(id){c.time+=700;assert.equal(els[id].hidden,false,id+' is on the screen');return els[id].onclick();},pad(idx,e){c.inputs[idx]={};c.reconcileDevices();c.recoveryPad(idx,{});return c.recoveryPad(idx,e);}};
}
test('offline disconnect reserves every knight and pauses without compacting seats',()=>{const {c,els}=fixture();c.PARTY.seats=c.SEATS.map(s=>({...s}));c.loseDevice(0);assert.equal(c.paused,true);assert.equal(c.SEATS.length,2);assert.equal(c.SEATS[1].idx,3);assert.equal(c.PARTY.seats[0].missing,true);assert.match(els.deviceRecoveryStatus.textContent,/^Player 1 has lost their controller\.$/);});
test('host controller loss keeps online simulation and unaffected local inputs running',()=>{const {c,els}=fixture('host');c.inputs[3]={mx:1,atk:true};c.loseDevice(0);assert.equal(c.paused,false);assert.equal(c.NET.menuOpen,false);assert.equal(c.seatInput(c.SEATS[0]).atk,false);assert.equal(c.seatInput(c.SEATS[1]).mx,1);assert.equal(c.seatInput(c.SEATS[1]).atk,true);assert.match(els.deviceRecoveryStatus.textContent,/The match goes on\.$/);});
test('polling notices absence without a browser event; a returning model/index stays missing',()=>{const {c}=fixture();c.PADS=c.PADS.filter(g=>g.index!==0);c.reconcileDevices();assert.equal(c.SEATS[0].missing,true);c.PADS.push({index:0,id:'same-model'});c.reconcileDevices();assert.equal(c.SEATS[0].missing,true);assert.equal(c.reclaimDevice({dev:'pad',idx:0}),true);assert.equal(c.SEATS[0].missing,false);});
test('replacement model at the same browser index also requires deliberate reclaim',()=>{const {c}=fixture();c.PADS[0].id='replacement';c.reconcileDevices();assert.equal(c.SEATS[0].missing,true);assert.equal(c.SEATS[1].missing,undefined);});
test('filtered list reorder preserves explicit ownership and never reports loss',()=>{const {c}=fixture();c.PADS.reverse();c.reconcileDevices();assert.deepEqual(c.SEATS.map(s=>s.idx),[0,3]);assert.equal(c.missingDevices().length,0);});
test('an occupied controller cannot take a missing knight',()=>{const {c}=fixture();c.loseDevice(0);assert.equal(c.reclaimDevice({dev:'pad',idx:3}),false);assert.equal(c.SEATS[0].missing,true);assert.equal(c.recoveryPad(3,{a:true}),false);});
test('multiple missing seats use an explicit selection and preserve the other reservation',()=>{const {c}=fixture();c.loseDevice(0);c.loseDevice(3);c.PADS=[{index:6,id:'same-model'}];c.recoveryPad(6,{});c.recoveryPad(6,{right:true});assert.equal(c.recoverySeat,2);c.recoveryPad(6,{a:true});assert.equal(c.SEATS[1].idx,6);assert.equal(c.SEATS[0].missing,true);assert.equal(c.SEATS[1].missing,false);});
test('held A on reconnect does not reclaim until neutral then a deliberate press',()=>{const {c}=fixture();c.loseDevice(0);c.inputs[0]={atk:true,a:true};c.recoveryPad(0,{a:true});assert.equal(c.SEATS[0].missing,true);c.inputs[0]={};c.recoveryPad(0,{});c.inputs[0]={atk:true,a:true};c.recoveryPad(0,{a:true});assert.equal(c.SEATS[0].missing,false);assert.equal(c.gameplayPad(c.padStateIdx(0)).atk,false);c.inputs[0]={mx:1};assert.equal(c.gameplayPad(c.padStateIdx(0)).mx,0);c.inputs[0]={};c.gameplayPad(c.padStateIdx(0));c.inputs[0]={atk:true};assert.equal(c.gameplayPad(c.padStateIdx(0)).atk,true);});
test('keyboard recovery rejects an occupied half and blocks physically held keys',()=>{const {c}=fixture();c.SEATS[1]={dev:'kb1'};c.loseDevice(0);assert.equal(c.reclaimDevice({dev:'kb1'}),false);c.heldArenaKeys.add('KeyJ');assert.equal(c.reclaimDevice({dev:'kb2'}),true);assert.equal(c.blockedArenaKeys.has('KeyJ'),true);assert.equal(c.SEATS[1].dev,'kb1');});
test('offline seats survive setup, five rematches and Cup preparation; count change is deliberate',()=>{const {c}=fixture();const seats=c.SEATS;for(let i=0;i<8;i++){c.prepareArenaSeats();assert.equal(c.SEATS,seats);}c.cfg.players=1;c.prepareArenaSeats();assert.equal(c.SEATS,null);});
test('classic pad allocation reserves lost owners and avoids taking occupied controllers',()=>{const {c}=fixture();c.SEATS=null;const a=c.G.ents[0],b=c.G.ents[1];assert.equal(c.classicPad(1,a).index,0);assert.equal(c.classicPad(2,b).index,3);c.loseDevice(0);c.PADS=[{index:3,id:'same-model'},{index:5,id:'same-model'}];assert.equal(c.classicPad(1,a),null);assert.equal(c.classicPad(2,b).index,3);c.recoverySeat=1;assert.equal(c.reclaimDevice({dev:'kb1'}),true);assert.equal(c.seatInput(c.classicDevices.get(1)).atk,false);});
test('controller edge history follows browser index after list reorder',()=>{const {c}=fixture();c.SEATS=[];c.G.demo=true;c.recoveryPad=()=>false;c.cupVoting=()=>false;c.calls=[];c.menuActivate=()=>c.calls.push('activate');c.menuBack=()=>{};c.menuNav=()=>{};c.shout=()=>{};c.stillSwinging=()=>false;c.padState=i=>c.padStateIdx(c.PADS[i].index);vm.runInContext(source.slice(source.indexOf('function padEdges(){'),source.indexOf("addEventListener('gamepaddisconnected'")),c);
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
test('Cup cannot advance readiness or consume a round while a controller is missing',()=>{const {c}=fixture();c.loseDevice(0);c.CUP={round:0,players:[]};c.CKCup={advance(){throw new Error('Must not advance');}};vm.runInContext(fn('nextCupRound'),c);c.nextCupRound();assert.equal(c.CUP.round,0);});

const phone={touchFirst:true,keyboardSeen:false,INPUT:'touch'},pads=(...list)=>list.map(index=>({index,id:'same-model'}));
const sofa=(...devs)=>devs.map(d=>d==='touch'||d==='kb1'||d==='kb2'?{dev:d}:{dev:'pad',idx:d,padId:'same-model'});
test('on a phone, one button carries on when a friend’s controller dies, and the friend can come back',()=>{
 const {c,els,press,pad}=fixture(null,sofa('touch',3),phone);
 c.PADS=pads(0);c.reconcileDevices();
 assert.equal(c.paused,true);assert.equal(els.deviceRecovery.hidden,false);
 assert.equal(els.deviceRecoveryGo.textContent,'Carry on without Player 2');
 assert.equal(els.resumeBtn.hidden,true,'Resume would only be refused');
 for(const id of ['deviceRecoverySeats','deviceRecoveryKb1','deviceRecoveryKb2','deviceRecoveryTouch'])assert.equal(els[id].hidden,true,id);
 els.deviceRecoveryGo.onclick();assert.equal(c.paused,true,'a swing already on its way does not answer the question');
 press('deviceRecoveryGo');
 assert.deepEqual([c.paused,els.deviceRecovery.hidden,els.resumeBtn.hidden],[false,true,false]);
 assert.deepEqual([c.SEATS[1].missing,c.SEATS[1].idx,c.missingDevices().length],[true,3,0],'the seat is kept, and holds nobody up');
 assert.equal(c.seatAway(c.G.ents[1]),true);assert.equal(c.seatAway(c.G.ents[0]),false);
 c.PADS=pads(0,3);c.reconcileDevices();assert.equal(c.said.at(-1),'Player 2: press A to come back.');
 assert.equal(pad(3,{a:true}),true);
 assert.deepEqual([c.SEATS[1].missing,!!c.SEATS[1].away,c.seatAway(c.G.ents[1])],[false,false,false]);assert.equal(c.said.at(-1),'Player 2 is back.');
});
test('the box never sits over a menu, and a free controller works the menu there',()=>{
 const {c,els}=fixture(null,sofa('touch',3),phone);c.PADS=pads(0);c.reconcileDevices();
 c.G={demo:true,over:false,ents:[]};c.paused=false;
 for(const at of ['menu','quickRoute','friendsRoute','setup','settings','howto','wardrobe','online','party']){
  c.at=at;c.party=false;c.renderDeviceRecovery();assert.equal(els.deviceRecovery.hidden,true,at);
  assert.equal(c.recoveryPad(0,{a:true}),false,at);
 }
 for(const at of ['lobby','cupResults']){c.at=at;c.renderDeviceRecovery();assert.equal(els.deviceRecovery.hidden,false,at);}
 c.G.demo=false;for(const at of ['settings','controls']){c.at=at;c.renderDeviceRecovery();assert.equal(els.deviceRecovery.hidden,true,at);}
});
test('two lost controllers leave a way on for a phone and for a computer',()=>{
 const three=fixture(null,sofa(0,'kb1',3));three.c.PADS=[];three.c.reconcileDevices();
 assert.equal(three.els.deviceRecoveryGo.textContent,'Carry on without Players 1 and 3');three.press('deviceRecoveryGo');
 assert.deepEqual(three.c.SEATS.map(s=>!!s.away),[true,false,true]);assert.equal(three.c.paused,false);
 for(const [kind,button]of [[phone,'deviceRecoveryTouch'],[{},'deviceRecoveryKb1']]){
  const both=fixture(null,sofa(0,3),kind);both.c.PADS=[];both.c.reconcileDevices();
  assert.equal(both.els.deviceRecoveryGo.hidden,true,'nobody is left to carry on');
  assert.deepEqual(both.els.deviceRecoverySeats.children.map(b=>b.textContent),['Player 1','Player 2']);
  both.press(button);assert.equal(both.els.deviceRecoveryGo.textContent,'Carry on without Player 2');
  both.press('deviceRecoveryGo');assert.equal(both.c.paused,false);assert.equal(both.c.SEATS[0].missing,false);
 }
});
test('Play by touch is offered on a touch screen when no thumb has a seat, and takes the lost seat',()=>{
 const shown=(devs,more)=>{const f=fixture(null,sofa(...devs),more);f.c.PADS=[];f.c.reconcileDevices();return f;};
 const alone=shown([0],phone);assert.equal(alone.els.deviceRecoveryTouch.hidden,false);assert.equal(alone.els.deviceRecoveryStatus.textContent,'Your controller has dropped out.');
 alone.press('deviceRecoveryTouch');assert.equal(alone.c.thumbs,true,'and the stick and buttons come up');assert.deepEqual({...alone.c.SEATS[0]},{dev:'touch',missing:false});assert.equal(alone.els.deviceRecovery.hidden,true);
 assert.equal(shown([0,3],{...phone,INPUT:'pad'}).els.deviceRecoveryTouch.hidden,false,'a phone keeps it even after a controller was last used');
 assert.equal(shown([0,'touch'],phone).els.deviceRecoveryTouch.hidden,true,'one touch seat is all a screen has');
 assert.equal(shown([0,3]).els.deviceRecoveryTouch.hidden,true,'a computer offers its keyboard');
 assert.equal(shown([0,3],{INPUT:'touch'}).els.deviceRecoveryTouch.hidden,false,'a computer with a touch screen, once touched');
 const desk=shown([0]);assert.deepEqual([desk.els.deviceRecoveryKb1.textContent,desk.els.deviceRecoveryKb1.hidden,desk.els.deviceRecoveryKb2.hidden],['Play by keyboard',false,true]);
});
test('a refused Rematch asks on the results, and carrying on starts it',()=>{
 const {c,els,press}=fixture(null,sofa('kb1',3));c.G.over=true;c.at='end';c.PADS=pads(0);c.reconcileDevices();
 assert.equal(els.deviceRecovery.hidden,true,'a controller put down after the match is no question');
 const started=[],from=source.indexOf('function start('),guard=source.slice(from,source.indexOf('if(classicSeatCount!==cfg.players){',from));
 vm.runInContext(guard+'started();}',Object.assign(c,{started:()=>started.push(1)}));
 c.start();assert.equal(started.length,0);assert.equal(els.deviceRecovery.hidden,false);assert.equal(c.focused,'deviceRecovery');
 press('deviceRecoveryGo');assert.equal(started.length,1);assert.equal(c.SEATS[1].missing,true);
});
test('a bot minds the knight of an absent player, and only that knight',()=>{
 const step=source.match(/let inp=(e\.human.*?botInput\(e,dt\));/)[1],c={seatAway:e=>e.id===2,humanInput:()=>'hands',botInput:()=>'bot',watchGame:{bot:()=>'watch bot'},G:{},dt:0};
 vm.createContext(c);const by=e=>vm.runInContext(step,Object.assign(c,{e}));
 assert.deepEqual([by({id:1,human:1}),by({id:2,human:2}),by({id:3,human:0})],['hands','bot','bot']);c.G.horde={};assert.equal(by({id:2,human:2}),'watch bot');
});
test('somebody still swinging when a controller dies answers nothing until they stop',()=>{
 const {c,els}=fixture();c.SEATS=sofa(0,3);c.reconcileDevices();c.visibleScreen=()=>({id:'pause'});c.partyOpen=()=>false;c.cupVoting=()=>false;c.menuNav=()=>{};c.menuBack=()=>{};c.mousePlayable=()=>false;c.stillSwinging=()=>false;c.shout=()=>{};c.classicPad=()=>null;
 c.did=[];c.menuActivate=()=>c.did.push('A');c.setPause=on=>{c.paused=on;c.did.push(on?'pause':'back to the match');};c.padState=i=>c.padStateIdx(c.PADS[i].index);vm.runInContext(source.slice(source.indexOf('function padEdges(){'),source.indexOf('\n}\n',source.indexOf('function padEdges(){'))+3),c);
 const heard=[],on={};c.addEventListener=(type,f,o)=>{assert.equal(o.capture,true);on[type]=f;};vm.runInContext(source.split(/\r?\n/).find(l=>l.includes('lossBusy())')&&l.includes("'pointerdown','click'")),c);
 const tap=(type,code)=>{let stopped=false;on[type]({code,preventDefault(){},stopImmediatePropagation(){stopped=true;}});heard.push(!stopped);return !stopped;};
 const pad=(idx,e)=>{c.inputs[idx]={};c.padEdges();c.inputs[idx]=e;c.padEdges();c.inputs[idx]={};c.padEdges();};
 c.PADS=pads(0);c.padEdges();c.reconcileDevices();assert.equal(c.paused,true);c.did.length=0;
 for(let i=0;i<12;i++){c.time+=300;pad(0,{a:true});}
 assert.deepEqual(c.did,[],'twelve swings, no answer');assert.equal(c.SEATS[1].away,undefined);
 for(let i=0;i<6;i++){c.time+=250;assert.equal(tap('pointerdown'),false);assert.equal(tap('click'),false,'a thumb on Swing cannot press Quit');}
 c.time+=300;assert.equal(tap('keydown','Enter'),false);assert.equal(tap('keydown','ArrowDown'),true,'looking around is fine');
 c.time+=700;pad(0,{a:true});assert.deepEqual(c.did,['A'],'and then the first real press counts');assert.equal(tap('click'),true);
});
test('two controllers that come back together each get their own knight',()=>{
 const {c}=fixture(null,sofa('kb1',0,3));c.PADS=pads(0);c.reconcileDevices();c.time+=700;vm.runInContext('carryOnWithout()',c);c.PADS=[];c.reconcileDevices();
 c.PADS=pads(0,3);c.reconcileDevices();for(const i of [0,3]){c.inputs[i]={};c.recoveryPad(i,{});}
 c.recoveryPad(3,{a:true});assert.equal(c.SEATS[2].missing,false);assert.equal(c.SEATS[1].missing,true);
 c.recoveryPad(0,{a:true});assert.deepEqual(c.SEATS.slice(1).map(s=>[s.idx,s.missing]),[[0,false],[3,false]]);
});
// Three controllers of different makes, and one player on touch. seats() reads "P2 xbox" and so on.
function party(kind={0:'xbox',1:'sony',2:'nintendo'}){
 const f=fixture(null,[{dev:'touch'},...[0,1,2].map(idx=>({dev:'pad',idx,padId:kind[idx]}))],{...phone,PADS:[0,1,2].map(index=>({index,id:kind[index]}))}),{c}=f;
 const plug=(...list)=>{c.PADS=list.map(([index,id])=>({index,id}));for(const [i]of list)c.inputs[i]??={};c.reconcileDevices();c.time+=700;for(const [i]of list)c.recoveryPad(i,{});};
 const mine=()=>c.SEATS.slice(1).map((s,i)=>'P'+(i+2)+' '+(s.missing?s.away?'away':'lost':c.PADS.find(p=>p.index===s.idx).id)).join(', ');
 plug([0,kind[0]],[1,kind[1]],[2,kind[2]]);return {...f,plug,mine,say:()=>f.els.deviceRecoveryStatus.textContent,press:(i,e={a:true})=>{c.recoveryPad(i,e);c.recoveryPad(i,{});}};
}
test('with one player away, a second loss names only the new one, and a stray nudge never takes the wrong knight',()=>{
 const {c,els,plug,mine,say,press}=party();plug([1,'sony'],[2,'nintendo']);assert.equal(say(),'Player 2 has lost their controller.');els.deviceRecoveryGo.onclick();
 plug([2,'nintendo']);assert.equal(say(),'Player 3 has lost their controller.');assert.equal(els.deviceRecoveryGo.textContent,'Carry on without Player 3');
 plug([0,'xbox'],[2,'nintendo']);press(0,{right:true});press(0);assert.equal(mine(),'P2 xbox, P3 lost, P4 nintendo','it used to take Player 3');
 plug([0,'xbox'],[1,'sony'],[2,'nintendo']);press(1);assert.equal(mine(),'P2 xbox, P3 sony, P4 nintendo');assert.equal(els.deviceRecovery.hidden,true);
 // Everybody away, the match running and no box to pick from: waggling the stick picks nobody.
 plug();els.deviceRecoveryGo.onclick();assert.equal(mine(),'P2 away, P3 away, P4 away');
 plug([1,'sony']);press(1,{right:true});press(1,{right:true});press(1);assert.equal(mine(),'P2 away, P3 sony, P4 away');
});
test('a controller that comes back in another slot still gets its own knight',()=>{
 const {plug,mine,press}=party();plug([2,'nintendo']);
 // Browsers hand out the lowest free slot, so the first one back is not always the first one lost.
 plug([0,'sony'],[2,'nintendo']);press(0);assert.equal(mine(),'P2 lost, P3 sony, P4 nintendo');
 plug([0,'sony'],[1,'xbox'],[2,'nintendo']);press(1);assert.equal(mine(),'P2 xbox, P3 sony, P4 nintendo');
 plug([0,'sony'],[1,'xbox']);plug([0,'sony'],[1,'xbox'],[5,'spare']);press(5);assert.equal(mine(),'P2 xbox, P3 sony, P4 spare','a new controller takes the knight that is waiting');
});
test('a player picked on purpose stays picked while somebody else comes back',()=>{
 const {c,els,plug,mine,say,press}=party();plug();plug([0,'xbox'],[1,'sony']);assert.equal(say(),'Players 2, 3 and 4 have lost their controllers.');
 press(0,{right:true});press(0,{right:true});assert.equal(c.recoverySeat,4);
 press(1);assert.equal(mine(),'P2 lost, P3 sony, P4 lost');assert.equal(say(),'Players 2 and 4 have lost their controllers.');assert.equal(c.recoverySeat,4);
 press(0);assert.equal(mine(),'P2 lost, P3 sony, P4 xbox');
 // The pick is used up: the next controller goes by its own make again.
 const tap=party();tap.plug();tap.plug([0,'xbox'],[1,'sony']);tap.els.deviceRecoverySeats.children.at(-1).onclick();tap.press(0);assert.equal(tap.mine(),'P2 lost, P3 lost, P4 xbox','a tap on Player 4 counts too');
 tap.press(1);assert.equal(tap.mine(),'P2 lost, P3 sony, P4 xbox');
 const again=party();again.plug();again.plug([0,'xbox']);again.press(0,{right:true});again.plug();again.plug([0,'xbox']);again.press(0);assert.equal(again.mine(),'P2 xbox, P3 lost, P4 lost','a pick is forgotten when that controller drops again');
});
