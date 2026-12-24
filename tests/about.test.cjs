'use strict';
// Credits, licences and Privacy, run on the page's own menu code with a stand-in for the page itself.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r',''),page=read('index.html'),source=read('game/about.js'),About=require('../game/about.js');
const cut=(from,to)=>{const at=page.indexOf('\n'+from)+1,end=page.indexOf(to,at);assert.ok(at>0&&end>at,from);return page.slice(at,end+to.length);};
const line=from=>cut(from,'\n'),whole=name=>cut('function '+name+'(','\n}\n');

class El{
 constructor(tag,doc){this.tagName=tag.toUpperCase();this.doc=doc;this.kids=[];this.attrs={};this.hear={};this.off=false;this.inert=false;this.disabled=false;this.className='';this.id='';this.textContent='';this.dataset={};this.scrolled=0;}
 get hidden(){return this.off;}set hidden(v){this.off=!!v;for(const f of this.watch||[])queueMicrotask(f);}
 append(...k){for(const x of k){x.parentElement=this;this.kids.push(x);}}
 setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;}hasAttribute(k){return k in this.attrs;}
 addEventListener(k,f){(this.hear[k]??=[]).push(f);}
 click(){if(!this.disabled){this.onclick?.();for(const f of this.hear.click||[])f({target:this});}}
 all(){return this.kids.flatMap(k=>[k,...k.all()]);}
 contains(x){return x===this||this.all().includes(x);}
 get seen(){for(let e=this;e;e=e.parentElement)if(e.hidden)return false;return true;}
 get usable(){for(let e=this;e;e=e.parentElement)if(e.inert||e.disabled)return false;return this.seen;}
 focus(o){if(this.usable){this.doc.activeElement=this;this.jumped=!o?.preventScroll;}}
 getClientRects(){return this.seen?[1]:[];}
 getBoundingClientRect(){const p=this.parentElement,left=100*p.kids.indexOf(this),top=50*this.doc.body.all().indexOf(p);return {left,top,width:90,height:40,right:left+90};}
 scrollIntoView(){}scrollBy(o){this.scrolled+=o.top;}
 one(q){return q[0]==='.'?this.className.split(' ').includes(q.slice(1)):q[0]==='['?/^\[([\w-]+)/.exec(q)[1] in this.attrs:this.tagName===q.toUpperCase();}
 matches(q){return q.split(',').some(s=>/^[\w-]+$|^\.[\w-]+$|^\[[^\]]+\]$/.test(s)&&this.one(s));}
 closest(){return null;}
 querySelectorAll(q){return this.all().filter(e=>e.matches(q));}
 querySelector(q){return this.querySelectorAll(q)[0]||null;}
 get words(){return [this.textContent,...this.kids.map(k=>k.words)].join('\n');}
}
// The page's real screen, focus, key and pad code, shut inside a function of its own as it is in
// index.html, so about.js can reach none of it. Everything else in the game stands still.
function app({fetch,shell,storage,session}={}){
 const doc={activeElement:null,hidden:false,createElement:t=>new El(t,doc),getElementById:id=>doc.body.all().find(e=>e.id===id)||null,querySelectorAll:q=>doc.body.querySelectorAll(q)};doc.body=new El('body',doc);
 const stage=new El('div',doc);doc.body.append(stage);
 const screen=(id,...buttons)=>{const o=new El('div',doc),p=new El('div',doc);o.id=id;o.className='overlay';o.hidden=id!=='menu';p.className='panel';o.append(p);stage.append(o);for(const [name,back] of buttons){const b=new El('button',doc);b.id=name;if(back)b.setAttribute('data-back','');p.append(b);}return o;};
 screen('menu',['tSettings']);screen('settings',['settingsBack',true],['cNames']);screen('pause',['resumeBtn'],['matchOptions']);screen('end',['againBtn']);screen('controls');
 for(const id of ['pauseTitle','pauseNote','pauseRestart','pauseSetup','quitBtn','deviceRecovery','quickRoute']){const e=new El('i',doc);e.id=id;e.hidden=true;doc.body.append(e);}
 const heard={},calls=[],idle=['calmCard','returnRules','syncWarningAudio','syncSettings','refreshControlHelp','cueMusic','prepareHonours','refreshHome','refreshQuick','refreshHouses','clearArenaInput','showTouch','matchMusic','syncRareMusic','checkRotate','leaveOnline','showLobby','cancelReplacement'];
 const c={document:doc,$:doc.getElementById,console,MutationObserver:class{constructor(f){this.f=f;}observe(el){(el.watch??=[]).push(this.f);}},queueMicrotask,fetch,addEventListener:(k,f)=>(heard[k]??=[]).push(f),massBattleUI:null,cupVoting:()=>false,stillSwinging:()=>false,aloneHere:()=>true,missingDevices:()=>[],localMatch:()=>true,
  CKControls:require('../game/controls.js'),padAtRest:()=>true,PADS:[{index:0}],padPrev:[],arenaTaps:new Set(),mousePlayable:()=>false,SEATS:[{dev:'pad',idx:0}],blockedArenaPads:new Map(),deviceSeats:()=>[],recoveryPad:()=>false,lossBusy:()=>false,partyOpen:()=>false,partyPad(){},shout(){},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),location:{reload:()=>calls.push('reload')},...storage&&{localStorage:storage,sessionStorage:session,Storage:storage.constructor}};
 for(const f of idle)c[f]=()=>{};if(shell)c.CKShell=shell;let pad={};c.padState=()=>pad;for(const k of ['$',...idle])delete Object.assign(c,{['page_'+k]:c[k]})[k];vm.createContext(c);
 vm.runInContext(source,c);
 vm.runInContext('(()=>{const '+['$',...idle].map(k=>k+'=page_'+k).join()+';let G={demo:true},NET={role:null,menuOpen:false},ADVENTURE=null,CUP=null,CONTROLS=null,paused=false,practice=false,warningAudioBlocked=false,controlsDraft=null;'+line('const SCREENS=')+line('const menuFocus=')+line('function menuControls(')+line('function rememberMenuFocus(')+line('function focusScreen(')+line('function showScreen(')+line('function backScreen(')+line('function setPause(')+line('function gameplayPad(')+line('let lateSaid=')+cut('function latePad(','\n}\n')+cut('function padEdges(){','\n}\n')+line('function visibleScreen(')+cut('function menuNav(','110}); }\n')+line('function menuActivate(')+line('function menuBack(')+cut("addEventListener('keydown',ev=>{\n if(massBattleUI?.active())return;",'},true);\n')+"document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',backScreen));$('tSettings').onclick=$('matchOptions').onclick=()=>showScreen('settings');globalThis.inside=code=>eval(code);})()",c);
 for(const f of heard.DOMContentLoaded||[])f();
 const settle=()=>new Promise(r=>setImmediate(r)),run=code=>c.inside(code);
 return {c,doc,calls,run,settle,id:doc.getElementById,open:()=>doc.querySelectorAll('.overlay').filter(e=>!e.hidden).at(-1)?.id||'',at:()=>doc.activeElement?.id,
  async click(id){const b=doc.getElementById(id);assert.ok(b?.usable,id+' can be pressed');b.focus();b.click();await settle();},
  async key(code){for(const f of heard.keydown)f({code,target:doc.activeElement,preventDefault(){},stopImmediatePropagation(){}});await settle();},
  async pad(...down){pad={};run('padEdges()');pad=Object.fromEntries(down.map(k=>[k,true]));run('padEdges()');pad={};run('padEdges()');await settle();},
  async match(){run('G={demo:false,over:false,ents:[]};setPause(true)');await settle();}};
}
const WAYS={
 mouse:{open:(a,id)=>a.click(id),back:a=>a.click(a.open()+'Back')},
 keyboard:{open:async(a,id)=>{for(let i=0;i<9&&a.at()!==id;i++)await a.key('ArrowDown');assert.equal(a.at(),id);await a.key('Enter');},back:a=>a.key('Escape')},
 pad:{open:async(a,id)=>{for(let i=0;i<9&&a.at()!==id;i++)await a.pad('down');assert.equal(a.at(),id);await a.pad('a');},back:a=>a.pad('back')}
};
for(const [way,use] of Object.entries(WAYS))test('Credits and Privacy open and close by '+way+', and you land where you were',async()=>{
 const a=app();await a.click('tSettings');
 for(const id of ['aboutCredits','aboutPrivacy']){
  await use.open(a,id+'Open');assert.equal(a.open(),id);assert.ok(a.id(id).contains(a.doc.activeElement),'something in it is chosen');
  await use.back(a);assert.equal(a.open(),'settings');assert.equal(a.at(),id+'Open');
 }
 await use.back(a);assert.equal(a.open(),'menu');
});
test('the page keeps its insides to itself, so this file must not lean on them',()=>{
 assert.match(page,/<script>\n\(\(\)=>\{\nconst cv=/);const a=app();for(const name of ['SCREENS','showScreen','setPause','G','NET'])assert.equal(vm.runInContext('typeof '+name,a.c),'undefined',name);
});
test('it is there from the main menu, and not in the middle of a match or a room',async()=>{
 const a=app();assert.equal(a.id('about').hidden,true);await a.click('tSettings');assert.equal(a.id('about').hidden,false);await a.key('Escape');
 await a.match();await a.click('matchOptions');assert.equal(a.open(),'settings');assert.equal(a.id('about').hidden,true);await a.pad('back');assert.equal(a.open(),'pause');await a.pad('back');assert.equal(a.run('paused'),false);
 a.run("G={demo:true};showScreen('menu')");await a.settle();await a.click('tSettings');assert.equal(a.id('about').hidden,false);
 // Every way the page has of opening Options is one of those two buttons, or comes back from Controls.
 assert.equal(page.split("showScreen('settings')").length-1,5,'a new way into Options: decide whether About belongs there');
});
test('Options underneath cannot be pressed, and comes back afterwards',async()=>{
 const a=app();await a.click('tSettings');await a.click('aboutCreditsOpen');assert.equal(a.id('cNames').usable,false);a.id('cNames').focus();assert.equal(a.at(),'aboutCreditsBack');
 await a.key('Escape');assert.equal(a.id('cNames').usable,true);
});
test('anything else the game shows takes the screen away with it',async()=>{
 const a=app();await a.click('tSettings');await a.click('aboutCreditsOpen');a.run("showScreen('end')");await a.settle();assert.equal(a.open(),'end');assert.equal(a.id('settings').inert,false);
});
test('up and down read on when there is nothing further to choose',async()=>{
 const a=app();await a.click('tSettings');await a.click('aboutPrivacyOpen');await a.key('ArrowDown');await a.pad('down');await a.pad('up');
 assert.equal(a.open(),'aboutPrivacy');assert.equal(a.id('aboutPrivacy').querySelector('.panel').scrolled,110);
});
test('Licences opens the notices, goes back to Credits, and says so if they will not open',async()=>{
 let ok=false;const asked=[],text=read('vendor/THIRD-PARTY-NOTICES.txt'),a=app({fetch:async u=>{asked.push(u);if(!ok)throw Error('no');return {ok:true,text:async()=>text};}});
 await a.click('tSettings');await a.click('aboutCreditsOpen');await a.click('aboutLicencesOpen');assert.equal(a.open(),'aboutLicences');assert.equal(a.id('licenceMiss').hidden,false);
 await a.key('Escape');assert.equal(a.open(),'aboutCredits');assert.equal(a.at(),'aboutLicencesOpen');
 ok=true;await a.click('aboutLicencesOpen');assert.equal(a.id('licenceText').textContent,text);assert.equal(a.id('licenceMiss').hidden,true);
 await a.key('Escape');await a.click('aboutLicencesOpen');assert.equal(asked.length,2,'read once, then kept');for(const u of asked)assert.ok(fs.existsSync(path.join(root,u)));
});

const said=parts=>parts.flat(3).join('\n'),credits=said(About.CREDITS),privacy=said(About.PRIVACY),ledger=JSON.parse(read('release/RIGHTS-LEDGER.json'));
test('Credits name every maker in the ledger, and every AI tool',()=>{
 const makers=ledger.entries.map(e=>/^(\S+), on the Meshy community/.exec(e.maker)?.[1]).filter(Boolean);assert.equal(makers.length,18);
 for(const m of makers)assert.ok(credits.includes(m),m);
 assert.deepEqual([...About.MAKERS.scenery,...About.MAKERS.cooks.map(c=>c[1]),About.MAKERS.walk].sort(),makers.sort());
 for(const [cook,maker] of About.MAKERS.cooks)assert.equal(ledger.entries.find(e=>e.id==='community-'+cook.toLowerCase()+'-cook').maker.split(',')[0],maker);
 for(const tool of ['Suno','ElevenLabs','Meshy','Higgsfield','OpenAI','Claude','Codex'])assert.ok(credits.includes(tool),tool);
 for(const id of ['lib-lilita','lib-nunito','lib-peerjs','lib-qrcode'])for(const who of ledger.entries.find(e=>e.id===id).maker.split(' and '))assert.ok(credits.includes(who),who);
});
test('the contact address is written in one place, and a qualified person is asked to check',()=>{
 assert.equal(source.split(About.CONTACT).length,2);assert.ok(privacy.includes('Write to Sparked FM Ltd at '+About.CONTACT+'.'));
 assert.match(source.slice(0,900),/NOT CHECKED BY A LAWYER[\s\S]*qualified person\s+must read them/);
});
test('Privacy matches the code: anywhere new the game can reach has to be in the notice first',()=>{
 const files=['index.html',...['game','audio'].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(f=>f.endsWith('.js')).map(f=>d+'/'+f))],reach=[],hosts=new Set();
 for(const f of files){const s=read(f);for(const m of s.matchAll(/\bfetch\(|new WebSocket|sendBeacon|XMLHttpRequest|EventSource|new Peer\(/g))reach.push(f+' '+m[0]);for(const m of s.matchAll(/['"`(](?:https?|wss?|stun|turns?):(?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/g))hosts.add(m[1]);}
 assert.deepEqual([...hosts].sort(),['stun.l.google.com','www.w3.org'],'a new address: put it in the Privacy words in game/about.js, then here');
 assert.deepEqual(reach.sort(),['game/about.js fetch(','game/mass-battle-ui.js new WebSocket','index.html fetch(','index.html fetch(','index.html new Peer(','index.html new Peer('],'a new way out: check the Privacy words in game/about.js, then list it here');
 assert.match(privacy,/PeerJS/);assert.match(privacy,/Google/);assert.match(privacy,/battle server/);assert.match(privacy,/GitHub/);
 assert.match(read('game/product-events.js'),/if\(value!==true\)\{consent=false;clear\(\)/);assert.match(privacy,/Off unless you turn it on[^.]*\. It stays on this device and is never sent\. Turning it off deletes it/);
});
test('the words are plain, promise nothing about age, and hold nobody\u2019s address',()=>{
 const all=credits+'\n'+privacy;assert.doesNotMatch(all,/[\u2013\u2014]|[\w.]+@[\w-]+\.\w|child|kids|famil(y|ies)|undefined|legal(ly)? (checked|approved)/i);assert.doesNotMatch(all,/\d December/);
});
test('index.html loads it once, beside seats.js, and long screens scroll at any size',()=>{
 assert.equal(page.split('game/about.js').length,2);assert.ok(page.includes('<script src="game/seats.js"></script>\n<link rel="stylesheet" href="game/about.css">\n<script src="game/about.js"></script>\n'));
 const css=read('game/about.css');assert.match(css,/\.about>\.panel\{[^}]*max-height:100%;overflow-y:auto/);assert.match(css,/\.about \.head\{\s*position:sticky/);assert.doesNotMatch(css,/\b(9\d|100)vw/);
});

// Wipe the slate.
class Store{constructor(o={}){Object.defineProperty(this,'m',{value:new Map(Object.entries(o))});}getItem(k){return this.m.get(k)??null;}setItem(k,v){this.m.set(k,String(v));}removeItem(k){this.m.delete(k);}clear(){this.m.clear();}get all(){return Object.fromEntries(this.m);}}
const full=()=>{class Own extends Store{setItem(k,v){super.setItem(k,v);}}return {storage:new Own({...Object.fromEntries(About.KEYS.map(k=>[k,'x'])),'another-page':'theirs','ck-another-page':'theirs too'}),session:new Own({'ck-loop-fault':'1','another-tab':'theirs'})};};
const left=s=>[s.storage.all,s.session.all],theirs=[{'another-page':'theirs','ck-another-page':'theirs too'},{'another-tab':'theirs'}];
test('the list has every key the game keeps, read from the code itself',()=>{
 const used=new Set(),odd=[];
 for(const f of ['index.html',...['game','audio'].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(f=>f.endsWith('.js')&&f!=='about.js').map(f=>d+'/'+f))]){
  const s=read(f);if(/(local|session)Storage\.clear\(/.test(s))odd.push(f+' clears the whole store');
  for(const m of s.matchAll(/(?:get|set|remove)Item(?:\(|',)\s*([^,)]+)/g)){const arg=m[1].trim();if(arg[0]==="'")used.add(arg.match(/'([^']+)'/)[1]);else if(!/^(k|key|saveKey|CONSENT|[A-Z]+|CK\w+\.KEY|n===1\?'ck-name':'ck-name'\+n|wardWho===1\?'ck-name':'ck-name'\+wardWho)$/.test(arg))odd.push(f+' '+arg);}
  for(const m of s.matchAll(/\b(?:[A-Z][A-Z_]*|saveKey)\s*=\s*'(ck[-.][^']+)'/g))used.add(m[1]);
  for(const m of s.matchAll(/\bshelves=\{([^}]+)\}/g))for(const k of m[1].match(/ck[-.][\w.-]+/g))used.add(k);
  for(const m of s.matchAll(/\bbackupKeys=\[([^\]]+)\]/g))for(const k of m[1].match(/ck[-.][\w.-]+/g))used.add(k);
  if(/CONSENT=KEY\+'\.consent'/.test(s))used.add(s.match(/KEY='([^']+)'/)[1]+'.consent');
 }
 for(const n of [2,3,4]){used.add('ck-name'+n);used.add('ck-profile'+n);}
 assert.ok(used.size>=25,'found '+used.size);assert.deepEqual(odd,[],'a new way of naming a key: teach this test to read it');
 assert.deepEqual([...used].filter(k=>!About.KEYS.includes(k)&&!About.PASSING.includes(k)),[],'add these to KEYS in game/about.js');
});
for(const [way,use] of Object.entries(WAYS))test('saying yes twice by '+way+' wipes only our keys, and starts again',async()=>{
 const s=full(),a=app(s);await a.click('tSettings');await use.open(a,'aboutWipeOpen');assert.equal(a.open(),'aboutWipe');assert.equal(a.at(),'aboutWipeBack','Keep is already chosen');assert.equal(a.id('aboutWipeBack').jumped,false,'and what goes is read from the top');
 const yes=async id=>{if(way==='mouse')return a.click(id);const over=id==='aboutWipeGo'?'Right':'Left';way==='pad'?await a.pad(over.toLowerCase()):await a.key('Arrow'+over);assert.equal(a.at(),id);way==='pad'?await a.pad('a'):await a.key('Enter');};
 const before=JSON.stringify(left(s));await yes('aboutWipeGo');assert.equal(a.open(),'aboutSure');assert.equal(a.at(),'aboutSureBack');assert.equal(JSON.stringify(left(s)),before,'nothing has gone yet');
 await yes('aboutSureGo');assert.deepEqual(left(s),theirs);assert.deepEqual(a.calls,['reload']);
 // What the page does as it leaves, and anything late, writes nothing back.
 a.run("localStorage.setItem('ck.product-events.v1','back');localStorage.setItem('ck-progress','back');sessionStorage.setItem('ck-loop-fault','1')");assert.deepEqual(left(s),theirs);
});
test('changing your mind changes nothing: at the first question, at the second, and with a hasty double press',async()=>{
 for(const no of [a=>a.click(a.open()+'Back'),a=>a.key('Escape'),a=>a.pad('back'),a=>a.key('Enter')]){
  const s=full(),a=app(s),before=JSON.stringify(left(s));await a.click('tSettings');
  await a.click('aboutWipeOpen');await no(a);assert.equal(a.open(),'settings');assert.equal(a.at(),'aboutWipeOpen');
  await a.click('aboutWipeOpen');assert.equal(a.at(),'aboutWipeBack');await a.click('aboutWipeGo');await no(a);assert.equal(a.open(),'settings');assert.equal(a.at(),'aboutWipeOpen');
  assert.equal(JSON.stringify(left(s)),before);assert.deepEqual(a.calls,[]);
 }
});
test('the Windows game wipes its save file first, and we wait for it',async()=>{
 const s=full();let done,heldAt;const a=app({...s,shell:{wipe:()=>new Promise(r=>{heldAt=Object.keys(s.storage.all).length;done=r;})}});
 await a.click('tSettings');await a.click('aboutWipeOpen');assert.match(a.id('aboutWipe').words,/save file on this PC, and its spare copies/);await a.click('aboutWipeGo');await a.click('aboutSureGo');
 assert.equal(heldAt,About.KEYS.length+2);assert.equal(Object.keys(s.storage.all).length,heldAt);assert.deepEqual(a.calls,[]);assert.equal(a.id('aboutSureGo').disabled,true,'one press is enough');
 done(true);await a.settle();assert.deepEqual(left(s),theirs);assert.deepEqual(a.calls,['reload']);
 assert.doesNotMatch(app(full()).id('aboutWipe').words,/save file/,'a web page has no such file');
});
test('if the save file will not go, nothing goes, and it says so',async()=>{
 for(const wipe of [()=>false,async()=>false,()=>{throw Error('stuck');}]){
  const s=full(),a=app({...s,shell:{wipe}}),before=JSON.stringify(left(s));await a.click('tSettings');await a.click('aboutWipeOpen');await a.click('aboutWipeGo');await a.click('aboutSureGo');await a.settle();
  assert.equal(JSON.stringify(left(s)),before);assert.deepEqual(a.calls,[]);assert.match(a.id('aboutSureSaid').textContent,/would not go, so all your progress is still here/);assert.equal(a.id('aboutSureGo').disabled,false);assert.equal(a.at(),'aboutSureBack');
  a.run("localStorage.setItem('ck-progress','more')");assert.equal(s.storage.getItem('ck-progress'),'more','the game can still save');
 }
 const s=full(),a=app({...s,shell:{}});await a.click('tSettings');await a.click('aboutWipeOpen');await a.click('aboutWipeGo');await a.click('aboutSureGo');assert.deepEqual(left(s),theirs,'an older Windows game with no wipe still wipes the rest');
});
