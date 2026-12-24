'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Controls=require('../game/controls.js'),source=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const fn=name=>{const all=source.split(/\r?\n/),at=all.findIndex(l=>l.startsWith('function '+name+'('));return /\}\s*$/.test(all[at])?all[at]:all.slice(at,all.indexOf('}',at)+1).join('\n');};
test('legacy solo, shared keyboard and half1 alone inputs preserve complete defaults',()=>{const s=Controls.fresh();for(const code of ['Space','KeyJ','KeyF'])assert.equal(Controls.keyInput(s.keyboard.solo,{[code]:true}).atk,true);for(const code of ['Space','KeyF'])assert.equal(Controls.keyInput(Controls.keyboard(s,'kb1'),{[code]:true}).atk,true);assert.equal(Controls.keyInput(Controls.keyboard(s,'kb1',true),{Space:true,KeyJ:true}).atk,false);assert.equal(Controls.keyInput(Controls.keyboard(s,'kb1',true),{KeyF:true}).atk,true);assert.equal(Controls.keyInput(s.keyboard.kb2,{KeyJ:true}).atk,true);});
test('editing a default primary alone replaces every supplemental alias in both topologies',()=>{const s=Controls.fresh();s.keyboard.kb1.atk=['KeyF'];for(const shared of [false,true]){assert.equal(Controls.keyInput(Controls.keyboard(s,'kb1',shared),{Space:true}).atk,false);assert.equal(Controls.keyInput(Controls.keyboard(s,'kb1',shared),{KeyF:true}).atk,true);}});
test('remaining aliases conflict with edits and shared keyboard ownership excludes inactive extras',()=>{const s=Controls.fresh();s.keyboard.solo.atk=['KeyL'];assert.match(Controls.conflict(s.keyboard.solo),/both/);s.keyboard.kb2.atk=['Space'];assert.equal(Controls.conflict(Controls.keyboard(s,'kb1',true),s.keyboard.kb2),'');s.keyboard.kb2.atk=['KeyJ'];s.keyboard.kb1.atk=['KeyJ'];assert.match(Controls.conflict(Controls.keyboard(s,'kb1',true),s.keyboard.kb2),/other keyboard half/);});
test('reserved UI/debug/shout keys and menu pad buttons cannot be persisted as combat bindings',()=>{for(const code of ['KeyP','Escape','Enter','Tab','Backquote','Digit1','Digit0']){assert.equal(Controls.keys.includes(code),false);const s=Controls.fresh();s.keyboard.solo.atk=[code];assert.deepEqual(Controls.normalize(s).keyboard.solo,Controls.fresh().keyboard.solo);}for(const code of [8,9,12,13,14,15]){const s=Controls.fresh();s.pads[0].atk=[code];assert.deepEqual(Controls.normalize(s).pads[0],Controls.fresh().pads[0]);}});
test('malformed and conflicting stored maps recover safely without retaining attacker object properties',()=>{for(const raw of [null,[],42,{}, {version:99}])assert.deepEqual(Controls.normalize(raw),Controls.fresh());const s=Controls.fresh();s.keyboard.solo.extra={bad:true};s.keyboard.kb1.atk=['KeyJ'];s.pads[2].atk=[6];const result=Controls.normalize(s);assert.equal(result.keyboard.solo.extra,undefined);assert.deepEqual(result.keyboard.kb1,Controls.fresh().keyboard.kb1);assert.deepEqual(result.keyboard.kb2,Controls.fresh().keyboard.kb2);assert.deepEqual(result.pads[2],Controls.fresh().pads[2]);});
test('validated settings copy storage data and retain every independently remapped logical pad',()=>{const s=Controls.fresh();s.keyboard.solo.atk=['KeyQ'];s.pads[0].atk=[10];s.pads[3].atk=[11];const result=Controls.normalize(s);s.keyboard.solo.atk.push('Escape');assert.deepEqual(result.keyboard.solo.atk,['KeyQ']);assert.equal(Controls.padInput(result.pads[0],{10:true}).atk,true);assert.equal(Controls.padInput(result.pads[3],{10:true}).atk,false);assert.equal(Controls.padInput(result.pads[3],{11:true}).atk,true);});
function inputFixture(){const c={G:null,CKControls:Controls,CONTROLS:Controls.fresh(),PADS:[],keys:{},arenaTaps:new Set(),blockedArenaPads:new Map(),heldArenaKeys:new Set(),blockedArenaKeys:new Set(),resetMouse(){},touch:{},joy:{},SEATS:[{dev:'pad',idx:6},{dev:'pad',idx:2}],classicDevices:new Map(),padStateIdx:idx=>c.states[idx],states:{6:{index:6,mx:0,my:0,buttons:[]},2:{index:2,mx:0,my:0,buttons:[]}},padAtRest:pd=>!pd.buttons.some(Boolean)&&!pd.mx};vm.createContext(c);for(const name of ['gameplayPad','seatInput','cancelSwingInput','clearArenaInput'])vm.runInContext(fn(name),c);return c;}
test('gameplay buttons follow a logical player across browser reorder and replacement index',()=>{const c=inputFixture();c.CONTROLS.pads[0].atk=[10];c.CONTROLS.pads[1].atk=[11];c.states[6].buttons[10]=true;c.states[2].buttons[10]=true;assert.equal(c.seatInput(c.SEATS[0],1).atk,true);assert.equal(c.seatInput(c.SEATS[1],2).atk,false);c.SEATS[0].idx=9;c.states[9]={index:9,mx:0,my:0,buttons:[]};c.states[9].buttons[10]=true;assert.equal(c.seatInput(c.SEATS[0],1).atk,true);});
test('raw physical button latches cover remapped L3 held across Apply until complete release',()=>{const c=inputFixture();c.CONTROLS.pads[0].atk=[10];c.states[6].buttons[10]=true;c.blockedArenaPads.set(6,new Set(['release']));assert.equal(c.gameplayPad(c.states[6],1).atk,false);c.states[6].mx=1;assert.equal(c.gameplayPad(c.states[6],1).mx,0);c.states[6].buttons[10]=false;c.states[6].mx=0;c.gameplayPad(c.states[6],1);c.states[6].buttons[10]=true;assert.equal(c.gameplayPad(c.states[6],1).atk,true);});
test('clearing inputs blocks physically held keyboard keys even if Options cleared the key map',()=>{const c=inputFixture();c.keys.KeyQ=false;c.heldArenaKeys.add('KeyQ');c.clearArenaInput();assert.equal(c.blockedArenaKeys.has('KeyQ'),true);});
test('client uses local Player 1 controls while remote inputs retain host authority',()=>{const c=inputFixture();c.NET={role:'client',me:1,inputs:{},latch:{}};c.G={ents:[{human:1,netId:'host'},{human:3,netId:'guest'}]};c.mousePlayable=()=>true;c.rememberAim=(ent,out)=>out;c.classicPad=()=>c.states[6];c.touch={};c.joy={id:null};c.CONTROLS.pads[0].atk=[10];c.CONTROLS.pads[2].atk=[11];c.states[6].buttons[10]=true;vm.runInContext(source.slice(source.indexOf('function humanInput('),source.indexOf('/* ---------- bots')),c);assert.equal(c.humanInput(1).atk,true);c.NET.role='host';c.NET.inputs.remote=[1,0,1,0,1];assert.equal(c.humanInput(2,{netId:'remote'}).atk,true);assert.equal(c.humanInput(2,{netId:'remote'}).mx,1);});
test('dynamic prompt names include all current aliases and changes',()=>{const s=Controls.fresh();s.pads[1].atk=[11];s.keyboard.solo.atk=['KeyQ'];assert.match(Controls.describe(s.pads[1],true),/Swing: R3/);assert.match(Controls.describe(s.keyboard.solo),/Swing: Q/);assert.doesNotMatch(Controls.describe(s.keyboard.solo),/Swing: Space/);});
test('returning a selector to its original alias option restores the complete mapping and validation',()=>{const box={children:[],replaceChildren(){this.children=[];},appendChild(el){this.children.push(el);}},profile=Controls.fresh().keyboard.solo,c={CKControls:Controls,controlsDraft:{},controlProfile:()=>({pad:false,value:profile}),$:()=>box,document:{createElement(){return {children:[],setAttribute(){},dataset:{},appendChild(el){this.children.push(el);}};}},refreshControlValidation(){c.validations=(c.validations||0)+1;}};vm.createContext(c);vm.runInContext(fn('renderControlEditor'),c);c.renderControlEditor();const select=box.children.find(el=>el.children[0].dataset.action==='atk').children[0];select.value='KeyQ';select.onchange();assert.deepEqual(Array.from(profile.atk),['KeyQ']);select.value='aliases';select.onchange();assert.deepEqual(Array.from(profile.atk),['Space','KeyJ','KeyF']);assert.equal(c.validations,3);});

test('a quick tap on a touch button is kept until the next tick, even if it ends between two frames',()=>{
 for(const key of ['atk','dash','block']){
  const c=inputFixture(),heard={},el={addEventListener:(t,f)=>heard[t]=f};let playable=true;
  c.SEATS=null;c.NET={role:null};c.G={ents:[{human:1}]};c.mousePlayable=()=>playable;c.rememberAim=(ent,out)=>out;c.classicPad=()=>null;c.joy={id:null};c.audio=()=>{};c.el=el;
  vm.runInContext(source.slice(source.indexOf('function humanInput('),source.indexOf('/* ---------- bots'))+fn('hold')+`;hold(el,'${key}');`,c);
  heard.pointerdown({preventDefault(){}});heard.pointerup();
  assert.equal(c.humanInput(1)[key],true,key+' was tapped');
  c.arenaTaps.clear();assert.equal(!!c.humanInput(1)[key],false,'one tap is one press');
  heard.pointerdown({preventDefault(){}});c.arenaTaps.clear();assert.equal(c.humanInput(1)[key],true,'held stays held');heard.pointerup();
  playable=false;heard.pointerdown({preventDefault(){}});heard.pointerup();playable=true;assert.equal(!!c.humanInput(1)[key],false,'a paused tap is not saved up');
 }
});
// Swing stayed held when a thumb rolled off it, so the knight stood charging instead of blocking or dashing.
test('a thumb that rolls from one button to the next changes what the knight does',()=>{
 const c=inputFixture(),make=id=>({id,heard:{},lit:false,addEventListener(t,f){this.heard[t]=f;},closest(){return this;},classList:{add(){make.lit=id;},remove(){make.lit='';}}});
 const el={swing:make('bSwing'),dash:make('bDash'),block:make('bBlock')};let under=null;
 Object.assign(c,{SEATS:null,NET:{role:null},G:{ents:[{human:1}]},mousePlayable:()=>true,rememberAim:(ent,out)=>out,classicPad:()=>null,joy:{id:null},audio(){},el,document:{elementFromPoint:()=>under}});
 vm.runInContext(source.slice(source.indexOf('function humanInput('),source.indexOf('/* ---------- bots'))+fn('hold')+";hold(el.swing,'atk');hold(el.dash,'dash');hold(el.block,'block');",c);
 const doing=()=>{const i=c.humanInput(1);c.arenaTaps.clear();return ['atk','dash','block'].filter(k=>i[k]).join();},roll=to=>{under=to;el.swing.heard.pointermove({clientX:1,clientY:1});};
 roll(el.block);assert.equal(doing(),'','a finger that is not down does nothing');
 el.swing.heard.pointerdown({preventDefault(){}});assert.equal(doing(),'atk');roll(el.swing);assert.equal(doing(),'atk','a wobble keeps the charge');
 roll(el.block);assert.equal(doing(),'block');assert.equal(make.lit,'bBlock');roll(null);assert.equal(doing(),'block','between two buttons the last one still counts');
 roll(el.dash);assert.equal(doing(),'dash');roll(el.swing);assert.equal(doing(),'atk');roll(el.dash);el.swing.heard.pointerup();c.arenaTaps.clear();assert.equal(doing(),'','lifting lets go of all of them');assert.equal(make.lit,'');
});
test('an attack, dash or block edge survives a display poll until its own seat advances',()=>{
 const c=inputFixture(),previous={};
 const first=c.states[6],second=c.states[2];
 for(const [key,n] of [['atk',10],['dash',11],['block',2]]){
  c.CONTROLS.pads[0][key]=[n];
  first.buttons[n]=true;
  const poll=()=>Controls.samplePad(c.gameplayPad(first,1,true),1,c.arenaTaps,previous);
  poll();
  assert.equal(c.seatInput(c.SEATS[0],1)[key],true);
  c.arenaTaps.clear();
  poll();
  assert.equal(c.arenaTaps.size,0,'a held control gets no extra press');
  first.buttons[n]=false;poll();
  first.buttons[n]=true;poll();first.buttons[n]=false;poll();
  assert.equal(c.gameplayPad(first,1)[key],true);
  assert.equal(c.gameplayPad(first,2)[key],false);
  assert.equal(c.gameplayPad(second,1)[key],false);
  c.clearArenaInput();
  assert.equal(c.gameplayPad(first,1)[key],false);
 }
});
test('lost pads discard their actions without cancelling another pad or the keyboard',()=>{
 const taps=new Set(['ShiftLeft']);
 for(const index of [1,10])Controls.samplePad({index,dash:true},2,taps,{});
 Controls.dropPad(1,taps);
 assert.equal(!!Controls.withPadTaps({index:1},2,taps).dash,false);
 assert.equal(Controls.withPadTaps({index:10},2,taps).dash,true);
 assert.ok(taps.has('ShiftLeft'));
});

test('hall samples held buttons by controller index before dispatching fresh presses after focus returns',()=>{
 const held={a:true,mx:0,my:0},edges=[];
 const c={PADS:[{index:5}],padPrev:{},blockedArenaPads:new Map(),padState:i=>i===0?{...held}:null,
  padAtRest:p=>!p.a,pollPads(){},document:{hidden:false},arenaInputSuspended:true,primeAfterFocus:true,
  padEdges(){if(held.a&&!c.padPrev[5].a)edges.push('select');c.padPrev[5].a=held.a;}};
 vm.runInNewContext(source.slice(source.indexOf('function primeHallPads('),source.indexOf('function padEdges(')),c);
 c.sampleHallInput();assert.equal(c.primeAfterFocus,true);
 c.arenaInputSuspended=false;c.document.hidden=true;c.sampleHallInput();
 assert.equal(c.primeAfterFocus,true);
 c.document.hidden=false;c.sampleHallInput();c.sampleHallInput();
 assert.equal(c.primeAfterFocus,false);assert.deepEqual(edges,[]);
 assert.ok(c.blockedArenaPads.get(5).has('release'));
 held.a=false;c.sampleHallInput();held.a=true;c.sampleHallInput();
 assert.deepEqual(edges,['select']);
});

test('losing focus cancels local charge and the queued follow-up while a guest keeps control',()=>{
 const c=inputFixture();
 const active=()=>({atkWas:true,landingBlade:true,waitForTrigger:true,holdT:.62,charge:.36,atkBuf:.3,dashBuf:.1,swing:.14});
 const mine=active(),guest=active();c.G={ents:[mine,guest]};c.isMine=p=>p===mine;
 c.clearArenaInput();
 assert.deepEqual(guest,active());
 assert.deepEqual(mine,{atkWas:false,landingBlade:false,waitForTrigger:false,holdT:0,charge:0,atkBuf:0,dashBuf:0,bigBuf:0,bigGo:false,swing:.14});
});
