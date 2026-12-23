// Bonk of the Match: remember the last few seconds, judge every knockout and
// keep the daftest one for a slow-motion replay. It never changes a score.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKBonk=api;})(globalThis,()=>{
 'use strict';
 const BEFORE=1.5,AFTER=1.25,GAP=1/30,KEEP=BEFORE+AFTER+.6;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const TOYS=new Set(['bombs','bomb','mine','cannon','blob','croissant','catapult','meteor','chickens','bees','steve','norr','lava','hotpie','mcginley','thorns','peck']);
 // Every rule that fires adds to the total. The best one also names the bonk.
 // stale holds the last few titles shown, so an evening does not repeat itself.
 function judge(k,recent=[],stale=[]){
  const reasons=[],add=(score,title,line)=>reasons.push({score,title,line});
  const by=k.by,who=k.victim,me=who==='You',was=me?'were':'was',self=me?'yourself':'themselves';
  const pack=recent.filter(r=>r!==k&&by!=null&&r.by===by&&k.t-r.t<1.6&&k.t>=r.t).length;
  if(pack>=2)add(70,'A Full Tray',`${by} flattened ${pack+1} at once`);
  else if(pack===1)add(42,'Two for the Price of One',`${by} got a pair`);
  if(k.self)add(k.victimHuman?52:22,'Own Goal',`${who} did this to ${self}`);
  if(k.src==='steve'||k.src==='peck')add(46,'Henpecked',`${who} lost to poultry`);
  if(k.src==='chickens')add(50,'Stampede',`${who} forgot to look both ways`);
  if(k.src==='bees')add(44,'Unbeelievable',`${who} upset the bees`);
  if(k.src==='meteor')add(44,'Baked From Above',`${who} looked up too late`);
  if(k.src==='catapult')add(40,'Special Delivery',`${who} signed for a pie`);
  if(k.src==='mine')add(34,'Mind the Pie',`${who} trod in pudding`);
  if(k.src==='croissant')add(34,'Continental Breakfast',`${who} ${was} served a croissant`);
  if(k.src==='cannon'||k.src==='blob')add(36,'Pudding Is Served',`${who} took it in the visor`);
  if(k.src==='bombs'||k.src==='bomb')add(32,'Went Off',`${who} ${was} too close to the baking`);
  if(k.src==='hotpie')add(40,'Too Hot to Handle',`${who} ${was} holding it`);
  if(k.boss)add(48,'Giant Slayer',`${by||'The arena'} toppled the boss`);
  if(k.crown)add(24,'Off With the Crown',`${by} humbled the leader`);
  if(k.last)add(55,'That Was the Lot',`${by||'The arena'} finished it`);
  if(k.left<=6)add(40,'At the Death',`With ${Math.max(1,Math.ceil(k.left))} second${Math.ceil(k.left)>1?'s':''} to go`);
  if(k.byHp===1&&by)add(26,'Last Crumb',`${by} had one heart left`);
  if(k.revenge)add(24,'Cold Custard',`${by} got ${by==='You'?'your':'their'} own back`);
  if(k.sky)add(30,'Mind How You Go',`${who} ${was} last seen heading north`);
  if(k.power>900)add(22,'Proper Bonk',`${who} travelled some distance`);
  if(!reasons.length)add(8,k.src==='heavy'?'Wound Up and Let Go':'A Tidy Bonk',by?`${by} on ${me?'you':who}`:`${who} never saw it coming`);
  reasons.sort((a,b)=>b.score-a.score);
  const said=reasons.find(r=>!stale.includes(r.title)),name=said||reasons[0];
  const extra=reasons.slice(1).reduce((n,r)=>n+r.score*.45,0);
  // People at the table come first. Watching two bots is nobody's highlight.
  return {score:(reasons[0].score+extra)*(k.byHuman||k.victimHuman?1:.7)+(k.byHuman?48:0)+(k.victimHuman?30:0)+(TOYS.has(k.src)?6:0)-(said?0:24),title:name.title,line:name.line};
 }
 function create(stale=[]){
  let frames=[],effects=[],recent=[],next=0,best=null,waiting=[],told=null;
  // The whistle can cut the match short. The knight still finishes the flight.
  const take=k=>({start:Math.max(k.t-BEFORE,frames[0]?.cl??k.t),end:k.t+AFTER,
   frames:frames.filter(f=>f.cl>=k.t-BEFORE-GAP*1.5&&f.cl<=k.t+AFTER+GAP*1.5),effects:effects.filter(f=>f.t>=k.t-BEFORE&&f.t<=k.t+AFTER)});
  const whole=clip=>clip.frames.length>=12&&clip.end-clip.start>.8;
  // A guest shows the knockout its host chose, from its own pictures of it.
  function follow(h){
   const k=h&&recent.find(r=>r.victimId===h.victimId&&Math.abs(r.t-h.t)<1),clip=k&&take(k);
   if(clip&&whole(clip))told={...k,byId:h.byId,host:h.t,...clip,verdict:{score:99,title:h.title,line:h.line}};
  }
  const same=h=>!!told&&told.victimId===h.victimId&&Math.abs(told.host-h.t)<.02;
  function settle(clock,all=false){
   for(const k of waiting.slice())if(all||clock>=k.t+AFTER+GAP*2){
    waiting.splice(waiting.indexOf(k),1);
    if(best&&k.verdict.score<best.verdict.score)continue;
    const clip=take(k);if(whole(clip))best={...k,...clip};
   }
  }
  return {
   due:clock=>clock>=next,
   frame(f){
    if(frames.length&&f.cl<frames.at(-1).cl-.5){frames=[];effects=[];waiting=[]}
    frames.push(f);next=f.cl+GAP;
    const old=f.cl-KEEP;while(frames.length&&frames[0].cl<old)frames.shift();while(effects.length&&effects[0].t<old)effects.shift();
    settle(f.cl);
   },
   effect(name,args,t){if(effects.length<900)effects.push({name,args,t})},
   ko(k){recent=recent.filter(r=>k.t-r.t<30&&k.t>=r.t);const verdict=judge(k,recent,stale);recent.push(k);
    // A second knockout retitles the pair it completes, not a stale single.
    if(!best||verdict.score>=best.verdict.score)waiting.push({...k,verdict});if(waiting.length>6)waiting.shift()},
   follow,
   // h is what the host showed: null for nothing, and nothing at all for an older host.
   finish(clock,h){settle(clock,true);if(h===undefined)return best;if(h===null)return null;if(!same(h))follow(h);return same(h)?told:best},
   get best(){return best}
  };
 }
 // Real speed on the way in, treacle at the moment of impact, brisk after it.
 function pace(t,hit){const d=t-hit;if(d<-.5)return .95;if(d<-.12)return .95-.7*(d+.5)/.38;if(d<.4)return .25;return Math.min(.8,.25+(d-.4)*1.3)}
 function pair(clip,t){
  const f=clip.frames;let i=clip.at||0;if(i>=f.length||f[i].cl>t)i=0;while(i<f.length-1&&f[i+1].cl<=t)i++;clip.at=i;
  const a=f[i],b=f[Math.min(i+1,f.length-1)],span=b.cl-a.cl;return {i,a,b,k:span>0?clamp((t-a.cl)/span,0,1):0};
 }
 function shot(t,clip,from,to){
  const near=clamp((t-clip.start)/Math.max(.2,clip.t-clip.start),0,1),ease=near*near*(3-2*near);
  return {zoom:1+1.05*ease,x:(from.x+to.x)/2,y:(from.y+to.y)/2,ease};
 }
 // Which corner hides the least of the two knights. spots come in the order we
 // like them, each with the rows of words that would sit there. Everything is in
 // screen pixels, over the seconds the words are up. A box counts the share of
 // itself that is hidden, times its worth, so a knight who is mostly out of
 // shot cannot excuse covering the other one.
 function caption(boxes,spots,stage,looks=boxes.length){
  // Only what is in shot can be hidden, between the two black bars.
  const top=stage.h*.11,bottom=stage.h*.89;
  const shared=(b,r)=>Math.max(0,Math.min(r.x+r.w,b.x+b.w,stage.w)-Math.max(r.x,b.x,0))*Math.max(0,Math.min(r.y+r.h,b.y+b.h,bottom)-Math.max(r.y,b.y,top));
  let best='',least=Infinity;
  spots.forEach(({name,rows},i)=>{
   // A lower corner has to be clearly worse before the words go up top.
   const over=boxes.reduce((n,b)=>n+rows.reduce((m,r)=>m+shared(b,r),0)/(b.w*b.h||1)*(b.worth??1),0)/(looks||1)+[0,.004,.02,.022][i];
   if(over<least-1e-9){least=over;best=name}
  });
  return best;
 }
 return {judge,create,pace,pair,shot,caption,BEFORE,AFTER,GAP};
});
