'use strict';
// Friends whose device dies, and friends who come back. The shipped room code runs against a pretend PeerJS.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Recovery=require('../game/online-recovery.js'),Cup=require('../game/cup.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
function fn(name){const m=new RegExp('^(?:async )?function '+name+'\\(','m').exec(source);assert.ok(m,name);const next=/\n(?:async )?function |\n\/\/ |\n(?:const|let|document|addEventListener|\$\()/g;next.lastIndex=m.index+1;const end=next.exec(source);return source.slice(m.index,end.index)+'\n';}
class Line{constructor(){this.connectionState='connected';this.heard=[];}addEventListener(k,f){if(k==='connectionstatechange')this.heard.push(f);}go(state){this.connectionState=state;for(const f of this.heard)f();}}
class Conn{constructor(peer){this.peer=peer;this.on_={};this.open=false;this.sent=[];this.peerConnection=new Line();}on(k,f){(this.on_[k]??=[]).push(f);}emit(k,v){for(const f of this.on_[k]||[])f(v);}send(m){this.sent.push(JSON.parse(JSON.stringify(m)));}close(){if(!this.open)return;this.open=false;this.shut=true;this.emit('close');}last(t){return this.sent.filter(m=>m.t===t).at(-1);}}
function room(role){
 const clocks=new Map();let ids=0;const seconds=n=>{for(let i=0;i<n;i++)for(const f of [...clocks.values()])f();};
 const els={},peers=[],c={NET:{role:null,conns:new Map(),players:[]},CUP:null,CKCup:Cup,G:{demo:true,over:false},BONK:null,PROG:{receipts:[]},MAPS:{courtyard:{},bog:{}},MODES:{kotp:{},ffa:{}},some:(n,t)=>n+' '+t+(n===1?'':'s'),cfg:{players:1,mode:'ffa'},document:{hidden:false,addEventListener(){}},onlineRetry:null,PEER_PREFIX:'test-',productJoin:null,productEvents:null,sfxMixer:null,crypto:{randomUUID:()=>'cup-1'},
  cupUI:{shown:null,hide(){this.shown=null;},render(s){this.shown=JSON.parse(JSON.stringify(s));}},myName:()=>'Hugo',roomCode:()=>'ABCDE',said:'',screen:'online',roomPlanLine:()=>'King of the Pie on a surprise arena.',lobbyMsg:m=>{c.said=m;},showLobby(){c.screen='lobby';},showScreen(id){c.screen=id;},toMenu(){c.G={demo:true};c.screen='menu';},newGame(demo,setup){c.G={demo,over:false,roundId:setup?.roundId,ents:setup?.ents||[]};},cleanKit:k=>k,loadProfile:()=>({}),loadPeer:async()=>({}),queueMicrotask:f=>f(),setInterval:(f,ms)=>{assert.equal(ms,1000);clocks.set(++ids,f);return ids;},clearInterval:id=>clocks.delete(id),
  $:id=>els[id]||(els[id]={hidden:false,textContent:'',focus(){c.focus=id;}})};
 for(const n of ['clearBanner','clearArenaInput','restoreCupRules','audio','productJoinEnd','productEvent','renderLobby','feed','initArenaChaos','productArenaStart','matchMusic','menuMusic','showTouch','applySnap','endMatch'])c[n]=()=>{};
 c.showCup=()=>{if(c.CUP&&c.CUP.status!=='playing'){c.screen='cupResults';c.cupUI.render(c.CUP);}};
 class Peer{constructor(){this.id='guest-9';this.on_={};this.open=true;peers.push(this);}on(k,f){(this.on_[k]??=[]).push(f);}emit(k,v){for(const f of this.on_[k]||[])f(v);}connect(){return this.conn=new Conn('host');}destroy(){this.destroyed=true;}}
 c.Peer=Peer;c.onlineRecovery=Recovery.create({schedule:()=>0,unschedule(){}});vm.createContext(c);vm.runInContext(source.split('\n').filter(l=>/^const (lineWait|roomLine)=/.test(l)).join('\n'),c);
 for(const n of ['netReset','leaveOnline','onlineFailure','onlineRoundStatus','beginOnline','admitOnline','watchHost','signalingIssue','peerLifecycle','broadcast','sendLobby','whenLineDies','hostOnline','joinOnline','acceptSequence','dropOldLine','hostRecv','hostDrop','waitLine','showWaiting','validNetSetupShape','validNetSetup','clientRecv','cupReturn','cupAllowsPeer','receiveCup'])vm.runInContext(fn(n),c);
 vm.runInContext("function syncCup(){if(NET.role==='host')broadcast({t:'cup',state:CUP});showCup();}",c);
 return {c,els,peers,seconds,clocks};
}
async function host(){const r=room();await r.c.hostOnline();const peer=r.peers[0];peer.emit('open');
 r.join=(id,name)=>{const conn=new Conn(id);peer.emit('connection',conn);conn.open=true;conn.emit('open');conn.emit('data',{t:'hello',name,kit:{},rosterVersion:1,arenaSizeVersion:1});return conn;};
 // A Cup with everybody in it. finish() ends the round it is on, best score first.
 r.cup=()=>{const c=r.c;c.CUP=Cup.create('cup-1',[{key:'local:1',name:'Hugo',seat:1},...c.NET.players.slice(1).map(p=>({key:'peer:'+p.id,name:p.name,peer:p.id}))]);c.G={demo:false,over:false,ents:[]};};
 r.finish=scores=>{const c=r.c;c.G.over=true;Cup.finish(c.CUP,'r'+c.CUP.round,c.CUP.players.filter(p=>p.name in scores).map(p=>({key:p.key,score:scores[p.name],parries:p.name==='Lars'?1:0})));c.syncCup();};
 r.next=()=>{const c=r.c;for(const p of c.CUP.players)if(p.connected)Cup.ready(c.CUP,p.key,0);assert.equal(Cup.advance(c.CUP),true);c.G={demo:false,over:false,ents:[]};c.syncCup();};return r;}
test('a dead device leaves the Cup vote, and the next round can start',async()=>{
 const h=await host(),lars=h.join('lars-1','Lars'),greta=h.join('greta-1','Greta');h.cup();h.finish({Hugo:1,Lars:3,Greta:2});
 for(const k of ['local:1','peer:greta-1'])Cup.ready(h.c.CUP,k,0);assert.equal(Cup.canAdvance(h.c.CUP),false,'waiting for Lars');
 lars.peerConnection.go('disconnected');assert.equal(Cup.canAdvance(h.c.CUP),false);assert.equal(h.c.NET.players.length,3,'a hiccup is not a goodbye');
 lars.peerConnection.go('connected');assert.equal(h.c.NET.players.length,3);
 lars.peerConnection.go('disconnected');lars.peerConnection.go('failed');h.seconds(44);assert.equal(h.c.NET.players.length,3,'a phone may only be asleep');h.seconds(1);
 assert.equal(Cup.canAdvance(h.c.CUP),true,'nobody waits for a dead phone');assert.deepEqual(Array.from(h.c.NET.players,p=>p.name),['Hugo','Greta']);assert.equal(lars.shut,true);
 assert.equal(greta.last('cup').state.players.find(p=>p.name==='Lars').connected,false);assert.deepEqual(greta.last('lobby').players.map(p=>p.name),['Hugo','Greta']);
 const n=greta.sent.length;lars.peerConnection.go('failed');lars.emit('close');assert.equal(greta.sent.length,n,'and it is only told once');
});
test('a dead device leaves the lobby, the results and a match',async()=>{
 for(const G of [{demo:true},{demo:false,over:true,ents:[]},{demo:false,over:false,ents:[{netId:'lars-1',human:2,name:'Lars'}]}]){
  const h=await host(),lars=h.join('lars-1','Lars');h.c.G=G;lars.peerConnection.go('failed');if(!G.demo&&!G.over)assert.equal(h.clocks.size,0,'nobody waits in the middle of a match');else h.seconds(45);assert.equal(h.c.NET.players.length,1);assert.equal(h.clocks.size,0);if(G.ents?.length)assert.deepEqual({...G.ents[0]},{netId:null,human:0,name:'Lars (bot)'});
 }
});
async function guest(){const r=room();await r.c.joinOnline('ABCDE');const peer=r.peers[0];peer.emit('open');const conn=peer.conn;conn.open=true;conn.emit('open');r.conn=conn;r.hear=m=>conn.emit('data',JSON.parse(JSON.stringify(m)));r.hear({t:'lobby',code:'ABCDE',players:[{name:'Hugo'},{name:'Lars'}]});return r;}
test('a guest is told when the host’s device dies, in the lobby and on the results, with a way out',async()=>{
 const lobby=await guest();lobby.conn.peerConnection.go('disconnected');assert.equal(lobby.c.NET.role,'client');assert.equal(lobby.c.screen,'lobby');lobby.conn.peerConnection.go('connected');assert.equal(lobby.c.NET.role,'client');
 lobby.conn.peerConnection.go('failed');lobby.seconds(179);assert.equal(lobby.c.screen,'lobby');assert.match(lobby.c.said,/^The host has gone quiet\. Waiting for them to come back\. You can leave/);lobby.seconds(1);assert.equal(lobby.c.screen,'online');assert.equal(lobby.els.menuMsg.textContent,'Connection to the host was lost. You can try a new room or return to play.');assert.equal(lobby.els.onlineRetry.hidden,false);assert.equal(lobby.c.focus,'onlineRetry');
 const results=await guest();results.c.G={demo:false,over:true,ents:[]};results.els.lobby={hidden:true};results.conn.peerConnection.go('failed');results.seconds(45);assert.equal(results.c.screen,'online');assert.match(results.els.menuMsg.textContent,/^Connection to the host was lost\. Your completed result and earned rewards are kept\.$/);
 const old=results.conn;await results.c.joinOnline('ABCDE');old.peerConnection.go('failed');results.seconds(400);assert.equal(results.c.NET.role,'client','an old line cannot end a new attempt');
});
test('a friend who drops out of a Cup and comes back keeps their seat, points and history',async()=>{
 const h=await host(),first=h.join('lars-1','Lars'),greta=h.join('greta-1','Greta');h.cup();h.finish({Hugo:1,Lars:3,Greta:2});h.next();
 first.close();assert.equal(h.c.cupAllowsPeer('lars-1'),false);const lars=h.join('lars-2','Lars'),seat=h.c.CUP.players.find(p=>p.name==='Lars');
 assert.equal(h.c.CUP.players.length,3);assert.deepEqual([seat.key,seat.peer,seat.connected,seat.points],['peer:lars-2','lars-2',true,3]);assert.equal(h.c.cupAllowsPeer('lars-2'),true);
 assert.equal(h.c.CUP.history[0].points.find(p=>p.points===3).key,'peer:lars-2');assert.deepEqual(h.c.CUP.history[0].awards[0].keys,['peer:lars-2']);assert.equal(Cup.validState(JSON.parse(JSON.stringify(h.c.CUP))),true);
 // The round they missed is a round they missed. The vote after it is theirs again.
 h.finish({Hugo:1,Greta:2});assert.equal(seat.points,3);assert.equal(Cup.validState(JSON.parse(JSON.stringify(h.c.CUP))),true);
 for(const k of ['local:1','peer:greta-1'])Cup.ready(h.c.CUP,k,0);assert.equal(Cup.canAdvance(h.c.CUP),false);
 lars.emit('data',{t:'cup-ready',cupId:'cup-1',round:1,choice:1,ready:true});assert.equal(Cup.canAdvance(h.c.CUP),true);
 assert.deepEqual(greta.last('cup').state,JSON.parse(JSON.stringify(h.c.CUP)));
});
test('a phone that sleeps in the lobby or at the vote is still in the room when it wakes, the host’s phone too',async()=>{
 const h=await host(),lars=h.join('lars-1','Lars');for(let i=0;i<3;i++){lars.peerConnection.go('disconnected');lars.peerConnection.go('failed');h.seconds(40);lars.peerConnection.go('disconnected');lars.peerConnection.go('connected');h.seconds(60);}
 assert.equal(h.c.NET.players.length,2,'each sleep is timed by itself');assert.equal(lars.shut,undefined);
 h.cup();h.finish({Hugo:1,Lars:3});lars.peerConnection.go('failed');h.seconds(30);lars.peerConnection.go('connected');h.seconds(60);lars.emit('data',{t:'cup-ready',cupId:'cup-1',round:0,choice:0,ready:true});Cup.ready(h.c.CUP,'local:1',0);assert.equal(Cup.canAdvance(h.c.CUP),true,'and still has a vote');
 const g=await guest();g.conn.peerConnection.go('failed');g.seconds(120);g.conn.peerConnection.go('connected');assert.match(g.c.said,/^Connected\. Waiting for the host to start/);g.seconds(400);assert.equal(g.c.screen,'lobby');assert.equal(g.c.NET.role,'client');
});
test('a match that starts while a phone is asleep does not wait for it',async()=>{
 const h=await host(),lars=h.join('lars-1','Lars');lars.peerConnection.go('failed');h.seconds(5);h.c.G={demo:false,over:false,ents:[{netId:'lars-1',human:2,name:'Lars'}]};h.seconds(1);assert.equal(h.c.NET.players.length,1);assert.equal(h.c.G.ents[0].name,'Lars (bot)');
});
test('coming back before the old line is known to be dead still finds the seat',async()=>{
 const h=await host(),first=h.join('lars-1','Lars');h.cup();h.finish({Hugo:1,Lars:3});h.join('lars-2','Lars');
 assert.equal(h.c.CUP.players.find(p=>p.name==='Lars').key,'peer:lars-1','nobody is pushed out of a live seat');
 first.peerConnection.go('failed');h.seconds(45);assert.equal(h.c.CUP.players.find(p=>p.name==='Lars').key,'peer:lars-2');assert.equal(h.c.CUP.players.length,2);
 const pip=h.join('pip-1','Pip');assert.equal(h.c.CUP.players.some(p=>p.name==='Pip'),false,'a new friend waits for the next Cup');assert.equal(pip.last('wait'),undefined,'and is not promised the next round');assert.equal(pip.last('cup').state.id,'cup-1');
});
test('a friend who is back while their old line is quiet gets the seat at once, and is told nothing untrue',async()=>{
 for(const state of ['disconnected','failed']){
  const h=await host(),first=h.join('lars-1','Lars');h.join('greta-1','Greta');h.cup();h.finish({Hugo:1,Lars:3,Greta:2});first.peerConnection.go(state);const back=h.join('lars-2','Lars');
  assert.equal(first.shut,true);assert.deepEqual(Array.from(h.c.NET.players,p=>p.id).slice(1),['greta-1','lars-2']);const seat=h.c.CUP.players.find(p=>p.name==='Lars');assert.deepEqual([seat.key,seat.points,seat.connected],['peer:lars-2',3,true]);
  assert.ok(back.last('cup').state.players.some(p=>p.peer==='lars-2'&&p.connected),'the card they are left with has them on it');h.seconds(90);assert.equal(h.c.NET.players.length,3);
 }
 const h=await host();h.join('lars-1','Lars');h.join('lars-2','Lars');assert.equal(h.c.NET.players.length,3,'two friends may share a name while both are here');
});
test('everything a waiting friend reads is true, round by round',async()=>{
 const h=await host();h.join('guest-9','Lars');h.join('greta-1','Greta');h.cup();h.finish({Hugo:1,Lars:3,Greta:2});
 const state=()=>JSON.parse(JSON.stringify(h.c.CUP)),g=await guest();
 // Back during round two: the seat is safe and the next one is theirs.
 h.next();g.hear({t:'wait',next:true});g.hear({t:'cup',state:state()});assert.equal(g.c.screen,'lobby');assert.equal(g.c.said,'The Custard Cup is on round 2 of 3. Your seat and 3 points are safe. You play again in round 3.');
 g.hear({t:'lobby',code:'ABCDE',players:[{name:'Hugo'}]});assert.match(g.c.said,/^The Custard Cup is on round 2 of 3\./,'somebody else coming or going does not change that');
 h.finish({Hugo:1,Greta:2});g.hear({t:'cup',state:state()});assert.equal(g.c.screen,'cupResults');assert.equal(g.c.cupUI.shown.round,1);
 // A friend who never had a seat sees the same card, and then the round after it.
 Cup.disconnect(h.c.CUP,'peer:guest-9');assert.equal(Cup.reseat(h.c.CUP,'peer:guest-9','else'),true);h.next();
 g.hear({t:'start',setup:{cup:state(),roundId:'r3',mapKey:'courtyard',mode:'ffa',ents:[{human:1},{human:2}]}});assert.equal(g.c.screen,'lobby','round two’s card is gone while round three is played');assert.equal(g.c.cupUI.shown,null);
 assert.equal(g.c.said,'The Custard Cup is on round 3 of 3. You can join the next Cup.');
 const plain=await guest();plain.hear({t:'wait',next:true});assert.match(plain.c.said,/^You are in for the next round\./);plain.hear({t:'wait'});assert.equal(plain.c.said,'You are in the room. Waiting for the host; hang tight.','a Beta 147 host does not say');
});
test('only an empty seat can be taken back, and only once',()=>{
 const s=Cup.create('c',[{key:'local:1',name:'Hugo',seat:1},{key:'peer:a',name:'Lars',peer:'a'}]);
 assert.equal(Cup.reseat(s,'peer:a','b'),false,'still there');Cup.disconnect(s,'peer:a');Cup.disconnect(s,'local:1');assert.equal(Cup.reseat(s,'local:1','b'),false,'a sofa seat is not an online one');
 assert.equal(Cup.reseat(s,'peer:a','b'),true);assert.equal(Cup.reseat(s,'peer:a','c'),false);assert.equal(Cup.reseat(null,'x','y'),false);
});
test('Cup awards are plain and count one of everything',()=>{
 const s=Cup.create('c',[{key:'a',name:'A'},{key:'b',name:'B'}]);Cup.finish(s,'r',[{key:'a',score:2,parries:1,pickups:4},{key:'b',score:1,ringouts:1}]);
 assert.deepEqual(s.history[0].awards.map(Cup.deed),['1 perfect block','1 knight sent down a hole','4 power-ups grabbed']);assert.deepEqual(s.history[0].awards.map(a=>a.value+' '+a.unit),s.history[0].awards.map(Cup.deed),'a Beta 147 guest reads the same');
 assert.equal(Cup.deed({title:'Parry artist',value:1,unit:'perfectly timed parries'}),'1 perfect block','even from a Beta 147 host');assert.equal(Cup.deed({title:'constructor',value:2,unit:'odd things'}),'2 odd things');assert.equal(Cup.validState(s),true);
});
