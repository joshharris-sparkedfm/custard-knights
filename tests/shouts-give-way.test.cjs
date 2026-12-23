'use strict';
// The Herald's shouts and the event notices share the top of the screen. These run the page's
// own drawing on a stand-in canvas that remembers where every word landed.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),H=require(path.join(root,'game','herald.js'));
const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at)+to.length);};
const line=start=>page.split('\n').find(l=>l.startsWith(start))||'';
const SCREENS=[[1280,720],[844,390],[667,375],[568,320],[390,844]];
const YOU={x:640,y:440},UP=117,DOWN=28; // From the top of his YOU label to the ring round his boots.

// Every word and panel, in the units of the screen's own 1280 wide layout.
function pen(){
 let m=[1,1,0,0],font=16;const stack=[],boxes=[];
 const put=(kind,x0,y0,x1,y1,text)=>boxes.push({kind,text,left:m[0]*x0+m[2],right:m[0]*x1+m[2],top:m[1]*y0+m[3],bottom:m[1]*y1+m[3]});
 const c={boxes,globalAlpha:1,textAlign:'left',save(){stack.push([m.slice(),font,c.textAlign])},restore(){[m,font,c.textAlign]=stack.pop()},translate(x,y){m[2]+=m[0]*x;m[3]+=m[1]*y},scale(x,y){m[0]*=x;m[1]*=y},
  set font(f){font=Number(/([\d.]+)px/.exec(f)[1]);},get font(){return font+'px x'},measureText:s=>({width:String(s).length*font*.55}),
  fillText(s,x,y,most=1e9){const w=Math.min(most,String(s).length*font*.55),x0=c.textAlign==='center'?x-w/2:x;put('word',x0,y-font*.42,x0+w,y+font*.42,String(s));},
  roundRect(x,y,w,h){put('panel',x,y,x+w,y+h);},createLinearGradient:()=>({addColorStop(){}})};
 return new Proxy(c,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
}
function stage({w=844,h=390,text='normal',knight=YOU,lens,extra={}}={}){
 const INPUT=w===1280?'kbm':'touch',stW=w-32,stH=h-16,fit=Math.min(stW/1280,stH/800),short=INPUT==='touch'&&stH<520,hudS=Math.min(stW/1280,stH/(short?560:800)),HUD_H=short?stH/hudS:800;
 const scale=lens||(INPUT==='touch'?.8:fit*1.29),me={id:1,human:1,name:'You',...knight},live=H.stage();
 const ctx=pen(),c={ctx,W:1280,H:800,HUD_W:1280,HUD_H,hudS,hudX:(stW-1280*hudS)/2,hudY:(stH-HUD_H*hudS)/2,stW,stH,INPUT,scale,offX:0,offY:0,SET:{text,shake:1},CKHerald:H,heraldStage:live,LIL:'x',NUN:'x',CREAM:'',
  isMine:e=>e.human===1,headTop:e=>e.y-UP+43,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),hudPx:n=>INPUT==='touch'?Math.max(18,n):n,lgrad(){},document:{querySelector:()=>null},THUMBS:{left:152,right:178,low:156,high:190},
  G:{ents:[me],mode:'ffa',clock:20,roundId:'r',banner:null,...extra}};
 c.look=()=>{const hw=stW/2/scale,hh=stH/2/scale;c.offX=stW/2-scale*(hw*2>=1280?640:c.clamp(me.x,hw,1280-hw));c.offY=stH/2-scale*(hh*2>=800?400:c.clamp(me.y-28,hh,800-hh));};
 c.sided??=()=>false;c.markFoot??=()=>0;vm.createContext(c);
 vm.runInContext([line('const BIG_TEXT='),line('function enlarge('),line('const bottomBars='),cut('let noticeHalf=',';\n'),cut('function noticeTop('),cut('function drawNotice('),line('let ownTags='),cut('function ownBox('),cut('function placeShout('),cut('const youSize=','\n'),cut('function underWords(')].join('\n'),c);
 const code=page.slice(page.indexOf(' drawBanter();\n')+15,page.indexOf('\n}\n',page.indexOf(' drawBanter();\n')));
 vm.runInContext('function topWords(){noticeAt=G.banner?noticeTop():noticeAt;\n'+code+'\n}',c);
 const s={c,me,live,show:(call,extra)=>live.offer({call,by:1,n:3,who:'',...extra}),notice:(b={})=>{c.G.banner={title:'BOUNTY!',sub:'Three points to whoever bonks Duchess Dumpling',t:2.6,max:2.6,kind:'hazard',...b};},
  // One frame. Says where the shout, the notice and your knight are.
  frame(dt=1/60){
   live.tick(dt);if(c.G.banner&&(c.G.banner.t-=dt)<=0)c.G.banner=null;c.look();ctx.boxes.length=0;vm.runInContext('topWords()',c);
   const panel=ctx.boxes.find(b=>b.kind==='panel'),words=ctx.boxes.filter(b=>b.kind==='word'),shout=words.filter(b=>!panel||!(b.text===c.G.banner.title||b.text===c.G.banner.sub));
   const x=at=>(c.offX+scale*at-c.hudX)/hudS,y=at=>(c.offY+scale*at-c.hudY)/hudS;
   return {panel,shout,order:words.map(b=>b.text),you:{left:x(me.x-22),right:x(me.x+22),top:y(me.y-UP),bottom:y(me.y+DOWN-6)},hop:live.live?.hop,t:live.live?.t};
  }};
 return s;
}
const over=(a,b)=>Math.min(Math.min(a.right,b.right)-Math.max(a.left,b.left),Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
const landed=f=>f.t>.17; // It lands with a thump, and is a little larger until then.
const CALLS=['double','boil','smoke','pielimanjaro'];

test('a shout and a notice never cover each other, whichever comes first, on every screen in both text sizes',()=>{
 for(const [w,h] of SCREENS)for(const text of ['normal','large'])for(const call of CALLS)for(const first of ['shout','notice'])for(const y of [170,300,440,700]){
  const s=stage({w,h,text,knight:{x:640,y}}),name=[w+'x'+h,text,call,first+' first, knight at',y].join(' ');let seen=0;
  if(first==='notice')s.notice();else s.show(call);
  for(let i=0;i<9;i++)s.frame(1/30);
  if(first==='notice')s.show(call);else s.notice();
  for(let i=0;i<30;i++){
   const f=s.frame(1/30);assert.ok(f.panel&&f.order.includes(s.c.G.banner.sub),'the notice is drawn: '+name);
   if(!landed(f))continue;
   for(const b of f.shout){seen++;assert.ok(over(b,f.panel)<=0,`${b.text} is on the notice by ${over(b,f.panel).toFixed(0)}: ${name}`);}
  }
  assert.ok(seen>20,'the shout is still shown: '+name);
 }
});
test('the notice is painted last, so not even the thump of a landing shout hides a word of it',()=>{
 const s=stage();s.notice();s.show('pielimanjaro');for(let i=0;i<12;i++){const f=s.frame();assert.equal(f.order.at(-1),s.c.G.banner.sub);}
});
test('a shout never covers your own knight, his YOU label or his life bar',()=>{
 for(const [w,h] of SCREENS)for(const text of ['normal','large'])for(const call of CALLS)for(const y of [170,300,440,560,700])for(const notice of [false,true]){
  const s=stage({w,h,text,knight:{x:640,y}}),name=[w+'x'+h,text,call,'knight at',y,notice?'with a notice':''].join(' ');
  if(notice)s.notice();s.show(call);let seen=0;
  for(let i=0;i<25;i++){const f=s.frame(1/30);if(!landed(f))continue;for(const b of f.shout){seen++;assert.ok(over(b,f.you)<=1,`${b.text} covers you by ${over(b,f.you).toFixed(0)}: ${name}`);}}
  assert.ok(seen>20,'the shout is still shown: '+name);
 }
});
test('a shout that has to move hops and fades in again. It never slides over a notice or a knight',()=>{
 const most=[];
 for(const [w,h] of SCREENS){
  const s=stage({w,h,knight:{x:640,y:w===1280?600:440}});s.show('triple');let last,hops=0;
  for(let i=0;i<70;i++){
   if(i===14)s.notice();if(i>30)s.me.y=Math.max(150,s.me.y-9);
   const f=s.frame(),y=s.live.live.y;if(last!==undefined&&Math.abs(y-last)>9*s.c.scale/s.c.hudS+3){ // Being pushed along in front of him is fine.
    hops++;assert.ok(f.hop<.05,w+'x'+h+' moved '+Math.round(y-last)+' without a fade');}
   last=y;if(landed(f))for(const b of f.shout)assert.ok(over(b,f.you)<=1&&(!f.panel||over(b,f.panel)<=0),w+'x'+h+' frame '+i);
  }
  most.push(hops);assert.ok(hops<5,w+'x'+h+' hopped '+hops);
 }
 assert.ok(most.filter(Boolean).length>2,'it really was moved: '+most);
});
test('with nothing in its way a shout stays at the top and does not wander',()=>{
 const s=stage({w:1280,h:720,knight:{x:640,y:600}});s.show('triple');const at=new Set();for(let i=0;i<70;i++){s.frame();at.add(Math.round(s.live.live.y));}assert.deepEqual([...at],[158]);
 const aside=stage({knight:{x:1200,y:170}});aside.show('double');aside.frame();assert.equal(Math.round(aside.live.live.y),158,'a knight far to one side is not under it');
});
test('low shake keeps the words apart too',()=>{
 const s=stage({text:'large'});s.c.SET.shake=0;s.show('triple');for(let i=0;i<20;i++)s.frame();s.notice();
 for(let i=0;i<30;i++){const f=s.frame();for(const b of f.shout)assert.ok(over(b,f.panel)<=0&&over(b,f.you)<=1);}
});
test('a tip at the top of the screen is an instruction as well',()=>{
 const s=stage({w:1280,h:720,knight:{x:640,y:700},extra:{tip:'Dash hops over pits.',tipT:2,tipY:216}});s.show('pielimanjaro');
 for(let i=0;i<30;i++){const f=s.frame();if(landed(f))for(const b of f.shout)assert.ok(b.top>=216+20||b.bottom<=216-20,b.text+' at '+Math.round(b.top));}
});
test('in Large the second line grows everywhere, the shout grows where there is room, and neither reaches further down',()=>{
 let grew=0;
 for(const [w,h] of SCREENS)for(const call of Object.keys(H.CALLS))for(const notice of [false,true]){
  const [small,large]=['normal','large'].map(text=>{const s=stage({w,h,text,knight:{x:w===390?640:1220,y:640}});if(notice)s.notice();s.show(call);let f;for(let i=0;i<30;i++)f=s.frame();const [head,note]=f.shout;return {s,head,note};});
  const tall=b=>b.bottom-b.top,name=[w+'x'+h,call,notice?'with a notice':''].join(' '),fit=o=>o.s.live.live.fit;
  assert.match(large.note.text,/3/,name);assert.ok(tall(large.note)>tall(small.note)*1.13*fit(large)/fit(small),'the second line grew: '+name);
  const grow=tall(large.head)/tall(small.head);assert.ok(grow>.99*fit(large)/fit(small)&&grow<1.21,'the shout is '+grow.toFixed(2)+' times the size: '+name);if(grow>1.1)grew++;
  if(!notice&&w!==390)assert.ok(large.note.bottom<=small.note.bottom+8,name+' reaches '+(large.note.bottom-small.note.bottom).toFixed(0)+' further down');
  if(w!==1280)for(const b of [large.head,large.note])assert.ok(b.right<=861&&b.left>=259,name+' keeps off the knockout news');
 }
 assert.ok(grew>20,grew+' of them grew');
});
test('in a crowd a shout picks a side and keeps to it while you run up and down and your label comes and goes',()=>{
 const R=(seed=>()=>(seed=(seed*16807)%2147483647)/2147483647)(77);let hops=0,shouts=0;
 for(const [w,h] of SCREENS.slice(0,3))for(const text of ['normal','large'])for(let k=0;k<40;k++){
  const s=stage({w,h,text,knight:{x:640,y:200+R()*400}});let dir=R()<.5?-1:1,low=false,was,mine=0;s.show(['double','triple','quadruple','curdled'][k%4]);shouts++;
  for(let i=0;i<120&&s.live.live;i++){
   if(R()<.03)dir=-dir;if(R()<.05)low=!low;s.me.y=Math.max(150,Math.min(740,s.me.y+dir*3.6));
   s.c.tag={x:s.me.x,min:s.me.y-(low?74:117),max:s.me.y+(low?72:28)};vm.runInContext('ownTags=new Map([[G.ents[0],tag]])',s.c);s.frame();
   const hop=s.live.live?.hop;if(hop!==undefined&&(was===undefined||hop<was))mine++;was=hop;
  }
  assert.ok(mine<=3,`${w}x${h} ${text}: ${mine} hops in one shout`);hops+=mine;
 }
 assert.ok(hops<shouts*.6,hops+' hops in '+shouts+' shouts');
});
test('by the top wall in a team match a shout keeps off your label, which hangs below your team mark',()=>{
 let seen=0;for(const [w,h] of SCREENS)for(const text of ['normal','large'])for(const call of CALLS)for(const y of [90,110,130]){
  const s=stage({w,h,text,knight:{x:640,y}}),foot=46;s.c.sided=()=>true;s.c.markFoot=()=>foot;s.show(call);
  for(let i=0;i<40;i++){
   const f=s.frame(1/30);if(!landed(f)||!s.live.live)continue;const c=s.c,label=(c.offY+c.scale*(y+foot+40*vm.runInContext('youSize()',c))-c.hudY)/c.hudS;
   for(const b of f.shout){seen++;assert.ok(b.top>=label-1||b.bottom<=f.you.top+1,`${b.text} is on your label: ${w}x${h} ${text} ${call} at ${y}`);}
  }
 }
 assert.ok(seen>500,'shouts were shown: '+seen);
});
