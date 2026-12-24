// Tells you what your own big swings did in the great battles. It compares one picture
// of the field with the next, exactly as the news does, so practice and online play go
// through the same code, nothing new is sent and it can never change a score.
//   reader   works out what you landed, missed or took
//   stage    decides what to show, and for how long
//   painter  draws it
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKFrontHits=api;})(globalThis,()=>{
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const SHOVE={reach:110,arc:.8,hurt:12},BLAST=120,FUSE=.72,FAST={arrow:680,bomb:300};
 const POWER=35,PLAIN=16,BOOM=33;

 /* ---------- what happened ---------- */
 // big: worth a word. how: light, stab, finish, heavy, bash, shove, arrow, power, bomb.
 function reader(Core){
  const C=Core.combat,EDGE=C.edge;
  let was=null,last=0,count=0,swing=null,shots=new Map(),bombs=new Map();
  const reset=s=>{was=s||null;swing=null;shots.clear();bombs.clear();last=0;for(const list of [s?.effects,s?.projectiles])for(const e of list||[])last=Math.max(last,e.id);};
  const fan=p=>{
   const a=p.attack,spec=Core.swings[a.kind];if(!spec)return null;
   const full=a.kind==='heavy'&&a.releaseCharge>=C.fullDraw,end=(spec.dur-EDGE)/spec.dur;
   return {kind:a.kind,spec,full,reach:C.reach*spec.reachM*(full?C.reachBonus:1),start:a.angle+spec.a0,arc:spec.arc,
    swept:C.sweep(spec,Math.min(a.progress,end)),begun:a.progress>EDGE/spec.dur-1e-6,over:a.progress>=end-1e-6,close:a.kind==='bash'||a.kind==='stab'?0:36};
  };
  const worth=(s,q,n)=>n*(Core.escorted(s,q)?.75:1);
  // What a single blow takes, bare or through a shield. In a crush two people often hit one knight between
  // two pictures, so a loss is only called yours if your own amount fits into it. 32 is two arrows, not a power shot.
  const SHUT=.3,each=[SHOVE.hurt,POWER,PLAIN,BOOM],AMOUNTS=[...each,...each.map(n=>n*SHUT),...Object.values(Core.roles).flatMap(r=>[r.damage,r.damage*1.8])];
  const fits=(n,due,most=24)=>{const rest=n-due;return rest>-.3&&(rest<.3||rest>most||AMOUNTS.some(k=>Math.abs(rest-k)<.3));};
  // One target of one blow. took is what came off his bar.
  const target=(q,o,took,ko,extra)=>({id:q.id,x:o.x,y:o.y,took:Math.round(took),hp:q.alive?q.hp:0,from:o.hp,maxHp:q.maxHp,ko,...extra});

  function read(s,me,by){
   if(!s||!me)return [];
   const gap=was?s.elapsed-was.elapsed:0,old=was?.players.find(p=>p.id===me.id);
   if(s===was||was&&gap===0&&s.mode===was.mode&&old)return [];
   if(!was||!old||gap<0||gap>1.2||s.mode!==was.mode||was.players.length!==s.players.length){reset(s);return [];}
   const out=[],mine=me.team,fresh=[],news=s.projectiles.filter(b=>b.id>last),slack=clamp((gap-1/60)*220,0,16);
   for(const e of s.effects)if(e.id>last)fresh.push(e);
   let twos=null;const pairs=()=>{if(!twos){twos=[];for(let i=0;i<s.players.length;i++){const q=s.players[i],o=was.players[i];if(q.team!==mine&&o.id===q.id&&o.alive)twos.push([q,o]);}}return twos;};
   const fell=(q,o)=>!q.alive||q.deaths>o.deaths,lost=(q,o)=>Math.max(0,o.hp-(fell(q,o)?0:q.hp));
   const mark=(q,o,kinds)=>fresh.some(e=>e.team===mine&&kinds.includes(e.kind)&&(e.x===q.x&&e.y===q.y||Math.min(far(e,q),far(e,o))<6+slack*2));
   const near=(kind,team,at,r)=>fresh.find(e=>e.kind===kind&&e.team===team&&far(e,at)<r);
   const holds=id=>s.mode==='ctf'&&was.flags.some(f=>f.carrier===id&&f.team===mine);
   // A Support or the bell can mend him in the same moment.
   const eased=q=>near('heal',q.team,q,190+slack)?32:s.bell&&s.bell.owner!==was.bell?.owner&&s.bell.owner===q.team?18:0;
   // Was some of what he lost yours? A knight on his last legs loses less than your blow is worth.
   const yours=(q,o,due)=>{
    const n=lost(q,o);if(fell(q,o))return n>0&&me.kills>old.kills;
    return fits(n,due)||holds(q.id)&&n>=due*.75-.3||eased(q)>0&&fits(o.hp-q.hp+eased(q),due);
   },shutOut=(q,o,due)=>!fell(q,o)&&(o.guarding||q.guarding)&&!yours(q,o,due)&&fits(lost(q,o),due*SHUT,1e9);
   // Something hit him in your moment, but it cannot be told apart from a friend's blow. Better to say nothing than to guess.
   const muddle=(q,o)=>lost(q,o)>0||q.stun>Math.max(0,o.stun-gap)+.004||mark(q,o,['hit','finish','riposte']);
   const extra=(q,o)=>({carrier:holds(q.id),guard:!!near('guardBreak',q.team,q,34+slack*2)||(q.guardLock||0)>(o.guardLock||0)+.3});

   const turned=()=>me.stun>old.stun+.2&&fresh.find(e=>e.kind==='parry'&&e.team!==mine&&far(e,me)<110+slack);

   /* your sword and shield */
   const a=me.attack;
   if(a&&a.kind!=='arrow'){
    if(!swing||a.kind!==swing.kind||a.progress<swing.progress-1e-6)swing={key:'s'+ ++count,kind:a.kind,progress:0,hit:new Set(),done:false,near:null,dodge:null,safe:null,muddled:false};
    const f=fan(me);swing.progress=a.progress;swing.fan=f;if(a.finish===1)swing.third=true;
    if(f&&f.begun&&!swing.done){strike(f);if(f.over&&!swing.done)close(f);}
   }else if(swing){
    // Your swing was cut short. A parry turns it back on you, and any other stun says so itself.
    // Online, one that landed and was cut short between two pictures still counts.
    const f=swing.fan,spot=turned();
    if(f&&!swing.done&&(spot||gap>.03))strike({...f,swept:C.sweep(f.spec,Math.min(swing.progress+gap/f.spec.dur,(f.spec.dur-EDGE)/f.spec.dur))},true);
    if(!swing.done&&spot)out.push({type:'parry',how:swing.kind,key:swing.key,x:spot.x,y:spot.y});
    else if(!swing.done&&!swing.hit.size&&!(me.stun>0)&&me.alive&&f)close(f);
    swing=null;
   }
   function strike(f,strict){
     const landed=[],resting=!a||a.phase==='recovery',due=Core.roles[me.role].damage*(f.kind==='heavy'?1.8:1);let shut=null;
     for(const [q,o] of pairs()){
      const dx=o.x-me.x,dy=o.y-me.y,d=Math.min(Math.hypot(dx,dy),far(q,me));
      if(d>190||swing.hit.has(q.id))continue;
      if(!swing.near||d<swing.near.d)swing.near={d,x:q.x,y:q.y};
      const took=lost(q,o),stunned=f.kind==='bash'&&q.stun<=.2201&&q.stun>.215-gap&&Math.abs(q.stun-o.stun+gap)>.004;
      // A big one may have knocked him out of reach before the next picture of him.
      const touch=C.contact(q.x-me.x,q.y-me.y,15+slack,f.reach,f.start,f.swept,f.close)||(stunned||f.kind==='heavy'||fell(q,o))&&C.contact(dx,dy,15+slack,f.reach,f.start,f.swept,f.close);
      if(!touch)continue;
      const stopped=near('block',q.team,q,24+slack*2);
      if(stopped&&resting&&f.kind!=='heavy'&&f.kind!=='bash'){shut=q;swing.hit.add(q.id);continue;}
      if(f.spec.dmg?yours(q,o,due)&&(!(strict||shut)||mark(q,o,['hit','finish','riposte'])):stunned){
       const most=worth(s,q,due);
       swing.hit.add(q.id);landed.push(target(q,o,f.kind==='bash'?0:Math.min(took||most,most),fell(q,o),{...extra(q,o),counter:mark(q,o,['riposte'])}));
      }else if(q.protection>0)swing.safe=q;
      else if(q.dashing)swing.dodge=q;
      else if(muddle(q,o))swing.muddled=true;
     }
     if(shut){swing.done=true;out.push({type:'block',how:f.kind,key:swing.key,x:shut.x,y:shut.y});}
     const wall=s.mode==='siege'&&f.spec.dmg&&!swing.hit.has('wall')&&fort(s,me,k=>C.contact(k.x-me.x,k.y-me.y,k.radius+15,f.reach,f.start,f.swept,f.close?k.radius+36:0));
     if(wall){swing.hit.add('wall');out.push({...wall,how:f.kind,key:swing.key,big:f.kind==='heavy',full:f.full});}
     if(landed.length)out.push({type:'land',how:f.kind==='light'&&swing.third?'finish':f.kind,key:swing.key,big:f.kind==='heavy'||f.kind==='bash',full:f.full,x:me.x,y:me.y,targets:landed});
   }
   function close(f){
    swing.done=true;if(swing.hit.size||swing.muddled||f.kind!=='heavy'&&f.kind!=='bash')return;
    const q=swing.safe||swing.dodge,mid=f.start+f.arc/2;
    if(q)out.push({type:swing.safe?'safe':'dodge',how:f.kind,key:swing.key,x:q.x,y:q.y});
    else out.push({type:'miss',how:f.kind,key:swing.key,x:me.x+Math.cos(mid)*f.reach,y:me.y+Math.sin(mid)*f.reach,close:!!swing.near});
   }

   /* a Vanguard's bash, and anything you threw or shot */
   const used=me.abilityCooldown>old.abilityCooldown+.5;
   if(used&&me.role==='vanguard'){
    const hit=[];let close=false,muddled=false;
    for(const [q,o] of pairs()){
     const d=Math.min(far(q,me),far(o,me));if(d<190)close=true;
     if(d>SHOVE.reach+slack)continue;
     const took=lost(q,o),turn=Math.atan2(o.y-me.y,o.x-me.x)-me.angle,off=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)));
     if(off>SHOVE.arc+.12+slack/60)continue;
     if(!(fell(q,o)||q.stun>.5-gap)||!yours(q,o,SHOVE.hurt)&&!shutOut(q,o,SHOVE.hurt))muddled||=muddle(q,o);
     else hit.push(target(q,o,Math.min(took,worth(s,q,SHOVE.hurt)),fell(q,o),extra(q,o)));
    }
    const spot=!hit.length&&turned();
    if(spot)out.push({type:'parry',how:'shove',key:'a'+ ++count,x:spot.x,y:spot.y});
    else if(hit.length)out.push({type:'land',how:'shove',key:'a'+ ++count,big:true,x:me.x,y:me.y,targets:hit});
    else if(!muddled)out.push({type:'miss',how:'shove',key:'a'+ ++count,x:me.x+Math.cos(me.angle)*60,y:me.y+Math.sin(me.angle)*60,close});
   }
   const shotAt=b=>{const dx=b.x-me.x,dy=b.y-me.y,cos=Math.cos(b.angle),sin=Math.sin(b.angle),turn=b.angle-me.angle;return {along:dx*cos+dy*sin,off:Math.abs(dx*sin-dy*cos),turn:Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))};};
   function claim(kind,how){
    let best=null,score=1e9;
    for(const b of news){
     if(b.team!==mine||b.kind!==kind||shots.has(b.id))continue;
     const g=shotAt(b);if(g.along<4||g.along>46+FAST[kind]*gap*1.3||g.off>5+slack||g.turn>(gap>.03?.8:.05))continue;
     const n=g.off+g.turn*40;if(n<score){score=n;best=b;}
    }
    // Loosed into somebody's face, it is spent before the first picture of it. It still went where you aimed.
    if(!best&&kind==='arrow')best={id:-(++count),x:me.x,y:me.y,angle:me.angle};
    if(best)shots.set(best.id,{how,x:best.x,y:best.y,angle:best.angle,born:s.elapsed,hit:new Set(),patch:kind==='bomb'&&s.mode==='siege'&&s.castles.some(k=>k.team===mine&&far(k,me)<240)});
   }
   if(used&&me.role==='ranger')claim('arrow','power');
   if(used&&me.role==='engineer')claim('bomb','bomb');
   if(a?.kind==='arrow'&&a.phase!=='windup'&&!(old.attack?.kind==='arrow'&&old.attack.phase!=='windup'&&a.progress>=old.attack.progress))claim('arrow','arrow');
   const flying=new Map();if(shots.size||bombs.size||news.length)for(const b of s.projectiles)if(shots.has(b.id)||bombs.has(b.id)||b.kind==='bomb'&&b.id>last)flying.set(b.id,b);
   for(const [id,k] of shots){
    const b=flying.get(id),gone=!b;
    if(b&&b.team!==mine){shots.delete(id);out.push({type:'sent',how:k.how,key:'p'+id,big:k.how!=='arrow',x:b.x,y:b.y});if(b.kind==='bomb')bombs.set(id,{born:k.born});continue;}
    const speed=k.how==='bomb'?FAST.bomb:FAST.arrow,end=b||{x:k.x+Math.cos(k.angle)*speed*gap,y:k.y+Math.sin(k.angle)*speed*gap};
    if(k.how==='bomb'){
     if(b){Object.assign(k,{x:b.x,y:b.y,angle:b.angle});continue;}
     shots.delete(id);
     const bang=fresh.filter(e=>e.kind==='blast'&&e.team===mine).sort((p,q)=>far(p,end)-far(q,end))[0]||end,hit=[];let muddled=false;
     for(const [q,o] of pairs()){
      if(Math.min(far(q,bang),far(o,bang))>BLAST+slack)continue;
      const shut=shutOut(q,o,BOOM);if(!shut&&!yours(q,o,BOOM)){muddled||=muddle(q,o);continue;}
      hit.push(target(q,o,Math.min(lost(q,o)||BOOM,worth(s,q,BOOM)*(shut?SHUT:1)),fell(q,o),{...extra(q,o),shut}));
     }
     const wall=fort(s,me,c=>far(c,bang)<c.radius+90);
     if(wall)out.push({...wall,how:'bomb',key:'p'+id,big:true});
     if(hit.length)out.push({type:hit.every(t=>t.shut)?'block':'land',how:'bomb',key:'p'+id,big:true,x:bang.x,y:bang.y,targets:hit});
     else if(!wall&&!k.patch&&!muddled)out.push({type:'miss',how:'bomb',key:'p'+id,x:bang.x,y:bang.y,close:true});
     continue;
    }
    const dx=end.x-k.x,dy=end.y-k.y,long=Math.hypot(dx,dy)||1,hit=[],on=[];
    for(const [q,o] of pairs()){
     if(k.hit.has(q.id))continue;
     const u=clamp(((o.x-k.x)*dx+(o.y-k.y)*dy)/(long*long),0,1),d=Math.min(Math.hypot(o.x-k.x-dx*u,o.y-k.y-dy*u),Math.hypot(q.x-k.x-dx*u,q.y-k.y-dy*u));
     if(d>=25+slack||!gone&&k.how!=='power'||!mark(q,o,['hit']))continue;
     // A friend's arrow can land beside yours. Yours takes a known amount, less through a shield.
     const due=k.how==='power'?POWER:PLAIN,shut=shutOut(q,o,due);if(shut||yours(q,o,due))on.push({q,o,u,due,shut});else k.muddled=true;
    }
    on.sort((p,q)=>p.u-q.u);
    for(const {q,o,due,shut} of on.slice(0,k.how==='power'?2-k.hit.size:1)){
     k.hit.add(q.id);hit.push(target(q,o,Math.min(lost(q,o)||due,worth(s,q,due)*(shut?SHUT:1)),fell(q,o),{...extra(q,o),shut}));
    }
    if(hit.length)out.push({type:hit.every(t=>t.shut)?'block':'land',how:k.how,key:'p'+id,big:k.how==='power',x:k.x,y:k.y,targets:hit});
    if(b)Object.assign(k,{x:b.x,y:b.y,angle:b.angle});
    else{
     shots.delete(id);const wall=!k.hit.size&&fort(s,me,c=>far(c,end)<c.radius+24);
     if(wall)out.push({...wall,how:k.how,key:'p'+id,big:k.how==='power'});
     else if(!k.hit.size&&!k.muddled&&k.how==='power')out.push({type:'miss',how:'power',key:'p'+id,x:end.x,y:end.y,close:true});
    }
   }
   // Your shield sent one back, so from now on it is yours.
   if(me.guarding||old.guarding||a?.kind==='bash')for(const b of s.projectiles)if(b.team===mine&&b.id<=last&&!shots.has(b.id)){
    const o=was.projectiles.find(p=>p.id===b.id);
    if(o&&o.team!==mine&&far(b,me)<100+FAST.arrow*gap&&(me.guarding||old.guarding||a?.kind==='bash')&&(near('volley',mine,me,110)||near('parry',mine,me,60)))
     shots.set(b.id,{how:b.kind==='bomb'?'bomb':'arrow',x:b.x,y:b.y,angle:b.angle,born:s.elapsed,hit:new Set()});
   }

   /* knockouts: the host counts them, so its number has the last word */
   const kos=out.filter(m=>m.type==='land').flatMap(m=>m.targets.filter(t=>t.ko).map(t=>[m,t])),kills=Math.max(0,me.kills-old.kills);
   if(kos.length>kills){
    const sure=x=>by?.(x[1].id)===me.id?0:1;
    // Not your knockout. Unless he lost more than your blow is worth, he was already down when it came.
    for(const [m,t] of kos.sort((x,y)=>sure(x)-sure(y)).slice(kills))m.targets=m.targets.filter(x=>x!==t);
    for(let i=out.length;i--;)if(out[i].type==='land'&&!out[i].targets.length)out.splice(i,1);
   }else for(let n=kos.length;n<kills;n++){
    const spare=pairs().filter(([q,o])=>fell(q,o)&&!kos.some(([,t])=>t.id===q.id)),told=spare.find(([q])=>by?.(q.id)===me.id)||spare.sort((p,q)=>far(p[1],me)-far(q[1],me))[0];
    if(!told)break;
    const t=target(told[0],told[1],lost(...told),true,extra(...told)),m={type:'land',how:'other',key:'k'+ ++count,x:me.x,y:me.y,targets:[t]};out.push(m);kos.push([m,t]);
   }

   const took=old.alive?Math.max(0,old.hp-(me.alive?me.hp:0)):0;
   if(old.alive&&(took>0||me.stun>old.stun+.15)){const h=hurt(took);if(h)out.push(h);}
   function hurt(took){
    const shut=n=>old.guarding&&took<n*.5&&took>0,say=(how,p,angle)=>({type:'hurt',how,key:'h'+ ++count,big:true,x:me.x,y:me.y,at:{x:p.x,y:p.y},angle:angle??Math.atan2(p.y-me.y,p.x-me.x),took:Math.round(took),ko:!me.alive,shut:false});
    // The same test the other way round: a big blow takes a known amount, and small ones added up do not count.
    const owed=n=>!me.alive&&took>=n*.7||fits(took,worth(s,me,n));
    const foe=k=>k!==mine&&k!==null,bang=fresh.find(e=>e.kind==='blast'&&foe(e.team)&&far(e,old)<BLAST+8+slack);
    if(bang&&(owed(BOOM)||old.guarding&&fits(took,BOOM*SHUT))){const h=say('bomb',bang);h.shut=shut(BOOM*.75);return h;}
    let near=null;
    for(const [q,o] of pairs()){
     const d=Math.min(far(q,me),far(o,old));if(d>SHOVE.reach+30)continue;
     const lent=q.attack&&(q.attack.kind==='heavy'||q.attack.kind==='bash')?q:o.attack&&(o.attack.kind==='heavy'||o.attack.kind==='bash')?o:null;
     if(lent&&(lent.attack.kind==='bash'?me.stun>old.stun+.15:owed(Core.roles[lent.role].damage*1.8))){
      // His blade has to have reached you in this very moment, or it was somebody else's cut.
      const f=fan(lent),b=o.attack&&lent===q&&o.attack.kind===lent.attack.kind&&o.attack.progress<lent.attack.progress?fan(o):null;
      const reaches=(k,by,me,room)=>k.begun&&C.contact(me.x-by.x,me.y-by.y,15+room,k.reach,k.start,k===f&&lent===o?k.arc:k.swept,k.close);
      if(f&&reaches(f,q,me,slack)&&!(b&&reaches(b,o,old,0))&&(!near||d<near.d))near={d,q,how:f.kind};
     }
     if(q.role==='vanguard'&&q.abilityCooldown>o.abilityCooldown+.5&&me.stun>.5-gap-.05&&d<SHOVE.reach+slack&&(!near||d<near.d))near={d,q,how:'shove'};
    }
    if(near)return say(near.how,near.q);
    if(!owed(POWER))return null;
    for(const b of was.projectiles){
     if(b.kind!=='arrow'||b.team===mine)continue;
     const c=Math.cos(b.angle),d=Math.sin(b.angle),along=(old.x-b.x)*c+(old.y-b.y)*d,off=Math.abs((old.x-b.x)*d-(old.y-b.y)*c);
     if(along>-26&&along<FAST.arrow*gap+30&&off<26+slack)return say('power',{x:me.x-c*150,y:me.y-d*150},Math.atan2(-d,-c));
    }
    return null;
   }

   // Somebody's blow stopped your big one before it came out. Letting go early or raising a shield is your own doing.
   // A stun is over in a tenth of a second and a slow PC can blink through it, so a lost heart counts as well.
   const winding=old.charge>.1&&me.charge<old.charge||old.attack?.kind==='heavy'&&old.attack.phase==='windup';
   if(winding&&old.alive&&!a&&(me.stun>0||old.stun>0||me.hp<old.hp))out.push({type:'putoff',how:'heavy',key:'o'+ ++count,x:me.x,y:me.y,id:me.id});

   /* enemy bombs in the air. The fuse is not sent, so time each from when it appeared */
   for(const b of flying.values())if(b.kind==='bomb'&&b.team!==mine&&!bombs.has(b.id))bombs.set(b.id,{born:s.elapsed});
   for(const [id,k] of bombs){const b=flying.get(id);if(!b||b.team===mine)bombs.delete(id);else Object.assign(k,{x:b.x,y:b.y,angle:b.angle,z:b.z});}
   for(const list of [fresh,news])for(const e of list)last=Math.max(last,e.id);
   was=s;return out;
  }
  // The host adds what you knocked off a keep to your score, so your score says it was you.
  function fort(s,me,touches){
   if(s.mode!=='siege')return null;
   const old=was.players.find(p=>p.id===me.id),i=s.castles.findIndex(k=>k.team!==me.team),k=s.castles[i];
   const took=was.castles[i].hp-k.hp,got=me.score-old.score;
   return k&&took>0&&got>0&&touches(k)?{type:'wall',x:k.x,y:k.y,took:Math.min(Math.round(took),got),castle:k}:null;
  }
  // Big things about to happen to you: a rival drawing back, a rival heavy, a bomb coming down.
  // One that cannot reach you is somebody else's fight, and stays quiet.
  function threats(s,me){
   const list=[];if(!s||!me?.alive)return list;
   const meant=(q,angle,room)=>{const dx=me.x-q.x,dy=me.y-q.y,off=Math.atan2(dy,dx)-angle;return Math.hypot(dx,dy)<room&&(Math.hypot(dx,dy)<36||Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<1.75);};
   for(const q of s.players){
    if(!q.alive||q.team===me.team||Math.abs(q.x-me.x)>160||Math.abs(q.y-me.y)>160)continue;
    if(q.charge>0&&!q.attack){const reach=C.reach*Core.swings.heavy.reachM*(q.charge>=C.fullDraw?C.reachBonus:1);if(meant(q,q.angle,reach+75))list.push({kind:'charge',id:q.id,angle:q.angle,reach,charge:Math.min(1,q.charge/C.fullDraw)});}
    else if(q.attack?.kind==='heavy'){const f=fan(q);if(!f.over&&meant(q,q.attack.angle,f.reach+45))list.push({kind:'heavy',id:q.id,angle:q.attack.angle,reach:f.reach,swept:f.swept});}
   }
   for(const [id,k] of bombs){
    if(k.x===undefined)continue;
    const left=clamp(FUSE-(s.elapsed-k.born),0,FUSE),go=k.z===undefined?FAST.bomb*left:0,x=k.x+Math.cos(k.angle)*go,y=k.y+Math.sin(k.angle)*go;
    if(Math.hypot(x-me.x,y-me.y)<BLAST+60)list.push({kind:'bomb',id,x,y,left:left/FUSE,near:Math.hypot(x-me.x,y-me.y)<BLAST+16});
   }
   return list;
  }
  return {read,threats,reset,fan,get swing(){return swing;}};
 }

 /* ---------- what to show ---------- */
 // Gold and silly means it landed. Pale and plain means it did not. Red means it was you.
 const WORDS={
  heavy:['THWACK!','WALLOP!','DONK!','KERTHUMP!'],full:['KERSPLODGE!','TOTAL WALLOP!','PUDDINGED!'],
  bash:['BOINK!','BUDGE UP!','OOMPH!'],shove:['BOSH!','BUDGE UP!','SHOVED!'],
  power:['SKEWERED!','KEBABBED!','THUNK!'],bomb:['KABLOOEY!','SPLODGED!','GRAVY EVERYWHERE!'],
  guard:['SHIELD SMASHED!'],flag:['DROP IT!'],dropped:['BUTTERFINGERS!'],wall:['MIND THE PLASTER!','CRUMBLED!','THAT WAS LISTED!'],
  ko:['BONKED!','SPLAT!','WALLOPED!','CUSTARDED!','SAT DOWN!','FLATTENED!'],
  miss:['MISSED!','SWISH!','THIN AIR!'],empty:['NOBODY HOME!'],dodge:['DODGED!'],block:['BLOCKED!'],parry:['PARRIED!'],sent:['RETURN TO SENDER!'],safe:['JUST ARRIVED!'],putoff:['PUT OFF!'],
  byHeavy:['BIG SWING!'],byPower:['POWER SHOT!'],byBomb:['BOMB!'],byBash:['SHIELD BASH!'],byShove:['BASHED!']
 };
 // hold: how long the picture stops. kick: how far the view jumps. push, hop: how far he is thrown, only to look at.
 const FEEL={
  light:{push:5,hop:0,burst:11,sound:[['hit',.85]]},stab:{push:6,hop:0,burst:12,sound:[['hit',.9]]},finish:{push:0,hop:6,burst:17,kick:3,sound:[['finish',.9]]},
  heavy:{hold:.07,kick:8,push:20,hop:30,burst:31,size:38,sound:[['finish',1],['hit',.7]]},full:{hold:.1,kick:12,push:28,hop:48,burst:44,size:44,pop:true,sound:[['finish',1],['bash',1],['hit',.7]]},
  bash:{hold:.05,kick:6,push:0,hop:8,burst:21,size:32,sound:[['bash',1],['block',.4]]},shove:{hold:.06,kick:7,push:12,hop:20,burst:24,size:34,sound:[['bash',1],['hit',.7]]},
  arrow:{push:5,hop:0,burst:11,sound:[['hit',.8]]},power:{hold:.05,kick:5,push:17,hop:18,burst:23,size:34,sound:[['skewer',1],['finish',.7]]},
  bomb:{hold:.07,kick:10,push:25,hop:38,pop:true,burst:20,size:38,sound:[['blast',1],['hit',.7]]},other:{push:6,hop:4,burst:16,sound:[]}
 };
 const LAST={ko:1.05,land:.9,pale:.85,steel:.85,red:.95};
 function stage(ko=WORDS.ko){
  const turn={};let hold=0,rested=9,settle=0,frozen=null,clock=0,loud=0,word=null,kick=null,hurt=null,lastShut=-9,late=null;
  const reacts=new Map(),chips=new Map(),bursts=[],ghosts=[],pops=[];
  const say=(kind)=>{const list=kind==='ko'?ko:WORDS[kind],i=turn[kind]=(turn[kind]??-1)+1;return list[i%list.length];};
  function speak(kind,tone,rank,size,at,m){
   // One swing says one thing, the best of what it did. A lesser one waits its turn.
   if(word&&word.key===m.key){if(rank===word.rank)return word;if(rank<word.rank)return null;}
   else if(word&&rank<word.rank&&word.t<.45)return null;
   return word={kind,text:say(kind),tone,rank,size,x:at.x,y:at.y,id:at.id,t:.04,max:LAST[tone]||.9,key:m.key,n:0,tilt:((clock*37)%2-1)*.07};
  }
  function jolt(dx,dy,size){const d=Math.hypot(dx,dy)||1;if(!kick||size>=kick.size*(1-kick.t/.22))kick={x:dx/d*size,y:dy/d*size,size,t:0};}
  function add(m,me){
   const sound=[];
   if(m.type==='land'||m.type==='block'&&m.targets){
    const f=FEEL[m.full?'full':m.how],shut=m.type==='block';let kos=0,cx=0,cy=0,guard=false,flag=false;
    for(const t of m.targets){
     const from=m.how==='bomb'?m:me,dx=t.x-from.x,dy=t.y-from.y,d=Math.hypot(dx,dy)||1,ux=d>1?dx/d:1,uy=d>1?dy/d:0,k=shut||t.shut?.3:1;
     cx+=t.x;cy+=t.y;guard||=t.guard;flag||=t.carrier;
     // On his chest. When he stands above you that is behind your own head, so there it goes up to his.
     // When he is right on top of you it goes on his far side, so you can still see your own helmet.
     const lean=m.how==='bomb'||m.how==='other'?0:13-Math.max(0,(m.big?52:36)-d);
     bursts.push({x:t.x-ux*lean,y:t.y-uy*Math.min(0,lean)-Math.max(0,uy)*10-24-(m.how==='bomb'?0:26*Math.max(0,-uy)),size:f.burst*(t.ko?1.3:k<1?.7:1),t:.03,shut:shut||t.shut,seed:(t.x*7+t.y)%6});
     if(t.ko){kos++;ghosts.push({id:t.id,x:t.x,y:t.y,ux,uy,t:0,max:.85,power:Math.max(14,f.push),spin:ux<0?-1:1});reacts.delete(t.id);chips.delete(t.id);if(ghosts.length>5)ghosts.shift();}
     else{
      // The best blows knock the cherry off his pudding.
      if(f.pop&&k===1&&!pops.some(p=>p.key===m.key))pops.push({key:m.key,x:t.x,y:t.y-62,way:ux<0?-1:1,t:0,max:.8});
      reacts.set(t.id,{t:0,max:m.big&&k===1?.46:.36,ux,uy,push:f.push*k,hop:f.hop*k,big:m.big&&k===1});
      if(t.took>0){const was=chips.get(t.id);chips.set(t.id,{many:[...chips.values()].filter(c=>c.key===m.key&&!c.many).length>=2,from:was&&was.t<.3?was.from:t.from,hp:t.hp,maxHp:t.maxHp,took:(was&&was.key===m.key?was.took:0)+t.took,t:0,max:m.big?1.25:.85,big:!!m.big,key:m.key});}
     }
    }
    if(bursts.length>8)bursts.splice(0,bursts.length-8);
    const n=m.targets.length,at={x:cx/n,y:cy/n,id:n===1?m.targets[0].id:null},mid=n===1?at:m.targets.slice().sort((p,q)=>far(p,at)-far(q,at))[0];
    if(shut){speak('block','steel',3,24,mid,m);sound.push(['block',.9]);}
    else{
     sound.push(...f.sound);
     if(kos){const w=speak(flag?'dropped':'ko','ko',6,m.big?44:36,m.targets.find(t=>t.ko),m);if(w){w.n+=kos;w.spoke=true;}sound.push(['defeat',1]);}
     else if(m.big){const w=speak(flag?'flag':guard&&m.how!=='shove'?'guard':m.full?'full':m.how,'land',5,f.size,mid,m);if(w)w.n+=n;}
     if(guard)sound.push(['guardBreak',.7]);
    }
    if(!shut&&(m.big||kos)){
     loud=.35;const [dx,dy]=[at.x-me.x,at.y-me.y];jolt(dx,dy,(f.kick||4)*(kos?1.25:1)*(far(at,me)>420?.4:1));
     if(rested>.34){hold=(f.hold||.045)+(kos&&m.big?.03:0);rested=0;}
    }
    return sound;
   }
   if(m.type==='wall'){
    const dx=m.x-me.x,dy=m.y-me.y,d=Math.hypot(dx,dy)||1,r=m.castle.radius*.72,spot=m.how==='bomb'||d>260?{x:m.x-dx/d*r,y:m.y-dy/d*r}:{x:me.x+dx/d*34,y:me.y+dy/d*34};
    bursts.push({...spot,y:spot.y-26,size:m.big?28:14,t:.03,crumbs:true,seed:clock%6});
    reacts.set('wall/'+m.castle.team,{t:0,max:m.big?.4:.2,ux:dx/d,uy:dy/d,push:m.big?7:2,hop:0,solid:true});
    chips.set('wall/'+m.castle.team,{at:spot,took:(chips.get('wall/'+m.castle.team)?.t<.5?chips.get('wall/'+m.castle.team).took:0)+m.took,t:0,max:1.1,big:!!m.big});
    if(m.big){speak('wall','land',4,32,{x:spot.x,y:spot.y-20},m);loud=.3;jolt(dx,dy,m.full?9:6);if(rested>.34){hold=.05;rested=0;}}
    return m.big?[['siege',1],['crumble',1]]:[['siege',.7]];
   }
   if(m.type==='block'){
    bursts.push({x:m.x,y:m.y-22,size:15,t:.03,shut:true,seed:1});if(clock-lastShut>2.4){lastShut=clock;speak('block','steel',1,22,m,m);}
    return [['block',.9]];
   }
   if(m.type==='parry'){reacts.set(me.id,{t:0,max:.4,ux:Math.sign(me.x-m.x)||1,uy:0,push:7,hop:0});speak('parry','steel',3.6,26,m,m);jolt(me.x-m.x,me.y-m.y,4);return [['parry',1]];}
   if(m.type==='sent'){speak('sent','steel',3.5,24,m,m);return [['parry',.8]];}
   if(m.type==='safe'||m.type==='dodge'){speak(m.type,m.type==='safe'?'steel':'pale',3,24,m,m);return m.type==='safe'?[['block',.6]]:[['whiff',1]];}
   if(m.type==='miss'){if(m.close)speak(m.how==='bomb'?'empty':'miss','pale',3,m.how==='bomb'?26:24,m,m);return [['whiff',m.how==='power'?.7:1]];}
   // Whatever stopped you is the bigger news, so this waits for it to go.
   if(m.type==='putoff'){late=speak('putoff','pale',2,22,m,m)?null:{m,by:clock+1.3};return sound;}
   if(m.type==='hurt'){
    hurt={angle:m.angle,how:m.how,t:0,max:1,ko:m.ko};if(m.ko)late=null;jolt(-Math.cos(m.angle),-Math.sin(m.angle),m.how==='bomb'?9:6);
    if(!m.ko)speak('by'+m.how[0].toUpperCase()+m.how.slice(1),'red',4,24,{x:me.x+Math.cos(m.angle)*74,y:me.y+Math.sin(m.angle)*74,near:true},m);
    return [['ouch',.9]];
   }
   return sound;
  }
  function tick(dt){
   if(!(dt>0))return;
   if(hold>0){hold-=dt;if(hold<=0){frozen=null;settle=.22;}return;}
   clock+=dt;rested+=dt;settle=Math.max(0,settle-dt);loud=Math.max(0,loud-dt);
   if(word&&(word.t+=dt)>=word.max)word=null;
   if(late&&!word){if(clock<late.by)speak('putoff','pale',2,22,late.m,late.m);late=null;}
   if(kick&&(kick.t+=dt)>=.22)kick=null;
   if(hurt&&(hurt.t+=dt)>=hurt.max)hurt=null;
   for(const map of [reacts,chips])for(const [id,x] of map)if((x.t+=dt)>=x.max)map.delete(id);
   for(const list of [bursts,ghosts,pops])for(let i=list.length-1;i>=0;i--)if((list[i].t+=dt)>=(list[i].max||.26))list.splice(i,1);
  }
  return {add,tick,reacts,chips,bursts,ghosts,pops,
   clear(){hold=settle=loud=0;rested=9;frozen=word=kick=hurt=late=null;lastShut=-9;for(const x of [reacts,chips])x.clear();bursts.length=ghosts.length=pops.length=0;},
   // The picture stops for a moment. The battle behind it never does.
   view(s){if(hold<=0||s?.status!=='playing')return s;return frozen||=s;},
   get held(){return hold>0;},get settling(){return settle>0;},get loud(){return loud>0;},get word(){return word;},get kick(){return kick;},get hurt(){return hurt;},get clock(){return clock;}};
 }

 /* ---------- where the word goes ---------- */
 // Beside the knight it is about, never on you, your label, a notice or a button. No room, no word.
 // at: his head and feet on screen. you: your own box, label and all. walls: everything else in the way.
 function place({w,h,at,you,walls,W,H,keep,low,near}){
  const m=5,inside=(b,x,y)=>b&&x+w/2+2>b.left&&x-w/2-2<b.right&&y+h/2+2>b.top&&y-h/2-2<b.bottom,hits=(x,y)=>inside(you,x,y)||walls.some(b=>inside(b,x,y)),out=you&&at.x<(you.left+you.right)/2?-1:1;
  const beside=out>0?Math.max(at.x,you?you.right+w/2+4:-1e9):Math.min(at.x,you?you.left-w/2-4:1e9),up=at.top-h/2-4;
  const spots=[[beside,up],[at.x,up],[beside,up-h*.8],[beside,(at.top+at.foot)/2],[beside,at.foot+h/2+6],[at.x,at.foot+h/2+6],[you?you.left+you.right-beside:beside,up],
   ...(you?[[at.x,you.top-h/2-4],[at.x,you.bottom+h/2+4],[you.right+w/2+4,(you.top+you.bottom)/2],[you.left-w/2-4,(you.top+you.bottom)/2]]:[])];
  // A knight on his way over the hedge needs the air above him, so his word goes underneath.
  const first=low?[4,5,3,0,1,2]:[],order=[...(keep>=0&&keep<spots.length?[keep]:[]),...first,...spots.keys()];
  for(const i of order){
   // On your far side it would point away from the blow.
   if(near&&you&&(i===6||i===(out>0?10:9)))continue;
   const x=clamp(spots[i][0],w/2+m,W-w/2-m),y=clamp(spots[i][1],h/2+m,H-h/2-m);if(!hits(x,y))return {x,y,i};
  }
  // Nothing beside him is free, so take the nearest gap there is.
  if(!near)for(let ring=1;ring<4;ring++)for(let k=0;k<8;k++){
   const a=k*Math.PI/4,x=clamp(at.x+Math.cos(a)*ring*w*.6,w/2+m,W-w/2-m),y=clamp((at.top+at.foot)/2+Math.sin(a)*ring*h*1.1,h/2+m,H-h/2-m);if(!hits(x,y))return {x,y,i:20+ring*8+k};
  }
  return null;
 }

 /* ---------- drawing ---------- */
 const INK='#1b0f1f',ease=u=>1-(1-u)**3;
 const TONES={land:['#fff6cf','#ffcf3f','#ee7a1c'],ko:['#fff6cf','#ff7a4a','#b81f3f'],pale:['#dfe9f2'],steel:['#e9f8ff','#4d7691','#24394d'],red:['#ffe3d8','#9c2436','#4d1020']};
 function star(c,x,y,r,spikes,seed,inner=.52){
  c.beginPath();for(let i=0;i<spikes*2;i++){const a=seed+i*Math.PI/spikes,k=r*(i%2?inner:.84+.16*Math.sin(i*2.7+seed));c.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k);}c.closePath();
 }
 // A word is painted once on a scrap of canvas and laid down from then on.
 function plate(make,text,tone,size,dpr){
  const canvas=make(),c=canvas.getContext('2d'),font=size+'px "Lilita One", Impact, sans-serif';c.font=font;
  const wide=c.measureText(text).width,burst=tone==='land'||tone==='ko',tag=tone==='steel'||tone==='red',w=wide+(burst?size*1.5:tag?size*1.1:size*.7),h=burst?size*1.8:size*1.5;
  canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);c.setTransform(dpr,0,0,dpr,canvas.width/2,canvas.height/2);
  c.font=font;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const [ink,light,deep]=TONES[tone];
  if(burst){
   const n=Math.max(13,Math.round(w/size*3.1));c.beginPath();
   for(let i=0;i<n*2;i++){const a=i*Math.PI/n,k=i%2?.74:.93+.07*Math.sin(i*5.1);c.lineTo(Math.cos(a)*w/2*k,Math.sin(a)*h/2*k);}
   c.closePath();const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,light);g.addColorStop(1,deep);c.fillStyle=g;c.strokeStyle=INK;c.lineWidth=size*.1;c.stroke();c.fill();
  }else if(tag){
   const a=w/2-size*.12,b=h/2-size*.16,g=c.createLinearGradient(0,-b,0,b);g.addColorStop(0,light);g.addColorStop(1,deep);
   c.beginPath();if(tone==='steel')c.roundRect(-a,-b,a*2,b*2,[size*.2,size*.2,size*.75,size*.75]);else{c.moveTo(-a,-b);c.lineTo(a,-b);c.lineTo(a-size*.26,0);c.lineTo(a,b);c.lineTo(-a,b);c.lineTo(-a+size*.26,0);c.closePath();}
   c.fillStyle=g;c.strokeStyle=INK;c.lineWidth=size*.16;c.stroke();c.fill();
  }else{c.strokeStyle='#dfe9f2';c.lineWidth=size*.07;c.lineCap='round';for(const [y,l] of [[-.3,.5],[0,.8],[.3,.4]]){c.beginPath();c.moveTo(-w/2,y*size);c.lineTo(-w/2+l*size*.35,y*size);c.stroke();}c.transform(1,0,-.18,1,0,0);}
  c.strokeStyle=INK;c.lineWidth=size*(burst?.2:.24);c.strokeText(text,0,size*.03);c.fillStyle=ink;c.fillText(text,0,size*.03);
  return {canvas,w,h};
 }
 // The same for a burst and for the number that comes off a bar. half: how far it reaches from its middle.
 function stamp(make,wide,high,scale,paint){const canvas=make(),c=canvas.getContext('2d');canvas.width=Math.ceil(wide*scale);canvas.height=Math.ceil(high*scale);c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);paint(c);return {canvas,w:wide,h:high};}
 function flash(make,small,crumbs){
  const n=small?6:9;return stamp(make,108,108,2,c=>{c.lineJoin='round';star(c,0,0,50,n,1);c.strokeStyle=INK;c.lineWidth=small?12:8;c.stroke();c.fillStyle=crumbs?'#e8d2ae':'#ffb52e';c.fill();star(c,0,0,29,n,1.3);c.fillStyle='#fffbe0';c.fill();});
 }
 function tally(make,n,big,scale){
  const size=big?24:16;return stamp(make,size*(1.2+.62*String(n).length),size*1.5,scale,c=>{c.font=size+'px "Lilita One", Impact, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=big?5:4;c.strokeStyle=INK;c.strokeText('-'+n,0,1);c.fillStyle=big?'#ffd23f':'#fff6cf';c.fillText('-'+n,0,1);});
 }
 // What hit you, as a picture: a sword, an arrow, a bomb or a shield.
 function sign(c,how,r){
  c.lineCap=c.lineJoin='round';c.strokeStyle='#fff1dd';c.fillStyle='#fff1dd';c.lineWidth=r*.24;c.beginPath();
  if(how==='bomb'){c.arc(-r*.08,r*.14,r*.46,0,7);c.fill();c.beginPath();c.moveTo(r*.2,-r*.22);c.lineTo(r*.48,-r*.56);c.stroke();}
  else if(how==='power'){c.moveTo(-r*.56,r*.56);c.lineTo(r*.5,-r*.5);c.moveTo(r*.02,-r*.56);c.lineTo(r*.54,-r*.54);c.lineTo(r*.56,-r*.02);c.stroke();}
  else if(how==='heavy'){c.moveTo(-r*.3,r*.3);c.lineTo(r*.56,-r*.56);c.moveTo(-r*.5,-r*.04);c.lineTo(r*.04,r*.5);c.moveTo(-r*.38,r*.38);c.lineTo(-r*.6,r*.6);c.stroke();}
  else{c.moveTo(-r*.5,-r*.52);c.lineTo(r*.5,-r*.52);c.lineTo(r*.46,r*.1);c.quadraticCurveTo(r*.3,r*.5,0,r*.68);c.quadraticCurveTo(-r*.3,r*.5,-r*.46,r*.1);c.closePath();c.fill();}
 }
 function create({Core,canvas,ko}){
  const read=reader(Core),show=stage(ko),C=Core.combat,plates=new Map(),stamps=new Map(),bars=[];let told={},reach=null;
  const kept=(key,make)=>{let art=stamps.get(key);if(!art){if(stamps.size>40)stamps.clear();stamps.set(key,art=make());}return art;};
  function wedge(c,x,y,r,from,to,inner=0){c.beginPath();if(inner)c.arc(x,y,inner,to,from,true);else c.moveTo(x,y);c.arc(x,y,r,from,to);c.closePath();}
  const api={
   read,show,
   reset(){read.reset();show.clear();told={};reach=null;plates.clear();stamps.clear();},
   get spoke(){return !!told.ko;},get held(){return show.held;},get settling(){return show.settling;},get rocking(){return show.reacts.size>0;},get loud(){return show.loud;},view:show.view,
   // One new picture of the field. Says what to play, and which of the battle's own noises that replaces.
   update(s,me,by){
    const sound=[],quiet=[],list=read.read(s,me,by);let kos=0,seen=false;
    for(const m of list){
     sound.push(...show.add(m,me));kos+=m.type==='land'?m.targets.filter(t=>t.ko).length:0;
     if(m.type!=='hurt')for(const e of s.effects)if(e.kind!=='heal'&&e.kind!=='repair'&&e.kind!=='capture'&&(m.targets||[m]).some(t=>far(e,t)<30)||e.kind==='siege'&&m.type==='wall'||m.how==='bomb'&&e.kind==='blast'&&far(e,m)<30)quiet.push(e.id);
    }
    seen=kos>0&&!!show.word?.spoke&&show.word.t<.1;
    return told={sound,quiet,ko:seen,moments:list};
   },
   tick:show.tick,
   // Somebody you hit is drawn rocked, flashed and off his feet. Where he really stands does not change.
   nudge(c,id,calm){
    const x=show.reacts.get(id);if(!x)return;const u=x.t/x.max,out=Math.sin(Math.PI*Math.min(1,u*1.05+.12))*(calm?.35:1);
    c.translate(x.ux*x.push*out,x.uy*x.push*out*.8-(calm?0:x.hop*Math.sin(Math.PI*Math.min(1,u))));if(!calm&&x.push>6&&!x.solid)c.rotate(x.ux*.3*Math.sin(u*13+.6)*(1-u)*(x.big?1:.4));
    // Flat as a pancake in the frozen picture, then he springs up tall and settles. His feet stay the middle of it.
    if(!calm&&x.big&&!x.solid){const tall=1-.42*Math.cos(u*3*Math.PI)*(1-u)**1.5;c.translate(0,20);c.scale(1/Math.sqrt(tall),tall);c.translate(0,-20);}
   },
   dress(models){if(show.reacts.size)for(const [p,body] of models){const x=body&&show.reacts.get(p.id);if(x&&x.t<.24&&!p.guarding){body.flash=Math.max(body.flash||0,.2-x.t*.8);body.stun=Math.max(body.stun||0,x.big?.12:.05);}}},
   // The last you see of a knight you knocked out.
   ghosts(players,seen){
    const out=[];for(const g of show.ghosts){g.p||=seen?.(g.id)||players.find(p=>p.id===g.id);if(g.p&&!players.some(p=>p.id===g.id&&p.alive))out.push(g.body||={...g.p,alive:true,attack:null,guarding:false,dashing:false,charge:0,protection:0,vx:g.ux*300,vy:0,x:g.x,y:g.y,ghost:g});}
    return out;
   },
   soar(c,g,calm){
    const u=clamp((g.t-.02)/(g.max-.17),0,1),rise=calm?.35:1,long=90+g.power*5,X=u=>g.x+g.ux*long*u,Y=u=>g.y+g.uy*60*u-(150*u+90*Math.sin(Math.PI*u))*rise;
    if(u>=1){const k=1-(g.t-(g.max-.17))/.17;c.translate(X(1),Y(1));c.fillStyle='#fffbe0';c.strokeStyle=INK;c.lineWidth=2;star(c,0,0,21*Math.sin(Math.PI*k),4,g.spin*k*.8,.22);c.stroke();c.fill();return false;}
    // Puffs mark the way he went, so the eye can follow him out of a crowd.
    c.fillStyle='#fff6df';c.strokeStyle=INK;c.lineWidth=1.5;for(let i=5;i>0;i--){const v=u-i*.075;if(v<0)continue;c.globalAlpha=.9-i*.13;c.beginPath();c.arc(X(v),Y(v)-22,10-i*1.3,0,7);c.stroke();c.fill();}
    c.globalAlpha=1;c.translate(X(u),Y(u));if(!calm){c.translate(0,-22);c.rotate(g.spin*9*u);c.translate(0,22);}
    const k=(1+.3*Math.sin(Math.PI*Math.min(1,u*1.25)))*(1-.5*u**3);c.scale(k,k);return true;
   },
   /* on the ground, under everybody */
   under(c,{s,me,at,charge,calm}){
    reach=null;
    if(me?.alive&&charge>0&&at){
     const heavy=Core.swings.heavy,full=charge>=C.fullDraw,near=C.reach*heavy.reachM,a=me.angle,r=(full?near*C.reachBonus:near)+15,from=a+heavy.a0,to=from+heavy.arc,x=at.x,y=at.y+4,beat=calm?0:.5+.5*Math.sin(show.clock*13);
     reach={x,y,r,from,to,full,grow:charge/C.fullDraw,most:near*C.reachBonus+15,mid:a,ids:[]};
     c.save();c.fillStyle=full?'#ffd23f':'#fff0c0';c.globalAlpha=full?.42+.12*beat:.26;wedge(c,x,y,r,from,to);c.fill();c.globalAlpha=1;
     for(const q of s.players)if(q.alive&&q.team!==me.team&&!(q.protection>0)&&Math.abs(q.x-at.x)<130&&Math.abs(q.y-at.y)<130&&C.contact(q.x-at.x,q.y-at.y,15,r-15,from,heavy.arc,36)){
      reach.ids.push(q.id);c.strokeStyle=INK;c.lineWidth=6;c.beginPath();c.ellipse(q.x,q.y+7,21,11,0,0,7);c.stroke();c.strokeStyle='#fff6cf';c.lineWidth=3;c.stroke();
     }
     c.restore();
    }
    for(const t of read.threats(s,me)){
     c.save();
     if(t.kind==='bomb'){
      c.fillStyle='#ff4a2e';c.globalAlpha=t.near?.26:.12;c.beginPath();c.arc(t.x,t.y,BLAST,0,7);c.fill();c.globalAlpha=t.near?.95:.5;
      c.strokeStyle=INK;c.lineWidth=t.near?8:5;c.stroke();c.strokeStyle='#ff6a4a';c.lineWidth=t.near?5:2.5;c.stroke();c.strokeStyle='#ffe0a8';c.beginPath();c.arc(t.x,t.y,Math.max(3,BLAST*t.left),0,7);c.stroke();
     }else{
      const q=s.players.find(p=>p.id===t.id),r=t.reach+15,from=t.angle-1.4,to=from+(t.kind==='heavy'?Math.max(.3,t.swept):2.8);
      c.fillStyle='#ff4a2e';c.globalAlpha=t.kind==='heavy'?.42:.14+.22*t.charge;wedge(c,q.x,q.y+4,t.kind==='heavy'?r:r*(.45+.55*t.charge),from,to);c.fill();c.globalAlpha=.9;c.strokeStyle=INK;c.lineWidth=5;c.beginPath();c.arc(q.x,q.y+4,r,from,from+2.8);c.stroke();c.strokeStyle='#ff6a4a';c.lineWidth=2.5;c.stroke();
     }
     c.restore();
    }
   },
   /* over everybody, still on the field. spot: where somebody's head is */
   over(c,{s,me,at,spot,colour,calm,mine}){
    const swing=me?.alive&&me.attack?.kind==='heavy'&&read.fan(me);
    if(swing&&swing.begun&&at){
     const r=swing.reach+13,from=swing.start,to=from+Math.max(.2,swing.swept),fade=me.attack.phase==='recovery'?1-me.attack.phaseProgress:1;
     c.save();c.globalAlpha=.85*fade;wedge(c,at.x,at.y-12,r,Math.max(from,to-1.9),to,r*.66);c.fillStyle=swing.full?'#ffb52e':'#fff0c0';c.fill();c.strokeStyle=swing.full?'#fff6cf':'#ffffff';c.lineWidth=swing.full?5:3;c.beginPath();c.arc(at.x,at.y-12,r,Math.max(from,to-1.9),to);c.stroke();c.restore();
    }
    // Ready to let go. The edge shows through the crowd, and whoever it would catch gets a marker.
    if(reach){
     const {x,y,r,from,to,full,grow,most,mid}=reach;c.save();c.globalAlpha=.9;c.lineCap='round';c.strokeStyle=INK;c.lineWidth=full?7:5;c.beginPath();c.arc(x,y,r,from,to);c.stroke();c.strokeStyle=full?'#ffd23f':'#fff0c0';c.lineWidth=full?4:2.5;c.stroke();
     if(!full){c.strokeStyle='#ffd23f';c.lineWidth=4;c.beginPath();c.arc(x,y,most,mid-1.4*grow,mid+1.4*grow);c.stroke();}
     c.lineJoin='round';c.fillStyle=full?'#ffd23f':'#fff0c0';c.strokeStyle=INK;c.lineWidth=4;const dip=calm?0:3*Math.sin(show.clock*11);
     for(const id of reach.ids.slice(0,8)){const p=spot(id);if(!p)continue;c.beginPath();c.moveTo(p.x-9,p.top-27+dip);c.lineTo(p.x+9,p.top-27+dip);c.lineTo(p.x,p.top-14+dip);c.closePath();c.stroke();c.fill();}
     c.restore();
    }
    for(const b of show.bursts){
     const u=clamp(b.t/.26,0,1),r=b.size*(calm?.9:.62+.5*ease(Math.min(1,u*2.4)));c.save();c.globalAlpha=Math.min(1,(1-u)*2.4);c.translate(b.x,b.y);
     if(b.shut){c.strokeStyle=INK;c.lineCap='round';for(const [w,col] of [[7,INK],[3.5,'#cdf1ff']]){c.lineWidth=w;c.strokeStyle=col;for(let i=0;i<5;i++){const a=b.seed+i*1.257;c.beginPath();c.moveTo(Math.cos(a)*r*.55,Math.sin(a)*r*.55);c.lineTo(Math.cos(a)*r*1.15,Math.sin(a)*r*1.15);c.stroke();}}}
     else{
      const small=b.size<=20,art=kept('burst'+small+!!b.crumbs,()=>flash(canvas,small,b.crumbs)),half=r*1.08;c.rotate(b.seed);c.drawImage(art.canvas,-half,-half,half*2,half*2);c.rotate(-b.seed);
      if(!calm&&!small){c.fillStyle=b.crumbs?'#b99c78':'#ffd23f';c.strokeStyle=INK;c.lineWidth=1.5;for(let i=0;i<7;i++){const a=b.seed+i*.898,d=r*(.9+1.5*u);c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d*.8+50*u*u,3.4*(1-u)+1,0,7);c.fill();c.stroke();}}
     }
     c.restore();
    }
    // A bar never hangs under your own name, where it would read as your health, nor on top of another.
    bars.length=0;const meets=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,clear=b=>!(mine&&meets(b,mine))&&!bars.some(k=>meets(b,k));
    if(!calm)for(const p of show.pops){
     const u=p.t/p.max,x=p.x+p.way*(16+74*u),y=p.y-104*Math.sin(Math.PI*Math.min(1,u*1.1+.06))+64*u*u;c.save();c.globalAlpha=Math.min(1,(1-u)*5);c.translate(x,y);c.rotate(p.way*u*15);
     c.strokeStyle=INK;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(1,-6);c.quadraticCurveTo(2,-15,9,-18);c.stroke();c.strokeStyle='#7d9c3b';c.lineWidth=2.5;c.stroke();
     c.beginPath();c.arc(0,0,8,0,7);c.fillStyle='#e0283a';c.strokeStyle=INK;c.lineWidth=2.5;c.fill();c.stroke();c.beginPath();c.arc(-2.5,-3,2.2,0,7);c.fillStyle='#ffd9d0';c.fill();c.restore();
    }
    for(const [id,x] of show.chips){
     let p=x.at?{x:x.at.x,top:x.at.y-26}:spot(id);if(!p)continue;
     if(!x.at){
      const half=x.big?38:30,tail=x.many?0:x.big?42:32,box=([dx,dy])=>({left:p.x+dx-half,right:p.x+dx+half+tail,top:p.top+dy-(x.many?13:x.big?21:17),bottom:p.top+dy+(x.many?3:6)}),right=mine?Math.max(0,mine.right+half+3-p.x):0,left=mine?Math.min(0,mine.left-half-tail-3-p.x):0;
      // Up or down a little, or out to his own side of you. On your other side it would be nobody's.
      const out=mine&&p.x<(mine.left+mine.right)/2?left:right,steps=[0,-17,17,-28,28,-44,44,-60,60],spots=[...(x.off?[x.off]:[]),[0,0],...steps.map(dy=>[out,dy]),...steps.map(dy=>[0,dy])];
      x.off=spots.find(o=>clear(box(o)));if(!x.off)continue;bars.push(box(x.off));p={x:p.x+x.off[0],top:p.top+x.off[1]};
     }
     const fade=Math.min(1,(x.max-x.t)*5),big=x.big;c.save();c.globalAlpha=fade;
     if(!x.at){
      const w=big?70:54,h=big?9:7,y=p.top-9,left=clamp(x.hp/x.maxHp,0,1),was=clamp(x.from/x.maxHp,0,1),shown=left+(was-left)*(1-ease(clamp((x.t-.22)/.4,0,1)));
      c.fillStyle=INK;c.beginPath();c.roundRect(p.x-w/2-3,y-3,w+6,h+6,4);c.fill();c.fillStyle=calm||x.t>.12?'#ff7a3d':'#ffffff';c.fillRect(p.x-w/2,y,w*shown,h);c.fillStyle=colour(id);c.fillRect(p.x-w/2,y,w*left,h);
     }
     // Two numbers are plenty. In a pile the bars do the talking.
     if(x.many){c.restore();continue;}
     const art=kept(big+'-'+x.took,()=>tally(canvas,x.took,big,3)),rise=calm?0:16*ease(clamp(x.t/.5,0,1));
     c.drawImage(art.canvas,p.x+(x.at?-art.w/2:big?34:26),p.top-4-rise*.5-art.h/2,art.w,art.h);c.restore();
    }
    const h=show.hurt;
    if(h&&at&&me?.alive){
     const u=h.t/h.max,r=43,grow=calm?0:9*Math.max(0,1-h.t*7);c.save();c.globalAlpha=Math.min(1,(1-u)*2.6);c.translate(at.x,at.y-18);c.rotate(h.angle);
     c.beginPath();c.arc(0,0,r+9+grow,-.62,.62);c.arc(0,0,r-1+grow,.5,-.5,true);c.closePath();c.strokeStyle=INK;c.lineWidth=5;c.lineJoin='round';c.stroke();c.fillStyle='#ff4a3d';c.fill();
     c.beginPath();c.moveTo(r+13+grow,-9);c.lineTo(r+27+grow,0);c.lineTo(r+13+grow,9);c.closePath();c.stroke();c.fill();
     // From straight above it goes over your label.
     c.translate(r+44+grow+36*Math.max(0,-Math.sin(h.angle))**4,0);c.rotate(-h.angle);c.beginPath();c.arc(0,0,14,0,7);c.stroke();c.fillStyle='#a3152f';c.fill();sign(c,h.how,12);c.restore();
    }
   },
   /* on the glass: one word at a time, and a pointer when it happened out of sight */
   top(c,{view,scale,dpr,walls,you,calm}){
    const w=show.word;if(!w)return null;
    const text=w.text+(w.n>1?' \u00d7'+w.n:''),size=Math.round(w.size*scale),key=[text,w.tone,size,dpr].join('/');let art=plates.get(key);
    if(!art){if(plates.size>24)plates.clear();plates.set(key,art=plate(canvas,text,w.tone,size,dpr));}
    const z=view.z,X=(w.x-view.x)*z+view.W/2,Y=(w.y-view.y)*z+view.H/2,away=w.tone!=='red'&&(X<-10||X>view.W+10||Y<-20||Y>view.H+60);
    const at={x:X,top:Y-(w.near?12:78*z),foot:Y+22*z},grow=calm?1:w.t<.16?1.42-.42*ease(w.t/.16):1,most=Math.min(1,view.W*.46/art.w);
    // A small screen fills up. It gets a little smaller before it crosses to the wrong side of you.
    // It goes up clear of the bars and their numbers, if there is room, and then it stays put.
    const tight=w.at!==undefined?walls:[...walls,...bars.map(b=>({left:(b.left-view.x)*z+view.W/2,right:(b.right-view.x)*z+view.W/2,top:(b.top-view.y)*z+view.H/2,bottom:(b.bottom-view.y)*z+view.H/2}))],ways=[...(w.fit?[[w.fit,!w.wide]]:[]),[1,true],[.8,true],[.66,true]],loose=[[1,false],[.7,false],[.55,false]];
    let spot=null,fit=most;for(const [size,near,walled] of [...ways.map(k=>[...k,tight]),...ways.map(k=>[...k,walls]),...loose.map(k=>[...k,tight]),...loose.map(k=>[...k,walls])]){
     fit=most*size;spot=api.place({w:art.w*fit,h:art.h*fit,at,you,walls:walled,W:view.W,H:view.H,keep:w.at,low:w.tone==='ko'&&!away,near});if(spot){w.fit=size;w.wide=!near;break;}
    }
    if(!spot)return null;
    if(w.at!==undefined&&w.at!==spot.i)w.hop=w.t;w.at=spot.i;
    const fade=Math.min(1,(w.max-w.t)*6,w.hop===undefined?1:.15+(w.t-w.hop)*7);c.save();c.globalAlpha=Math.max(0,fade);
    if(away){const a=Math.atan2(Y-spot.y,X-spot.x);c.save();c.translate(clamp(X,16,view.W-16),clamp(Y,16,view.H-16));c.rotate(a);c.fillStyle='#ffd23f';c.strokeStyle=INK;c.lineWidth=4;c.lineJoin='round';c.beginPath();c.moveTo(12,0);c.lineTo(-7,-10);c.lineTo(-7,10);c.closePath();c.stroke();c.fill();c.restore();}
    c.translate(spot.x,spot.y);if(!calm)c.rotate(w.tilt);c.scale(fit*grow,fit*grow);c.drawImage(art.canvas,-art.w/2,-art.h/2,art.w,art.h);c.restore();
    return {text,x:spot.x,y:spot.y,w:art.w*fit,h:art.h*fit,tone:w.tone,grow};
   },
   place
  };
  return api;
 }
 return {create,reader,stage,place,WORDS,FEEL,BLAST,FUSE};
});
