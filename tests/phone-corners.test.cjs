'use strict';
// On a phone nothing may sit on top of your own knight: not the thumb buttons, whatever the
// view is doing, and not the knockout news at the top right.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),Ribbon=require('../game/match-ribbon.js');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at)+to.length);};
const line=start=>page.split('\n').find(l=>l.startsWith(start))||'';
const W=1280,H=800,PHONES=[[844,390],[667,375],[568,320]];
// Button centres and radii from game/thumb-pad.css.
const buttons=(w,h)=>[[w-61,h-67,47],[w-152,h-46,34],[w-137,h-125,33],[w-53,h-150,31],[80,h-82,30]];
function view({w,h,me,text='normal',SET={},extra={}}){
 const stW=w-32,stH=h-16,fitS=Math.min(stW/W,stH/H),hudS=Math.min(stW/1280,stH/560),news=[];let font=16;
 const c={W,H,stW,stH,fitS,fitX:(stW-W*fitS)/2,fitY:(stH-H*fitS)/2,scale:fitS,offX:0,offY:0,CAM_S:.8,INPUT:'touch',cam:{},practice:null,ADVENTURE:null,NET:{role:null},SEATS:null,touchWanted:true,touchSeat:()=>1,
  SET:{shake:1,text,...SET},isMine:e=>e===me,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),CKMatchRibbon:Ribbon,HUD_H:stH/hudS,hudS,hudX:(stW-1280*hudS)/2,hudY:0,headTop:e=>e.y-74,hudPx:n=>Math.max(18,n),NUN:'x',CUST:'',CREAM:'',bottomBars:()=>0,keysShown:()=>false,
  rr:(k,x,y,rw,rh)=>news.push({left:x,right:x+rw,top:y,bottom:y+rh}),ctx:{save(){},restore(){},fill(){},fillText(){},measureText:s=>({width:String(s).length*9.6})},
  G:{ents:[me],mode:'ffa',clock:9,roundId:'r',feed:[],...extra}};
 Object.assign(me,{laps:0,cp:0,dead:false,human:1});c.sided??=()=>false;c.markFoot??=()=>0;vm.createContext(c);
 const at=page.indexOf(' if(!G.campaign&&G.feed.length){');
 vm.runInContext(cut('function thumbsOn(){','}\n')+cut('const THUMBS=',';\n')+cut('function underThumb(','}\n')+cut('function nextGoal(','}\n')+cut('function soleRival(','}\n')+cut('function leanView(')+cut('function updateCamera(){')+line('let ownTags=')+'\n'+cut('function underWords(')+cut('function ownBox(')+
  'function newsNow(){const W=1280,H=HUD_H;'+page.slice(at,page.indexOf('\n drawCards();',at))+'}',c);
 return {c,news,run(n=60,dt=.1){for(let i=0;i<n;i++){c.G.clock+=dt;vm.runInContext('updateCamera()',c);}},draw(){news.length=0;vm.runInContext('newsNow()',c);return news;},
  at:(x,y)=>[c.offX+c.scale*x,c.offY+c.scale*y],hud:(x,y)=>[(c.offX+c.scale*x-c.hudX)/hudS,(c.offY+c.scale*y-c.hudY)/hudS]};
}
const covered=([x,y],w,h,room)=>buttons(w-32,h-16).some(([bx,by,r])=>Math.hypot(x-bx,y-by)<r+room);

test('no button covers your knight with the shake off, with the whole arena always shown, or in Horde',()=>{
 for(const [w,h] of PHONES)for(const [name,o] of [['no shake',{SET:{shake:0}}],['whole arena',{SET:{whole:true}}],['Horde',{extra:{horde:{}}}]].slice(0,w===844?3:1))for(let x=60;x<=1220;x+=116)for(let y=150;y<=740;y+=118){
  const v=view({w,h,me:{x,y},...o}),where=[name,w,'at',x,y].join(' ');v.run(1);
  for(const part of ['first frame','settled']){for(const up of [0,40])for(const side of [-12,12])assert.ok(!covered(v.at(x+side,y-up),w,h,1),part+', covered: '+where);v.run();}
  const [px,py]=v.at(x,y);assert.ok(px>8&&px<w-40&&py>40&&py<h-16,'still on the screen: '+where);
 }
});
test('with the shake off the view only moves when it has to, and it slides',()=>{
 const me={x:640,y:300},v=view({w:844,h:390,me,SET:{shake:0}});v.run(5);const still=[v.c.offX,v.c.offY];
 for(const [x,y] of [[300,300],[640,700],[900,200],[1200,200]]){Object.assign(me,{x,y});v.run(20);assert.deepEqual([v.c.offX,v.c.offY].map(Math.round),still.map(Math.round),'moved at '+x+','+y);}
 Object.assign(me,{x:1220,y:600});let most=0,last=v.c.offX;for(let i=0;i<120;i++){v.run(1,1/60);most=Math.max(most,Math.abs(v.c.offX-last));last=v.c.offX;}
 assert.ok(most>0&&most<9,'it slid by '+most.toFixed(1)+' in a frame');assert.ok(Math.abs(v.c.scale-v.c.fitS)<1e-9,'and it never zooms');
});
test('two on one phone keep the still view',()=>{
 const a={x:1220,y:640},b={x:200,y:300},v=view({w:844,h:390,me:a,SET:{shake:0}});v.c.G.ents=[a,b];v.c.isMine=()=>true;v.run();assert.deepEqual([v.c.offX,v.c.offY],[v.c.fitX,v.c.fitY]);
});
test('an ally in Horde is not a rival to keep in view',()=>{
 const me={x:640,y:300},ally={x:1220,y:640},v=view({w:844,h:390,me,extra:{horde:{}}});v.c.G.ents=[me,ally];v.run();assert.equal(Math.round(v.c.offX),Math.round(v.c.fitX));
});
test('the knockout news never covers your knight, his YOU label or his life bar',()=>{
 const feed=[{text:'You walloped Duchess Dumpling',t:4,mine:true},{text:'Sir Prize yeeted Earl Grey',t:4}];let shown=0,hidden=0;
 for(const [w,h] of PHONES)for(const text of ['normal','large'])for(const banner of [null,{title:'x',sub:'y'}])for(let x=640;x<=1235;x+=85)for(let y=110;y<=500;y+=65){
  const v=view({w,h,text,me:{x,y},extra:{feed,banner}});v.run();const rows=v.draw(),[left,top]=v.hud(x-24,y-118),[right,bottom]=v.hud(x+24,y+20);
  if(rows.length)shown++;else hidden++;
  for(const r of rows){
   assert.ok(r.right<=left||r.left>=right||r.bottom<=top||r.top>=bottom,`news over you at ${x},${y} on ${w} ${text}`);
   if(banner)assert.ok(r.top>=81+60*(text==='large'?1.2:1)-6,'and it starts below a notice');
  }
 }
 assert.ok(shown>hidden*2,shown+' shown, '+hidden+' hidden');
});
test('the news comes straight back when you step out from behind it, and a computer knight never hides it',()=>{
 const feed=[{text:'You walloped Duchess Dumpling',t:4,mine:true}],me={x:1200,y:160},v=view({w:844,h:390,me,extra:{feed}});v.run();assert.equal(v.draw().length,0);
 Object.assign(me,{x:640,y:440});v.run();assert.equal(v.draw().length,1);
 v.c.G.ents.push({x:v.c.G.ents[0].x+330,y:300});assert.equal(v.draw().length,1);
});
test('a YOU label that has moved below your boots keeps clear of OI! as well, and the view goes back after',()=>{
 for(const [w,h] of PHONES)for(let y=150;y<=360;y+=30){
  const me={x:1210,y},v=view({w,h,me});v.run();v.c.cam.tagLow=true;v.run();const [x,foot]=v.at(me.x,me.y+46);
  assert.ok(!covered([x,foot],w,h,0),w+' label covered at '+y+': '+[x,foot].map(Math.round));assert.ok(v.at(me.x,me.y-70)[1]>30,'his head stays on the screen: '+w+' '+y);
  v.c.cam.tagLow=false;v.run(1);const was=v.c.offY;v.run();assert.ok(v.c.offY>=was-1,w+' '+y);
 }
});
test('a long tip on a phone takes more lines and fits between the stick and DASH',()=>{
 for(const [w,h] of PHONES)for(const text of ['normal','large'])for(const tip of ['Croissant: dash, then face the return and tap Block to ready another dash. Hits each foe once. Walls stop it.','Grab the golden egg to ride Steve. He flies over pies.','Walls stop it.']){
  const v=view({w,h,me:{x:640,y:300},text}),{c}=v,big=text==='large'?1.2:1,where=[w,text,tip].join(' ');v.run();c.tip=tip;
  vm.runInContext(line('const BIG_TEXT=')+'\n'+cut('function tipRows('),c);const rows=[...vm.runInContext('tipRows(tip)',c)];
  assert.equal(rows.join(' '),tip,'no word is lost: '+where);assert.ok(rows.length<=4,where+' takes '+rows.length+' lines');
  const mid=640+vm.runInContext('(THUMBS.left-THUMBS.right)/2/hudS',c),half=(Math.max(...rows.map(r=>r.length))*9.6/2+22)*big,foot=c.HUD_H-32,top=foot-(rows.length*22+18)*big;
  for(const [bx,by,r] of buttons(w-32,h-16)){
   const X=x=>c.hudX+c.hudS*x,x=Math.max(X(mid-half),Math.min(bx,X(mid+half))),y=Math.max(c.hudS*top,Math.min(by,c.hudS*foot));
   assert.ok(Math.hypot(x-bx,y-by)>=r,'under a button: '+where);
  }
 }
 const desk=view({w:844,h:390,me:{x:640,y:300}}).c;desk.INPUT='kbm';vm.runInContext(cut('function tipRows('),desk);assert.equal(vm.runInContext("tipRows('Walls stop it. '.repeat(20))",desk).length,1,'one line everywhere else');
 assert.match(page,/G\.tipRows=blocked\?\[G\.tip\]:rows/);
});
test('the drawing hands on where your label really is, and Faction Front hears which controls you hold',()=>{
 assert.match(page,/const labels=ownTags=brawlLabels\(live\);cam\.tagLow=live\.some\(e=>isMine\(e\)&&labels\?\.get\(e\)\?\.under\);/);
 assert.match(page,/device:\(\)=>INPUT/);
});
