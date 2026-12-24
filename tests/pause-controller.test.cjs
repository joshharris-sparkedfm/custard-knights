'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const edges=source.slice(source.indexOf('let lateSaid=0;'),source.indexOf('// One press that ends it'))+source.slice(source.indexOf('function padEdges(){'),source.indexOf("addEventListener('gamepaddisconnected'"));
const activate=source.slice(source.indexOf('function menuActivate(){'),source.indexOf('function menuBack(){'));

// Exercise the shipped input router and activation function, without rendering or hardware.
function fixture(format='arena'){
 const calls=[];let input={},party=false;
 const resume={tagName:'BUTTON',click(){calls.push('resume');c.setPause(false);}},quit={tagName:'BUTTON',click(){calls.push('quit');c.G.demo=true;c.paused=false;}};
 const c={CKControls:require('../game/controls.js'),CONTROLS:require('../game/controls.js').fresh(),padAtRest:()=>true,G:{demo:false,over:false},CUP:format==='cup'?{status:'playing'}:null,ADVENTURE:format==='story'?{campaign:{run:{status:'playing'}}}:null,
  $:()=>({hidden:true}),NET:{role:null,menuOpen:false},PADS:[{index:3}],padPrev:[],arenaTaps:new Set(),mousePlayable:()=>!c.paused,SEATS:[{dev:'kb1'},{dev:'pad',idx:3}],blockedArenaPads:new Map(),deviceSeats:()=>[],recoveryPad:()=>false,lossBusy:()=>false,cupVoting:()=>false,paused:false,document:{activeElement:resume},
  visibleScreen:()=>({contains:el=>el===resume||el===quit}),padState:()=>input,setPause(value){calls.push(['pause',value]);c.paused=value;if(value)c.document.activeElement=resume;},
  shout:(...args)=>calls.push(['shout',args[0]]),partyOpen:()=>party,partyPad:(...args)=>calls.push(['party',args[0]]),
  menuNav(dx,dy){calls.push(['nav',dx,dy]);c.document.activeElement=dx>0?quit:resume;},menuBack:()=>calls.push('back'),stillSwinging:()=>false,aloneHere:()=>true,performance:{now:()=>5000},PARTY:{seats:[null,null,null,null]},feed(){}};
 vm.createContext(c);vm.runInContext(source.split(/\r?\n/).find(l=>l.startsWith('function gameplayPad('))+edges+activate,c);
 return {c,calls,resume,quit,party(value){party=value;},press(value){input={};c.padEdges();input=value;c.padEdges();}};
}

for(const format of ['arena','story','cup'])test(`${format}: paused controller can select Quit instead of always resuming`,()=>{
 const f=fixture(format);f.press({pause:true});assert.equal(f.c.paused,true);
 f.press({right:true});assert.equal(f.c.document.activeElement,f.quit);
 f.press({a:true});assert.ok(f.calls.includes('quit'));assert.ok(!f.calls.includes('resume'));assert.equal(f.c.G.demo,true);
});
test('paused A activates Resume; B and Menu resume without activating Quit',()=>{
 for(const button of ['a','back','pause']){
  const f=fixture();f.press({pause:true});if(button!=='a')f.press({right:true});
  f.press({[button]:true});assert.equal(f.c.paused,false,button);assert.ok(!f.calls.includes('quit'),button);
  assert.equal(f.calls.includes('resume'),button==='a');
 }
});
test('all pause navigation directions reach menus and paused shouts stay suppressed',()=>{
 const f=fixture();f.press({pause:true});
 for(const key of ['up','down','left','right'])f.press({[key]:true,shout:true});
 assert.deepEqual(f.calls.filter(x=>Array.isArray(x)&&x[0]==='nav'),[['nav',0,-1],['nav',0,1],['nav',-1,0],['nav',1,0]]);
 assert.ok(!f.calls.some(x=>Array.isArray(x)&&x[0]==='shout'));
});
test('active match retains assigned-seat shouts and does not treat attack/movement as menu actions',()=>{
 const f=fixture();f.press({right:true,a:true,shout:true});assert.deepEqual(f.calls,[['shout',2]]);
 f.press({pause:true,a:true});assert.equal(f.c.paused,true);assert.ok(!f.calls.includes('resume'));
});
test('a pad still swinging when a card lands presses nothing on it, and can move once it stops',()=>{
 const f=fixture();f.c.G.over=true;f.c.stillSwinging=()=>true;f.press({a:true});f.press({back:true});assert.deepEqual(f.calls,[]);
 f.press({right:true});assert.deepEqual(f.calls,[['nav',1,0]]);f.c.stillSwinging=()=>false;f.press({a:true});assert.deepEqual(f.calls.at(-1),'quit');
 // With friends about, one who is still steering does not move everybody's ring either.
 const g=fixture();g.c.G.over=true;g.c.aloneHere=()=>false;g.c.stillSwinging=()=>true;g.press({right:true});assert.deepEqual(g.calls,[]);g.c.stillSwinging=()=>false;g.press({right:true});assert.deepEqual(g.calls,[['nav',1,0]]);
});
test('main menu and couch party routing remain available',()=>{
 const f=fixture();f.c.G.demo=true;f.press({down:true});f.press({back:true});
 assert.deepEqual(f.calls,[['nav',0,1],'back']);f.party(true);f.press({a:true});assert.deepEqual(f.calls.at(-1),['party',3]);
});

test('a waking pad cannot operate paused or online menus until the whole pad returns to rest',()=>{
 for(const format of ['arena','story','cup','online'])for(const key of ['pause','back','a','right']){
  const f=fixture(format),c=f.c;
  c.paused=format!=='online';c.NET.menuOpen=format==='online';
  c.document.activeElement=f.quit;
  let pd={[key]:true,up:true};
  c.padAtRest=p=>!Object.values(p).some(Boolean);
  c.padState=()=>pd;
  c.padEdges();pd={a:true};c.padEdges();pd={pause:true};c.padEdges();
  assert.deepEqual(f.calls,[],format+' '+key);
  pd={};c.padEdges();pd={left:true};c.padEdges();
  assert.deepEqual(f.calls,[['nav',-1,0]]);
 }
});

test('a single sample cannot navigate and confirm Quit, or trigger both Confirm and Back',()=>{
 const f=fixture();f.press({pause:true});
 f.press({a:true,right:true});
 assert.equal(f.c.document.activeElement,f.quit);assert(f.c.paused);
 f.press({a:true,back:true});
 assert(!f.calls.includes('quit'));assert(f.c.paused);
 f.press({a:true});assert(f.calls.includes('quit'));
});

test('a simultaneous resume and a friend’s held button cannot open a new menu',()=>{
 const f=fixture(),c=f.c;
 c.paused=true;c.PADS.push({index:7});c.SEATS.push({dev:'pad',idx:7});
 c.padPrev[3]={a:false};
 let one={a:true},two={pause:true};
 c.padAtRest=p=>!Object.values(p).some(Boolean);
 c.padState=i=>i?two:one;
 c.padEdges();one={};c.padEdges();
 two={pause:true,a:true};c.padEdges();
 assert.deepEqual(f.calls,['resume',['pause',false]]);
 two={};c.padEdges();two={pause:true};c.padEdges();
 assert(c.paused);
 // Nobody joined with this one, so it is not in the match and cannot stop it.
 c.paused=false;c.SEATS.pop();two={};c.padEdges();two={pause:true};c.padEdges();
 assert(!c.paused);
});
