// The whole Faction Front screen, run frame by frame on a stand-in canvas, so a
// caption that stops reaching the player or stops minding him is noticed.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Core=require('../game/mass-battle.js'),H=require('../game/herald.js'),Art=require('../game/faction-art.js');
const source=fs.readFileSync(require.resolve('../game/mass-battle-ui.js'),'utf8');
const page=fs.readFileSync(process.env.CK_PAGE||require.resolve('../index.html'),'utf8').replace(/\r/g,'');
const connect=page.slice(page.indexOf('massBattleUI=CKMassBattleUI.connect({')),wired=start=>{const a=connect.indexOf('\n  '+start+':');assert.ok(a>0,start+' is connected');return connect.slice(a,connect.indexOf('\n',a+1)).trim().replace(/,$/,'');};

// Any drawing call may be made. It keeps the words that were written.
function pen(words=[]){
 const own={measureText:s=>({width:String(s).length*20}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillText:s=>words.push(String(s)),getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),getImageData:()=>({data:[]})};
 return new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>undefined,set:(o,k,v)=>{o[k]=v;return true;}});
}
function stageUp({mode='ctf',width=1280,height=720,top=74,foot=640}={}){
 let now=1000,queue=[];const words=[],painted=[],labels=[],nodes=[],listeners={},back=new Map(),stage=H.stage(),SET={herald:true,shake:1,flash:true},screens=[];
 const box=(t,b)=>({top:t,bottom:b,left:0,right:width,width,height:b-t});
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.on={};this.hidden=false;this.value='';this.scrollTop=0;this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){},contains:()=>false};nodes.push(this);}
  set textContent(v){this.text=String(v);this.children=[];}
  get textContent(){return (this.text||'')+this.children.map(c=>c.textContent).join(' ');}
  get firstElementChild(){return this.children[0];}
  get clientHeight(){return this.className==='ck-battle-table-wrap'?200:height;}
  append(...a){for(const x of a){this.children.push(x);x.parentElement=x.parentNode=this;}}
  prepend(...a){this.append(...a);}
  appendChild(x){this.append(x);return x;}
  replaceChildren(...a){this.text='';this.children=[];this.append(...a);}
  setAttribute(k,v){this.attributes[k]=v;}
  removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,f){this.on[k]=f;}
  dispatchEvent(){return true;}
  focus(){document.activeElement=this;}
  contains(x){for(let n=x;n;n=n.parentElement)if(n===this)return true;return false;}
  closest(s){for(let n=this;n;n=n.parentElement)if('.'+n.className===s)return n;return null;}
  matches(){return false;}
  getContext(){return this.pen||=pen(this.className==='ck-battle-canvas'?words:[]);}
  getClientRects(){return [1];}
  getBoundingClientRect(){
   if(this.tagName==='TR'){const w=this.closest('.ck-battle-table-wrap'),i=this.parentElement.children.indexOf(this);return box(100+i*40-w.scrollTop,140+i*40-w.scrollTop);}
   return this.className==='ck-battle-table-wrap'?box(100,300):this.className==='ck-battle-score'?box(10,top):this.className==='ck-battle-bottom'?box(foot,height):box(0,this.className==='ck-battle-objective'?top:height);
  }
  querySelector(s){return this.children.find(c=>c.tagName===s.toUpperCase())||this.children.map(c=>c.querySelector(s)).find(Boolean);}
  querySelectorAll(){return [];}
 }
 const document={activeElement:null,hidden:false,createElement:t=>new Element(t),addEventListener:(k,f)=>{listeners[k]=f;},removeEventListener(){}};document.body=new Element('body');
 // Scenery and models have tests of their own. Here only the names and the tasks matter.
 const art=new Proxy({},{get:(_,k)=>['labels','flagTask','siegeTask','waterDepth'].includes(k)?Art[k]:k==='attendants'?()=>[]:['landscape','available','bastions','eaves','mantle','district','previews'].includes(k)?undefined:()=>true});
 const props=new Proxy({marker:(c,x,y,label,color,below)=>labels.push({x,y,label,below})},{get:(o,k)=>k in o?o[k]:['seal','court','harvest','lantern','vale','inlays','crossingCast'].includes(k)?{naturalWidth:1}:k==='drawSteve'?undefined:()=>true});
 const herald={...H,paint:(c,x,o)=>{painted.push({call:x.call,y:o.y,half:x.half,hop:x.hop,at:now,seen:labels.at(-1)});return H.paint(c,x,o);}};
 const c={document,innerWidth:width,innerHeight:height,CKControls:require('../game/controls.js'),CKHerald:herald,CKFrontNews:require('../game/mass-battle-news.js'),CKFactionArt:art,CKTournamentArt:props,CKRenderer:{...require('../game/renderer.js'),paving:{naturalWidth:1},pave:()=>{},frameGuard:()=>f=>{f();return true;},protectLoop:(_,f)=>f},CKMassBattle:Core,CKInputAim:{stick:()=>null},console,performance:{now:()=>now},location:{protocol:'file:',search:'?qa'},navigator:{getGamepads:()=>[]},Event:class{},addEventListener(){},removeEventListener(){},requestAnimationFrame:f=>queue.push(f),cancelAnimationFrame(){},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},
  heraldStage:stage,SET,screenReturn:back,showScreen:id=>screens.push(id)};
 vm.runInNewContext(source,c);
 const options=vm.runInNewContext('({'+wired('herald')+','+wired('onFriends')+',renderKnight:()=>-78})',c);
 const api=c.CKMassBattleUI.connect(options);api.open();api.qa.startPractice({mode,teamSize:20,role:'vanguard'});
 const state=api.qa.practiceState(),me=state.players.find(p=>!p.bot);
 // Nobody else plays, so the only news is the news each test makes.
 const run=seconds=>{for(let i=0;i<seconds*60;i++){me.hp=me.maxHp;for(const p of state.players)if(p!==me&&!p.busy){p.x=p.team==='custardia'?200:3000;p.y=1700;}now+=1000/60;for(const f of queue.splice(0))f(now);}};
 const press=code=>{let stopped=false;listeners.keydown({code,key:code,preventDefault(){stopped=true;},stopImmediatePropagation(){}});return stopped;};
 // Where the player sees his knight, worked out from the camera and not from the caption's own sums.
 const knight=()=>{const v=api.qa.aimState(),y=n=>(n-v.camera.y)*v.zoom+v.height/2;return {top:y(me.y-88),bottom:y(me.y+28)};};
 const button=text=>[...nodes].reverse().find(n=>n.tagName==='BUTTON'&&n.textContent===text);
 return {api,state,me,run,press,knight,button,painted,words,labels,nodes,screens,back,stage,modal:nodes.find(n=>n.className==='ck-battle-modal'),clear:()=>{painted.length=words.length=0;}};
}
const over=(p,k)=>Math.min(p.y+p.half,k.bottom)-Math.max(p.y-p.half,k.top);

test('a goal in Faction Front reaches the player as a caption on the battlefield',()=>{
 const h=stageUp();h.run(.5);assert.equal(h.painted.length,0,'a quiet field says nothing');
 h.state.scores[h.me.team]=1;h.run(.5);
 assert.equal(h.stage.live?.call,'scored');assert.ok(h.painted.length>20,'drawn on every frame');assert.ok(h.words.includes('GET IN!')&&h.words.includes('We lead 1 to 0'),'and in words');
 h.run(3);h.clear();h.run(.5);assert.equal(h.painted.length,0,'and it goes away again');
});
test('a caption hops over your knight when he runs into the top lane, and never slides through him',()=>{
 const h=stageUp(),sides=new Set();let worst=-1e9,faded=false;Object.assign(h.me,{x:900,y:460});h.run(1);h.state.scores[h.me.team]=1;
 for(let i=0;i<130;i++){
  h.me.y=Math.max(236,h.me.y-4);h.run(1/60);const p=h.painted.at(-1),k=h.knight();if(!p)continue;
  worst=Math.max(worst,over(p,k));sides.add(p.y<(k.top+k.bottom)/2);if(p.hop!==undefined&&p.hop<.05)faded=true;
 }
 assert.equal(sides.size,2,'he really did push it to his other side');assert.ok(worst<=2,'it covered him by '+worst.toFixed(0));assert.ok(faded,'it fades in on the far side');
});
// The biggest and the smallest of each kind of caption. Each screen gives the foot of the score and the top of
// the health panel or the key hints.
const SCREENS=[[1280,720,74,640],[932,430,115,358],[844,390,115,318],[667,375,115,303],[568,320,115,248],[390,844,132,685]];
test('on every screen, in every lane, no caption covers your knight, his YOU label or the score',()=>{
 for(const [width,height,top,foot] of SCREENS){
  const h=stageUp({width,height,top,foot}),v=()=>h.api.qa.aimState();
  for(const y of [236,300,420,560,900,1250,1500,1564])for(const call of ['mygoal','hens','pinched','bonk','double','pielimanjaro']){
   h.stage.clear();Object.assign(h.me,{x:900,y});h.run(.4);h.clear();h.labels.length=0;
   h.stage.offer({call,by:'news',n:3,tint:'#ffd75a',...(H.NEWS[call]?{note:'We lead 1 to 0'}:{})});h.run(.3);
   const p=h.painted.at(-1),k=h.knight(),l=h.labels.filter(l=>l.label==='YOU').at(-1),at=n=>(n-v().camera.y)*v().zoom+height/2,where=`${call} on ${width}x${height} with the knight at ${y}`;
   assert.ok(p,where+' is not shown at all');
   assert.ok(over(p,k)<=2,`${where} covers him by ${over(p,k).toFixed(0)}`);
   const tag=l.below?{top:at(l.y-34),bottom:at(l.y-6)}:{top:at(l.y-24),bottom:at(l.y+2)};
   assert.ok(over(p,tag)<=2,`${where} covers his label by ${over(p,tag).toFixed(0)}`);
   assert.ok(p.y-p.half>=top&&p.y+p.half<=foot,where+' runs under the score or the health panel');
  }
 }
});
test('the YOU label stays above him on a walk up the field, and drops below him only at the top rail',()=>{
 const h=stageUp({width:844,height:390,top:115,foot:318});Object.assign(h.me,{x:900,y:1200});h.run(1);h.labels.length=0;
 for(let i=0;i<60;i++){h.me.y-=6;h.run(1/60);}
 assert.ok(h.labels.length>50&&h.labels.every(l=>!l.below));
 h.me.y=200;h.run(1.5);assert.equal(h.labels.at(-1).below,true);
});
test('the hens keep their moment: a caption stays off the two of them as well',()=>{
 for(const y of [1000,1040,1090,1150]){
  const h=stageUp(),[a,b]=['custardia','rice'].map(t=>h.state.players.find(p=>p.bot&&p.team===t));Object.assign(h.me,{x:1500,y});h.run(1);
  for(const [p,x] of [[a,1250],[b,1950]])Object.assign(p,{x,y:900,hp:1e9,maxHp:1e9,busy:true});
  h.state.flags.forEach((f,i)=>Object.assign(f,{carrier:(i?a:b).id,x:i?1250:1950}));h.state.standoff=Core.standoff.hens-.01;h.run(.1);
  assert.equal(h.stage.live?.call,'hens');let frames=0;
  for(let i=0;i<110;i++){
   h.run(1/60);const p=h.painted.at(-1),v=h.api.qa.aimState();
   for(const f of h.state.flags)if(f.carrier==='hen'&&Math.abs(f.x-v.camera.x)<420){frames++;const at=n=>(n-v.camera.y)*v.zoom+720/2;assert.ok(over(p,{top:at(f.y-95),bottom:at(f.y+15)})<=2,`the hen is under the caption, with the knight at ${y}`);}
   assert.ok(over(p,h.knight())<=2);
  }
  assert.ok(frames>60,'the hens ran past');
 }
});
test('the last shout gets a breath before the results cover it',()=>{
 const h=stageUp();h.run(.5);h.state.status='finished';h.state.winner=h.me.team;h.state.scores[h.me.team]=3;h.clear();
 h.run(1.2);assert.equal(h.modal.hidden,true,'the results wait');assert.ok(h.words.includes("THAT'S YOUR LOT!"));
 h.run(1);assert.equal(h.modal.hidden,false,'and then they open');
});
test('the scoreboard opens at your own line, and the arrow keys move it',()=>{
 const h=stageUp();h.run(.3);h.me.score=-1;h.run(.1);h.press('Tab');assert.equal(h.modal.hidden,false);
 const wrap=h.nodes.filter(n=>n.className==='ck-battle-table-wrap').at(-1),mine=h.nodes.filter(n=>n.dataset.local==='true').at(-1),seen=()=>{const r=mine.getBoundingClientRect(),b=wrap.getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom;};
 assert.ok(wrap.scrollTop>0&&seen(),'your line is in view, though you are last of forty');
 const from=wrap.scrollTop;assert.equal(h.press('ArrowUp'),true);assert.ok(wrap.scrollTop<from,'up shows the line above');
 const up=wrap.scrollTop;h.press('ArrowDown');assert.equal(wrap.scrollTop,from,'and down goes back');h.press('PageUp');assert.ok(wrap.scrollTop<up-100,'a page is a big step');
});
test('Share a Quick Brawl leaves the battlefield and opens the screen for friends',()=>{
 const h=stageUp(),share=h.button('Share a Quick Brawl');assert.ok(share,'the button is there');
 share.onclick();assert.equal(h.api.active(),false);assert.deepEqual(h.screens,['friendsRoute']);assert.equal(h.back.get('friendsRoute'),'front','Back returns to Faction Front');
 assert.match(page,/id="friendsRoute"/,'and that screen exists');
});
