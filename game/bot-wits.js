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
  nip:['Nibble nibble','Bye now!'],circle:['Round we go','Yoo hoo!'],
  beat:['I know this tune!','And… now!','Same again, is it?','Very punctual!']
 });
 // How often each idea comes up. Someone who swings and swings gets left to
 // miss, then answered. Nobody hides from a fighter who is holding back. Someone
 // who hides after every swing is hit as the shield comes down, or from behind.
 const plans=Object.freeze({
  masher:Object.freeze({guard:3.4,bait:2,through:1,press:1.2,bash:.7,nip:.3,circle:.2,heavy:.1,lunge:.2}),
  calm:Object.freeze({press:5,lunge:3,through:.8,bait:.8,bash:.35,nip:.6,circle:.4,heavy:.4,guard:.2}),
  shield:Object.freeze({bash:3,heavy:2.4,through:2,circle:1.6,bait:.6,nip:.3}),
  hider:Object.freeze({beat:3,through:6,bash:.5}),
  hidden:Object.freeze({through:5,press:.4,lunge:3})
 });
 const stay=Object.freeze({bait:[.45,.9],guard:[.35,.6],press:[.35,.8],lunge:[.45,.45],through:[.5,.5],bash:[.5,.5],nip:[.5,.9],circle:[.5,1],heavy:[.5,.8],beat:[.7,1.4]});
 const between=(r,a,b)=>a+r()*(b-a);
 // What can be seen of someone's swings, `lag` seconds behind the action.
 function read(o,now,lag){
  let last=-9,first=0,n=0,beat=0;const seen=[];
  for(const t of o.swings||[]){if(now-t<lag)continue;last=t;seen.push(t);if(now-t<2.6){if(!n)first=t;n++;}}
  const gap=n>1?(last-first)/(n-1):9;
  // Do they come round on a beat?
  const gaps=seen.slice(1).map((t,i)=>t-seen[i]).slice(-4);
  for(let i=gaps.length-1;i>0&&!beat;i--)for(let j=0;j<i;j++)if(gaps[i]<1.6&&Math.abs(gaps[i]-gaps[j])<.05)beat=(gaps[i]+gaps[j])/2;
  return {last,since:now-last,n,gap,mashing:n>=3&&gap<.9,beat,quick:gaps.some(g=>g<.5)};
 }
 // Does a shield go up after nearly every swing? A careful fighter picks his
 // moments, so it takes about six swings in a row to be sure of a hider.
 function notice(h,o,now,lag){
  for(const t of o.swings||[]){
   if(t<=h.seen||now-t<.55+lag)continue;
   const soon=x=>x>t&&x<t+.55,hid=(o.shields||[]).some(soon);h.seen=t;
   if(hid||!(o.knocks||[]).some(soon))h.share+=((hid?1:0)-h.share)*.12;
  }
  return h.hides=h.share>(h.hides?.68:.75);
 }
 // When someone who hides between swings will next come out, or 0 for no idea.
 // Off the beat he swings as soon as he can, which depends on how the last one went.
 function next(e,o,s,habit,now){
  if(habit.beat&&s.since<2.4)return s.last+habit.beat*Math.max(1,Math.ceil((s.since-.1)/habit.beat));
  const t=e.lastHit,at=s.last+(t?.by===o&&t.t>=s.last&&t.t<s.last+.3?.42:e.ai.wit?.felt>=s.last?.65:.57);
  return now<at+.1?at:0;
 }
 // Someone who dashes in again and again, and has had time to get his breath back.
 function rush(o,now,lag){
  const l=(o.dashes||[]).filter(t=>now-t>=lag&&now-t<7),t=now-l[l.length-1];
  return l.length>2&&t>.8&&t<3;
 }
 // Shields, stumbles and turned backs, as they were a reaction time ago.
 function look(h,now,lag,shield,down,facing){
  if(!(now-h.at<.3))h.saw=[[-9,false,false,true]];h.at=now;
  const l=h.saw,z=l[l.length-1];
  if(z[1]!==shield||z[2]!==down||z[3]!==facing)l.push([now,shield,down,facing]);
  while(l.length>1&&now-l[1][0]>=lag)l.shift();
  return l[0];
 }
 function choose(kind,trick,skip,r){
  const list=Object.entries(plans[kind]).filter(([plan])=>!skip.includes(plan)).map(([plan,w])=>[plan,plan===trick?w*2.5+2:w]);
  let at=r()*list.reduce((n,x)=>n+x[1],0);
  for(const [plan,w]of list){at-=w;if(at<0)return plan;}
  return 'press';
 }
 const fresh=()=>({who:-1,plan:'press',last:'',until:0,see:.3,slip:false,gauge:7,after:'',struck:0,rest:0,rattled:-9,
  heard:-9,spotted:false,hurt:-9,dashed:false,know:{},guard:0,felt:-9,answered:-9,won:0,wary:0,tick:0,off:0,wait:false});
 // One frame of a sword fight. Returns what to do, never where the pits are.
 // toward: 1 in, -1 out. dash: 'in' or 'out'. line: something to shout.
 function duel(e,o,c){
  const k=c.skill,now=c.now,r=c.random,d=c.d,near=c.near,far=c.far,w=e.ai.wit||(e.ai.wit=fresh());
  const out={toward:0,side:0,atk:false,dash:null,block:false,heavy:false,plan:'',line:null};
  if(w.who!==o.id){w.who=o.id;w.until=0;w.heard=-9;w.spotted=false;}
  // Everyone remembers how each fighter carries on, all round long.
  const s=read(o,now,w.see),habit=w.know[o.id]||(w.know[o.id]={beat:0,hides:false,share:.5,seen:-9,quick:-99,at:-9,saw:null});
  const [,shield,down,facing]=look(habit,now,w.see,!!o.blocking,o.stun>.05||o.slip>0,!!c.facing);
  if(s.quick)habit.quick=now;
  if(now-habit.quick<20)habit.beat=0;else if(s.beat)habit.beat=s.beat;else if(s.n>3)habit.beat=0;
  const hides=notice(habit,o,now,w.see),at=hides?next(e,o,s,habit,now):0;
  if(e.blocking&&w.guard-e.guard>.2)w.felt=now;w.guard=e.guard; // His sword met our shield.
  w.won=e.riposte>0?w.won||now:0;
  const threat=facing&&!c.unarmed&&d<far+24;
  const set=(plan,time)=>{w.last=w.plan;w.plan=plan;w.until=now+time;w.dashed=false;};
  // Stung: cover up, roll clear or lose your temper.
  if(e.lastHit&&e.lastHit.t>w.hurt){
   w.hurt=e.lastHit.t;
   if(e.lastHit.by===o&&now-w.hurt<.5){
    const roll=r();
    if(roll<k.cover*.62)set('guard',between(r,.28,.5));
    else if(roll<k.cover&&c.dashOut)set('away',.3);
    else set(at?'beat':'press',.35);
   }
  }
  // A new swing of our own. Decide now how to spend the recovery. Nobody
  // swings the instant they can, unless they have been handed an opening.
  if((e.strikeId||0)!==w.struck){
   w.struck=e.strikeId||0;
   w.after=r()<k.cover?(r()<.5?'guard':'out'):'stay';
   w.rest=now+e.swingDur+between(r,.1,1)*k.rest;
   if(hides&&['strike','through','lunge'].includes(w.plan))w.until=now;
  }
  // The gap after a miss: nobody can swing again for about half a second.
  // A steady beat is easy to read. One well chosen swing is not.
  if(s.last!==w.heard){w.heard=s.last;w.spotted=r()<(s.mashing?k.read:k.punish);}
  const miss=w.spotted&&s.since<.46&&d-near<235*(.5-s.since)+8;
  if((miss&&!hides||down)&&!w.slip&&!shield&&e.atkCd<.12&&w.plan!=='strike'&&w.plan!=='through'){
   if(miss&&w.plan!=='press')out.line=w.plan;
   set('strike',.34);
  }
  // His sword stops dead on a shield, and he cannot swing again for half a second.
  if(w.felt>w.answered&&now-w.felt>=w.see){w.answered=w.felt;if(!hides&&now-w.felt<.45&&w.plan!=='strike'&&r()<k.read)set('strike',.34);}
  if(w.won&&now-w.won>=w.see&&w.plan!=='strike'){out.line='guard';set('strike',.4);}
  // He is about to come flying in again. Meet him with the shield.
  const due=!c.unarmed&&d<215&&rush(o,now,w.see);
  if(due&&d>70&&now>w.wary&&e.guard>.6&&!['strike','guard','lunge'].includes(w.plan)){w.wary=now+.8;if(r()<.8)set('guard',.4);}
  if(now>=w.until){
   w.see=k.see*between(r,.9,1.4);w.slip=r()<k.slip;w.gauge=between(r,-8,k.over);
   if(d>far+80)set('press',.2);
   else if(w.slip&&!hides)set('press',between(r,.3,.6));
   else{
    const skip=[];
    if(!c.dashIn||e.dashCd>0)skip.push('lunge','through');else if(d<96)skip.push('lunge');
    if(e.bashCd>0)skip.push('bash');if(e.guard<.5)skip.push('guard');
    if(w.plan==='bait'||w.plan==='circle')skip.push('bait','circle');
    const plan=choose(hides?at?'hider':'hidden':shield?'shield':s.mashing?'masher':'calm',c.trick,skip,r);
    set(plan,between(r,...stay[plan]));
   }
  }
  // A swing that met a shield leaves them open. Blocking has to be worth it.
  if(e.atkCd>.5&&e.swing<=.05&&e.swingKind!=='bash'&&!e.hitLanded&&w.rattled<now)w.rattled=now+(hides?k.braced:k.rattle);
  if(now<w.rattled){out.plan='rattled';return out;}
  if(at>now-.03&&(w.plan==='press'||w.plan==='nip'))w.plan='beat';
  const plan=out.plan=w.plan,ready=e.atkCd<=0&&e.swing<=0&&(plan==='strike'||now>=w.rest);
  // Swing, hide, swing, hide: get in just before the next swing, or catch it.
  if(plan==='beat'){
   const free=e.atkCd<=0&&e.swing<=0;
   if(Math.abs(w.tick-at)>.2){w.off=between(r,-1,1)*(w.slip?.12:k.timing);w.wait=r()<.4;}
   w.tick=at;out.toward=d>near-14?1:0;
   if(!at){w.until=now;return out;}
   const t=now-at-w.off;
   if(free&&!w.wait&&t>-.07&&t<.03&&d<near+6){out.atk=true;out.line='beat';}
   else out.block=(w.wait||!free)&&t>-.03&&t<.16&&d<far+30;
   return out;
  }
  if(plan==='guard'){out.block=d<far+34||due;out.toward=out.block?0:1;return out;}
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
  if(plan==='bait'||plan==='circle'&&facing){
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
  const w=e.ai.shove||(e.ai.shove={who:-1,plan:''});
  const h=w.who===o.id?w:Object.assign(w,{who:o.id,at:-9,saw:null,next:0}),facing=look(h,c.now,c.skill.see,false,false,!!c.facing)[3];
  if(c.now>=w.next){w.next=c.now+between(c.random,.25,.5);const due=rush(o,c.now,c.skill.see);w.plan=c.d<(due?215:c.far+18)&&facing&&c.random()<(due?.9:c.skill.cover)?(e.bashCd<=0&&c.d<c.near?'bash':'guard'):'';}
  return w.plan==='bash'&&e.bashCd<=0&&c.d<c.near+4?'bash':w.plan&&e.guard>.35?'guard':'';
 }
 // Share the fight out: someone with two rivals on them already looks further away.
 const crowd=(e,o,ents)=>1+.35*Math.max(0,ents.filter(x=>x!==e&&!x.human&&!x.dead&&x.ai.target===o&&Math.hypot(x.x-o.x,x.y-o.y)<170).length-1);
 return Object.freeze({tricks,lines,plans,read,notice,next,rush,choose,duel,crowded,crowd});
});
