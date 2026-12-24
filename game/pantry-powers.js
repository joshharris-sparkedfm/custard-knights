// What Mabel's dishes do once the bell goes. The menu is in pantry-upgrades.js and the drawing in pantry-art.js.
// Everything here looks at the knights from outside (they dashed, they swung, they were hurt) and answers in hens,
// so the arena never has to know what anybody ate. It all lives on the watch as s.larder, in plain JSON, and only
// while hens are out: the bell to stop clears the floor.
(function(root){
'use strict';
const P=root.CKPantry,rules=root.CKHorde,Z=root.CKKitchens,K=s=>Z.of(s.kitchen),inside=(s,b,n)=>Z.gone(K(s),b)>n;
if(!P)return;
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cream='#ffefdb',gold='#ffdc88',mint='#9df0c4',rose='#ff9583',lanes=[240,440,640];
// Every number worth arguing about, one line a dish. A list goes by level.
const N=Object.freeze({
 slick:{r:52,life:[3.6,5.8,6.4],stun:1.5,push:620,again:1.1},
 spoon:{every:3,speed:640,far:[300,440,440],hurt:[1,2,2],r:34,push:520},
 pud:{speed:345,life:[1.25,1.5,1.5],r:[30,46,46],hurt:[2,3,3],push:760,burst:3},
 peas:{every:[.42,.21],speed:560,far:360,hurt:1,mush:3},
 crois:{r:76,turn:3.3,hurt:1,again:.6,push:260},
 oops:{r:[122,168],hurt:[3,3],push:900},
 buns:{life:3.3,every:.8,hurt:1,r:44,catch:92},
 cake:{r:[185,300],hurt:[1,2],stun:1.5},
 ginger:{hp:7,life:[3,5],lure:215,most:4,burst:3},
 onion:{r:[122,182],every:1.1,hurt:1},
 burp:{r:[180,225],push:1250,stun:1,rest:1.1,hurt:1},
 cherry:{every:[18,12],r:122,hurt:4,boss:3,fall:.72,cream:5},
 sherb:{need:4,within:3.2,life:[5,9]},
 corn:{r:112,most:[3,6],hurt:1},
 gas:{every:[8,5.5],r:[205,265],hurt:2,push:900,far:1010,wide:74},
 boing:{r:116,push:1500},
 rise:{wait:1.5,share:.8},
 honey:{r:[50,68],x:640},
 kettle:{every:[15,10],stun:1.35},
 cook:{mend:[6,4],whack:[3.6,2.4],speed:[145,215],hurt:1},
 brenda:{speed:185,hurt:1,every:1.15,pie:5.5,blast:78,bang:2},
 steve:{speed:780,hurt:6,r:84,push:1100},
 golden:{wood:4,stay:12,speed:222},
 tart:{every:[11,5],life:9},
 tips:{every:6,most:6},bite:{every:4},
 blow:{chilli:3,big:1,pin:2},salute:21
});
const at=(list,n)=>Array.isArray(list)?list[Math.min(n,list.length)-1]:list;
const own=s=>s.larder??={serial:0,k:[],floor:[],air:[],show:[],bait:[],crew:[],walls:[],sore:0};
// What a crew has, worked out again only when they pick something.
const kept=new WeakMap();
function look(s){
 const n=Object.keys(s.picks).length;let k=kept.get(s);
 if(k?.n===n&&k.of===s.picks)return k;
 k={n,of:s.picks,made:new Set(P.made(s).map(c=>c.id))};
 for(const d of P.LIST){const l=P.level(s,d.id);if(l)k[d.id]=l}
 // Staff training is a short course. Helpers copy the first level of everything and none of the fancy work.
 k.basic={...k,made:new Set()};for(const d of P.LIST)if(k[d.id])k.basic[d.id]=1;
 kept.set(s,k);return k;
}
const targets=s=>s.boss?[s.boss,...s.hens]:s.hens;
const solid=b=>b.hp>0&&b.state!=='air'&&!Z.aloft(b);
const wide=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

function install(kit){
 const {api,hit,message,tumble}=kit,alive=api.alive;
 const float=(x,y,t,c=cream)=>api.float?.(x,y,t,c),sound=(...a)=>api.sound(...a);
 const show=(s,kind,x,y,t,more)=>{const f=own(s);f.show.push({kind,x,y,t,max:t,...more});if(f.show.length>70)f.show.shift()};
 // An icon on the strip jumps when its dish does something, so you learn which one that was.
 const used=(s,id)=>{const f=own(s);(f.lit??={})[id]=.5};
 const folk=(g,k)=>g.ents.filter(e=>e.human||k.staff);
 const mine=(e,k)=>!!e.human||!!k.staff;
 const smack=(s,b,n,e)=>hit(s,b,n,null,e);
 // Off its feet and sliding. Bosses have better shoes.
 function trip(s,b,angle,speed,stun){
  if(b===s.boss||b.hp<=0)return;
  tumble(b);b.windTarget=null;b.peckWind=0;b.skid=null;
  b.shove={x:Math.cos(angle)*speed,y:Math.sin(angle)*speed,age:0,owner:null,bash:false};
  b.stun=Math.max(b.stun||0,stun);b.flop=true;
 }
 const away=(b,p)=>distance(b,p)<1?0:Math.atan2(b.y-p.y,b.x-p.x);
 function blast(s,p,r,n,e,push,stun=.7){
  let count=0;
  for(const b of targets(s))if(solid(b)&&distance(b,p)<r+b.r){count++;if(n)smack(s,b,n,e);if(b.hp>0&&push)trip(s,b,away(b,p),push,stun)}
  return count;
 }
 const nearest=(s,p,far,ok=()=>true)=>{let best=null,d=far;for(const b of targets(s))if(solid(b)&&ok(b)){const n=distance(b,p);if(n<d){d=n;best=b}}return best};
 // The thickest part of the flock, or the boss if that is all there is.
 function crowd(s,r){
  let best=null,most=-1;
  for(const b of targets(s)){if(!solid(b)||!inside(s,b,71))continue;let n=b===s.boss?2.5:0;for(const o of s.hens)if(o.hp>0&&distance(o,b)<r)n++;if(n>most){most=n;best=b}}
  return best;
 }
 const busiest=s=>{const n=[0,0,0];for(const b of targets(s))if(solid(b)&&inside(s,b,61))n[s.kitchen?b.lane??1:lanes.reduce((m,y,i)=>Math.abs(y-b.y)<Math.abs(lanes[m]-b.y)?i:m,0)]+=b===s.boss?3:b.type==='heavy'?2:1;const m=Math.max(...n);return {lane:n.indexOf(m),n:m,all:n[0]+n[1]+n[2]}};

 /* ---- Knights ---- */
 function jam(g,s,k,p,e){
  const r=at(N.oops.r,k.oops);sound('boom');show(s,'jam',p.x,p.y,.7,{r});used(s,'oops');
  const n=blast(s,p,r,at(N.oops.hurt,k.oops),e,N.oops.push,.9);
  if(n>2)float(p.x,p.y-60,'Doughnut!',rose);
 }
 function burp(g,s,k,e,m){
  if(m.rest>0)return;m.rest=N.burp.rest;
  const all=k.made.has('tummy'),r=all?1400:at(N.burp.r,k.burp);
  sound('bash');sound('slip');show(s,'burp',e.x,e.y,all?.9:.5,{r:all?760:r});used(s,'burp');
  float(e.x,e.y-72,all?'BUUURP!':['Pardon me!','Better out than in.','Excuse me!'][(e.score||0)%3],mint);
  blast(s,e,r,N.burp.hurt,e,N.burp.push,N.burp.stun);
 }
 function pancakes(g,s,k,e){
  const r=at(N.cake.r,k.cake);sound('blob');used(s,'cake');show(s,'ring',e.x,e.y,.4,{r,tint:'#ffd98a'});
  for(const b of s.hens)if(solid(b)&&distance(b,e)<r){show(s,'pancake',b.x,b.y,.9,{who:b.id});smack(s,b,at(N.cake.hurt,k.cake),e);if(b.hp>0)trip(s,b,away(b,e),260,N.cake.stun)}
 }
 function spoons(s,k,e){
  const l=k.spoon,go=(kind,turn)=>own(s).air.push({kind,id:++own(s).serial,x:e.x+Math.cos(e.face+turn)*24,y:e.y+Math.sin(e.face+turn)*24,a:e.face+turn,gone:0,far:at(N.spoon.far,l),hurt:at(N.spoon.hurt,l),back:l>2,who:e.id,met:[],r:N.spoon.r*(e.grown?1.4:1)});
  go('spoon',0);if(k.made.has('drawer')){go('knife',-.34);go('fork',.34)}
  sound('volley');used(s,'spoon');
 }
 function puddings(s,k,e){
  const l=k.pud,r=at(N.pud.r,l);
  for(const turn of l>2?[-.2,.2]:[0])own(s).air.push({kind:'pud',id:++own(s).serial,x:e.x+Math.cos(e.face+turn)*34,y:e.y+Math.sin(e.face+turn)*34,a:e.face+turn,life:at(N.pud.life,l),r,hurt:at(N.pud.hurt,l),who:e.id,met:[],took:[],roll:0});
  sound('crate');used(s,'pud');
 }
 function biscuit(s,k,e,x,y){
  const f=own(s),life=at(N.ginger.life,k.ginger);
  f.bait.push({kind:'biscuit',id:++f.serial,x,y,hp:N.ginger.hp,max:N.ginger.hp,t:life,life,who:e.id,face:e.face,r:e.r||22});
  while(f.bait.length>N.ginger.most)crumble(s,k,f.bait.shift());
  used(s,'ginger');
 }
 function crumble(s,k,q){
  show(s,'crumbs',q.x,q.y,.6,{});
  if(k.made.has('filled')){sound('boom');show(s,'jam',q.x,q.y,.6,{r:112});blast(s,q,112,N.ginger.burst,owner(q.who),N.oops.push*.8,.8)}
 }
 // Credit goes to the knight who left it there, wherever they have got to.
 let stage=null;
 const owner=id=>stage?.ents.find(e=>e.id===id)||null;
 function knight(g,e,dt,k){
  const s=g.horde,f=own(s),up=alive(e);
  const m=f.k[e.id]??={up,strike:e.strikeId||0,swings:0,hp:e.hp,score:e.score||0,guard:e.guard||0,rip:e.riposte||0,quick:[],clean:0,ate:0,fizz:0,rest:0,pea:0,sniff:0,wave:0};
  const has=mine(e,k),slow=e.human?1:2; // Helpers are keen, but only half as quick with it.
  // The two that change the knight. The page reads these and nothing else.
  e.grown=!!k.big&&has;e.frail=!!k.chilli&&has;
  if(!up){
   if(m.up&&s.phase==='attack'&&has){
    if(k.oops)jam(g,s,k,e,e);
    if(k.twice&&m.wave!==s.wave){m.wave=s.wave;m.back={x:e.x,y:e.y};e.respawn=Math.min(e.respawn,.55);show(s,'toast',e.x,e.y,.6,{});used(s,'twice')}
   }
   m.up=false;m.quick=[];m.clean=0;m.fizz=0;m.dash=false;return;
  }
  if(!m.up){
   m.up=true;
   if(m.back&&s.phase==='attack'){e.x=m.back.x;e.y=m.back.y;sound('unlock');float(e.x,e.y-76,'Twice baked!',gold);show(s,'ring',e.x,e.y,.5,{r:120,tint:'#ffb04a'});blast(s,e,120,0,e,900,.7)}
   if(e.frail)e.hp=Math.min(e.hp,2); // Everybody comes back with three. Losing one on the way in is not getting hurt.
   m.back=null;m.hp=e.hp;m.score=e.score||0;m.guard=e.guard||0;m.rip=e.riposte||0;m.strike=e.strikeId||0;
  }
  const dashing=e.dashT>0,swung=(e.strikeId||0)!==m.strike&&e.swing>0,hurt=e.hp<m.hp,perfect=(e.riposte||0)>m.rip+.3,knocked=m.guard-(e.guard||0)>.2;
  if(swung)m.strike=e.strikeId;
  if(dashing&&!m.dash)m.from={x:e.x,y:e.y}; // Whatever the clock says: a dash can begin in the break and end in the fight.
  if(e.human&&(e.score||0)>m.score)f.last=e.id;
  if(s.phase==='attack'&&has){
   if(dashing){
    if(!m.dash&&k.ginger)biscuit(s,k,e,e.x,e.y);
    if(k.slick&&(!m.drop||!m.dash||distance(m.drop,e)>25)){
     m.drop={x:e.x,y:e.y};const life=at(N.slick.life,k.slick);
     f.floor.push({kind:'slick',id:++f.serial,x:e.x,y:e.y+6,r:N.slick.r,t:life,max:life,who:e.id,hot:k.made.has('brulee'),next:0});used(s,'slick');
     if(f.floor.length>60)f.floor.splice(f.floor.findIndex(q=>q.kind==='slick'),1);
    }
    if(k.buns)for(const b of targets(s))if(solid(b)&&distance(b,e)<b.r+N.buns.r)light(s,k,b,e,0);
   }else if(m.dash&&k.ginger>1&&distance(m.from,e)>60)biscuit(s,k,e,e.x,e.y);
   if(swung&&e.swingKind!=='bash'){
    m.swings++;if(k.spoon&&m.swings%(N.spoon.every*slow)===0)spoons(s,k,e);
    if(k.pud&&e.swingKind==='heavy')puddings(s,k,e);
   }
   m.pea-=dt;
   if(k.peas&&e.blocking&&m.pea<=0){
    const b=nearest(s,e,N.peas.far,b=>wide(Math.atan2(b.y-e.y,b.x-e.x),e.face)<1.25);
    if(b){m.pea=at(N.peas.every,k.peas)*slow;const a=Math.atan2(b.y-e.y,b.x-e.x);f.air.push({kind:'pea',id:++f.serial,x:e.x+Math.cos(a)*26,y:e.y+Math.sin(a)*26,a,gone:0,far:N.peas.far+40,who:e.id});sound('blob');used(s,'peas')}
   }
   if(perfect&&k.cake)pancakes(g,s,k,e);
   if(k.burp&&(hurt||k.burp>1&&knocked&&!perfect))burp(g,s,k,e,m);
   m.sniff-=dt;
   if(k.onion){
    const r=at(N.onion.r,k.onion),hot=k.made.has('breath')&&m.sniff<=0;if(hot)m.sniff=N.onion.every;
    for(const b of targets(s))if(solid(b)&&distance(b,e)<r){if(b!==s.boss){b.sticky=Math.max(b.sticky||0,.25);b.weep=.3}if(hot){smack(s,b,N.onion.hurt,e);b.smoke=.7}}
   }
   if(k.crois)for(let i=0;i<k.crois;i++){
    const a=s.time*N.crois.turn+i/k.crois*Math.PI*2+e.id,r=N.crois.r*(e.grown?1.35:1),p={x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r*.8};
    for(const b of targets(s))if(solid(b)&&!(b.crumbed>s.time)&&distance(b,p)<b.r+20){b.crumbed=s.time+N.crois.again*slow;smack(s,b,N.crois.hurt,e);if(b.hp>0&&b!==s.boss)b.shove={x:Math.cos(a)*N.crois.push,y:Math.sin(a)*N.crois.push,age:0,owner:null,bash:false};used(s,'crois')}
   }
   const bonks=(e.score||0)-m.score;
   if(hurt)m.clean=0;
   if(bonks>0){
    m.clean+=bonks;m.ate+=bonks;
    if(k.tips&&m.clean>=N.tips.every){m.clean=0;if(f.tips>0){f.tips--;earn(s,1,e.x,e.y-70,'Tip! +1 wood');used(s,'tips')}}
    if(k.bite&&m.ate>=N.bite.every){m.ate-=N.bite.every;if(api.feed?.(e))used(s,'bite')}
    if(k.sherb){for(let i=0;i<bonks;i++)m.quick.push(s.time);while(m.quick.length&&s.time-m.quick[0]>N.sherb.within)m.quick.shift();
     if(m.quick.length>=N.sherb.need){m.quick=[];if(!(m.fizz>0)){float(e.x,e.y-74,'Fizzing!',mint);sound('potion')}m.fizz=at(N.sherb.life,k.sherb);used(s,'sherb')}}
   }
   if(m.fizz>0){m.fizz-=dt;e.fx.speed=Math.max(e.fx.speed||0,.1);if(!e.grown)e.dashCd=Math.min(e.dashCd,.22);if(Math.floor(m.fizz*9)!==Math.floor((m.fizz+dt)*9))show(s,'fizz',e.x+Math.sin(m.fizz*31)*13,e.y-14,.6,{})}
  }else{m.fizz=0;m.quick=[]}
  m.rest=Math.max(0,m.rest-dt);m.dash=dashing;m.hp=e.hp;m.score=e.score||0;m.guard=e.guard||0;m.rip=e.riposte||0;
 }
 function light(s,k,b,e,gen){
  if(b.lit||b.burnt>s.time)return;
  b.lit={t:N.buns.life,next:.35,who:e.id,gen};b.burnt=s.time+N.buns.life+1;sound('charge');used(s,'buns');
 }
 function burning(s,k,dt){
  for(const b of targets(s)){
   b.weep=Math.max(0,(b.weep||0)-dt);b.smoke=Math.max(0,(b.smoke||0)-dt);
   const q=b.lit;if(!q)continue;q.t-=dt;q.next-=dt;
   if(q.next<=0){
    q.next=N.buns.every;
    if(k.buns>1&&q.gen<2){const o=s.hens.find(o=>o!==b&&solid(o)&&!o.lit&&!(o.burnt>s.time)&&distance(o,b)<N.buns.catch);if(o)light(s,k,o,{id:q.who},q.gen+1)}
    smack(s,b,N.buns.hurt,owner(q.who));
   }
   if(q.t<=0||b.hp<=0)b.lit=null;
  }
 }

 /* ---- Things in the air and on the floor ---- */
 function fly(s,k,q,dt){
  const e=owner(q.who);
  if(q.kind==='spoon'||q.kind==='knife'||q.kind==='fork'){
   const v=N.spoon.speed*dt;
   if(q.home){if(!e||!alive(e)||distance(q,e)<30)return false;q.a=Math.atan2(e.y-q.y,e.x-q.x);if((q.gone+=v)>900)return false}
   else if((q.gone+=v)>q.far){if(!q.back)return false;q.home=true;q.met=[];q.gone=0}
   q.x+=Math.cos(q.a)*v;q.y+=Math.sin(q.a)*v;
   if(q.x<40||q.x>1230||q.y<130||q.y>745){if(q.back&&!q.home){q.home=true;q.met=[];q.gone=0}else if(!q.home)return false}
   for(const b of targets(s))if(solid(b)&&!q.met.includes(b.id)&&distance(b,q)<b.r+q.r){q.met.push(b.id);smack(s,b,q.hurt,e);if(b.hp>0&&b!==s.boss)trip(s,b,q.a,N.spoon.push,.45)}
   return true;
  }
  if(q.kind==='pud'){
   q.life-=dt;const v=N.pud.speed*dt;q.x+=Math.cos(q.a)*v;q.y+=Math.sin(q.a)*v;q.roll+=v/q.r;
   if(q.y<168||q.y>722){q.a=-q.a;q.y=cap(q.y,168,722)}if(q.x<70||q.x>1180){q.a=Math.PI-q.a;q.x=cap(q.x,70,1180)}
   const stuck=k.made.has('sticky');
   for(const b of targets(s))if(solid(b)&&!q.met.includes(b.id)&&distance(b,q)<b.r+q.r){
    q.met.push(b.id);smack(s,b,q.hurt,e);if(b.hp<=0||b===s.boss)continue;
    if(stuck&&q.took.length<6){tumble(b);q.took.push(b.id);b.flop=true}else trip(s,b,q.a+(b.id%2?.5:-.5),N.pud.push,.9);
   }
   q.took=q.took.filter((id,i)=>{const b=s.hens.find(h=>h.id===id&&h.hp>0);if(!b)return false;const a=q.roll+i*1.05;b.x=q.x+Math.cos(a)*q.r*.8;b.y=q.y+Math.sin(a)*q.r*.5;b.stun=Math.max(b.stun,.3);b.windTarget=null;return true});
   if(q.life>0)return true;
   sound('crate');show(s,'splat',q.x,q.y,.6,{r:q.r*2});
   for(const id of q.took){const b=s.hens.find(h=>h.id===id);if(b){smack(s,b,N.pud.burst,e);if(b.hp>0)trip(s,b,away(b,q),N.pud.push,1)}}
   return false;
  }
  if(q.kind==='pea'){
   const v=N.peas.speed*dt;q.x+=Math.cos(q.a)*v;q.y+=Math.sin(q.a)*v;if((q.gone+=v)>q.far)return false;
   const b=targets(s).find(b=>solid(b)&&distance(b,q)<b.r+7);if(!b)return true;
   smack(s,b,N.peas.hurt,e);
   if(k.made.has('mushy')&&b!==s.boss&&b.hp>0){b.sticky=Math.max(b.sticky||0,1.8);b.peas=(b.peas||0)+1;if(b.peas>=N.peas.mush){float(b.x,b.y-44,'Too many peas.',mint);smack(s,b,b.hp,e)}}
   return false;
  }
  // The cherry. It hangs over its own shadow long enough to be admired.
  q.t-=dt;if(q.t>0)return true;
  sound('boom');api.thud?.(q.x,q.y,N.cherry.r);show(s,'splat',q.x,q.y,.7,{r:N.cherry.r,tint:'#e0304e'});
  for(const b of targets(s))if(solid(b)&&distance(b,q)<N.cherry.r+b.r*.5){smack(s,b,b===s.boss?N.cherry.boss:N.cherry.hurt,e);if(b.hp>0)trip(s,b,away(b,q),700,.9)}
  if(k.made.has('sundae'))own(s).floor.push({kind:'cream',id:++own(s).serial,x:q.x,y:q.y,r:N.cherry.r,t:N.cherry.cream,max:N.cherry.cream});
  return false;
 }
 function lie(g,s,k,q,dt){
  q.t-=dt;if(q.t<=0)return false;
  if(q.kind==='slick'){
   if(q.hot)q.next-=dt;
   for(const b of s.hens){
    if(b.hp<=0||b.lift>8||distance(b,q)>q.r+b.r*.35)continue;
    if(!(b.slid>s.time)){b.slid=s.time+N.slick.again;const a=(b.vx||b.vy?Math.atan2(b.vy,b.vx):b.face)+(b.id%2?.6:-.6);if(k.slick>2)smack(s,b,1,owner(q.who));if(b.hp>0){trip(s,b,a,N.slick.push,N.slick.stun);if(b.id%4===0)float(b.x,b.y-44,['Wheee!','Whoops!','Not again!'][b.id%3])}sound('slip')}
    if(q.hot&&b.hp>0)light(s,k,b,{id:q.who},1);
   }
   return true;
  }
  if(q.kind==='cream'){for(const b of s.hens)if(b.hp>0&&distance(b,q)<q.r)b.sticky=Math.max(b.sticky||0,.3);return true}
  if(q.kind==='tart'){
   const e=g.ents.find(e=>e.human&&alive(e)&&distance(e,q)<44);if(!e||!api.feed?.(e))return true;used(s,'tart');return false;
  }
  if(q.kind==='pie'){
   if(!targets(s).some(b=>solid(b)&&distance(b,q)<b.r+20))return true;
   sound('boom');show(s,'jam',q.x,q.y,.5,{r:N.brenda.blast});blast(s,q,N.brenda.blast,N.brenda.bang,null,620);return false;
  }
  return true;
 }

 /* ---- The kitchen ---- */
 function earn(s,n,x,y,text){n=Math.min(n,rules.pantry.SHED-s.wood);if(n<=0)return;s.wood+=n;s.earned=Math.min(rules.WOOD_LIMIT,s.earned+n);float(x,y,text||'+'+n+' wood',gold)}
 function kitchen(g,s,k,dt){
  const f=own(s),o=s.oven;
  if(k.gas){
   f.gas=(f.gas??2.5)-dt;const r=at(N.gas.r,k.gas),dragon=k.made.has('dragon');
   if(f.gas<=0){
    const b=nearest(s,o,dragon?N.gas.far*.72:r);
    if(b){
     f.gas=at(N.gas.every,k.gas);const a=Math.atan2(b.y-o.y,b.x-o.x);sound('boom');used(s,'gas');show(s,'flame',o.x+Math.cos(a)*34,o.y-18+Math.sin(a)*20,.55,{a,r:dragon?N.gas.far:r,big:dragon});
     let n=0;for(const q of targets(s)){if(!solid(q))continue;const d=distance(q,o),turn=wide(Math.atan2(q.y-o.y,q.x-o.x),a);if(dragon?d<N.gas.far&&d*Math.sin(Math.min(turn,1.5))<N.gas.wide&&turn<1.4||d<r:d<r&&turn<1.1){n++;smack(s,q,N.gas.hurt+(dragon?1:0),null);if(q.hp>0)trip(s,q,a,N.gas.push,.6)}}
     float(o.x+8,o.y-112,dragon?'BRAAAP!':'Burp!',gold);
    }
   }
  }
  if(k.kettle){
   f.kettle=(f.kettle??at(N.kettle.every,k.kettle)*.45)-dt;
   if(f.kettle<=0&&s.hens.filter(b=>b.hp>0&&inside(s,b,81)).length>2){
    f.kettle=at(N.kettle.every,k.kettle);sound('crow');sound('parry');show(s,'whistle',o.x-6,o.y+92,1,{r:900});used(s,'kettle');float(o.x,o.y+44,'TWEEEE!',cream);
    for(const b of s.hens)if(solid(b)){tumble(b);b.windTarget=null;b.stun=Math.max(b.stun||0,N.kettle.stun)}
   }
  }
  if(k.honey){const r=at(N.honey.r,k.honey);for(const [x,y] of K(s).honey)for(const b of s.hens)if(b.hp>0&&!Z.aloft(b)&&Math.hypot(b.x-x,(b.y-y)*1.3)<r)b.sticky=Math.max(b.sticky||0,.35)}
  if(k.rise)for(const p of s.sites){
   if(p.kind!=='wall')continue;const had=f.walls[p.id]||0;f.walls[p.id]=p.hp;
   if(had>0&&!p.hp&&f.rises>0){f.rises--;(f.proof??=[]).push({id:p.id,t:N.rise.wait});float(p.x,p.y-40,'Rising...',cream)}
  }
  f.proof=(f.proof||[]).filter(q=>{if((q.t-=dt)>0)return true;stand(s,k,q);return false});
  if(f.salute>0&&(f.gun=(f.gun||0)-dt)<=0){
   const gun={x:o.x+22,y:o.y-88},b=nearest(s,o,590);
   if(b){f.gun=.11;f.salute--;s.shots.push({x:gun.x,y:gun.y,enemy:b.id,aim:{x:b.x,y:b.y},life:1.9,hot:false,free:true});sound('blob')}
  }
 }
 function stand(s,k,q){
  const f=own(s),p=s.sites.find(p=>p.id===q.id);if(!p||p.hp)return;
  const full=k.made.has('starter');p.hp=Math.max(1,Math.round(p.max*(full?1:N.rise.share)));f.walls[p.id]=p.hp;sound('spring');show(s,'ring',p.x,p.y,.5,{r:90,tint:'#ffe3b0'});used(s,'rise');
  if(full)blast(s,p,130,0,null,1000);
 }
 // The last hen has gone. Anything still rising gets up now, so the break and the save both have it.
 function rested(s){const k=look(s),f=own(s);for(const q of f.proof||[])stand(s,k,q);f.proof=[]}
 // A second bun out of the same barrel, at somebody else if there is anybody else. Only the first is ever stoked.
 function fired(s,p,shot,near){
  const k=look(s);if(!k.twin)return;
  const b=near[1]||near[0];s.shots.push({x:p.x,y:p.y-34,enemy:b.id,aim:{x:b.x,y:b.y},life:1.7,hot:false});used(s,'twin');
 }
 function popped(s,shot,hitId){
  const k=look(s);if(!k.corn)return;let n=at(N.corn.most,k.corn);
  show(s,'corn',shot.x,shot.y,.5,{r:N.corn.r,n:n*3});used(s,'corn');
  for(const b of targets(s))if(n>0&&b.id!==hitId&&solid(b)&&distance(b,shot)<N.corn.r){n--;smack(s,b,N.corn.hurt,null)}
 }
 function sprung(s,p){
  const k=look(s);if(!k.boing)return;show(s,'spring',p.x,p.y,.4,{});let n=0;
  for(const b of s.hens)if(solid(b)&&distance(b,p)<N.boing.r+b.r){n++;trip(s,b,Z.back(K(s),b,p),N.boing.push,.7)}
  if(n){sound('spring');used(s,'boing');if(n>2)float(p.x,p.y-50,'Boing!',gold)}
 }

 /* ---- Helpers ---- */
 const friend=(s,name,x,y,r,skin)=>({id:'pal'+(++own(s).serial),pal:name,chick:true,chickSkin:skin,x,y,r,face:0,vx:0,vy:0,walk:0,flash:0,stun:0,color:'#ffdb76',fx:{},hp:1,max:1,cd:0});
 function go(b,p,speed,dt,stop=0){
  const d=distance(p,b);b.face=Math.atan2(p.y-b.y,p.x-b.x);if(d<=stop+.5){b.vx=b.vy=0;return true} // Near enough. Stopping exactly on a spot is luck.
  const v=Math.min(speed,(d-stop)/dt);b.vx=Math.cos(b.face)*v;b.vy=Math.sin(b.face)*v;b.x+=b.vx*dt;b.y+=b.vy*dt;b.walk+=v*dt*.085;return false;
 }
 function hands(g,s,k,dt){
  const f=own(s),o=s.oven;
  const pals=f.crew.filter(b=>b.pal==='brenda');
  for(let i=pals.length;i<(k.brenda||0);i++)f.crew.push(friend(s,'brenda',K(s).pals[0],K(s).pals[1]+i*K(s).pals[2],17,'rubber'));
  if(k.cook&&!f.crew.some(b=>b.pal==='cook'))f.crew.push({id:'pal'+(++f.serial),pal:'cook',kind:'kitchen',chef:1,x:K(s).pals[3],y:K(s).pals[4],vx:0,vy:0,walk:0,turn:0,stride:0,color:'#ff8f5a',parcel:'sack',size:18,fx:{},cd:0,mend:1});
  for(const b of f.crew){
   b.cd=Math.max(0,b.cd-dt);b.peck=Math.max(0,(b.peck||0)-dt);b.peckStrike=b.peck/.24;
   if(b.pal==='brenda'){
    const n=Number(b.id.slice(3)),foe=s.phase==='attack'?nearest(s,b,900,q=>inside(s,q,121)&&q.id%Math.max(1,k.brenda)===n%Math.max(1,k.brenda))||nearest(s,b,700,q=>inside(s,q,121)):null;
    if(foe){if(go(b,foe,N.brenda.speed,dt,foe.r+22)&&!b.cd){b.cd=N.brenda.every;b.peck=.24;smack(s,foe,N.brenda.hurt,null);if(foe.hp>0&&foe!==s.boss)foe.stun=Math.max(foe.stun||0,.3);used(s,'brenda')}}
    else go(b,{x:K(s).pals[0]+30+n%3*46,y:K(s).pals[1]+10+n%4*K(s).pals[2]*.7},120,dt,6);
    b.pie=(b.pie??2)-dt;
    if(k.made.has('bakery')&&b.pie<=0&&foe&&f.floor.filter(q=>q.kind==='pie').length<8){b.pie=N.brenda.pie;f.floor.push({kind:'pie',id:++f.serial,x:b.x,y:b.y+4,r:22,t:14,max:14})}
   }else if(b.pal==='cook'){
    b.mend-=dt;const l=k.cook,worn=[...s.sites.filter(p=>p.hp>0&&p.hp<p.max),...(o.hp<o.max*.6?[o]:[])].sort((p,q)=>p.hp/p.max-q.hp/q.max)[0];
    const foe=s.phase==='attack'?nearest(s,b,150):null,goal=worn||foe||{x:K(s).pals[3],y:K(s).pals[4]};
    const was=b.x,by=b.y,there=go(b,{x:goal.x-(goal.kind==='wall'?34:28),y:goal.y+22},at(N.cook.speed,l),dt,10);
    b.stride=cap(Math.sin(b.walk*2.2)*5,-6,6)*(there?0:1);b.turn=b.x<was-.01?-.98:b.x>was+.01?.98:b.y<by?1.6:0;
    if(there&&worn&&b.mend<=0&&s.phase==='attack'){b.mend=at(N.cook.mend,l);worn.hp=Math.min(worn.max,worn.hp+1);b.busy=.4;used(s,'cook');if(worn.hp%4===0)sound('clang')}
    if(foe&&distance(foe,b)<foe.r+46&&!b.cd){b.cd=at(N.cook.whack,l);b.busy=.4;smack(s,foe,N.cook.hurt,null);if(foe.hp>0)trip(s,foe,away(foe,b),560,.5);used(s,'cook')}
    b.busy=Math.max(0,(b.busy||0)-dt);
   }
  }
  // Steve waits for it to get properly busy. He does not get out of bed for one hen.
  if(k.steve&&f.shifts>0&&!f.steve&&s.phase==='attack'&&s.time>2.5){
   const q=busiest(s),need=s.time>9||s.oven.hp<s.oven.max*.35?3:6;
   if(q.all>=need&&q.n>=2){
    f.shifts--;const [x,y,a]=K(s).steve[q.lane];f.steve=friend(s,'steve',x,y,42,'steve');f.steve.met=[];f.steve.a=a;sound('crow');sound('charge');used(s,'steve');
    const wed=k.made.has('wedding');f.steve.wed=wed;message(s,wed?'The happy couple are coming through!':'Steve is coming through!',1.6);
    if(wed)for(const e of g.ents)if(e.human&&alive(e))api.feed?.(e);
   }
  }
  const b=f.steve;
  if(b){
   const c=Math.cos(b.a),n=Math.sin(b.a),run=N.steve.speed*dt,side=q=>(q.y-b.y)*c-(q.x-b.x)*n;b.vx=N.steve.speed*c;b.vy=N.steve.speed*n;b.x+=c*run;b.y+=n*run;b.walk+=run*.05;b.face=b.a;b.gone=(b.gone||0)+run;
   for(const q of targets(s))if(solid(q)&&!b.met.includes(q.id)&&Math.abs((q.x-b.x)*c+(q.y-b.y)*n)<N.steve.r&&Math.abs(side(q))<N.steve.r+q.r+(b.wed?46:0)){b.met.push(q.id);smack(s,q,N.steve.hurt,null);if(q.hp>0)trip(s,q,b.a+(side(q)<0?-.9:.9),N.steve.push,1.1)}
   if(b.gone>=1400)f.steve=null;
  }
  // She is worth four wood and she knows it.
  if(k.golden&&f.golden&&!f.gold&&s.phase==='attack'&&s.time>3){f.golden=0;f.gold=friend(s,'gold',...K(s).gold.from[s.wave%3],16,'golden');f.gold.t=N.golden.stay;f.gold.turn=s.wave;sound('gateBell',3)}
  const h=f.gold;
  if(h){
   h.t-=dt;const {spots,exit}=K(s).gold;
   if(!h.goal||distance(h,h.goal)<22){const p=spots[(h.turn=(h.turn||0)+1)%6];h.goal={x:p[0],y:p[1]}}
   go(h,h.t<0?{x:exit[0],y:exit[1]}:h.goal,N.golden.speed*(h.t<0?1.5:1),dt);
   const e=g.ents.find(e=>e.swing>0&&alive(e)&&distance(e,h)<82*(e.grown?1.4:1)&&wide(Math.atan2(h.y-e.y,h.x-e.x),e.face)<1.7);
   if(e){f.gold=null;sound('unlock');api.pluck?.(h.x,h.y,16,Math.atan2(h.y-e.y,h.x-e.x));earn(s,N.golden.wood,h.x,h.y-40);used(s,'golden');e.hitLanded=true}
   else if(h.t<0&&(s.kitchen?distance(h,{x:exit[0],y:exit[1]})<24||h.t<-9:h.x>1225))f.gold=null;
  }
 }

 function felled(s,b){
  const k=look(s);if(!k.tart||b===s.boss)return;const f=own(s);
  f.tart=(f.tart||0)+1;if(f.tart<at(N.tart.every,k.tart))return;f.tart=0;
  if(f.floor.filter(q=>q.kind==='tart').length<4)f.floor.push({kind:'tart',id:++f.serial,x:cap(b.x,80,1090),y:cap(b.y,180,712),r:18,t:N.tart.life,max:N.tart.life});
 }
 // The bell. Everything that happens once a wave is counted out here.
 function open(s,k){
  const f=own(s);f.rises=k.rise>1?3:k.rise||0;f.shifts=k.steve||0;f.golden=k.golden||0;f.tips=N.tips.most;f.gas=2.5;f.kettle=undefined;f.salute=k.made.has('salute')?N.salute:0;f.walls=s.sites.map(p=>p.hp);
 }
 function shut(s){
  const f=own(s);f.air=[];f.bait=[];f.proof=[];f.salute=0;f.steve=null;f.gold=null;f.floor=f.floor.filter(q=>q.t>.4).map(q=>({...q,t:Math.min(q.t,.4),kind:q.kind}));
  for(const b of targets(s))b.lit=null;
  // Paid with the rest of the wave's wood, in horde.js, so that it is in the save.
  if(look(s).bank&&s.wood>3&&s.phase==='build'){float(s.bell?.x??272,(s.bell?.y??604)-60,'Interest!',gold);used(s,'bank')}
 }
 function step(g,dt){
  const s=g.horde,k=look(s),f=own(s);stage=g;s.helpers=0;
  for(const e of g.ents)if(!e.human)s.helpers++;
  // How often people have been carried out this wave. The next deal quietly takes the hint.
  const falls=g.ents.reduce((n,e)=>n+(e.human?e.deaths||0:0),0);
  if(f.phase!==s.phase){if(s.phase==='attack'){f.falls=falls;open(s,k)}else if(f.phase==='attack')shut(s);f.phase=s.phase}
  if(s.phase==='attack')s.sore=falls-(f.falls||0);
  if(!k.n)return;
  if(f.lit)for(const id in f.lit)if((f.lit[id]-=dt)<=0)delete f.lit[id];
  for(const e of g.ents)knight(g,e,dt,e.human?k:k.basic);
  const on=s.phase==='attack';
  if(on){
   burning(s,k,dt);kitchen(g,s,k,dt);
   if(k.cherry){
    f.cherry=(f.cherry||0)+s.kills-(f.kills??s.kills);
    if(f.cherry>=at(N.cherry.every,k.cherry)){const b=crowd(s,N.cherry.r);if(b){f.cherry=0;f.air.push({kind:'cherry',id:++f.serial,x:b.x,y:b.y,t:N.cherry.fall,max:N.cherry.fall,who:(g.ents.find(e=>e.human&&e.id===f.last)||g.ents.find(e=>e.human))?.id});used(s,'cherry');sound('fall')}}
   }
   f.bait=f.bait.filter(q=>{if((q.t-=dt)>0&&q.hp>0)return true;crumble(s,k,q);return false});
  }
  f.kills=s.kills;
  hands(g,s,k,dt);
  // Anything thrown during this step joins in on the next one.
  const air=f.air,floor=f.floor;f.air=[];f.floor=[];
  f.air=[...air.filter(q=>on&&fly(s,k,q,dt)),...f.air];f.floor=[...floor.filter(q=>lie(g,s,k,q,dt)),...f.floor];
  for(const q of f.show)q.t-=dt;f.show=f.show.filter(q=>q.t>0);
 }
 return {step,rested,fired,popped,sprung,felled,
  // A hen near a biscuit knight has found somebody who does not hit back.
  lure:(s,b)=>{const f=s.larder;if(!f?.bait.length||b===s.boss)return null;let best=null,d=N.ginger.lure;for(const q of f.bait){const n=distance(q,b);if(q.hp>0&&n<d){d=n;best=q}}return best},
  blow:(s,e,n)=>{const k=look(s);if(k.pin&&e.swingKind==='bash'&&mine(e,k))n+=N.blow.pin; // A plain bash only shoves.
   if(!n||!mine(e,k))return n;return (n+(k.big?N.blow.big:0)+(s.larder?.k[e.id]?.fizz>0?1:0))*(k.chilli?N.blow.chilli:1)}};
}
// Friends of the kitchen, for whoever is drawing the cast.
const friends=s=>{const f=s.larder;if(!f)return [];return [...f.crew.filter(b=>b.chick),...(f.steve?[f.steve]:[]),...(f.gold?[f.gold]:[])]};
const cooks=s=>s.larder?.crew.filter(b=>b.pal==='cook')||[];
root.CKPantryPowers={install,look,friends,cooks,N,at,lanes};
})(globalThis);
