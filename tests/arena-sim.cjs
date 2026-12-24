'use strict';
// Plays whole arena rounds in Node with scripted players, for the bot tests and
// for qa/bot-levels.cjs. The rules, the bots and the arenas are the page's own
// source. Only drawing, sound and menus are left out.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const games=['mass-battle','weapons','chaos','send-off','warnings','controls','input-aim','preferences','difficulty','bot-wits','big-swing','team-marks','roster','seats','flock-fx','kitchens','kitchen-tricks','pantry-upgrades','foes','horde','hen-attacks','boss-acts','foe-acts','pantry-powers','oven-watch'];
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// Stands in for the page, the canvas and the sound desk.
const nothing=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='length'?0:k==='then'?undefined:nothing,apply:()=>nothing,construct:()=>nothing,set:()=>true});
function open(root=path.join(__dirname,'..'),patch=code=>code){
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
 const code=page.slice(page.indexOf("const cv=document.getElementById('game')"),page.indexOf('/* ---------- drawing'));
 const c=vm.createContext({console,localStorage:{getItem:()=>null,setItem(){}},performance:{now:()=>0},crypto:{randomUUID:()=>'round'},Image:nothing,document:new Proxy({},{get:(t,k)=>k==='hidden'?false:nothing})});
 c.window=c;
 const run=(source,name)=>{for(let i=0;i<400;i++)try{return vm.runInContext(source,c,{filename:name})}catch(e){const m=/^(\w+|\$) is not defined$/.exec(e.message);if(e.name!=='ReferenceError'||!m)throw e;c[m[1]]=nothing;}};
 for(const name of games){const file=path.join(root,'game',name+'.js');if(fs.existsSync(file))run(fs.readFileSync(file,'utf8').replace(/typeof module/g,'typeof no_module'),name);}
 // One scope for the whole script, as in the page. Names it lacks become nothing.
 const world=vm.runInContext('globalThis',c);
 c.__scope=new Proxy({},{has:(t,k)=>typeof k==='string'&&!(k in world),get:(t,k)=>k===Symbol.unscopables?undefined:nothing});
 // Held as plain names so a round does not look each one up through the scope.
 const held=['Math','Object','Number','Array','String','JSON','Set','Map','WeakMap','Float32Array','Int16Array','performance','document',...Object.keys(c).filter(k=>/^CK/.test(k)),'undefined'].join();
 const arena=run('(function(){with(__scope){return (function('+held+'){let paused=false;'+patch(code)+'\n;return {newGame,update,botInput,initArenaChaos,startSwing,bigReach,bigPatch,cfg,keys,DIFFS,MODES,NAMES,OY,get T(){return T},get G(){return G},set G(v){G=v},set SEATS(v){SEATS=v}};})('+held+')}})()','index.html');
 arena.random=f=>{world.Math.random=f;};arena.world=world;return arena;
}
const maps=['courtyard','frost','factory','dungeon','roof','bog'],HALF=Math.PI/4;
const turn=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
const up=o=>!o.dead&&!(o.falling>0);
// What was on the screen, so a scripted player can react as late as a person.
const picture=G=>({clock:G.clock,all:G.ents.map(o=>({id:o.id,x:o.x,y:o.y,vx:o.vx,vy:o.vy,ok:up(o)&&!o.chick&&!o.fx.ghost,team:o.team,strike:o.strikeId||0,shield:o.blocking,stunned:o.stun>0,charging:o.charge>0,hp:o.hp,safe:o.protect>0,size:(o.fx.giant?1.65:1)*(o.fx.big?1.5:1),face:o.face}))});
function walk(K,a){ // The nearest of the eight keyboard directions.
 K.KeyW=K.KeyA=K.KeyS=K.KeyD=false;if(a===null)return;const i=((Math.round(a/HALF)%8)+8)%8;
 if(i===7||i<2)K.KeyD=true;if(i>0&&i<4)K.KeyS=true;if(i>2&&i<6)K.KeyA=true;if(i>4)K.KeyW=true;
}
const rivals=(pic,me)=>pic.all.filter(o=>o.id!==me.id&&o.ok&&!(o.team&&o.team===me.team));
function nearest(pic,me){let best=null;for(const o of rivals(pic,me)){const d=Math.hypot(o.x-me.x,o.y-me.y);if(!best||d<best.d)best={o,d,a:Math.atan2(o.y-me.y,o.x-me.x)}}return best;}
const players={
 // Walks to the nearest knight and swings. Nothing else.
 masher:()=>{let f=0;return{late:5,step(me,pic,K,clear){f++;const n=nearest(pic,me);if(!n){walk(K,null);K.KeyF=false;return}
  walk(K,n.d>54?clear(n.a):n.d>30?n.a:null);K.KeyF=n.d<96&&(f%8)<4;}}},
 // Swings on a beat and hides behind the shield in between. Never looks at anybody.
 rhythm:()=>{let f=0;return{late:13,step(me,pic,K,clear){f++;K.ShiftLeft=false;const n=nearest(pic,me);if(!n){walk(K,null);K.KeyF=K.KeyE=false;return}
  const beat=f%36,close=n.d<120;walk(K,n.d>56?clear(n.a):n.d>25?n.a:null);K.KeyF=close&&beat<4;K.KeyE=close&&beat>=12&&beat<34&&!me.wpn;}}},
 // Swings as soon as he can and hides whenever he cannot.
 hider:()=>{let f=0;return{late:13,step(me,pic,K,clear){f++;K.ShiftLeft=K.KeyE=K.KeyF=false;const n=nearest(pic,me);if(!n){walk(K,null);return}
  walk(K,n.d>56?clear(n.a):n.d>25?n.a:null);if(!me.wpn&&me.atkCd>.05&&me.swing<=0&&n.d<115&&me.guard>.3)K.KeyE=true;else K.KeyF=n.d<92&&f%8<4;}}},
 // Dashes at the nearest knight whenever he can, swinging all the way.
 dasher:()=>{let f=0;return{late:6,step(me,pic,K,clear,open){f++;K.KeyE=K.ShiftLeft=false;const n=nearest(pic,me);if(!n){walk(K,null);K.KeyF=false;return}
  walk(K,n.d>56?clear(n.a):n.d>30?n.a:null);K.ShiftLeft=me.dashCd<=0&&n.d>80&&n.d<200&&open(n.a,60)&&open(n.a,120);K.KeyF=n.d<130&&f%10<4;}}},
 // The same idea from someone who has never held a controller.
 clumsy:r=>{let f=0,a=null,go=false;return{late:20,step(me,pic,K,clear){f++;if(f%18===1){const n=nearest(pic,me);go=!!n&&n.d<100;a=n&&n.d>58?n.a+(r()<.15?(r()-.5)*2.4:0):null;}
  walk(K,a===null?null:clear(a));K.KeyF=go&&f%26<5;}}},
 // Blocks while his sword recovers, answers a hit on the shield, steps out of the
 // next swing and dashes in. 230 ms behind the screen, and he misjudges some.
 skilled:r=>{let f=0,out=0,wait=0,cover=0,again=0,guard=1.5,answer=0,wrong=false;const strike={},beat={};return{late:14,step(me,pic,K,clear,open,now){f++;K.KeyE=K.ShiftLeft=K.KeyF=false;
  for(const o of pic.all)if(o.strike&&o.strike!==strike[o.id]){strike[o.id]=o.strike;beat[o.id]=pic.clock}
  let n=null;for(const o of rivals(pic,me)){if(o.safe)continue;const x=o.x+o.vx*.18,y=o.y+o.vy*.18,d=Math.hypot(x-me.x,y-me.y),score=d+(o.hp-1)*40-(o.stunned?30:0);if(!n||score<n.score)n={o,d,score,a:Math.atan2(y-me.y,x-me.x)}}
  if(!n){const m=nearest(pic,me);walk(K,m&&m.d<120?clear(m.a+Math.PI):null);return}
  if(f%30===1)wrong=r()<.12;
  const o=n.o,far=68*o.size,since=now-(beat[o.id]??-9),facing=Math.abs(turn(Math.atan2(me.y-o.y,me.x-o.x),o.face))<1.2,threat=facing&&!o.stunned&&n.d<far+26&&!wrong,ready=me.atkCd<=.03;
  if(me.wpn){walk(K,n.d>150?clear(n.a):Math.abs(turn(n.a,me.face))>.3?n.a:null);K.KeyF=(f%8)<4;return}
  if(me.blocking&&me.guard<guard-.2)answer=now+.4;guard=me.guard;
  if(answer>now&&ready){cover=0;walk(K,n.d>50?n.a:null);K.KeyF=n.d<far+14&&(f%6)<3;return}
  if(ready&&threat&&since>.5&&now>again&&now>cover&&!o.shield&&!o.charging){again=now+.7;if(r()<.1)cover=now+.5}
  if(now<cover&&n.d<far+40&&me.guard>.35||threat&&!ready&&me.guard>.35){walk(K,n.a);K.KeyE=true;return}
  if(o.shield&&ready&&!wrong){walk(K,n.d<far+6?clear(n.a+Math.PI):null);return}
  if(threat&&since>.42&&since<.75&&n.d>far-14&&now>wait){wait=now+.8;out=now+.2}
  if(now<out){walk(K,clear(n.a+Math.PI));return}
  if(me.dashCd<=0&&n.d>90&&n.d<185&&open(n.a,110)&&r()<.2){walk(K,n.a);K.ShiftLeft=true;return}
  if(me.dashAtkT>0){walk(K,n.a);K.KeyF=true;return}
  walk(K,n.d>52?clear(n.a):n.d>30?n.a:null);K.KeyF=n.d<far+8&&(f%8)<4;
 }}}
};
// One round. player: a name above, or nothing for bots alone. knights: 2 for a duel.
function round(arena,{seed,diff,player,map=maps[seed%6],mode='ffa',length=180,chaos='normal',knights,tune,watch}){
 arena.random(seeded(seed));const own=seeded(seed^0x5bd1e995),{cfg,keys}=arena;
 Object.assign(cfg,{players:player?1:0,map,mode,diff,length,chaosSpeed:chaos,teamSplit:false});
 arena.newGame(false);arena.initArenaChaos();const G=arena.G;
 if(!G.ents.length)throw Error('Nobody turned up. A new game/ file is probably missing from the list at the top.');if(tune)G.diff={...G.diff,...tune};
 if(knights){G.ents.sort((a,b)=>(b.human?1:0)-(a.human?1:0));G.ents.length=knights;G.ents.forEach((e,i)=>e.id=i);G.spawnT=G.mayhemAt=G.norrAt=1e9;G.steveDone=true;for(const p of G.pads){p.item=null;p.cd=1e9}}
 for(const k in keys)keys[k]=false;
 const me=player?G.ents.find(e=>e.human):null,brain=me&&players[player](own),seen=[];
 const tile=(x,y)=>G.grid[Math.floor((y+4-arena.OY)/arena.T)]?.[Math.floor(x/arena.T)]??'#',bad=(x,y)=>'oL#hw'.includes(tile(x,y));
 const open=(a,d)=>!bad(me.x+Math.cos(a)*d,me.y+Math.sin(a)*d);
 const clear=a=>{for(const d of [0,.8,-.8,1.6,-1.6,2.4,-2.4]){const q=Math.round((a+d)/HALF)*HALF;if([26,52,74].every(r=>open(q,r)))return q}return a}; // People walk round a pit they can see.
 const frames=Math.round(length*60)-2;let f=0,near=0,gang=0,looks=0;
 for(;f<frames&&!G.over;f++){
  if(me){seen.push(picture(G));if(seen.length>brain.late+1)seen.shift();if(up(me))brain.step(me,seen[0],keys,clear,open,G.clock);else for(const k in keys)keys[k]=false;
   if(f%30===0&&up(me)){const n=G.ents.filter(e=>e!==me&&up(e)&&e.ai.target===me&&Math.hypot(e.x-me.x,e.y-me.y)<150).length;looks++;near+=n;gang+=n>2}}
  arena.update(1/60);if(watch)watch(G,f);
 }
 const order=G.ents.slice().sort((a,b)=>b.score-a.score||a.deaths-b.deaths),kos=G.log.filter(e=>e.k==='ko'),bots=G.ents.filter(e=>!e.human);
 return {seed,map,diff,mode,player:player||null,perMinute:kos.length/(f/3600),stats:G.stats,botAverage:bots.reduce((n,e)=>n+e.score,0)/bots.length,by:Object.fromEntries(bots.map(e=>[e.name,e.score])),
  ...(me?{place:order.indexOf(me)+1,score:me.score,deaths:me.deaths,best:Math.max(...bots.map(e=>e.score)),near:near/looks,gang:gang/looks}:{})};
}
module.exports={open,nothing,seeded,players,round,maps};
