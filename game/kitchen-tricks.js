// What makes each kitchen its own silly self: the wind on the roof, the ice in the larder and a very large ham.
// The numbers live in kitchens.js. Dice here are rolled from the menu seed and the wave, never from the hatch,
// so a gate board can never be made to tell a lie. No trick ever takes a heart or an oven point.
(function(root){
'use strict';
const Z=root.CKKitchens,cap=(x,a,b)=>Math.min(b,Math.max(a,x)),far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cream='#ffefdb',gold='#ffdc88',rose='#ff9583';
const dice=(seed,n)=>{let x=(seed^Math.imul(n+1,0x9e3779b1))>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;return (x^x>>>15)>>>0};
const plan=s=>(s.menu?.seed??136)+s.wave*977;
const WAYS=[[1,0],[-1,0],[0,-1],[0,1]],EDGE={left:66,right:1214,top:130,bottom:748};
const OFF=['Off to the seaside!','Mind the washing!','Wheeee!'];
const HAM=['Not until the bell.','The ham says nothing.','Save it for the hens.','Rude.'];
// The only way a trick stuns a boss. The three with rounds decide for themselves how long they are dazed for.
function daze(b,t){
 const B=root.CKBossActs;
 b.stun=Math.max(b.stun||0,B?.plays(b)?B.daze(b,t):t);
 if(b.state==='tell'||b.state==='rush')b.state='walk';
}
function make(api,{hit,message}){
 const all=s=>s.boss?[s.boss,...s.hens]:s.hens,T={};
 const outside=b=>b.x<EDGE.left||b.x>EDGE.right||b.y<EDGE.top||b.y>EDGE.bottom;
 T.wind={
  begin(s,k){s.tricked=true;s.wind={t:s.wave<2?1e9:k.wind.first,on:'calm',x:1,y:0,n:0,cd:0,by:null}},
  rest(s){s.tricked=false;if(s.wind){s.wind.on='calm';s.wind.t=1e9;s.wind.cd=0}},
  // Every hen, and nearly every boss, comes down under her own bloomers.
  enter(s,k,b,boss){if(b.id==='roast')return;b.chute=b.fall=k.chute[boss?'boss':b.type]||k.chute.hen;b.lift=b.chute*k.chute.high},
  step(g,s,k,dt){
   const w=s.wind,p=k.wind,most=k.chute;if(!w)return;
   w.cd=Math.max(0,w.cd-dt);w.t-=dt;
   if(w.t<=0){
    if(w.on==='calm'){[w.x,w.y]=WAYS[dice(plan(s),w.n++)%4];w.on='warn';w.t+=p.warn;w.by=null;api.sound('charge');
     // The first wind a player ever meets says what to do about it, and no lesson about hens may talk over that.
     if(api.once?.('wind',()=>message(s,'Here comes the wind. Swing at the weathercock to turn it.',4.5)))s.loud=4.5;
     else message(s,'Hold on to your hats! Wind on the way.',1.6)}
    else if(w.on==='warn'){w.on='blow';w.t+=p.blow}
    // On the first wave it only ever blows because somebody rang it up.
    else{w.on='calm';w.by=null;w.t=s.wave<2?1e9:w.t+p.gap-p.warn-p.blow}
   }
   const blow=w.on==='blow',owner=g.ents.find(e=>e.id===w.by);
   for(const b of all(s)){
    if(b.hp<=0)continue;
    if(b.chute>0){
     b.chute=Math.max(0,b.chute-dt);b.lift=b.chute*most.high;b.vx=b.vy=0;b.flutter=.6;
     if(blow){b.x+=w.x*p.chute*dt;b.y+=w.y*p.chute*dt}
     if(b===s.boss){b.x=cap(b.x,185,1165);b.y=cap(b.y,180,700)}
     else if(b.chute>most.reach&&outside(b)){
      s.blown=(s.blown||0)+1;api.float(cap(b.x,90,1190),cap(b.y,190,720),OFF[s.blown%3],cream);
      hit(s,b,b.hp,null,owner);continue;
     }else if(b.chute<=most.reach){b.x=cap(b.x,64,1216);b.y=cap(b.y,151,738)} // Too low to be blown away, so she lands where a hen can stand.
     if(!b.chute&&b.type==='heavy')b.stun=Math.max(b.stun||0,.4);
     continue;
    }
    // Hit under her bloomers. The rest of the way down is quicker.
    if(b.fall<0){b.lift=Math.max(0,(b.lift||0)-900*dt);if(!b.lift)b.fall=0}
    if(!blow||b.state==='air')continue;
    // A charging boss is shoved about but never off the roof, and one that has sat down stays sat.
    const boss=b===s.boss,v=boss?b.state==='rush'&&!(b.storm>0)?p.boss:0:p[b.type]||0;b.x+=w.x*v*dt;b.y+=w.y*v*dt;
    if(boss&&v){b.x=cap(b.x,185,1165);b.y=cap(b.y,180,700)}
   }
  },
  push(s,k){const w=s.wind;return w?.on==='blow'?[w.x*k.wind.knight,w.y*k.wind.knight]:null},
  // Too high for a sword.
  spares:(s,k,b)=>b.chute>k.chute.reach,
  popped(s,k,b){
   if(!(b.chute>0))return;
   b.chute=0;b.fall=-1;b.flop=true;
   if(b===s.boss)daze(b,1.1);else b.stun=Math.max(b.stun||0,1.1);
  },
  // A swing at the weathercock turns the wind the way you are facing. Never when a hen is what you were aiming at.
  swing(s,k,e,range){
   const w=s.wind,[x,y]=k.wind.cock;
   if(!w||!e.human||w.cd>0||s.phase!=='attack'||e.hitSet.includes('cock')||far(e,{x,y})>range+40||all(s).some(b=>b.hp>0&&far(b,e)<110))return;
   e.hitSet.push('cock');e.hitLanded=true;e.work=(e.work||0)+1;
   const c=Math.cos(e.face),q=Math.sin(e.face);
   if(Math.abs(c)>Math.abs(q)){w.x=Math.sign(c);w.y=0}else{w.x=0;w.y=Math.sign(q)}
   w.on='blow';w.t=k.wind.blow;w.cd=k.wind.rest;w.by=e.id;s.turned=(s.turned||0)+1;api.sound('clang');api.spark(x,y-60);
  }
 };
 // Who knocked the next hen over, and which way. Only set while the ham or a sliding hen lands a blow.
 let shove=null;
 const knock=(s,b,hp,owner,by)=>{shove=by;hit(s,b,hp,null,owner);shove=null};
 T.ice={
  begin(s,k){s.tricked=true;s.ham={x:k.ham.at[0],y:k.ham.at[1],vx:0,vy:0,cd:0,owner:null,at:-9,spin:s.ham?.spin||0};s.sliders=[]},
  // Between waves somebody rolls it back to its hook.
  rest(s,k,dt){
   s.tricked=false;s.sliders=[];const h=s.ham;if(!h)return;
   if(h.poke){const slow=Math.exp(-9*dt);h.x+=h.poke[0]*dt;h.y+=h.poke[1]*dt;h.poke=Math.hypot(...h.poke)<9?null:h.poke.map(v=>v*slow)}
   const f=1-Math.exp(-5*dt),[x,y]=k.ham.at;h.vx=h.vy=0;h.owner=null;h.spin+=Math.hypot(x-h.x,y-h.y)*f*.02;h.x+=(x-h.x)*f;h.y+=(y-h.y)*f;
  },
  before(s){for(const b of all(s)){b.px=b.x;b.py=b.y}},
  // Whatever she wanted to do, the ice only gives her some of it. A hen somebody else is moving is left to them.
  after(s,k,dt,g){
   const f=1-Math.exp(-k.ice.grip*dt);
   for(const b of all(s)){
    if(b.px===undefined||b.hp<=0)continue;
    const wx=(b.x-b.px)/dt,wy=(b.y-b.py)/dt;
    if(b===s.boss&&(b.state==='rush'||b.coast)){coast(g,s,k,b,wx,wy,dt);continue}
    if(b.state==='air'||b.act||b.skid||b.loose){b.ix=b.iy=0;continue}
    b.ix=(b.ix||0)+(wx-(b.ix||0))*f;b.iy=(b.iy||0)+(wy-(b.iy||0))*f;b.x=b.px+b.ix*dt;b.y=b.py+b.iy*dt;
   }
  },
  step(g,s,k,dt){
   const h=s.ham,p=k.ham,q=k.ice;if(!h)return;
   h.cd=Math.max(0,h.cd-dt);const drag=Math.exp(-p.drag*dt);h.vx*=drag;h.vy*=drag;h.x+=h.vx*dt;h.y+=h.vy*dt;h.spin+=Math.hypot(h.vx,h.vy)*dt*.02;
   if(h.x<p.box[0]||h.x>p.box[1]){h.x=cap(h.x,p.box[0],p.box[1]);h.vx*=-p.bounce}
   if(h.y<p.box[2]||h.y>p.box[3]){h.y=cap(h.y,p.box[2],p.box[3]);h.vy*=-p.bounce}
   const o=far(h,s.oven);
   if(o<p.oven&&o>0){
    const nx=(h.x-s.oven.x)/o,ny=(h.y-s.oven.y)/o,into=h.vx*nx+h.vy*ny;h.x=s.oven.x+nx*p.oven;h.y=s.oven.y+ny*p.oven;
    if(into<0){h.vx-=(1+p.bounce)*into*nx;h.vy-=(1+p.bounce)*into*ny}
   }
   const v=Math.hypot(h.vx,h.vy),owner=g.ents.find(e=>e.id===h.owner);
   if(v>p.hurts)for(const b of all(s)){
    if(b.hp<=0||Z.aloft(b)||b.state==='air'||(b.hammed||0)>s.time||far(b,h)>p.r+b.r)continue;
    const boss=b===s.boss;b.hammed=s.time+(boss?p.rest:.6);s.hams=(s.hams||0)+1;
    knock(s,b,boss?p.boss:p.hit,owner,{way:Math.atan2(h.vy,h.vx),v:q.speed,n:0,owner:h.owner});
    if(boss){if(b.hp>0&&v>p.dazes&&!(b.reel>0)&&!(b.stun>0))daze(b,p.stun);h.vx*=-.5;h.vy*=-.5}
    else{h.vx*=.92;h.vy*=.92}
   }
   if(v>p.bowls)for(const e of g.ents){
    const lock=(e.hammed||0)-s.time;
    if(e.dead||e.dashT>0||lock>0&&lock<=1.2||e.id===h.owner&&s.time-h.at<.5||far(e,h)>=p.r+(e.r||22))continue;
    e.hammed=s.time+1.2;e.vx=h.vx*.8;e.vy=h.vy*.8;e.slip=Math.max(e.slip||0,.5);
    api.float(e.x,e.y-66,'Hamstrung!',rose);api.sound('slip');s.strung=(s.strung||0)+1;
   }
   for(const a of s.sliders){
    a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;const slow=Math.exp(-1.5*dt);a.vx*=slow;a.vy*=slow;
    if(a.x<70&&a.vx<0||a.x>1210&&a.vx>0)a.vx*=-1;if(a.y<156&&a.vy<0||a.y>732&&a.vy>0)a.vy*=-1;
    for(const b of s.hens){
     if(b.hp<=0||a.left<=0||Z.aloft(b)||a.met.includes(b.id)||far(b,a)>=b.r+15)continue;
     a.met.push(b.id);a.left--;s.slidInto=(s.slidInto||0)+1;
     if(a.n===2&&a.left===q.knocks-1)api.float(b.x,b.y-58,'Domino hens!',gold);
     knock(s,b,1,g.ents.find(e=>e.id===a.owner),{way:Math.atan2(b.y-a.y,b.x-a.x),v:Math.hypot(a.vx,a.vy)*.8,n:a.n+1,owner:a.owner});
     a.vx*=.75;a.vy*=.75;
    }
   }
   s.sliders=s.sliders.filter(a=>a.life>0&&Math.hypot(a.vx,a.vy)>40);
  },
  // A beaten hen keeps going. Swords, the ham and other sliding hens can start her off. Buns and pies cannot.
  felled(s,k,b,player){
   const q=k.ice,by=player?{way:Math.atan2(b.y-player.y,b.x-player.x),v:q.speed,n:0,owner:player.id}:shove;
   if(!by||b===s.boss||by.n>=q.links||(s.sliders||=[]).length>=q.most)return;
   s.sliders.push({id:b.id,x:b.x,y:b.y,vx:Math.cos(by.way)*by.v,vy:Math.sin(by.way)*by.v,life:q.glide,left:q.knocks,met:[b.id],owner:by.owner,n:by.n,type:b.type,r:b.r});
  },
  // Between waves it gives a wobble and a word, and rolls straight back. The next wave puts it on its hook, so nothing is gained.
  poke(s,k,e,range){
   const h=s.ham||{x:k.ham.at[0],y:k.ham.at[1],vx:0,vy:0,cd:0,owner:null,at:-9,spin:0};if(!e.human||e.hitSet.includes('ham')||far(e,h)>range+k.ham.r)return;
   const a=far(e,h)>4?Math.atan2(h.y-e.y,h.x-e.x):e.face,off=Math.atan2(Math.sin(a-e.face),Math.cos(a-e.face));if(Math.abs(off)>1.4)return;
   s.ham=h;e.hitSet.push('ham');e.hitLanded=true;const way=e.face+off/2;h.poke=[Math.cos(way)*700,Math.sin(way)*700];h.said=(h.said??-1)+1;
   api.sound('crate');api.spark(h.x,h.y);api.float(h.x+20,h.y+66,HAM[h.said%HAM.length],cream);
  },
  swing(s,k,e,range){
   const h=s.ham;if(!h||h.cd>0||s.phase!=='attack'||!e.human||e.hitSet.includes('ham')||far(e,h)>range+k.ham.r)return;
   const a=far(e,h)>4?Math.atan2(h.y-e.y,h.x-e.x):e.face,off=Math.atan2(Math.sin(a-e.face),Math.cos(a-e.face));if(Math.abs(off)>1.4)return;
   e.hitSet.push('ham');e.hitLanded=true;h.cd=.25;h.owner=e.id;h.at=s.time;
   const way=e.face+off/2;h.vx=Math.cos(way)*k.ham.push;h.vy=Math.sin(way)*k.ham.push;
   api.sound('finish');api.spark(h.x,h.y);s.whacks=(s.whacks||0)+1;
  }
 };
 // A charge does not end when the boss would like it to. It slides on, dazed, until a barricade, a shield or the oven is in the way.
 function coast(g,s,k,b,wx,wy,dt){
  if(b.state==='rush'){b.ix=wx;b.iy=wy;b.coast=1;return}
  const near=(p,d)=>far(p,b)<b.r+d,brick=d=>s.sites.some(p=>p.kind==='wall'&&p.hp>0&&near(p,d));
  if(b.coast===1){
   const v=Math.hypot(b.ix,b.iy),most=k.ice.coast*4;b.coast=2;
   if(v<200||brick(42)||g.ents.some(e=>!e.dead&&e.blocking&&near(e,46)))b.ix=b.iy=0;
   else if(v>most){b.ix*=most/v;b.iy*=most/v}
  }
  const slow=Math.exp(-4*dt),run=(1-slow)/4;
  if(b.state!=='walk'||b.tipped||b.reel>0||Math.hypot(b.ix,b.iy)<12||brick(30)||near(s.oven,54)&&(s.oven.x-b.x)*b.ix+(s.oven.y-b.y)*b.iy>0){b.coast=b.ix=b.iy=0;return}
  b.x=cap(b.x+b.ix*run,185,1165);b.y=cap(b.y+b.iy*run,180,700);b.ix*=slow;b.iy*=slow;
 }
 return T;
}
root.CKKitchenTricks={make,dice,EDGE};
})(globalThis);
