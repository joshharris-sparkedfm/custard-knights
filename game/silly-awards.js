// One daft title for every knight at the end of a match, earned by what they
// actually did. Titles a player wins are kept in the King's Ledger.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKAwards=api;})(globalThis,()=>{
 'use strict';
 const times=n=>n===1?'once':n===2?'twice':n+' times';
 const pies=new Set(['bombs','bomb','mine','cannon','blob','catapult','croissant','hotpie']);
 const birds=new Set(['steve','peck','chickens']);
 // rank sets who wins a title two knights could claim. Bigger is rarer.
 const TITLES=[
  {id:'enemy',name:'Own Worst Enemy',rank:95,when:p=>p.self>0&&[p.self,'bonked by their own hand '+times(p.self)]},
  {id:'grudge',name:'Got a Grudge',rank:90,when:p=>p.prey.n>=3&&[p.prey.n,'bonked '+p.prey.name+' '+times(p.prey.n)]},
  {id:'snack',name:'Favourite Snack',rank:86,when:p=>p.hunter.n>=3&&[p.hunter.n,'bonked by '+p.hunter.name+' '+times(p.hunter.n)]},
  {id:'down',name:'Doesn’t Look Down',rank:84,when:p=>p.pits>=2&&[p.pits,'down a hole '+times(p.pits)]},
  {id:'holes',name:'Hole Manager',rank:83,when:p=>p.shoved>=2&&[p.shoved,p.shoved+' knights sent down a hole']},
  {id:'poultry',name:'Poultry in Motion',rank:80,when:p=>p.birds>=1&&[p.birds,'flattened by poultry '+times(p.birds)]},
  {id:'baker',name:'Health and Safety Risk',rank:78,when:p=>p.pies>=2&&[p.pies,p.pies+' bonks with pudding or bombs']},
  {id:'bees',name:'Bee Botherer',rank:77,when:p=>p.bees>=1&&[p.bees,'stung '+times(p.bees)]},
  {id:'sky',name:'Lost in the Post',rank:74,when:p=>p.sky>=2&&[p.sky,'sent over the horizon '+times(p.sky)]},
  {id:'full',name:'A Full Tray',rank:73,when:p=>p.burst>=3&&[p.burst,p.burst+' bonks in one go']},
  {id:'notoday',name:'Not Today, Thank You',rank:70,when:p=>p.parries>=3&&[p.parries,p.parries+' perfect blocks']},
  {id:'clean',name:'Suspiciously Clean',rank:68,when:p=>p.deaths===0&&p.score>0&&[1,'not bonked once']},
  {id:'buffet',name:'Here for the Buffet',rank:67,when:p=>p.deaths===0&&p.bonks===0&&[1,'bonked nobody, bothered by nobody']},
  {id:'objector',name:'Conscientious Objector',rank:64,when:p=>p.bonks===0&&p.deaths>0&&[p.deaths,'bonked nobody at all']},
  {id:'head',name:'Head Chef',rank:62,when:(p,m)=>p.bonks>=4&&p.bonks===m.bonks&&[p.bonks,'most bonks: '+p.bonks]},
  {id:'flyer',name:'Frequent Flyer',rank:60,when:(p,m)=>p.deaths>=3&&p.deaths===m.deaths&&[p.deaths,'airborne '+times(p.deaths)]},
  {id:'orders',name:'Last Orders',rank:56,when:p=>p.last&&[1,'the final bonk of the match']},
  {id:'first',name:'First to the Buffet',rank:54,when:p=>p.first&&[1,'the first bonk of the match']},
  {id:'steps',name:'Got Their Steps In',rank:50,when:(p,m)=>p.walk>60&&p.walk===m.walk&&[p.walk,'ran the furthest']},
  {id:'furniture',name:'Furniture',rank:48,when:(p,m)=>p.walk===m.still&&[1,'moved the least']},
  {id:'even',name:'Fair’s Fair',rank:40,when:p=>p.bonks>0&&p.bonks===p.deaths&&[p.bonks,p.bonks+' given, '+p.deaths+' taken']},
  {id:'steady',name:'Steady Hand',rank:30,when:p=>p.bonks>p.deaths&&[p.bonks-p.deaths,'gave more than they got']},
  {id:'support',name:'Moral Support',rank:20,when:p=>p.deaths>p.bonks&&[1,'got more than they gave']},
  {id:'hat',name:'Nice Hat',rank:5,when:()=>[1,'it really is']}
 ];
 function profile(knights,deeds){
  const rows=knights.map(k=>({id:k.id,name:k.name,human:!!k.human,score:k.score||0,parries:k.parries||0,walk:Math.round(k.walk||0),
   deaths:0,bonks:0,self:0,pits:0,shoved:0,birds:0,pies:0,bees:0,sky:0,burst:0,first:false,last:false,prey:{n:0},hunter:{n:0}})),at=new Map(rows.map(r=>[r.id,r]));
  const pairs=new Map();let first=true,last=null;
  for(const d of deeds){
   const who=at.get(d.victimId),by=d.self?null:at.get(d.byId);if(!who)continue;
   who.deaths++;if(d.self)who.self++;if(d.src==='pit')who.pits++;if(birds.has(d.src))who.birds++;if(d.src==='bees')who.bees++;if(d.sky)who.sky++;
   if(!by)continue;
   by.bonks++;if(d.src==='pit')by.shoved++;if(pies.has(d.src))by.pies++;if(first){by.first=true;first=false}last=by;
   (by.when??=[]).push(d.t);by.burst=Math.max(by.burst,by.when.filter(t=>d.t-t<1.6).length);
   const key=by.id+'>'+who.id,n=(pairs.get(key)||0)+1;pairs.set(key,n);
   if(n>by.prey.n)by.prey={n,name:who.name,id:who.id};if(n>who.hunter.n)who.hunter={n,name:by.name,id:by.id};
  }
  if(last)last.last=true;return rows;
 }
 // Every knight gets a different title. People choose before bots. A title somebody has had waits behind one they have not:
 // had is how often each has been won on this PC. Only the order changes. Every title still has to be earned.
 function award(knights,deeds,had){
  const seen=id=>Number.isInteger(had?.[id])&&had[id]>0?had[id]:0;
  const rows=profile(knights,deeds),max=k=>Math.max(0,...rows.map(r=>r[k])),marks={bonks:max('bonks'),deaths:max('deaths'),walk:max('walk'),still:Math.min(...rows.map(r=>r.walk))};
  const claims=[];
  for(const r of rows){
   const earned=[];for(const t of TITLES){const hit=t.when(r,marks);if(hit)earned.push([t,hit])}
   // Counted from the one they have had least today, or after fifty brawls every title would be as old as the next.
   const real=earned.filter(([t])=>t.id!=='hat').map(([t])=>seen(t.id)),least=real.length?Math.min(...real):0;
   for(const [t,hit] of earned)claims.push({r,t,size:hit[0],why:hit[1],order:t.rank+Math.min(9,hit[0])+(r.human?30-Math.min(80,Math.max(0,seen(t.id)-least)*28):0)});
  }
  claims.sort((a,b)=>b.order-a.order||b.size-a.size||a.r.id-b.r.id);
  const out=new Map(),used=new Set();
  for(const c of claims)if(!out.has(c.r.id)&&!used.has(c.t.id)){out.set(c.r.id,{id:c.t.id,name:c.t.name,why:c.why});used.add(c.t.id)}
  for(const r of rows)if(!out.has(r.id))out.set(r.id,{id:'hat',name:'Nice Hat',why:'it really is'});
  return out;
 }
 return {TITLES:TITLES.map(({id,name})=>({id,name})),profile,award};
});
