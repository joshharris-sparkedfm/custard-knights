// Oven Watch uses the regular arena input, blocking window, swing arc and hit cadence.
(function(root){
'use strict';
const rules=root.CKHorde,kitchens=root.CKKitchens,K=s=>kitchens.of(s.kitchen),art=new Image();art.src='game/oven-watch.webp';
const cap=(x,a,b)=>Math.min(b,Math.max(a,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const MENU_REST=29.2;
const lanes=[240,440,640],colour='#ffdc88',cream='#ffefdb',rose='#ff9583';
const atOven=(s,b)=>b.hp>0&&distance(b,s.oven)<169;
const waveTargets=s=>s.boss?[s.boss,...s.hens]:s.hens;
// How far it is to the edge of something. A card is a big flat thing, so standing on it counts as being there.
const gap=(b,e)=>b.w?Math.hypot(Math.max(0,Math.abs(e.x-b.x)-b.w/2),Math.max(0,Math.abs(e.y-b.y)-b.h/2)):distance(b,e);
// Everything the flock leaves on the floor, dinner included. Drawing only.
const onFloor=s=>{const pals=root.CKPantryPowers?.friends(s)||[],squad=s.boss?.squad||[];return s.feast||pals.length||squad.length?[...waveTargets(s),...squad,...pals,...(s.feast?[s.feast]:[])]:waveTargets(s)};
// Presentation state is deliberately separate from cooldowns, save data
// and the seeded hatch stream. A stoke must not reset the last animation.
const movement=new WeakMap();
function mechanics(p){
 if(!movement.has(p))movement.set(p,{age:Infinity,angle:0});
 return movement.get(p);
}
function turnTo(gun,p,target,dt){
 const angle=Math.atan2(target.y-p.y+23,target.x-p.x);
 if(!dt){gun.angle=angle;return;}
 const d=angle-gun.angle;
 gun.angle+=cap(Math.atan2(Math.sin(d),Math.cos(d)),-dt*9,dt*9);
}
// The whole crew is on one side here, so everybody wears the cape they chose.
function ownCapes(g){for(const e of g.ents||[])if(e.ownCape){e.cape=e.ownCape;delete e.ownCape;}}
function reset(g,seed=Math.floor(Math.random()*4294967296),id){
 ownCapes(g);
 const k=kitchens.of(id),s=g.horde=rules.create({x:k.oven[0],y:k.oven[1]},k.sites,seed);
 if(k.id!=='bakehouse')s.kitchen=k.id;
 if(k.shelf)s.shelf=k.shelf;
 s.doors=k.gates.map(()=>({lift:0,hold:0}));
 s.bell={kind:'bell',x:k.bell[0],y:k.bell[1]};s.message='';s.show=0;
 g.ents.length=4;
 // The helpers are kitchen staff, in cream. No seat wears it, so nobody takes a helper for a friend.
 for(const [i,e] of g.ents.entries())Object.assign(e,{x:k.starts[i][0],y:k.starts[i][1],face:0,protect:0,inv:0},e.human?{}:{color:'#EDE8D8',plume:'#FFF6E0'});
 for(let r=1;r<g.grid.length-1;r++)for(let c=1;c<g.grid[r].length-1;c++)g.grid[r][c]='.';
 g.pads=[];g.crateHp={};g.pickups=[];g.chaos=0;g.chaosPolicy=null;g.time=3600;g.tips=[];
}
// Store only the start of the build break, before anybody spends wood.
// Rebuild every other object (including input seats and controllers) on return.
function pack(g){
 const s=g.horde;
 if(!s||s.phase!=='build'||s.wave<2||s.completed!==s.wave-1)return null;
 const menu=rules.pantry,night=!s.night?null:{night:menu?s.night.seed:[s.night.seed,...Object.entries(s.picks).filter(([w])=>w>rules.LAST).map(([w,id])=>[Number(w),id])]};
 return JSON.stringify({v:menu?2:1,...night,...(s.menu?{menu:s.menu.seed}:null),...(s.spice?{spice:s.spice}:null),...(s.cast?{cast:1}:null),...(s.kitchen?{kitchen:s.kitchen}:null),id:g.roundId,wave:s.wave,seed:s.seed,next:s.nextId,
  oven:s.oven.hp,wood:s.wood,earned:s.earned,kills:s.kills,builds:s.builds,repairs:s.repairs,stokes:s.stokes||0,
  sites:s.sites.map(b=>b.hp),...(menu?{picks:menu.write(s),...(rules.recipes(s).length?{offer:s.offer.ids}:null)}:{books:[s.picks[6]||null,s.picks[11]||null]}),
  crew:g.ents.map(e=>[e.human||0,e.score||0,e.work||0,e.deaths||0]),...(s.near?{near:1}:null),
  // Hens already in the Big Book, so coming back never puts them in twice.
  ...(g.ents.some(e=>e.hensCounted)?{counted:g.ents.map(e=>e.hensCounted||0)}:null),...lessons(s)});
}
// The hen lessons this crew has had. Left out until there is one, so older versions and older saves agree.
function lessons(s){const had=root.CKHenAttacks?.learned(s);return had?{lessons:had}:null}
// Gate boards count runners twice and armoured hens three times for
// planning. Helpers see only what the crew saw at the break.
const gateWeight=r=>r.total+r.runner+2*r.heavy+(r.perCall||0)+Object.entries(r.foes||{}).reduce((n,[k,m])=>n+m*(root.CKFoes?.FOES[k]?.mind||0),0);
// Read the same unopened gates as the painted boards. A saved break
// and a live one must give the crew the same advice without a new draw.
function briefing(s){
 const boss=rules.now(s).boss;
 const mood=rules.MOODS[rules.mood(s)];
 const rows=rules.forecast(s),names=K(s).gates.map(g=>g.name);
 if(boss?.id==='roast')return 'Stay out of its shadow. Time a block to bounce it.';
 if(boss?.id==='peck')return 'Lure '+boss.name+' into a barricade, then strike.';
 if(rows[0].perCall)return boss.name+' calls '+rows[0].perCall+' hens per side. '+(boss.id==='coop'?'Parry its ram.':'Dodge her charge.');
 if(mood&&s.oven.hp>12)return mood.warning;
 const bundle=rows.findIndex(r=>r.bundle);
 if(bundle>=0&&s.wood<rules.WOOD_LIMIT)return 'Catch the wood runner at the '+names[bundle]+' gate.';
 const news=s.cast&&root.CKFoeActs?.news(rules.newcomers?.(s),s.wave);if(news)return news;
 const repair=rules.quote(s,s.oven);
 if(s.oven.hp<=12&&repair&&repair.cost<=s.wood)return 'Spend '+repair.cost+' wood to repair the oven before the bell.';
 const i=rows.reduce((best,r,j)=>gateWeight(r)>gateWeight(rows[best])?j:best,0);
 const r=rows[i],gate=names[i]+' gate';
 const mouth=K(s).gates[i],trap=s.kitchen?s.sites.filter(p=>p.kind==='trap').sort((a,b)=>Math.hypot(a.x-mouth.x,a.y-mouth.y)-Math.hypot(b.x-mouth.x,b.y-mouth.y))[0]:s.sites.find(p=>p.kind==='trap'&&p.y===lanes[i]);
 const offer=rules.quote(s,trap);
 if(r.runner&&offer&&offer.cost<=s.wood)
  return offer.verb+' the '+names[i]+' trap for '+offer.cost+' wood to stop runners.';
 if(r.heavy)return 'Armoured hens at the '+gate+'. Bash them back.';
 return 'Hold the '+gate+' against '+r.total+' hens.';
}
function unpack(raw,paid=[]){
 if(typeof raw!=='string'||raw.length>2048)return null;
 try{
  const data=JSON.parse(raw);
  const valid=(x,hi,lo=0)=>Number.isInteger(x)&&x>=lo&&x<=hi;
  // From Beta 149 a save lists every pick. Older ones hold two books and the nights, and are read the way they were written.
  const menu=data?.v===2?rules.pantry:null;
  const night=data?.night,count=night!==undefined&&night!==null?100000:1000;
  if(menu?night!==undefined&&!valid(night,4294967295):night&&(!Array.isArray(night)||night.length>40||!valid(night[0],4294967295)||
   !night.slice(1).every(row=>Array.isArray(row)&&row.length===2&&valid(row[0],rules.NIGHT_LAST,rules.LAST+1)&&row[0]<data.wave)))return null;
  if(data?.kitchen!==undefined&&(!kitchens.has(data.kitchen)||data.kitchen==='bakehouse'))return null;
  if(!data||!menu&&data.v!==1||typeof data.id!=='string'||!(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(data.id))||
   paid.includes(data.id)||!valid(data.wave,count>1000?rules.NIGHT_LAST:rules.LAST,count>1000?rules.LAST+1:2)||!valid(data.oven,menu?68:night||data.menu!==undefined?48:36,1)||data.menu!==undefined&&!valid(data.menu,4294967295)||data.spice!==undefined&&!valid(data.spice,rules.SPICES.length-1)||!valid(data.seed,4294967295)||
   !valid(data.next,count,1)||!['wood','earned','kills','builds','repairs','stokes'].every(k=>valid(data[k],count)))return null;
  if(!menu&&(!Array.isArray(data.books)||data.books.length!==2)||!Array.isArray(data.sites)||data.sites.length!==6||
   !Array.isArray(data.crew)||data.crew.length!==4||
   !data.crew.every(row=>Array.isArray(row)&&row.length===4&&valid(row[0],4)&&row.every(x=>valid(x,count))))return null;
  if(data.cast!==undefined&&data.cast!==1||data.near!==undefined&&data.near!==1)return null;
  if(data.counted!==undefined&&(!Array.isArray(data.counted)||data.counted.length!==4||!data.counted.every((x,i)=>valid(x,data.crew[i][1]))))return null;
  // Recompute max durability and recipe bonuses from the shipped rules.
  const game={grid:[],ents:[{},{},{},{}]};reset(game,data.seed,data.kitchen);
  const s=game.horde;if(data.menu!==undefined)s.menu={seed:data.menu};if(data.cast)s.cast=1;
  // A break saved before there was a choice was a Mild one.
  s.spice=data.spice||0;
  s.helpers=data.crew.filter(row=>!row[0]).length;
  if(menu){
   if(night!==undefined)s.night={seed:night};
   if(!menu.replay(s,data.picks,data.wave))return null;
  }else for(const [i,w] of [6,11].entries()){
   const id=data.books[i];
   if(w>=data.wave){if(id!==null)return null;continue;}
   s.wave=w;
   if(id==='wood')s.picks[w]=id;
   else if(!rules.oldChoose(s,rules.HOUSE.findIndex(r=>r.id===id)))return null;
  }
  // Replay the night's drafts in order. A choice the deck never offered
  // makes the whole save untrustworthy.
  if(night&&!menu){
   s.night={seed:night[0]};
   for(const [w,id] of night.slice(1)){
    s.wave=w;
    if(id==='wood'&&rules.oldRecipes(s).length)s.picks[w]=id;
    else if(!rules.oldChoose(s,rules.HOUSE.findIndex(r=>r.id===id)))return null;
   }
  }
  if(data.oven>s.oven.max)return null;
  for(const [i,hp] of data.sites.entries()){
   if(!valid(hp,s.sites[i].max))return null;
   s.sites[i].hp=hp;
  }
  for(const k of ['wood','earned','kills','builds','repairs','stokes','wave'])s[k]=data[k];
  s.oven.hp=data.oven;s.nextId=data.next;s.completed=s.wave-1;
  // The same three cards, whatever has changed about the kitchen since.
  if(menu&&!menu.restock(s,data.offer))return null;
  // Beta 147 had no hens that fight back, so a save without this has everything still to learn, once.
  if(data.lessons!==undefined)root.CKHenAttacks?.recall(s,data.lessons);
  s.time=rules.recipes(s).length?30:20;
  s.show=4;s.message=briefing(s);
  if(data.near)s.near=1;
  return {id:data.id,crew:data.crew,...(data.counted?{counted:data.counted}:null),state:s};
 }catch{return null}
}
// shut: the dishes this device has not opened yet. A save does not know, and an older copy of the game dealt some of them.
function resume(g,checkpoint,shut){
 ownCapes(g);
 const s=g.horde=checkpoint.state;g.roundId=checkpoint.id;if(shut)s.shut=shut;
 if(g.ents.every((e,i)=>(e.human||0)===checkpoint.crew[i][0])){
  g.ents.forEach((e,i)=>{const [,score,work,deaths]=checkpoint.crew[i];Object.assign(e,{score,work,deaths});if(checkpoint.counted)e.hensCounted=checkpoint.counted[i]});
 }else{
  // Everybody starts a fresh score, so the hens go easy: as many falls as the worst of the last lot had.
  s.changedCrew=true;s.falls=Math.max(1,...checkpoint.crew.filter(row=>row[0]).map(row=>row[3]));
  s.helpers=g.ents.filter(e=>!e.human).length;
 }
 // Four people have no helpers left to train, and an older copy dealt cards this one refuses. Deal again rather than leave
 // a card on the table that nobody can take. A hand that works is never swapped.
 const menu=rules.pantry;if(s.offer?.ids.some(id=>!menu.allowed(s,menu.byId[id])))s.offer=null;
 // Come back facing the menu, not stood on it.
 if(rules.logs(s))for(const e of g.ents)if(e.human&&e.y<470)e.y=470;
}
// Every kitchen keeps a run of its own, so trying another one never wipes the last. What is in a save says whose it is, not the
// shelf it was found on, because older copies of the game put everything on the first.
const saveKey='ck-oven-watch-1',shelves={bakehouse:saveKey,hightea:'ck-oven-watch-2',shoulder:'ck-oven-watch-3'},shelf=s=>shelves[s.kitchen]||saveKey;
function saved(paid){
 const found={};
 for(const key of Object.values(shelves))try{
  const raw=root.localStorage.getItem(key),run=unpack(raw,paid);if(!run)continue;
  const at=Number(JSON.parse(raw).at)||0,home=run.state.kitchen||'bakehouse';
  if(!found[home]||at>found[home].at)found[home]=Object.assign(run,{at});
 }catch{}
 return found;
}
// The run in one kitchen, or the last one anybody played.
function read(paid,kitchen){
 const all=saved(paid);return kitchen?all[kitchen]||null:Object.values(all).reduce((a,b)=>a&&a.at>=b.at?a:b,null);
}
function remember(g){
 try{
  const raw=pack(g);
  if(!unpack(raw))return false;
  const key=shelf(g.horde);root.localStorage.setItem(key,JSON.stringify({...JSON.parse(raw),at:Date.now()}));
  return true;
 }catch{return false}
}
// A lesson learned half way through a wave joins the break already on the shelf, so leaving now does not repeat it.
function jot(g){
 for(const key of Object.values(shelves))try{
  const raw=root.localStorage.getItem(key);
  if(unpack(raw)?.id===g.roundId)root.localStorage.setItem(key,JSON.stringify({...JSON.parse(raw),...lessons(g.horde)}));
 }catch{}
}
function clear(id){
 for(const key of Object.values(shelves))try{if(unpack(root.localStorage.getItem(key))?.id===id)root.localStorage.removeItem(key)}catch{}
}
// The Sunday Roast. It picks a landing place as it squats and never steers in
// the air. A timed shield anywhere under it sends it somewhere better.
const LEAP=Object.freeze({wind:.8,air:.85,height:178,radius:112,rest:1.9});
const GRAVY=Object.freeze({life:9,most:4});
// Crackling as thick as plate armour. On its feet nothing gets through, so the fight is always about the next flop.
// On its back, one splat is one helping and then it rolls up cross. Helpers and the kitchen only ever nibble at
// theirs, so the more of it you carve the sooner it is served. Shares of its whole strength, however big it is,
// and a little smaller for each friend at the table. From the sixth flop it hurries, its crackling softens and every blow takes
// more, so one slow knight in a kitchen full of idle ones still gets dinner on the table.
const HELPING=Object.freeze({splat:.29,parry:.1,staff:.165,friend:.12,flops:5,soften:1,cross:2.6,rest:4.4,plain:38});
const helping=(b,share)=>Math.ceil(b.max*share-1e-9);
const tender=b=>1+HELPING.soften*Math.max(0,(b.flops||0)-HELPING.flops),staffShare=b=>helping(b,HELPING.staff*tender(b));
const crisp=b=>b.id==='roast'&&(!(b.stun>0)||(b.nibbled||0)>=staffShare(b));
// Nothing the staff or the kitchen can do about this one just now.
const shut=b=>crisp(b)||!!root.CKBossActs?.spared(b);
const greasy=(g,e)=>!!g.horde?.gravy?.some(p=>Math.hypot(p.x-e.x,(p.y-e.y)*1.35)<p.r*Math.min(1,p.life/1.2));
function install(api){
 const tricks=root.CKKitchenTricks?.make(api,{hit:(...a)=>hit(...a),message:(...a)=>message(...a)}),trick=s=>tricks?.[K(s).trick];
 const acts=root.CKBossActs?.install({api,hit:(...a)=>hit(...a),strike:(...a)=>strike(...a),warn:(...a)=>warn(...a),rush:(...a)=>rush(...a),exposed:e=>exposed(e)});
 function message(s,txt,t=2,must){if(!must&&fury?.hush(s))return false;s.message=txt;s.show=t;return true}
 // What a boss is about to do always gets said. A lesson about hens gives way, and waits until it is over.
 function warn(s,txt,t=2){fury?.giveWay(s);s.message=txt;s.show=s.loud=t}
 function spawn(s){
  const w=rules.now(s);
  if(s.boss){
   s.doors[1].hold=1.25;
   const b=s.boss;
   Object.assign(b,{broodBoss:true,broodQueen:b.id==='mother',x:K(s).boss[0],y:K(s).boss[1],r:b.id==='mother'?55:b.id==='roast'?50:45,face:Math.PI,vx:0,vy:0,walk:0,flash:0,color:'#ffdb76',chick:true,chickSkin:b.id==='mother'?'hen':'knight',fx:{},batch:0,special:b.id==='roast'?2.2:3,state:'walk'});
   if(root.CKBossActs?.plays(b)){root.CKBossActs.ready(b);api.thud?.(b.x-40,b.y,46);}
   trick(s)?.enter?.(s,K(s),b,true);
  }
  trick(s)?.begin(s,K(s));
  api.sound('crow');api.music(w.boss?'marshal':K(s).music||'factory');
  (w.boss?warn:message)(s,w.boss||!s.sites.some(p=>p.hp)||s.wave>=3?w.warning:'Block + Swing by a defence to stoke it for 1 wood',3.6);
 }
 // What a blow takes off the Sunday Roast. Nothing, most of the time. See HELPING.
 const serve=(g,b,share)=>{b.serves=helping(b,share*tender(b)*(1-HELPING.friend*Math.max(0,g.ents.filter(e=>e.human).length-1)));b.lost=b.nibbled=0};
 function carve(b,hp,e){
  const big=Math.max(1,b.max/HELPING.plain);
  if(b.bounced)return hp*big;
  const most=b.serves||0,mine=!!e?.human;
  const left=Math.min(most-(b.lost||0),mine?Infinity:staffShare(b)-(b.nibbled||0));
  if(!(b.stun>0)||left<=0)return 0;
  const cost=Math.min(left,Math.round(hp*2*big*tender(b)));
  b.lost=(b.lost||0)+cost;if(!mine)b.nibbled=(b.nibbled||0)+cost;
  if(b.lost>=most){b.stun=Math.min(b.stun,.34);b.special=Math.min(b.special,HELPING.cross);}
  return cost;
 }
 function shrug(s,b,e){
  if(b.pinged>s.time)return;
  b.pinged=s.time+1.1;b.pings=(b.pings||0)+1;
  api.float(b.x,b.y-b.r*2.2,['Too crispy!','Crunch!','Clonk!'][b.pings%3],cream);
  if(e?.human&&!b.told&&!(s.loud>0))b.told=message(s,'Too crispy! Dodge the flop, then carve it.',2);
 }
 // Each defender debounces independently on the wave clock. Traps,
 // shells and wall charges already have one impact of their own.
 function hit(s,b,hp,player,credit=player,cut=false){
  if(b.hp<=0)return false;
  if(player){
   const until=b.meleeUntil??=[];
   if(until[player.id]>s.time)return false;
   until[player.id]=s.time+.16;
  }
  if(b.foe&&odd){const n=odd.touch(s,b,hp,player,credit);if(n!==undefined)hp=n}
  if(hp&&player&&b===s.boss)hp+=rules.level(s,'mustard');
  const staged=b===s.boss&&root.CKBossActs?.plays(b)?root.CKBossActs:null;
  const cost=b.id==='roast'?carve(b,hp,player||credit):staged?staged.take(b,hp,player||credit):b===s.boss&&b.stun>0?hp*2:hp;
  if(hp&&!cost){hp=0;if(staged)acts.shrug(s,b);else shrug(s,b,player||credit);}
  b.hp-=cost;if(hp)b.flash=.14;
  if(b!==s.boss)b.stun=Math.max(b.stun||0,b.type==='runner'?.10:.19);
  api.spark(b.x,b.y-12);
  if(cut&&hp&&player.cutStep&&api.cut){
   if(api.cut(player))api.sound(player.cutStep===3?'finish':'hit',player.cutStep-1);
   if(b.hp<=0)api.sound('bawk');
  }else api.sound(b.hp<=0?'bawk':hp?'hit':'clang');
  if(player)fury?.struck(s,b,player,hp);
  if(staged)acts.felt(s,b,player||credit);
  if(b.hp>0)trick(s)?.popped?.(s,K(s),b);else trick(s)?.felled?.(s,K(s),b,player);
  if(b.hp<=0){
   if(b.id==='roast'&&b===s.boss){
    // Beaten, basted and on a silver platter. Hungry knights get a heart each.
    s.feast={id:'roast',broodBoss:true,chick:true,x:b.x,y:b.y,r:b.r,face:b.face,vx:0,vy:0,walk:0,state:'walk',stun:1,stunFor:2.6,fx:{},hp:0,life:12,age:0,size:1,fed:[]};
    api.serve?.(b.x,b.y);
   }
   else api.pluck?.(b.x,b.y,b===s.boss?46:b.type==='heavy'?20:13,player?Math.atan2(b.y-player.y,b.x-player.x):null);
   s.kills++;if(credit){credit.score++;api.felled?.(credit);}pantry?.felled(s,b);
   if(b===s.boss){s.boss=null;if(staged)acts.fell(s,b);else warn(s,b.name+(b.id==='roast'?' is served!':' retreats!'),2.5)}
   else if(s.kills%(rules.lean(s)?.every||9)===0&&s.wood<rules.WOOD_LIMIT){s.wood++;api.float(b.x,b.y-35,'+1 wood',colour)}
  }
  return true;
 }
 // A shield can send one bird into another. The impact is a separate
 // source of damage from the swing and may resolve after its owner falls.
 function drive(s,b,e,kb){
  const pin=e.swingKind==='bash'&&rules.has(s,'pin');
  const a=distance(e,b)<1?e.face:Math.atan2(b.y-e.y,b.x-e.x);
  const speed=kb*(b.type==='heavy'?.60:1)*(pin?1.45:1);
  b.shove={x:Math.cos(a)*speed,y:Math.sin(a)*speed,age:0,owner:e.id,bash:e.swingKind==='bash'};
  b.windTarget=null;b.peckWind=0;b.stun=Math.max(b.stun,pin?.62:.34);
 }
 function slide(g,b,dt){
  const q=b.shove;
  if(!q||b.hp<=0)return;
  const long=.30*(K(g.horde).ice?.slip||1),end=Math.min(long,q.age+dt),step=(end-q.age)*(1-(end+q.age)/(2*long));
  b.x+=q.x*step;b.y+=q.y*step;q.age=end;
  if(end>=long)b.shove=null;
  if(!q.bash)return;
  const other=g.horde.hens.find(p=>p!==b&&p.hp>0&&!(p.foe&&kitchens.aloft(p))&&distance(b,p)<b.r+p.r&&
   (p.x-b.x)*q.x+(p.y-b.y)*q.y>0);
  if(!other)return;
  const owner=g.ents.find(e=>e.id===q.owner);
  b.shove=other.shove=null;
  hit(g.horde,b,1,null,owner);
  hit(g.horde,other,1,null,owner);
  api.sound('clang');
 }
 const spare=(s,b)=>(b===s.oven||s.sites.includes(b))&&!rules.quote(s,b);
 // One dish for everybody, whether it was swung at or tapped.
 function pick(s,site){
  const picked=rules.choose(s,site.index);if(!picked)return false;
  api.sound('unlock');api.spark(site.x,site.y);
  if(!site.w)message(s,picked.name+' · '+picked.bonus+' for the rest of the watch',3);
  else{
   // The card flies off to the strip. Something special gets said out loud.
   s.served={id:picked.id,took:picked.took,x:site.x,y:site.y,t:1.1,made:picked.made?.id||null};
   if(picked.made){api.sound('event');api.serve?.(site.x,site.y)}
   message(s,picked.made?picked.made.name+'! '+picked.made.say:(picked.took!==picked.id?'Pot luck: ':'')+picked.name+(picked.level>1?' '+picked.level:'')+'. '+picked.say[picked.level-1],picked.made?5:3.4,true);
   api.picked?.(picked);
  }
  return true;
 }
 // The card at this spot, once they have all landed. A finger may take it too, by the same rules as a sword.
 const cardAt=(s,x,y)=>s?.phase==='build'&&s.time<=MENU_REST&&rules.recipes(s).find(r=>r.w&&Math.abs(x-r.x)<r.w/2&&Math.abs(y-r.y)<r.h/2)||null;
 function swing(s,e,range,a0,a1,dmg,kb){
  if(s.phase==='build'){
   if(!e.human||e.hitSet.includes('bench'))return;
   const logs=rules.logs(s),site=[...s.sites.filter(p=>!rules.covered(s,p)),s.oven,s.bell,...(logs?[logs]:[]),...rules.recipes(s)].map(b=>[b,gap(b,e)]).filter(q=>q[1]<range+32)
    // Standing on a pie that needs nothing, right under a card? You meant the card.
    .sort((a,b)=>spare(s,a[0])-spare(s,b[0])||a[1]-b[1])[0]?.[0];
   // Still swinging at the last hen? The cards are not for that. Give them a moment to land.
   if(!site||site.w&&s.time>MENU_REST){if(!logs)trick(s)?.poke?.(s,K(s),e,range);return}
   e.hitSet.push('bench');e.hitLanded=true;
   if(site===s.bell){if(rules.start(s))spawn(s);return}
   if(site.kind==='logs'){
    rules.refuse(s);api.sound('crate');api.spark(site.x,site.y);api.float(site.x,site.y-50,'+3 wood',colour);message(s,briefing(s),3);return;
   }
   if(site.kind==='recipe'){pick(s,site);return}
   const price=rules.quote(s,site);
   if(!price){message(s,'Already at full strength');return}
   if(!rules.build(s,site)){message(s,'Need '+price.cost+' wood for '+price.name);return}
   movement.delete(site);
   e.work=(e.work||0)+1;
   api.sound('clang');api.spark(site.x,site.y);api.float(site.x,site.y-46,'−'+price.cost+' wood',cream);
   if(s.time===rules.LAST_ORDERS)message(s,'Wood all spent. The bell rings in '+s.time+'.',3);return;
  }
  if(e.swingKind==='bash'&&e.human){
   const p=rules.stoke(s,e);
   if(p){
    e.work=(e.work||0)+1;
    e.hitLanded=true;api.sound('clang');api.spark(p.x,p.y);
    api.float(p.x,p.y-53,'−1 wood',colour);
    message(s,{wall:'Hot iron burns the next '+p.fuel+' attackers',trap:p.fuel+' sticky pies slow the flock',cannon:p.fuel+' hot shots burst on impact'}[p.kind],2,true);
    return;
   }
  }
  fury?.bat(s,e,range);acts?.bat(s,e,range);trick(s)?.swing?.(s,K(s),e,range);
  dmg=pantry?.blow(s,e,dmg)??dmg;
  const targets=waveTargets(s);
  const order=e.riposte>0?targets.slice().sort((a,b)=>distance(e,a)-distance(e,b)||(a.id>b.id?1:a.id<b.id?-1:0)):targets;
  for(const b of order){
   const d=distance(e,b);
   if(b.state==='air'||trick(s)?.spares?.(s,K(s),b)||d>range+b.r||e.hitSet.includes(b.id)||fury?.spares(b,e))continue;
   const angle=api.angle(Math.atan2(b.y-e.y,b.x-e.x),a0),pad=Math.asin(Math.min(1,b.r/Math.max(1,d)));
   if(!(angle>=-pad&&angle<=a1-a0+pad)&&(d>b.r+e.r+6||e.swingKind==='stab'||e.swingKind==='bash'))continue;
   if(hit(s,b,dmg,e,e,true)){
    e.hitSet.push(b.id);e.hitLanded=true;if(b===s.boss)acts?.struck(s,b,e);
    if(rules.intercept(s,b,e)){
     api.float(b.x,b.y-66,'+1 wood early',colour);
     api.sound('unlock');
    }
    if(e.human&&e.swingKind==='bash'&&rules.holdCall(s,b)){
     api.sound('gateBell',2);
     warn(s,(b.state==='tell'?'Dodge now!  ':'')+'Both side gates delayed  +'+rules.callHold+'s',1.15);
    }
    const counter=api.counter?.(e);
    if(b.hp>0&&b!==s.boss&&kb>0&&!(b.foe&&odd?.booted(s,b,e))){
     if(counter)drive(s,b,e,Math.max(kb,e.cutStep===3?api.finishPush:0)*1.5);
     else if(e.swingKind==='bash'||e.swingKind==='heavy')drive(s,b,e,kb);
     else if(e.cutStep===3)drive(s,b,e,api.finishPush);
    }
   }
  }
 }
 // Take one team snapshot after movement, before the first hatch.
 // The bell and the repair spot are behind the line. Neither commits
 // its user to a gate. Leave the original three solo helpers in place.
 const assignments=new WeakMap(),within=(p,[x,y,far,low])=>p.x>=x&&p.x<=far&&p.y>y&&p.y<low;
 function deploy(g){
  const s=g.horde,posts=new Map();
  assignments.set(s,posts);
  const helpers=g.ents.filter(e=>!e.human);
  if(helpers.length<1||helpers.length>2)return;
  const rows=rules.forecast(s).map((r,i)=>({
   lane:i,weight:gateWeight(r)+(s.boss&&i===1?6:0),
   guarded:g.ents.some(p=>p.human&&api.alive(p)&&within(p,K(s).gates[i].ward))
  }));
  const open=rows.filter(r=>r.weight).sort((a,b)=>
   Number(a.guarded)-Number(b.guarded)||b.weight-a.weight||a.lane-b.lane);
  // A surviving helper gets first choice. When both can move, send
  // the upper knight to the upper post so they never need to cross.
  const team=helpers.sort((a,b)=>Number(api.alive(b))-Number(api.alive(a))||a.id-b.id);
  const selected=open.slice(0,team.length).map(r=>r.lane);
  if(selected.length===2&&api.alive(team[0])===api.alive(team[1])){
   team.sort((a,b)=>a.y-b.y||a.id-b.id);
   selected.sort((a,b)=>a-b);
  }
  team.forEach((e,i)=>posts.set(e.id,selected[i]??1));
 }
 // Helpers do look up. Some of them take a moment to believe it.
 function scatter(s,e){
  const b=s.boss;
  if(b?.id!=='roast'||b.bounced||b.state!=='air'&&b.state!=='tell'||b.state==='tell'&&b.timer>.35)return null;
  if(e.id%3===2&&(b.state==='tell'||b.timer>.42))return null;
  const dx=e.x-b.mark.x,dy=e.y-b.mark.y,d=Math.hypot(dx,dy);
  if(d>LEAP.radius+34)return null;
  const a=d>4?Math.atan2(dy,dx):e.id*2.1;
  return {mx:Math.cos(a),my:Math.sin(a),faceTo:a,atk:false,block:false,dash:false};
 }
 // In reach of a hen, but is this helper going to do anything about it? See nerve() in horde.js.
 function brave(s,e){
  const wait=rules.nerve(s)*(.7+.2*e.id);
  if(!wait||!fury||fury.led(s))return true; // Somebody is out there swinging. That is all the courage they need.
  if(!(e.eyed<=s.time)||s.time-e.eyedLast>.5)e.eyed=s.time;
  e.eyedLast=s.time;
  if(s.time-e.eyed<wait){
   if(!(e.polite>s.time&&e.polite<=s.time+4)){e.polite=s.time+4;api.float(e.x,e.y-72,['After you.','No, after you!','I insist.','You first.'][(e.id+Math.floor(s.time/4))%4],cream)}
   return false;
  }
  e.eyed=1e9;return true;
 }
 function bot(g,e){
  const run=scatter(g.horde,e)||acts?.scatter(g.horde,e);if(run)return run;
  const s=g.horde,post=assignments.get(s)?.get(e.id),duck=fury?.helper(g,e)||odd?.helper(g,e);
   if(duck)return duck;
  const lane=post??(e.id+2)%3,k=K(s),gate=k.gates[lane],home={x:gate.post[0]+e.id*gate.step[0],y:gate.post[1]+e.id*gate.step[1]};
  if(s.phase==='build'){
   [home.x,home.y]=gate.rest[e.id]||gate.rest[0];
   // Off the menu. Nobody can read a card with a knight stood on it.
   if(rules.logs(s)){if(k.aside)[home.x,home.y]=k.aside[e.id%k.aside.length];else home.y=Math.max(home.y,455)}
  }
  // Spread out across lanes rather than piling onto the first hatch.
  const pressure=b=>distance(b,home)+(b.lane===undefined||b.lane===lane?0:145);
  // When a lane breaks, send just one helper back. Otherwise the entire
  // crew can march past a runner as they respawn between it and the front.
  let threat;
  const breach=s.hens.filter(b=>atOven(s,b))
   .sort((a,b)=>distance(a,s.oven)-distance(b,s.oven))[0];
  if(breach){
   const guard=g.ents.filter(p=>!p.human&&api.alive(p))
    .sort((a,b)=>distance(a,breach)-distance(b,breach)||a.id-b.id)[0];
   if(e===guard)threat=breach;
  }
  // Keep distant birds in the next lane from pulling every helper
  // off post. Close threats, a charge and stragglers past the wall
  // still need immediate attention.
  threat??=waveTargets(s).filter(b=>b.hp>0&&!shut(b)&&(kitchens.within(s,k,b,k.look)||fury?.stray(b))&&!fury?.leave(b)&&!(b.foe&&odd?.leave(b))&&(
   post===undefined||b.lane===lane||b===s.boss||kitchens.within(s,k,b,k.close)||distance(e,b)<94
  )).sort((a,b)=>pressure(a)-pressure(b))[0];
  const goal=threat||home,dx=goal.x-e.x,dy=goal.y-e.y,d=Math.hypot(dx,dy)||1;
  const stop=threat?(threat.type==='runner'?18:46)+threat.r:18;
  // A short sword acknowledgement at the bell. Never delay a step
  // or a swing for the gesture, and leave a boss's opening tell clear.
  e.watchRaise=post!==undefined&&!s.boss&&!threat&&d<=stop&&s.time>1.7&&s.time<2.6
   ?Math.sin((s.time-1.7)*Math.PI/.9)**2:0;
  return {mx:d>stop?dx/d:0,my:d>stop?dy/d:0,faceTo:!threat&&post!==undefined&&d<=stop?gate.way[0]===-1?0:Math.atan2(-gate.way[1],-gate.way[0]):Math.atan2(dy,dx),atk:!!threat&&d<stop+14&&e.atkCd<=0&&e.swing<=0&&!e.atkWas&&brave(s,e),block:false,dash:false};
 }
 function hen(s,data,x){
  if(!data)return;
  s.doors[data.lane].hold=.68;
  const k=K(s),gate=k.gates[data.lane],n=data.id%5-2,y=gate.y+n*gate.spread[1];
  s.hens.push({...data,x:(x?gate.side||gate.x:gate.x)+n*gate.spread[0],y,r:root.CKFoes?.FOES[data.foe]?.r||(data.type==='heavy'?24:16),walk:0,face:gate.way[0]===-1?Math.PI:Math.atan2(gate.way[1],gate.way[0]),flash:0,color:'#ffdb76',chick:true,chickSkin:data.type==='heavy'?'knight':data.type==='runner'?'rooster':'hen',fx:{},stun:0,cd:.4,vx:0,vy:0});
  trick(s)?.enter?.(s,k,s.hens.at(-1));
 }
 function exposed(e){
  return !(e.dashT>.06||e.inv>0||e.protect>0);
 }
 // Only a timed shield actually crossing the line to a still-valid mark
 // can intercept. A dodged ram never seeks another victim.
 function cover(g,b,mark){
  if(!mark.kind&&(!exposed(mark)||api.blocks(mark,b.x,b.y)))return false;
  const reach=distance(mark,b);
  if(reach<1)return false;
  const x=(mark.x-b.x)/reach,y=(mark.y-b.y)/reach;
  let guard,first=reach;
  for(const e of g.ents){
   if(e===mark||!e.human||!e.blocking||e.stun>0||!api.alive(e)||!exposed(e))continue;
   const dx=e.x-b.x,dy=e.y-b.y,along=dx*x+dy*y;
   if(along<=0||along>=reach||Math.abs(dx*y-dy*x)>(e.r||22))continue;
   if(dx*Math.cos(b.face)+dy*Math.sin(b.face)<=0||distance(e,b)>b.r+27)continue;
   if(!api.blocks(e,b.x,b.y)||!api.parry(e))continue;
   if(along<first||along===first&&e.id<guard.id){guard=e;first=along;}
  }
  if(!guard)return false;
  strike(g,b,guard,2,true);
  const who=mark.kind==='oven'?'the oven':mark.kind?'the barricade':mark.human?'P'+mark.human:'a knight';
  message(g.horde,'P'+guard.human+' covered '+who,1.55);
  return true;
 }
 function rush(g,b){
  const x=Math.cos(b.face),y=Math.sin(b.face),radius=b.r+25;
  const contacts=[];
  // Order the leading edge of the moving body, even for two defenders
  // reached during one tick. At equal depth let the shield take the hit.
  for(const e of g.ents){
   if(!api.alive(e)||b.rushed.includes(e.id))continue;
   const dx=e.x-b.x,dy=e.y-b.y,side=dx*y-dy*x;
   if(Math.abs(side)>=radius)continue;
   const entry=dx*x+dy*y-Math.sqrt(radius*radius-side*side);
   const touching=dx*dx+dy*dy<radius*radius;
   if(!touching&&(entry<0||entry>504*Math.max(0,b.timer)))continue;
   contacts.push({e,entry,touching,guarded:!!e.blocking&&api.blocks(e,b.x,b.y)});
  }
  contacts.sort((a,c)=>Math.abs(a.entry-c.entry)>1e-6?a.entry-c.entry:
    Number(c.guarded)-Number(a.guarded)||a.e.id-c.e.id);
  for(const {e,touching} of contacts){
   if(!touching)continue;
   const hearts=e.hp;b.rushed.push(e.id);strike(g,b,e,2,true);if(e.hp<hearts)b.smug=1;
   if(!b.stun)continue;
   const saved=contacts.find(q=>q.e.human&&q.e.human===b.chargeSeat&&
    !b.rushed.includes(q.e.id)&&exposed(q.e)&&!q.guarded);
   if(saved&&e.human)message(g.horde,'P'+e.human+' covered P'+saved.e.human,1.55);
   return;
  }
 }
 function strike(g,b,target,amount,boss,how){
  const s=g.horde;
  // Late flocks are big enough to empty the oven in one breath. At night only
  // so many beaks fit round it, which leaves the crew time to fight back.
  if(target===s.oven&&!boss&&(s.night&&s.heat>0||s.boss?.storm>0))return; // Nor when Motherclukka is sat on it.
  if(target.kind){
   mechanics(target).age=0;
   const chew=target.kind==='wall'&&!boss?rules.chew(s):1;
   if(chew>1&&target.hp<=amount*chew)api.float(target.x,target.y-46,'Crunch!',cream);
   target.hp=Math.max(0,target.hp-amount*chew);api.sound('clang');api.spark(target.x,target.y-14);
   if(target.kind==='wall'&&target.fuel>0){
    target.fuel=target.hp?target.fuel-1:0;hit(s,b,2);api.spark(b.x,b.y);
   }else if(target.kind==='wall'&&!boss&&rules.has(s,'glaze')){hit(s,b,2);api.spark(b.x,b.y);}
   if(target===s.oven){s.heat=.28;if(!['tell','air'].includes(s.boss?.state))message(s,'Hens at the oven!',1.1)}
   return;
  }
  if(!exposed(target)||!boss&&fury?.worn(s,target))return;
  if(api.blocks(target,b.x,b.y)){
   const t=boss?.36:1,parry=api.parry(target);
   if(!parry)target.guard=Math.max(0,target.guard-.28);
   api.block(target,target.x+(b.x-target.x)*t,target.y+(b.y-target.y)*t,parry);
   if(parry){
    b.stun=b.stunFor=!boss?1.2:acts&&b.id!=='roast'?root.CKBossActs.daze(b,2):2;b.flopped=false;serve(g,b,HELPING.parry);b.state='walk';target.riposte=api.riposteTime??1.5;g.stats.parries++;
    api.sound('parry');
    // Parry damage grants credit without starting a sword hit lock.
    if(!boss)hit(s,b,1,null,target);
    else if(acts&&b.id!=='roast')acts.parried(s,b);
    else warn(s,b.name+' is stunned!');
   }
   return;
  }
  api.damage(target,null,amount,{dx:target.x-b.x,dy:target.y-b.y,kb:boss?455:245,src:'peck',how:how||(boss?'was flattened by '+b.name:'was chased out by hens')});
 }
 // It wants the oven, but it will not sit on it. Land beside the bricks.
 function landing(s,x,y){
  let p={x:cap(x,150,1150),y:cap(y,205,690)};
  const d=distance(p,s.oven),least=LEAP.radius+66;
  if(d<least){
   const a=d>1?Math.atan2(p.y-s.oven.y,p.x-s.oven.x):0;
   p={x:cap(s.oven.x+Math.cos(a)*least,150,1150),y:cap(s.oven.y+Math.sin(a)*least,205,690)};
   if(distance(p,s.oven)<least)p={x:s.oven.x+least,y:p.y};
  }
  return p;
 }
 function launch(b,mark,bounced){
  b.from={x:b.x,y:b.y};b.mark=mark;
  b.state='air';b.timer=LEAP.air;b.bounced=!!bounced;b.windTarget=null;b.vx=b.vy=0;
 }
 // Send it at the biggest crowd of hens in reach, or the way the shield faces.
 function bounce(g,b,e){
  const s=g.horde;let best=null,most=0;
  for(const p of s.hens){
   const d=distance(p,e);
   if(p.hp<=0||d<120||d>430||distance(p,s.oven)<230)continue;
   const n=s.hens.filter(q=>q.hp>0&&distance(q,p)<LEAP.radius).length;
   if(n>most){most=n;best=p;}
  }
  let to=best||{x:e.x+Math.cos(e.face)*270,y:e.y+Math.sin(e.face)*270};
  b.stun=0;launch(b,landing(s,to.x,to.y),true);b.batter=e.id;
  api.sound('parry');api.sound('spring');
  e.riposte=api.riposteTime??1.5;g.stats.parries++;
  warn(s,(e.human?'P'+e.human+' b':'B')+'ounced the Roast!',1.6);
 }
 function flop(g,b){
  const s=g.horde,owner=g.ents.find(e=>e.id===b.batter),near=o=>Math.hypot(o.x-b.x,(o.y-b.y)*1.12);
  b.state='walk';b.flopped=true;b.stun=b.stunFor=b.bounced?2.7:LEAP.rest;
  b.flops=(b.flops||0)+1;b.special=tender(b)>1?HELPING.cross:HELPING.rest;serve(g,b,HELPING.splat);
  api.sound('boom');api.sound('slip');api.thud?.(b.x,b.y,LEAP.radius);
  if(!b.bounced){
   // A timed shield saves everyone under it. The nearest one takes the credit.
   const hero=g.ents.filter(e=>api.alive(e)&&exposed(e)&&e.blocking&&api.parry(e)&&near(e)<LEAP.radius).sort((p,q)=>near(p)-near(q)||p.id-q.id)[0];
   if(hero){bounce(g,b,hero);return;}
   for(const e of g.ents){
    if(!api.alive(e)||!exposed(e)||near(e)>=LEAP.radius)continue;
    const dx=e.x-b.x||1,dy=e.y-b.y;
    if(e.blocking){e.guard=Math.max(0,e.guard-.9);api.block(e,e.x,e.y,false);continue;}
    api.damage(e,null,2,{dx,dy,kb:470,src:'flop',how:'was flattened by '+b.name});
   }
   for(const p of s.sites)if(p.hp>0&&near(p)<LEAP.radius*.86)strike(g,b,p,3,true);
  }else if(owner)hit(s,b,3,owner);
  // A stoked barricade underneath can finish it on the way down.
  if(b.hp<=0||s.boss!==b)return;
  // It has never looked where it is landing. Its own flock pays for that.
  for(const p of s.hens){
   if(p.hp<=0||near(p)>=LEAP.radius)continue;
   const a=Math.atan2(p.y-b.y,p.x-b.x);
   hit(s,p,b.bounced?4:2,null,b.bounced?owner:null);fury?.tumble(p);
   p.shove={x:Math.cos(a)*620,y:Math.sin(a)*620,age:0,owner:b.batter,bash:false};p.windTarget=null;p.stun=.6;
  }
  s.gravy=[...(s.gravy||[]),{x:b.x,y:b.y,r:LEAP.radius*.9,life:GRAVY.life,seed:Math.round(b.x*7+b.y*3)}].slice(-GRAVY.most);
  b.bounced=false;b.batter=null;
  warn(s,'Legs in the air! Carve it!',1.5);
 }
 // Hot and Extra hot hens have ideas of their own. See hen-attacks.js.
 const fury=root.CKHenAttacks?.install({api,hit,strike,message,exposed});
 // Everything the crew has picked. See pantry-powers.js.
 const pantry=root.CKPantryPowers?.install({api,hit,message,tumble:b=>fury?.tumble(b)});
 // The six new hens. See foe-acts.js.
 const odd=root.CKFoeActs?.install({api,hit,strike,message,exposed,brave,tumble:b=>fury?.tumble(b),leg:(k,b)=>leg(k,b),lure:(s,b)=>pantry?.lure(s,b)});
 const leg=(k,b)=>{const l=k.gates[b.lane??1].legs.find(l=>b.x*l.till[0]+b.y*l.till[1]>l.till[2]);return l?{x:l.to[0],y:l.to[1]}:null};
 function walk(g,b,dt){
  const s=g.horde,boss=s.boss===b,ram=boss&&b.id==='coop',warning=ram?.4:.22;
  if(ram)b.signal=Math.max(0,(b.signal||0)-dt/.92);
  for(const k of ['stun','flash','cd','special','sticky'])b[k]=Math.max(0,(b[k]||0)-dt);
  b.peck=Math.max(0,(b.peck||0)-dt);
  b.peckStrike=b.peck/.24;
  b.peckWind=0;
  b.flutter=b.state==='tell'?.95:b.state==='rush'?.6:Math.min(1,(b.peck||0)*3);
  // Nobody is told to carve it once it is rolling back over.
  if(boss&&b.id==='roast'&&b.stun<=.34&&s.show>.12&&/^Legs in the air|is stunned!$/.test(s.message)){s.show=.12;s.loud=0;}
  if(b.hp<=0||b.stun>0){b.vx=b.vy=0;b.windTarget=null;b.peckStrike=b.peck=0;return}
  if(b.chute>0){b.special=Math.max(b.special||0,1.2);return}
  b.flop=false;
  if(b.foe&&odd?.walk(g,b,dt))return;
   if(fury?.walk(g,b,dt))return;
  if(boss&&acts?.walk(g,b,dt))return;
  if(boss&&b.id==='roast'){
   if(b.state==='tell'){
    b.timer-=dt;
    if(b.timer<=0){launch(b,b.mark);api.sound('spring');}
    return;
   }
   if(b.state==='air'){
    b.timer=Math.max(0,b.timer-dt);
    const u=1-b.timer/LEAP.air;
    b.x=b.from.x+(b.mark.x-b.from.x)*u;b.y=b.from.y+(b.mark.y-b.from.y)*u;
    if(!b.timer)flop(g,b);
    return;
   }
   if(!b.special&&b.windTarget==null){
    const target=g.ents.filter(e=>api.alive(e)&&distance(e,b)<560).sort((a,c)=>distance(a,b)-distance(c,b)||a.id-c.id)[0];
    const aim=target||(s.kitchen?s.oven:{x:b.x-250,y:lanes[b.lane??1]}),d=Math.max(1,distance(aim,b)),reach=Math.min(d,430)/d;
    b.mark=landing(s,b.x+(aim.x-b.x)*reach,b.y+(aim.y-b.y)*reach);
    b.face=Math.atan2(b.mark.y-b.y,b.mark.x-b.x);b.state='tell';b.timer=LEAP.wind;b.vx=b.vy=0;
    api.sound('crow');warn(s,'Belly flop! Get out of its shadow!',1.5);return;
   }
  }else if(boss){
   if(b.state==='tell'){
    b.timer-=dt;
    if(b.timer<=0){b.state='rush';b.timer=K(s).dash||.5;api.sound('crow')}
    return;
   }
   if(b.state==='rush'){
    b.timer-=dt;
    b.x+=Math.cos(b.face)*dt*504;b.y+=Math.sin(b.face)*dt*504;b.walk+=dt*17;
    const wall=s.sites.find(p=>p.kind==='wall'&&p.hp>0&&distance(p,b)<b.r+35);
    if(wall){strike(g,b,wall,3,true);if(b.hp<=0)return;b.smug=0;b.wary=0;b.stun=b.stunFor=acts?2.2:1.9;b.state='walk';warn(s,'Beak stuck! Strike now.',b.stun);return}
    rush(g,b);if(b.stun)return;
    if(b.timer<=0||b.x<180||b.x>1170||b.y<175||b.y>704){b.state='walk';b.stun=acts?root.CKBossActs.daze(b,1.7):1.45}
    return;
   }
   if(!b.special&&b.windTarget==null){
    b.special=acts?root.CKBossActs.beat(b)+1.6:b.id==='mother'?7.4:5.6;
    const called=(!acts||acts.may(b))&&rules.rally(s);
    if(called&&ram){
     b.signal=1;api.sound('clang');warn(s,'The bell! Hens at both side gates!',1.9);
    }
    if(b.id!=='coop'){
     const target=g.ents.filter(api.alive).sort((a,c)=>distance(a,b)-distance(c,b))[0]||s.oven;
     // Aim and call the same lane once. Dodging never steers the charge.
     b.chargeSeat=target.human||0;
     b.face=Math.atan2(target.y-b.y,target.x-b.x);b.state='tell';b.timer=1.12;b.rushed=[];b.vx=b.vy=0;
     warn(s,b.id==='mother'?(called?'Dodge '+b.name+'! Hens at both side gates!':b.name+' charges! Dodge now.'):b.name+' is lining up a charge!',1.1);return;
    }
   }
  }
  // Commit to one defender. A dodge should not pass the hit to a neighbour.
  if(b.windTarget!=null){
   b.windLeft-=dt;
   b.peckWind=cap(1-b.windLeft/warning,0,1);
   if(b.windLeft>1e-6)return;
   // The ram commits to a structure exactly as it does to a defender.
   // Losing that target during the warning never transfers the hit.
   const fixture=ram&&typeof b.windTarget==='string';
   const mark=fixture?(b.windTarget==='oven'?s.oven:s.sites.find(p=>'wall:'+p.id===b.windTarget)):
    g.ents.find(e=>e.id===b.windTarget&&api.alive(e));
   b.windTarget=null;b.peckWind=0;b.peck=.24;b.peckStrike=1;b.cd=boss?1.24:1.18*(!fixture&&mark&&fury?.terms(s,mark)?.nip||1);
   if(fixture){
    if(mark?.hp>0&&distance(b,mark)<=b.r+(mark===s.oven?45:31)&&!cover(g,b,mark))strike(g,b,mark,acts&&mark===s.oven?acts.bite(s):4,true);
   }else if(mark&&distance(b,mark)<=b.r+27){
    const dx=mark.x-b.x,dy=mark.y-b.y;
    if(dx*Math.cos(b.face)+dy*Math.sin(b.face)>=0&&!(boss&&cover(g,b,mark)))strike(g,b,mark,boss?2:1,boss);
   }
   return;
  }
  const bait=pantry?.lure(s,b);
  const k=K(s),wall=bait||s.sites.find(p=>{if(p.kind!=='wall'||!(p.hp>0))return false;const [x,y]=k.sites[p.id].face,dx=b.x-p.x,dy=b.y-p.y;return Math.abs(dy*x-dx*y)<87&&dx*x+dy*y>-30});
  const player=bait||b.type==='runner'?null:g.ents.filter(e=>api.alive(e)&&distance(e,b)<(boss?acts?.lure(b,e)||126:fury?.terms(s,e)?.reach||70)).sort((a,c)=>distance(a,b)-distance(c,b))[0];
  const goal=player||wall||(leg(k,b)||s.oven);
  const d=distance(goal,b)||1;
  b.face=Math.atan2(goal.y-b.y,goal.x-b.x);
  const range=b.r+(goal===s.oven?45:goal.kind?31:23);
  if(d<range&&(goal.kind||player)){
   b.vx=b.vy=0;
   if((player||ram)&&b.cd<=warning){
    b.windTarget=player?player.id:goal===s.oven?'oven':'wall:'+goal.id;
    b.windLeft=warning;
    if(ram){b.signal=0;api.sound('clang');}
   }else if(!player&&b.cd<=0){
    b.cd=boss?1.24:1.18;b.peck=.24;b.peckStrike=1;
    strike(g,b,goal,boss?acts&&goal===s.oven?acts.bite(s):4:(b.type==='heavy'?3:2)-(acts&&goal===s.oven?acts.gawp(s):0),boss);
   }
  }else{
   const bolt=s.spice>0&&!boss&&kitchens.gone(k,b)<k.burst;
   const speed=(boss?(b.id==='coop'?37:51)*k.stride:b.speed*(k.pace||1))*(b.sticky>0?.46:1)*(bolt?1.7:1)*(boss?1:odd?.quick(s,b)||1);
   b.vx=Math.cos(b.face)*speed;b.vy=Math.sin(b.face)*speed;
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.walk+=speed*dt*.072;
   // They burst out faster than their own feet. Every fourth one goes over, and is a free hit.
   if(bolt&&kitchens.gone(k,b)>=k.burst&&b.id%4===2){b.stun=.7;b.flop=true;api.pluck?.(b.x,b.y,9,Math.PI);api.float(b.x,b.y-44,'Whoops!',cream);}
  }
 }
 function step(g,dt){
  const s=g.horde;
  for(const p of s.sites)mechanics(p).age+=dt;
  s.show=Math.max(0,s.show-dt);s.heat=Math.max(0,(s.heat||0)-dt);s.loud=Math.max(0,(s.loud||0)-dt);
  acts?.step(g,dt);if(s.phase==='build')s.people=Math.max(1,g.ents.filter(e=>e.human).length);
  pantry?.step(g,dt);
  if(s.served&&(s.served.t-=dt)<=0)s.served=null;
  fury?.step(g,dt);if(s.fury?.news){s.fury.news=false;api.saveLessons?.(g)}
  if(s.phase==='attack'){
   if(!assignments.has(s))deploy(g);
   if(!s.tricked)trick(s)?.begin(s,K(s));
   trick(s)?.step(g,s,K(s),dt);
   odd?.step(g,dt);
   hen(s,rules.sideHatch(s),1158);
   hen(s,rules.hatch(s));
   const foes=waveTargets(s);
   for(const p of s.sites){
    if(!p.hp||p.kind==='wall')continue;
    p.cd=Math.max(0,p.cd-dt);
    const trap=p.kind==='trap',pose=mechanics(p);
    if(trap&&p.cd)continue;
    // Track before the bird enters range. The original nearest target
    // and 400-pixel firing limit remain authoritative, even behind us.
    const nearby=foes.filter(b=>b.hp>0&&!shut(b)&&!(trap&&(b.state==='air'||kitchens.aloft(b)||b.foe&&odd?.over(b)))&&distance(b,p)<(trap?74:520)).sort((a,b)=>!trap&&odd?.first(a,b)||distance(p,a)-distance(p,b));
    if(!nearby.length)continue;
    if(!trap){
     if(pose.age>.18)turnTo(pose,p,nearby[0],dt);
     if(p.cd||distance(nearby[0],p)>=400)continue;
     turnTo(pose,p,nearby[0],0);
    }
    pose.age=0;
    const hot=p.fuel>0;
    if(hot)p.fuel--;
    if(p.kind==='trap'){
     const caught=hot?foes.filter(b=>b.hp>0&&b.state!=='air'&&!kitchens.aloft(b)&&!(b.foe&&odd?.over(b))&&distance(b,p)<158):nearby;
     if(!hot&&rules.has(s,'toffee'))for(const b of foes)if(b.hp>0&&b.state!=='air'&&!kitchens.aloft(b)&&!(b.foe&&odd?.over(b))&&distance(b,p)<118)b.sticky=4;
     caught.forEach(b=>{
      if(hot){b.sticky=2.8;api.spark(b.x,b.y)}
      if(!hot||distance(b,p)<74)hit(s,b,3);
     });p.cd=1.4;pantry?.sprung(s,p);
     api.spark(p.x,p.y);api.sound('boom');
    }else{
     const shot={x:p.x,y:p.y-23,enemy:nearby[0].id,aim:{x:nearby[0].x,y:nearby[0].y},life:1.7,hot};
     movement.set(shot,{x:p.x,y:p.y,angle:pose.angle});
     s.shots.push(shot);p.cd=[1.65,1.1,.78][rules.level(s,'pepper')];api.sound('blob');pantry?.fired(s,p,shot,nearby);
    }
    p.hp--;
   }
   for(const shot of s.shots){
    const target=foes.find(b=>b.id===shot.enemy&&b.hp>0&&b.state!=='air');
    // When a teammate lands the kill, finish the flight at the last
    // tracked point. Only a hot bun can catch the neighbouring flock.
    const aim=shot.aim;
    if(target){aim.x=target.x;aim.y=target.y-(target.foe?target.lift||0:0)}
    const d=distance(aim,shot);
    if(d<(target?target.r+12:4)){
     if(target)hit(s,target,target===s.boss?4:2);
     else if(!shot.hot)api.spark(aim.x,aim.y);
     if(shot.hot){
      api.sound('boom');
      for(const b of foes)if(b!==target&&b.hp>0&&b.state!=='air'&&distance(aim,b)<128)hit(s,b,2);
      api.spark(shot.x,shot.y);
     }
     pantry?.popped(s,shot,target?.id);
     shot.life=0;continue;
    }
    const f=Math.min(1,dt*395/d);shot.x+=(aim.x-shot.x)*f;shot.y+=(aim.y-shot.y)*f;shot.life-=dt;
   }
   s.shots=s.shots.filter(b=>b.life>0);
   for(const b of s.hens)slide(g,b,dt);
   trick(s)?.before?.(s);
   for(const b of foes)walk(g,b,dt);
   trick(s)?.after?.(s,K(s),dt,g);
   s.hens=s.hens.filter(b=>b.hp>0);
   for(let i=0;i<s.hens.length;i++){
    const b=s.hens[i];
    for(let j=0;j<i;j++){
     const a=s.hens[j],d=distance(a,b),r=a.r+b.r;
     if(d<r&&!(a.lift>8||b.lift>8||kitchens.aloft(a)||kitchens.aloft(b))){const force=(r-d)*.42/(d||1),dx=(a.x-b.x)*force,dy=(a.y-b.y)*force;
      a.x+=dx;b.x-=dx;a.y+=dy;b.y-=dy}
    }
    if(b.chute>0)continue;
    b.x=cap(b.x,64,1216);b.y=cap(b.y,151,738);
   }
  }
  if(s.phase==='build')odd?.rest(g);
  if(s.phase!=='attack')trick(s)?.rest?.(s,K(s),dt);
  // The first cards with dots on them, once Mabel has said her piece.
  if(s.phase==='build'&&!s.show&&rules.recipes(s).some(r=>r.w&&root.CKPantry?.byId[r.id]?.max>1))api.once?.('dots',()=>message(s,'Dots are levels. Pick the same dish again and it gets better.',6));
  const ready=s.phase==='attack'&&s.spawnIn<=.38&&s.pending>0&&!rules.held(s)&&s.hens.length<rules.now(s).cap;
  const next=ready?rules.peek(s).lane:-1;
  for(let i=0;i<3;i++){
   const d=s.doors[i];
   d.hold=Math.max(0,d.hold-dt);
   // The bar holds back only the summoned flock. Never show a shut
   // door in front of a regular hatch or a bird still on its ramp.
   const call=i!==1&&s.brood,bar=call?.held&&rules.firstPair(call)&&call.delay>.36;
   const open=s.phase==='attack'&&(d.hold>0||i===next||call&&!bar);
   d.lift=cap(d.lift+dt*(open?5.6:bar?-6.5:-3.6),0,1);
   d.brace=bar&&!open&&!d.lift?Math.min((d.brace||0)+dt*7,1,(call.delay-.36)*7):0;
  }
  const dish=s.feast;
  if(dish){
   dish.age+=dt;dish.life-=dt;
   for(const e of g.ents)if(dish.age>.4&&api.alive(e)&&!dish.fed.includes(e.id)&&distance(e,dish)<88&&api.feed?.(e))dish.fed.push(e.id);
   dish.size+=(1-.19*dish.fed.length-dish.size)*Math.min(1,dt*9);
   if(dish.life<=0)s.feast=null;
  }
  if(s.gravy){
   for(const p of s.gravy)p.life-=dt;
   s.gravy=s.phase==='attack'?s.gravy.filter(p=>p.life>0):null;
   // Hens have no grip at all. One skid sends a bird spinning past its mark.
   if(s.gravy)for(const b of s.hens){
    b.greased=Math.max(0,(b.greased||0)-dt);
    if(b.greased||b.shove||b.stun>0||b.lift>8||!greasy(g,b))continue;
    b.greased=2.4;b.windTarget=null;b.stun=.75;fury?.tumble(b);
    const a=b.face+(b.id%2?.7:-.7);b.shove={x:Math.cos(a)*430,y:Math.sin(a)*430,age:0,owner:null,bash:false};
   }
  }
  const event=rules.tick(s,dt);
  if(event==='start'){spawn(s);deploy(g);}
  if(event==='build'||event==='won')pantry?.rested(s);
  if(event==='build'){
   assignments.delete(s);
   for(const e of g.ents){
    if(api.alive(e))e.hp=3;
    if(e.swing>0)e.hitSet.push('bench');
   }
   if(s.completed%5===0)s.oven.hp=Math.min(s.oven.max,s.oven.hp+4);
   if(api.saveBreak)s.saved=api.saveBreak(g);
   api.sound('unlock');api.music('bakery');message(s,s.news||(rules.recipes(s).length?'Mabel has the menu out. Pick a card. One pick feeds everybody.':briefing(s)),s.news?6:4,!!s.news);s.news='';
  }
  if(event==='won'||event==='lost')api.finish();
 }
 return {step,swing,bot,cardAt,tap:(s,e,x,y)=>{const card=e?.human&&!e.dead&&cardAt(s,x,y);return !!card&&pick(s,card)},push:(s,e)=>trick(s)?.push?.(s,K(s),e)||null,slick:s=>!!K(s).ice};
}
root.CKWatch={K,respawn:(g,e)=>{const [x,y]=K(g.horde).respawn[e.id];return {x,y}},install,reset,briefing,greasy,LEAP,HELPING,crisp,waveTargets,onFloor,atOven,mechanism:p=>movement.get(p),art,lanes,pack,unpack,resume,saved,read,remember,jot,clear};
})(globalThis);

(function(root){
'use strict';
const watch=root.CKWatch,rules=root.CKHorde,art=watch.art;
const cream='#ffefdb',gold='#ffdb85',rose='#ff8474';
// Cards, icons and everything the dishes throw about. Loaded after this file, so ask for it when it is needed.
const pantry=()=>root.CKPantryArt;
function plaque(c,x,y,w,h){
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#48222bf7');g.addColorStop(1,'#170d19f7');
 c.fillStyle=g;c.strokeStyle='#e7ad66';c.lineWidth=1.5;c.beginPath();c.roundRect(x,y,w,h,7);c.fill();c.stroke();
}
function meter(c,x,y,w,ratio,fill){
 c.fillStyle='#1b0a14';c.fillRect(x-2,y-2,w+4,11);
 c.fillStyle=fill;c.fillRect(x,y,Math.max(0,w*ratio),7);
}
function label(c,x,y,t,tint=cream,size=18){
 c.font=size+'px "Lilita One",sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle=tint;c.lineJoin='round';
 c.strokeStyle='#210d19';c.lineWidth=4;c.strokeText(t,x,y);c.fillText(t,x,y);
}
function prop(c,i,x,y,w){
 if(art.naturalWidth)c.drawImage(art,i%3*512,Math.floor(i/3)*512,512,512,x-w*.5,y-w*.71,w,w);
}
// A hen touches the floor in one small place. Keep a dark patch right under her
// feet inside a wide soft one, and let both thin out as she leaves the ground.
let underfoot;
function perch(c,b,size,lift){
 if(!underfoot){
  underfoot=document.createElement('canvas');underfoot.width=128;underfoot.height=64;
  const k=underfoot.getContext('2d');k.scale(1,.5);
  for(const [r,a,b] of [[63,'#1a0a22b0','#1a0a2200'],[36,'#0c0412cc','#0c041200']]){
   const g=k.createRadialGradient(64,64,0,64,64,r);g.addColorStop(0,a);g.addColorStop(.45,a);g.addColorStop(1,b);k.fillStyle=g;k.fillRect(0,0,128,128);
  }
 }
 // Her feet stand below the middle of the circle the rules use for her.
 const w=size*(1.12-.22*lift),y=b.y+size*.62;
 const was=c.globalAlpha;c.globalAlpha=was*(1-.38*lift);c.drawImage(underfoot,b.x-w+size*.08,y-w*.46,w*2,w*.92);c.globalAlpha=was;
}
// Every shadow is the same soft disc at another size, so one mix of ink does for them all.
let ink=null;
function shadow(c,x,y,w){
 c.save();c.translate(x,y);c.scale(w,w*.42);
 if(!ink){
  ink=c.createRadialGradient(0,0,0,0,0,1);
  ink.addColorStop(0,'#140920d9');ink.addColorStop(.62,'#200e1b83');ink.addColorStop(1,'#20081200');
 }
 c.fillStyle=ink;c.fillRect(-1,-1,2,2);c.restore();
}
// Stage the kitchen crew in the same depth pass as the defenders.
watch.kitchen=function(g,t){
 const s=g.horde;
 const crew=(chef,x,y,color,parcel,side,speed,length,size)=>{
  const phase=(t*speed+chef*1.75)%(Math.PI*2),a=Math.sin(phase),step=Math.cos(phase);
  const move=Math.min(1,Math.abs(step)*3);
  const stride=move*(a*length/8.5);
  return {kind:'kitchen',chef,id:'chef'+chef,x:x+(side?length*a:0),y:y+(!side?length*a:0),
   turn:side?.98*Math.tanh(4*step):.88-1.06*Math.tanh(3*step),stride,color,parcel,size,fx:{}};
 };
 const ready=s.phase==='build';
 // With the menu out, two of them stand either end of it and keep their shadows off the cards.
 const waiting=ready&&!!rules.logs(s)&&!!pantry(),cooks=watch.K(s).cooks;
 return [
  crew(0,...cooks[0],'#d04c73',ready?'orders':'custardDish',false,.8,58,22),
  crew(1,...(waiting&&!s.kitchen?[152,176]:cooks[1]),'#fbb335','sack',true,.67,waiting?26:101,17),
  crew(2,...(waiting&&!s.kitchen?[1010,168]:cooks[2]),'#16b9ad',ready?'soupDish':'pail',true,.57,waiting?14:115,18),
  ...(root.CKPantryPowers?.cooks(s)||[])
 ];
};
watch.props=function(g){
 const s=g.horde,cards=s.phase==='build'?rules.recipes(s):[],logs=rules.logs(s),drawn=cards[0]?.w&&pantry();
 // Cards lie flat and are painted with the floor. Whatever is under one waits its turn.
 const more=[...(logs&&drawn?[logs]:[]),...(s.larder?.bait||[]),...(rules.has(s,'kettle')&&pantry()?[{kind:'kettle',x:s.oven.x-4,y:s.oven.y+84,steam:s.larder?.kettle}]:[])];
 return [s.oven,...s.sites.filter(p=>!drawn||!rules.covered(s,p)),...(s.phase==='build'?[s.bell,...(drawn?[]:cards)]:[]),...more].filter(o=>o===s.oven||o.hp||o.kind==='kettle'||s.phase==='build'||(watch.mechanism(o)?.age??Infinity)<.55).concat(root.CKKitchenArt?.props(g)||[]);
};
const hearth=watch.hearth=new Image();hearth.src='game/hearth.webp';
function hearthStage(p){return !p.hp?3:p.hp/p.max<1/3?2:p.hp/p.max<=2/3?1:0;}
function bakery(c,p,t,heat){
 if(hearth.naturalWidth!==1536||hearth.naturalHeight!==1536)return false;
 const row=hearthStage(p),hit=t&&heat>0;
 const i=hit?3:Math.floor(t*8)%3;
 const w=211,shake=hit?Math.sin(heat*32)*heat*11:0;
 c.drawImage(hearth,i*384,row*384,384,384,p.x-w*.5+shake,p.y-w*(.5+Math.sqrt(1-.53**2)/6.5),w,w);
 return true;
}
const workshop=watch.workshop=new Image();workshop.src='game/oven-workshop.webp';
const pitch=.53,step=Math.PI/12,origin=.5+Math.sqrt(1-pitch*pitch)/5;
function facing(angle){return (Math.round(angle/step)%24+24)%24;}
function model(c,i,x,y,w){
 if(workshop.naturalWidth!==2560||workshop.naturalHeight!==2560)return false;
 c.drawImage(workshop,i%8*320,Math.floor(i/8)*320,320,320,x-w*.5,y-w*origin,w,w);
 return true;
}
const books=new Image();books.src='game/recipes.webp';
// Fetched when a crew stays on, so nobody downloads them for a normal watch.
const nightBooks=new Image();watch.nightArt=()=>{if(!nightBooks.src)nightBooks.src='game/night-recipes.webp'};
const kits=new Image();kits.src='game/joinery.webp';
const hatches=new Image();hatches.src='game/hatches.webp';
const braces=new Image();braces.src='game/hatch-brace.webp';
function hutch(c,s,t){
 const build=s.phase==='build',rows=build?rules.forecast(s):null;
 const peak=build?Math.max(...rows.map(r=>r.total)):0;
 for(let i=0;i<3;i++){
  const kit=watch.K(s),gate=kit.gates[i],flip=gate.way[0]===1,shut=!kit.chute,x=!shut?gate.x:flip?100:1180,y=gate.y,d=s.doors[i],opening=shut?d.lift:0;
  const held=d.brace>0&&braces.naturalWidth===1536;
  const frame=held?(t?Math.round(d.brace*7):7):t?Math.round(opening*7):opening>.45?7:0;
  c.save();c.imageSmoothingQuality='high';if(shut)shadow(c,x,y-9,104);
  // A door on the left is the same door the other way round.
  c.save();if(flip){c.translate(2*x,0);c.scale(-1,1)}
  if(shut&&hatches.naturalWidth)c.drawImage(held?braces:hatches,384*(frame%4),384*Math.floor(frame/4),384,384,x-114,y-148,228,228);
  if(opening){
   c.save();c.globalCompositeOperation='screen';
   c.translate(x-22,y);c.scale(1,.48);
   c.globalAlpha=.74*opening;
   const pool=c.createRadialGradient(0,0,5,-27,2,124);
   pool.addColorStop(0,s.brood&&i!==1?'#ff9540':'#78bfff');pool.addColorStop(1,'rgba(66,129,224,0)');
   c.fillStyle=pool;c.fillRect(-161,-125,291,250);c.restore();
  }
  if(shut&&s.brood&&i!==1){
   // Light the brass crest and the exposed lantern in the baked view.
   // The far lantern is hidden by the open left leaf. The signal lasts
   // through a parry because the flock is already on its way.
   c.save();c.globalCompositeOperation='screen';
   const intensity=t?.90+.10*Math.sin(t*7):.9;
   c.globalAlpha=intensity;
   for(const [u,v,r] of [[156,159,32],[225,229,24]]){
    const a=x-114+u*228/384,b=y-148+v*228/384;
    const light=c.createRadialGradient(a,b,0,a,b,r);
    light.addColorStop(0,held?'#b3ecff':'#fff6a2');
    light.addColorStop(.37,held?'#388dfb86':'#ff701098');
    light.addColorStop(1,held?'#388dfb00':'#ff701000');
    c.fillStyle=light;c.fillRect(a-r,b-r,r*2,r*2);
   }
   c.restore();
  }
  c.restore();
  if(build&&!(gate.quiet&&rules.logs(s))){
   const r=rows[i],hot=r.total===peak||r.boss||r.bundle;
   const special=[r.runner&&r.runner+' fast',r.heavy&&r.heavy+' heavy'].filter(Boolean).join(' · ');
   const xx=gate.board?gate.board[0]:x-(rules.recipes(s).length?77:136);
   const call=r.perCall?'+'+r.perCall+(rules.now(s).boss?.id==='coop'?' per bell':' per call'):'';
   const line=r.boss?'Boss + '+r.total:r.total===0?(call?'0 scheduled':'Clear'):(r.bundle?'Wood · ':'')+r.total+' '+(r.total===1?'hen':'hens');
   const tall=call&&special,mid=gate.board?gate.board[1]:y-29,shift=tall?-10:0;
   c.fillStyle='#30151d';c.fillRect(xx-45,mid,7,45);c.fillRect(xx+38,mid,7,45);
   const h=tall?246:174;
   if(kits.naturalWidth)c.drawImage(kits,512,512,512,512,xx-87,mid-h/2,174,h);
   else plaque(c,xx-79,mid-(tall?42:30),158,tall?84:60);
   label(c,xx,mid+shift-(special||call?10:0),line,hot?gold:cream,22);
   if(special)label(c,xx,mid+12+shift,special,cream,16);
   // An egg for every hen that means to throw some.
   for(let j=0;j<(r.throwers||0);j++)root.CKHenAttacks?.boardEgg(c,xx+(j-(r.throwers-1)/2)*21,mid+(tall?47:35));
   // The new faces go along the bottom edge, or along the top where a landing cloth is spread right under the board.
   if(r.foes)root.CKFoeActs?.board(c,xx,kit.chute&&Math.abs(xx-x)<60?mid-(tall?82:60):mid+(tall?47:35)+(r.throwers?34:14),r.foes);
   if(call)label(c,xx,mid+(tall?23:12),call,gold,18);
  }
  c.restore();
 }
}
// Soft round lights, painted once each. Building the same gradients every frame
// was a tenth of the cost of a busy night.
const lamps=new Map();
function lamp(key,near,...stops){
 let out=lamps.get(key);if(out)return out;
 out=document.createElement('canvas');out.width=out.height=128;
 const c=out.getContext('2d'),g=c.createRadialGradient(64,64,near,64,64,64);
 stops.forEach(([at,colour])=>g.addColorStop(at,colour));c.fillStyle=g;c.fillRect(0,0,128,128);
 lamps.set(key,out);return out;
}
// The hearth casts light on the floor and gutters as the oven takes damage.
watch.light=function(c,g,t){
 root.CKHenAttacks?.floor(c,g,t);
 hutch(c,g.horde,t);
 const {oven}=g.horde,fire=oven.hp/oven.max;
 c.save();
 c.translate(oven.x,oven.y-22);c.scale(1.25,.84);
 c.globalCompositeOperation='screen';
 c.globalAlpha=fire?(.15+.62*fire)*(1+Math.sin(t*9)*.052+Math.sin(t*16)*.04):0;
 if(fire)c.drawImage(lamp('hearth',1.5,[0,'#ff9b37'],[.36,'#b14011'],[1,'rgba(135,54,8,0)']),-152,-174,348,348);
 if(t>0&&hearth.naturalWidth===1536){
  // The first hit to the arch tips the flue. The next brings it down.
  const row=hearthStage(oven),startX=[24,31,29,29][row],startY=[-121,-119,-98,-98][row];
  c.save();c.globalCompositeOperation=row<2?'screen':'source-over';
  for(let j=0;j<7;j++){
   const u=(j/7+t*.47)%1,sz=6+u*17;
   const ex=startX+27*u+7*Math.sin(u*5+t)*u,ey=startY-u*88;
   c.globalAlpha=(.23+.16*row)*Math.sin(u*Math.PI);
   c.drawImage(row<2?lamp('steam',0,[0,'#ffe4b8'],[1,'#ffe4b800']):lamp('soot',0,[0,'#231628'],[1,'#23162800']),ex-sz,ey-sz,sz*2,sz*2);
  }
  c.restore();
 }else if(t>0&&fire<.7){
  c.save();c.globalCompositeOperation='source-over';
  for(let j=0;j<10;j++){
   const u=(j*.11+t*.54)%1,sz=9+u*22;
   const ex=24+39*u+8*Math.sin(u*7+t),ey=-51-u*103;
   const puff=c.createRadialGradient(ex,ey,0,ex,ey,sz);
   puff.addColorStop(0,'#2b1c25');puff.addColorStop(1,'rgba(31,19,27,0)');
   c.globalAlpha=(.75-fire)*Math.sin(u*Math.PI);
   c.fillStyle=puff;c.fillRect(ex-sz,ey-sz,sz*2,sz*2);
  }
  c.restore();
 }
 if(t>0){
  c.strokeStyle='#ffd081';c.lineCap='round';
  for(let i=0;i<21;i++){
   const u=(t*(.43+i%3*.08)+i*.731)%1;
   const x=-25+52*Math.sin(i*3.91)+u*37+Math.cos(u*9+i)*11,y=-25-u*124;
   c.globalAlpha=Math.sin(u*Math.PI)*fire*.87;c.lineWidth=.6+i%3*.55;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+1.4,y-2-i%4);c.stroke();
  }
 }
 c.restore();
};
watch.paintProp=function(c,g,p,t=0){
 const s=g.horde,x=p.x,y=p.y;
 if(p.own){root.CKKitchenArt.prop(c,g,p,t);return}
 if(p.kind==='kitchen'){
  if(root.CKArmour.has(p)){
   c.save();shadow(c,x,y,p.size*1.27);c.translate(x,y-p.size*.72);root.CKArmour.draw(c,p,p.size,false);c.restore();
  }
  return;
 }
 if(p.kind==='biscuit'||p.kind==='kettle'||p.kind==='logs'){pantry()?.[p.kind](c,p,t);return}
 // These pictures are more than twice the size they are drawn. Read every pixel.
 c.save();c.imageSmoothingQuality='high';shadow(c,x,y,49);
 if(p.kind==='recipe'){
  const i=p.index,r=rules.RECIPES[i];
  const night=i-4,sheet=night<0?books:nightBooks,wide=night<0?2:3,cell=night<0?i:night;
  if(night>=0)watch.nightArt();
  if(sheet.naturalWidth)c.drawImage(sheet,512*(cell%wide),512*Math.floor(cell/wide),512,512,x-77,y-103,154,154);
  const xx=x+139;
  if(kits.naturalWidth)c.drawImage(kits,512,512,512,512,xx-103,y-135,206,206);
  else plaque(c,xx-96,y-62,192,63);
  label(c,xx,y-43,r.name,gold,22);label(c,xx,y-18,r.bonus,cream,18);
  c.restore();return;
 }
 if(p.kind==='bell'){
  root.CKTournamentArt.piece(c,0,x,y-30,82,Math.sin(g.clock*3)*.1);
  c.restore();return;
 }
 const oven=p.kind==='oven',wall=p.kind==='wall',trap=p.kind==='trap';
 const pose=watch.mechanism(p),age=pose?.age??Infinity,spent=!oven&&!p.hp;
 const finishing=spent&&s.phase!=='build'&&age<.55;
 if(spent&&!finishing&&kits.naturalWidth){
  const i={wall:0,trap:1,cannon:2}[p.kind];
  c.drawImage(kits,512*(i%2),512*Math.floor(i/2),512,512,x-51,y-68,102,102);
  c.restore();return;
 }
 if(finishing)c.globalAlpha=Math.min(1,(.55-age)/.28);
 const w=oven?196:wall?153:trap?124:136;
 const rock=wall&&t&&age<.22?Math.sin(age*32)*(1-age/.22)*-7:0;
 const cell=oven?(s.heat>0&&t?55:54):
  wall?(spent?62:p.hp/p.max<=.34?50:p.hp/p.max<=.67?49:48):
  trap?(t&&age<.18?52:spent?63:t&&age<.48?53:51):
  facing(pose?.angle||0)+(t&&age<.133?24:0);
 if(!(oven&&bakery(c,p,t,s.heat))&&!model(c,cell,x+rock,y,w)){
  prop(c,({wall:1,trap:2,cannon:3,oven:0})[p.kind],x,y,oven?166:wall?133:106);
 }
 if(p.fuel>0&&!spent){
  c.save();c.globalCompositeOperation='screen';
  const glow=c.createRadialGradient(x,y-20,4,x,y-20,65);
  glow.addColorStop(0,'#ff6409ae');glow.addColorStop(1,'#ff791000');
  c.fillStyle=glow;c.fillRect(x-72,y-92,144,144);
  for(let k=0;k<p.fuel;k++){
   const xx=x+(k-(p.fuel-1)*.5)*13,yy=y-(trap?44:66);
   model(c,58+(Math.floor(t*10)+k)%4,xx,yy,52);
  }
  c.restore();
 }
 if(p.hp&&p.hp<p.max)meter(c,x-(oven?46:30),y+(oven?23:14),oven?92:60,p.hp/p.max,p.hp/p.max<1/3?rose:gold);
 c.restore();
};
// What each thing on the floor really covers, as [left, top, right, bottom] from its own spot. Measured off the screen.
const SHAPE=Object.freeze({plot:[-38,-34,38,18],wall:[-51,-61,51,10],trap:[-31,-36,31,14],cannon:[-42,-50,42,15],oven:[-67,-122,67,21],bell:[-19,-64,19,4],logs:[-38,-20,38,22],
 board:[-83,-31,83,43],door:[-86,-137,53,44],cloth:[-65,-46,65,45],cock:[-67,-134,61,31],ham:[-56,-36,56,26]});
const boxed=(x,y,q)=>[x+q[0],y+q[1],x+q[2],y+q[3]],apart=(a,b)=>Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]));
// A damaged one has its life bar underneath.
const shape=p=>{const q=SHAPE[p.kind==='oven'||p.kind==='bell'||p.kind==='logs'||p.hp>0?p.kind:'plot'];return p.hp>0&&p.hp<p.max?[q[0],q[1],q[2],Math.max(q[3],p.kind==='oven'?33:24)]:q};
// Everything on the floor of this kitchen that has a place of its own. The view keeps the buttons off these.
watch.fixtures=function(g){
 const s=g.horde,k=watch.K(s),cards=rules.recipes(s).filter(r=>r.w),logs=rules.logs(s),out=[];
 const add=(kind,x,y,q,more)=>out.push({kind,x,y,box:boxed(x,y,q),...more});
 for(const gate of k.gates){
  if(k.chute)add('gate',gate.x,gate.y,SHAPE.cloth);
  else{const q=SHAPE.door,flip=gate.way[0]===1;add('gate',flip?100:1180,gate.y,flip?[-74,q[1],65,q[3]]:[-65,q[1],74,q[3]])}
  if(gate.board&&!(gate.quiet&&logs))add('board',...gate.board,SHAPE.board);
  else if(!gate.board)add('board',(gate.way[0]===1?100:1180)-(cards.length?77:136),gate.y-29,SHAPE.board);
 }
 for(const p of [s.oven,s.bell,...s.sites])add(p.kind,p.x,p.y,shape(p),{p,under:s.sites.includes(p)&&!!logs&&rules.covered(s,p)});
 if(logs)add('logs',logs.x,logs.y,SHAPE.logs,{p:logs});
 for(const r of cards)add('card',r.x,r.y,[-r.w/2,-r.h/2,r.w/2,r.h/2]);
 if(k.wind)add('cock',...k.wind.cock,SHAPE.cock);
 if(k.ham)add('ham',...k.ham.at,SHAPE.ham);
 return out;
};
// The same, for the whole game at once: every plot at its biggest and with its sign, the dish cards up and the cards gone.
watch.ground=function(s){
 const k=watch.K(s),at=s.shelf||{x:652,y:244,gap:234,w:222,h:236,logs:{x:206,y:226}},out=[];
 const add=(kind,x,y,q)=>out.push({kind,x,y,box:boxed(x,y,q)});
 for(const gate of k.gates){
  const left=gate.way[0]===1,x=left?100:1180,q=SHAPE.door;
  if(k.chute)add('gate',gate.x,gate.y,SHAPE.cloth);else add('gate',x,gate.y,left?[-74,q[1],65,q[3]]:[-65,q[1],74,q[3]]);
  if(gate.board)add('board',...gate.board,SHAPE.board);else for(const back of [77,136])add('board',x-back,gate.y-29,SHAPE.board);
 }
 for(const p of [s.oven,s.bell,...s.sites]){const q=SHAPE[p.kind],sign=p===s.bell||p===s.oven?70:p.kind==='trap'?58:p.kind==='wall'?66:92;add(p.kind,p.x,p.y,[-sign,q[1],sign,Math.max(q[3],24)+20])}
 for(const i of [-1,0,1])add('card',at.x+i*at.gap,at.y,[-at.w/2,-at.h/2,at.w/2,at.h/2]);
 add('logs',at.logs.x,at.logs.y,SHAPE.logs);
 return out;
};
// On a phone the thumbs cover both lower corners. This finds the biggest and least moved view of the floor that leaves
// everything on it clear of the stick and the buttons. pads are [x, y, radius] on a stage of w by h pixels.
watch.makeRoom=function(s,{w,h,pads,W=1280,H=800,least=.86}){
 const boxes=watch.ground(s).map(f=>f.box),fit=Math.min(w/W,h/H),half=v=>Math.round(v*2)/2;
 const free=(k,x,y)=>boxes.every(([l,t,r,b])=>pads.every(([px,py,pr])=>{const X=Math.max(x+k*l-px,0,px-x-k*r),Y=Math.max(y+k*t-py,0,py-y-k*b);return X*X+Y*Y>=(pr+2)*(pr+2)}));
 for(let part=1;part>=least;part-=.01){
  // The floor may run off an edge as far as its skirting and no further.
  const k=fit*part,mx=(w-W*k)/2,my=(h-H*k)/2,xs=[Math.min(mx,-34*k),Math.max(mx,w-(W-34)*k)],ys=[Math.min(my,-24*k),Math.max(my,h-(H-24)*k)];
  let best=null,cost=Infinity;
  for(let y=ys[0];y<=ys[1]+.1;y+=3)for(let x=xs[0];x<=xs[1]+.1;x+=3){
   const far=Math.abs(x-mx)+Math.abs(y-my);if(far<cost&&free(k,x,y)){cost=far;best={scale:k,x:half(x),y:half(y)}}
  }
  if(free(k,mx,my))best={scale:k,x:mx,y:my};
  if(best)return best;
 }
 return null;
};
// Where every price goes. A sign is always nearer its own plot than any other, and no two ever touch. They stay put while
// people walk about. If they cannot all fit, the plot somebody is nearest to keeps its sign and the others give way.
const signed=new WeakMap();
watch.signs=function(c,g,least=0,room=[154,740],big=1){
 const s=g.horde;if(s.phase!=='build')return [];
 const all=watch.fixtures(g),books=rules.recipes(s).length,logs=all.some(f=>f.kind==='logs'),people=g.ents.filter(e=>e.human&&!e.dead);
 const away=p=>Math.min(1e9,...people.map(e=>Math.hypot(p.x-e.x,p.y-e.y))),rows=[];
 for(const f of all){
  const {p}=f;if(!p||f.under)continue;
  const bell=p===s.bell,wood=f.kind==='logs',q=rules.quote(s,p);if(!q&&!bell&&!wood&&p!==s.oven)continue;
  const text=wood?'3 wood instead':bell?(logs?'Swing to start':books?'Start · Skip for 3 wood':'Swing to start'):!q?'Mabel’s oven':(q.verb==='Repair'?'Fix ':'')+q.name+' · '+q.cost;
  const near=away(p)<78,size=Math.max((near?20:17)*big,least),tall=Math.max(20*big,least);c.font=tall+'px "Lilita One",sans-serif';
  rows.push({id:f.kind+p.x+'/'+p.y,p,f,text,size,near,half:c.measureText(text).width/2+3,h:tall*.54,col:bell||wood?gold:q&&q.cost>s.wood?rose:near?gold:cream});
 }
 let known=signed.get(s);if(!known)signed.set(s,known={});
 // Whoever is nearest only changes hands when somebody is clearly nearer another one.
 const order=rows.slice().sort((a,b)=>away(a.p)-away(b.p)),was=rows.find(r=>r.id===known.first),first=was&&away(was.p)<away(order[0].p)+14?was:order[0];
 const key=[room,least.toFixed(1),...rows.map(r=>r.text+r.f.box.map(Math.round))].join('/');
 if(known.key!==key||known.first!==first?.id&&!known.whole){
  const found=settle(rows,first,all,room);Object.assign(known,{key,...found});
 }
 known.first=first?.id;
 return rows.map((r,i)=>known.spots[i]&&{...r,x:known.spots[i][0],y:known.spots[i][1]}).filter(Boolean);
};
function settle(rows,first,all,room){
 // Under it, over it, then either side, sliding along when a neighbour is in the way.
 const spots=(r,strict)=>{
  const [l,t,b0,b]=r.f.box,{half,h}=r,x=r.p.x,out=[],mine=r.f;
  const along=strict?[0,.3,-.3,.6,-.6,.85,-.85]:[0,.1,-.1,.2,-.2,.3,-.3,.4,-.4,.5,-.5,.6,-.6,.7,-.7,.8,-.8,.9,-.9];
  for(const y of [b+h-5,t-h+2,...(strict?[]:[b+h+3,t-h-6])])for(const dx of along)out.push([x+dx*half,y]);
  for(const dy of [0,.5,-.5])out.push([l-half-3,(t+b)/2+dy*(b-t)],[b0+half+3,(t+b)/2+dy*(b-t)]);
  return out.filter(([a,q])=>{
   if(a-half<46||a+half>1234||q-h<room[0]-14||q+h>room[1]+14)return false;
   if((room[2]||[]).some(([x,y,r])=>Math.hypot(Math.max(a-half-x,0,x-a-half),Math.max(q-h-y,0,y-q-h))<r))return false; // Not under a thumb.
   const at=[a-half,q-h,a+half,q+h],own=apart(at,mine.box),mid=f=>Math.hypot(a-(f.box[0]+f.box[2])/2,q-(f.box[1]+f.box[3])/2);
   for(const f of all){
    if(f===mine)continue;
    const d=apart(at,f.box);
    if(f.p&&(strict&&d<=own+7||mid(f)<=mid(mine)+7)||d<1&&(strict||f.kind==='card'))return false;
   }
   return true;
  });
 };
 const clash=(a,p,b,q)=>Math.abs(p[0]-q[0])<a.half+b.half+5&&Math.abs(p[1]-q[1])<a.h+b.h-1;
 const lists=rows.map(r=>spots(r,true)),got=[];let tries=4000;
 const fill=i=>{
  if(i===rows.length)return true;
  for(const p of lists[i]){if(!--tries)return false;if(got.some((q,j)=>clash(rows[i],p,rows[j],q)))continue;got[i]=p;if(fill(i+1))return true;got.length=i}
  return false;
 };
 if(lists.every(l=>l.length)&&fill(0))return {spots:got,whole:true};
 const out=rows.map(()=>null);
 for(const r of [first,...rows.filter(r=>r!==first)]){
  const i=rows.indexOf(r),free=(list)=>list.find(p=>!out.some((q,j)=>q&&clash(r,p,rows[j],q)));
  out[i]=free(lists[i])||free(spots(r,false))||null;
 }
 return {spots:out,whole:false};
}
// Draw prices after the cast.
watch.paintOffers=function(c,g,least=0,t=g.clock,room,big=1){
 pantry()?.strip(c,g,least,t);
 c.save();for(const r of watch.signs(c,g,least,room,big))label(c,r.x,r.y,r.text,r.col,r.size);c.restore();
};
// Height of the Sunday Roast above the floor, in court pixels.
const LEAP=watch.LEAP;
const lift=b=>b.state==='air'?LEAP.height*4*(1-b.timer/LEAP.air)*(b.timer/LEAP.air):0;
// Gravy and the landing shadow lie on the floor, under every pair of boots.
function pool(c,p,grow){
 const n=18,at=i=>{const a=i/n*Math.PI*2,r=p.r*grow*(.9+.10*Math.sin(a*3+p.seed)+.07*Math.sin(a*5+p.seed*1.7));return [p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.66]};
 c.beginPath();
 for(let i=0;i<=n;i++){
  const [x,y]=at(i),[u,v]=at(i+1);
  if(i)c.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);else c.moveTo((x+u)/2,(y+v)/2);
 }
 c.closePath();
}
// Everything loose about the Roast: steam, slops, a crown of gravy where it
// lands and the stars it sees afterwards. All of it is worked out from the
// boss itself, so a paused, slowed or quiet screen always agrees with it.
let mist=null;
function steam(c,x,y,r,a){
 if(!mist){
  mist=document.createElement('canvas');mist.width=mist.height=64;const m=mist.getContext('2d'),g=m.createRadialGradient(32,32,2,32,32,32);
  g.addColorStop(0,'rgba(255,246,228,.95)');g.addColorStop(.45,'rgba(255,240,220,.5)');g.addColorStop(1,'rgba(255,236,214,0)');m.fillStyle=g;m.fillRect(0,0,64,64);
 }
 c.globalAlpha=a;c.drawImage(mist,x-r,y-r,2*r,2*r);
}
function blob(c,x,y,r,dx,dy){
 const long=Math.min(1.9,1+Math.hypot(dx,dy)/420),a=Math.atan2(dy,dx);
 c.fillStyle='#4a1d0a';c.beginPath();c.ellipse(x,y,r*long+1.6,r/Math.sqrt(long)+1.6,a,0,7);c.fill();
 c.fillStyle='#9c4d1d';c.beginPath();c.ellipse(x,y,r*long,r/Math.sqrt(long),a,0,7);c.fill();
 c.fillStyle='#ffd9a0';c.beginPath();c.arc(x-r*.3,y-r*.35,r*.28,0,7);c.fill();
}
function star(c,x,y,r,turn,col){
 c.beginPath();for(let i=0;i<10;i++){const a=turn+i*Math.PI/5,d=i%2?r*.46:r;c[i?'lineTo':'moveTo'](x+Math.sin(a)*d,y-Math.cos(a)*d)}
 c.closePath();c.fillStyle=col;c.strokeStyle='#4b2216';c.lineWidth=2;c.lineJoin='round';c.stroke();c.fill();
}
function trimmings(c,b,t,front,motion){
 const r=b.r,down=b.stun>0,lain=down?Math.max(0,(b.stunFor||1.7)-b.stun):9,fresh=down&&b.flopped&&motion;
 c.save();
 if(!front){
  // A comic burst, then the plume it leaves in the air on the way down.
  if(fresh&&lain<.16){
   const k=lain/.16;c.globalAlpha=.92*(1-k*k);
   for(const [size,col] of [[1.13,'#f0913a'],[1,'#fff0c8']]){
    c.fillStyle=col;c.beginPath();
    for(let i=0;i<30;i++){const a=i/30*Math.PI*2,d=(i%2?1.5:2.3+.3*Math.sin(i*2.7))*size*r*(.8+.4*k);c[i?'lineTo':'moveTo'](Math.cos(a)*d,-.5*r+Math.sin(a)*d*.72)}
    c.closePath();c.fill();
   }
  }
  if(b.state==='air'&&motion&&b.from&&b.mark){
   const u=1-b.timer/LEAP.air;c.lineCap='round';c.strokeStyle='#ffe3b4';
   for(let i=0;i<7;i++){const x=(i-3)*r*.42,n=(26+(i*37)%40)*Math.min(1,u*3),y=-lift(b)-r*(u<.5?-.2:2.1)-(i*53)%30;
    c.globalAlpha=.34*Math.min(1,u*4);c.lineWidth=2+i%3;c.beginPath();c.moveTo(x,y);c.lineTo(x-(b.mark.x-b.from.x)*.06,y-(u<.5?-n:n));c.stroke();}
  }
 }
 // Gravy goes up in a crown and comes down as rain. Far side first.
 if(fresh&&lain<.78)for(let i=0;i<22;i++){
  const a=i/22*Math.PI*2+.3*Math.sin(i*5.1),away=Math.sin(a)<0;if(away===front)continue;
  const v=150+(i*61)%130,up=250+(i*97)%210,z=up*lain-560*lain*lain;if(z<4)continue;
  const d=r*1.4+v*lain;blob(c,Math.cos(a)*d,Math.sin(a)*d*.6-z,(3.2+(i*7)%4)*(1-.45*lain),Math.cos(a)*v,-(up-1120*lain));
 }
 if(front&&b.state==='air'&&motion&&b.from&&b.mark){
  // The boat slops all the way across the kitchen.
  const u=1-b.timer/LEAP.air;
  for(let i=0;i<8;i++){const born=.10+i*.085,age=(u-born)*LEAP.air;if(age<0||age>.42)continue;
   const z=LEAP.height*4*born*(1-born)+2.7*r+60*age-520*age*age;blob(c,(b.mark.x-b.from.x)*(born-u)+(i%2?1:-1)*(10+i*3),(b.mark.y-b.from.y)*(born-u)-z,3.4+i%3,0,1040*age-60);}
 }
 if(front){
  // Hot from the oven, and out of both ears when it loses its temper.
  const cross=b.state==='tell'?Math.min(1,(1-b.timer/LEAP.wind)*2.4):0,high=lift(b);
  for(let i=0;i<5;i++){
   const u=motion?(t*.42+i*.2)%1:.2+i*.15,s=i%2?1:-1;
   steam(c,s*r*(.30+.16*i)+Math.sin(u*5+i*2)*7,-high-r*(down?.8:1.5)-u*58,8+u*19,.44*Math.sin(Math.PI*u)*(b.state==='air'?.4:1));
  }
  if(cross&&motion)for(let i=0;i<10;i++){const u=(t*2.3+i*.1)%1,s=i%2?1:-1;steam(c,s*r*(.86+u*1.35),-r*1.34-u*24+Math.sin(i*9)*5,6+u*17,.72*cross*(1-u));}
 }
 if(down&&lain>.46&&(b.stun>.36||b.fed))for(let i=0;i<4;i++){
  const a=i*Math.PI/2+(motion?t*4.2:.6);if(Math.sin(a)>0!==front)continue;
  const x=Math.cos(a)*r*1.02,y=-r*1.95+Math.sin(a)*r*.27,k=1+.18*Math.sin(a);c.globalAlpha=1;
  if(i%2)star(c,x,y,9*k,motion?t*3+i:.2*i,'#ffd35c');
  else{c.fillStyle='#38511f';c.beginPath();c.arc(x,y,6.4*k,0,7);c.fill();c.fillStyle='#9cc152';c.beginPath();c.arc(x-.8,y-.9,4.9*k,0,7);c.fill();}
 }
 c.restore();
}
watch.paintFloor=function(c,g,t,least=0,big=1){
 const s=g.horde,b=s.boss;
 root.CKKitchenArt?.floor(c,g,t);
 pantry()?.floor(c,g,t,least,big);
 root.CKFoeActs?.floor(c,g,t);
 for(const p of s.gravy||[]){
  const grow=Math.min(1,(9-p.life)*5+.35),fade=Math.min(1,p.life/1.2);
  c.save();c.globalAlpha=fade*.94;
  pool(c,{...p,y:p.y+4},grow);c.fillStyle='#2c1009';c.fill();
  pool(c,p,grow);const wet=c.createRadialGradient(p.x-p.r*.25,p.y-p.r*.2,4,p.x,p.y,p.r);
  wet.addColorStop(0,'#a75a24');wet.addColorStop(.55,'#7b3a16');wet.addColorStop(1,'#5a260f');c.fillStyle=wet;c.fill();
  c.globalAlpha=fade*.30;pool(c,{...p,x:p.x-p.r*.07,y:p.y-p.r*.08,r:p.r*.78},grow);c.fillStyle='#d98a45';c.fill();c.globalAlpha=fade*.30;pool(c,{...p,x:p.x-p.r*.01,y:p.y+p.r*.02,r:p.r*.76},grow);c.fillStyle='#6b3013';c.fill();
  c.globalAlpha=fade*.5;c.strokeStyle='#ffd59a';c.lineCap='round';c.lineWidth=3.4;
  c.beginPath();c.ellipse(p.x-p.r*.2,p.y-p.r*.13,p.r*.48,p.r*.24,0,3.4,4.7);c.stroke();
  c.lineWidth=2.2;c.beginPath();c.ellipse(p.x+p.r*.22,p.y+p.r*.17,p.r*.3,p.r*.13,0,.2,1.3);c.stroke();
  // Two peas, for honesty.
  for(let i=0;i<3;i++){const a=p.seed+i*2.3,x=p.x+Math.cos(a)*p.r*.5*grow,y=p.y+Math.sin(a)*p.r*.3*grow;
   c.globalAlpha=fade;c.fillStyle='#38511f';c.beginPath();c.arc(x,y+1.5,4.6,0,7);c.fill();c.fillStyle='#8fb04a';c.beginPath();c.arc(x-.6,y-.6,3.9,0,7);c.fill();}
  c.restore();
 }
 root.CKBossActs?.floor(c,g,t);
 if(b?.id==='roast'&&b.mark&&(b.state==='tell'||b.state==='air')){
  const k=b.state==='tell'?.42*(1-b.timer/LEAP.wind):.42+.58*(1-b.timer/LEAP.air),r=LEAP.radius*(.35+.65*k);
  c.save();c.translate(b.mark.x,b.mark.y);c.scale(1,.66);
  const dark=c.createRadialGradient(0,0,0,0,0,r);
  dark.addColorStop(0,'rgba(18,6,16,'+(.35+.5*k)+')');dark.addColorStop(.72,'rgba(24,8,18,'+(.25+.45*k)+')');dark.addColorStop(1,'rgba(24,8,18,0)');
  c.fillStyle=dark;c.beginPath();c.arc(0,0,r,0,7);c.fill();
  c.globalAlpha=.35+.6*k;c.strokeStyle=b.bounced?'#8ff0dd':'#ffb052';c.lineWidth=4;c.setLineDash([17,13]);c.lineDashOffset=-t*46;
  c.beginPath();c.arc(0,0,LEAP.radius,0,7);c.stroke();c.restore();
 }
};
// The best silver, out of the cupboard for once.
function platter(c,b,t,motion){
 const drop=motion?Math.max(0,1-b.age*4.5):0,pop=motion?1+.16*Math.sin(Math.min(1,b.age*3.2)*Math.PI):1;
 c.save();c.globalAlpha=Math.min(1,b.life/.7);shadow(c,b.x,b.y+6,b.r*1.9);c.translate(b.x,b.y+4);
 const w=b.r*1.62,h=w*.56;
 c.fillStyle='#4b4a68';c.beginPath();c.ellipse(0,6,w,h,0,0,7);c.fill();
 const rim=c.createLinearGradient(-w,-h,w,h);
 rim.addColorStop(0,'#fffaf0');rim.addColorStop(.38,'#c3c9dc');rim.addColorStop(.62,'#8e94b2');rim.addColorStop(1,'#f4efe4');
 c.fillStyle=rim;c.beginPath();c.ellipse(0,0,w,h,0,0,7);c.fill();
 c.strokeStyle='#ffffffb0';c.lineWidth=2;c.beginPath();c.ellipse(0,-1,w*.95,h*.94,0,3.3,5.6);c.stroke();
 c.fillStyle='#9ba1bd';c.beginPath();c.ellipse(0,1,w*.8,h*.77,0,0,7);c.fill();
 c.fillStyle='#d9dcea';c.beginPath();c.ellipse(0,3,w*.77,h*.73,0,0,7);c.fill();
 for(let i=0;i<14;i++){
  const a=i/14*Math.PI*2+.2,x=Math.cos(a)*w*.66,y=3+Math.sin(a)*h*.6,pea=i%3;
  c.fillStyle=pea?'#38511f':'#a8641c';c.beginPath();c.arc(x,y+1.6,pea?4.4:7.4,0,7);c.fill();
  c.fillStyle=pea?'#8fb04a':'#f2c25c';c.beginPath();c.arc(x-.8,y-.7,pea?3.7:6.5,0,7);c.fill();
 }
 const size=b.r*1.0*b.size*pop;
 c.translate(0,-.10*b.r-drop*70);
 if(root.CKArmour.has(b)){trimmings(c,b,t,false,motion);c.save();c.translate(0,-.30*b.r);root.CKArmour.draw(c,b,size*.80,false);c.restore();trimmings(c,b,t,true,motion);}
 // It knows when it is done.
 const wave=motion?Math.sin(t*5):.4,x=b.r*(1.62+.06*wave),y=-b.r*2.15;
 c.lineCap='round';c.strokeStyle='#5d3a20';c.lineWidth=5;c.beginPath();c.moveTo(b.r*1.46,-b.r*.52);c.lineTo(x,y);c.stroke();c.strokeStyle='#e0b06a';c.lineWidth=2.4;c.stroke();
 c.fillStyle='#fffaf0';c.strokeStyle='#5d3a20';c.lineWidth=2;c.lineJoin='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+13,y-5*wave-3,x+26,y+3+4*wave);c.quadraticCurveTo(x+22,y+11,x+27,y+20+4*wave);c.quadraticCurveTo(x+13,y+13-5*wave,x-1,y+19);c.closePath();c.fill();c.stroke();
 c.restore();
}
const riders=[];
watch.paintEnemy=function(c,g,b,fallback,motion=true){
 const boss=g.horde.boss===b,high=lift(b),extra=!boss&&g.horde.spice>0&&g.horde.feast!==b?root.CKHenAttacks:null;
 if(g.horde.feast===b){platter(c,b,g.clock,motion);return;}
 // Your own knight is drawn over the crowd. Hens on a helmet have to wait until after that.
 if((extra?.doing(b,'pile','on')||b.chute>.3)&&riders.last!==b){riders.push([b,fallback]);return}
 const size=b.r*(b.r<20?1.34:b.r<30?1.22:1.17),hop=Math.min(1,(b.lift||0)/45+(b.shove?Math.sin(Math.PI*Math.min(1,b.shove.age/.30)):.35*Math.min(1,Math.hypot(b.vx||0,b.vy||0)/155)*Math.abs(Math.sin((b.walk||0)*1.44))));
 c.save();if(b.id==='coop'||b.id==='roast')shadow(c,b.x,b.y,b.r*(1.66-.7*high/LEAP.height));else if(!(b.chute>0))perch(c,b,size,hop);c.translate(b.x,b.y);if(!extra&&(b.chute>0||b.fall<0))c.translate(0,-b.lift);if(extra){c.save();extra.before(c,g,b,motion)}
  if(b.flop&&b.stun>0)c.rotate(-1.25*Math.min(1,b.stun*6)); // Flat on its beak until it finds its feet.
 const odd=b.foe?root.CKFoeActs:null;if(odd){c.save();odd.dress(c,g,b,size,false,motion,!!extra||b.chute>0||b.fall<0)}
 if(b.id==='roast'){
  if(root.CKArmour.has(b)){
   trimmings(c,b,g.clock,false,motion);
   c.save();c.translate(0,-high-.36*b.r);root.CKArmour.draw(c,b,b.r*.87,motion);c.restore();
   trimmings(c,b,g.clock,true,motion);
  }
  else{c.translate(0,-high);if(b.stun>0)c.scale(1,-1);c.scale(b.r/10,b.r/10);fallback({x:0,y:-6,p:b.walk||0,vx:b.vx});}
  c.restore();return;
 }
 root.CKKitchenArt?.silk(c,g,b,size,motion);
 if(b.state==='tell'){
  const wind=Math.min(1,Math.max(0,1-b.timer/1.12));
  if(motion){
   c.save();c.rotate(b.face);
   for(let j=0;j<9;j++){
    const u=(j*.301+g.clock*1.9)%1,side=j%2?1:-1,r=5+u*25;
    const x=-.39*b.r-u*(54+wind*45),y=side*(11+j*1.85+u*17);
    const flour=c.createRadialGradient(x,y,0,x,y,r);
    flour.addColorStop(0,'#ffddab');flour.addColorStop(1,'#ffddab00');
    c.globalAlpha=(1-u)*.62;c.fillStyle=flour;c.fillRect(x-r,y-r,2*r,2*r);
   }
   c.restore();
   c.translate(-Math.cos(b.face)*15*wind,-Math.sin(b.face)*12*wind);
  }
  if(!root.CKArmour.has(b))c.scale(1.04+wind*.13,.93-.26*wind);
 }
 const staged=boss&&root.CKBossActs?.plays(b)?root.CKBossActs:null;
 if(staged){if(high)c.translate(0,-high);staged.trim(c,g,b,false,motion);}
 if(!root.CKArmour.has(b))c.rotate(Math.cos(b.face)*(.22*Math.sin((b.peck||0)*13)-.13*(b.peckWind||0)));
 if(b.id==='coop'){
  const radius=b.r*.62;
  if(root.CKArmour.has(b)){
   c.translate(0,-.72*radius);
   root.CKArmour.draw(c,b,radius,motion);
  }else prop(c,5,0,motion?Math.sin(g.clock*7)*3:0,168);
 }
 else if(root.CKArmour.has(b))root.CKArmour.draw(c,b,staged?size*staged.grow(b):size,true);
 else{c.save();c.scale(b.r/10,b.r/10);fallback({x:0,y:-6,p:b.walk||0,vx:b.vx});c.restore()}
 if(odd){odd.dress(c,g,b,size,true,motion,true);c.restore()}
 staged?.trim(c,g,b,true,motion);
 if(extra){extra.after(c,g,b,motion);c.restore()}
 if(!boss&&b.max>1&&b.hp<b.max)meter(c,-20,-60-(b.lift||0)-(b.foe&&root.CKFoeActs?.tall(b)||0),40,b.hp/b.max,rose);
 c.restore();
 // Round the head, wherever a drooping boss has put it. A small hen's stars go above her, clear of the crowd.
 const at=boss?{x:.95*Math.cos(b.face),y:-1.05+.5*Math.sin(b.face)}:b.flop?{x:-1.2,y:-.9}:{x:0,y:-2.5};
 pantry()?.dress(c,b,g,motion);
 if(b.stun>.12&&b.id!=='coop')root.CKFlockFx?.dizzy(c,b.x+at.x*b.r,b.y+at.y*b.r,b.r*.9,g.clock,Math.min(1,(b.stun-.12)*6),!motion);
};
// When defenders stand shoulder to shoulder the front player's number
// can hide the rear player's health. Keep each colour, seat and guard
// together in a short row above the group, or below it near the ribbon.
watch.coverPlates=function(live,headTop,left,right,ceiling){
 const players=live.filter(e=>e.human&&e.falling<=0);
 if(players.length<2)return null;
 const slots=new Map();
 while(players.length){
  const group=[players.pop()];
  for(const p of group)for(let i=players.length-1;i>=0;i--){
   const other=players[i];
   if(Math.abs(other.x-p.x)<56&&Math.abs(other.y-p.y)<114)group.push(...players.splice(i,1));
  }
  if(group.length===1)continue;
  group.sort((a,b)=>a.x-b.x||a.human-b.human);
  const centre=group.reduce((sum,e)=>sum+e.x,0)/group.length;
  const width=(group.length-1)*57;
  const x=Math.max(left+26,Math.min(right-26-width,centre-width/2));
  const high=Math.min(...group.map(headTop))-14,below=high-47<ceiling;
  const y=below?Math.max(...group.map(e=>e.y))+61:high;
  group.forEach((e,i)=>slots.set(e,{x:x+57*i,y,below}));
 }
 return slots;
};
watch.warning=function(g){
 const s=g.horde,b=s.boss;
 if(!b||b.stun>0)return '';
 if(b.id==='roast')return b.state==='tell'||b.state==='air'?b.bounced?'Boing!':'Time Block or get clear':'';
 const news=root.CKBossActs?.warning(s);if(news)return news;
 if(b.state==='tell')return b.chargeSeat?'P'+b.chargeSeat+' · Dodge the charge':'Dodge the charge';
 if(b.id!=='coop'||b.windTarget==null)return '';
 if(b.windTarget==='oven')return 'Ram aimed at the oven';
 if(typeof b.windTarget==='string'){
  const wall=s.sites.find(p=>p.kind==='wall'&&'wall:'+p.id===b.windTarget);
  return wall?.hp>0?'Ram aimed at '+(watch.K(s).sides?.[wall.id]||(wall.y<s.oven.y?'upper':'lower'))+' wall':'';
 }
 const seat=g.ents.find(e=>e.id===b.windTarget)?.human;
 return seat?'P'+seat+' · Parry or dodge':'Ram winding up';
};
// Mabel's words hang under the ribbon. With her cards out they would be across the top of them, so they go to the foot of the
// floor instead, over any tip that is already there. view turns the court into ribbon units: y0 + k * court.
watch.lane=function(s,{view,big=1}={}){
 const cards=s.phase==='build'?rules.recipes(s).filter(r=>r.w):[],tall=33*big;if(!view||!cards.length)return 82;
 const y=v=>view.y0+view.k*v,roof=y(Math.min(...cards.map(r=>r.y-r.h/2))-30),foot=y(Math.max(...cards.map(r=>r.y+r.h/2))+4);
 if(82+tall<=roof)return 82;
 let at=Math.min(view.high-8,y(752))-tall;
 for(const [top,bottom] of view.bars||[])if(at<bottom+6&&at+tall>top-6)at=top-6-tall;
 return Math.max(foot,at);
};
// How far down the words at the top come, for anything that has to keep out from under them.
watch.wordsFoot=118;
watch.hud=function(c,g,{taps,view,big=1}={}){
 const s=g.horde,w=rules.now(s),build=s.phase==='build';
 const {band,board}=root.CKMatchRibbon,jobs=[];
 const offer=build&&rules.recipes(s).length;
 const callLesson=build&&['coop','mother'].includes(w.boss?.id);
 const candidate=!build&&!s.boss&&g.ents.find(e=>e.human&&rules.stokeTarget(s,e));
 // Keep the counter window clear of player names in a crowded melee.
 const counter=s.boss?.stun>0;
 const warning=watch.warning(g);
 const action=counter?'Strike now · '+(Math.ceil(s.boss.stun*10)/10).toFixed(1)+'s':
  warning|| (offer?'Pick a dish':callLesson?'On the call, bash the boss':build?'Build or repair':s.boss?s.boss.id==='roast'?'Too crispy! Wait for the flop':root.CKBossActs?.hint(s.boss)||'Protect the oven':candidate?'Stoke a defence':s.fallen?'Take a bow':'Keep the flock out');
 // Large text fills the ribbon as far as each space allows, and never comes out smaller than Normal.
 const fit=(t,px,w)=>{if(big===1)return px;c.font=px*big+'px "Lilita One",sans-serif';return Math.max(px,px*big*Math.min(1,w/(c.measureText(t).width||1)))};
 const centre=(x,y,t,px,w,tint=cream)=>jobs.push([root.CKMatchRibbon.words,t,x,big===1?y:y===25?24:53,+fit(t,px,w).toFixed(1),tint,'center',w]);
 const gauge=(...a)=>jobs.push([meter,...a]);
 centre(186,25,s.night?'Long Night   /   Wave '+s.wave+(s.best>rules.LAST?'   ·   Best '+s.best:''):(s.spice?rules.spice(s).name:'Oven')+' Watch   /   Wave '+s.wave+' of '+rules.LAST,23,322,gold);
 centre(186,51,action,19,322,counter?gold:cream);
 centre(485,25,'Oven   '+s.oven.hp+' / '+s.oven.max,21,196);
 gauge(394,47,182,s.oven.hp/s.oven.max,s.oven.hp<12?rose:gold);
 if(s.boss&&!build){
  centre(728,25,s.boss.name,23,248);
  if(root.CKBossActs?.plays(s.boss))jobs.push([root.CKBossActs.bar,614,47,228,s.boss.hp/s.boss.max,s.boss.stage||1,s.boss.reel>0]);
  else gauge(614,47,228,s.boss.hp/s.boss.max,rose);
 }else if(build){
  centre(728,25,offer?taps?'Tap a card':'Swing at a card':w.boss?'Next up    '+w.boss.name:rules.MOODS[rules.mood(s)]?.name||'Ring the bell',20,250);
  centre(728,51,offer?'Or take 3 wood':callLesson?'Block + Swing delays hens':'Swing at a plot to build',17,250,gold);
 }else{
  const rescue=!candidate&&s.hens.length>1&&s.hens.some(b=>watch.atOven(s,b));
  const runner=!candidate&&!rescue&&s.hens.find(b=>b.bundle);
  const dry=s.kindling==='dry'&&s.sites.some(p=>p.hp>0&&p.stoked!==s.wave);
  const who=candidate&&g.ents.filter(e=>e.human).length>1?'P'+candidate.human+'   ':'';
  // Wood first, both ways round. Attack tips only fill the gaps, and only the first few times.
  const trouble=candidate||runner||dry?null:root.CKHenAttacks?.advice(g),pair=g.ents.filter(e=>e.human).length>1;
  const title=s.fallen&&!candidate?'Well bonked':trouble?(pair?'P'+trouble[2]+'   ':'')+trouble[0]:candidate||rescue?who+'Block + Swing':runner?'Hit the wood runner':dry?'Dry wood ready':'Watch the beak';
  const tip=s.fallen&&!candidate?'Off it goes':trouble?trouble[1]:candidate?(dry?'1 wood · +1 charge':'Stoke for 1 wood'):rescue?'Bash hens into each other':
   runner?watch.K(s).gates[runner.lane].name.replace(/^./,q=>q.toUpperCase())+' gate · 1 wood early':dry?'Next stoke +1 charge':'Block as it lifts';
  centre(728,25,title,20,243,gold);
  centre(728,51,tip,18,243);
 }
 const hens=s.pending+s.hens.length+(s.brood?.left||0);
 centre(1008,25,build?Math.ceil(s.time)+'s to prepare':hens===1?'1 hen':!hens&&s.boss?'Boss only':hens+' hens',22,227);
 const canCover=warning&&s.boss.id!=='roast'&&!s.boss.move&&!s.boss.rollers?.length&&(typeof s.boss.windTarget==='string'||g.ents.filter(e=>e.human&&!e.dead).length>1);
 centre(1008,51,canCover?'Time Block to cover':s.wood+' wood',canCover?18:20,227,gold);
 c.save();board(c,'watch',jobs,band);if(root.CKBossActs){c.save();c.translate(640,226);c.scale(big,big);c.translate(-640,-226);root.CKBossActs.card(c,g);c.restore()}
 if(s.show>0){
  c.font=19*big+'px "Lilita One",sans-serif';
  const width=watch.words=Math.min(1230,c.measureText(s.message).width+34*big),at=watch.lane(s,{view,big}); // How wide they are, so a life bar can keep out from under them.
  watch.wordsFoot=at===82?85+33*big:0;
  c.globalAlpha=Math.min(1,s.show*4);plaque(c,640-width/2,at,width,33*big);label(c,640,at+17*big,s.message,gold,19*big);
 }
 c.restore();
};
watch.paintShots=function(c,g,motion=true){
 for(const [b,fallback] of riders.splice(0)){riders.last=b;watch.paintEnemy(c,g,b,fallback,motion);riders.last=null}
 root.CKKitchenArt?.over(c,g,motion);root.CKHenAttacks?.air(c,g,motion);root.CKBossActs?.above(c,g,motion);root.CKFoeActs?.above(c,g,motion);
 pantry()?.air(c,g,motion);
 for(const b of g.horde.shots){
  let x=b.x,y=b.y;
  const launch=watch.mechanism(b);
  if(launch&&motion){
   // Project the fired barrel from Blender's trunnion. Ease the visible
   // bun onto the unchanged simulation trajectory over the first 160 ms.
   const a=facing(launch.angle)*step;
   const turn=Math.atan2(-Math.sin(a)/pitch,Math.cos(a));
   const u=Math.max(0,1-(1.7-b.life)/.16);
   x+=(launch.x+45*Math.cos(turn)-x)*u*u;
   y+=(launch.y-39-45*pitch*Math.sin(turn)-y)*u*u;
  }
  y-=root.CKKitchenArt?.climb(g,b)||0;
  if(!model(c,b.hot?57:56,x,y+(b.hot?14:10),b.hot?85:59))
   root.CKTournamentArt.piece(c,7,x,y,b.hot?54:34,motion?g.clock*6:0);
 }
};
})(globalThis);
