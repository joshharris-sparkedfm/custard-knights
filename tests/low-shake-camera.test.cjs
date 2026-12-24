'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=fs.readFileSync(path.join(process.env.CK_SIM_ROOT||path.join(__dirname,'..'),'index.html'),'utf8').replaceAll('\r','');
const pick=name=>{const at=page.indexOf('function '+name+'(){');return page.slice(at,page.indexOf('\n}\n',at)+3);},code=pick('updateCamera'),bonk=pick('frameBonk')+['aimBonk','lensBonk'].map(n=>{const at=page.indexOf('function '+n+'(');return page.slice(at,page.indexOf('\n}\n',at)+3);}).join('');
const W=1280,H=800,screens={desktop:[1280,720,'kbm'],phone:[844,390,'touch']};
function camera(shake,screen,knight,extra={}){
 const [stW,stH,INPUT]=screens[screen],fitS=Math.min(stW/W,stH/H);
 const c={W,H,stW,stH,fitS,fitX:(stW-W*fitS)/2,fitY:(stH-H*fitS)/2,scale:fitS,offX:0,offY:0,CAM_S:.8,INPUT,cam:{},leanView(){},floorFit:()=>({scale:fitS,x:(stW-W*fitS)/2,y:(stH-H*fitS)/2}),practice:null,ADVENTURE:null,NET:{role:null},SET:{shake},isMine:e=>e===knight,
  clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),G:{ents:[knight],mode:'ffa',clock:0,roundId:'r'},...extra};
 vm.createContext(c);vm.runInContext(code,c);
 c.step=()=>{c.G.clock+=1/60;const x=c.offX+c.scale*W/2,y=c.offY+c.scale*H/2;vm.runInContext('updateCamera()',c);return Math.hypot(c.offX+c.scale*W/2-x,c.offY+c.scale*H/2-y);};
 c.zoom=()=>c.scale/fitS-1;return c;
}
// A lap of the arena with one knockout in it, the same for every setting.
function lap(shake,screen){
 const me={x:900,y:400,dead:false},c=camera(shake,screen,me);let travel=0,jolt=0;
 for(let f=0;f<900;f++){const t=f/60;me.dead=t>7&&t<9;if(!me.dead){me.x=640+520*Math.cos(t*.8);me.y=430+280*Math.sin(t*.8);}const d=c.step();if(f>1){travel+=d;if(f<540||f>542)jolt=Math.max(jolt,d);}}
 return {travel,jolt,zoom:c.zoom()};
}
test('every step down in Screen shake is a step down in how far the view moves',()=>{
 for(const screen in screens){
  const full=lap(1,screen),steps=[1,.75,.5,.25,.1,.01].map(s=>lap(s,screen));
  for(let i=1;i<steps.length;i++){
   a.ok(steps[i].travel<steps[i-1].travel*.97,screen+' travels '+steps.map(s=>Math.round(s.travel)));
   a.ok(steps[i].zoom<steps[i-1].zoom*.97,screen+' zooms '+steps.map(s=>s.zoom.toFixed(2)));
  }
  a.ok(steps[4].travel<full.travel*(screen==='phone'?.55:.15),screen+' at a tenth: '+steps[4].travel/full.travel);
  a.equal(lap(0,screen).travel,0);
 }
 a.ok(Math.abs(lap(1,'desktop').zoom-.29)<.01,'nobody at full shake loses the close view');
});
test('a story duel closes in by the same share',()=>{
 const zoom=shake=>{const me={x:500,y:400,human:1},guard={x:620,y:400};const c=camera(shake,'desktop',me,{ADVENTURE:{campaign:{run:{node:{id:'guard'},guard}}}});c.G.campaign=true;c.G.ents=[me,guard];for(let i=0;i<300;i++)c.step();return c.zoom();};
 const full=zoom(1);a.ok(full>.5);a.ok(Math.abs(zoom(.5)/full-.5)<.03);a.ok(Math.abs(zoom(.1)/full-.1)<.03);
});
test('the replay closes in by the same share too',()=>{
 const zoom=shake=>{const c=vm.createContext({captionBonk:()=>'',SET:{shake},CKBonk:{shot:()=>({x:0,y:0,zoom:2.1})},bonkShow:{t:0,clip:{t:0},victimId:1,byId:1},G:{ents:[{id:1,x:0,y:0}],parts:[]},W,H,stW:1280,stH:720,fitS:.9,scale:1,offX:0,offY:0,clamp:(v,l,h)=>Math.max(l,Math.min(h,v))});vm.runInContext(bonk+'frameBonk()',c);return c.bonkShow.view.zoom;};
 a.ok(Math.abs(zoom(1)-2.1)<1e-9);a.ok(Math.abs(zoom(.5)-1.7)<1e-9);a.ok(Math.abs(zoom(0)-1.3)<1e-9);
});
test('a phone view does not snap sideways as it closes in after a knockout',()=>{
 for(const shake of [1,.5,.1]){
  const me={x:1200,y:690,dead:true},c=camera(shake,'phone',me);for(let i=0;i<200;i++)c.step();
  me.dead=false;let jolt=0;for(let i=0;i<200;i++)jolt=Math.max(jolt,c.step());
  a.ok(jolt<16,'moved '+jolt.toFixed(0)+' pixels in one frame at '+shake);
 }
});
// The page's own lean is in this one, because it has the last word on where the view goes.
const lean=['function thumbsOn(){','const THUMBS=','function underThumb(','function nextGoal(','function soleRival('].map(s=>page.slice(page.indexOf(s),page.indexOf('\n',page.indexOf(s))+1)).join('')+page.slice(page.indexOf('function leanView('),page.indexOf('\n}\n',page.indexOf('function leanView('))+3);
function portal(shake,stW,stH,from,to,away=0){
 const me={x:from[0],y:from[1],dead:false},fitS=Math.min(stW/W,stH/H),c=camera(shake,'phone',me,{stW,stH,fitS,fitX:(stW-W*fitS)/2,fitY:(stH-H*fitS)/2,scale:fitS,SEATS:null,touchWanted:true,touchSeat:()=>1,CKMatchRibbon:{orders:()=>[]}});
 c.G.ents=[me,{},{}];vm.runInContext(lean,c);for(let i=0;i<240;i++)c.step();
 if(away){me.dead=true;for(let i=0;i<away;i++)c.step();me.dead=false;}
 [me.x,me.y]=to;let most=0,lost=0,at=0;
 for(let i=0;i<120;i++){const d=c.step(),x=c.offX+c.scale*me.x,y=c.offY+c.scale*(me.y-24);if(d>most)most=d;if(x<0||x>stW||y<0||y>stH)lost++;at=i<90?at:Math.max(at,d);}
 return {most,lost,at};
}
test('the view travels to you after a portal or a comeback, and never cuts',()=>{
 for(const [w,h] of [[844,390],[667,375],[390,844]])for(const shake of [1,.5,.25,.1])for(const [from,to] of [[[118,251],[1140,620]],[[585,314],[1140,620]],[[1222,186],[66,621]],[[1072,220],[817,741]]])for(const away of [0,20,108]){
  const v=portal(shake,w,h,from,to,away),name=[w,h,'shake',shake,'from',from,'to',to,'away',away].join(' ');
  a.ok(v.most<17+36*Math.sqrt(shake),name+' moved '+v.most.toFixed(0)+' pixels in one frame');
  a.ok(v.lost<=18,name+' left you out of the picture for '+v.lost+' frames');
  a.ok(v.at<1,name+' was still drifting after a second and a half');
 }
});
test('turning shake down to a tenth never puts your knight under a phone button',()=>{
 const buttons=require('./phone-pads.cjs').pads(844,390,30).map((b,i)=>[['swing','block','dash','shout','stick'][i],...b]);
 for(const shake of [.75,.5,.25,.1])for(let x=60;x<=1240;x+=118)for(let y=130;y<=720;y+=59){
  // With the page's own lean: it is what keeps you out from under a thumb.
  const me={x,y,dead:false},c=camera(shake,'phone',me,{SEATS:null,touchWanted:true,touchSeat:()=>1,CKMatchRibbon:{orders:()=>[]}});c.G.ents=[me,{},{}];vm.runInContext(lean,c);for(let i=0;i<240;i++)c.step();
  for(const [name,bx,by,r] of buttons)a.ok(Math.hypot(c.offX+c.scale*x-bx,c.offY+c.scale*(y-24)-by)>r+4,name+' covers '+x+','+y+' at '+shake);
 }
});
