'use strict';
// Four people share one screen. Nobody starts, stops or leaves for everybody else with a stray press.
// The page's own seats, menu, pad and room code runs here on a small stand-in for the page, press by press.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),lines=page.split('\n');
const cut=(from,to)=>{const at=page.indexOf('\n'+from)+1,end=page.indexOf(to,at);assert.ok(at>0&&end>at,'missing '+from);return page.slice(at,end+to.length);};
const line=from=>cut(from,'\n'),whole=name=>{const at=lines.findIndex(l=>l.startsWith('function '+name+'('));assert.ok(at>=0,'missing '+name);return /\}\s*(\/\/.*)?$/.test(lines[at])?lines[at]+'\n':lines.slice(at,lines.findIndex((l,i)=>i>at&&/^\}|\} \}$|\} \}\); \}$/.test(l))+1).join('\n')+'\n';};

class El{
 constructor(tag,doc){Object.assign(this,{tagName:tag.toUpperCase(),doc,kids:[],attrs:{},hear:{},hidden:false,disabled:false,id:'',className:'',text:'',dataset:{},style:{setProperty(){}},title:'',scrollTop:0,parentElement:null});
  const el=this;this.classList={toggle(k,on){const all=new Set(el.className.split(' ').filter(Boolean));(on??!all.has(k))?all.add(k):all.delete(k);el.className=[...all].join(' ');},contains:k=>el.className.split(' ').includes(k),add(k){this.toggle(k,true);},remove(k){this.toggle(k,false);}};}
 get textContent(){return this.text;}set textContent(v){this.text=String(v);this.kids=[];}
 set innerHTML(html){for(const k of this.kids)k.parentElement=null;this.kids=[];for(const m of html.matchAll(/<button([^>]*)>([^<]*)<\/button>/g)){const b=new El('button',this.doc);b.className=/class="([^"]*)"/.exec(m[1])?.[1]||'';b.dataset.seat=/data-seat="(\d)"/.exec(m[1])?.[1];b.text=m[2];this.append(b);}}
 get childElementCount(){return this.kids.length;}get isConnected(){for(let e=this;e;e=e.parentElement)if(e===this.doc.body)return true;return false;}
 append(...k){for(const x of k){x.parentElement=this;this.kids.push(x);}}appendChild(x){this.append(x);return x;}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k]??null;}hasAttribute(k){return k in this.attrs;}
 addEventListener(k,f){(this.hear[k]??=[]).push(f);}
 click(){if(this.disabled)return;const ev={target:this,isTrusted:false,preventDefault(){},stopImmediatePropagation(){}};this.onclick?.(ev);for(const f of this.hear.click||[])f(ev);}
 all(){return this.kids.flatMap(k=>[k,...k.all()]);}contains(x){return x===this||this.all().includes(x);}
 get seen(){for(let e=this;e;e=e.parentElement)if(e.hidden)return false;return this.isConnected;}
 focus(){if(this.seen&&!this.disabled)this.doc.activeElement=this;}
 getClientRects(){return this.seen?[1]:[];}scrollIntoView(){}scrollBy(){}
 getBoundingClientRect(){const p=this.parentElement,all=this.doc.body.all();return {left:120*p.kids.indexOf(this),top:60*all.indexOf(p),width:110,height:40};}
 one(q){const m=/^([\w-]*)((?:[.#][\w-]+|\[[^\]]+\])*)$/.exec(q.trim());if(!m)return false;if(m[1]&&this.tagName!==m[1].toUpperCase())return false;
  return [...m[2].matchAll(/([.#])([\w-]+)|\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g)].every(([,k,name,attr,want])=>k==='.'?this.classList.contains(name):k==='#'?this.id===name:attr.startsWith('data-')?(attr.slice(5) in this.dataset||attr in this.attrs)&&(want===undefined||this.dataset[attr.slice(5)]===want):attr in this.attrs&&(want===undefined||this.attrs[attr]===want)||attr==='title'&&this.title===want);}
 matches(q){return q.split(',').some(s=>{const parts=s.trim().split(/\s+/);if(!this.one(parts.pop()))return false;let e=this.parentElement;for(const p of parts.reverse()){while(e&&!e.one(p))e=e.parentElement;if(!e)return false;e=e.parentElement;}return true;});}
 closest(q){for(let e=this;e;e=e.parentElement)if(e.matches(q))return e;return null;}
 querySelectorAll(q){return this.all().filter(e=>e.matches(q));}querySelector(q){return this.querySelectorAll(q)[0]||null;}
}
const none=()=>{};
// One room with the seats, the pause, the results and the online lobby in it.
function sofa(o={}){
 const doc={activeElement:null,createElement:t=>new El(t,doc)};doc.body=new El('body',doc);doc.getElementById=id=>doc.body.all().find(e=>e.id===id)||null;doc.querySelectorAll=q=>doc.body.querySelectorAll(q);doc.querySelector=q=>doc.body.querySelector(q);doc.activeElement=doc.body;
 const make=(home,tag,id,more={})=>{const e=new El(tag,doc);e.id=id;const {back,...rest}=more;Object.assign(e,rest);if(back)e.setAttribute('data-back','');home.append(e);return e;};
 const screen=(id,fill)=>{const s=make(doc.body,'div',id,{className:'overlay',hidden:true}),p=make(s,'div','',{className:'panel'});fill(p);return p;};
 screen('menu',p=>make(p,'button','tFriends'));screen('friendsRoute',p=>{for(const id of ['tParty','friendsHorde','friendsCup'])make(p,'button',id);});
 screen('party',p=>{make(p,'h2','');make(p,'button','partyBack',{back:true});const keys=make(p,'div','joinKeys');make(keys,'button','',{dataset:{join:'kb1'}});make(keys,'button','',{dataset:{join:'kb2'}});make(p,'div','seats');make(p,'div','watchBrief');make(p,'div','cupBrief');
  const field=make(p,'div','',{className:'field'}),bots=make(field,'div','',{className:'seg',dataset:{p:'bots'}});for(const v of ['full','few','none'])make(bots,'button','',{dataset:{v}});make(p,'div','partyModes');make(p,'div','partyMaps');const size=make(p,'div','',{className:'field'});make(size,'div','',{dataset:{k:'arenaSize'}});
  const go=make(p,'div','',{className:'partygo'});make(go,'span','partyMsg');for(const id of ['partyGo','partyCup','partyHorde'])make(go,'button',id);});
 screen('pause',p=>{for(const id of ['resumeBtn','pauseRestart','pauseSetup','matchOptions','quitBtn'])make(p,'button',id);});screen('settings',p=>make(p,'button','settingsBack',{back:true}));
 screen('end',p=>{const row=make(p,'div','',{className:'row podiumActions'});for(const id of ['againBtn','setupBtn','menuBtn'])make(row,'button',id);make(p,'button','showPlaces');});
 screen('lobby',p=>{make(p,'button','lobbyLeave');make(p,'ol','lobbyList');for(const id of ['lobbyStart','lobbyCopy','lobbySetupBtn'])make(p,'button',id);for(const id of ['lobbyMsg','lobbySetup','lobbyCtl','lobbyCode','lobbyShare','lobbyScan'])make(p,'p',id);});
 screen('online',p=>{make(p,'button','onlineBack',{back:true});for(const id of ['nameIn','codeIn'])make(p,'input',id,{value:''});for(const id of ['hostBtn','joinBtn','onlineRetry'])make(p,'button',id);});
 for(const id of ['deviceRecovery','quickRoute','pauseTitle','pauseNote','pauseBtn','partyPads','menuMsg','homeStatus','inviteCard'])make(doc.body,'i',id,{hidden:true});
 const calls=[],heard={},held={},world={clock:1e5};
 const c={document:doc,$:doc.getElementById,performance:{now:()=>world.clock},queueMicrotask,setTimeout:none,Event:class{},addEventListener:(k,f)=>(heard[k]??=[]).push(f),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),CSS:{escape:s=>s},
  CKControls:require('../game/controls.js'),CKRoster:require('../game/roster.js'),CKScanJoin:{show:none},CKWatch:{read:()=>null},PROG:{receipts:[]},CKPreferences:{difficulty:v=>v},
  CONTROLS:require('../game/controls.js').fresh(),MODES:{teams:{name:'Red vs Blue',desc:'teams',teams:true},heist:{name:'Pie Heist',desc:'heist',teams:true},ffa:{name:'Free-for-all',desc:'ffa'}},MAPS:{courtyard:{name:'Castle Courtyard'},roof:{name:'Rooftop Rumble'}},DIFFS:{hard:{label:'Hard'}},HEAT_LINES:['Mild','Hot','Extra'],
  arenaSize:v=>v||'classic',isTeams:m=>m!=='ffa',seatLook:()=>({color:'#fff'}),localName:()=>'',esc:s=>s,modeIcon:()=>new El('i',doc),mkKnight:k=>k,bindDevice:d=>d,classicDevices:new Map(),classicPads:new WeakMap(),
  padAtRest:p=>!Object.values(p).some(Boolean),padState:i=>held[c.run('PADS')[i].index]||{},blockedArenaPads:new Map(),recoveryArmed:new Set(),arenaTaps:new Set(),mousePlayable:()=>true,feed:t=>calls.push('feed: '+t),
  start:(...a)=>calls.push('start'+(a.length&&a[0]?' '+a[0]:'')),startCup:()=>calls.push('cup'),chooseWatch:()=>calls.push('horde'),toMenu:()=>calls.push('front page'),netReset:()=>calls.push('left the room'),deviceSeats:()=>[],recoveryPad:()=>false,lossBusy:()=>false,cupVoting:()=>false,missingDevices:()=>[],localMatch:()=>true,...o.page};
 for(const k of ['syncSegs','sayHeat','sfx','saveCfg','renderDeviceRecovery','reconcileDevices','returnRules','syncWarningAudio','syncSettings','refreshControlHelp','cueMusic','prepareHonours','refreshHome','refreshQuick','refreshHouses','clearArenaInput','showTouch','matchMusic','syncRareMusic','checkRotate','productJoinEnd','lobbyPath','shout','leavePractice','standings','cancelReplacement','setRide','menuMusic','buildSetup','cancelCup','newGame','broadcast','productEvent'])c[k]??=none;
 vm.createContext(c);
 vm.runInContext('(()=>{let cfg={players:1,map:"courtyard",mode:"teams",diff:"hard",length:180,bots:"full",spice:1},G={demo:true,ents:[]},NET={role:null,menuOpen:false,players:[],conns:new Map(),code:""},CUP=null,ADVENTURE=null,practice=null,firstFight=null,paused=false,SEATS=null,partyGo=false,partyCupRequested=false,PADS=[],padPrev=[],INPUT="pad",touchFirst=false,keyboardSeen=true,cupRules=null,sofaTally=null,controlsDraft=null,warningAudioBlocked=false,onlineRetry=null,massBattleUI=null,FINDS=null;const cupUI={hide(){}};'+
  "const SCREENS=['menu','friendsRoute','party','pause','settings','end','lobby','online'],menuFocus=new Map(),screenReturn=new Map(),listOf=a=>a.join(', '),HERE='PC',webInvite=()=>false,canShare=()=>false,inviteUrl=()=>'',roomPlan=()=>({small:false}),oldRoomGuest=()=>false,ridingHorse=false,blockHint=()=>'';"+
  ['menuControls','rememberMenuFocus','focusScreen','showScreen','backScreen','setPause','gameplayPad','padEdges','visibleScreen','menuActivate','menuBack','partyJoin','partyLeave','partyLeavePad','partyPad','partyModes','seatBindings','joinHint','prepareArenaSeats','peopleHere','aloneHere','showLobby','renderLobby','lobbyMsg','leaveOnline','partyRing','partyHome','partyStarts','latePad','askFirst','leaveLobby','endForAll','roomPlanLine','lobbyHome'].map(whole).join('')+
  cut('function renderParty(','\nfunction partyStart(').replace('\nfunction partyStart(','\n')+cut('function partyStart(','\nfunction seatLook(').replace('\nfunction seatLook(','\n')+cut('const PARTY=','\n')+line('const TEAM_MODES=')+line('const partyOpen=')+whole('devLabel')+line('const partyMain=')+line('const STILL_TO_JOIN=')+line('let lateSaid=')+line('let asking=')+
  cut('let cardAt=0','function visibleScreen').replace('function visibleScreen','')+cut('function menuNav(','110}); }\n')+cut("addEventListener('keydown',ev=>{\n if(massBattleUI?.active())return;",'},true);\n')+
  cut('function openParty(','panel.scrollTop=0}); }\n')+line("$('tParty').onclick")+line("$('partyGo').onclick")+line("$('partyHorde').onclick")+line("$('friendsHorde').onclick")+line("$('friendsCup').onclick")+line('addEventListener(\'keydown\',ev=>{ if(!partyOpen()||ev.repeat)')+line("$('resumeBtn').onclick")+
  "document.getElementById('menuBtn').onclick=()=>toMenu();document.getElementById('againBtn').onclick=()=>start('again');document.getElementById('quitBtn').onclick="+/\$\('quitBtn'\)\.onclick=(.*?);\n/.exec(page)[1]+';'+line("$('lobbyLeave').onclick")+
  "document.getElementById('partyCup').onclick="+/cupParty\.onclick=(\(\)=>\{.*?\});\$\('partyGo'\)/.exec(page)[1]+";document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',backScreen));globalThis.run=code=>eval(code);})()",c);
 const run=code=>c.run(code),settle=()=>new Promise(r=>setImmediate(r)),name=e=>e===doc.body||!e?'nothing':e.id||e.className+(e.dataset.seat||'')||e.dataset.join||e.dataset.v||e.title||e.text;
 const s={c,doc,calls,run,settle,world,id:doc.getElementById,ring:()=>name(doc.activeElement),seats:()=>run('PARTY.seats.filter(Boolean).length'),says:()=>doc.getElementById('partyMsg').textContent,at:()=>doc.querySelectorAll('.overlay').filter(e=>!e.hidden).at(-1)?.id||'',
  wait(ms){world.clock+=ms;},plug(n){run('PADS='+JSON.stringify(Array.from({length:n},(_,index)=>({index}))));},
  // A press on a pad: down for a frame, then up. Nobody else moves meanwhile.
  async pad(i,...keys){held[i]=Object.fromEntries(keys.map(k=>[k,true]));run('padEdges()');held[i]={};run('padEdges()');world.clock+=60;await settle();},
  async key(code,more={}){let stopped=false;const ev={code,key:code,target:doc.activeElement,preventDefault(){ev.held=true;},stopImmediatePropagation(){stopped=true;},...more};for(const f of heard.keydown)if(!stopped)f(ev);world.clock+=60;await settle();return ev;},
  async click(id){world.clock+=1000;const b=doc.getElementById(id);assert.ok(b.seen&&!b.disabled,id+' can be pressed');b.focus();b.click();await settle();},
  // A live match on the sofa, with one pad each.
  async match(people=2){run('G={demo:false,over:false,feed:[],ents:'+JSON.stringify(Array.from({length:people},(_,i)=>({human:i+1})))+'};SEATS='+JSON.stringify(Array.from({length:people},(_,idx)=>({dev:'pad',idx})))+';PARTY.seats=[...SEATS.map(d=>({...d})),...Array(4-SEATS.length).fill(null)];cfg.players=SEATS.length;paused=false;showScreen(null)');await settle();for(let i=0;i<run('PADS.length');i++)await s.pad(i);calls.length=0;}};
 run('PADS=[]');return s;
}
const opened=async(how,pads=0)=>{const s=sofa();s.plug(pads);s.run("showScreen('friendsRoute')");await s.settle();for(let i=0;i<pads;i++)await s.pad(i);await s.click(how);assert.equal(s.at(),'party');return s;};

test('a friend who presses A twice has joined, and starts nothing',async()=>{
 const s=await opened('tParty',4);
 for(const i of [0,1,2,3]){s.wait(900);await s.pad(i,'a');}
 assert.equal(s.seats(),4);assert.deepEqual(s.calls,[]);
 for(const i of [1,2,3]){s.wait(900);await s.pad(i,'a');assert.deepEqual(s.calls,[],'Player '+(i+1));}
 assert.match(s.says(),/Player 1 starts/);
 s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,['start'],'the first seat starts it');
});
test('Player 1 is told once that a controller has not joined, and then has the last word',async()=>{
 const s=await opened('tParty',4);
 for(const i of [0,1,2]){s.wait(900);await s.pad(i,'a');}
 s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,[],'the fourth friend is still looking for the button');assert.match(s.says(),/still to join/);
 s.wait(900);await s.pad(3,'a');assert.equal(s.seats(),4);assert.doesNotMatch(s.says(),/still to join/);
 s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,['start']);
 const two=await opened('tParty',2);await two.pad(0,'a');two.wait(900);await two.pad(0,'a');assert.deepEqual(two.calls,[]);two.wait(900);await two.pad(0,'a');assert.deepEqual(two.calls,['start'],'the other pad may just be lying there');
});
test('one person with one controller still starts with a second A, and not by bouncing on the first',async()=>{
 const s=await opened('tParty',1);await s.pad(0,'a');s.wait(120);await s.pad(0,'a');assert.deepEqual(s.calls,[]);
 s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,['start']);
});
test('anybody seated may press Start, and that is the button for the screen they are on',async()=>{
 for(const [how,said] of [['tParty','start'],['friendsHorde','horde'],['friendsCup','cup']]){
  const s=await opened(how,2);await s.pad(0,'a');await s.pad(1,'a');s.wait(900);await s.pad(1,'pause');assert.deepEqual(s.calls,[said],how);
 }
});
test('keyboard friends start with Enter or Space, and nobody loses their seat',async()=>{
 for(const [how,said] of [['tParty','start'],['friendsHorde','horde'],['friendsCup','cup']])for(const go of ['Enter','Space']){
  const s=await opened(how);await s.key('KeyF');await s.key('KeyJ');assert.equal(s.seats(),2);
  s.wait(900);await s.key(go);assert.equal(s.seats(),2,how+' '+go);assert.equal(s.at(),'party');assert.deepEqual(s.calls,[said],how+' '+go);
 }
});
test('the ring waits on the way in, then on the button that starts, and never on Leave or Back',async()=>{
 for(const [how,main] of [['tParty','partyGo'],['friendsHorde','partyHorde'],['friendsCup','partyCup']]){
  const s=await opened(how);assert.equal(s.ring(),'kb1',how);
  await s.key('KeyF');assert.equal(s.ring(),main,how);await s.key('KeyJ');assert.equal(s.ring(),main,how);
  s.run("PARTY.seats.findIndex(Boolean)>=0&&$('seats').querySelectorAll('.leave')[0].focus()");s.run('menuActivate()');await s.settle();
  assert.equal(s.seats(),1);assert.equal(s.ring(),main,'after leaving, the ring is not on the next friend’s Leave');
  s.doc.activeElement=s.doc.body;await s.key('ArrowDown');assert.equal(s.ring(),main,'an arrow from nowhere');
 }
});
test('a friend joining does not take the ring away from somebody who is choosing',async()=>{
 const s=await opened('tParty',2);await s.pad(0,'a');s.run("$('partyModes').querySelectorAll('button')[1].focus()");assert.equal(s.ring(),'chip');
 s.wait(500);await s.pad(1,'a');assert.equal(s.seats(),2);assert.equal(s.doc.activeElement.title,'heist');
 s.wait(500);await s.pad(1,'a');assert.equal(s.run('PARTY.mode'),'heist','an A on a mode still picks it, whoever presses');assert.deepEqual(s.calls,[]);
});
test('Custard Cup with friends is a Cup from the first screen, and the plain party is not',async()=>{
 const s=await opened('friendsCup',2);assert.equal(s.doc.querySelector('#party h2').textContent,'Custard Cup');assert.ok(s.id('party').classList.contains('cup'));
 await s.pad(0,'a');await s.pad(1,'a');assert.match(s.says(),/2 joined/);s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,['cup']);
 s.run("showScreen('friendsRoute')");await s.settle();s.calls.length=0;await s.click('tParty');
 assert.equal(s.doc.querySelector('#party h2').textContent,'Couch party');assert.ok(!s.id('party').classList.contains('cup'));s.wait(900);await s.key('Enter');assert.deepEqual(s.calls,['start']);
});
test('a controller with no seat cannot pause a fight, and is told when it can come in',async()=>{
 const s=sofa();s.plug(3);await s.match(2);
 await s.pad(2,'pause');assert.equal(s.run('paused'),false);assert.match(s.calls.join(),/feed: Player 3: .*press A/);
 const said=s.calls.length;await s.pad(2,'a');await s.pad(2,'a');assert.equal(s.calls.length,said,'said once, not at every press');
 await s.pad(1,'pause');assert.equal(s.run('paused'),true,'somebody who is playing still can');
 s.wait(3000);await s.pad(2,'a');await s.pad(2,'pause');assert.equal(s.run('paused'),true,'and it presses nothing on their pause');
 const full=sofa();full.plug(5);await full.match(4);await full.pad(4,'pause');assert.equal(full.run('paused'),false);assert.deepEqual(full.calls,[],'no seat to promise');
});
test('on the results a late friend’s A takes the empty seat instead of pressing Rematch',async()=>{
 const s=sofa();s.plug(3);await s.match(2);s.run("G.over=true;calmCard();showScreen('end')");await s.settle();s.wait(3000);
 await s.pad(2,'a');assert.deepEqual(s.calls,[]);assert.equal(s.run('SEATS.filter(Boolean).length'),3);assert.equal(s.run('cfg.players'),3);assert.match(s.id('againBtn').textContent,/Player 3 is in/);
 s.wait(900);await s.pad(2,'a');assert.deepEqual(s.calls,['start again'],'now they are one of us');
 // Another screen opened from the results is an ordinary menu again, for every controller in the room.
 const next=sofa();next.plug(3);await next.match(2);next.run("G.over=true;showScreen('settings')");await next.settle();next.wait(3000);
 await next.pad(2,'back');assert.notEqual(next.at(),'settings');assert.equal(next.run('SEATS.filter(Boolean).length'),2,'and nobody has sat down by accident');
});
test('a pause holds while friends are still swinging, and whoever pressed it can use it at once',async()=>{
 const s=sofa();s.plug(4);await s.match(4);await s.pad(0,'pause');assert.equal(s.run('paused'),true);
 // Three friends who have not looked up yet: swinging, steering and pressing Start for eight seconds.
 for(let i=0;i<60;i++){await s.pad(1,'a');await s.pad(2,i%2?'right':'down');await s.pad(3,i%7?'back':'pause');}
 // And at the pace people really swing in a fight, a little over once in half a second.
 for(let i=0;i<20;i++){s.wait(500);await s.pad(1,'a');await s.pad(3,'pause');}
 assert.equal(s.run('paused'),true);assert.equal(s.at(),'pause');assert.equal(s.ring(),'resumeBtn','the ring has not wandered');assert.deepEqual(s.calls,[]);
 await s.pad(0,'a');assert.equal(s.run('paused'),false,'and the one who paused carries on');
 await s.pad(0,'pause');s.wait(900);await s.pad(1,'a');assert.equal(s.run('paused'),false,'a friend who has stopped for a moment may use it too');
});
test('hammering friends never lose the results, and somebody alone is never stuck behind them',async()=>{
 const s=sofa();s.plug(2);await s.match(2);s.run("G.over=true;calmCard();showScreen('end')");await s.settle();
 for(let i=0;i<120;i++){await s.pad(0,'a');await s.pad(1,'a','right');}
 assert.deepEqual(s.calls,[]);assert.equal(s.at(),'end');assert.equal(s.ring(),'againBtn');
 s.wait(900);await s.pad(1,'a');assert.deepEqual(s.calls,['start again'],'one breath is enough');
 const one=sofa();one.plug(1);await one.match(1);one.run("G.over=true;calmCard();showScreen('end')");await one.settle();
 for(let i=0;i<60&&!one.calls.length;i++)await one.pad(0,'a');assert.deepEqual(one.calls,['start again']);
});
test('ending it for the whole sofa asks first; alone it does not',async()=>{
 const s=sofa();s.plug(2);await s.match(2);await s.pad(0,'pause');s.id('quitBtn').focus();await s.pad(0,'a');
 assert.deepEqual(s.calls,[]);assert.match(s.id('quitBtn').textContent,/everybody/);await s.pad(0,'a');assert.deepEqual(s.calls,[],'a double press is one press');
 // Asked, thought better of it, played on, paused again: that is a new question.
 s.wait(900);await s.pad(0,'pause');assert.equal(s.run('paused'),false);await s.pad(0,'pause');s.id('quitBtn').focus();s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,[],'an old answer does not count');
 s.wait(900);await s.pad(0,'a');assert.deepEqual(s.calls,['front page']);
 s.calls.length=0;s.run('setPause(false);setPause(true)');s.wait(900);assert.doesNotMatch(s.id('quitBtn').textContent,/everybody/,'the question does not wait for next time');
 const one=sofa();one.plug(1);await one.match(1);await one.pad(0,'pause');one.id('quitBtn').focus();await one.pad(0,'a');assert.deepEqual(one.calls,['front page']);
});
test('B on the results never throws the sofa out: it goes to the Menu button',async()=>{
 const s=sofa();s.plug(2);await s.match(2);s.run("G.over=true;calmCard();showScreen('end')");await s.settle();s.wait(3000);
 await s.pad(1,'back');assert.deepEqual(s.calls,[]);assert.equal(s.ring(),'menuBtn');await s.pad(1,'back');await s.pad(1,'a');assert.deepEqual(s.calls,[],'nor does the press after it');s.wait(900);await s.pad(1,'a');assert.deepEqual(s.calls,['front page']);
});
const guest=async(more='')=>{const s=sofa();s.plug(1);await s.pad(0);s.run("NET.role='client';NET.pending=false;NET.code='ABCDE';NET.players=[{name:'Toast'},{name:'Crumpet'}];"+more+';showLobby()');await s.settle();s.wait(1000);return s;};
test('a guest in the lobby is not one press from being thrown out',async()=>{
 const s=await guest();assert.equal(s.ring(),'lobbyList');await s.key('Enter');await s.pad(0,'a');assert.deepEqual(s.calls,[]);assert.equal(s.at(),'lobby');
 for(const press of [()=>s.key('Escape'),()=>s.pad(0,'back'),()=>s.click('lobbyLeave')]){
  s.run('renderLobby()');s.calls.length=0;s.wait(1000);await press();assert.deepEqual(s.calls,[]);assert.match(s.id('lobbyLeave').textContent,/Leave the room\?/);assert.equal(s.ring(),'lobbyLeave');
  s.wait(1000);await s.key('Enter');assert.deepEqual(s.calls,['left the room','front page']);
 }
});
test('while the room is still opening one press cancels, and a host alone in it just closes it',async()=>{
 const s=await guest('NET.pending=true');assert.equal(s.ring(),'lobbyList','a second Enter does not cancel the join');await s.key('Enter');assert.deepEqual(s.calls,[]);await s.key('Escape');assert.deepEqual(s.calls,['left the room','front page']);
 const h=sofa();h.run("NET.role='host';NET.pending=false;NET.code='ABCDE';NET.peer={open:true};NET.players=[{id:'host',name:'Toast'}];showLobby()");await h.settle();h.wait(1000);assert.equal(h.ring(),'lobbyCopy','a host asks friends in first');
 await h.key('Escape');assert.deepEqual(h.calls,['left the room','front page']);
 h.calls.length=0;h.run("NET.role='host';NET.peer={open:true};NET.players=[{id:'host',name:'Toast'},{id:'b',name:'Crumpet'}];showLobby()");await h.settle();h.wait(1000);await h.key('Escape');assert.deepEqual(h.calls,[]);assert.match(h.id('lobbyLeave').textContent,/everybody/);
});
test('Enter on the room code joins, and that same press goes no further',()=>{
 const joined=[],box={value:'abcde',addEventListener(_,f){this.f=f;}},name={value:'Crumpet',addEventListener(_,f){this.f=f;}},card={hidden:true},c={joinOnline:v=>joined.push(v),$:id=>({codeIn:box,nameIn:name,inviteCard:card})[id]};
 vm.runInNewContext(lines.filter(l=>/^(for\(const id of \['codeIn','nameIn'\]\)|\$\('codeIn'\)\.addEventListener\('keydown')/.test(l)).join('\n'),c);
 const press=(at,more={})=>{const ev={key:'Enter',stopped:false,preventDefault(){this.stopped=true;},...more};at.f?.(ev);return ev;};
 assert.equal(press(box).stopped,true,'or the browser presses whatever has the ring next');assert.deepEqual(joined,['abcde']);
 press(box,{repeat:true});assert.equal(joined.length,1,'a held key joins once');
 press(name);assert.equal(joined.length,1,'a name alone is not a room');card.hidden=false;press(name);assert.equal(joined.length,2,'with an invite open, Enter after your name goes in');
});
test('a guest can read what is being played next, and an older host simply does not say',async()=>{
 const s=sofa();s.run("NET.role='host';NET.peer={open:true};NET.players=[{id:'host',name:'Toast'}];showLobby()");await s.settle();const plan=s.id('lobbySetup').textContent;assert.match(plan,/Red vs Blue on Castle Courtyard/);
 assert.match(line('function sendLobby('),/plan:/);assert.match(page,/NET\.plan=typeof d\.plan==='string'/);
 const g=await guest('NET.plan='+JSON.stringify(plan));assert.equal(g.id('lobbySetup').textContent,plan);
 const old=await guest('NET.plan=""');assert.equal(old.id('lobbySetup').textContent,'');
});
