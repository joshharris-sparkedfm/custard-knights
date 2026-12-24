// What the six new hens do on the floor, and how they are drawn. Who turns up, and when, is in foes.js.
// Each of them does one thing and has one answer. She wears b.foe, and all she is up to sits in b.fo:
// {step, t, n}. Together with where she stands, that is enough to draw her on anybody's screen.
//   balloon     0 up, 1 down              n: 1 popped, 2 let go      t: how long she has been down
//   thief       0 run, 1 grab, 2 off      n: 1 to 3 pies, 4 or 5 is 1 or 2 wood
//   piper       0 hang back, 1 burst
//   egg         0 roll in, 1 sit, 2 wobble, 3 booted      t: until it hatches      n: hens met on this roll
//   overbaked   0 walk, 1 lit, 2 booted   t: until the bang
//   goose       0 walk, 1 breath, 2 honk, 3 choke         t: until the next one
// b.loose is true while she is flying, rolling or drifting, so the ice and the walk leave her be.
(function(root){
'use strict';
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const cream='#ffefdb',gold='#ffdc88',rose='#ff9583',ink='#2a1a30';
// Every number, in game pixels and seconds. The ring you see is the bang, and the cone is the honk.
const WAYS=Object.freeze({
 balloon:Object.freeze({lift:44,drop:.2,stun:1,pop:100,daze:.6,push:160}),
 thief:Object.freeze({grab:.7,uses:3,wood:2,away:150,reward:1}),
 piper:Object.freeze({ring:210,quick:1.35,behind:150,beat:1.6,daze:.7}),
 egg:Object.freeze({sit:.45,hatch:[10,8,6.5],wobble:1,roll:330,ice:528,time:.6,daze:.7,clear:90,hurry:2}),
 overbaked:Object.freeze({fuse:[1.5,1.5,1.25],ring:118,knight:1,wall:4,oven:4,hen:3,guard:.5,next:.25,bash:300,heavy:380,block:200,least:.45,most:.7,early:90}),
 goose:Object.freeze({every:4.2,breath:.75,far:200,wide:32*Math.PI/180,honk:.35,daze:.8,guard:.25,back:1.2,choke:.9})
});
const PEOPLE=400; // How near a person has to be before the ribbon says who that is.
const kitchen=s=>root.CKKitchens.of(s.kitchen),gone=(k,b)=>root.CKKitchens.gone(k,b);
const aloft=b=>!!(root.CKKitchens.aloft?.(b)??((b.chute||0)>.55||b.foe==='balloon'&&(b.lift||0)>20));
const own=b=>b.fo??={step:0,t:0,n:0};
const at=(b,foe,step)=>b.foe===foe&&(b.fo?.step||0)===step;
const up=b=>b.hp>0;
// Nobody left but a couple of stragglers. The shy ones come in and get it over with.
const last=s=>!s.pending&&!s.boss&&!s.brood&&s.hens.filter(up).length<=2;
const heat=s=>cap(s.spice||0,0,2);
// Is this knight standing where the honk is going? pad is for helpers, who like to be sure.
const heard=(b,e,pad=0)=>{const w=WAYS.goose,d=distance(e,b);return d<w.far+pad&&(d<b.r||Math.abs(turn(Math.atan2(e.y-b.y,e.x-b.x)-b.face))<w.wide+pad/Math.max(60,d))};

// {api, hit, strike, message, exposed, tumble, leg, lure, brave} come from oven-watch.js.
function install(kit){
 const {api,hit,strike,message,exposed}=kit,{alive}=api;
 const tumble=b=>kit.tumble?.(b),float=(x,y,t,c=cream)=>api.float?.(x,y,t,c),sound=(k,n=1)=>n<1?api.sound(k,0,n):api.sound(k);
 const told=new WeakMap();let stage=null,banging=null;
 const knight=(g,id)=>g?.ents.find(e=>e.id===id)||null;
 // Two pipers do not make anybody go twice as fast.
 const quick=(s,b)=>b.foe!=='piper'&&s.hens.some(p=>up(p)&&p.foe==='piper'&&!own(p).step&&!(p.chute>0)&&distance(p,b)<WAYS.piper.ring)?WAYS.piper.quick:1;
 const pace=(s,b,v)=>v*(kitchen(s).pace||1)*(b.sticky>0?.46:1)*quick(s,b);
 // Over she goes, on her beak.
 function floor(b,t){
  tumble(b);b.windTarget=null;b.peckWind=0;b.stun=Math.max(b.stun||0,t);
  if(b.foe!=='egg'&&!aloft(b))b.flop=true;
 }
 function run(s,b,to,speed,dt){
  const v=pace(s,b,speed);b.face=Math.atan2(to.y-b.y,to.x-b.x);
  b.vx=Math.cos(b.face)*v;b.vy=Math.sin(b.face)*v;b.x+=b.vx*dt;b.y+=b.vy*dt;b.walk+=v*dt*.072;
 }
 // Sent off across the floor, fast at first. fly() returns true on the step she stops.
 function send(s,b,a,far,time,e){
  const q=own(b);q.go={x:Math.cos(a),y:Math.sin(a),far,t:0,max:time,who:e?.id??null,met:[]};
  b.loose=true;b.shove=null;b.windTarget=null;b.peckWind=0;b.face=a;b.stun=Math.max(b.stun||0,time);
 }
 const gonePart=m=>1-(1-m.t/m.max)**2;
 function fly(s,b,dt){
  const m=b.fo.go;if(!m)return false;
  const was=gonePart(m);m.t=Math.min(m.max,m.t+dt);const d=m.far*(gonePart(m)-was);
  const wall=s.sites.find(p=>p.kind==='wall'&&p.hp>0&&distance(p,b)<b.r+24&&(p.x-b.x)*m.x+(p.y-b.y)*m.y>0);
  if(wall&&!m.lob){m.x=-m.x;m.y=-m.y;sound('clang')} // Off the barricade and back the way she came.
  b.vx=m.x*d/(dt||1);b.vy=m.y*d/(dt||1);
  b.x=cap(b.x+m.x*d,64,1216);b.y=cap(b.y+m.y*d,151,738);b.walk+=d*.072;
  if(m.t<m.max)return false;
  b.fo.go=null;b.loose=false;b.vx=b.vy=0;return true;
 }
 // Away from the knight, bent a little towards the best row of hens. A near miss is nobody's idea of fun.
 function aim(s,b,e,far){
  const base=distance(e,b)<1?e.face||0:Math.atan2(b.y-e.y,b.x-e.x),pins=s.hens.filter(h=>h!==b&&up(h)&&!aloft(h));
  let best=base,most=0;
  for(const h of pins){
   const a=Math.atan2(h.y-b.y,h.x-b.x),off=Math.abs(turn(a-base));if(off>.5||distance(h,b)>far+20)continue;
   const n=pins.filter(o=>{const dx=o.x-b.x,dy=o.y-b.y,on=dx*Math.cos(a)+dy*Math.sin(a);return on>0&&on<far+20&&Math.abs(dy*Math.cos(a)-dx*Math.sin(a))<o.r+b.r}).length+.5-off*.6;
   if(n>most){most=n;best=a}
  }
  return best;
 }
 // Friends first, then the boss. Everybody a bang, a roll or a pop can land on.
 const flock=s=>s.boss?[...s.hens,s.boss]:s.hens;

 const acts={
 /* ---------- balloon hen: over everybody's heads, all the way to the oven ---------- */
 balloon:{
  step(g,s,b,q,dt){
   const w=WAYS.balloon;
   if(q.step){q.t+=dt;if(q.t<=w.drop+dt)b.lift=Math.max(0,w.lift*(1-q.t/w.drop));return}
   b.lift=w.lift;b.loose=true;
   if(q.go){fly(s,b,dt);b.loose=true;return}
   if(b.stun>0)return;
   const a=Math.atan2(s.oven.y-b.y,s.oven.x-b.x),v=pace(s,b,b.speed),sway=Math.cos(s.time*1.9+b.id)*24;
   b.face=a;b.vx=Math.cos(a)*v-Math.sin(a)*sway;b.vy=Math.sin(a)*v+Math.cos(a)*sway;
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.walk+=v*dt*.072;
   // Over the bricks. She lets go of the string and gets on with her dinner.
   if(distance(b,s.oven)<b.r+47){Object.assign(q,{step:1,t:0,n:2});b.loose=false;b.vx=b.vy=0;b.cd=.5;sound('spring',.4)}
  },
  walk:(g,s,b,q)=>!q.step,
  touch(s,b,q,hp){
   if(q.step||!(hp>0))return;
   const w=WAYS.balloon;Object.assign(q,{step:1,t:0,n:1,go:null});b.loose=false;b.stun=w.stun;b.flop=true;
   const under=s.hens.filter(h=>h!==b&&up(h)&&!aloft(h)&&distance(h,b)<w.pop);
   for(const h of under)floor(h,w.daze);
   sound('landBomb',.5);sound('bawk');float(b.x,b.y-w.lift-52,under.length>2?'Timber!':'Pop!',gold);
   b.hp+=hp;return hp; // It was the balloon that felt that.
  },
  booted(s,b,q,e,how){
   if(q.step||how!=='bash')return false;
   const w=WAYS.balloon;send(s,b,distance(e,b)<1?e.face||0:Math.atan2(b.y-e.y,b.x-e.x),w.push,.55,e);q.go.lob=true;sound('spring');return true;
  }
 },
 /* ---------- pie thief: in, three helpings, out ---------- */
 thief:{
  walk(g,s,b,q,dt){
   const w=WAYS.thief,k=kitchen(s);
   if(q.step===1){
    b.vx=b.vy=0;b.flutter=.6;b.peckStrike=.5+.5*Math.sin(q.t*34);
    if((q.t-=dt)>0)return true;
    const p=s.sites[q.from],n=p?Math.min(w.uses,p.hp-1):Math.min(w.wood,s.wood);
    if(!(n>0)){q.step=0;q.from=null;return true}
    if(p){p.hp-=n;q.n=n}else{s.wood-=n;q.n=w.uses+n}
    q.step=2;b.peckStrike=0;sound('crate');float(b.x,b.y-54,'Ta very much!',rose);return true;
   }
   if(q.step===2){
    const to=k.gates[b.lane??1];
    if(distance(b,to)>=34&&gone(k,b)>5){run(s,b,to,w.away,dt);return true}
    // Out of her own gate, or off her own bit of roof. Nobody gets a kill for that, or any wood.
    b.hp=0;s.doors[b.lane??1].hold=.5;sound('slip');float(cap(b.x,90,1150),b.y-40,'Got away!',rose);return true;
   }
   let p=s.sites[q.from];
   if(!(p?.hp>1)){p=s.sites.filter(p=>p.kind==='trap'&&p.hp>1).sort((a,c)=>c.hp-a.hp||distance(a,b)-distance(c,b)||a.id-c.id)[0];q.from=p?s.sites.indexOf(p):null}
   if(p&&distance(b,p)>=30){run(s,b,p,b.speed,dt);return true}
   if(p||s.wood>0&&distance(b,s.oven)<b.r+49){q.step=1;q.t=w.grab;b.vx=b.vy=0;b.windTarget=null;return true}
   return false; // Nothing worth having on the floor yet. Off to the oven like anybody else.
  },
  touch(s,b,q){
   if(q.step===1){q.step=0;return}
   if(q.step!==2)return;
   const w=WAYS.thief,p=s.sites[q.from],most=root.CKHorde?.WOOD_LIMIT??60;
   if(q.n<=w.uses){if(p)p.hp=Math.min(p.max,p.hp+q.n)}else s.wood=Math.min(most,s.wood+q.n-w.uses);
   s.wood=Math.min(most,s.wood+w.reward);Object.assign(q,{step:0,n:0,from:null});
   sound('crate');float(b.x,b.y-56,'Give that back! +1 wood',gold);
  }
 },
 /* ---------- piper: at the back, making everybody else walk faster ---------- */
 piper:{
  step(g,s,b,q,dt){
   if(q.step||b.stun>0)return;
   if((q.t-=dt)<=0){q.t=WAYS.piper.beat;if(b===s.hens.find(p=>at(p,'piper',0)&&up(p)))sound('norr',.12)}
  },
  walk(g,s,b,q,dt){
   if(q.step||last(s))return false;
   const others=s.hens.filter(h=>h!==b&&up(h)&&h.foe!=='piper'&&!aloft(h)&&!at(h,'thief',2)),k=kitchen(s);
   if(!others.length&&!s.pending&&!s.brood&&!s.boss)return false; // The band is finished. She may as well.
   const mine=others.filter(h=>h.lane===b.lane),front=(mine.length?mine:others.length?others:s.boss?[s.boss]:[]).reduce((n,h)=>Math.max(n,gone(k,h)),0);
   const want=Math.max(70,front-WAYS.piper.behind),here=gone(k,b),goal=kit.leg?.(k,b)||s.oven;
   const a=Math.atan2(goal.y-b.y,goal.x-b.x),wall=s.sites.some(p=>p.kind==='wall'&&p.hp>0&&distance(p,b)<82&&(p.x-b.x)*Math.cos(a)+(p.y-b.y)*Math.sin(a)>0);
   b.vx=b.vy=0;b.flutter=.2+.2*Math.sin(s.time*7);
   if(here<want-8&&!wall&&distance(b,s.oven)>150)run(s,b,goal,b.speed*(want-here>70?1.5:1),dt); // Trots when she is left behind.
   else if(here>want+46){run(s,b,{x:2*b.x-goal.x,y:2*b.y-goal.y},b.speed*.7,dt);b.face=a} // Backwards, still playing.
   else b.face=a;
   return true;
  },
  touch(s,b,q){
   if(q.step)return;
   const w=WAYS.piper;q.step=1;b.flop=true;b.stun=Math.max(b.stun||0,w.daze);
   for(const h of s.hens)if(h!==b&&up(h)&&!aloft(h)&&distance(h,b)<w.ring)floor(h,w.daze);
   sound('clang');sound('norr',.4);sound('bawk');float(b.x,b.y-66,'Parp!',gold);
  }
 },
 /* ---------- big egg: sits down, and hatches into something worse ---------- */
 egg:{
  step(g,s,b,q,dt){
   const w=WAYS.egg;
   if(q.step===3){
    const m=q.go,done=fly(s,b,dt);if(m)knock(g,s,b,q,m);
    if(!up(b)||done){if(q.n>1)float(b.x,b.y-60,q.n>2?'Full house!':'Clonk!',gold)}
    if(done)q.step=q.t<=w.wobble?2:1;
    return;
   }
   if(!q.step)return;
   q.t-=dt*(last(s)?w.hurry:1);
   if(q.step===1&&q.t<=w.wobble){q.step=2;sound('bawk',.35)}
   if(q.t<=0)hatch(s,b);
  },
  walk(g,s,b,q,dt){
   b.vx=b.vy=0;if(q.step)return true;
   const w=WAYS.egg,k=kitchen(s),gate=k.gates[b.lane??1],v=pace(s,b,b.speed);
   if(gone(k,b)>=seat(s,b,gate)){q.step=1;q.t=w.hatch[heat(s)];b.face=Math.PI*.5+(b.id%2?.35:-.35);return true}
   b.face=Math.atan2(gate.way[1],gate.way[0]);b.vx=gate.way[0]*v;b.vy=gate.way[1]*v;b.x+=b.vx*dt;b.y+=b.vy*dt;b.walk+=v*dt*.072;return true;
  },
  // A sword only chips it. Pies, buns and bangs do what they always do.
  touch:(s,b,q,hp,player)=>player&&hp>1?1:undefined,
  booted(s,b,q,e){
   const w=WAYS.egg,far=kitchen(s).ice?w.ice:w.roll;
   if(!q.step)q.t=w.hatch[heat(s)];
   send(s,b,aim(s,b,e,far),far,w.time,e);q.step=3;q.n=0;sound('crate');return true;
  }
 },
 /* ---------- overbaked hen: a bang with legs ---------- */
 overbaked:{
  step(g,s,b,q,dt){
   const w=WAYS.overbaked;
   if(!q.go){
    const e=g.ents.find(e=>alive(e)&&e.blocking&&!(e.stun>0)&&distance(e,b)<b.r+(e.r||22)+14&&api.parry(e)&&api.blocks(e,b.x,b.y));
    if(e){api.block(e,(e.x+b.x)/2,(e.y+b.y)/2,true);e.riposte=api.riposteTime??1.5;if(g.stats)g.stats.parries++;sound('parry');boot(s,b,q,e,w.block)}
   }
   if(!q.step)return;
   b.flutter=1;const m=q.go;
   if(m&&!fly(s,b,dt)&&gonePart(m)*m.far>w.early&&s.hens.some(h=>h!==b&&up(h)&&!aloft(h)&&distance(h,b)<b.r+h.r+4))q.t=Math.min(q.t,dt); // Delivered.
   if((q.t-=dt)<=1e-9)bang(g,s,b,q);
  },
  walk(g,s,b,q,dt){
   if(q.step){b.vx=b.vy=0;b.face+=dt*11;b.flutter=1;return true}
   const near=(o,n)=>distance(o,b)<b.r+n,bait=kit.lure?.(s,b);
   if(near(s.oven,45)||s.sites.some(p=>p.kind==='wall'&&p.hp>0&&near(p,31))||bait&&near(bait,31)||g.ents.some(e=>alive(e)&&near(e,24))){b.vx=b.vy=0;light(s,b,q,null);return true}
   return false;
  },
  touch(s,b,q,hp,player,credit){
   if(banging===b)return;
   if(hp>0)light(s,b,q,credit||player);
   return 0; // Clang. She is past caring.
  },
  booted(s,b,q,e,how){boot(s,b,q,e,WAYS.overbaked[how]);return true}
 },
 /* ---------- goose: one big breath, one big honk ---------- */
 goose:{
  step(g,s,b,q,dt){
   if(!q.step)q.t=Math.max(0,q.t-dt);
   else if(q.step===1&&b.stun>0)q.step=3; // Knocked over with a chestful.
  },
  walk(g,s,b,q,dt){
   const w=WAYS.goose;
   if(q.step===3){q.step=0;q.t=w.every;return false}
   if(q.step===1){
    b.vx=b.vy=0;q.t-=dt;b.peckWind=cap(1-q.t/w.breath,0,1);b.flutter=.35+.4*b.peckWind;
    if(q.t<=0)honk(g,s,b,q);return true;
   }
   if(q.step===2){b.vx=b.vy=0;b.peckStrike=cap((q.t-=dt)/w.honk,0,1);b.flutter=.9;if(q.t<=0){q.step=0;q.t=w.every}return true}
   if(q.t>0||['tell','rush','air'].includes(s.boss?.state))return false;
   const rest=s.fury?.rest||[],e=g.ents.filter(e=>alive(e)&&exposed(e)&&!(e.stun>0)&&!(e.slip>0)&&!(rest[e.id]>0)&&distance(e,b)<w.far).sort((a,c)=>distance(a,b)-distance(c,b)||a.id-c.id)[0];
   if(!e)return false;
   // The aim is settled as she starts, so there is always somewhere to go.
   q.step=1;q.t=w.breath;b.windTarget=null;b.vx=b.vy=0;b.face=Math.atan2(e.y-b.y,e.x-b.x);
   if(s.fury)rest[e.id]=Math.max(rest[e.id]||0,w.breath+w.daze+.4);
   sound('charge');return true;
  },
  touch(s,b,q){
   if(q.step!==1)return;
   q.step=3;b.stun=WAYS.goose.choke;b.peckWind=0;sound('norr',.3);float(b.x,b.y-78,'Hurk!',gold);
  }
 }
 };
 // How far in she means to sit. Not in a pie: the nearest clear bit of floor on either side of it will do.
 function seat(s,b,gate){
  const w=WAYS.egg,want=w.sit*distance(gate,s.oven)+(b.id%5-2)*20,[x,y]=gate.way;
  const pies=s.sites.filter(p=>p.kind==='trap'&&p.hp>0).map(p=>({at:(p.x-gate.x)*x+(p.y-gate.y)*y,gap:Math.sqrt(Math.max(0,w.clear**2-((p.y-b.y)*x-(p.x-b.x)*y)**2))}));
  return pies.flatMap(p=>[p.at-p.gap,p.at+p.gap]).concat(want).filter(n=>pies.every(p=>Math.abs(n-p.at)>=p.gap-.01)).sort((m,n)=>Math.abs(m-want)-Math.abs(n-want))[0]??want;
 }
 function knock(g,s,b,q,m){
  const w=WAYS.egg,who=knight(g,m.who);
  for(const h of flock(s)){
   if(h===b||!up(h)||m.met.includes(h.id)||aloft(h)||h.state==='air'||distance(h,b)>=b.r+h.r+5)continue;
   m.met.push(h.id);q.n++;
   const side=(h.x-b.x)*m.y-(h.y-b.y)*m.x>0?-1:1,a=Math.atan2(m.y,m.x)+side*.8;
   hit(s,h,1,null,who);
   if(up(h)&&h!==s.boss){
    floor(h,w.daze);
    if(h.foe==='egg'){send(s,h,Math.atan2(h.y-b.y,h.x-b.x),m.far*.6,.5,who);Object.assign(h.fo,{step:3,n:0,t:h.fo.t||w.hatch[heat(s)]});h.fo.go.met=[b.id]}
    else if(h.foe!=='overbaked')h.shove={x:Math.cos(a)*330,y:Math.sin(a)*330,age:0,owner:null,bash:false};
   }
   if(b.hp<=1){hit(s,b,1,null,who);b.loose=false;return} // That was the last of the shell.
   b.hp--;b.flash=.1;
  }
 }
 function hatch(s,b){
  delete b.foe;delete b.fo;b.loose=false;
  Object.assign(b,root.CKHorde.breed(s,'heavy'),{chickSkin:'knight',r:24,stun:.45,cd:.7,walk:0,lift:0,flop:false});
  api.pluck?.(b.x,b.y,14);sound('crate');sound('crow');float(b.x,b.y-58,'Ta-dah!',rose);
 }
 function light(s,b,q,who){
  if(who)q.who=who.id;
  if(q.step)return;
  q.step=1;q.t=WAYS.overbaked.fuse[heat(s)];b.windTarget=null;sound('charge');float(b.x,b.y-56,'Uh oh.',cream);
 }
 function boot(s,b,q,e,far){
  const w=WAYS.overbaked;light(s,b,q,e);send(s,b,aim(s,b,e,far),far,.45,e);
  q.step=2;q.t=cap(q.t,w.least,w.most);sound('spring');
 }
 function bang(g,s,b,q){
  const w=WAYS.overbaked,who=knight(g,q.who),from={x:b.x,y:b.y},near=o=>distance(o,from)<w.ring;let done=0;
  // She goes first. Whatever is left of her still knows where it was standing.
  banging=b;b.loose=false;q.go=null;hit(s,b,b.hp,null,who);banging=null;
  sound('boom');api.serve?.(b.x,b.y);api.thud?.(b.x,b.y,70);
  for(const e of g.ents){
   if(!alive(e)||!exposed(e)||!near(e))continue;
   if(api.blocks(e,b.x,b.y)){const timed=api.parry(e);if(!timed)e.guard=Math.max(0,e.guard-w.guard);api.block(e,(e.x+b.x)/2,(e.y+b.y)/2,timed);continue}
   api.damage(e,null,w.knight,{dx:e.x-b.x,dy:e.y-b.y,kb:430,src:'flop',how:'was done to a crisp'});
  }
  for(const p of s.sites)if(p.hp>0&&p.kind!=='cannon'&&near(p))strike(g,b,p,w.wall,true);
  if(near(s.oven))strike(g,b,s.oven,w.oven,true);
  for(const h of flock(s)){
   if(h===b||!up(h)||h.state==='air'||!near(h))continue;
   if(h.foe==='overbaked'){const p=own(h);light(s,h,p,who);p.t=Math.min(p.t,w.next);continue}
   hit(s,h,w.hen,null,who);
   if(!up(h)){done++;continue}
   if(h===s.boss)continue;
   const a=Math.atan2(h.y-b.y,h.x-b.x);floor(h,.6);
   if(!h.loose)h.shove={x:Math.cos(a)*430,y:Math.sin(a)*430,age:0,owner:null,bash:false};
  }
  if(done>1)float(b.x,b.y-70,'Well done!',gold);
 }
 function honk(g,s,b,q){
  const w=WAYS.goose;q.step=2;q.t=w.honk;b.peckWind=0;b.peckStrike=1;
  sound('guard');sound('norr',.4);float(b.x,b.y-88,'HONK!',cream);
  for(const e of g.ents){
   if(!alive(e)||!exposed(e)||!heard(b,e))continue;
   if(api.blocks(e,b.x,b.y)){
    const timed=api.parry(e);api.block(e,e.x+(b.x-e.x)*.2,e.y+(b.y-e.y)*.2,timed);
    if(!timed){e.guard=Math.max(0,e.guard-w.guard);continue}
    // Straight back down the horn.
    e.riposte=api.riposteTime??1.5;if(g.stats)g.stats.parries++;sound('parry');
    q.step=3;b.peckStrike=0;b.stun=Math.max(b.stun||0,w.back);float(e.x,e.y-70,'Honk yourself!',gold);continue;
   }
   api.damage(e,null,0,{dx:e.x-b.x,dy:e.y-b.y,kb:330,src:'bash',stunT:w.daze,how:'was honked'});
  }
 }
 // Who is that? Once each, in a run, as soon as a person is near enough to look.
 function tips(g,s){
  if(s.loud>0||s.show>1.4)return;
  let met=told.get(s);if(!met)told.set(s,met=new Set());
  for(const b of s.hens){
   if(!b.foe||!up(b)||b.chute>0||met.has(b.foe)||!g.ents.some(e=>e.human&&alive(e)&&distance(e,b)<PEOPLE))continue;
   const f=root.CKFoes.FOES[b.foe];if(message(s,f.name+'! '+f.tip,3.8)===false)return;
   met.add(b.foe);if(s.fury)s.fury.teach=Math.max(s.fury.teach||0,2.4); // Long enough to read before the oven has its say.
   return;
  }
 }
 // On a night with the menu out, Mabel talks first. Once the dish is picked and she has said her bit, the news gets its turn.
 const spread=new WeakMap();
 function rest(g){
  const s=g.horde;if(!s.cast||s.show>0||spread.get(s)===s.wave||root.CKHorde.recipes(s).length)return;
  spread.set(s,s.wave);const t=news(root.CKHorde.newcomers(s),s.wave);if(t&&s.message!==t)message(s,t,4);
 }
 function step(g,dt){
  const s=g.horde;stage=g;if(s.phase!=='attack')return;
  for(const b of s.hens)if(b.foe&&up(b)&&!(b.chute>0))acts[b.foe].step?.(g,s,b,own(b),dt);
  tips(g,s);
 }
 /* ---------- what a helper does about them ---------- */
 const first=(g,b)=>g.ents.filter(p=>!p.human&&alive(p)).sort((a,c)=>distance(a,b)-distance(c,b)||a.id-c.id)[0];
 function helper(g,e){
  const s=g.horde;if(s.phase!=='attack')return null;
  const still={mx:0,my:0,atk:false,block:false,dash:false},go=(x,y,more)=>{const d=Math.hypot(x,y)||1;return {...still,mx:x/d,my:y/d,faceTo:Math.atan2(y,x),...more}};
  const foes=s.hens.filter(b=>b.foe&&up(b)&&!(b.chute>0));
  // Out of the ring. Nobody has to tell them twice.
  for(const b of foes)if(b.foe==='overbaked'&&own(b).step&&distance(e,b)<WAYS.overbaked.ring+26)return go(e.x-b.x||1,e.y-b.y);
  for(const b of foes)if(at(b,'goose',1)&&heard(b,e,24)){
   if(e.id%2)return {...still,faceTo:Math.atan2(b.y-e.y,b.x-e.x),block:true};
   const side=(e.x-b.x)*Math.sin(b.face)-(e.y-b.y)*Math.cos(b.face)>0?1:-1;return go(Math.sin(b.face)*side,-Math.cos(b.face)*side);
  }
  // One of them goes after her. The rest have an oven to mind.
  const k=kitchen(s),job=foes.filter(b=>(at(b,'thief',2)||at(b,'piper',0))&&root.CKKitchens.within(s,k,b,k.look)&&first(g,b)===e).sort((a,c)=>distance(a,e)-distance(c,e))[0];
  if(!job)return null;
  const x=job.x+(job.vx||0)*.15-e.x,y=job.y+(job.vy||0)*.15-e.y,d=Math.hypot(x,y)||1,reach=job.r+(job.foe==='thief'?22:44);
  return {...still,mx:d>reach?x/d:0,my:d>reach?y/d:0,faceTo:Math.atan2(y,x),atk:d<reach+16&&!(e.atkCd>0)&&!(e.swing>0)&&!e.atkWas&&(!kit.brave||kit.brave(s,e))};
 }
 // Hens a helper has the sense to leave alone just now.
 function leave(b){
  const s=stage?.horde,q=b.fo?.step||0;
  if(b.foe==='egg')return q===0||q===3;
  if(b.foe!=='overbaked')return false;
  return q>0||!!s&&(distance(b,s.oven)<WAYS.overbaked.ring||s.sites.some(p=>p.kind==='wall'&&p.hp>0&&distance(p,b)<WAYS.overbaked.ring));
 }
 return {step,rest,helper,leave,quick,
  walk:(g,b,dt)=>!!acts[b.foe]?.walk?.(g,g.horde,b,own(b),dt),
  // What a blow does to one of these. undefined means what it always does.
  touch:(s,b,hp,player,credit)=>b.chute>0?undefined:acts[b.foe]?.touch?.(s,b,own(b),hp,player,credit),
  // A shield or a big swing has caught her. True when she has already gone flying.
  booted:(s,b,e)=>!(b.chute>0)&&(e.swingKind==='bash'||e.swingKind==='heavy')&&!!acts[b.foe]?.booted?.(s,b,own(b),e,e.swingKind),
  // Cannons look up first. Pies never catch what is over them, a rolling egg, or the thief with her head in one.
  first:(a,b)=>(at(b,'balloon',0)?1:0)-(at(a,'balloon',0)?1:0),
  over:b=>aloft(b)||b.foe==='thief'||at(b,'egg',0)||at(b,'egg',3)};
}

/* ---------- drawing ---------- */
// The floor under each of them, asked for by the feathers so that they never hide a warning.
function warns(b){
 if(b.foe==='overbaked'&&b.fo?.step)return [[b.x,b.y,WAYS.overbaked.ring,WAYS.overbaked.ring]];
 if(at(b,'goose',1))return [.35,.72].map(k=>[b.x+Math.cos(b.face)*WAYS.goose.far*k,b.y+Math.sin(b.face)*WAYS.goose.far*k,WAYS.goose.far*k*.62,WAYS.goose.far*k*.62]);
 return [];
}
const sheet=(w,h,paint)=>{const v=root.document?.createElement?.('canvas'),c=v?.getContext?.('2d');if(!c)return null;v.width=w*2;v.height=h*2;c.scale(2,2);paint(c);return v};
function skin(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r/50,r/50);c.lineWidth=4.5;c.strokeStyle=ink;c.lineJoin='round';
 const bag=()=>{c.beginPath();c.moveTo(0,56);c.bezierCurveTo(-58,22,-52,-52,0,-52);c.bezierCurveTo(52,-52,58,22,0,56);c.closePath()};
 bag();c.fillStyle='#d83a35';c.fill();c.save();c.clip();
 c.fillStyle='#a92333';c.beginPath();c.ellipse(16,18,44,52,.2,0,7);c.fill();c.fillStyle='#ef5144';c.beginPath();c.ellipse(-8,-8,40,46,.1,0,7);c.fill();c.restore();
 c.fillStyle='#ffd9c8';c.beginPath();c.ellipse(-19,-24,8,15,.5,0,7);c.fill();
 bag();c.stroke();c.fillStyle='#d83a35';c.beginPath();c.moveTo(0,53);c.lineTo(-9,66);c.lineTo(9,66);c.closePath();c.fill();c.stroke();c.restore();
}
let bagArt;
const bag=(c,x,y,a=0)=>{
 bagArt??=sheet(60,72,k=>skin(k,30,30,26))||0;
 c.save();c.translate(x,y);c.rotate(a);if(bagArt)c.drawImage(bagArt,-30,-30,60,72);else skin(c,0,0,26);c.restore();
};
function floorMarks(c,g,t){
 for(const b of g.horde.hens){
  const q=b.fo;if(!b.foe||!up(b)||!q)continue;
  if(b.foe==='piper'&&!q.step){
   c.save();c.translate(b.x,b.y);c.lineWidth=9;c.strokeStyle='#24432f66';c.beginPath();c.arc(0,0,WAYS.piper.ring,0,7);c.stroke();
   c.rotate(t*.35);c.lineWidth=4;c.strokeStyle='#a4f0be';c.globalAlpha=.8;c.setLineDash([26,17.98]);c.beginPath();c.arc(0,0,WAYS.piper.ring,0,Math.PI*2);c.stroke();c.restore();
  }else if(b.foe==='overbaked'&&q.step){
   const w=WAYS.overbaked,k=cap(1-q.t/w.fuse[0],.06,1),beat=t?.5+.5*Math.sin(t*(12+k*26)):.7;
   c.save();c.translate(b.x,b.y);
   c.fillStyle='#ff6a1e';c.globalAlpha=.16+.10*beat;c.beginPath();c.arc(0,0,w.ring,0,7);c.fill();
   c.globalAlpha=.34;c.beginPath();c.arc(0,0,w.ring*k,0,7);c.fill();
   c.globalAlpha=1;c.lineWidth=9;c.strokeStyle='#4a1508aa';c.beginPath();c.arc(0,0,w.ring,0,7);c.stroke();
   c.lineWidth=4.5;c.strokeStyle=beat>.5?'#ffd873':'#ff8a2e';c.beginPath();c.arc(0,0,w.ring,0,7);c.stroke();c.restore();
  }else if(at(b,'goose',1)){
   const w=WAYS.goose,k=cap(1-q.t/w.breath,.05,1),wedge=r=>{c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-w.wide,w.wide);c.closePath()};
   c.save();c.translate(b.x,b.y);c.rotate(b.face);
   c.fillStyle='#ffe08a';c.globalAlpha=.24;wedge(w.far);c.fill();c.globalAlpha=.42;wedge(w.far*k);c.fill();
   c.globalAlpha=1;c.lineJoin='round';c.lineWidth=9;c.strokeStyle='#5a3a10aa';wedge(w.far);c.stroke();c.lineWidth=4.5;c.strokeStyle='#fff3c4';wedge(w.far);c.stroke();c.restore();
  }
 }
}
// Where the middle of a shell is, above her feet, in sizes of her.
const EGG=.42;
// Under a pair of bloomers it hangs still, or it would spin those round as well.
const wobble=(b,t)=>{const q=b.fo||{};return b.chute>0?0:q.step===3||!q.step?(Math.cos(b.face)<0?-1:1)*(b.walk||0)*.55:q.step===2&&t?.19*Math.sin(t*27):q.step===1&&t?.045*Math.sin(t*3.2+b.id):0};
// How much higher than a hen's her life bar goes, to clear a neck, a shell or a set of pipes.
const TALL=Object.freeze({goose:34,egg:14,piper:12}),tall=b=>TALL[b.foe]||0;
// Called twice by paintEnemy, with the pen already at her feet: once before she is drawn and once after.
// raised is true when hen-attacks.js has already lifted the pen as high as she is.
function dress(c,g,b,size,front,motion,raised){
 const q=b.fo||{step:0,t:0,n:0},t=motion?g.clock:0;
 if(!front&&!raised&&b.lift>0)c.translate(0,-b.lift);
 if(b.foe==='balloon'&&!front&&!q.step){
  const tilt=t?.07*Math.sin(t*2.3+b.id):.03;c.save();c.translate(size*.12,-size*.9);c.rotate(tilt);
  c.strokeStyle=ink;c.lineWidth=2.6;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(7*Math.cos(t*3),-size*.8,0,-size*1.5);c.stroke();bag(c,0,-size*1.5-34);c.restore();
 }
 if(b.foe==='egg'){
  if(!front){
   const a=wobble(b,t),hop=q.step===2&&t?Math.abs(Math.sin(t*13.5))*4:0;c.translate(0,-hop-size*EGG);c.rotate(a);c.translate(0,size*EGG);return;
  }
  shell(c,b,size,q,t,g.horde);
 }
 if(b.foe==='overbaked'&&q.step){
  if(!front){const k=t?.5+.5*Math.sin(t*34):.5;c.translate(t?Math.sin(t*61)*1.6:0,0);c.scale(1+.10*k,1+.07*k);
   const r=size*2.1,glow=c.createRadialGradient(0,-size*.4,2,0,-size*.4,r);glow.addColorStop(0,'#ffd264');glow.addColorStop(.4,'#ff7a1e99');glow.addColorStop(1,'#ff5a0000');c.fillStyle=glow;c.fillRect(-r,-r-size*.4,r*2,r*2)}
 }
}
// Where the shell has gone, in sizes of her. The hole comes with a tenant.
const CRACKS=[[[-.66,-.06],[-.38,.12],[-.14,-.14],[.10,.12],[.36,-.10],[.64,.08]],[[-.14,-.14],[-.28,-.50],[-.06,-.72]],[[.36,-.10],[.50,-.46]],[[.10,.30],[.02,.56]]];
const HOLE=[[-.70,-.10],[-.44,-.42],[-.20,-.30],[.08,-.50],[.34,-.32],[.68,-.14],[.46,.20],[.20,.10],[-.06,.30],[-.36,.12]];
function shell(c,b,size,q,t,s){
 const most=WAYS.egg.hatch[heat(s)],n=!q.step?0:q.t<most/3?2:q.t<most*2/3?1:0;if(!n)return;
 c.save();c.translate(0,-size*(EGG+.12));c.scale(size,size);c.lineJoin='round';c.lineCap='round';c.strokeStyle='#54301f';c.lineWidth=.075;
 for(const [i,line] of CRACKS.entries()){if(n<2?i>1:!i)continue;c.beginPath();line.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
 if(n>1){ // Somebody is at home, and is not pleased.
  c.beginPath();HOLE.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle='#231222';c.fill();c.stroke();
  const shut=t&&(t*.9+b.id*.37)%1>.93,look=t?.07*Math.sin(t*2.7+b.id):0;
  for(const x of [-.25,.23]){
   c.fillStyle='#fffbe9';c.beginPath();c.ellipse(x,-.09,.185,shut?.03:.175,0,0,7);c.fill();
   if(!shut){c.fillStyle='#17101a';c.beginPath();c.arc(x+look,-.06,.095,0,7);c.fill()}
  }
  c.strokeStyle='#7a3d1c';c.lineWidth=.11;c.beginPath();c.moveTo(-.46,-.36);c.lineTo(-.10,-.20);c.moveTo(.46,-.36);c.lineTo(.08,-.20);c.stroke();
 }
 c.restore();
}
function note(c,x,y,k,a){
 c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);c.strokeStyle=ink;c.fillStyle='#c9ffd9';c.lineWidth=2.2;
 c.beginPath();c.ellipse(-3,6,5.2,4,-.4,0,7);c.rect(.8,-11,2.6,17);c.moveTo(3.4,-11);c.quadraticCurveTo(12,-7,8.4,1);c.quadraticCurveTo(8.6,-4,3.4,-5.4);c.closePath();c.stroke();c.fill();c.restore();
}
// Over the top of everybody: tunes, sparks, a honk on its way, and a balloon with nobody on it.
function above(c,g,motion){
 const t=motion?g.clock:0;
 for(const b of g.horde.hens){
  const q=b.fo;if(!b.foe||!up(b)||!q)continue;
  if(b.foe==='balloon'&&q.step&&q.t<1.6){
   const y=b.y-WAYS.balloon.lift-60;
   if(q.n===2){c.save();c.globalAlpha=cap((1.6-q.t)*2,0,1);bag(c,b.x+Math.sin(q.t*9)*10,y-q.t*q.t*90-q.t*40,Math.sin(q.t*8)*.2);c.restore()}
   else if(q.t<.22){
    const k=q.t/.22;c.save();c.translate(b.x,y);c.globalAlpha=1-k*k;c.strokeStyle='#fff3dd';c.lineWidth=5;c.lineCap='round';
    for(let i=0;i<9;i++){const a=i*.7;c.beginPath();c.moveTo(Math.cos(a)*(12+k*16),Math.sin(a)*(12+k*16));c.lineTo(Math.cos(a)*(20+k*30),Math.sin(a)*(20+k*30));c.stroke()}
    c.fillStyle='#d83a35';for(let i=0;i<5;i++){const a=i*1.3+.4,d=10+k*44;c.beginPath();c.ellipse(Math.cos(a)*d,Math.sin(a)*d+k*k*26,7,4,a,0,7);c.fill()}c.restore();
   }
  }else if(b.foe==='piper'&&!q.step&&!(b.stun>0)){
   for(let i=0;i<3;i++){const u=t?(t*.55+i/3+b.id*.13)%1:.25+i*.25;c.globalAlpha=Math.min(1,u*5,(1-u)*2.4);note(c,b.x-8+Math.sin(u*6+i*2)*13+i*7,b.y-b.r*2.6-u*46,.8+.35*u,Math.sin(u*8+i)*.35)}c.globalAlpha=1;
  }else if(b.foe==='overbaked'&&q.step){
   c.save();c.translate(b.x,b.y-b.r*2.1);c.lineCap='round';
   for(let i=0;i<7;i++){const u=t?(t*2.6+i*.143)%1:.4,a=i*2.4+Math.floor((t||0)*2.6+i*.143)*1.7,d=4+u*22;c.globalAlpha=1-u;c.strokeStyle=i%2?'#fff0a8':'#ff9a2e';c.lineWidth=3.4*(1-u)+1;c.beginPath();c.moveTo(Math.cos(a)*d*.6,Math.sin(a)*d*.6-u*8);c.lineTo(Math.cos(a)*d,Math.sin(a)*d-u*10);c.stroke()}
   c.restore();
  }else if(at(b,'goose',2)){
   const w=WAYS.goose,u=1-q.t/w.honk;c.save();c.translate(b.x+Math.cos(b.face)*b.r*1.3,b.y-b.r*1.4+Math.sin(b.face)*b.r*.6);c.rotate(b.face);c.lineCap='round';
   for(let i=0;i<4;i++){const d=(u*1.25-i*.16)*w.far;if(d<14||d>w.far)continue;c.globalAlpha=1-d/w.far*.7;c.strokeStyle=ink;c.lineWidth=11;c.beginPath();c.arc(0,0,d,-w.wide,w.wide);c.stroke();c.strokeStyle='#fff3c4';c.lineWidth=6;c.beginPath();c.arc(0,0,d,-w.wide,w.wide);c.stroke()}
   c.restore();
  }
 }
}
/* ---------- the gate boards ---------- */
// The very hen who is coming, taken from the model once and kept. Asked for before the cast is posed, never after.
const faces=new Map();
function face(kind){
 if(faces.has(kind))return faces.get(kind);
 const rig=root.CKArmour,f=root.CKFoes?.FOES[kind];if(!rig?.prepare||!f)return null;
 const bird={id:'board'+kind,foe:kind,fo:{step:0,t:0,n:0},type:f.base,chick:true,chickSkin:'hen',color:'#ffdb76',fx:{},face:Math.PI-.55,hp:1,max:1,r:f.r,walk:0,vx:0,vy:0,x:0,y:0,stun:0,flash:0,peck:0,flutter:0};
 let art=null;
 try{if(rig.prepare([bird],0,true,{motion:false,mounted:()=>'bird',winner:()=>false}))art=sheet(46,46,c=>{
  const tall={balloon:.36,goose:.47,piper:.46,egg:.52}[kind]||.52;
  if(kind==='balloon'){c.save();c.translate(24,14);c.scale(.46,.46);c.strokeStyle=ink;c.lineWidth=5;c.beginPath();c.moveTo(0,20);c.lineTo(0,50);c.stroke();bag(c,0,0);c.restore()}
  c.translate(kind==='goose'?26:23,kind==='balloon'?35:kind==='goose'?34:32);rig.draw(c,bird,46*tall*.62,false)})}catch{}
 if(art)faces.set(kind,art);return art;
}
// foes: {kind: how many}. Drawn along the bottom edge of the board. Returns how wide the row came out.
function board(c,x,y,foes,scale=1){
 const list=Object.entries(foes||{}).filter(([k,n])=>n>0&&root.CKFoes?.FOES[k]);if(!list.length)return 0;
 const w=list.map(([,n])=>n>1?58:42),all=w.reduce((a,b)=>a+b,0);let left=-all/2;
 c.save();c.translate(x,y);c.scale(scale,scale);
 for(const [i,[k,n]] of list.entries()){
  const art=face(k);
  c.fillStyle='#d9853f';c.strokeStyle='#210d19';c.lineWidth=3;c.beginPath();c.arc(left+20,0,19,0,7);c.fill();c.stroke();
  if(art)c.drawImage(art,left-5,-29,50,50);
  if(n>1){c.font='17px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#210d19';c.fillStyle=cream;c.strokeText('x'+n,left+47,3);c.fillText('x'+n,left+47,3)}
  left+=w[i];
 }
 c.restore();return all*scale;
}
// 'New tonight' for the ribbon at the break, while there is still time to do something about it.
function news(met,wave){const f=root.CKFoes?.FOES[met?.[wave]];return f?'New tonight: '+f.article+'. '+f.tip:null}
root.CKFoeActs={WAYS,install,aloft,last,heard,warns,floor:floorMarks,dress,tall,above,board,news};
})(globalThis);
