'use strict';
// Between Cup rounds every knight on the sofa votes and readies up with their own controls.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Cup=require('../game/cup.js'),Controls=require('../game/controls.js');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
const slice=(from,to)=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at));};
const line=name=>page.split('\n').find(l=>l.startsWith('function '+name+'('))||'';
function sofa(devs,{classic,net,controls=Controls.fresh(),extra=[]}={}){
 const players=devs.map((d,i)=>({key:net==='client'?'peer:me':'local:'+(i+1),name:'P'+(i+1),seat:i+1}));
 const CUP=Cup.create('c',[...players,...extra]);CUP.status='between';CUP.history=[{}];
 const focus={id:'body',dataset:{}},log=[];let now=5000;
 const button=id=>({dataset:id==='back'?{}:{cupFocus:id},focus(){c.document.activeElement=this;},id});
 const back=button('back'),first=button(players[0].key+'-vote-0'),readyButton=button(players[0].key+'-ready');
 const c={CUP,CKCup:Cup,CKControls:Controls,CONTROLS:controls,NET:{role:net||null,peer:{id:'me'}},SEATS:classic||net==='client'?null:devs,classicDevices:new Map(classic?devs.map((d,i)=>[i+1,d]).filter(x=>x[1]):[]),
  performance:{now:()=>now},visibleScreen:()=>({id:'cupResults'}),missingDevices:()=>[],renderDeviceRecovery(){},showCup(){},broadcast(){},runCupRound(){log.push('round '+(c.CUP.round+1));},
  localSeatNumbers:()=>devs.map((_,i)=>i+1),$:id=>id==='deviceRecovery'?{hidden:true}:{contains:el=>el!==focus,hidden:false},
  document:{activeElement:first,querySelector:q=>q.includes('data-back')?back:readyButton}};
 if(net==='client')c.NET.conn={open:true,send:m=>log.push(m)};
 vm.createContext(c);
 vm.runInContext(slice('const cupLocalKeys=','\n')+'\n'+line('keyboardProfile')+'\n'+line('cupReady')+'\n'+line('nextCupRound')+'\nfunction syncCup(){showCup();}\n'+slice('// Everyone votes and readies up','function restoreCupRules(){'),c);
 return {c,CUP,log,back,first,readyButton,wait:ms=>now+=ms,
  key:(code,repeat=false)=>vm.runInContext('cupVoting()&&cupType('+JSON.stringify({code,repeat})+')',c),
  pad:(i,e)=>vm.runInContext('cupVoting()&&cupPad('+i+','+JSON.stringify(e)+')',c),
  vote:n=>CUP.votes['local:'+n]||0,ready:n=>!!CUP.ready['local:'+n]};
}
test('two people at one keyboard each vote and ready up with their own keys',()=>{
 for(const s of [sofa([{dev:'kb1'},{dev:'kb2'}]),sofa([null,null],{classic:true})]){
  assert.equal(s.key('KeyD'),true);assert.deepEqual([s.vote(1),s.vote(2)],[1,0]);
  s.key('ArrowRight');assert.deepEqual([s.vote(1),s.vote(2)],[1,1]);
  s.key('KeyA');assert.deepEqual([s.vote(1),s.vote(2)],[0,1]);
  s.key('KeyJ');assert.deepEqual([s.ready(1),s.ready(2)],[false,true]);
  s.key('KeyJ');assert.deepEqual([s.ready(1),s.ready(2),s.log.length],[false,true,0],'a second press keeps Ready');
  s.key('KeyF');assert.deepEqual([s.ready(1),s.ready(2),s.log.length],[true,true,0]);
  s.key('KeyF');assert.equal(s.log.length,0,'a double press cannot skip the last look');
  s.wait(600);s.key('KeyJ');assert.deepEqual(s.log,['round 2']);
 }
});
test('changing a vote takes Ready back, and a held key acts once',()=>{
 const s=sofa([{dev:'kb1'},{dev:'kb2'}]);s.key('KeyF');s.key('KeyD',true);assert.deepEqual([s.vote(1),s.ready(1)],[0,true]);
 s.key('KeyD');assert.deepEqual([s.vote(1),s.ready(1)],[1,false]);
});
test('each pad speaks for its own knight, even in the same frame',()=>{
 const s=sofa([{dev:'pad',idx:3},{dev:'pad',idx:0},{dev:'kb1'}]);
 s.pad(3,{right:true});s.pad(0,{a:true});assert.deepEqual([s.vote(1),s.ready(1),s.ready(2)],[1,false,true]);
 s.pad(0,{back:true});assert.equal(s.ready(2),false,'B takes Ready back');
 s.pad(3,{pause:true});assert.equal(s.ready(1),true,'Start is Ready too');
 assert.equal(s.pad(1,{a:true}),false,'a pad with no seat leaves the votes alone');
 s.key('KeyF');s.pad(0,{a:true});s.wait(600);s.pad(0,{a:true});assert.deepEqual(s.log,['round 2']);
});
test('two pads pressed in one frame both count through the real pad reader',()=>{
 const s=sofa([{dev:'pad',idx:0},{dev:'pad',idx:1}]),rest={up:false,down:false,left:false,right:false,a:false,back:false,pause:false,shout:false},state=[{...rest},{...rest}],stray=[];
 Object.assign(s.c,{G:{demo:false,over:true},paused:false,PADS:[{index:0},{index:1}],padPrev:{},padState:i=>state[i],padAtRest:()=>true,partyOpen:()=>false,recoveryPad:()=>false,lossBusy:()=>false,aloneHere:()=>false,stillSwinging:()=>false,menuNav:()=>stray.push('nav'),menuActivate:()=>stray.push('press'),menuBack:()=>stray.push('back')});
 s.c.$=id=>id==='cupResults'?{contains:()=>true,hidden:false}:{hidden:true};
 vm.runInContext(slice('let lateSaid=0;','// One press that ends it')+slice('function padEdges(){',"addEventListener('gamepaddisconnected'"),s.c);
 s.c.padEdges();state[0].right=state[1].a=true;s.c.padEdges();s.c.padEdges();
 assert.deepEqual([s.vote(1),s.vote(2),s.ready(1),s.ready(2)],[1,0,false,true]);assert.deepEqual(stray,[]);
});
test('one pad on Leave Cup cannot make a friend leave by pressing A',()=>{
 const s=sofa([{dev:'pad',idx:0},{dev:'pad',idx:1}]);
 assert.equal(s.pad(0,{back:true}),true);assert.equal(s.c.document.activeElement,s.back);
 assert.equal(s.pad(1,{a:true}),true);assert.equal(s.ready(2),true);
 assert.equal(s.pad(0,{a:true}),false,'the pad that went there may press it');
 assert.equal(s.pad(0,{back:true}),true);assert.equal(s.c.document.activeElement,s.readyButton);
});
test('arrows and Space still work the menu for one person, and away from the votes',()=>{
 const one=sofa([{dev:'kb1'}]);assert.equal(one.key('ArrowRight'),false);assert.equal(one.key('Space'),false);
 one.key('KeyD');one.key('KeyF');assert.deepEqual([one.vote(1),one.ready(1)],[1,true]);
 const two=sofa([{dev:'kb1'},{dev:'kb2'}]);two.c.document.activeElement=two.back;
 assert.equal(two.key('ArrowLeft'),false);assert.equal(two.vote(2),0);
 assert.equal(two.key('KeyJ'),true);assert.equal(two.ready(2),true,'a swing never presses Leave Cup');
 for(const code of ['Enter','ArrowDown','Tab'])assert.equal(two.key(code),false);
});
test('a touch seat has no keys, changed keys are respected, and every row shows its own',()=>{
 const controls=Controls.fresh();controls.keyboard.kb1.left=['KeyZ'];controls.keyboard.kb1.atk=['KeyQ'];
 const s=sofa([{dev:'touch'},{dev:'kb1'},{dev:'pad',idx:2}],{controls}),show=k=>{const r=vm.runInContext('cupKeysFor("local:'+k+'")',s.c);return r&&[...r];};
 assert.equal(show(1),null);assert.deepEqual(show(2),['Z','D','Q']);assert.deepEqual(show(3),['◀','▶','A']);
 s.key('KeyQ');s.key('KeyF');assert.deepEqual([s.ready(1),s.ready(2)],[false,true]);
 const pair=sofa([{dev:'kb1'},{dev:'kb2'}]);assert.deepEqual([...vm.runInContext('cupKeysFor("local:2")',pair.c)],['◀','▶','J']);
});
test('an online guest sends the same vote message as before',()=>{
 const s=sofa([null],{net:'client',extra:[{key:'local:1',name:'Host',seat:1}]});
 s.key('KeyD');s.key('KeyF');assert.deepEqual(s.log.map(m=>({...m})),[{t:'cup-ready',cupId:'c',round:0,choice:1,ready:false},{t:'cup-ready',cupId:'c',round:0,choice:0,ready:true}]);
});
test('the last swing of a round is not a vote for the next one',()=>{
 const show=slice('function showCup(){','\n $(\'end\')');assert.match(show,/if\(\$\('cupResults'\)\.hidden\)\{cupRover=null;cupCalm=performance\.now\(\)\+1200;cupHeat\.clear\(\);\}/);
 const s=sofa([{dev:'kb1'},{dev:'pad',idx:0}]);vm.runInContext('cupCalm=performance.now()+1200',s.c);
 s.key('KeyF');assert.equal(s.pad(0,{back:true}),true);assert.notEqual(s.c.document.activeElement,s.back);assert.equal(s.ready(1),false);
 s.wait(1300);s.key('KeyF');assert.equal(s.ready(1),true);
});
