// Hens that fight back, on Hot and Extra hot. Mild never gets past the first line of any rule here.
// CROSS HENS turn on a knight who only half finished the job, EGG THROWERS boot one from the back,
// and a PILE-ON puts two or three on one helmet. Everything a hen is up to sits on the hen (b.act)
// and everything the kitchen floor remembers sits on the watch (s.fury). Both are plain JSON.
(function(root){
'use strict';
const rules=root.CKHorde;
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cream='#ffefdb',gold='#ffdc88',rose='#ff9583';
// The only numbers that differ between the two heats. Every tell is longer than a person needs to
// react, and rest is the breather one knight gets before any of these may pick on them again.
// Nothing about the timing of an attack ever depends on who it is for. How many hens fancy it does: a knight who is
// putting them away gets the star treatment. That is the star line of each heat, and solo is the star with nobody to share it.
const heated=({star,solo,...p})=>Object.freeze({...p,star:Object.freeze({...p,...star}),solo:Object.freeze({...p,...star,...solo})});
const HEAT=Object.freeze([
 null,
 heated({puff:.6,run:200,chase:3.2,wind:.55,leap:560,fly:.37,each:1,all:3,goes:1,ally:3,mate:4,born:5,spite:0,gap:1.5,rest:2.7,reach:48,nip:2,
  wiggle:.9,lay:.42,arc:1.05,again:2.7,air:1,bored:10,ready:.72,jump:.44,crew:2,hold:1.8,lull:7,
  star:{each:3,mate:1,gap:.2,rest:.4,reach:220,nip:.6},
  // Hens that flounce off for a run-up are hens that are not pecking you. For a good player alone the armoured ones stay put.
  solo:{stout:1,reach:340,nip:.35}}),
 heated({puff:.5,run:228,chase:4.2,wind:.44,leap:600,fly:.36,each:2,all:5,goes:2,ally:2,mate:2,born:3,spite:1,gap:.4,rest:.6,reach:70,nip:1,
  wiggle:.65,lay:.34,arc:.92,again:1.7,air:2,bored:12,ready:.56,jump:.4,crew:3,hold:1.6,lull:5,
  star:{each:3,mate:1,gap:.2,rest:.3,reach:150}})
]);
const LINES=Object.freeze({
 cross:'That hen is cross! Dodge its flying peck, then bonk it.',
 eggs:'Egg! Step off the mark, or Swing to bat it back.',
 pile:'Pile-on! Dash or Swing to shake them off.'
});
const heat=s=>s.phase==='attack'?HEAT[s.spice]:null;
const own=s=>s.fury??={serial:0,lull:3,rest:[],falls:[],dry:[],feet:[],hearts:[],egged:[],barged:[],hats:[],eggs:[],yolk:[],taught:{},teach:0};
const doing=(b,kind,...steps)=>b.act?.kind===kind&&(!steps.length||steps.includes(b.act.step));
const YOLK=46,HELMET=[[-18,51],[18,53],[0,72]];
// How wide a pile-on lands, and how long they are up there before anything can shift them.
const LAND=62,GRIP=.6;
// The last moments of a jump. A swing that starts in here meets them on the way down.
const SWAT=.26;
// Hens seen off per fall before the flock takes a proper interest in you, and how many more for each friend playing:
// with fewer helpers about, everybody sees off more hens.
const STAR=9.5,FRIEND=3;
// A flying peck starts from between NEAR and FAR. Any closer and its arrow comes out of your own feet.
const NEAR=112,FAR=205,HOPS=3,HOP=.36;
// How much of a lesson's quiet time is left once it has been up long enough to read.
const READ=.8;
const clear=(b,e)=>distance(b,e)>=NEAR&&!(b.y<e.y&&Math.abs(b.x-e.x)<44&&e.y-b.y<150); // Straight behind a crest she needs a bit more.

function install(kit){
 const {api,hit,strike,message,exposed}=kit,{alive}=api;
 let stage=null; // The game being stepped. A sword only knows about the watch.
 const float=(x,y,t,c=cream)=>api.float?.(x,y,t,c),pluck=(x,y,n,a=null)=>api.pluck?.(x,y,n,a);
 const knight=(g,id)=>g.ents.find(e=>e.id===id&&alive(e));
 const busy=s=>!!s.boss&&['tell','rush','air'].includes(s.boss.state);
 // One of these attacks at a time on one knight, never on top of a boss charge, and never while the
 // knight has lost their feet. A crowd can chase you but it has to take turns.
 const open=(s,e)=>!(own(s).rest[e.id]>0)&&!busy(s)&&alive(e)&&exposed(e)&&!(e.stun>0)&&!(e.slip>0);
 // Nobody loses a heart to these in the moment after a spin, a slide or another hit.
 const steady=(s,e)=>(own(s).feet[e.id]??9)>=.35;
 // The flock talks. This is how many hens a knight sees off for each time they end up on the floor.
 const terms=(s,e)=>{
  const p=heat(s);if(!p||!e.human)return p;
  const f=own(s),mates=f.friends||0;
  return (e.score||0)/(1+(f.falls[e.id]||0))<STAR+FRIEND*mates?p:mates?p.star:p.solo;
 };
 const book=(s,e,n)=>{const f=own(s);f.rest[e.id]=Math.max(f.rest[e.id]||0,n)};
 const begin=(s,b,kind,step,t,e,more)=>{b.act={kind,step,t,who:e.id,n:++own(s).serial,age:0,...more};b.windTarget=null};
 function teach(s,kind){
  // How to spend wood comes first, and so does anything a boss is up to. So does a lesson still being read. This one can wait.
  const f=own(s);if(f.taught[kind]||f.lesson||busy(s)||s.loud>0||s.show>0&&/wood|stoke/.test(s.message))return;
  f.taught[kind]=1;f.lesson=kind;f.teach=0;message(s,LINES[kind],3.6);f.teach=2.2;
 }
 const landed=(kind,e,age)=>{api.note?.('hen-hit',{kind,id:e.id,human:e.human||0,warn:age})}
 // Off its feet, sliding, and a free hit until it finds them again.
 function spill(b,angle,speed,stun){
  b.act=null;b.windTarget=null;b.calm=Math.max(b.calm||0,6);b.stun=Math.max(b.stun||0,stun);b.shove=null;
  b.skid={x:Math.cos(angle)*speed,y:Math.sin(angle)*speed,t:.5};b.nose=Math.cos(angle)<0?-1:1;
 }
 const room=(s,p,e)=>{
  const mad=s.hens.filter(h=>h.hp>0&&doing(h,'cross')&&h.act.step!=='oven');
  return mad.length<p.all&&mad.filter(h=>h.act.who===e.id).length<p.each;
 };
 function anger(s,b,e,woke){
  if(!heat(s)||!e)return false;
  const p=terms(s,e);
  if(!rules.trick(s,'cross')||!alive(e)||b===s.boss||b.foe||b.hp<=0||b.act||b.calm>0)return false;
  if(distance(b,s.oven)<b.r+62)return false; // Beak in the oven. Too busy to take offence.
  if(p.stout&&b.type==='heavy')return false; // Armoured hens do not flounce for a star. They stay put and peck.
  if(!e.human&&b.id%p.ally)return false; // Allies get chased now and then. It is mostly about you.
  if(!room(s,p,e))return false;
  begin(s,b,'cross','puff',p.puff,e,{goes:p.goes});
  // Flounces off out of reach first, so there is a run-up and time to see it coming.
  let off=Math.atan2(b.y-e.y,b.x-e.x);
  // Backed against a gate or a wall? Straight over your head, then.
  const x=b.x+Math.cos(off)*130,y=b.y+Math.sin(off)*130;if(x>1140||x<90||y<165||y>725)off+=Math.PI;
  if(!woke)b.skid={x:Math.cos(off)*1000,y:Math.sin(off)*1000,t:.36,hop:.36};
  api.sound('bawk');api.note?.('hen-cross',{human:e.human||0});
  if(e.human)teach(s,'cross');
  return true;
 }
 function run(s,b,way,speed,dt){
  const v=speed*(b.sticky>0?.46:1);
  b.vx=Math.cos(way)*v;b.vy=Math.sin(way)*v;b.x+=b.vx*dt;b.y+=b.vy*dt;b.walk+=v*dt*.085;
  const wall=s.sites.find(q=>q.kind==='wall'&&q.hp>0&&distance(q,b)<52); // Over the top, not through it.
  if(wall)b.lift=Math.max(b.lift||0,34*Math.sin(Math.PI/2*(1-distance(wall,b)/52)));
 }
 // Somewhere to take a run-up from, as near as possible to the side she is already on. Over your head if need be.
 function perch(b,e){
  const at=Math.atan2(b.y-e.y,b.x-e.x);
  for(const turn of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,Math.PI]){
   const q={x:e.x+Math.cos(at+turn)*158,y:e.y+Math.sin(at+turn)*158};
   if(q.x>90&&q.x<1140&&q.y>172&&q.y<718&&clear(q,e))return q;
  }
  return null;
 }
 function crossStep(g,b,dt,p){
  const s=g.horde,a=b.act,e=knight(g,a.who);
  if(a.step==='oven'){ // If she cannot have you she will have the oven instead.
   b.face=Math.atan2(s.oven.y-b.y,s.oven.x-b.x);b.flutter=.35;
   if((a.t-=dt)<=0||distance(b,s.oven)<b.r+50){b.act=null;b.calm=6;return}
   run(s,b,b.face,p.run,dt);return;
  }
  if(!e&&a.step!=='leap'){b.act=null;b.calm=2;return}
  if(a.step==='puff'){
   b.vx=b.vy=0;b.face=Math.atan2(e.y-b.y,e.x-b.x);b.flutter=.55;
   if((a.t-=dt)<=0){a.step='run';a.t=p.chase}
  }else if(a.step==='run'){
   const d=distance(b,e)||1,turn=open(s,e);
   b.face=Math.atan2(e.y-b.y,e.x-b.x);b.flutter=.35;
   if(turn&&d<FAR&&clear(b,e)){
    a.step='wind';a.t=p.wind;a.age=0;b.vx=b.vy=0;book(s,e,p.wind+p.fly+terms(s,e).gap);api.sound('charge');return;
   }
   if((a.t-=dt)<=0){b.act=null;b.calm=5;return}
   if(turn&&d<FAR){ // Her go, and no room to take it. Hop back, or lose her nerve if you keep coming.
    const to=(a.hops=(a.hops??HOPS)-1)<0?null:perch(b,e);
    if(!to){b.act=null;b.calm=3;return}
    Object.assign(a,{step:'hop',left:a.t,h:HOP,sx:b.x,sy:b.y,tx:to.x,ty:to.y});api.sound('spring');return;
   }
   // Waiting its turn: strut round the knight instead of standing on their toes.
   const hold=d<150;run(s,b,b.face+(hold?(b.id%2?1.7:-1.7)*(d<NEAR?1.5:1):0),hold?95:p.run,dt);
  }else if(a.step==='hop'){
   const u=cap(1-(a.h-=dt)/HOP,0,1);
   b.vx=b.vy=0;b.x=a.sx+(a.tx-a.sx)*u;b.y=a.sy+(a.ty-a.sy)*u;b.lift=38*Math.sin(Math.PI*u);b.flutter=1;
   b.face=Math.atan2(e.y-b.y,e.x-b.x);if(u===1){a.step='run';a.t=a.left}
  }else if(a.step==='wind'){
   b.vx=b.vy=0;a.t-=dt;b.peckWind=cap(1-a.t/p.wind,0,1);b.flutter=.7;
   if(a.t>.2){ // The aim is settled for the last fifth of a second.
    b.face=Math.atan2(e.y-b.y,e.x-b.x);
    const d=distance(b,e);
    if(d<84){a.step='run';a.t=Math.max(p.chase*.5,1);return} // Rushed at. That puts her right off.
    if(d<NEAR+8){b.x=cap(b.x-Math.cos(b.face)*230*dt,80,1190);b.y=cap(b.y-Math.sin(b.face)*230*dt,165,725)} // Shuffles back while she aims.
   }
   if(a.t<=0&&!steady(s,e)){a.t=.1;return} // Too easy. Even a hen has standards.
   if(a.t<=0){a.step='leap';a.t=p.fly;a.met=[];api.sound('spring')}
  }else{
   a.t-=dt;
   b.vx=Math.cos(b.face)*p.leap;b.vy=Math.sin(b.face)*p.leap;b.x+=b.vx*dt;b.y+=b.vy*dt;
   b.lift=30*Math.sin(Math.PI*cap(1-a.t/p.fly,0,1));b.flutter=1;b.peckStrike=1;
   for(const q of g.ents){
    if(!alive(q)||a.met.includes(q.id)||distance(q,b)>b.r+(q.r||22)*.82)continue;
    a.met.push(q.id);
    const shield=exposed(q)&&api.blocks(q,b.x,b.y);
    // Dodged means dodged. Only a shield can step in for a friend.
    if(q.id!==a.who&&!shield||!exposed(q)||!shield&&!steady(s,q))continue;
    const before=q.hp,home=Math.atan2(b.y-q.y,b.x-q.x),age=a.age;
    strike(g,b,q,1,false,'took a flying peck to the visor');
    if(q.id!==a.who)message(s,'P'+(q.human||0)+' covered '+(e?.human?'P'+e.human:'a knight'),1.4);
    if(b.hp<=0)return;
    if(shield){spill(b,home,210,.9);return}
    if(q.hp<before||!alive(q)){landed('leap',q,age);float(q.x,q.y-60,'Peck!',rose)}
    const who=a.who,goes=a.goes-1;spill(b,home,130,.45);if(goes>0||p.spite)b.grudge={who,goes};return;
   }
   if(a.t<=0||b.x<70||b.x>1210||b.y<158||b.y>732){
    const again=a.goes-1,who=a.who;
    spill(b,b.face,310,1);if(again>0||p.spite)b.grudge={who,goes:again};
    pluck(b.x,b.y,8,b.face);api.sound('slip');float(b.x,b.y-44,'Whoops!');
    api.note?.('hen-missed',{kind:'leap',human:e?.human||0});
   }
  }
 }
 // Nearest knight, but a person counts as closer. Nobody asked the hens to be fair about that.
 const mark=(g,b,reach)=>g.ents.filter(e=>alive(e)&&distance(e,b)<reach).sort((a,c)=>distance(a,b)-(a.human?170:0)-(distance(c,b)-(c.human?170:0)))[0];
 function eggStep(g,b,dt,p){
  const s=g.horde,f=own(s),a=b.act;
  // Nobody left to hide behind. Three seconds of that and she comes down to join in.
  b.alone=!s.pending&&!s.boss&&!s.brood&&s.hens.filter(h=>h.hp>0&&!(h.eggs>0)).length<3?(b.alone||0)+dt:0;
  if(!a){
   const Z=root.CKKitchens,K=Z.of(s.kitchen);
   if(Z.gone(K,b)<K.throwAt-b.id%4*21||g.ents.some(e=>alive(e)&&distance(e,b)<76))return false; // Walks out, and pecks like the rest up close.
   b.bored=(b.bored||0)+dt;
   if(b.bored>p.bored||b.alone>3){b.eggs=0;if(b.alone>3)float(b.x,b.y-44,'Bored now.');return false}
   b.vx=b.vy=0;b.wait=Math.max(0,(b.wait||0)-dt);
   const e=mark(g,b,700);
   if(e)b.face=Math.atan2(e.y-b.y,e.x-b.x);
   if(!e||b.wait||!open(s,e))return true;
   const queue=f.eggs.filter(q=>q.back==null).length+s.hens.filter(h=>h.hp>0&&doing(h,'egg')).length;
   if(queue>=p.air)return true;
   begin(s,b,'egg','wiggle',p.wiggle,e);api.sound('bawk');
   if(e.human)teach(s,'eggs');
   return true;
  }
  const e=knight(g,a.who);b.vx=b.vy=0;
  if(!e){b.act=null;b.wait=.5;return true}
  const at=Math.atan2(e.y-b.y,e.x-b.x);
  if(a.step==='wiggle'){ // Bottom first. There is no dignified way to do this.
   b.face=at+Math.PI;b.flutter=.45;
   if((a.t-=dt)<=0){a.step='lay';a.t=p.lay;api.sound('landBomb')}
  }else if(a.step==='lay'){
   b.face=at+Math.PI*cap(a.t/p.lay*2-.6,0,1);b.peckWind=cap(1-a.t/p.lay,0,1);
   if((a.t-=dt)>0)return true;
   if(!open(s,e)){ // Somebody else has their attention. Wait for it, and in the end sit back down.
    if(a.age<4)a.t=.05;else{b.act=null;b.wait=.5}
    return true;
   }
   const lead=.32;
   f.eggs.push({id:++f.serial,from:b.id,who:e.id,sx:b.x+Math.cos(at)*20,sy:b.y+Math.sin(at)*20,x:b.x,y:b.y,z:0,t:0,fl:p.arc,back:null,
    tx:cap(e.x+cap((e.vx||0)*lead,-80,80),70,1120),ty:cap(e.y+cap((e.vy||0)*lead,-80,80),166,730)});
   book(s,e,p.arc+p.rest*.7);
   b.face=at;b.peck=.24;b.eggs--;b.act=null;b.wait=p.again;b.bored=0;
   api.sound('bash');pluck(b.x,b.y,4,at);api.note?.('hen-egg',{human:e.human||0});
  }
  return true;
 }
 // Where a batted egg does the most good: a clump of hens, roughly the way the knight is looking.
 function flock(s,e){
  let best=null,score=-1e9;
  for(const b of s.hens){
   const d=distance(b,e);if(b.hp<=0||b.lift>20||d>680)continue;
   const turn=Math.abs(Math.atan2(Math.sin(Math.atan2(b.y-e.y,b.x-e.x)-(e.face||0)),Math.cos(Math.atan2(b.y-e.y,b.x-e.x)-(e.face||0))));
   const n=s.hens.filter(h=>h.hp>0&&distance(h,b)<84).length*95-d*.22-turn*55+(b.eggs>0?45:0);
   if(n>score){score=n;best=b}
  }
  return best||{x:cap(e.x+Math.cos(e.face||0)*240,70,1210),y:cap(e.y+Math.sin(e.face||0)*240,166,730)};
 }
 function sendBack(g,q,e){
  const to=flock(g.horde,e);
  Object.assign(q,{back:e.id,sx:q.x,sy:q.y,z0:q.z,t:0,fl:.5,tx:to.x,ty:to.y});
  api.sound('volley');api.spark(q.x,q.y-q.z);float(e.x,e.y-66,'Return to sender!',gold);
  api.note?.('hen-returned',{human:e.human||0});
 }
 function splat(g,q){
  const s=g.horde,f=own(s);
  api.sound('blob');api.spark(q.tx,q.ty);
  if(q.back!=null){
   const e=g.ents.find(e=>e.id===q.back);let n=0;
   for(const b of waveTargets(s))if(b.hp>0&&b.state!=='air'&&distance(b,{x:q.tx,y:q.ty})<(b===s.boss?96:84)){
    const away=Math.atan2(b.y-q.ty,b.x-q.tx);n++;
    hit(s,b,1,null,e);if(b.hp>0&&b!==s.boss)spill(b,away,230,.9);
   }
   if(n>1)float(q.tx,q.ty-40,n>2?'Full English!':'Omelette!',gold);
  }else for(const e of g.ents){
   if(!alive(e)||distance(e,{x:q.tx,y:q.ty})>YOLK||!exposed(e))continue;
   if(api.blocks(e,q.sx,q.sy)){
    if(api.parry(e)){api.block(e,e.x,e.y-20,true);e.riposte=api.riposteTime??1.5;g.stats.parries++;q.x=q.tx;q.y=q.ty;q.z=26;sendBack(g,q,e);return false}
    e.guard=Math.max(0,e.guard-.28);api.block(e,e.x,e.y-20,false);continue;
   }
   f.egged[e.id]=1.7;if(!steady(s,e))continue;
   const before=e.hp;
   api.damage(e,null,1,{dx:q.tx-q.sx,dy:q.ty-q.sy,kb:120,src:'peck',how:'took an egg to the visor'});
   if(e.hp<before||!alive(e))landed('egg',e,q.t);
  }
  f.yolk.push({id:++f.serial,x:q.tx,y:q.ty,r:YOLK,t:5.5,max:5.5,seen:[]});if(f.yolk.length>9)f.yolk.shift();
  return true;
 }
 // Called for every live frame of a sword. A swing at the last moment sends an egg home.
 function bat(s,e,range){
  const g=stage,f=s.fury;if(!f||g?.horde!==s||!heat(s)||!alive(e))return;
  for(const q of f.eggs){
   const left=q.fl-q.t;
   if(q.back!=null||left>.3||Math.min(distance(q,e),distance({x:q.tx,y:q.ty},e))>range+26)continue;
   e.hitLanded=true;sendBack(g,q,e);
  }
 }
 function pileUp(g,p){
  const s=g.horde,f=own(s);
  if(f.lull>0||f.hats.some(Boolean)||s.hens.some(b=>doing(b,'pile')))return;
  // People first. An ally only gets one when nobody has had a turn for a while.
  const party=g.ents.filter(e=>open(s,e)&&(e.human||f.lull<-4)).sort((a,b)=>!!b.human-!!a.human||(a.id+f.serial)%4-(b.id+f.serial)%4);
  for(const e of party){
   const crew=s.hens.filter(b=>b.hp>0&&b.type!=='heavy'&&!b.foe&&!b.act&&!b.eggs&&!(b.calm>0)&&!(b.stun>0)&&distance(b,e)<215&&distance(b,e)>40)
    .sort((a,b)=>distance(a,e)-distance(b,e)).slice(0,p.crew);
   if(crew.length<2)continue;
   f.lull=p.lull;book(s,e,p.ready+p.jump+.2);
   const pack=f.serial+1;crew.forEach((b,slot)=>begin(s,b,'pile','ready',p.ready,e,{slot,pack}));
   api.sound('crow');float((crew[0].x+crew[1].x)/2,Math.min(crew[0].y,crew[1].y)-46,'Pile on!',rose);
   api.note?.('hen-pile',{human:e.human||0});if(e.human)teach(s,'pile');
   return;
  }
 }
 function pileStep(g,b,dt,p){
  const s=g.horde,f=own(s),a=b.act,e=knight(g,a.who);
  if(a.step==='on')return; // Carried about by settle().
  if(!e){spill(b,b.face,120,.6);return}
  a.t-=dt;b.vx=b.vy=0;
  if(a.step==='ready'){
   b.face=Math.atan2(e.y-b.y,e.x-b.x);b.peckWind=cap(1-a.t/p.ready,0,1);b.flutter=.3;
   if(a.t<=0){
    // They jump at where you are heading, a bit. The ring on the floor says where, and it stays put.
    const x=e.x+cap((e.vx||0)*.2,-46,46),y=e.y+cap((e.vy||0)*.2,-46,46),d=Math.hypot(x-b.x,y-b.y)||1,far=Math.min(d,240);
    Object.assign(a,{step:'jump',t:p.jump,cut:e.strikeId||0,sx:b.x,sy:b.y,tx:b.x+(x-b.x)/d*far,ty:b.y+(y-b.y)/d*far});
    api.sound('spring');
   }
   return;
  }
  const u=cap(1-a.t/p.jump,0,1);
  b.x=a.sx+(a.tx-a.sx)*u;b.y=a.sy+(a.ty-a.sy)*u;b.lift=62*Math.sin(Math.PI*.72*u);b.flutter=1;
  if(a.t<=SWAT)a.cuts??=Object.fromEntries(g.ents.map(q=>[q.id,q.strikeId||0])); // Whatever is already swinging is swinging too early.
  if(a.t>0)return;
  if(distance(e,{x:a.tx,y:a.ty})>LAND||!exposed(e)){
   spill(b,b.face,230,1.05);pluck(b.x,b.y,7,b.face);api.sound('slip');
   if(!a.slot)float(b.x,b.y-44,'Missed!');
   api.note?.('hen-missed',{kind:'pile',human:e.human||0});return;
  }
  if(api.blocks(e,a.sx,a.sy)){
   const back=Math.atan2(a.sy-e.y,a.sx-e.x);
   b.x=e.x+Math.cos(back)*30;b.y=e.y+Math.sin(back)*30;
   strike(g,b,e,1,false);if(b.hp>0)spill(b,back,260,1);return;
  }
  a.step='on';
  const hat=f.hats[e.id]??={t:p.hold,cut:e.strikeId||0,age:a.age,on:0,id:a.pack};
  if((e.strikeId||0)!==a.cut)hat.off=true; // Swung at them in the air, a bit too soon. It still counts.
  hat.n=(hat.n||0)+1;if(hat.n===1){api.sound('bawk');api.note?.('hen-hat',{human:e.human||0})}
 }
 function shake(g,e,why){
  const s=g.horde,f=own(s),riders=s.hens.filter(b=>doing(b,'pile','on')&&b.act.who===e.id);
  f.hats[e.id]=null;book(s,e,1.7);
  riders.forEach((b,i)=>{
   const out=(e.face||0)+Math.PI*2*(i+.5)/riders.length+.6;
   b.lift=Math.max(b.lift||0,40);spill(b,out,340,why==='tired'?.7:1.15);
  });
  if(!riders.length)return;
  pluck(e.x,e.y-26,8+riders.length*5);api.sound('bawk');api.sound(why==='tired'?'bash':'dash');
  if(why!=='bonked')float(e.x,e.y-74,why==='tired'?'Phew!':'Gerroff!',gold);
  api.note?.('hen-shaken',{human:e.human||0,why});
 }
 // The part that has to follow the knights: hens on helmets, and what shifts them.
 function settle(g,dt,p){
  const s=g.horde,f=own(s);
  for(const e of g.ents){
   const hat=f.hats[e.id];if(!hat)continue;
   const riders=s.hens.filter(b=>b.hp>0&&doing(b,'pile','on')&&b.act.who===e.id);
   if(!alive(e)||!riders.length){if(riders.length)shake(g,e,'tired');f.hats[e.id]=null;continue}
   hat.t-=dt;hat.age+=dt;hat.on+=dt;
   // A dash or a new swing always shifts them. An early one is remembered until everybody has had a look.
   if(e.dashT>0||e.swing>0&&(e.strikeId||0)!==hat.cut)hat.off=true;
   if(hat.off&&hat.on>=GRIP){shake(g,e,'shaken');continue}
   if(hat.t<=0){
    const before=e.hp;
    if(exposed(e))api.damage(e,null,1,{dx:Math.cos(e.face||0),dy:Math.sin(e.face||0),kb:90,src:'peck',how:'was worn out by hats'});
    if(e.hp<before||!alive(e))landed('pile',e,hat.age);
    shake(g,e,'tired');continue;
   }
   // Heavy hats. You can still walk, swing, block and dash.
   const drag=Math.min(1,dt*(6+3*riders.length));e.vx-=e.vx*drag;e.vy-=e.vy*drag;
   book(s,e,.3);
   for(const b of riders){
    const [x,z]=HELMET[b.act.slot]||HELMET[0];
    b.x=e.x+x;b.y=e.y+1+b.act.slot*.2;b.lift=z;b.vx=b.vy=0;b.stun=0;b.skid=null;
    b.face=x?x<0?0:Math.PI:Math.PI/2;b.flutter=.8;b.peckStrike=Math.max(0,Math.sin(hat.age*17+b.act.slot*2));b.peckWind=0;
   }
  }
 }
 // Every sword or shield that touches a hen without finishing it comes through here.
 function struck(s,b,e,damage){
  const g=stage;if(g?.horde!==s||!heat(s)||b===s.boss)return;
  const a=b.act,away=Math.atan2(b.y-e.y,b.x-e.x);
  if(e.human)s.fury.led=0;
  if(doing(b,'pile','jump')){ // Met in mid air. The whole crew comes down in a heap.
   for(const h of s.hens)if(doing(h,'pile','jump')&&h.act.pack===a.pack&&(h!==b||b.hp>0))spill(h,Math.atan2(h.y-e.y,h.x-e.x),300,1.1);
   float(e.x,e.y-74,'Swatted!',gold);pluck(b.x,b.y,9,away);api.note?.('hen-swatted',{human:e.human||0,kind:'pile'});return;
  }
  if(doing(b,'pile','on')){
   // A friend with a sword is a sort of help.
   const under=knight(g,a.who);
   if(b.hp>0){spill(b,b.id*2.4,300,1.1);b.lift=44}
   if(under&&under!==e){bonk(under,e);shake(g,under,'bonked')}
   return;
  }
  if(b.hp<=0){ // Somebody saw that, and she was their best friend.
   if(b.id%terms(s,e).mate)return;
   const pal=s.hens.filter(h=>h.hp>0&&!h.act&&!h.eggs&&!(h.stun>0)&&!(h.calm>0)&&distance(h,b)<170).sort((x,y)=>distance(x,b)-distance(y,b))[0];
   if(pal)anger(s,pal,e);
   return;
  }
  if(!a){if(damage>0)anger(s,b,e)}
  else if(doing(b,'cross','leap','hop')||doing(b,'pile')){spill(b,away,320,.95);float(b.x,b.y-48,'Swatted!',gold);api.note?.('hen-swatted',{human:e.human||0})}
  else if(damage<=0)spill(b,away,60,.5); // A shield in the chops takes the temper out of it.
  else if(doing(b,'cross','oven')){b.act=null;anger(s,b,e)}
  else if(doing(b,'cross','wind')){a.step='run';a.t=Math.max(a.t,.9)}
 }
 function bonk(under,e){
  const way=Math.atan2(under.y-e.y,under.x-e.x);
  under.vx+=Math.cos(way)*170;under.vy+=Math.sin(way)*170;
  api.sound('clang');float(under.x,under.y-78,'Bonk!',gold);pluck(under.x,under.y-30,10,way);
  api.note?.('hen-bonked',{human:under.human||0});
 }
 // A knight in a hurry who runs straight into a hen has made an enemy.
 function barge(g,p){
  const s=g.horde,f=own(s);
  for(const e of g.ents){
   if(!e.human||!alive(e)||f.barged[e.id]>0||f.hats[e.id]||e.swing>0||e.slip>0||!(e.dashT>0||Math.hypot(e.vx||0,e.vy||0)>185))continue;
   const b=s.hens.find(b=>b.hp>0&&!b.foe&&!b.act&&!(b.stun>0)&&!(b.calm>0)&&!(b.lift>0)&&distance(b,e)<b.r+(e.r||22)*.7);
   if(!b||!anger(s,b,e))continue;
   f.barged[e.id]=p.rest+.4;
   const side=(b.x-e.x)*e.vy-(b.y-e.y)*e.vx>0?-1:1,way=Math.atan2(e.vy,e.vx)+side*1.1;
   b.skid={x:Math.cos(way)*170,y:Math.sin(way)*170,t:.3};b.stun=0;
   pluck(b.x,b.y,5,way);float(b.x,b.y-46,'Oi!',rose);
  }
 }
 const waveTargets=s=>s.boss?[s.boss,...s.hens]:s.hens;
 function puddles(g,dt){
  const s=g.horde,f=own(s);
  for(const q of f.yolk){
   q.t-=dt;if(q.t<.5)continue;
   for(const e of g.ents){
    const v=Math.hypot(e.vx||0,e.vy||0);
    if(!alive(e)||f.dry[e.id]>0||f.hats[e.id]||!exposed(e)||e.slip>0||v<70||distance(e,q)>q.r*.86)continue;
    // Whichever way you were going, you are now going there faster.
    const k=Math.max(300,v*1.25)/v;e.vx*=k;e.vy*=k;e.slip=.48;f.dry[e.id]=2.4;book(s,e,.95);
    api.sound('slip');float(e.x,e.y-58,'Slippy!');api.note?.('hen-slip',{human:e.human||0});
   }
   for(const b of s.hens){
    if(b.hp<=0||b.lift>8||b.skid||b.stun>0||q.seen.includes(b.id)||doing(b,'pile')||distance(b,q)>q.r*.8)continue;
    q.seen.push(b.id);const grudge=doing(b,'cross')?{who:b.act.who,goes:b.act.goes}:null;
    spill(b,b.face,330,.8);b.grudge=grudge;api.sound('slip');api.note?.('hen-slid',{});
   }
  }
  f.yolk=f.yolk.filter(q=>q.t>0);
 }
 function step(g,dt){
  const s=g.horde,p=heat(s);stage=g;
  if(!p){ // The bell or the break: mop up whatever is still in the air.
   const f=s.fury;if(!f)return;
   f.eggs=[];f.hats=[];f.teach=0;for(const q of f.yolk)q.t=Math.min(q.t,.6)-dt;f.yolk=f.yolk.filter(q=>q.t>0);
   for(let i=0;i<f.egged.length;i++)f.egged[i]=Math.max(0,(f.egged[i]||0)-dt);
   return;
  }
  const f=own(s);
  f.led=(f.led||0)+dt;f.lull-=dt;f.teach=Math.max(0,f.teach-dt);
  if(f.lesson&&f.teach<READ){f.lesson=null;f.news=true}
  for(const e of g.ents)for(const k of ['rest','dry','egged','barged'])f[k][e.id]=Math.max(0,(f[k][e.id]||0)-dt);
  for(const e of g.ents)f.feet[e.id]=!alive(e)||e.stun>0||e.slip>0?0:Math.min(9,(f.feet[e.id]??9)+dt);
  f.friends=Math.max(0,g.ents.filter(e=>e.human).length-1);
  // A watch picked up again remembers how often you fell. See resume() in oven-watch.js.
  for(const e of g.ents)f.falls[e.id]??=(e.deaths||0)+(s.falls||0);
  // However a knight was hurt, they get a moment before the next clever idea.
  for(const e of g.ents){if(f.hearts[e.id]>e.hp)book(s,e,terms(s,e).rest);if(f.hearts[e.id]>0&&!alive(e))f.falls[e.id]=(f.falls[e.id]||0)+1;f.hearts[e.id]=alive(e)?e.hp:0}
  for(const b of s.hens){
   b.calm=Math.max(0,(b.calm||0)-dt);
   if(b.skid){
    const k=b.skid.t/.5;b.x+=b.skid.x*k*dt;b.y+=b.skid.y*k*dt;
    if(b.skid.hop)b.lift=36*Math.sin(Math.PI*cap(b.skid.t/b.skid.hop,0,1));
    if((b.skid.t-=dt)<=0)b.skid=null;
    else if(b.nose&&!b.skid.hit){ // Skittles.
     const o=s.hens.find(o=>o!==b&&o.hp>0&&!o.act&&!(o.stun>0)&&!(o.lift>8)&&distance(o,b)<b.r+o.r&&(o.x-b.x)*b.skid.x+(o.y-b.y)*b.skid.y>0);
     if(o){b.skid.hit=true;o.stun=.55;o.nose=b.nose;o.skid={x:b.skid.x*.6,y:b.skid.y*.6,t:.3,hit:true};api.sound('bawk')}
    }
   }
   // Some of them got out of bed cross. A big egg waits until she has hatched.
   if(p.born&&!b.foe&&!b.woke&&!b.act&&!b.eggs&&root.CKKitchens.gone(root.CKKitchens.of(s.kitchen),b)>root.CKKitchens.of(s.kitchen).born&&!(b.chute>0)&&!(b.stun>0)){
    b.woke=1;const e=b.id%p.born===1&&mark(g,b,900);
    if(e)anger(s,b,e,true);
   }
   if(b.stun>0&&b.act&&(doing(b,'cross','leap','hop')||doing(b,'pile','ready','jump'))){b.act=null;b.calm=Math.max(b.calm,3)}
   if(!(b.stun>0))b.nose=0;
   if(b.lift>0&&!doing(b,'cross','leap','hop')&&!doing(b,'pile','jump','on'))b.lift=Math.max(0,b.lift-dt*250);
   if(b.grudge&&!b.act&&!(b.stun>0)&&b.hp>0){
    const e=knight(g,b.grudge.who);
    if(b.grudge.goes<1)begin(s,b,'cross','oven',5,{id:-1});
    else if(e&&room(s,p,e)){begin(s,b,'cross','run',p.chase*.7,e,{goes:b.grudge.goes});b.calm=0}
    b.grudge=null;
   }
  }
  for(const q of f.eggs){
   q.t+=dt;const u=cap(q.t/q.fl,0,1);
   q.x=q.sx+(q.tx-q.sx)*u;q.y=q.sy+(q.ty-q.sy)*u;q.z=(q.back!=null?(q.z0||0)*(1-u)+60*Math.sin(Math.PI*u):135*Math.sin(Math.PI*u)+8*(1-u));
   if(q.t>=q.fl)q.done=splat(g,q);
  }
  f.eggs=f.eggs.filter(q=>!q.done);
  puddles(g,dt);settle(g,dt,p);
  if(rules.trick(s,'cross'))barge(g,p);
  if(rules.trick(s,'pile'))pileUp(g,p);
  const q=lesson(g);if(q){const had=(f.told??={})[q.kind]??={n:0};if(had.key!==q.key){had.key=q.key;had.n++}}
 }
 // True when the hen is busy with something of its own and should not walk the ordinary line.
 function walk(g,b,dt){
  const s=g.horde,p=heat(s);
  if(!p||b===s.boss)return false;
  if(b.act)b.act.age+=dt;
  if(b.act?.kind==='cross'){crossStep(g,b,dt,p);return true}
  if(b.act?.kind==='pile'){pileStep(g,b,dt,p);return true}
  return b.eggs>0||b.act?eggStep(g,b,dt,p):false;
 }
 // What an ally does about it. Two times in three they see it coming.
 function helper(g,e){
  const s=g.horde,f=s.fury;if(!f||!heat(s)||f.hats[e.id])return null;
  const still={mx:0,my:0,atk:false,block:false,dash:false};
  for(const b of s.hens)if(b.act?.who===e.id&&(e.id+b.id)%3&&(doing(b,'cross','leap')||doing(b,'cross','wind')&&b.act.t<.2||doing(b,'pile','jump')))
   return {...still,faceTo:Math.atan2(b.y-e.y,b.x-e.x),block:true};
  for(const q of f.eggs){
   const dx=e.x-q.tx,dy=e.y-q.ty,d=Math.hypot(dx,dy);
   if(q.back==null&&d<YOLK+14&&q.t>.35&&(q.id+e.id)%3)return {...still,mx:d>2?dx/d:0,my:d>2?dy/d:1,faceTo:null};
  }
  return null;
 }
 const fresh=(b,more=0)=>(stage?.horde.fury?.hats[b.act.who]?.on??0)<GRIP+more;
 // Gravy, or a dinner landing on her: whatever she was up to is off.
 const tumble=b=>{if(b.act){b.act=null;b.calm=Math.max(b.calm||0,3)}};
 return {step,walk,struck,bat,helper,tumble,terms,
  led:s=>(s.fury?.led||0)<10, // Has anybody real hit a hen lately?
  // Your own sword cannot reach your own hat, and it goes under a hen that is busy flouncing off. A crew in the air
  // is over it too, until the last moment: then a person's fresh swing meets them.
  spares:(b,e)=>doing(b,'pile','jump')&&!(e.human&&b.act.cuts&&(e.strikeId||0)!==b.act.cuts[e.id])||doing(b,'pile','on')&&(b.act.who===e.id||fresh(b))||b.skid?.hop>0,
  // Helpers let a crouching crew have its go, and wait a moment before they knock hats off for you.
  leave:b=>doing(b,'pile','ready','jump')||doing(b,'pile','on')&&fresh(b,.4),
  // One of the last throwers, parked out by the gates. Whoever has her lane goes and has a word.
  stray:b=>b.alone>.6,
  // Wearing two hens is bad enough. Nobody else pecks you until they are off.
  worn:(s,e)=>!!s.fury?.hats?.[e.id],hush:s=>s.fury?.teach>0,
  // A boss talks over a lesson. If nobody had time to read it, it comes round again.
  giveWay:s=>{const f=s.fury;if(!f)return;if(f.lesson)delete f.taught[f.lesson];f.lesson=null;f.teach=0}};
}
// The most urgent thing the ribbon can tell a person: [title, answer, seat]. Each answer is offered for the first
// few attacks of a watch and then left alone, so the ribbon goes back to earning and spending wood.
const TOLD=3;
function lesson(g){
 const s=g.horde,f=s.fury;if(!f||!heat(s))return null;
 const me=id=>g.ents.find(e=>e.id===id&&e.human&&!e.dead),told=f.told||{};let e;
 const say=(kind,key,...line)=>!told[kind]||told[kind].key===key||told[kind].n<TOLD?{kind,key,line:[...line,e.human]}:null;
 let q;
 for(const [id,hat] of f.hats.entries())if(hat&&(e=me(id))&&(q=say('hat',hat.id,'Dash or Swing','Shake the hens off')))return q;
 for(const b of s.hens)if(doing(b,'pile','ready','jump')&&(e=me(b.act.who))&&(q=say('pile',b.act.pack,'Pile-on!','Get out from under it')))return q;
 for(const o of f.eggs)if(o.back==null&&(e=me(o.who))&&(q=say('egg',o.id,'Swing at the egg','Or step off the mark')))return q;
 for(const b of s.hens)if(doing(b,'cross')&&(e=me(b.act.who))&&(q=say('cross',b.act.n,'Cross hen!','Dodge or block the leap')))return q;
 return null;
}
const advice=g=>lesson(g)?.line||null;
// What a crew has been taught, in five small numbers for the save: which lines, then how often each ribbon tip.
const SAID=['cross','eggs','pile'],TIPS=['hat','pile','egg','cross'];
function learned(s){
 const f=s.fury,had=[SAID.reduce((n,k,i)=>n+(f?.taught?.[k]?1<<i:0),0),...TIPS.map(k=>Math.min(TOLD,f?.told?.[k]?.n||0))];
 return had.some(Boolean)?had:null;
}
function recall(s,had){
 if(!Array.isArray(had)||had.length!==5||!had.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=(i?TOLD:7)))return;
 const f=own(s);SAID.forEach((k,i)=>{if(had[0]>>i&1)f.taught[k]=1});f.told=Object.fromEntries(TIPS.map((k,i)=>[k,{n:had[i+1]}]));
}
// How much taller a knight is with hens on top, so names and hearts can sit above them.
function crown(g,e){
 const f=g.horde.fury,hat=f?.hats?.[e.id];if(!hat)return 0;
 const top=g.horde.hens.reduce((n,b)=>doing(b,'pile','on')&&b.act.who===e.id?Math.max(n,HELMET[b.act.slot]?.[1]||0):n,0);
 return top?Math.max(0,top-22)*Math.min(1,hat.on/.1):0;
}
// ---- Drawing. Everything here goes on top of, or under, the hen that is already there. ----
const TAU=Math.PI*2,ink='#2a0f1c',yolk='#ffb526',white='#fff8ea';
const ease=u=>u*u*(3-2*u);
const oval=(c,x,y,rx,ry,fill,line=0,a=0)=>{
 c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fillStyle=fill;c.fill();
 if(line){c.lineWidth=line;c.strokeStyle=ink;c.stroke()}
};
// Where her head is, facing any way. Measured off the model from eight sides: her feet are .78r below b.y.
function head(b){
 const u=b.r*(b.type==='heavy'?1.14:1.27),co=Math.cos(b.face||0),si=Math.sin(b.face||0),peck=b.peckStrike||0; // A peck stretches her neck right out.
 return {x:co*u*(.55+.5*peck),y:si*u*(.26+.3*peck)-u*(1.16+.1*(b.peckWind||0)-.4*peck),co,si,u};
}
// Shapes that never change are worked out once and stamped after that. Small phones notice.
const shapes=new Map();
function shape(c,key,trace,fill,width,line){
 let p=shapes.get(key);
 if(!p&&root.Path2D){trace(p=new root.Path2D());shapes.set(key,p)}
 if(!p){c.beginPath();trace(c)}
 c.fillStyle=fill;c.lineWidth=width;c.strokeStyle=line;
 if(p){c.fill(p);c.stroke(p)}else{c.fill();c.stroke()}
}
let stamp=null; // One good egg, drawn big.
function egg(c,x,y,r,a=0){
 if(!stamp&&root.document?.createElement){
  const v=root.document.createElement('canvas');v.width=v.height=112;const q=v.getContext?.('2d');
  if(q){q.translate(56,56);shell(q,40);stamp=v}
 }
 c.save();c.translate(x,y);c.rotate(a);
 if(stamp)c.drawImage(stamp,-1.4*r,-1.4*r,2.8*r,2.8*r);else shell(c,r);
 c.restore();
}
const temper=b=>!doing(b,'cross')?0:b.act.step==='puff'?ease(cap(b.act.age/.18,0,1)):1;
function shell(c,r){
 const edge=()=>{c.beginPath();c.moveTo(0,-r*1.32);c.bezierCurveTo(r*.86,-r*1.2,r*1.32,r*.98,0,r);c.bezierCurveTo(-r*1.32,r*.98,-r*.86,-r*1.2,0,-r*1.32)};
 edge();c.fillStyle='#e8bfa2';c.fill();
 c.save();c.clip();oval(c,-r*.24,-r*.3,r*.98,r*1.22,white,0,.25);c.restore();
 edge();c.lineWidth=r*.2;c.strokeStyle=ink;c.stroke();
 oval(c,-r*.32,-r*.52,r*.2,r*.3,'#fff',0,.4);
}
// Ruffled right up. A ragged ring of feathers sits behind her and swells with her temper. Four hens, six shivers.
function ruff(c,b,w,t){
 const h=head(b),n=11,r=h.u*(1.06+.34*w),who=b.id%4,at=t?1+Math.floor(t*30)%6:0;
 c.save();c.translate(-h.co*h.u*.1,-h.u*.44);c.scale(r,r);c.lineJoin='round';
 shape(c,'ruff'+who+at,p=>{
  for(let i=0;i<=n*2;i++){
   const a=i/(n*2)*TAU,k=i%2?.80:1.08+.09*Math.sin(i*2.7+who)+(at?.05*Math.sin(at*TAU/6+i*2):0);
   p[i?'lineTo':'moveTo'](Math.cos(a)*k*1.08,Math.sin(a)*k*.94);
  }
  p.closePath();
 },'#fff0df',2/r,ink);
 c.restore();
}
function scowl(c,b,w,t){
 const h=head(b),{co,si,u:r}=h,k=r/16;
 c.save();c.translate(h.x,h.y);c.lineJoin=c.lineCap='round';
 if(b.type==='heavy'){ // Nowhere to put a comb, so the helmet gets hot.
  const glow=c.createRadialGradient(0,-r*.12,0,0,-r*.12,r*.56);
  glow.addColorStop(0,'#ff3a24cc');glow.addColorStop(.6,'#ff3a2480');glow.addColorStop(1,'#ff3a2400');
  c.globalAlpha=w;c.fillStyle=glow;c.fillRect(-r,-r,2*r,2*r);c.globalAlpha=1;
 }else{ // The comb goes scarlet and stands on end.
  c.save();c.translate(-co*1.5*k,-6.5*k);c.scale(k*w,k*w);c.rotate(co*.16);
  shape(c,'comb',p=>{p.moveTo(-5.5,2);p.quadraticCurveTo(-8.5,-5,-4,-6);p.quadraticCurveTo(-2.5,-11,.8,-7.5);p.quadraticCurveTo(4.5,-11,5,-5);p.quadraticCurveTo(9,-4.5,5.5,2);p.quadraticCurveTo(0,4,-5.5,2);p.closePath()},'#ff2f26',1.6,ink);
  c.restore();
 }
 // One brow over each eye we can see, both pointing at the beak.
 const bx=co*r*.78,by=si*r*.4;
 c.lineWidth=2.7*k;c.strokeStyle=ink;
 for(const side of [-1,1]){
  if(side*co*.9+si*.7<.2&&si<.9)continue;
  const ex=co*r*.39-si*side*r*.34,ey=(si*.39+co*side*.34)*r*.75-r*.1,d=Math.hypot(bx-ex,by-ey)||1,dx=(bx-ex)/d;
  c.beginPath();c.moveTo(ex-dx*r*.26,ey-r*.42);c.lineTo(ex+dx*r*.22,ey-r*.17);c.stroke();
 }
 if(t)for(let i=0;i<2;i++){ // Steam.
  const u=(t*2.1+i*.5+b.id*.13)%1,side=i?1:-1;
  c.globalAlpha=(1-u)*.8*w;oval(c,side*(8+11*u)*k,(-6-9*u)*k,(1.8+3.4*u)*k,(1.6+2.8*u)*k,white);
 }
 c.restore();
}
// Called once she has been put in place, before the ordinary hen is drawn.
function before(c,g,b,motion){
 const t=motion?g.clock:0,w=temper(b),a=b.act;
 if(b.lift>0)c.translate(0,-b.lift);
 if(b.nose&&b.stun>0)c.rotate(1.2*b.nose*Math.min(1,b.stun*6)); // Skidding along on her beak.
 else if(doing(b,'cross','leap'))c.rotate(Math.cos(b.face)*.24);
 if(doing(b,'egg','wiggle')&&motion)c.rotate(.17*Math.sin(a.age*27));
 if(doing(b,'pile','ready')&&motion)c.translate(Math.sin(a.age*34)*1.6,0);
 if(doing(b,'egg','lay')&&a.t>.1){const k=1-(a.t/.42);c.scale(1+.1*k,1-.14*k)}
 if(doing(b,'pile','ready')){const k=cap(a.age/.3,0,1);c.scale(1+.08*k,1-.16*k)}
 if(w){
  ruff(c,b,w,t);
  const k=1+.2*w+(doing(b,'cross','wind')?.05*Math.sin(a.age*24)*!!motion-.07*(b.peckWind||0):0);c.scale(k*1.03,k);
 }
}
function after(c,g,b,motion){
 const w=temper(b);
 if(w)scowl(c,b,w,motion?g.clock:0);
 if(b.eggs>0&&!(b.stun>0)){ // What is left in the basket.
  const back=-Math.cos(b.face||0)||-1,n=b.eggs-(doing(b,'egg','lay')?1:0);
  for(let i=0;i<n;i++)egg(c,back*(b.r*1.15+i*8.5),b.r*.55+(i%2)*3,5.4,.15*(i-1));
  if(doing(b,'egg','lay')){const k=cap(1-(b.act.t-.12)/.3,.2,1);egg(c,back*b.r*.25,b.r*.6,9*k)}
 }
}
// On the floor, under everybody. t is nought when the room has asked for less movement.
function floor(c,g,t){
 const s=g.horde,f=s.fury;if(!f)return;
 for(const q of f.yolk){
  const grow=Math.min(1,(q.max-q.t)/.16),fade=cap(q.t/.9,0,1),seed=q.id%8*2.3,big=Math.max(.05,ease(grow));
  c.save();c.translate(q.x,q.y);c.scale(big,.62*big);c.globalAlpha=fade;
  shape(c,'yolk'+q.id%8+'/'+q.r,p=>{
   for(let i=0;i<=14;i++){
    const a=i/14*TAU,r=q.r*(.94+.13*Math.sin(a*3+seed)+.07*Math.sin(a*5+seed*2));
    if(i)p.quadraticCurveTo(Math.cos(a-TAU/28)*r*1.12,Math.sin(a-TAU/28)*r*1.12,Math.cos(a)*r,Math.sin(a)*r);else p.moveTo(r,0);
   }
   p.closePath();
  },'#fff6e2',2.6/big,'#a5672f99');
  c.restore();c.save();c.globalAlpha=fade;
  const yx=q.x+6*Math.sin(seed),yy=q.y+2*Math.cos(seed),yr=17*grow;
  oval(c,yx,yy+2,yr*1.04,yr*.74,'#c46a12');oval(c,yx,yy,yr,yr*.7,yolk);oval(c,yx-yr*.34,yy-yr*.26,yr*.28,yr*.15,'#fff3c4',0,-.4);
  c.restore();
 }
 // Where a leap is going to go. The red fills up, and when it is full she jumps.
 for(const b of s.hens){
  const a=b.act;if(!(b.hp>0)||!a)continue;
  if(doing(b,'cross','wind')){
   const p=HEAT[s.spice],u=cap(1-a.t/p.wind,0,1),far=Math.min(p.leap*p.fly,215);
   arrow(c,b.x,b.y,b.face,far,u,a.t<=.2);
  }else if(doing(b,'pile','ready')){
   const e=g.ents.find(e=>e.id===a.who);if(e&&!e.dead)target(c,e.x,e.y+3,LAND,cap(b.peckWind||0,0,1),t,rose);
  }else if(doing(b,'pile','jump'))target(c,a.tx,a.ty,LAND,1,0,rose);
 }
 for(const q of f.eggs)target(c,q.tx,q.ty,YOLK,cap(q.t/q.fl,0,1),t,q.back==null?rose:gold);
}
function arrow(c,x,y,a,far,u,set){
 c.save();c.translate(x,y+7);c.scale(1,.72);c.rotate(Math.atan2(Math.sin(a)/.72,Math.cos(a)));
 const long=far*Math.hypot(Math.cos(a),Math.sin(a)/.72),w=13,shape=n=>{
  c.beginPath();c.moveTo(24,-w*.45);c.lineTo(n-22,-w);c.lineTo(n-22,-w*1.9);c.lineTo(n+7,0);c.lineTo(n-22,w*1.9);c.lineTo(n-22,w);c.lineTo(24,w*.45);c.closePath()};
 shape(long);c.fillStyle='#3a0c1b70';c.fill();c.lineWidth=2.5;c.strokeStyle=set?'#fff0d8':'#ff8a6bcc';c.lineJoin='round';c.stroke();
 c.save();c.clip();c.globalAlpha=set?.9:.62;c.fillStyle='#ff4a3a';c.fillRect(0,-40,24+(long-14)*u,80);c.restore();
 c.restore();
}
function target(c,x,y,r,u,t,tint){
 c.save();c.translate(x,y);c.scale(1,.62);
 const ring=(k,fill)=>{c.beginPath();c.arc(0,0,k,0,TAU);if(fill){c.fillStyle=fill;c.fill()}else c.stroke()};
 ring(r,'#3a0c1b80');c.globalAlpha=.62;ring(r*Math.max(.2,u),tint);c.globalAlpha=1;
 c.lineWidth=8;c.strokeStyle='#2a0f1ccc';ring(r);
 c.lineWidth=4.5;c.strokeStyle=tint;c.setLineDash([r*.42,r*.2]);c.lineDashOffset=-t*40;ring(r);
 c.restore();
}
// Over everybody: eggs on the wing, and the ones that arrived.
function air(c,g,motion){
 const f=g.horde.fury;if(!f)return;
 for(const e of g.ents){
  const k=cap((f.egged[e.id]||0)/.35,0,1);if(!k||e.dead)continue;
  const x=e.x,y=e.y-e.r*2.25-(e.z||0),slip=(1.7-(f.egged[e.id]||0))*7;
  c.save();c.globalAlpha=k;
  c.beginPath();c.moveTo(x-17,y+2);c.quadraticCurveTo(x-15,y-13,x,y-12);c.quadraticCurveTo(x+16,y-13,x+17,y+3);c.quadraticCurveTo(x+13,y+8+slip,x+9,y+4);c.quadraticCurveTo(x+4,y+3,x+2,y+7+slip*.6);c.quadraticCurveTo(x-3,y+2,x-7,y+5);c.quadraticCurveTo(x-12,y+12+slip*.7,x-17,y+2);
  c.fillStyle='#fff6e2';c.fill();c.lineWidth=2;c.strokeStyle=ink;c.stroke();
  oval(c,x+1,y-5,7.5,5.6,yolk,1.6);oval(c,x-2,y-7,2,1.3,'#fff3c4');c.restore();
 }
 for(const q of f.eggs){
  c.save();c.globalAlpha=.42;oval(c,q.x,q.y,11-q.z*.03,5-q.z*.012,'#1c0a16');c.restore();
  egg(c,q.x,q.y-q.z-5,12.5,motion?q.t*(q.back!=null?22:9):.3);
 }
}
// One egg each, on the gate boards.
const boardEgg=(c,x,y)=>egg(c,x,y,8,.12);
root.CKHenAttacks={install,advice,learned,recall,crown,before,after,floor,air,boardEgg,HEAT,LINES,doing};
})(globalThis);
