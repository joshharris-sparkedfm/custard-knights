// The whole Faction Front run frame by frame on a stand-in canvas, to see that the words
// about your own blows keep out of the way, that they never touch the battle itself, and
// that shake, flashing and the sounds do as they are told.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Core=require('../game/mass-battle.js'),H=require('../game/herald.js'),Art=require('../game/faction-art.js');
const Hits=require(process.env.CK_HITS||'../game/front-hits.js');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8').replace(/\r/g,'');
const page=read('index.html'),ui=process.env.CK_FRONT_UI?fs.readFileSync(process.env.CK_FRONT_UI,'utf8'):read('game/mass-battle-ui.js');

function pen(extra={}){
 const own={measureText:s=>({width:String(s).length*20}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),getImageData:()=>({data:[]}),...extra};
 return new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>undefined,set:(o,k,v)=>{o[k]=v;return true;}});
}
// Where the page really puts the score, the task and the health panel, and whether thumbs are on it.
const SCREENS=[[1280,720,[378,16,864,74],[17,16,378,74],[866,14,1156,74],0],[932,430,[16,7,456,51],[16,56,202,104],[278,358,562,420],1],[844,390,[16,7,456,51],[16,56,202,104],[278,318,568,384],1],
 [740,360,[16,7,456,51],[16,56,202,104],[230,288,500,354],1],[667,375,[16,7,456,51],[16,56,202,104],[186,303,480,369],1],[568,320,[16,7,387,51],[16,56,202,104],[186,248,382,314],1],[390,844,[16,12,265,78],[16,84,202,132],[16,640,374,700],1]];
function stageUp({screen=SCREENS[0],mode='brawl',size=4,hits=true,seed,shake=1,flash=true,role='vanguard'}={}){
 const [width,height,score,task,foot,thumbs]=screen;
 let now=1000,queue=[],made=null;const nodes=[],listeners={},stage=H.stage(),SET={herald:true,shake,flash},shown=[],captions=[],marks=[],meters=[],moved=[],sounds=[],wiped=[];
 const at=([l,t,r,b])=>({left:l,top:t,right:r,bottom:b,width:r-l,height:b-t}),round=(right,bottom,s)=>at([width-right-s,height-bottom-s,width-right,height-bottom]);
 const boxes={'ck-battle-score':at(score),'ck-battle-objective':at(task),'ck-battle-vitals':at(foot),'ck-battle-bottom':at([0,foot[1],width,height]),'ck-battle-tools':at([width-(thumbs?160:116),10,width-12,thumbs?44:74]),
  ...(thumbs?{'ck-thumb ck-thumb-atk':round(14,20,94),'ck-thumb ck-thumb-dash':round(118,12,68),'ck-thumb ck-thumb-block':round(104,92,66),'ck-thumb ck-thumb-skill':round(22,119,62),'ck-thumb-ring':at([16,height-146,146,height-16])}:{})};
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.on={};this.hidden=false;this.value='';this.scrollTop=0;this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){},contains:()=>false};nodes.push(this);}
  set textContent(v){this.text=String(v);this.children=[];}
  get textContent(){return (this.text||'')+this.children.map(c=>c.textContent).join(' ');}
  get firstElementChild(){return this.children[0];}
  get clientHeight(){return height;}
  append(...a){for(const x of a){this.children.push(x);x.parentElement=x.parentNode=this;}}
  prepend(...a){this.append(...a);}
  appendChild(x){this.append(x);return x;}
  replaceChildren(...a){this.text='';this.children=[];this.append(...a);}
  setAttribute(k,v){this.attributes[k]=v;}
  removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,f){(this.on[k]||=[]).push(f);}
  dispatchEvent(){return true;}
  focus(){document.activeElement=this;}
  contains(x){for(let n=x;n;n=n.parentElement)if(n===this)return true;return false;}
  closest(){return null;}
  matches(){return false;}
  getContext(){return this.pen||=pen(this.className==='ck-battle-canvas'?{translate:(x,y)=>{moved.push([x,y]);}}:{clearRect:(x,y,w)=>{wiped.push(w);}});}
  getClientRects(){return this.hidden||!boxes[this.className]?[]:[1];}
  getBoundingClientRect(){return boxes[this.className]||at([0,0,0,0]);}
  querySelector(s){return this.children.find(c=>c.tagName===s.toUpperCase())||this.children.map(c=>c.querySelector(s)).find(Boolean);}
  querySelectorAll(s){return s.includes('ck-thumb')?nodes.filter(n=>/^ck-thumb( |-ring$)/.test(n.className||'')):[];}
 }
 const document={activeElement:null,hidden:false,createElement:t=>new Element(t),addEventListener:(k,f)=>{listeners[k]=f;},removeEventListener(){}};document.body=new Element('body');
 const art=new Proxy({},{get:(_,k)=>['labels','flagTask','siegeTask','waterDepth'].includes(k)?Art[k]:k==='attendants'?()=>[]:['landscape','available','bastions','eaves','mantle','district','previews'].includes(k)?undefined:()=>true});
 const props=new Proxy({marker:(c,x,y,label,color,below)=>marks.push({x,y,label,below}),health:(c,x,y)=>meters.push({x,y})},{get:(o,k)=>k in o?o[k]:['seal','court','harvest','lantern','vale','inlays','crossingCast'].includes(k)?{naturalWidth:1}:k==='drawSteve'?undefined:()=>true});
 const c={document,innerWidth:width,innerHeight:height,CKControls:require('../game/controls.js'),CKThumbPad:require('../game/thumb-pad.js'),CKFrontNews:require('../game/mass-battle-news.js'),
  CKHerald:{...H,paint:(c,x,o)=>{captions.push({at:now,top:o.y-x.half,bottom:o.y+x.half});return H.paint(c,x,o);}},
  CKFrontHits:hits?{...Hits,create(o){made=Hits.create(o);const top=made.top;made.top=(...a)=>{const box=top(...a);shown.push({at:now,box,...(box&&you())});return box;};return made;}}:undefined,
  CKFactionArt:art,CKTournamentArt:props,CKRenderer:{...require('../game/renderer.js'),paving:{naturalWidth:1},pave:()=>{},frameGuard:()=>f=>{f();return true;},protectLoop:(_,f)=>f},CKMassBattle:seed===undefined?Core:{...Core,create:o=>Core.create({...o,seed})},CKInputAim:{stick:()=>null},console,
  performance:{now:()=>now},requestAnimationFrame:f=>{queue.push(f);return queue.length;},cancelAnimationFrame:()=>{queue=[];},addEventListener(){},removeEventListener(){},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},location:{search:'?qa=1',protocol:'http:'},localStorage:{getItem:()=>null,setItem(){}},navigator:{getGamepads:()=>[]},Event:class{},URL,WebSocket:class{},matchMedia:()=>({matches:false,addEventListener(){}}),getComputedStyle:()=>({}),
  heraldStage:stage,SET};
 vm.runInNewContext(ui,c);
 const connect=page.slice(page.indexOf('massBattleUI=CKMassBattleUI.connect({')),wired=start=>{const a=connect.indexOf('\n  '+start+':');assert.ok(a>0,start+' is connected');return connect.slice(a,connect.indexOf('\n',a+1)).trim().replace(/,$/,'');};
 const options=vm.runInNewContext('({'+wired('herald')+','+wired('reducedFlash')+',renderKnight:()=>-78})',c);
 options.device=()=>thumbs?'touch':'keys';options.onEffect=(e,m)=>sounds.push({kind:e.kind,own:e.id===undefined,volume:m.volume});
 const api=c.CKMassBattleUI.connect(options);api.open();api.qa.startPractice({mode,teamSize:size,role});
 const state=api.qa.practiceState(),me=state.players.find(p=>!p.bot);
 const run=(frames,each)=>{for(let i=0;i<frames;i++){each?.(i);now+=1000/60;for(const f of queue.splice(0))f(now);}};
 const key=(on,code)=>listeners[on]({type:on,code,key:code,preventDefault(){},stopImmediatePropagation(){}});
 // Where you and your label really are, worked out from the camera and the drawing itself.
 const you=()=>{
  const v=api.qa.aimState(),X=n=>(n-v.camera.x)*v.zoom+v.width/2,Y=n=>(n-v.camera.y)*v.zoom+v.height/2,l=marks.filter(m=>m.label==='YOU').at(-1),side=x=>({left:X(x)-15*v.zoom,right:X(x)+15*v.zoom});
  return {map:v.mapWidth,knight:{left:X(me.x-26),right:X(me.x+26),top:Y(me.y-78),bottom:Y(me.y+26)},label:{...side(l.x),...(l.below?{top:Y(l.y-29),bottom:Y(l.y-6)}:{top:Y(l.y-24),bottom:Y(l.y+3)})}};
 };
 // Into the thick of it, the same way every time.
 const wade=()=>{const q=state.players.find(p=>p.alive&&p.team!==me.team&&p.x>500&&p.x<2700);if(q&&me.alive)Object.assign(me,{x:q.x-48,y:q.y});me.hp=me.maxHp;};
 // Everybody else goes to his own corner, so the only blows are the ones a test makes.
 const park=()=>{for(const p of state.players)if(p!==me)Object.assign(p,{x:p.team==='custardia'?200:3000,y:1700});me.hp=me.maxHp;me.protection=0;};
 return {api,state,me,run,park,wade,press:k=>key('keydown',k),lift:k=>key('keyup',k),you,shown,captions,meters,sounds,stage,moved,wiped,boxes,nodes,thumbs,width,height,hits:made};
}
const both=(a,b)=>Math.min(Math.min(a.right,b.right)-Math.max(a.left,b.left),Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
const rect=b=>({left:b.x-b.w/2,right:b.x+b.w/2,top:b.y-b.h/2,bottom:b.y+b.h/2});
const foe=(x,y,o={})=>({id:'zz',x,y,took:36,hp:94,from:130,maxHp:130,ko:false,...o});
const blow=(h,x,y,o={},how='heavy',key='k')=>({type:'land',how,key,big:true,full:how==='heavy',x:h.me.x,y:h.me.y,targets:[foe(x,y,o)]});

test('on every screen no word about a blow covers you, your label, a notice, the map, a button or the caption',()=>{
 const said=[];
 for(const screen of SCREENS){
  const h=stageUp({screen}),{width,height}=h;let tries=0,seen=0;assert.ok(h.hits,'the file is wired in');
  for(const y of [236,420,900,1250,1564])for(const [dx,dy] of [[55,0],[-55,0],[0,-55],[10,55],[210,-60],[-200,80],[900,0]])for(const call of [null,'pinched']){
   h.stage.clear();h.hits.show.clear();Object.assign(h.me,{x:1300,y});h.run(12,h.park);h.shown.length=h.captions.length=0;
   if(call){h.stage.offer({call,by:'news',tint:'#ffd75a',note:'We lead 1 to 0'});h.run(8,h.park);}
   h.hits.show.add(blow(h,h.me.x+dx,h.me.y+dy,{ko:tries%2===1},['heavy','bomb','power'][tries%3],'k'+tries),{...h.me});tries++;h.run(24,h.park);
   const where=`${width}x${height}, blow at ${dx},${dy}, lane ${y}, ${call||'no caption'}`;let got=false;
   for(const s of h.shown){
    if(!s.box)continue;got=true;const {knight,label,map}=s,r=rect(s.box),mapTop=h.thumbs?76:height-map*9/16-51,mapBox={left:width-map-22,right:width-10,top:mapTop,bottom:mapTop+map*9/16+32};
    assert.ok(both(r,knight)<=1,where+': covers you');assert.ok(both(r,label)<=1,where+': covers your label');assert.ok(both(r,mapBox)<=1,where+': covers the map');
    for(const [name,b] of Object.entries(h.boxes))if(name!=='ck-battle-bottom')assert.ok(both(r,b)<=1,`${where}: covers ${name}`);
    for(const c of h.captions)if(c.at===s.at)assert.ok(Math.min(r.bottom,c.bottom)-Math.max(r.top,c.top)<=1,where+': runs into the caption');
    assert.ok(r.left>=0&&r.right<=width&&r.top>=0&&r.bottom<=height,where+': runs off the screen');
   }
   if(got)seen++;
  }
  said.push(`${width}x${height} ${seen}/${tries}`);assert.ok(seen>=tries*(width<600?.75:.93),`${width}x${height}: only ${seen} of ${tries} words found a place`);
 }
 if(process.env.CK_SAY)console.log(said.join('  '));
});
test('what comes off a rival never hangs under your own name, covers another bar, or bursts on your own head',()=>{
 // A pen that notes where things land on the field.
 const table=()=>{const log=[],stack=[];let at=[0,0];return {log,...Object.fromEntries(['rotate','scale','beginPath','closePath','fill','stroke','arc','moveTo','lineTo','ellipse','fillRect','quadraticCurveTo','strokeText','fillText','setTransform'].map(k=>[k,()=>{}])),save(){stack.push(at.slice());},restore(){at=stack.pop();},translate(x,y){at[0]+=x;at[1]+=y;},measureText:s=>({width:s.length*12}),createLinearGradient:()=>({addColorStop(){}}),
  roundRect(x,y,w,h){log.push({kind:'bar',left:at[0]+x,right:at[0]+x+w,top:at[1]+y,bottom:at[1]+y+h});},drawImage(_,x,y,w,h){const k=h>50?0:9;log.push({kind:k?'number':'burst',left:at[0]+x+k,right:at[0]+x+w-k,top:at[1]+y+k,bottom:at[1]+y+h-k});}};};
 const mine={left:966,right:1034,top:785,bottom:837},at={x:1000,y:900};
 for(let turn=0;turn<16;turn++)for(const crowd of [1,4]){
  const a=turn*Math.PI/8,h=Hits.create({Core,canvas:()=>({getContext:()=>table()})}),me={id:'me',x:1000,y:900,alive:true,team:'custardia'},c=table();
  const foes=Array.from({length:crowd},(_,i)=>foe(1000+Math.cos(a+i*.16)*46,900+Math.sin(a+i*.16)*46,{id:'f'+i}));
  h.show.add({type:'land',how:'heavy',key:'k',big:true,full:true,x:1000,y:900,targets:foes},me);h.show.tick(1/60);
  h.over(c,{s:{players:[]},me,at,mine,calm:false,spot:id=>{const f=foes.find(f=>f.id===id);return {x:f.x,top:f.y-65};},colour:()=>'#fff'});
  const bars=c.log.filter(b=>b.kind==='bar'),tags=c.log.filter(b=>b.kind==='number'),where=`${crowd} rivals at ${Math.round(a*57)} degrees`;assert.equal(bars.length,crowd);
  for(const b of [...bars,...tags])assert.ok(both(b,mine)<=1,where+': a rival\'s '+b.kind+' under your name');
  if(crowd===1)for(const b of bars)if(Math.abs(foes[0].x-1000)>8)assert.equal((b.left+b.right)/2>1000,foes[0].x>1000,where+': his bar is on the other side of you');
  if(crowd>1&&foes.every(f=>f.x>1008))for(const b of bars)assert.ok((b.left+b.right)/2>1000,where+': a bar on the empty side of you');
  bars.forEach((b,i)=>bars.slice(i+1).forEach(k=>assert.ok(both(b,k)<=1,where+': one bar on another')));
  // Your helmet: twenty either side, from your crown to your chin.
  for(const b of c.log.filter(b=>b.kind==='burst'&&crowd===1)){const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;assert.ok(Math.abs(x-1000)>20||y<836||y>872,where+': the burst is on your own head');}
 }
 // And the page says where your name is, on both sides of you.
 const h=stageUp(),over=h.hits.over;let own=null;h.hits.over=(c,o)=>{own=o.mine;return over(c,o);};
 for(const y of [236,900]){Object.assign(h.me,{x:1300,y});h.run(12,h.park);const l=h.you().label,v=h.api.qa.aimState(),Y=n=>(n-v.camera.y)*v.zoom+v.height/2;assert.ok(own.left<h.me.x-25&&own.right>h.me.x+25);if(l.top<h.you().knight.top)assert.ok(Y(own.top)<=l.top+1&&Y(own.bottom)>=l.bottom-1,'your name at '+y);}
});
test('your best blow squashes him flat, springs him up and knocks his cherry off, and calm settings keep him still',()=>{
 const pen=()=>{const log={tall:[],lift:[],cherry:0};return {log,save(){},restore(){},rotate(){},translate(x,y){log.lift.push(y);},scale(x,y){log.tall.push(y);},beginPath(){},closePath(){},fill(){if(this.fillStyle==='#e0283a')log.cherry++;},stroke(){},arc(){},moveTo(){},lineTo(){},ellipse(){},fillRect(){},quadraticCurveTo(){},strokeText(){},fillText(){},setTransform(){},roundRect(){},drawImage(){},measureText:s=>({width:s.length*12}),createLinearGradient:()=>({addColorStop(){}})};};
 const play=(how,over,calm,count=1)=>{
  const h=Hits.create({Core,canvas:()=>({getContext:pen})}),me={id:'me',x:1000,y:900,alive:true,team:'custardia'},foes=Array.from({length:count},(_,i)=>foe(1046,900+i*9,{id:'f'+i}));
  h.show.add({type:'land',how,key:'k',big:true,x:1046,y:900,targets:foes,...over},me);const tall=[],lift=[];let cherries=0,most=0;
  for(let i=0;i<60;i++){
   const c=pen();h.nudge(c,'f0',calm);tall.push(c.log.tall[0]??1);lift.push(c.log.lift[0]??0);
   const o=pen();h.over(o,{s:{players:[]},me,at:{x:1000,y:900},calm,spot:id=>{const f=foes.find(f=>f.id===id);return {x:f.x,top:f.y-65};},colour:()=>'#fff'});cherries+=o.log.cherry;most=Math.max(most,o.log.cherry);h.show.tick(1/60);
  }
  return {tall,lift,cherries,most};
 };
 const full=play('heavy',{full:true},false);assert.ok(full.tall[0]<.7,'flat in the first picture');assert.ok(Math.max(...full.tall)>1.1,'then taller than he was');assert.ok(Math.min(...full.lift)<-35,'and well off his feet');
 assert.ok(full.tall.slice(-20).every(k=>k===1)&&full.lift.slice(-20).every(k=>k===0),'and then he is himself again');
 assert.ok(full.cherries>10,'his cherry goes flying');assert.equal(play('heavy',{full:true},false,4).most,1,'one blow, one cherry');
 assert.equal(play('heavy',{},false).cherries,0,'only the best blows');assert.ok(play('light',{big:false},false).tall.every(k=>k===1),'a quick swing leaves his shape alone');
 const calm=play('heavy',{full:true},true);assert.ok(calm.tall.every(k=>k===1)&&calm.lift.every(k=>k>=-1)&&!calm.cherries,'calm: no squash, no hop, no cherry');
});
test('in a crush the burst goes on his far side, so you still see your own helmet',()=>{
 for(const d of [6,14,24,36,46])for(let i=0;i<8;i++){
  const a=i*Math.PI/4,show=Hits.stage();show.add({type:'land',how:'heavy',key:'k',big:true,full:true,x:1000,y:900,targets:[foe(1000+Math.cos(a)*d,900+Math.sin(a)*d)]},{id:'me',x:1000,y:900});
  const [b]=show.bursts,off=Math.hypot(b.x-1000,b.y-854);assert.ok(off>=36,`he is ${d} away at ${i*45} degrees: the burst is ${Math.round(off)} from your helmet`);
 }
});
test('a word keeps off the bars of whoever you hit, and he never has two bars at once',()=>{
 let met=0;for(const [W,H,z,scale] of [[1280,720,.9,1],[844,390,.72,.74],[568,320,.72,.74]])for(let turn=0;turn<16;turn++)for(const crowd of [1,2,3]){
  const a=turn*Math.PI/8,bars=[];let at=[0,0];const stack=[],c=new Proxy({save(){stack.push(at.slice());},restore(){at=stack.pop();},translate(x,y){at[0]+=x;at[1]+=y;},measureText:s=>({width:s.length*12}),createLinearGradient:()=>({addColorStop(){}}),roundRect(x,y,w,h){bars.push({left:at[0]+x,right:at[0]+x+w,top:at[1]+y,bottom:at[1]+y+h});}},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true});
  const h=Hits.create({Core,canvas:()=>({getContext:()=>c})}),me={id:'me',x:1000,y:900,alive:true,team:'custardia'},foes=Array.from({length:crowd},(_,i)=>foe(1000+Math.cos(a+i*.5)*50,900+Math.sin(a+i*.5)*50,{id:'f'+i}));
  h.show.add({type:'land',how:'heavy',key:'k',big:true,full:true,x:1000,y:900,targets:foes},me);h.show.tick(1/60);
  h.over(c,{s:{players:[]},me,at:me,mine:{left:966,right:1034,top:772,bottom:824},calm:false,spot:id=>{const f=foes.find(f=>f.id===id);return {x:f.x,top:f.y-78};},colour:()=>'#fff'});
  const X=n=>(n-1000)*z+W/2,Y=n=>(n-900)*z+H/2,mine=bars.map(b=>({left:X(b.left),right:X(b.right),top:Y(b.top),bottom:Y(b.bottom)}));
  const word=rect(h.top(c,{view:{x:1000,y:900,z,W,H},scale,dpr:1,walls:[],you:{left:X(966),right:X(1034),top:Y(772),bottom:Y(930)},calm:true}));
  assert.ok(mine.length);met++;for(const b of mine)assert.ok(both(b,word)<=1,`${W}x${H}, ${crowd} rivals at ${Math.round(a*57)} degrees: the word is on a bar`);
 }
 assert.equal(met,144);
 const h=stageUp(),q=h.state.players.find(p=>p.team!==h.me.team),stand=()=>{h.park();Object.assign(h.me,{x:1300,y:900});Object.assign(q,{x:1400,y:900,vx:0,vy:0,alive:true,hp:90,attack:null,protection:0});},his=n=>{h.meters.length=0;h.run(n,stand);return h.meters.filter(m=>Math.abs(m.x-1400)<30).length/n;};
 h.run(12,stand);assert.equal(his(5),1,'his own bar first');h.hits.show.add(blow(h,1400,900,{id:q.id}),{...h.me});h.run(8,stand);assert.equal(his(5),0,'yours takes its place');h.run(110,stand);assert.equal(his(5),1,'and then his is back');
});
test('a word stays where it went up, even when his bar flies through it',()=>{
 const c=new Proxy({measureText:s=>({width:s.length*12}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true}),view={x:1000,y:900,z:.9,W:1280,H:720};
 for(let turn=0;turn<12;turn++){
  const a=turn*Math.PI/6,h=Hits.create({Core,canvas:()=>({getContext:()=>c})}),me={id:'me',x:1000,y:900,alive:true,team:'custardia'},f=foe(1000+Math.cos(a)*50,900+Math.sin(a)*50);let at={x:f.x,top:f.y-78},was=null;
  h.show.add({type:'land',how:'heavy',key:'k',big:true,full:true,x:1000,y:900,targets:[f]},me);
  for(let i=0;i<40;i++){
   h.show.tick(1/60);h.over(c,{s:{players:[]},me,at:me,mine:{left:966,right:1034,top:772,bottom:824},calm:false,spot:()=>at,colour:()=>'#fff'});
   const box=h.top(c,{view,scale:1,dpr:1,walls:[],you:{left:(966-1000)*.9+640,right:(1034-1000)*.9+640,top:(772-900)*.9+360,bottom:(930-900)*.9+360},calm:true});
   if(was)assert.ok(Math.hypot(box.x-was.x,box.y-was.y)<2,`struck at ${turn*30} degrees: it hopped ${Math.round(Math.hypot(box.x-was.x,box.y-was.y))} on picture ${i}`);
   was={x:box.x,y:box.y};if(i===4)at={x:(box.x-640)/.9+1000,top:(box.y-360)/.9+900};
  }
 }
});
test('at most one word about a blow is up at once in a real battle of a hundred',()=>{
 const h=stageUp({size:50,seed:3});h.run(240);h.press('KeyD');h.press('Space');
 h.run(60*14,i=>{h.me.hp=h.me.maxHp;if(i%70===48)h.wade();if(i%70===50)h.lift('Space');if(i%70===60)h.press('Space');});
 const by=new Map();for(const s of h.shown)if(s.box)by.set(s.at,(by.get(s.at)||0)+1);assert.ok(by.size>0,'nothing was said in 14 seconds');assert.equal(Math.max(...by.values()),1);
});
test('it only watches: the same battle with and without the file ends exactly the same, blow for blow',()=>{
 const play=hits=>{
  const h=stageUp({size:20,seed:9,hits});h.press('KeyD');h.run(240);
  h.run(60*12,i=>{if(i%90===70)h.wade();if(i%90===20)h.press('Space');if(i%90===75)h.lift('Space');if(i%200===0)h.press('KeyQ');if(i%200===5)h.lift('KeyQ');});
  return {h,t:h.state.elapsed,end:JSON.stringify(Core.snapshot(h.state))};
 };
 const on=play(true),off=play(false);assert.ok(on.t>15);assert.ok(on.h.hits.show.clock<on.t-.05,'the picture did stop now and then');assert.equal(on.end,off.end);
});
test('you hear a heavy arm and reach full, and your own blow is louder than the field, which steps back for it',()=>{
 const h=stageUp();Object.assign(h.me,{x:1300,y:900,angle:0});h.run(5,h.park);
 const foe=h.state.players.find(p=>p.team!==h.me.team),pin=()=>{h.park();Object.assign(foe,{x:1352,y:900,hp:foe.maxHp,protection:0,stun:.2,attack:null,vx:0,vy:0});};
 h.press('KeyD');h.run(2,pin);h.lift('KeyD');h.sounds.length=0;h.press('Space');h.run(80,pin);
 for(const kind of ['ready','full'])assert.equal(h.sounds.filter(s=>s.kind===kind).length,1,kind+' is heard once');
 h.sounds.length=0;h.lift('Space');h.run(30,pin);const mine=h.sounds.filter(s=>s.own&&s.kind==='finish');assert.equal(mine.length,1);assert.equal(mine[0].volume,1);
 assert.equal(h.sounds.filter(s=>!s.own&&s.kind==='hit').length,0,'and the battle does not say it again');
 h.run(40,pin);const theirs=()=>{h.sounds.length=0;h.state.effects.push({id:++h.state._nextId,kind:'hit',x:h.me.x-300,y:h.me.y,radius:24,team:h.me.team,life:.3});h.run(1,pin);return h.sounds.find(s=>!s.own)?.volume;};
 const calm=theirs();h.run(10,pin);h.hits.show.add(blow(h,foe.x,foe.y),h.me);const loud=theirs();assert.ok(calm>.5&&loud<calm/2,`${calm} on a quiet field, ${loud} under your own blow`);
});
test('with shake or flashing turned off the view is never pushed about',()=>{
 for(const [shake,flash,pushed] of [[1,true,true],[0,true,false],[1,false,false]]){
  const h=stageUp({shake,flash});Object.assign(h.me,{x:1300,y:900});h.run(5,h.park);h.hits.show.add(blow(h,h.me.x+50,h.me.y),h.me);h.moved.length=0;h.run(12,h.park);
  // Every frame starts by moving to the middle of the screen. A push comes straight after it.
  const push=h.moved.filter((m,i)=>i&&h.moved[i-1][0]===h.width/2&&h.moved[i-1][1]===h.height/2&&Math.abs(m[0])<40).map(m=>Math.abs(m[0])),most=Math.max(0,...push);
  assert.equal(most>2,pushed,`shake ${shake}, flashing ${flash}: pushed ${most.toFixed(1)}`);
 }
});
test('while the picture is held it is left alone, and the little map is painted one frame in three',()=>{
 const h=stageUp();Object.assign(h.me,{x:1300,y:900});h.run(9,h.park);h.wiped.length=0;h.run(30,h.park);assert.equal(h.wiped.length,10,'the map, over thirty frames');
 h.hits.show.add(blow(h,h.me.x+50,h.me.y),h.me);h.run(1,h.park);assert.ok(h.hits.held);h.moved.length=0;let still=0;
 h.run(12,()=>{h.park();if(h.hits.held)still++;});
 assert.ok(still>=4,'held for '+still);
 // Every frame that is drawn moves to the middle of the screen once.
 const frames=h.moved.filter(m=>m[0]===h.width/2&&m[1]===h.height/2).length;assert.ok(frames>=5&&frames<=12-still+1,`${frames} of 12 frames drawn, ${still} held`);
});
test('the thumb button says when to let go',()=>{
 const h=stageUp({screen:SCREENS[2]}),b=h.nodes.find(n=>n.className==='ck-thumb ck-thumb-atk'),thumb=k=>{for(const f of b.on[k])f({pointerId:5,preventDefault(){}});};
 h.run(5,h.park);assert.equal(b.textContent,'Swing');thumb('pointerdown');h.run(20,h.park);assert.equal(b.textContent,'Swing','not yet');h.run(50,h.park);assert.equal(b.textContent,'Let go!');
 thumb('pointerup');h.run(5,h.park);assert.equal(b.textContent,'Swing');
});
test('without the file the Front plays on as before',()=>{const h=stageUp({hits:false});h.press('Space');h.run(120,h.park);assert.ok(h.state.elapsed>1.5);assert.equal(h.hits,null);});
test('the page loads it before the battle screen, and knows every sound it asks for',()=>{
 const at=name=>page.indexOf('src="game/'+name+'"');assert.ok(at('front-hits.js')>at('herald.js')&&at('front-hits.js')<at('mass-battle-ui.js'));
 const map=/const sound=\{([\s\S]*?)\}\[effect\.kind\]/.exec(page)[1].replace(/\/\/.*$/gm,''),known=vm.runInNewContext('({'+map+'})'),sfx=page.slice(page.indexOf('function sfx('),page.indexOf('\n/* ---------- map'));
 const asked=[...Object.values(Hits.FEEL).flatMap(f=>f.sound.map(s=>s[0])),'ready','full','whiff','crumble','ouch','siege','defeat','guardBreak','parry','block'];
 for(const k of asked){assert.ok(known[k],'no sound for '+k);assert.ok(sfx.includes(`k==='${known[k]}'`),known[k]+' is not a sound the game has');}
});
