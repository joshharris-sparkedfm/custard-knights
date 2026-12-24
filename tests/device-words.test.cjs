'use strict';
// The words follow what is in your hands: a phone, a tablet or a PC, touch, keys or a controller.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Controls=require('../game/controls.js'),Roster=require('../game/roster.js');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),lines=page.split('\n');
const line=start=>{const l=lines.find(l=>l.startsWith(start));assert.ok(l,start);return l;};
const block=start=>{const at=page.indexOf(start);assert.ok(at>=0,start);return page.slice(at,page.indexOf('\n}\n',at)+3);};
const devices={phone:[true,390,844],'phone on its side':[true,844,390],'big phone':[true,932,430],tablet:[true,820,1180],'tablet on its side':[true,1180,820],PC:[false,1920,1080],'small laptop':[false,1366,560]};
function load(name){
 const [coarse,width,height]=devices[name],c={screen:{width,height},matchMedia:q=>({matches:q==='(pointer:coarse)'&&coarse})};
 vm.createContext(c);vm.runInContext(line('const touchFirst='),c);return c;
}
const here=name=>vm.runInContext('HERE',load(name));
test('a phone is a phone and a tablet a tablet, whichever way up, and anything with a mouse is a PC',()=>{
 for(const name in devices)assert.equal(here(name),name.includes('phone')?'phone':name.includes('tablet')?'tablet':'PC',name);
});
test('every line that names the device names the one you are holding',()=>{
 const marks=[...page.matchAll(/data-here>(PC|phone)</g)];
 assert.ok(marks.length>=6,'found '+marks.length);
 for(const part of ['id="ovenReturn"','id="tParty"','id="friendsHorde"','id="friendsCup"','id="pauseNote"']){const at=page.indexOf(part);assert.match(page.slice(at,at+420),/data-here/,part);}
 const plain=lines.filter(l=>/\b(this|your) (PC|computer)\b/.test(l)&&!/^\s*\/\//.test(l));assert.deepEqual(plain.map(l=>l.slice(0,80)),[],'a fixed "this PC" would be wrong on a phone');
 for(const name in devices){
  const c=load(name),spots=marks.map(()=>({textContent:'PC'}));c.document={querySelectorAll:q=>q==='[data-here]'?spots:[]};
  vm.runInContext(line('for(const el of document.querySelectorAll(\'[data-here]\')'),c);assert.deepEqual([...new Set(spots.map(s=>s.textContent))],[here(name)],name);
 }
});
// The Set up the brawl screen, with this many players, controllers and hands on the screen.
function setup({n=1,pads=0,input='touch',keys=false,seats=null}={}){
 const els={},el=()=>({textContent:'',hidden:false,setAttribute(){},closest:()=>el(),dataset:{}});
 const c={$:id=>els[id]||(els[id]=el()),document:{querySelector:el,querySelectorAll:()=>[]},syncSegs(){},modeLine:()=>'',CKRoster:Roster,CKControls:Controls,CONTROLS:Controls.fresh(),
  cfg:{players:n,mode:'ffa',bots:'full',teamSplit:false},isTeams:()=>false,NET:{role:null},SEATS:seats,classicDevices:new Map(),PADS:Array(pads).fill({}),INPUT:input,keyboardSeen:keys,oldRoomGuest:()=>false};
 vm.createContext(c);vm.runInContext([line('const listOf='),line('function devLabel('),line('function swordChargeHelp('),block('function roomPlan('),block('function touchSetup('),block('function refreshSetup(')].join('\n'),c);
 c.refreshSetup();return els.setupControls.textContent;
}
test('Set up the brawl tells a phone player about thumbs, in one short line, and no keys',()=>{
 assert.equal(setup(),'Left thumb moves. Right thumb swings, blocks and dashes.');
 assert.equal(setup({n:2}),'P1: this screen. P2: a controller. Press any button on it to connect.');
 assert.equal(setup({n:2,pads:1}),'P1: this screen. P2: a controller, connected.');
 assert.equal(setup({n:4,pads:1}),'P1: this screen. P2, P3 and P4: controllers (1 of 3 connected).');
 assert.equal(setup({n:3,pads:3}),'Every player has a controller.');
 assert.match(setup({pads:1,input:'pad'}),/^Controller · Move: left stick/);
 for(const n of [1,2,3,4])for(const pads of [0,1,2,4])for(const input of ['touch','pad']){const said=setup({n,pads,input});assert.ok(said.length<150,said);assert.doesNotMatch(said,/WASD|Space|[Mm]ouse|click|[Kk]eyboard|Enter/);}
 assert.match(setup({n:2,seats:[{dev:'touch'},{dev:'pad',idx:0}]}),/^P1: Touch: stick and buttons\. P2: Player 2 controller:/);
});
test('with a keyboard the same screen still lists the keys',()=>{
 for(const input of ['kbm','pad']){const said=setup({input,keys:true,n:2});assert.match(said,/^P1: /);assert.match(said,/P1 controller · Swing: /);assert.match(said,/Mouse aims/);assert.match(said,/No pad connected yet/);}
});
test('with only thumbs nothing on the page talks about keys, and a keyboard or a controller brings its words back',()=>{
 const body={dataset:{}},c={INPUT:'touch',keyboardSeen:false,PADS:[],document:{body}};vm.createContext(c);vm.runInContext(line('const onlyThumbs=')+'\n'+line('function handWords('),c);
 const now=o=>{Object.assign(c,o);vm.runInContext('handWords()',c);return body.dataset.hands;};
 assert.equal(now({}),'thumbs');assert.equal(now({INPUT:'pad',PADS:[{}]}),'');assert.equal(now({INPUT:'touch'}),'','it is still plugged in');assert.equal(now({PADS:[]}),'thumbs');assert.equal(now({INPUT:'kbm',keyboardSeen:true}),'');assert.equal(now({INPUT:'touch'}),'');
 assert.match(line('function inputChanged('),/handWords\(\)/);assert.match(page,/pollPads\.n=PADS\.length;[^\n]*handWords\(\)/);assert.match(page,/menuHintText\(\); handWords\(\);/);
 assert.match(page,/body\[data-hands=thumbs\] \.byKeys,body:not\(\[data-hands=thumbs\]\) \.byThumb\{display:none!important\}/);
 // What is left of the screens a thumb can reach once the words for keys are taken out.
 const part=id=>{const from=page.indexOf('<div id="'+id+'"');return page.slice(from,page.indexOf('\n  <div id=',from+9));};
 const strip=html=>{const out=[],open=[];for(const t of html.match(/<[^>]*>|[^<]+/g)){const tag=t.match(/^<(\/?)(\w+)/);if(!tag){if(!open.some(o=>o[1]))out.push(t);continue;}if(tag[1]){while(open.length&&open.pop()[0]!==tag[2]);}else if(!/^(input|br|img|hr)$/.test(tag[2]))open.push([tag[2],/\bbyKeys\b/.test(t)]);}return out.join(' ').replace(/\s+/g,' ');};
 const keys=/keyboard|controller|\bkeys?\b|stick click|\bPC\b|\bEsc\b|\bEnter or\b|mouse|own button/i;
 for(const id of ['firstLaunch','settings','howto']){const all=part(id).replace(/<[^>]*>/g,' ');assert.match(all,keys,id);const left=strip(part(id)).replace('access keys','');assert.doesNotMatch(left,keys,id);assert.ok(left.length>200,id);}
 assert.match(strip(part('firstLaunch')),/Which thumb does what.*Left thumb moves/);assert.match(strip(part('settings')),/Ride Bramble.*Show beginner tips again/);
});
test('Set up the brawl counts controllers again as they come and go',()=>{
 let told=0;const setupScreen={hidden:false},c={navigator:{getGamepads:()=>c.found},found:[],PADS:[],reconcileDevices(){},setInput(){},padSeen:new Map(),padUsed:()=>false,document:{getElementById:()=>null},partyOpen:()=>false,$:()=>setupScreen,refreshSetup(){told++;},handWords(){}};
 vm.createContext(c);const from=page.indexOf('function pollPads('),to=page.indexOf('\nfunction padState(',from);vm.runInContext(page.slice(from,to),c);
 c.pollPads();told=0;const pad={buttons:[],axes:[]};c.found=[pad];c.pollPads();assert.equal(told,1);c.pollPads();assert.equal(told,1);c.found=[];c.pollPads();assert.equal(told,2);
 setupScreen.hidden=true;c.found=[pad];c.pollPads();assert.equal(told,2);
});
