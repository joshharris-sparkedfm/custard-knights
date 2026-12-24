const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Core=require('../game/mass-battle.js'),Controls=require('../game/controls.js');
const source=fs.readFileSync(require.resolve('../game/mass-battle-ui.js'),'utf8');

function harness(wire,qa=false,options={serverUrl:'ws://localhost:8787'},more={}){
 const events={},pads=[];
 const nodes=[],sockets=[],timers=new Map();let nextTimer=0,now=0;
 const document={activeElement:null,addEventListener(name,fn){if(/^key/.test(name))events[name]=fn},removeEventListener(){}};
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.listeners={};this.hidden=false;this.value='';this.classList={toggle(){}};nodes.push(this);}
  set textContent(value){this.text=String(value);this.children=[];}
  get textContent(){return (this.text||'')+this.children.map(c=>c.textContent).join(' ');}
  append(...items){for(const item of items){this.children.push(item);item.parentElement=this;}}
  appendChild(item){this.append(item);return item;}
  replaceChildren(...items){this.text='';this.children=[];this.append(...items);}
  setAttribute(name,value){this.attributes[name]=value;}
  addEventListener(name,fn){this.listeners[name]=fn;}
  focus(){document.activeElement=this;}
  getContext(){return {};}
  getBoundingClientRect(){return {left:0,top:0,width:1280,height:800};}
  querySelector(tag){return this.children.find(c=>c.tagName===tag.toUpperCase())||this.children.map(c=>c.querySelector(tag)).find(Boolean);}
 }
 document.createElement=tag=>new Element(tag);document.body=new Element('body');
 class Socket{
  constructor(url){this.url=url;this.sent=[];this.readyState=0;sockets.push(this);}
  send(raw){this.sent.push(JSON.parse(raw));}
  close(){this.readyState=3;}
  open(){this.readyState=1;this.onopen?.();}
  message(data){this.onmessage?.({data:JSON.stringify(data)});}
 }
 const context={document,CKControls:require('../game/controls.js'),CKMassBattleWire:wire,CKFactionArt:require('../game/faction-art.js'),CKRenderer:require('../game/renderer.js'),CKMassBattle:Core,WebSocket:Socket,URL,console,innerWidth:1280,innerHeight:800,performance:{now:()=>now},location:{protocol:'file:',search:qa?'?qa':''},navigator:{getGamepads:()=>pads},CKInputAim:{stick:()=>null},addEventListener(name,fn){events[name]=fn},removeEventListener(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),setInterval:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay,interval:true});return id;},clearInterval:id=>timers.delete(id)};
 Object.assign(context,more);vm.runInNewContext(source,context);const api=context.CKMassBattleUI.connect(options);api.open();
 const find=predicate=>{const result=nodes.find(predicate);assert.ok(result,'UI element exists');return result;};
 const button=text=>{const result=[...nodes].reverse().find(n=>n.tagName==='BUTTON'&&n.textContent===text);assert.ok(result,'Button exists: '+text);return result;};
 const field=label=>find(n=>n.attributes['aria-label']===label);
 const status=()=>find(n=>n.className==='ck-battle-status').textContent;
 const playlist=field('Online playlist'),key=field('Player access key'),url=field('Battle server WebSocket address');
 const chooseRanked=()=>{playlist.value='ranked';playlist.onchange();};
 const join=()=>{button(playlist.value==='ranked'?'Find private ladder match':'Join online battle').onclick();return sockets.at(-1);};
 const snapshot=()=>{const state=Core.create({mode:'ctf',teamSize:20});Core.join(state,{id:'player',name:'Knight'});return Core.snapshot(state);};
 return {api,nodes,sockets,timers,events,pads,button,field,status,playlist,key,url,chooseRanked,join,snapshot,setNow:value=>now=value,setup:find(n=>n.className==='ck-battle-setup'),modal:find(n=>n.className==='ck-battle-modal'),pauseBanner:find(n=>n.className==='ck-battle-ranked-pause')};
}

test('the first card in the Front says how to do the big swing, on whatever the player is holding',()=>{
 const card=h=>h.nodes.filter(n=>n.className==='ck-battle-help'&&n.dataset.device!==undefined&&n.parentElement?.className==='ck-battle-bottom')[0],said=h=>card(h).children.map(s=>s.children.map(c=>c.textContent).join(' = '));
 const start=(h,role)=>{h.api.qa.startPractice({mode:'ctf',teamSize:4,role});h.api.qa.readInput();return said(h);};
 const h=harness(undefined,true),lines=start(h,'vanguard');assert.equal(card(h).hidden,false);
 assert.deepEqual(lines.slice(0,2),['Space = Swing','Hold Space = Big swing']);assert.deepEqual([lines.length,lines.at(-1)],[5,'Q = Bash']);
 // Their own key.
 const mine=Controls.fresh();mine.keyboard.solo.atk=['KeyJ'];const own=harness(undefined,true,{controls:()=>mine});assert.deepEqual(start(own,'support').filter(l=>/swing/i.test(l)),['J = Swing','Hold J = Big swing']);
 // A Ranger who holds Swing goes on shooting. There is no big one to promise.
 assert.ok(!start(harness(undefined,true),'ranger').some(l=>/Big swing/.test(l)));
 // On a pad.
 const p=harness(undefined,true),pad={index:0,connected:true,mapping:'standard',axes:[.9,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};p.pads.push(pad);const onPad=start(p,'vanguard'),swing=onPad[0].split(' = ')[0];assert.notEqual(swing,'Space');assert.equal(onPad[1],'Hold '+swing+' = Big swing');
 // Thumbs have their buttons in front of them, so they only get what no button says.
 const thumbs={active:true,wake(){},show(){},reset(){},label(){},ready(){},move:()=>({x:0,y:0}),down:()=>false},pads={create:()=>thumbs},t=harness(undefined,true,undefined,{CKThumbPad:pads});assert.deepEqual(start(t,'vanguard'),['Hold Swing = Big swing']);assert.equal(card(t).hidden,false);
 const bow=harness(undefined,true,undefined,{CKThumbPad:pads});start(bow,'ranger');assert.equal(card(bow).hidden,true);
 t.setNow(4100);t.api.qa.readInput();assert.equal(card(t).hidden,true,'and it goes by itself');
});
test('the card stays for its four seconds while you walk, and goes soon after you use your hands',()=>{
 const h=harness(undefined,true),card=()=>h.nodes.find(n=>n.className==='ck-battle-help'&&n.parentElement?.className==='ck-battle-bottom'),at=ms=>{h.setNow(ms);h.api.qa.readInput();return !card().hidden;};
 h.api.qa.startPractice({mode:'ctf',teamSize:4,role:'vanguard'});const key=(name,code)=>h.events[name]({code,key:'',repeat:false,preventDefault(){},stopImmediatePropagation(){},target:null});
 key('keydown','KeyD');assert.equal(at(100),true);assert.equal(at(3900),true,'walking');assert.equal(at(4100),false);
 h.api.qa.startPractice({mode:'ctf',teamSize:4,role:'vanguard'});h.setNow(4100);key('keydown','ShiftLeft');assert.equal(at(4200),true);assert.equal(at(5800),false,'dashed');
});
test('short pointer and controller taps survive until sampled and reset on departure',()=>{
 const h=harness(undefined,true),q=h.api.qa;
 const field=h.nodes.find(n=>n.className==='ck-battle-canvas');
 q.startPractice({mode:'ctf',teamSize:4,role:'vanguard'});
 const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
 h.pads.push(pad);
 const read=()=>q.readInput();
 const click=button=>{
  field.listeners.pointerdown({button,clientX:100,clientY:60,preventDefault(){}});
  h.events.pointerup({button});
 };
 click(0);click(2);
 assert.equal(read().attack,true);assert.equal(read().guard,true);
 field.listeners.pointercancel();
 assert.equal(read().attack,false);assert.equal(read().guard,false);
 pad.buttons[1].pressed=true;read();pad.buttons[1].pressed=false;
 assert.equal(read().dash,true);
 h.pads.pop();read();assert.equal(h.modal.hidden,false);
 h.button('Resume battle').onclick();assert.equal(read().dash,false);
 click(0);h.api.close();h.events.resize({});
 assert.equal(field.width,1);assert.equal(field.height,1);
 q.startPractice({mode:'ctf',teamSize:4,role:'vanguard'});
 assert.equal(read().attack,false);h.api.close();
});

test('private key is masked, required for ladder, sent only over secure remote transport and never in URLs',()=>{
 const h=harness();assert.equal(h.key.type,'password');h.chooseRanked();h.join();assert.equal(h.sockets.length,0);assert.match(h.status(),/requires a player access key/);
 h.key.value='private-test-key';h.url.value='ws://battle.example';h.join();assert.equal(h.sockets.length,0);assert.match(h.status(),/Protect your player key/);
 h.url.value='wss://battle.example?accessToken=secret';h.join();assert.equal(h.sockets.length,0);
 h.url.value='wss://battle.example';const ws=h.join();ws.open();assert.equal(ws.sent[0].accessToken,'private-test-key');assert.equal(ws.sent[0].ranked,true);assert.equal(Object.hasOwn(ws.sent[0],'room'),false);assert.equal(ws.url,'wss://battle.example/');
 h.api.close();assert.equal(h.key.value,'');assert.equal(ws.readyState,3);assert.equal(h.timers.size,0);
});

test('accepted queue clears join timeout, pings while waiting, and cancellation rejects late messages',()=>{
 const h=harness();h.chooseRanked();h.key.value='key';const ws=h.join();ws.open();assert.equal(h.timers.size,1);
 ws.message({type:'queue',ranked:true,mode:'ctf',teamSize:20,waiting:1,required:40});assert.equal(h.setup.hidden,false);assert.match(h.status(),/1 \/ 40 players ready/);assert.equal([...h.timers.values()].some(t=>!t.interval),false);
 const interval=[...h.timers.values()][0];h.setNow(5000);interval.fn();assert.equal(ws.sent.at(-1).type,'ping');ws.message({type:'pong'});
 const late=ws.onmessage;h.button('Cancel search').onclick();assert.equal(h.timers.size,0);assert.equal(h.key.value,'key');late({data:JSON.stringify({type:'welcome',protocol:1,ranked:true,sessionId:'player'})});late({data:JSON.stringify({type:'snapshot',state:h.snapshot()})});assert.equal(h.api.snapshot(),null);assert.equal(h.setup.hidden,false);
});

test('queue liveness failure and changing playlist both release the connection',()=>{
 const h=harness();h.chooseRanked();h.key.value='key';let ws=h.join();ws.open();ws.message({type:'queue',ranked:true,mode:'ctf',teamSize:20,waiting:1,required:40});h.setNow(21001);[...h.timers.values()][0].fn();assert.match(h.status(),/stopped responding/);assert.equal(ws.readyState,3);
 ws=h.join();ws.open();h.playlist.value='casual';h.playlist.onchange();assert.equal(ws.readyState,3);assert.equal(h.timers.size,0);assert.equal(h.setup.hidden,false);
});

test('ranked welcome gates snapshots and displays scoped profile, rating confirmation and leaderboard',()=>{
 const h=harness();h.chooseRanked();h.key.value='key';const ws=h.join();ws.open();ws.message({type:'snapshot',state:h.snapshot()});assert.equal(h.api.snapshot(),null);
 ws.message({type:'welcome',protocol:1,ranked:true,sessionId:'player',profile:{rating:1000,matches:0,provisional:true}});ws.message({type:'snapshot',state:h.snapshot()});assert.equal(h.setup.hidden,true);assert.equal(h.timers.size,0);h.button('Scoreboard').onclick();assert.match(h.modal.textContent,/1000 rating · provisional/);assert.deepEqual(ws.sent.at(-1),{type:'leaderboard',ranked:true,mode:'ctf',teamSize:20});
 ws.message({type:'leaderboard',ranked:true,mode:'siege',teamSize:20,entries:[{name:'WRONG_SCOPE',rating:3000}]});assert.doesNotMatch(h.modal.textContent,/WRONG_SCOPE/);
 ws.message({type:'rating',ranked:true,eligible:true,changes:{before:1000,after:1012,delta:12},profile:{rating:1012,matches:1,wins:1,provisional:true}});assert.match(h.modal.textContent,/Rating saved: 1000 → 1012 \(\+12\)/);
 ws.message({type:'leaderboard',ranked:true,mode:'ctf',teamSize:20,entries:[{name:'Saved Knight',rating:1012,matches:1,wins:1,provisional:true}]});assert.match(h.modal.textContent,/Saved Knight · 1012 rating/);
 ws.message({type:'error',code:'RATING_UNAVAILABLE',message:'The result could not be saved.'});assert.match(h.modal.textContent,/No rating awarded: The result could not be saved/);assert.doesNotMatch(h.modal.textContent,/Rating saved:/);
 h.button('Choose another battle').onclick();h.playlist.value='casual';h.playlist.onchange();h.key.value='';const casual=h.join();casual.open();assert.equal(Object.hasOwn(casual.sent[0],'accessToken'),false);assert.equal(casual.sent[0].ranked,false);casual.message({type:'welcome',protocol:1,sessionId:'player'});casual.message({type:'snapshot',state:h.snapshot()});h.button('Scoreboard').onclick();assert.match(h.modal.textContent,/Server session results · unranked/);assert.doesNotMatch(h.modal.textContent,/1012 rating/);
});

test('blocked authentication and an unranked server response cannot silently enter a ladder game',()=>{
 const h=harness();h.chooseRanked();h.key.value='key';let ws=h.join();ws.open();ws.message({type:'error',message:'Invalid player access key.'});assert.equal(ws.readyState,3);assert.match(h.status(),/Invalid player access key/);assert.equal(h.timers.size,0);
 ws=h.join();ws.open();ws.message({type:'welcome',protocol:1,ranked:false,sessionId:'player'});assert.match(h.status(),/did not confirm a private ladder match/);assert.equal(ws.readyState,3);assert.equal(h.setup.hidden,false);
});

test('late rating and save-error messages from another room cannot overwrite the current match',()=>{
 const h=harness();h.chooseRanked();h.key.value='key';const ws=h.join();ws.open();ws.message({type:'welcome',protocol:1,ranked:true,room:'current-room',sessionId:'player',profile:{rating:1000,matches:0}});ws.message({type:'snapshot',state:h.snapshot()});h.button('Scoreboard').onclick();
 ws.message({type:'rating',ranked:true,room:'current-room',eligible:true,changes:{before:1000,after:1012,delta:12},profile:{rating:1012,matches:1,wins:1}});assert.match(h.modal.textContent,/1 match ·/);assert.doesNotMatch(h.modal.textContent,/1 matches/);
 const confirmed=h.modal.textContent,sent=ws.sent.length;
 ws.message({type:'rating',ranked:true,room:'previous-room',eligible:true,changes:{before:990,after:1000,delta:10},profile:{rating:1000,matches:0}});assert.equal(h.modal.textContent,confirmed);assert.equal(ws.sent.length,sent);
 ws.message({type:'error',code:'RATING_UNAVAILABLE',room:'previous-room',message:'Old match save failed.'});assert.equal(h.modal.textContent,confirmed);assert.equal(ws.readyState,1);
 ws.message({type:'error',code:'RATING_PROFILE_UNAVAILABLE',room:'previous-room',message:'Old profile unavailable.'});assert.equal(h.modal.textContent,confirmed);
 ws.message({type:'error',code:'RATING_UNAVAILABLE',room:'current-room',message:'Current result could not be saved.'});assert.match(h.modal.textContent,/No rating awarded: Current result could not be saved/);assert.doesNotMatch(h.modal.textContent,/Rating saved:/);
});

test('a saved result with unavailable profile keeps its confirmed change and clears stale profile details',()=>{
 const h=harness();h.chooseRanked();h.key.value='key';const ws=h.join();ws.open();ws.message({type:'welcome',protocol:1,ranked:true,room:'current-room',sessionId:'player',profile:{rating:1000,matches:4}});ws.message({type:'snapshot',state:h.snapshot()});h.button('Scoreboard').onclick();
 ws.message({type:'rating',ranked:true,room:'current-room',eligible:true,changes:{before:1000,after:1012,delta:12},profile:null});assert.match(h.modal.textContent,/Rating saved: 1000 → 1012/);assert.doesNotMatch(h.modal.textContent,/1000 rating|4 matches/);
 ws.message({type:'error',code:'RATING_PROFILE_UNAVAILABLE',room:'current-room',message:'The result was saved, but your updated profile is temporarily unavailable.'});assert.match(h.modal.textContent,/Rating saved: 1000 → 1012/);assert.match(h.modal.textContent,/updated profile is temporarily unavailable/);assert.doesNotMatch(h.modal.textContent,/No rating awarded/);assert.equal(ws.readyState,1);
});

function enterRanked(h){h.chooseRanked();h.key.value='original-key';const ws=h.join();ws.open();ws.message({type:'welcome',protocol:1,ranked:true,room:'reserved-room',sessionId:'player',profile:{rating:1000,matches:0}});ws.message({type:'snapshot',state:h.snapshot()});return ws;}

test('ranked pause and resume notices are scoped to the active room and reset after leaving',()=>{
 const h=harness(),ws=enterRanked(h);const before=JSON.stringify(h.api.snapshot());
 ws.message({type:'ranked_pause',room:'old-room',paused:true,remainingSeconds:20,missingCount:1});assert.equal(h.pauseBanner.hidden,true);
 ws.message({type:'ranked_pause',room:'reserved-room',paused:true,remainingSeconds:20,missingCount:1});assert.equal(h.pauseBanner.hidden,false);assert.match(h.pauseBanner.textContent,/1 player reconnecting · 20s grace/);assert.equal(JSON.stringify(h.api.snapshot()),before);
 h.button('Menu').onclick();assert.match(h.modal.textContent,/pauses during reconnect grace/);assert.match(h.modal.textContent,/20s grace/);
 ws.message({type:'ranked_pause',room:'reserved-room',paused:false,remainingSeconds:0,missingCount:0});assert.match(h.pauseBanner.textContent,/battle resumed/);
 h.button('Choose another battle').onclick();assert.equal(h.pauseBanner.hidden,true);assert.equal(ws.sent.at(-1).type,'leave');
});

test('manual reconnect uses the original private account and match settings without sending a deliberate leave',()=>{
 const h=harness(),ws=enterRanked(h),initial=ws.sent[0],late=ws.onmessage,before=JSON.stringify(h.api.snapshot());ws.onclose();
 assert.equal(h.sockets.length,1,'transport drop never automatically reconnects');assert.equal(ws.sent.some(m=>m.type==='leave'),false);assert.match(h.modal.textContent,/Reconnect to battle/);
 h.url.value='ws://untrusted.example';h.key.value='different-key';h.nodes.find(n=>n.tagName==='LABEL'&&n.text.startsWith('Your role')).children[0].value='support';
 h.button('Reconnect to battle').onclick();const retry=h.sockets.at(-1);assert.equal(retry.url,ws.url);assert.equal(h.button('Reconnect to battle').disabled,true);retry.open();assert.deepEqual(retry.sent[0],{...initial,resumeRoom:'reserved-room'});
 late({data:JSON.stringify({type:'ranked_pause',room:'reserved-room',paused:true,remainingSeconds:20,missingCount:1})});assert.equal(h.pauseBanner.hidden,true);
 retry.message({type:'welcome',protocol:1,ranked:true,room:'reserved-room',sessionId:'player',profile:{rating:1000,matches:0}});retry.message({type:'snapshot',state:JSON.parse(before)});assert.equal(h.modal.hidden,true);assert.equal(h.setup.hidden,true);assert.equal(JSON.stringify(h.api.snapshot()),before);
 h.api.close();assert.equal(h.key.value,'');assert.equal(retry.sent.at(-1).type,'leave');late({data:JSON.stringify({type:'welcome',protocol:1,ranked:true,room:'reserved-room',sessionId:'player'})});assert.equal(h.sockets.length,2);assert.equal(h.api.active(),false);
});

test('expired recovery never enters a new queue or silently joins a different match',()=>{
 for(const message of [{type:'error',code:'RECONNECT_EXPIRED',message:'Your reconnect reservation expired.'},{type:'queue',ranked:true,mode:'ctf',teamSize:20,waiting:1,required:40},{type:'welcome',protocol:1,ranked:true,room:'another-room',sessionId:'player'}]){
  const h=harness(),ws=enterRanked(h);ws.onclose();h.button('Reconnect to battle').onclick();const retry=h.sockets.at(-1);retry.open();retry.message(message);assert.equal(retry.readyState,3);assert.equal(h.modal.hidden,false);assert.doesNotMatch(h.modal.textContent,/Reconnect to battle/);assert.equal(h.sockets.length,2);assert.equal(h.timers.size,0);
 }
});

test('deliberate exit clears recovery and ignores the old socket close callback',()=>{
 const h=harness(),ws=enterRanked(h),lateClose=ws.onclose;h.button('Menu').onclick();h.button('Choose another battle').onclick();lateClose();assert.equal(h.sockets.length,1);assert.equal(h.setup.hidden,false);assert.equal(h.modal.hidden,true);assert.equal(ws.sent.at(-1).type,'leave');assert.equal(h.timers.size,0);
 const casual=harness(),casualSocket=casual.join();casualSocket.open();casualSocket.message({type:'welcome',protocol:1,ranked:false,sessionId:'player',room:'casual'});casualSocket.message({type:'snapshot',state:casual.snapshot()});casualSocket.onclose();assert.doesNotMatch(casual.modal.textContent,/Reconnect to battle/);
});

test('finished results explain reconnect forfeits and retain ordinary completion copy',()=>{
 for(const reason of ['forfeit','time']){
  const h=harness(),ws=enterRanked(h),state=h.snapshot();state.status='finished';state.winner='custardia';state.finishReason=reason;ws.message({type:'snapshot',state});h.button('Menu').onclick();
  if(reason==='forfeit'){assert.match(h.modal.textContent,/ended by forfeit/);assert.match(h.modal.textContent,/a player did not return before their reconnect grace expired/);assert.doesNotMatch(h.modal.textContent,/The battle is complete\./);}
  else{assert.match(h.modal.textContent,/The battle is complete\. Start another to change role, mode or army size\./);assert.doesNotMatch(h.modal.textContent,/ended by forfeit/);}
 }
});
test('a lost update retries resync at most once per second until the field is usable',()=>{
 const wire=require('../game/mass-battle-wire.js'),h=harness(wire);
 h.chooseRanked();h.key.value='key';const ws=h.join();ws.open();
 ws.message({type:'welcome',protocol:1,ranked:true,sessionId:'player',room:'b'});
 const encoder=wire.createEncoder(),state=h.snapshot();
 ws.message(encoder.encode(state));
 assert.equal(h.setup.hidden,true);
 const missing={type:'delta',wire:1,seq:4,base:3,patch:{}};
 const requests=()=>ws.sent.filter(m=>m.type==='resync').length;
 ws.message(missing);ws.message(missing);assert.equal(requests(),1);
 h.setNow(999);ws.message(missing);assert.equal(requests(),1);
 h.setNow(1200);ws.message(missing);assert.equal(requests(),2);
 state.time-=2;encoder.encode(state);ws.message(encoder.full());
 assert.equal(h.api.snapshot().time,state.time);
 state.time-=1;ws.message(encoder.encode(state));
 assert.equal(h.api.snapshot().time,state.time);assert.equal(requests(),2);
});

test('a failed transport write returns to a usable join screen and always closes the socket',()=>{
 const h=harness(),ws=h.join();
 ws.send=()=>{throw new Error('transport closed')};
 assert.doesNotThrow(()=>ws.open());
 assert.equal(ws.readyState,3);assert.equal(h.timers.size,0);assert.match(h.status(),/Could not send/);
 const next=h.join();next.open();assert.equal(next.sent[0].type,'join');
 h.api.close();assert.equal(next.readyState,3);
});
test('input deadlines resist timer drift and never replay a backlog',()=>{
 const c=Core.inputClock(20);c.reset(50);
 for(let n=1;n<=100;n++){
  const t=n*50+4;
  assert.equal(c.due(t),true); assert.equal(c.due(t),false); assert.equal(c.wait(t),46);
 }
 assert.equal(c.due(10000),true);assert.equal(c.missed,99);assert.equal(c.due(10000),false);
 const frames=Core.inputClock(30);
 for(const hz of [60,75,120,144]){
  frames.reset(0);let sent=0;
  for(let n=0;n<hz*10;n++)sent+=Number(frames.due(1000*n/hz));
  assert.equal(sent,300);
 }
});

function standardPad(index){
 return {index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
}

test('a hot swap at the same index pauses offline Factions and waits for neutral even after keyboard resume',()=>{
 const h=harness(undefined,true),q=h.api.qa;
 q.startPractice({mode:'siege',teamSize:4,role:'vanguard'});
 const first=standardPad(1);h.pads.push(first);q.readInput();
 h.events.gamepaddisconnected({gamepad:standardPad(3)});q.readInput();assert.ok(h.modal.hidden);
 const second=standardPad(1);second.buttons[0].pressed=true;second.axes[0]=1;
 h.events.gamepaddisconnected({gamepad:first});h.pads[0]=second;q.readInput();
 assert.match(h.modal.textContent,/Battle paused/);assert.match(h.modal.textContent,/centre both sticks/);
 h.button('Resume battle').onclick();
 assert.equal(q.readInput().attack,false);
 second.buttons[0].pressed=false;assert.equal(q.readInput().moveX,0);
 second.axes[0]=0;q.readInput();second.buttons[0].pressed=true;
 assert.equal(q.readInput().attack,true);
});

test('offline controller loss keeps the scoreboard open and preserves a keyboard way back',()=>{
 const h=harness(undefined,true),q=h.api.qa;
 q.startPractice({mode:'ctf',teamSize:4,role:'vanguard'});
 h.pads.push(standardPad(0));q.readInput();h.button('Scoreboard').onclick();h.pads.pop();q.readInput();
 assert.match(h.modal.textContent,/Battle scoreboard/);
 h.button('Resume battle').onclick();assert.equal(q.readInput().attack,false);
 assert.equal(h.modal.hidden,true);
});

test('a second controller cannot send held commands after the first leaves an online battle',()=>{
 const h=harness(undefined,true),q=h.api.qa;
 h.chooseRanked();h.key.value='test';const ws=h.join();ws.open();
 ws.message({type:'welcome',protocol:1,ranked:true,sessionId:'player'});
 ws.message({type:'snapshot',state:h.snapshot()});
 const next=standardPad(4);next.buttons[0].pressed=true;next.buttons[9].pressed=true;
 h.pads.push(standardPad(2),next);q.readInput();h.pads.shift();
 assert.equal(q.readInput().attack,false);assert.equal(h.modal.hidden,true);
 assert.equal(q.aimState().padIndex,4);
 next.buttons[0].pressed=next.buttons[9].pressed=false;q.readInput();
 next.buttons[0].pressed=true;assert.equal(q.readInput().attack,true);
 h.api.close();
});

test('terminal results survive stale packets and a host disconnect before the next paint',()=>{
 for(const confirm of [true,false]){
  const h=harness(),ws=enterRanked(h);
  const result={...h.snapshot(),status:'finished',winner:'rice',finishReason:'flags'};
  ws.message({type:'snapshot',state:result});
  ws.message({type:'snapshot',state:h.snapshot()});
  assert.equal(h.api.snapshot().status,'finished');
  if(confirm)ws.message({type:'rating',ranked:true,eligible:true,room:'reserved-room',changes:{before:1000,after:990,delta:-10}});
  ws.onclose();
  assert.equal(h.modal.hidden,true);
  h.button('Menu').onclick();
  assert.match(h.modal.textContent,/Rice Pudding wins/);
  assert.match(h.modal.textContent,confirm?/Rating saved: 1000/:/Rating result unconfirmed/);
  assert.doesNotMatch(h.modal.textContent,/Reconnect to battle|Connection interrupted/);
 }
});

test('nearby parries and breaks cut through noise without replaying the same effect',()=>{
 const page={};vm.runInNewContext(source,page);
 const choose=page.CKMassBattleUI.chooseEffect,heard=new Set(),me={x:400,y:500};
 const frame={elapsed:4,effects:[]},add=(kind,dx)=>frame.effects.push({kind,id:frame.effects.length+1,x:400+dx,y:500});
 add('hit',2);add('parry',91);add('guardBreak',12);
 assert.equal(choose(frame,me,heard,2).e.kind,'guardBreak');
 assert.equal(choose(frame,me,heard,2),null);
 frame.elapsed+=.03;add('hit',15);add('guardBreak',410);
 assert.equal(choose(frame,me,heard,4),null);
 add('parry',28);assert.equal(choose(frame,me,heard,4).e.kind,'parry');
 frame.elapsed+=.1;add('block',730);
 assert.equal(choose(frame,me,heard,4),null);
 add('block',210);assert.equal(choose(frame,me,heard,4).e.kind,'block');
});

test('replacement model in the same slot with no disconnect event cannot inherit field input',()=>{
 const h=harness(undefined,true),q=h.api.qa;
 q.startPractice({mode:'siege',teamSize:4,role:'vanguard'});
 const old=standardPad(3);old.id='first';h.pads.push(old);q.readInput();
 const next=standardPad(3);next.id='other';next.axes[0]=1;next.buttons[0].pressed=true;
 h.pads[0]=next;q.readInput();
 assert.match(h.modal.textContent,/Battle paused/);
 assert.match(h.modal.textContent,/centre both sticks/);
 next.buttons[0].pressed=false;q.readInput();next.buttons[0].pressed=true;q.readInput();
 assert.equal(h.modal.hidden,false);
 h.button('Resume battle').onclick();
 assert.equal(q.readInput().attack,false);
 next.axes[0]=0;assert.equal(q.readInput().attack,false);
 next.buttons[0].pressed=false;q.readInput();
 next.buttons[0].pressed=true;assert.equal(q.readInput().attack,true);
});

test('the scoreboard opens at your own row',()=>{
 const h=harness(),proto=Object.getPrototypeOf(h.modal);
 const ws=h.join();ws.open();ws.message({type:'welcome',protocol:1,ranked:false,sessionId:'player'});
 const state=h.snapshot();state.players.forEach((p,i)=>{p.score=p.bot?100+i:60;});
 ws.message({type:'snapshot',state});
 // A 340 tall window on 34 tall rows, as a browser would lay it out.
 proto.closest=function(s){let e=this;while(e&&e.className!==s.slice(1))e=e.parentElement;return e||null;};
 Object.defineProperty(proto,'clientHeight',{configurable:true,get(){return this.className==='ck-battle-table-wrap'?340:0;}});
 const plain=proto.getBoundingClientRect;proto.scrollTop=0;
 proto.getBoundingClientRect=function(){
  if(this.className==='ck-battle-table-wrap')return {top:170,height:340};
  if(this.tagName==='TR'&&this.dataset.local!==undefined){const box=this.closest('.ck-battle-table-wrap');return {top:204+34*this.parentElement.children.indexOf(this)-(box.scrollTop||0),height:34};}
  return plain.call(this);
 };
 h.button('Scoreboard').onclick();
 const box=[...h.nodes].reverse().find(n=>n.className==='ck-battle-table-wrap'),row=box.querySelector('tbody').children.find(r=>r.dataset.local==='true');
 assert.equal(box.querySelector('tbody').children.at(-1),row,'the last of forty');assert.match(row.textContent,/Knight/);
 const at=row.getBoundingClientRect().top;assert.ok(at>=170&&at+34<=510,'your row is in the window, at '+at);
});

test('friends are offered what works first, and nobody is sent to a server that is not there',()=>{
 let went=0;const h=harness(undefined,false,{onFriends:()=>went++});
 const drawer=h.nodes.find(n=>n.className==='ck-battle-friends'),server=h.nodes.find(n=>n.className==='ck-battle-online');
 assert.equal(drawer.children[0].textContent,'Play with friends');
 assert.equal(drawer.children[1].tagName,'BUTTON','the way that works is the first thing in it');
 assert.equal(server.parentElement,drawer);assert.ok(drawer.children.indexOf(server)>1);
 assert.match(drawer.textContent,/no room codes yet.*run a battle server/);
 assert.equal(h.url.value,'','no made-up address');
 h.join();assert.equal(h.sockets.length,0);assert.match(h.status(),/whoever runs the battle server/);
 // An address from a friend still works as before.
 h.url.value='ws://localhost:8787';h.join();assert.equal(h.sockets.length,1);
 h.button('Share a Quick Brawl').onclick();assert.equal(went,1);assert.equal(h.api.active(),false,'the Front is closed behind you');
});
test('the answer to Join is under Join and on the screen, and does not wait for you when you come back',()=>{
 const h=harness(undefined,false,{onFriends(){}}),drawer=h.nodes.find(n=>n.className==='ck-battle-friends'),server=h.nodes.find(n=>n.className==='ck-battle-online'),line=h.nodes.find(n=>n.className==='ck-battle-status');
 let shown=0;line.scrollIntoView=()=>shown++;
 drawer.open=server.open=true;h.join();
 assert.match(h.status(),/whoever runs the battle server/);assert.equal(line.parentElement,server,'it is in the panel with the Join button');assert.equal(shown,1,'and scrolled to');
 h.api.close();h.api.open();assert.equal(h.status(),'','the last visit is forgotten');assert.equal(shown,1,'nothing to say, nothing to scroll to');
});
test('Back from Share a Quick Brawl lands on the button you pressed',()=>{
 const h=harness(undefined,false,{onFriends(){}}),drawer=h.nodes.find(n=>n.className==='ck-battle-friends'),share=h.button('Share a Quick Brawl');
 let focused;share.focus=()=>focused=share;share.onclick();h.api.open();assert.equal(drawer.open,false,'the front door opens as it always did');
 h.api.close();h.api.open('friends');assert.equal(h.api.active(),true);assert.equal(drawer.open,true);assert.equal(focused,share);
});
