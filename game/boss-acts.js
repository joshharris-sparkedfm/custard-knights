// Sergeant Peck, the Siege Coop and Motherclukka. The Sunday Roast keeps its own rules, in oven-watch.js.
// Every one of these fights comes in three rounds. Each round ends in a stagger, a change of clothes and a new
// move, and every new move has its own mark on the floor and its own answer. People always do harm, and twice
// as much in an opening. Helpers, cannons and traps get a share of each round and never the last crumb of it,
// so a kitchen with nobody in it cannot win. Everything a boss is up to sits on the boss, as plain JSON.
(function(root){
'use strict';
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cream='#ffefdb',gold='#ffdc88',rose='#ff9583';
// The dials. How much health a boss walks in with is SIZE in horde.js.
const RULES=Object.freeze({
 notch:Object.freeze([.68,.35,0]), // where each round ends, as a share of the whole
 staff:.3,      // the most of one round that helpers and the kitchen may take between them
 reel:1.5,      // seconds of stagger between rounds. Nothing gets through
 shove:520,     // how hard everybody is pushed back when it starts
 wary:3.6,      // seconds on guard after a proper opening, so nobody is dazed for ever
 flinch:.45,    // all a timed block buys while it is on guard
 smug:.7,       // all you get after a charge that flattened somebody
 late:Object.freeze({peck:45,coop:60,mother:85}),ease:35,most:6, // past `late` a slow crew's blows start to count for more, to be done `ease` seconds later
 bored:20,      // this long without a person hitting it and it goes for the oven
 // By heat: how long the marks stay up, what a big knock costs and what one peck costs the oven.
 pace:Object.freeze([1.2,1,.88]),knock:Object.freeze([1,2,2]),bite:Object.freeze([2,2,3]),
 stoke:.25,     // how much of the oven comes back when it falls
 warm:Object.freeze([.35,.22,.125]), // and when a round is won, by heat. Four people chasing one bird leave nobody at home
 // On Mild nobody in the flock fights back, so all of it reaches the oven. While the boss is up they have one eye on the show.
 gawp:Object.freeze([1,0,0]),
 home:.5,       // with the oven below this and everybody away from it, somebody is asked to go back
 lure:240,      // how far off a person can catch its eye
 spoon:172,egg:24,wing:345,puff:.065,blow:.95
});
const ROUNDS=RULES.notch.length;
const CAST=Object.freeze({
 peck:{deck:[['charge'],['parade','charge'],['turn','parade']],beat:[4.6,3.8,3.4],
  enter:'Here to inspect your kitchen. He is not impressed.',
  shout:[,'Parade charge! Bonk his recruits, or clear the lanes.','He charges there AND back! Stay out of the lane.'],
  line:'curdled',cheer:"THAT'S CURDLED IT!",end:n=>n+' is dismissed.'},
 coop:{deck:[['bell'],['spoon','bell'],['roll','spoon']],beat:[5.2,4,3.6],
  enter:'It is a hen house. It has wheels. It has a grudge.',
  shout:[,'It found the big spoon! Leave the ring, or time a block.','The brakes have gone! Block, bash or a barricade tips it.'],
  line:'stuffing',cheer:'STUFFING KNOCKED OUT!',end:n=>n+' is now flat pack.'},
 mother:{deck:[['charge'],['eggs','charge'],['brood','eggs','charge']],beat:[5.8,4.4,4],
  enter:'She would like to speak to the manager.',
  shout:[,'Giant eggs! Swing to bat them back at her.','She wants to sit on your oven. Do not let her get comfy.'],
  line:'goose',cheer:'YOUR GOOSE IS COOKED!',end:n=>n+' storms off. One star.'}
});
const plays=b=>!!b&&!!CAST[b.id];
function ready(b){
 b.max??=b.hp;
 if(!b.stage)Object.assign(b,{stage:1,age:0,wary:0,reel:0,staffed:0,turns:0,seen:0});
 // Somebody took a short cut. Put it in the round its health says.
 while(b.stage<ROUNDS&&b.hp<floorOf(b))b.stage++;
 return b;
}
const floorOf=b=>Math.round(b.max*RULES.notch[b.stage-1]);
const staff=b=>Math.ceil(b.max*((RULES.notch[b.stage-2]??1)-RULES.notch[b.stage-1])*RULES.staff);
// The kitchen has done its bit. Helpers, cannons and traps leave this one to you.
const spared=b=>plays(b)&&!!b.stage&&(b.reel>0||b.staffed>=staff(b)||b.hp-floorOf(b)<=1);
// The Long Night is one heat for everybody, and it is a hot one.
const heat=s=>s.wave>15?1:s.spice||0;
// A crew that is struggling hits harder as it goes on, just enough to be done by about `by`. A crew that is not never notices.
function haste(b){
 const age=b.age||0,late=RULES.late[b.id];if(age<late)return 1;
 return cap(b.hp/Math.max(8,late+RULES.ease-age)*age/Math.max(1,b.dealt||0),1,RULES.most);
}
// What one blow takes off. e is whoever landed it, if anybody did.
function take(b,hp,e){
 ready(b);
 if(!(hp>0)||b.reel>0)return 0;
 const left=b.hp-floorOf(b),blow=b.stun>0?hp*2:hp;
 if(!e?.human){
  const n=Math.min(blow,left-1,staff(b)-b.staffed);if(!(n>0))return 0;
  b.staffed+=n;return n;
 }
 b.seen=b.age;b.dealt=(b.dealt||0)+blow;const n=Math.min(left,blow*haste(b));
 if(b.move==='brood')b.puffed=(b.puffed||0)+n;
 return n;
}
// How long it is dazed for. Less if it saw that coming, and less again if it is pleased with itself.
function daze(b,t){
 ready(b);
 if(b.smug)t=Math.min(t,RULES.smug);else if(b.wary>0)t=Math.min(t,RULES.flinch);
 b.smug=0;b.stunFor=t;return t;
}
const beat=b=>{ready(b);return CAST[b.id].beat[b.stage-1]};
function drop(b){b.move=null;b.squad=null;b.fan=null;b.mark=null;b.storm=0}

// Every shape on the floor that is about to hurt. The painter, the helpers and the tests all read this one list.
function marks(s){
 const b=s.boss,out=[];if(!plays(b)||!(b.hp>0))return out;
 for(const q of b.rollers||[])if(q.back==null)out.push({kind:'lane',x:q.x,y:q.y,a:q.a,len:q.left,w:q.r+16,k:1,live:true,key:'egg'+q.id,egg:true});
 const tell=b.state==='tell',live=b.state==='rush'||b.state==='air';
 if(b.stun>0||b.reel>0||!tell&&!live)return out;
 const k=tell?cap(1-b.timer/(b.windFor||1.12),0,1):1,key=b.move+':'+b.turns+':'+(b.leg||0);
 const lane=(o,w,more)=>out.push({kind:'lane',x:o.x,y:o.y,a:b.face,len:Math.max(0,b.len-(b.ran||0)),w,k,live,key,...more});
 if(!b.move){if(b.id!=='coop')out.push({kind:'lane',x:b.x,y:b.y,a:b.face,len:room(b.x,b.y,b.face,504*(tell?root.CKKitchens.of(s.kitchen).dash||.5:Math.max(0,b.timer))),w:b.r+22,k,live,key})}
 else if(b.move==='parade'){lane(b,b.r+20);for(const q of b.squad||[])lane({x:b.x-Math.sin(b.face)*q.side*RANK,y:b.y+Math.cos(b.face)*q.side*RANK},q.r+20,{side:q.side})}
 else if(b.move==='turn')lane(b,b.r+22,{back:!b.leg});
 else if(b.move==='roll')lane(b,b.r+20);
 else if(b.move==='spoon')out.push({kind:'ring',x:b.x,y:b.y,r:RULES.spoon,k,live,key,a:spoonAt(b)});
 else if(b.move==='eggs')for(const q of b.fan||[])out.push({kind:'lane',x:b.x,y:b.y,a:q.a,len:q.len,w:RULES.egg+16,k,live,key,egg:true});
 else if(b.move==='brood'&&b.mark)out.push({kind:'ring',x:b.mark.x,y:b.mark.y,r:NEST,k:b.state==='air'?1:k*.6,live,key,shade:true});
 return out;
}
// Is this spot in trouble, and which way is out? The nearest way wins.
function danger(s,x,y,pad=20){
 let worst=null;
 for(const m of marks(s)){
  const dx=x-m.x,dy=y-m.y;let out=null;
  if(m.kind==='ring'){const d=Math.hypot(dx,dy)||1;if(d<m.r+pad)out={x:dx/d,y:dy/d,deep:m.r+pad-d}}
  else{
   const c=Math.cos(m.a),n=Math.sin(m.a),along=dx*c+dy*n,side=dy*c-dx*n;
   if(along>-pad&&along<m.len+pad&&Math.abs(side)<m.w+pad){const way=m.side||(side<0?-1:1);out={x:-n*way,y:c*way,deep:m.w+pad-side*way}}
  }
  if(out&&(!worst||out.deep>worst.deep))worst={...out,k:m.k,live:m.live,key:m.key,egg:m.egg};
 }
 return worst;
}
const RANK=82,NEST=92,HOP=.85,LINGER=2.8;
const spoonAt=b=>b.face+(b.state==='rush'?Math.PI*2*cap(1-b.timer/RULES.blow,0,1):-.5*cap(1-b.timer/(b.windFor||1),0,1));
// How far it can go this way before it runs out of kitchen.
function room(x,y,a,most){
 const c=Math.cos(a),n=Math.sin(a);
 return cap(Math.min(c>.001?(1165-x)/c:c<-.001?(185-x)/c:1e9,n>.001?(700-y)/n:n<-.001?(180-y)/n:1e9),0,most);
}

function install(kit){
 const {api,hit,strike,warn,rush,exposed}=kit,{alive}=api;
 const float=(x,y,t,c=cream)=>api.float?.(x,y,t,c),pluck=(x,y,n,a=null)=>api.pluck?.(x,y,n,a);
 // It has come for the people. The staff will do if there is nobody else.
 const victim=(g,b)=>{const near=list=>list.sort((p,q)=>distance(p,b)-distance(q,b)||p.id-q.id)[0];return near(g.ents.filter(e=>e.human&&alive(e)))||near(g.ents.filter(alive))||g.horde.oven};
 const wind=(g,b,move,t)=>{b.move=move;b.state='tell';b.timer=b.windFor=t*RULES.pace[heat(g.horde)];b.ran=0;b.rushed=[];b.vx=b.vy=0;b.windTarget=null};
 function aim(g,b,most){
  const e=victim(g,b);b.chargeSeat=e.human||0;b.face=Math.atan2(e.y-b.y,e.x-b.x);b.len=room(b.x,b.y,b.face,most);
  if(b.len<190){const [x,y]=root.CKKitchens.of(g.horde.kitchen).about?.[b.y<440?0:1]||[640,440];b.face=Math.atan2(y-b.y,x-b.x);b.len=room(b.x,b.y,b.face,most)} // Nose to the wall. Come about.
 }
 const go=(b,speed)=>{b.state='rush';b.ran=0;b.timer=b.len/speed};
 // An opening the crew has earned. It never gets shorter, whatever happened just before.
 function open(s,b,t,why){
  drop(b);b.state='walk';b.wary=b.smug=0;b.vx=b.vy=0;b.stun=b.stunFor=t;b.special=beat(b);
  warn(s,why,Math.min(t,1.9));
 }
 // The same, when it only ran out of ideas.
 function rest(s,b,t,why){
  drop(b);b.state='walk';b.vx=b.vy=0;b.special=beat(b);b.stun=daze(b,t);if(b.stun>1&&why)warn(s,why,Math.min(b.stun,1.6));
 }
 // One knock from something large. Says what came of it.
 function bump(g,from,e,amount,how){
  if(!alive(e)||!exposed(e))return '';
  if(api.blocks(e,from.x,from.y)){
   const parry=api.parry(e);api.block(e,(e.x+from.x)/2,(e.y+from.y)/2,parry);
   if(!parry){e.guard=Math.max(0,e.guard-.4);return 'held'}
   e.riposte=api.riposteTime??1.5;g.stats.parries++;api.sound('parry');return 'parry';
  }
  api.damage(e,null,amount,{dx:e.x-from.x||1,dy:e.y-from.y,kb:430,src:'peck',how});return 'hit';
 }
 const fling=(s,h,from,hp,owner)=>{
  const a=Math.atan2(h.y-from.y,h.x-from.x);hit(s,h,hp,null,owner);
  if(h.hp>0){h.act=null;h.windTarget=null;h.stun=.7;h.shove={x:Math.cos(a)*620,y:Math.sin(a)*620,age:0,owner:null,bash:false}}
 };
 // Straight on, until it meets a barricade or runs out of lane.
 function charge(g,b,dt,speed){
  const s=g.horde,step=Math.min(speed*dt,b.len-b.ran);
  b.timer-=dt;b.ran+=step;b.x+=Math.cos(b.face)*step;b.y+=Math.sin(b.face)*step;b.walk+=dt*17;
  const wall=s.sites.find(p=>p.kind==='wall'&&p.hp>0&&distance(p,b)<b.r+35);
  if(wall){strike(g,b,wall,3,true);return b.hp>0?'wall':'gone'}
  return b.ran>=b.len-.01?'end':'';
 }
 const START={
  parade(g,b){
   aim(g,b,400);wind(g,b,'parade',1.45);
   b.squad=[-1,1].map(side=>({id:9000+b.turns*2+(side+1)/2,side,r:21,face:b.face,walk:0,vx:0,vy:0,flash:0,stun:0,hp:1,max:1,state:'walk',color:'#ffdb76',chick:true,chickSkin:'knight',fx:{},
    x:b.x-Math.cos(b.face)*92-Math.sin(b.face)*side*RANK*.5,y:b.y-Math.sin(b.face)*92+Math.cos(b.face)*side*RANK*.5}));
   api.sound('gateBell',2);warn(g.horde,b.turns<2?CAST.peck.shout[1]:'By the left! Quick charge!',1.5);
  },
  turn(g,b){aim(g,b,430);b.leg=0;wind(g,b,'turn',1);api.sound('crow');warn(g.horde,'There and back! Stay out of the lane.',1.4)},
  spoon(g,b){aim(g,b,400);wind(g,b,'spoon',1.15);api.sound('spring');warn(g.horde,b.turns<2?CAST.coop.shout[1]:'Stirring! Leave the ring, or time a block.',1.5)},
  roll(g,b){aim(g,b,600);b.leg=0;wind(g,b,'roll',1.05);api.sound('alarm');warn(g.horde,b.turns<2?CAST.coop.shout[2]:'Here it comes again! Tip it over.',1.6)},
  eggs(g,b){
   aim(g,b,760);wind(g,b,'eggs',1.05);b.fan=[-.34,0,.34].map(o=>({a:b.face+o,len:room(b.x,b.y,b.face+o,800)}));
   api.sound('bawk');warn(g.horde,b.turns<2?CAST.mother.shout[1]:'More eggs! Swing to bat them back.',1.5);
  },
  brood(g,b){
   const s=g.horde;wind(g,b,'brood',1);b.from={x:b.x,y:b.y};const seat=root.CKKitchens.of(s.kitchen).brood;b.mark={x:s.oven.x+seat[0],y:s.oven.y+(seat[1]??(b.y<s.oven.y?-14:26))};b.face=Math.atan2(b.mark.y-b.y,b.mark.x-b.x);
   api.sound('crow');warn(s,b.turns<2?CAST.mother.shout[2]:'She is off to the oven again!',1.7);
  }
 };
 const RUN={
  parade(g,b,dt){
   const s=g.horde,c=Math.cos(b.face),n=Math.sin(b.face);
   if(b.state==='tell'){
    b.timer-=dt;
    for(const q of b.squad){const x=b.x-n*q.side*RANK,y=b.y+c*q.side*RANK,f=Math.min(1,dt*6);q.vx=(x-q.x)*6;q.vy=(y-q.y)*6;q.x+=(x-q.x)*f;q.y+=(y-q.y)*f;q.walk+=dt*12;q.face=b.face;q.flutter=.4}
    if(!b.squad.length){open(s,b,2.5,'Where is everybody? Strike now!');api.sound('slip');return}
    if(b.timer<=0){go(b,500);api.sound('crow')}
    return;
   }
   const end=charge(g,b,dt,500);
   for(const q of b.squad){
    q.x=b.x-n*q.side*RANK;q.y=b.y+c*q.side*RANK;q.walk+=dt*17;q.state='rush';
    const wall=s.sites.find(p=>p.kind==='wall'&&p.hp>0&&distance(p,q)<q.r+31);
    if(wall)q.hp=0;
    for(const e of g.ents)if(q.hp>0&&!b.rushed.includes(e.id)&&distance(e,q)<q.r+20){b.rushed.push(e.id);const r=bump(g,q,e,1,'was trampled by a parade');if(r==='hit')b.smug=1;if(r==='parry')q.hp=0}
    if(q.hp<=0){pluck(q.x,q.y,12,b.face);api.sound('bawk')}
   }
   b.squad=b.squad.filter(q=>q.hp>0);
   if(end==='gone')return;
   if(end==='wall'){disband(b);open(s,b,2.3,'Beak stuck! Strike now.');return}
   rush(g,b);if(b.stun>0){disband(b);drop(b);return}
   if(end){disband(b);rest(s,b,1.9,'Halt! Strike now.')}
  },
  turn(g,b,dt){
   const s=g.horde;
   if(b.state==='tell'){b.timer-=dt;if(b.timer<=0){go(b,540);api.sound('crow')}return}
   const end=charge(g,b,dt,540);if(end==='gone')return;
   if(end==='wall'){open(s,b,2.5,'Beak stuck! Strike now.');return}
   rush(g,b);if(b.stun>0){drop(b);return}
   if(!end)return;
   if(!b.leg){const back=b.ran,smug=b.smug;wind(g,b,'turn',.55);b.leg=1;b.len=back;b.smug=smug;b.face+=Math.PI;api.sound('spring');warn(s,'About turn! He is coming back.',1);return}
   rest(s,b,2.6,'Dizzy! Strike now.');
  },
  spoon(g,b,dt){
   const s=g.horde;
   if(b.state==='tell'){b.timer-=dt;if(b.timer<=0){b.state='rush';b.timer=RULES.blow;b.at=b.face;api.sound('dash')}return}
   b.timer-=dt;const at=spoonAt(b),swept=(e,pad)=>{const a=Math.atan2(e.y-b.y,e.x-b.x)-b.at;return ((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2)<at-b.at+pad};
   for(const e of g.ents){
    if(b.rushed.includes(e.id)||!alive(e)||distance(e,b)>RULES.spoon+(e.r||22)*.4||!swept(e,.12))continue;
    b.rushed.push(e.id);const r=bump(g,b,e,RULES.knock[heat(s)],'was stirred, not beaten, by '+b.name);
    if(r==='hit')b.smug=1;
    if(r==='parry'){open(s,b,2.7,'The spoon is stuck! Strike now.');return}
   }
   for(const h of s.hens)if(h.hp>0&&!b.rushed.includes('h'+h.id)&&distance(h,b)<RULES.spoon&&swept(h,.12)){b.rushed.push('h'+h.id);fling(s,h,b,2,null)}
   if(b.timer<=0)rest(s,b,2.1,'Out of puff! Strike now.');
  },
  roll(g,b,dt){
   const s=g.horde;
   if(b.state==='tell'){b.timer-=dt;b.walk+=dt*22;if(b.timer<=0){go(b,390);api.sound('charge')}return}
   const end=charge(g,b,dt,390);if(end==='gone')return;
   if(end==='wall'){tip(s,b,'Barricade! Wheels in the air. Carve it!');return}
   for(const e of g.ents){
    if(b.rushed.includes(e.id)||distance(e,b)>b.r+20)continue;
    b.rushed.push(e.id);const r=bump(g,b,e,RULES.knock[heat(s)],'was run over by a hen house');
    if(r==='hit')b.smug=1;if(r==='parry'){tip(s,b,'Tipped! Wheels in the air. Carve it!');return}
   }
   for(const h of s.hens)if(h.hp>0&&!b.rushed.includes('h'+h.id)&&distance(h,b)<b.r+h.r+8){b.rushed.push('h'+h.id);fling(s,h,b,3,null);if(h.hp<=0)float(h.x,h.y-40,'Strike!',gold)}
   const Z=root.CKKitchens,K=Z.of(s.kitchen),cooked=distance(b,s.oven)<b.r+66&&Z.rams(K,b,s.oven);if(cooked&&Z.scorch(K,b))strike(g,b,s.oven,3,true);
   if(!end&&!cooked)return;
   api.thud?.(b.x,b.y,50);api.sound('clang');
   if((b.leg||0)<2){const leg=b.leg+1,smug=b.smug;aim(g,b,600);wind(g,b,'roll',.62);b.leg=leg;b.smug=smug;return}
   rest(s,b,1.2,'It found the brakes! Strike now.');
  },
  eggs(g,b,dt){
   b.timer-=dt;if(b.timer>0)return;
   b.rollers=[...(b.rollers||[]),...b.fan.map((q,i)=>({id:b.turns*3+i,x:b.x+Math.cos(q.a)*b.r,y:b.y+Math.sin(q.a)*b.r,a:q.a,left:Math.max(40,q.len-b.r),r:RULES.egg,v:275,back:null,t:0}))].slice(-9);
   drop(b);b.state='walk';b.special=beat(b);b.cd=.9;api.sound('blob');api.sound('bawk');
  },
  brood(g,b,dt){
   const s=g.horde;b.timer-=dt;
   if(b.state==='tell'){if(b.timer<=0){b.state='air';b.timer=HOP;api.sound('spring')}return}
   if(b.state==='air'){
    const u=cap(1-b.timer/HOP,0,1);b.x=b.from.x+(b.mark.x-b.from.x)*u;b.y=b.from.y+(b.mark.y-b.from.y)*u;b.flutter=1;
    if(b.timer>0)return;
    api.sound('boom');api.thud?.(b.x,b.y,NEST);
    for(const e of g.ents)if(alive(e)&&distance(e,b)<NEST){if(bump(g,b,e,RULES.knock[heat(s)],'was sat on by '+b.name)==='parry'){b.mark=null;open(s,b,2.6,'Bounced off! Strike now.');return}}
    for(const h of s.hens)if(h.hp>0&&distance(h,b)<NEST+40)fling(s,h,b,0,null);
    b.mark=null;b.state='rush';b.timer=b.storm=6;b.puffed=0;b.chill=1.2;b.face=0;warn(s,'She is blowing the oven out! Block into the wind.',2.2);return;
   }
   b.storm=b.timer;b.flutter=1;b.vx=b.vy=0;b.face=.35*Math.sin(b.age*2.1);
   const gust=(e,most)=>{const d=Math.max(30,distance(e,b));return d>RULES.wing?0:most*(1-.55*d/RULES.wing)};
   for(const e of g.ents){
    if(!alive(e)||e.blocking||e.dashT>0)continue;
    const f=gust(e,1750)*dt,d=distance(e,b)||1;e.vx+=(e.x-b.x)/d*f;e.vy+=(e.y-b.y)/d*f;
   }
   for(const h of s.hens){const f=gust(h,170)*dt,d=distance(h,b)||1;h.x+=(h.x-b.x)/d*f;h.y+=(h.y-b.y)/d*f}
   if((b.chill-=dt)<=0){b.chill=1.2;s.oven.hp=Math.max(0,s.oven.hp-1);s.heat=.28;api.sound('dash')}
   if(b.puffed>=b.max*RULES.puff){open(s,b,3,'Puffed out! Carve her.');return}
   if(b.timer<=0){drop(b);b.state='walk';b.special=beat(b);float(b.x,b.y-b.r*2.2,'Hmph!')}
  }
 };
 function disband(b){for(const q of b.squad||[])pluck(q.x,q.y,8,b.face+Math.PI);b.squad=null}
 function tip(s,b,why){api.thud?.(b.x,b.y,70);api.sound('boom');api.sound('crate');open(s,b,3.3,why);b.tipped=1}
 const stoke=(s,share)=>{const n=Math.min(s.oven.max-s.oven.hp,Math.round(s.oven.max*share));if(n>0){s.oven.hp+=n;float(s.oven.x,s.oven.y-96,'Oven +'+n,gold)}};
 // The end of a round. It reels, loses something it was wearing and thinks of something worse.
 function round(s,b,e){
  disband(b);drop(b);b.hp=floorOf(b);b.stage++;
  const a=e?Math.atan2(b.y-e.y,b.x-e.x):0;
  Object.assign(b,{staffed:0,turns:0,reel:RULES.reel,burst:1,stun:0,down:0,wary:0,smug:0,tipped:0,state:'walk',windTarget:null,peckWind:0,signal:0,vx:0,vy:0,rollers:null,
   shoved:{x:Math.cos(a)*250,y:Math.sin(a)*250},lid:b.id==='peck'?{x:b.x,y:b.y,vx:Math.cos(a+.7)*150,vy:Math.sin(a+.7)*110,t:0,n:b.stage}:null});
  stoke(s,RULES.warm[heat(s)]);api.pluck?.(b.x,b.y,26,a);api.thud?.(b.x,b.y,b.r*1.5);api.sound('ko');api.sound('crow');
  warn(s,CAST[b.id].shout[b.stage-1],0); // The card in the middle says it.api.note?.('boss-round',{id:b.id,round:b.stage});
 }
 function felt(s,b,e){if(b.hp>0&&b.stage<ROUNDS&&b.hp<=floorOf(b)+1e-6)round(s,b,e)}
 // Down for good. Its own flock cannot believe it either.
 function fell(s,b){
  const c=CAST[b.id];s.fallen={id:b.id,x:b.x,y:b.y,cheer:c.cheer,line:c.end(b.name),t:LINGER};
  for(const h of s.hens)if(h.hp>0){h.windTarget=null;h.stun=Math.max(h.stun||0,1.3);h.flop=true}
  // Everybody breathes out at once, which does the fire no end of good.
  stoke(s,RULES.stoke);
  api.cheer?.(b,c.line);warn(s,s.fallen.line,0);
 }
 // It has had this shield in the face once already.
 function parried(s,b){
  if(b.stun>1)return warn(s,b.name+' is stunned!');
  float(b.x,b.y-b.r*2.2,'Not twice!',rose);
 }
 function shrug(s,b){
  if(b.pinged>s.time||b.reel>0)return;
  b.pinged=s.time+1.6;b.pings=(b.pings||0)+1;
  float(b.x,b.y-b.r*2.2,['Is that it?','Tickles!','Ask a grown-up!'][b.pings%3]);
 }
 // Swords meet recruits and rolling eggs here. Called for every live frame of a swing.
 function bat(s,e,range){
  const b=s.boss;if(!plays(b))return;
  for(const q of b.squad||[])if(q.hp>0&&distance(q,e)<range+q.r){q.hp=0;e.hitLanded=true;pluck(q.x,q.y,14,Math.atan2(q.y-e.y,q.x-e.x));api.spark(q.x,q.y-12);api.sound('hit');api.sound('bawk');float(q.x,q.y-44,'Fall out!',gold)}
  if(b.squad)b.squad=b.squad.filter(q=>q.hp>0);
  if(e.human)for(const q of b.rollers||[])if(q.back==null&&distance(q,e)<range+q.r+8){q.back=e.id;q.left=1400;e.hitLanded=true;api.sound('volley');api.spark(q.x,q.y);float(e.x,e.y-66,'Special delivery!',gold)}
 }
 // A shield or a heavy swing into the side of a runaway hen house.
 function struck(s,b,e){if(b.move==='roll'&&e.human&&(e.swingKind==='bash'||e.swingKind==='heavy'))tip(s,b,'Tipped! Wheels in the air. Carve it!')}
 function crack(b,q){q.left=0;api.spark(q.x,q.y);api.sound('blob')}
 function roll(g,b,dt){
  const s=g.horde;
  for(const q of b.rollers){
   if(!b.rollers)return;
   if(q.back!=null)q.a=Math.atan2(b.y-q.y,b.x-q.x);
   const v=(q.back==null?q.v:620)*dt;q.t+=dt;q.left-=v;q.x+=Math.cos(q.a)*v;q.y+=Math.sin(q.a)*v;
   const owner=g.ents.find(e=>e.id===q.back);
   for(const h of s.hens)if(h.hp>0&&!(h.lift>8)&&distance(h,q)<h.r+q.r)fling(s,h,q,2,owner);
   if(q.back!=null){
    if(distance(q,b)>b.r+q.r||b.state==='air')continue;
    crack(b,q);const told=b.wary>0;hit(s,b,Math.max(3,Math.round(b.max*.045)),null,owner);
    if(b.hp>0&&!(b.reel>0)&&!(b.stun>0)){const n=daze(b,2.3);if(!told){drop(b);b.state='walk';b.special=Math.max(b.special,1.4)}b.stun=n;if(n>1)warn(s,'Egg on her face! Strike now.',1.7)}
    continue;
   }
   for(const e of g.ents){
    if(!alive(e)||distance(e,q)>q.r+18)continue;
    const r=bump(g,q,e,1,'was bowled over by an egg');
    if(r==='parry'){q.back=e.id;q.left=1400;float(e.x,e.y-66,'Special delivery!',gold)}else if(r)crack(b,q);
    break;
   }
   const p=q.left>0&&[...s.sites.filter(p=>p.kind==='wall'&&p.hp>0),s.oven].find(p=>distance(p,q)<q.r+(p===s.oven?46:30));
   if(p){strike(g,b,p,2,true);crack(b,q)}
   if(q.left<=0)crack(b,q);
  }
  if(b.rollers)b.rollers=b.rollers.filter(q=>q.left>0); // A new round clears the floor.
 }
 function step(g,dt){
  const s=g.horde,b=s.boss;
  if(s.fallen&&(s.fallen.t-=dt)<=0)s.fallen=null;
  if(!plays(b)||!(b.hp>0))return;
  ready(b);b.age+=dt;b.wary=Math.max(0,b.wary-dt);
  if(b.lid&&(b.lid.t+=dt)>4)b.lid=null;
  // Everybody back a step, so the whole crew can see what it is turning into.
  if(b.burst){b.burst=0;for(const q of g.ents)if(alive(q)&&distance(q,b)<b.r+120){const w=Math.atan2(q.y-b.y,q.x-b.x);q.vx=Math.cos(w)*RULES.shove;q.vy=Math.sin(w)*RULES.shove}}
  // Nobody has laid a hand on it for a while. It goes to see about the oven.
  const bored=b.age-b.seen>RULES.bored;if(bored&&!b.bored)warn(s,b.name+' is bored. The oven is next!',2.4);
  b.bored=bored;if(bored)b.special=Math.max(b.special,1);
  // Once a round, a crew that has all gone after the bird hears that the pies are burning.
  const crew=g.ents.filter(e=>e.human);
  if(crew.length>1&&b.called!==b.stage&&s.oven.hp<s.oven.max*RULES.home&&crew.every(e=>e.dead||distance(e,s.oven)>RULES.lure)){b.called=b.stage;warn(s,'The oven! Somebody run home!',2.4);api.sound('alarm')}
  // What it still has on, how far its hatches hang open and how far over it has gone.
  if(b.id==='peck')b.bare=b.stage-1;
  if(b.id==='coop'){b.agape=b.stage>1?.62+.2*Math.sin(b.age*9):0;b.tip=cap((b.tip||0)+(b.tipped?4.5:-4)*dt,0,1)}
  if(b.stun>0){if(b.stun>1)b.down=1;if(b.move)drop(b);if(b.tipped)b.walk+=dt*20*Math.min(1,b.stun)}
  else if(b.down){b.down=b.tipped=0;b.wary=RULES.wary}
  if(b.rollers?.length)roll(g,b,dt);
 }
 // True when this frame of the boss has been dealt with here.
 function walk(g,b,dt){
  if(!plays(b))return false;
  ready(b);
  if(b.reel>0){
   b.reel=Math.max(0,b.reel-dt);b.flutter=1;b.vx=b.vy=0;b.windTarget=null;
   const k=Math.max(0,b.reel/RULES.reel-.45)*1.8;if(b.shoved){b.x=cap(b.x+b.shoved.x*k*dt,185,1165);b.y=cap(b.y+b.shoved.y*k*dt,190,700)}
   if(!b.reel){b.special=.2;b.shoved=null}
   return true;
  }
  if(b.move){RUN[b.move](g,b,dt);return true}
  if(b.state!=='walk'||b.special||b.windTarget!=null)return false;
  const deck=CAST[b.id].deck[b.stage-1],move=deck[b.turns++%deck.length];
  if(!START[move])return false; // Its old trick. See walk() in oven-watch.js.
  START[move](g,b);return true;
 }
 // Helpers see the same marks as you do. One in three takes a moment to believe them.
 function scatter(s,e){
  const d=danger(s,e.x,e.y,(e.r||22)*.8);if(!d||!d.live&&d.k<(e.id%3===2?.72:.38))return null;
  return {mx:d.x,my:d.y,faceTo:Math.atan2(d.y,d.x),atk:false,block:false,dash:false};
 }
 // It would rather have you than the oven, so a person can always lead it away. The staff have to stand on its toes.
 // One call to the side gates a round, and one more for the Coop, who has the bell. A long fight should not mean a hundred hens.
 const may=b=>!plays(b)||(b.batch||0)<b.stage+(b.id==='coop'?1:0),bite=s=>plays(s.boss)?RULES.bite[heat(s)]:4,gawp=s=>plays(s.boss)?RULES.gawp[heat(s)]:0;
 const lure=(b,e)=>!plays(b)?0:b.bored?1:e.human?RULES.lure:0;
 return {step,walk,lure,may,bite,gawp,felt,fell,parried,shrug,bat,struck,scatter};
}
// The line on the left of the board, while something is on its way.
function warning(s){
 const b=s.boss;if(!plays(b)||!b.move||b.stun>0)return b?.rollers?.some(q=>q.back==null)?'Swing to bat the eggs':'';
 return {parade:'Clear the lanes',turn:b.leg?'Coming back!':'There and back',spoon:'Leave the ring',roll:'Dodge it or tip it',eggs:'Swing to bat the eggs',brood:b.storm?'Block into the wind':'She is landing!'}[b.move];
}
const hint=b=>!plays(b)||!b.stage?'':b.reel>0?'Round '+b.stage+'!':b.wary>0?'On guard. Watch for its next move':'Round '+b.stage+' of '+ROUNDS;
root.CKBossActs={RULES,ROUNDS,CAST,install,plays,ready,take,daze,beat,spared,staff,floorOf,LINGER,marks,danger,warning,hint,spoonAt,HOP,room};
})(globalThis);

// What all of that looks like. Every line here is worked out from the boss itself, so a paused or quiet screen agrees with it.
(function(root){
'use strict';
const acts=root.CKBossActs,{RULES,ROUNDS}=acts,TAU=Math.PI*2;
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),ink='#2a1018',cream='#ffefdb',gold='#ffdb85';
const HOT='#ff5d3d',WARM='#ffb052';
function say(c,x,y,t,size,tint){
 c.font=size+'px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 c.strokeStyle='#210d19';c.lineWidth=Math.max(4,size*.17);c.strokeText(t,x,y);c.fillStyle=tint;c.fillText(t,x,y);
}
// A lane somebody large is about to come down. The bright part fills up as the time runs out, and the arrows
// march the way it is going, so it reads without the colour.
function lane(c,m,t){
 const w=m.w,len=m.len;if(len<8)return;
 c.save();c.translate(m.x,m.y);c.rotate(m.a);
 c.globalAlpha=m.live?.34:.2;c.fillStyle='#3a0b12';c.fillRect(0,-w,len,2*w);
 c.globalAlpha=m.live?.42:.22+.24*m.k;c.fillStyle=m.live?HOT:WARM;c.fillRect(0,-w,len*m.k,2*w);
 c.globalAlpha=.95;c.strokeStyle=m.live||m.k>.7?HOT:WARM;c.lineWidth=5;c.beginPath();c.moveTo(0,-w);c.lineTo(len,-w);c.moveTo(0,w);c.lineTo(len,w);c.stroke();
 c.lineWidth=2;c.strokeStyle='#ffe9c4';c.beginPath();c.moveTo(0,-w);c.lineTo(len,-w);c.moveTo(0,w);c.lineTo(len,w);c.stroke();
 const h=w*.52,gap=Math.max(54,w*1.15),n=Math.floor(len/gap),slip=t?(t*(m.live?2.6:1.3))%1:.5;
 c.lineCap='round';c.lineJoin='round';
 for(const [wide,tint] of [[13,'#4a1210'],[7,'#fff0cf']]){
  c.lineWidth=wide;c.strokeStyle=tint;c.globalAlpha=.86;c.beginPath();
  for(let i=0;i<=n;i++){const x=(i+slip)*gap;if(x<h||x>len-6)continue;c.moveTo(x-h*.55,-h);c.lineTo(x,0);c.lineTo(x-h*.55,h)}
  c.stroke();
 }
 if(m.back){ // And then it comes back.
  const x=Math.max(40,len-26);
  for(const [wide,tint] of [[15,'#4a1210'],[8,'#fff0cf']]){c.lineWidth=wide;c.strokeStyle=tint;c.globalAlpha=1;c.beginPath();c.moveTo(x-34,-w*.55);c.lineTo(x-8,-w*.55);c.arc(x-8,0,w*.55,-Math.PI/2,Math.PI/2);c.lineTo(x-38,w*.55);c.moveTo(x-22,w*.55-15);c.lineTo(x-40,w*.55);c.lineTo(x-22,w*.55+15);c.stroke()}
 }
 c.restore();
}
function ring(c,m,t){
 c.save();c.translate(m.x,m.y);
 if(m.shade){
  const r=m.r*(.4+.6*m.k);c.globalAlpha=.32+.4*m.k;c.fillStyle='#160510';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
 }else{
  c.globalAlpha=.2;c.fillStyle='#3a0b12';c.beginPath();c.arc(0,0,m.r,0,TAU);c.fill();
  c.globalAlpha=m.live?.3:.22+.2*m.k;c.fillStyle=m.live?HOT:WARM;c.beginPath();c.arc(0,0,m.r*m.k,0,TAU);c.fill();
 }
 for(const [wide,tint] of [[8,m.live||m.k>.7?HOT:WARM],[3,'#ffe9c4']]){c.globalAlpha=.95;c.strokeStyle=tint;c.lineWidth=wide;c.beginPath();c.arc(0,0,m.r,0,TAU);c.stroke()}
 if(!m.shade){ // Which way it stirs.
  c.lineCap='round';
  for(let i=0;i<4;i++){
   const a=i*TAU/4+(t?t*2.2:0),r=m.r-22;
   for(const [wide,tint] of [[12,'#4a1210'],[6,'#fff0cf']]){c.globalAlpha=.86;c.lineWidth=wide;c.strokeStyle=tint;c.beginPath();c.arc(0,0,r,a,a+.62);const x=Math.cos(a+.66)*r,y=Math.sin(a+.66)*r;c.moveTo(x+Math.cos(a+.66+2.4+.4)*-4+Math.cos(a-.4)*15,y+Math.sin(a-.4)*15);c.lineTo(x,y);c.lineTo(x-Math.cos(a+.25)*17,y-Math.sin(a+.25)*17);c.stroke()}
  }
 }
 c.restore();
}
// What it leaves behind while everybody cheers: a beret, a crown, or some assembly required.
function remains(c,f){
 const u=acts.LINGER-f.t,k=Math.min(1,u*2.6);
 c.save();c.globalAlpha=Math.min(1,f.t*2);c.translate(f.x,f.y);c.lineWidth=3;c.strokeStyle=ink;c.lineJoin='round';
 if(f.id==='coop'){
  const plank=(x,y,w,h,a,tint)=>{c.save();c.translate(x*k,y*k-90*k*(1-k));c.rotate(a*k);c.fillStyle=tint;c.beginPath();c.roundRect(-w/2,-h/2,w,h,3);c.fill();c.stroke();c.restore()};
  for(const p of [[-46,14,92,20,.5,'#8a5a30'],[40,20,96,20,-.35,'#a06b3a'],[-8,-16,104,20,.12,'#7c4e29'],[-64,-14,66,58,-.5,'#a8232f'],[62,-18,66,58,.42,'#c03340'],[2,30,88,18,-.1,'#a06b3a']])plank(...p);
  const x=70+u*120,turn=u*7; // One wheel has always wanted to travel.
  c.save();c.translate(x,16+Math.sin(u*5)*8);c.rotate(turn);c.fillStyle='#8f97ab';c.beginPath();c.arc(0,0,20,0,TAU);c.fill();c.stroke();c.fillStyle='#d9a13a';for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/8);c.fillRect(-15,-2.5,30,5);c.restore()}c.beginPath();c.arc(0,0,5,0,TAU);c.fill();c.stroke();c.restore();
 }else{
  c.translate(0,-120*Math.max(0,1-u*2.2)*Math.min(1,u*8));c.rotate(.5*Math.sin(u*16)*Math.exp(-u*2.2));
  if(f.id==='peck'){c.fillStyle='#b3263a';c.beginPath();c.ellipse(0,-6,27,13,-.12,0,TAU);c.fill();c.stroke();c.fillStyle='#5b1220';c.beginPath();c.roundRect(-20,-2,40,8,4);c.fill();c.stroke();c.fillStyle='#ffd35c';c.beginPath();c.arc(9,-8,5,0,TAU);c.fill();c.stroke()}
  else{c.fillStyle='#e8a93c';c.beginPath();c.moveTo(-30,14);c.lineTo(-34,-20);c.lineTo(-17,-3);c.lineTo(0,-27);c.lineTo(17,-3);c.lineTo(34,-20);c.lineTo(30,14);c.closePath();c.fill();c.stroke();c.fillStyle='#d63a4a';for(const x of [-34,0,34]){c.beginPath();c.arc(x,x?-22:-29,5,0,TAU);c.fill();c.stroke()}}
 }
 c.restore();
}
acts.floor=function(c,g,t){
 const s=g.horde,b=s.boss;if(s.fallen)remains(c,s.fallen);
 if(!acts.plays(b))return;
 const all=acts.marks(s);
 for(const m of all)if(m.kind==='lane')lane(c,m,t);
 for(const m of all)if(m.kind==='ring')ring(c,m,t);
 if(b.storm>0&&!(b.stun>0)){ // The wind. Long curls that run outwards along the floor.
  c.save();c.translate(b.x,b.y);c.lineCap='round';
  c.globalAlpha=.09;c.fillStyle='#bfe6ff';c.beginPath();c.arc(0,0,RULES.wing,0,TAU);c.fill();
  for(let i=0;i<34;i++){
   const u=((t||1.3)*1.5+i*.387)%1,a=i*2.399,r=60+u*(RULES.wing-70),l=34+46*u;
   c.globalAlpha=.85*Math.sin(Math.PI*u);c.strokeStyle='#eaf8ff';c.lineWidth=3+4*u;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.quadraticCurveTo(Math.cos(a+.05)*(r+l*.5),Math.sin(a+.05)*(r+l*.5),Math.cos(a+.13)*(r+l),Math.sin(a+.13)*(r+l));c.stroke();
  }
  c.restore();
 }
 if(b.lid)lid(c,b.lid);
};
// The helmet has somewhere better to be.
function lid(c,q){
 const u=Math.min(.8,q.t),x=q.x+q.vx*u,y=q.y+q.vy*u,z=Math.max(0,300*u-420*u*u)+10,r=21;
 c.save();c.globalAlpha=Math.min(1,(4-q.t)*2);c.fillStyle='#1a0a2288';c.beginPath();c.ellipse(x,y+8,r,r*.45,0,0,TAU);c.fill();
 c.translate(x,y-z);c.rotate(q.t<.8?q.t*13:2.7);
 c.lineWidth=3;c.strokeStyle=ink;
 if(q.n===2){c.fillStyle='#c4cddc';c.beginPath();c.arc(0,0,r,Math.PI,TAU);c.lineTo(r+3,8);c.lineTo(-r-3,8);c.closePath();c.fill();c.stroke();c.fillStyle='#e8a93c';c.fillRect(-r-3,2,2*r+6,6);c.strokeRect(-r-3,2,2*r+6,6)}
 else{c.fillStyle='#d9a13a';c.beginPath();c.roundRect(-r,-r*.8,r*2,r*1.6,8);c.fill();c.stroke();c.beginPath();c.moveTo(0,-r*.8);c.lineTo(0,r*.8);c.stroke()}
 c.restore();
}
function steam(c,x,y,r,a){c.globalAlpha=a;c.fillStyle='#fff4e2';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
// A wooden spoon as long as a rowing boat.
function spoon(c,b){
 const a=acts.spoonAt(b),k=b.state==='tell'?cap((1-b.timer/(b.windFor||1))*2.2,0,1):1,long=RULES.spoon-6,x0=b.r*.55;
 c.save();c.translate(0,-22);c.rotate(a);c.scale(k,1);
 c.lineCap='round';
 if(b.state==='rush'){c.globalAlpha=.4;c.strokeStyle='#ffe9c4';for(let i=1;i<5;i++){c.lineWidth=20-i*3;c.globalAlpha=.34-.07*i;c.beginPath();c.arc(0,0,long-26,-.19*i-.1,-.19*i+.1);c.stroke()}c.globalAlpha=1}
 for(const [wide,tint] of [[17,ink],[11,'#c98a45']]){c.strokeStyle=tint;c.lineWidth=wide;c.beginPath();c.moveTo(x0,0);c.lineTo(long-46,0);c.stroke()}
 c.fillStyle='#c98a45';c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.ellipse(long-26,0,32,23,0,0,TAU);c.fill();c.stroke();
 c.fillStyle='#8f5a26';c.beginPath();c.ellipse(long-24,0,21,13,0,0,TAU);c.fill();c.fillStyle='#ffd76a';c.beginPath();c.ellipse(long-22,1,15,8,0,0,TAU);c.fill();
 c.restore();
}
// What a sergeant wears when his helmet has gone, and what he wears when that has gone too.
function hat(c,b){
 const r=b.r,x=.50*Math.cos(b.face)*r,y=(-1.48+.20*Math.sin(b.face))*r;
 c.save();c.translate(x,y);c.lineWidth=3;c.strokeStyle=ink;c.lineJoin='round';
 if(b.stage===2){
  c.rotate(-.18);c.fillStyle='#b3263a';c.beginPath();c.ellipse(-3,-7,r*.56,r*.27,-.12,0,TAU);c.fill();c.stroke();
  c.fillStyle='#5b1220';c.beginPath();c.roundRect(-r*.42,-3,r*.84,8,4);c.fill();c.stroke();
  c.fillStyle='#ffd35c';c.beginPath();c.arc(r*.18,-9,5.5,0,TAU);c.fill();c.stroke();
 }else{
  for(const a of [.7,-.7]){c.save();c.rotate(a);c.fillStyle='#ffd9b0';c.beginPath();c.roundRect(-r*.36,-5,r*.72,10,5);c.fill();c.stroke();c.restore()}
 }
 c.restore();
}
// Motherclukka puffs herself up for the last round.
acts.grow=b=>b.id==='mother'&&b.stage>=ROUNDS?1.13:1;
// Drawn round the boss, whose own feet are at 0,0. front is false before the model and true after it.
acts.trim=function(c,g,b,front,motion){
 const t=g.clock,r=b.r;c.save();
 if(b.move==='spoon'&&!(b.stun>0)&&Math.sin(acts.spoonAt(b))>-.12===front)spoon(c,b);
 if(front&&b.id==='peck'&&b.stage>1)hat(c,b);
 if(!front&&b.id==='mother'&&b.stage>=ROUNDS)ruff(c,r,motion?t:0);
 if(front&&b.id==='mother'&&b.stage===2)for(const [x,y,z] of [[-.62,.42,.9],[.66,.5,.8],[-.06,.66,1]])egg(c,x*r,y*r,11*z,.3*x,'#ffe9c8','#7a2b1c');
 if(front&&b.stage>=ROUNDS&&!(b.stun>0)&&motion)for(let i=0;i<8;i++){const u=(t*1.9+i/8)%1,s=i%2?1:-1;steam(c,s*r*(.5+u*.95),-r*(b.id==='coop'?1.5:1.75)-u*26+Math.sin(i*9)*5,4+u*12,.75*(1-u))}
 if(front&&b.reel>0){ // Seeing stars, and rather a lot of its own feathers.
  const n=9,k=1-b.reel/RULES.reel;for(let i=0;i<n;i++){const a=i/n*TAU+(motion?t*3:0),d=r*(1.1+.9*Math.min(1,k*3));c.globalAlpha=Math.min(1,b.reel*2);c.fillStyle=i%2?'#ffd35c':'#fff0c8';c.strokeStyle='#4b2216';c.lineWidth=2;c.beginPath();for(let j=0;j<10;j++){const q=a+j*TAU/10,w=j%2?4:10;c[j?'lineTo':'moveTo'](Math.cos(a)*d+Math.cos(q)*w,-r*.9+Math.sin(a)*d*.62+Math.sin(q)*w)}c.closePath();c.fill();c.stroke()}
 }
 c.restore();
};
// Every feather she has, on end. The oldest trick a cross hen knows.
function ruff(c,r,t){
 c.save();c.translate(0,-r*.72);c.lineWidth=3;c.strokeStyle='#4b2216';c.lineJoin='round';
 for(const [n,long,tint] of [[15,1.72,'#a8492f'],[14,1.46,'#fff0dc']]){
  c.fillStyle=tint;c.beginPath();
  for(let i=0;i<n;i++){const a=i/n*TAU+(n===14?.2:0),l=r*(long+.09*Math.sin(t*17+i*2.4)),w=.17;
   c.moveTo(Math.cos(a-w)*r*.7,Math.sin(a-w)*r*.7);c.quadraticCurveTo(Math.cos(a-w)*l*.82,Math.sin(a-w)*l*.82,Math.cos(a+.05)*l,Math.sin(a+.05)*l);c.quadraticCurveTo(Math.cos(a+w)*l*.8,Math.sin(a+w)*l*.8,Math.cos(a+w)*r*.7,Math.sin(a+w)*r*.7)}
  c.fill();c.stroke();
 }
 c.restore();
}
function egg(c,x,y,r,turn,shell,line){
 const w=r*1.02,h=r*1.42;
 c.save();c.translate(x,y);c.rotate(turn);
 c.fillStyle=shell;c.strokeStyle=line;c.lineWidth=Math.max(2.5,r*.17);c.beginPath();c.ellipse(0,0,w,h,0,0,TAU);c.fill();c.stroke();
 c.fillStyle='#b9825a';for(const [x,y,z] of [[-.4,-.42,.10],[.35,-.3,.12],[-.05,.1,.09],[.45,.42,.10],[-.5,.4,.12],[.05,-.65,.08],[-.1,.68,.1],[.02,-.2,.06]]){c.beginPath();c.arc(x*w,y*h,z*w,0,TAU);c.fill()}
 c.fillStyle='#ffffffb0';c.beginPath();c.ellipse(-w*.35,-h*.45,w*.16,h*.2,.4,0,TAU);c.fill();c.restore();
}
acts.above=function(c,g,motion){
 const b=g.horde.boss;if(!acts.plays(b))return;
 for(const q of b.rollers||[]){
  const w=q.r*1.02,spin=q.t*(q.back==null?8:18)*(motion?1:0);
  c.save();c.fillStyle='#1a0a2290';c.beginPath();c.ellipse(q.x,q.y+q.r*.75,w*1.05,w*.45,0,0,TAU);c.fill();
  c.restore();egg(c,q.x,q.y-q.r*.5-Math.abs(Math.sin(spin))*5,q.r,spin,q.back==null?'#ffe9c8':'#fff',q.back==null?'#7a2b1c':'#2f7d78');
 }
};
// Three helpings, last one reddest. The gaps are the notches.
acts.bar=function(c,x,y,w,ratio,stage,guard){
 const cut=[1,...RULES.notch],tint=['#ffb37a','#ff8a5c','#ff4f45'];
 c.fillStyle='#1b0a14';c.fillRect(x-3,y-4,w+6,17);
 for(let i=0;i<ROUNDS;i++){
  const hi=cut[i],lo=cut[i+1],gap=lo?3:0,x0=x+w*lo+gap,full=w*(hi-lo)-gap,k=cap((ratio-lo)/(hi-lo),0,1);
  c.fillStyle='#43202b';c.fillRect(x0,y-1,full,11);c.fillStyle=guard&&i===stage-1?'#a9c3d6':tint[i];c.fillRect(x0,y-1,full*k,11);
  c.fillStyle='#ffffff55';c.fillRect(x0,y-1,full*k,3);
 }
};
// A name for the way in, and a cheer for the way out. Both keep to the empty top of the court.
acts.card=function(c,g){
 const s=g.horde,b=s.boss,f=s.fallen;
 if(f){const u=acts.LINGER-f.t,k=Math.min(1,u*5),pop=1+.35*Math.max(0,1-u*4);c.save();c.globalAlpha=Math.min(1,f.t*2.4)*k;c.translate(640,226);c.scale(pop,pop);say(c,0,0,f.cheer,62,gold);say(c,0,50,f.line,28,cream);c.restore();return}
 if(!acts.plays(b))return;
 if(b.reel>0){ // Between rounds nobody has anything to dodge, so this is the time to read.
  const u=RULES.reel-b.reel,pop=1+.4*Math.max(0,1-u*5);
  c.save();c.globalAlpha=Math.min(1,b.reel*4,u*8);c.translate(640,226);c.scale(pop,pop);say(c,0,0,b.stage<ROUNDS?'ROUND TWO':'LAST ROUND',56,'#ff9a78');say(c,0,46,acts.CAST[b.id].shout[b.stage-1],27,cream);c.restore();return;
 }
 if(!(b.age<2.7)||b.stage>1)return;
 const u=b.age,out=cap((2.7-u)*3,0,1),k=1-Math.pow(1-Math.min(1,u*2.6),3);
 c.save();c.globalAlpha=out;c.translate(640+(1-k)*520,222);say(c,0,0,b.name.toUpperCase(),60,'#ff9a78');say(c,0,48,acts.CAST[b.id].enter,27,cream);c.restore();
};
})(globalThis);
