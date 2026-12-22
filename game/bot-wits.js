/* How Hard and STEVE knights read the fighter in front of them.
   Difficulty still never touches health, damage, reach or speed. A rival only
   knows about a swing once a person could have seen it, and misjudges some. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKWits=api;})(globalThis,()=>{
 'use strict';
 // Every named rival has a favourite trick, so regulars learn who does what.
 const tricks=Object.freeze({
  'Sir Loin':'heavy','Lady Bug':'through','Sir Prize':'bait','Dame Crumpet':'guard',
  'Baron Von Bap':'bash','Lord Nibbles':'nip','Squire Squish':'lunge','Count Custard':'through',
  'Sir Cumference':'circle','Duchess Dumpling':'guard','Earl Grey':'bait','Sir Render':'nip'
 });
 const lines=Object.freeze({
  bait:['Swing and a miss!','Too slow!','Nearly!'],guard:['My turn!','Ta very much','Knock knock'],
  through:['Behind you!','Coming through!','Boo!'],bash:['Shove off!','Mind your manners!'],
  lunge:['Chaaarge!','Tally ho!'],heavy:['This one is for Mum!','Wait for it…'],
  nip:['Nibble nibble','Bye now!'],circle:['Round we go','Yoo hoo!']
 });
 // How often each idea comes up. Someone who swings and swings gets left to
 // miss, then answered. Nobody hides from a fighter who is holding back.
 const plans=Object.freeze({
  masher:Object.freeze({guard:3.4,bait:2,through:1,press:1.2,bash:.7,nip:.3,circle:.2,heavy:.1,lunge:.2}),
  calm:Object.freeze({press:5,lunge:3,through:.8,bait:.8,bash:.35,nip:.6,circle:.4,heavy:.4,guard:.2}),
  shield:Object.freeze({bash:3,heavy:2.4,through:2,circle:1.6,bait:.6,nip:.3})
 });
 const stay=Object.freeze({bait:[.45,.9],guard:[.35,.6],press:[.35,.8],lunge:[.45,.45],through:[.5,.5],bash:[.5,.5],nip:[.5,.9],circle:[.5,1],heavy:[.5,.8]});
 const between=(r,a,b)=>a+r()*(b-a);
 // What can be seen of someone's swings, `lag` seconds behind the action.
 function read(o,now,lag){
  let last=-9,first=0,n=0;
  for(const t of o.swings||[]){if(now-t<lag)continue;last=t;if(now-t<2.6){if(!n)first=t;n++;}}
  const gap=n>1?(last-first)/(n-1):9;
  return {last,since:now-last,n,gap,mashing:n>=3&&gap<.9};
 }
 function choose(kind,trick,skip,r){
  const list=Object.entries(plans[kind]).filter(([plan])=>!skip.includes(plan)).map(([plan,w])=>[plan,plan===trick?w*2.5+2:w]);
  let at=r()*list.reduce((n,x)=>n+x[1],0);
  for(const [plan,w]of list){at-=w;if(at<0)return plan;}
  return 'press';
 }
 const fresh=()=>({who:-1,plan:'press',last:'',until:0,see:.3,slip:false,gauge:7,after:'',struck:0,rest:0,rattled:-9,
  heard:-9,spotted:false,shieldAt:0,reelAt:0,hurt:-9,dashed:false});
 // One frame of a sword fight. Returns what to do, never where the pits are.
 // toward: 1 in, -1 out. dash: 'in' or 'out'. line: something to shout.
 function duel(e,o,c){
  const k=c.skill,now=c.now,r=c.random,d=c.d,near=c.near,far=c.far,w=e.ai.wit||(e.ai.wit=fresh());
  const out={toward:0,side:0,atk:false,dash:null,block:false,heavy:false,plan:'',line:null};
  if(w.who!==o.id){w.who=o.id;w.until=w.shieldAt=w.reelAt=0;w.heard=-9;w.spotted=false;}
  w.shieldAt=o.blocking?w.shieldAt||now:0;
  w.reelAt=o.stun>.05||o.slip>0?w.reelAt||now:0;
  const s=read(o,now,w.see),shield=w.shieldAt&&now-w.shieldAt>w.see;
  const threat=c.facing&&!c.unarmed&&o.stun<=0&&d<far+24;
  const set=(plan,time)=>{w.last=w.plan;w.plan=plan;w.until=now+time;w.dashed=false;};
  // Stung: cover up, roll clear or lose your temper.
  if(e.lastHit&&e.lastHit.t>w.hurt){
   w.hurt=e.lastHit.t;
   if(e.lastHit.by===o&&now-w.hurt<.5){
    const roll=r();
    if(roll<k.cover*.62)set('guard',between(r,.28,.5));
    else if(roll<k.cover&&c.dashOut)set('away',.3);
    else set('press',.35);
   }
  }
  // A new swing of our own. Decide now how to spend the recovery. Nobody
  // swings the instant they can, unless they have been handed an opening.
  if((e.strikeId||0)!==w.struck){
   w.struck=e.strikeId||0;
   w.after=r()<k.cover?(r()<.5?'guard':'out'):'stay';
   w.rest=now+e.swingDur+between(r,.1,1)*k.rest;
  }
  // The gap after a miss: nobody can swing again for about half a second.
  // A steady beat is easy to read. One well chosen swing is not.
  if(s.last!==w.heard){w.heard=s.last;w.spotted=r()<(s.mashing?k.read:k.punish);}
  const miss=w.spotted&&s.since<.46&&d-near<235*(.5-s.since)+8;
  if((miss||w.reelAt&&now-w.reelAt>w.see*.6)&&!w.slip&&!shield&&e.atkCd<.12&&w.plan!=='strike'&&w.plan!=='through'){
   if(miss&&w.plan!=='press')out.line=w.plan;
   set('strike',.34);
  }
  if(e.riposte>0&&w.plan!=='strike'){out.line='guard';set('strike',.4);}
  if(now>=w.until){
   w.see=k.see*between(r,.9,1.4);w.slip=r()<k.slip;w.gauge=between(r,-8,k.over);
   if(d>far+80)set('press',.2);
   else if(w.slip)set('press',between(r,.3,.6));
   else{
    const skip=[];
    if(!c.dashIn||e.dashCd>0)skip.push('lunge','through');else if(d<96)skip.push('lunge');
    if(e.bashCd>0)skip.push('bash');if(e.guard<.5)skip.push('guard');
    if(w.plan==='bait'||w.plan==='circle')skip.push('bait','circle');
    const plan=choose(shield?'shield':s.mashing?'masher':'calm',c.trick,skip,r);
    set(plan,between(r,...stay[plan]));
   }
  }
  // A swing that met a shield leaves them open. Blocking has to be worth it.
  if(e.atkCd>.5&&e.swing<=.05&&e.swingKind!=='bash'&&!e.hitLanded&&w.rattled<now)w.rattled=now+k.rattle;
  if(now<w.rattled){out.plan='rattled';return out;}
  const plan=out.plan=w.plan,ready=e.atkCd<=0&&e.swing<=0&&(plan==='strike'||now>=w.rest);
  if(plan==='guard'){out.block=d<far+34;out.toward=out.block?0:1;return out;}
  if(plan==='away'){
   if(!w.dashed&&e.dashCd<=0&&c.dashOut){w.dashed=true;out.dash='out';}
   out.toward=-1;return out;
  }
  if(plan==='through'||plan==='lunge'){
   if(!w.dashed){
    if(d<(plan==='lunge'?190:104)){w.dashed=true;out.dash='in';if(plan===c.trick)out.line=plan;}
    else out.toward=1;
   }else if(e.dashT<=0){out.atk=e.dashAtkT>0&&e.atkCd<=0||ready&&d<near+7;out.toward=d>near?1:0;}
   return out;
  }
  if(plan==='bait'||plan==='circle'&&c.facing){
   out.side=plan==='circle'?1:.45;out.toward=d<far+10?-1:d>far+38?1:0;return out;
  }
  if(plan==='bash'&&e.bashCd<=0&&ready){
   if(d<near+2){out.block=out.atk=true;w.until=now+.12;out.line='bash';}else out.toward=1;
   return out;
  }
  if(plan==='heavy'&&ready&&d<near+45){out.heavy=true;w.until=now+1.1;if(plan===c.trick)out.line=plan;return out;}
  // The rest go in and swing, and differ in how they leave.
  if(!ready&&e.swing<=0&&threat){
   if(plan==='nip'||w.after==='out')out.toward=-1;
   else if(w.after==='guard'&&e.guard>.35)out.block=true;
   else out.toward=d>near?1:0;
   return out;
  }
  out.toward=d>near-16?1:0;
  out.atk=ready&&d<near+(plan==='strike'?6:w.gauge);
  return out;
 }
 // Caught close up with a bow or a cannon: shove them off, or hide behind the shield.
 function crowded(e,o,c){
  const w=e.ai.shove||(e.ai.shove={at:0,plan:''});
  if(c.now>=w.at){w.at=c.now+between(c.random,.25,.5);w.plan=c.d<c.far+18&&c.facing&&c.random()<c.skill.cover?(e.bashCd<=0&&c.d<c.near?'bash':'guard'):'';}
  return w.plan==='bash'&&e.bashCd<=0&&c.d<c.near+4?'bash':w.plan&&e.guard>.35?'guard':'';
 }
 // Share the fight out: someone with two rivals on them already looks further away.
 const crowd=(e,o,ents)=>1+.35*Math.max(0,ents.filter(x=>x!==e&&!x.human&&!x.dead&&x.ai.target===o&&Math.hypot(x.x-o.x,x.y-o.y)<170).length-1);
 return Object.freeze({tricks,lines,plans,read,choose,duel,crowded,crowd});
});
