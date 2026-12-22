'use strict';
// On a phone the next thing to reach is never lost under a thumb, and the story panel never hides it.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Ribbon=require('../game/match-ribbon.js'),C=require('../game/campaign.js');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at)+to.length);};
const W=1280,H=800;
// Button centres and radii from game/thumb-pad.css.
const buttons=(w,h)=>[[w-61,h-67,47],[w-152,h-46,34],[w-137,h-125,33],[w-53,h-150,31],[80,h-82,66]];
function view({w=844,h=390,input='touch',mode='race',me={x:640,y:440},extra={}}){
 const fitS=Math.min(w/W,h/H),hudS=Math.min(w/1280,h/560),arrows=[];let turn;
 const c={W,H,stW:w,stH:h,fitS,fitX:0,fitY:0,scale:fitS,offX:0,offY:0,CAM_S:.8,INPUT:input,cam:{},practice:null,ADVENTURE:null,NET:{role:null},SET:{shake:true},SEATS:null,touchWanted:true,touchSeat:()=>1,
  isMine:e=>e===me,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),CKMatchRibbon:Ribbon,HUD_H:h/hudS,hudS,hudX:(w-1280*hudS)/2,hudY:0,
  ctx:{save(){},restore(){},translate(x,y){turn=[x,y]},rotate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){arrows.push([c.hudX+turn[0]*hudS,c.hudY+turn[1]*hudS])}},
  G:{ents:[me],mode,clock:9,roundId:'r',cps:[{x:540,y:140},{x:1220,y:420},{x:540,y:740},{x:60,y:420}],...extra}};
 Object.assign(me,{laps:0,cp:me.cp||0,dead:false});vm.createContext(c);
 vm.runInContext('const BIG_TEXT=1.2;'+cut('let noticeHalf=',';\n')+cut('function underNotice(','}\n')+cut('function noticeTop(')+cut('function thumbsOn(){','}\n')+cut('const THUMBS=',';\n')+cut('function underThumb(','}\n')+cut('function nextGoal(','}\n')+cut('function soleRival(','}\n')+cut('function leanView(')+cut('function edgeGuide(')+cut('function updateCamera(){'),c);
 return {c,arrows,settle(){for(let i=0;i<60;i++){c.G.clock+=.1;vm.runInContext('updateCamera()',c)}arrows.length=0;},
  at:o=>[c.offX+c.scale*o.x,c.offY+c.scale*o.y]};
}
const under=([x,y],w,h,room=0)=>buttons(w,h).some(([bx,by,r])=>Math.hypot(x-bx,y-by)<r+room);
test('every race gate is in the clear or has a pointer to it, wherever you stand',()=>{
 for(const [w,h] of [[844,390],[667,375],[932,430]]){
  let shown=0,pointed=0;
  for(let cp=0;cp<4;cp++)for(let x=60;x<=1220;x+=145)for(let y=150;y<=740;y+=118){
   const me={x,y,cp},v=view({w,h,me}),gate=v.c.G.cps[cp];v.settle();
   vm.runInContext('edgeGuide(nextGoal(G.ents[0]))',v.c);
   const g=v.at(gate),p=v.at({x,y:y-24}),name=[w,h,'gate',cp+1,'from',x,y].join(' ');
   assert.ok(!under(p,w,h,4)&&p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h,'you are covered: '+name);
   const out=g[0]<0||g[0]>w||g[1]<40||g[1]>h,lost=out||under(g,w,h);
   if(lost){pointed++;assert.equal(v.arrows.length,1,'no pointer: '+name);assert.ok(!under(v.arrows[0],w,h),'pointer covered: '+name);}else shown++;
   if(Math.hypot((x-gate.x)*.8,(y-gate.y)*.8)<w*.27)assert.equal(lost,false,'a near gate must be shown: '+name);
  }
  assert.ok(shown>pointed*.6,w+': '+shown+' shown, '+pointed+' pointed');
 }
});
test('the pointer to the first gate keeps clear of the RACE! notice, at both text sizes',()=>{
 let below=0;
 for(const text of ['normal','large'])for(const [w,h] of [[844,390],[667,375],[1280,720]])for(let cp=0;cp<4;cp++)for(let x=60;x<=1220;x+=145)for(let y=150;y<=740;y+=118){
  const me={x,y,cp},v=view({w,h,me,input:w>1000?'kbm':'touch',extra:{banner:{title:'RACE!'}}});v.c.SET.text=text;if(w>1000){v.c.HUD_H=800;v.c.hudS=Math.min(w/1280,h/800);v.c.hudX=(w-1280*v.c.hudS)/2;}v.settle();
  vm.runInContext('edgeGuide(nextGoal(G.ents[0]))',v.c);
  const k=text==='large'?1.2:1,hud=([a,b])=>[(a-v.c.hudX)/v.c.hudS,(b-v.c.hudY)/v.c.hudS],behind=([a,b],room)=>Math.abs(a-640)<345*k+room&&b>81-room&&b<81+60*k+room;
  const gate=hud(v.at(v.c.G.cps[cp])),name=[text,w,h,'gate',cp+1,'from',x,y].join(' ');
  if(behind(gate,0))assert.equal(v.arrows.length,1,'the gate itself is behind it: '+name);
  if(v.arrows.length){const at=hud(v.arrows[0]);assert.ok(!behind(at,14),'pointer behind the notice: '+name);if(Math.abs(at[0]-640)<345&&at[1]<260)below++;}
 }
 assert.ok(below>20,'some sit just under it: '+below);
});
test('the RACE! notice hangs under the gate you are running to, and never drops on top of you',()=>{
 let moved=0,start=0;const cps=[{x:640,y:140},{x:1220,y:420},{x:640,y:740},{x:60,y:420}];
 for(const text of ['normal','large'])for(const [w,h] of [[844,390],[667,375],[1280,720]])for(let cp=0;cp<4;cp++)for(let x=60;x<=1220;x+=58)for(let y=150;y<=740;y+=59){
  const me={x,y,cp},v=view({w,h,me,input:w>1000?'kbm':'touch',extra:{cps,banner:{title:'RACE!'}}});v.c.SET.text=text;if(w>1000){v.c.HUD_H=800;v.c.hudS=Math.min(w/1280,h/800);v.c.hudX=(w-1280*v.c.hudS)/2;}v.settle();
  const at=vm.runInContext('noticeHalf=190;noticeTop()',v.c),k=text==='large'?1.2:1,s=v.c.scale/v.c.hudS,name=[text,w,h,'gate',cp+1,'from',x,y].join(' ');
  const over=(p,up,down,half,top)=>{const [a,b]=v.at(p),X=(a-v.c.hudX)/v.c.hudS,Y=(b-v.c.hudY)/v.c.hudS;return Math.abs(X-640)<190*k+half*s&&Y+down*s>top&&Y-up*s<top+60*k;};
  const gate=t=>over(cps[cp],80,38,64,t),you=t=>over(me,72,16,28,t);
  if(at!==81){moved++;assert.ok(!gate(at),'still over the gate: '+name);assert.ok(!you(at),'dropped on you: '+name);}
  else if(gate(81))assert.ok(Math.hypot(x-cps[cp].x,y-cps[cp].y)<330,'over the gate, and you are nowhere near it: '+name);
  if(cp===0&&x<330){start++;assert.ok(!gate(at),'the first gate is hidden at the start: '+name);}
 }
 assert.ok(moved>300&&start>300,moved+' moved, '+start+' starts');
 const v=view({mode:'ffa'});assert.equal(vm.runInContext('noticeTop()',v.c),81,'other games keep it at the top');
});
// The real drawHUD, frame by frame, stopped after its first lines by the practice card. Runs straight at gate 1 while RACE! is up.
test('RACE! is placed again on every frame, and goes when you run up to the gate instead of sliding back over it',()=>{
 const cps=[{x:640,y:140},{x:1220,y:420},{x:640,y:740},{x:60,y:420}];let hung=0,left=0;
 for(const text of ['normal','large'])for(const [w,h] of [[844,390],[667,375],[568,320]])for(const [x,y] of [[134,315],[163,476],[195,175],[337,448],[376,455],[244,486],[306,531],[300,146]]){
  const banner={title:'RACE!',key:'match:start',max:2,t:2},me={x,y,cp:0},v=view({w,h,me,extra:{cps,banner,practice:true}}),name=[text,w,'from',x,y].join(' ');
  Object.assign(v.c,{plaque(){},otext(){},CREAM:'',G:Object.assign(v.c.G,{roundId:name})});v.c.SET.text=text;v.settle();vm.runInContext(cut('function placeNotice(')+cut('function drawHUD(){')+'noticeHalf=190',v.c);
  const k=text==='large'?1.2:1,over=(p,up,down,half,at)=>{const [a,b]=v.at(p),s=v.c.scale/v.c.hudS,X=(a-v.c.hudX)/v.c.hudS,Y=(b-v.c.hudY)/v.c.hudS;return Math.abs(X-640)<190*k+half*s?Math.min(Y+down*s-at,at+60*k-(Y-up*s)):0;};
  let gate=0,you=0,gone=false,at=81,low=false;
  for(let i=0;i<115;i++){
   const far=Math.hypot(640-me.x,140-me.y),step=Math.min(far,3.6);if(far>1){me.x+=(640-me.x)/far*step;me.y+=(140-me.y)/far*step;}if(far<40)me.cp=1;
   v.c.G.clock+=1/60;banner.t-=1/60;const show=vm.runInContext('updateCamera();drawHUD();noticeShow',v.c);at=vm.runInContext('noticeAt',v.c);
   if(at>95)low=true;if(gone)assert.ok(show<=gone,'it comes back: '+name);if(show<1){gone=show;left++;}
   if(low)assert.ok(at>85||show<1,'it slides back up: '+name);
   // The words get two thirds of a second before they mind you.
   if(show>.35){if(i>18)gate+=over(cps[0],72,34,60,at)>6;if(i>40)you+=over(me,66,14,24,at)>6;}
  }
  if(low)hung++;assert.ok(gate<=20,`over gate 1 for ${gate} frames: ${name}`);assert.ok(you<=10,`over you for ${you} frames: ${name}`);
 }
 assert.ok(hung>10&&left>100,hung+' hung under the gate, '+left+' frames on the way out');
});
test('the next notice is seen whole, in the same match and in the next one, and other games are not touched',()=>{
 const v=view({me:{x:640,y:170},extra:{roundId:'a',cps:[{x:640,y:140}]}}),show=b=>{v.c.G.banner=b;return vm.runInContext('placeNotice();[noticeAt,noticeShow]',v.c);};vm.runInContext(cut('function placeNotice('),v.c);v.settle();
 const key='match:start',run=(title,first,key='match:start')=>{let r;for(let t=first;t<1.4;t+=.05)r=show({title,key,max:2,t:2-t});return r;};
 assert.equal(run('RACE!',.09)[1],0,'read, and you stand at the gate');assert.equal(show({title:'LAP 2',key:'race:lap:1',max:2,t:1.91})[1],1);
 run('RACE!',.09);assert.equal(show({title:'RACE!',key,max:2,t:1.92})[1],1,'the same words again');
 assert.deepEqual([...run('METEOR SHOWER',.09,'meteors')],[81,1],'a warning is never taken away early');
 run('RACE!',.09);v.c.G.roundId='b';assert.equal(show({title:'RACE!',key,max:2,t:.7})[1],1,'a new match');
 v.c.G.mode='ffa';assert.deepEqual([...run('FIGHT!',.09)],[81,1]);
 // And how much of it is left is how much of it is drawn.
 const drawn=n=>{let alpha=0;const ctx=new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:90}):()=>{},set:(o,k,x)=>{if(k==='globalAlpha')alpha=x;return true;}});
  return new Function('ctx','noticeShow','b','const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lgrad=()=>0,enlarge=()=>1,hudPx=n=>n,NUN="",CREAM="";let noticeAt=81,noticeHalf=0;'+cut('function drawNotice(')+'drawNotice(b)')(ctx,n,{title:'RACE!',sub:'',t:1,max:2}),alpha;};
 assert.deepEqual([1,.4,0].map(drawn),[1,.4,0]);
});
test('the view never drifts for a mouse, a keyboard, or a goal already in the clear',()=>{
 for(const input of ['kbm','pad']){const me={x:900,y:170,cp:1},v=view({input,me});v.settle();assert.deepEqual({...v.c.cam.lean},{x:0,y:0});}
 const me={x:640,y:200,cp:0},v=view({me});v.settle();assert.deepEqual({...v.c.cam.lean},{x:0,y:0});
 const alone=view({mode:'ffa',me:{x:900,y:170}});alone.settle();assert.deepEqual({...alone.c.cam.lean},{x:0,y:0});
});
test('you are never left standing under a button, with or without a goal, on a phone or a tablet',()=>{
 for(const [w,h] of [[844,390],[667,375],[1148,804]])for(const mode of ['ffa','race'])for(let x=60;x<=1220;x+=58)for(let y=150;y<=740;y+=59){
  const v=view({w,h,mode,me:{x,y}});vm.runInContext('updateCamera()',v.c);assert.ok(!under(v.at({x,y:y-18}),w,h,2),[mode,w,'covered in the first frame at',x,y].join(' '));
  v.settle();assert.ok(!under(v.at({x,y:y-18}),w,h,2),[mode,w,'covered at',x,y].join(' '));
 }
});
test('one against one, the rival is never under a button while they are near enough to show',()=>{
 for(const [w,h] of [[844,390],[667,375],[740,360]]){
  let near=0;
  for(let x=140;x<=1140;x+=125)for(let y=170;y<=730;y+=112)for(const [dx,dy] of [[90,0],[-90,0],[170,60],[-170,60],[0,90],[230,0],[-230,0]]){
   const me={x,y},foe={x:x+dx,y:y+dy};if(foe.x<50||foe.x>W-50||foe.y>H-50)continue;
   const v=view({w,h,mode:'lks',me,extra:{ents:[me,foe]}}),name=[w,'you',x,y,'rival',foe.x,foe.y].join(' ');near++;
   vm.runInContext('updateCamera()',v.c);assert.ok(!under(v.at({x:foe.x,y:foe.y-18}),w,h,2),'covered at the start: '+name);
   v.settle();assert.ok(!under(v.at({x:foe.x,y:foe.y-18}),w,h,2),'covered: '+name);assert.ok(!under(v.at({x,y:y-18}),w,h,2),'you are covered: '+name);
  }
  assert.ok(near>200);
 }
});
test('a crowd, or a rival who is down, never pulls the view about',()=>{
 const run=ents=>{const me=ents[0],v=view({mode:'ffa',me,extra:{ents}});v.settle();return {...v.c.cam.lean};},me=()=>({x:640,y:300});
 assert.notDeepEqual(run([me(),{x:900,y:460}]),{x:0,y:0},'this rival does need the view to move');
 assert.deepEqual(run([me(),{x:900,y:460,dead:true}]),{x:0,y:0});assert.deepEqual(run([me(),{x:900,y:460},{x:200,y:200}]),{x:0,y:0});
});
test('the view slides, it never jumps, when the next gate changes',()=>{
 const me={x:700,y:180,cp:0},v=view({me});v.settle();me.cp=1;let last=v.at(me),most=0;
 for(let i=0;i<120;i++){v.c.G.clock+=1/60;vm.runInContext('updateCamera()',v.c);const now=v.at(me);most=Math.max(most,Math.hypot(now[0]-last[0],now[1]-last[1]));last=now;}
 assert.ok(most>0&&most<20,'moved '+most+' in one frame');
});
test('each story chapter names the thing to reach next',()=>{
 const c=C.create({storage:null}),at=o=>o&&[o.x,o.y];assert.equal(c.goal?.()??null,null);
 const run=(id,o)=>{const player={x:100,y:400,human:1,fx:{},...o.player};return {node:{id},player,status:'playing',warnings:[],g:{ents:[player,...(o.foes||[])]},...o,player};};
 const goal=r=>{const code=fs.readFileSync(path.join(__dirname,'..','game','campaign.js'),'utf8').replaceAll('\r','');const from=code.indexOf('  function goal(){'),body=from<0?'function goal(){return null}':code.slice(from,code.indexOf('\n  }\n',from)+4);
  return at(Function('run','distance','living','pipCaught',body+';return goal()')(r,(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),e=>e&&!e.dead,{x:1170,y:496}));};
 assert.deepEqual(goal(run('banquet',{phase:0,cage:{x:740,y:420}})),[740,420]);
 assert.deepEqual(goal(run('banquet',{phase:1,zone:{x:1100,y:420},staff:[{x:560,y:350,rescued:true},{x:540,y:420},{x:300,y:490,following:true}]})),[540,420]);
 assert.deepEqual(goal(run('banquet',{phase:3})),[1170,496]);
 assert.deepEqual(goal(run('puddings',{warnings:[{x:410,y:440,t:1.2,actor:1},{x:640,y:440,t:.4,actor:2}]})),[640,440],'the pudding about to go first');
 assert.deepEqual(goal(run('puddings',{foes:[{x:900,y:400},{x:300,y:400},{x:120,y:400,dead:true}]})),[300,400]);
 assert.deepEqual(goal(run('bridge',{route:1,gates:[{x:440,y:440},{x:760,y:440}]})),[760,440]);
 assert.deepEqual(goal(run('steve',{egg:{x:380,y:420},cage:{x:380,y:420},gates:[{x:580,y:300}],route:0})),[380,420]);
 assert.deepEqual(goal(run('steve',{player:{fx:{steve:9}},gates:[{x:580,y:300}],route:0})),[580,300]);
 assert.deepEqual(goal(run('rind',{phase:3,finale:{jammed:true,jam:{x:980,y:500},winch:{x:970,y:600}}})),[980,500]);
 assert.deepEqual(goal(run('rind',{phase:3,finale:{jammed:false,jam:{x:980,y:500},winch:{x:970,y:600}}})),[970,600]);
 assert.equal(goal(run('rind',{status:'won',phase:3})),null);
});
test('a story label moves out from under the thumbs',()=>{
 const pip={x:1170,y:496,r:46},hidden=(x,y,w)=>x+w>1000&&y>520;
 const open=C.cuePosition(pip,60,[],null),clear=C.cuePosition(pip,60,[],null,null,hidden);
 assert.ok(hidden(open.x,open.y,60),'this spot was used before');assert.ok(!hidden(clear.x,clear.y,60));
});
test('a story label moves out from under the words at the top, and back when they go',()=>{
 const hud={hidden:false,dataset:{},textContent:'Swing at the cage',toggleAttribute(){},getBoundingClientRect:()=>({left:162,right:433,top:14,bottom:65})};
 const c={G:{ents:[],bubbles:[],clock:0},isMine:()=>false,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),ADVENTURE:{campaign:{run:{staff:[],stands:[]}}},$:()=>hud,cv:{getBoundingClientRect:()=>({left:16,top:8})},offX:-90,offY:-200,scale:.8,underThumb:()=>false};
 vm.createContext(c);vm.runInContext(page.split('\n').find(l=>l.startsWith('let panelLook='))+cut('function fadeStoryPanel(')+cut('function labelCovered('),c);
 const look=()=>{for(let i=0;i<6;i++)c.fadeStoryPanel(null);return C.cuePosition({x:380,y:350,r:36},85,[],null,null,c.labelCovered);};
 hud.hidden=true;const open=look();
 // Put the words exactly where the label likes to be.
 const x=16-90+.8*open.x,y=8-200+.8*open.y;hud.getBoundingClientRect=()=>({left:x-90,right:x+90,top:y-20,bottom:y+20});hud.hidden=false;
 const moved=look();assert.notDeepEqual(moved,open);assert.ok(Math.abs(moved.x-open.x)>85||Math.abs(moved.y-open.y)>35,JSON.stringify([open,moved]));
 hud.hidden=true;assert.deepEqual(look(),open);
});
test('the story panel turns clear while a raider, a pudding, a speaker or the next goal is behind it',()=>{
 const flags={},hud={hidden:false,dataset:{},textContent:'',toggleAttribute:(k,on)=>flags[k]=on,getBoundingClientRect:()=>({left:200,right:640,top:5,bottom:48})};
 const c={G:{ents:[],bubbles:[],clock:0},isMine:e=>!!e.human,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),ADVENTURE:{campaign:{run:{staff:[],stands:[]}}},$:()=>hud,cv:{getBoundingClientRect:()=>({left:0,top:0})},offX:0,offY:0,scale:.8};
 vm.createContext(c);vm.runInContext(page.split('\n').find(l=>l.startsWith('let panelLook='))+cut('function fadeStoryPanel('),c);
 const look=goal=>{for(let i=0;i<6;i++){c.G.clock+=1/60;c.fadeStoryPanel(goal);}return flags['data-behind'];};
 const run=c.ADVENTURE.campaign.run,high={x:500,y:90},low={x:500,y:400},aside={x:900,y:90};
 assert.equal(look(null),false);
 c.G.ents=[low,aside];assert.equal(look(low),false);
 c.G.ents=[high];assert.equal(look(null),true);c.G.ents=[{...high,dead:true}];assert.equal(look(null),false);
 run.stands=[{...high,hp:3}];assert.equal(look(null),true);run.stands=[{...high,hp:0}];assert.equal(look(null),false);
 run.staff=[{x:500,y:170,waiting:true}];assert.equal(look(null),true,'a cook calling out');run.staff=[{x:500,y:170}];assert.equal(look(null),false);
 assert.equal(look(high),true);
 // Something new to say: solid until there has been time to read it, however crowded it is up there.
 const solid=()=>{let t=0;while(!look(high)&&t<9)t+=.1;return t;};
 c.G.ents=[high];hud.dataset.heading='HOLD THE PANTRY';hud.dataset.note='Two more guards! Bonk them and stand in the gold markers for six seconds.';
 let t=solid();assert.ok(t>3&&t<=4.2,'a long line stays '+t.toFixed(1)+' seconds');assert.equal(look(null),true,'then you can see through it again');
 hud.dataset.heading='BONK!';delete hud.dataset.note;t=solid();assert.ok(t>.9&&t<2,'a short one '+t.toFixed(1));
 delete hud.dataset.heading;hud.textContent='Cooks home 0 of 3';assert.ok(solid()>1);hud.textContent='Cooks home 1 of 3';assert.equal(look(null),true,'a count going up is not news');
 // Rind's opening words were see-through on the smallest phone, because your knight starts behind them.
 const mine=[{...high,human:1}];hud.textContent='Get the cooks to the pantry';c.G.ents=mine;t=solid();assert.ok(t>1.5&&t<3,'new words are solid even over your own knight '+t.toFixed(1));
 assert.equal(look(null),true,'then they give way');hud.textContent='Cooks home 1 of 3';assert.equal(look(null),true,'words you have read never cover your own knight');
 c.G.ents=[high];assert.equal(look(null),false,'and they wait for you to step out');
 c.G.clock=0;t=solid();assert.ok(t>1&&t<3,'a restart does not leave it stuck solid');
 c.G={ents:mine,bubbles:[],clock:0};t=solid();assert.ok(t>.9&&t<3,'a new round is new again '+t.toFixed(1));
});
test('on a phone the story panel is one strip beside the clock and drops the count for news',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'..','game','campaign-ui.js'),'utf8');
 assert.match(ui,/@media not all and \(min-width:760px\) and \(min-height:456px\)\{\s*#campaignHUD:not\(\[data-quiet=true\]\):not\(\[data-duel=true\]\)\{top:max\(5px/);
 // The smallest phone used to drop the strip onto the knight. Only an upright window needs that.
 assert.match(ui,/@media\(max-width:600px\) and \(orientation:portrait\)\{#campaignHUD:not\(\[data-quiet=true\]\):not\(\[data-duel=true\]\)\{top:44px/);
 assert.match(ui,/#campaignHUD\[data-heading\] \.story-count\{display:none\}/);assert.match(ui,/el\('span',text,'story-count'\)/);
 assert.match(ui,/#campaignHUD\[data-behind\]:not\(\[data-quiet=true\]\)\{opacity:\.24\}/);
 assert.doesNotMatch(page,/crossingOpponent\(\)\?99:640/);
});
