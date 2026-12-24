// The King's Ledger: personal bests, arenas won, rivals and silly titles.
// Everything only ever goes up. Nothing expires, and a break costs nothing.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKLedger=api;})(globalThis,()=>{
 'use strict';
 const KEY='ck-ledger-1',CAP=1e6;
 const UNIT={ffa:'KOs',teams:'KOs',lks:'KOs',hotpie:'KOs',kotp:'points',heist:'pies',flags:'points',race:'seconds'};
 const LOW=new Set(['race']);
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},whole=v=>Number.isInteger(v)&&v>=0&&v<=CAP?v:0;
 const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,'').slice(0,n):'';
 const key=k=>/^[a-zA-Z0-9: .'’-]{1,40}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k);
 function table(raw,limit,clean){const out={};for(const [k,v] of Object.entries(obj(raw)).slice(0,limit))if(key(k)){const c=clean(v);if(c)out[k]=c}return out}
 function normalize(raw){
  raw=obj(raw);
  return {v:1,rounds:whole(raw.rounds),
   best:table(raw.best,60,v=>Number.isFinite(v?.mark)&&v.mark>0&&v.mark<CAP?{mark:v.mark,by:text(v.by,14),map:text(v.map,30)}:null),
   wins:table(raw.wins,20,v=>whole(v)),plays:table(raw.plays,20,v=>whole(v)),arenas:table(raw.arenas,20,v=>whole(v)),
   rivals:table(raw.rivals,40,v=>({you:whole(v?.you),them:whole(v?.them)})),titles:table(raw.titles,40,v=>whole(v)),
   seen:(Array.isArray(raw.seen)?raw.seen:[]).filter(x=>typeof x==='string'&&x.length<=100).slice(-40)};
 }
 const read=storage=>{try{return normalize(JSON.parse(storage.getItem(KEY)))}catch{return normalize(null)}};
 const write=(storage,t)=>{try{storage.setItem(KEY,JSON.stringify(normalize(t)));return true}catch{return false}};
 // A longer match allows more bonks, so each length keeps its own best.
 // A race went from four laps to seven, so an old four-lap time is kept but no longer the one to beat.
 const slot=(mode,length)=>mode==='race'?'race:7':['lks','hotpie','kotp','heist'].includes(mode)?mode:mode+':'+(length||180);
 const better=(mode,a,b)=>b===undefined||(LOW.has(mode)?a<b:a>b);
 const show=(mode,n)=>LOW.has(mode)?n.toFixed(1)+' seconds':n+' '+(n===1?({KOs:'KO',points:'point',pies:'pie'})[UNIT[mode]]||UNIT[mode]:UNIT[mode]||'points');
 const plural=(n,one,many=one+'s')=>n===1?one:many,count=(n,one,many)=>n+' '+plural(n,one,many);
 // round: {id,mode,length,map,mapKey,players:[{name,mark,won,title}],deeds:[{you,name}]}
 function apply(raw,round){
  const t=normalize(raw),out={table:t,applied:false,news:null,rival:null,fresh:[]};
  if(typeof round?.id!=='string'||!round.id||t.seen.includes(round.id))return out;
  t.seen=[...t.seen,round.id].slice(-40);out.applied=true;t.rounds++;t.plays[round.mode]=whole(t.plays[round.mode])+1;
  const won=round.players.some(p=>p.won);
  if(won){t.wins[round.mode]=whole(t.wins[round.mode])+1;if(key(round.mapKey||''))out.newArena=!t.arenas[round.mapKey];if(key(round.mapKey||''))t.arenas[round.mapKey]=whole(t.arenas[round.mapKey])+1}
  const id=slot(round.mode,round.length),old=t.best[id]?.mark;
  const top=round.players.filter(p=>Number.isFinite(p.mark)&&p.mark>0).sort((a,b)=>LOW.has(round.mode)?a.mark-b.mark:b.mark-a.mark)[0];
  if(top){
   const beaten=better(round.mode,top.mark,old);
   if(beaten)t.best[id]={mark:top.mark,by:text(top.name,14),map:text(round.map,30)};
   out.news={beaten,first:old===undefined,mark:top.mark,old,text:beaten?(old===undefined?'First mark in the ledger: ':'New best: ')+show(round.mode,top.mark):
    top.mark===old?'Matched your best: '+show(round.mode,old):'Your best is '+show(round.mode,old)+near(round.mode,top.mark,old)};
  }
  const met={};
  for(const d of round.deeds){if(!key(d.name))continue;const r=t.rivals[d.name]??={you:0,them:0};r[d.you?'you':'them']++;const m=met[d.name]??={you:0,them:0};m[d.you?'you':'them']++}
  const names=Object.keys(met).sort((a,b)=>(met[b].you+met[b].them)-(met[a].you+met[a].them)||a.localeCompare(b));
  // One bonk is an accident. Three is a rivalry.
  if(names[0]&&t.rivals[names[0]].you+t.rivals[names[0]].them>=3){const n=names[0],r=t.rivals[n];out.rival={name:n,...r,text:grudge(n,r)}}
  for(const p of round.players)if(p.title&&key(p.title)){if(!t.titles[p.title])out.fresh.push(p.title);t.titles[p.title]=whole(t.titles[p.title])+1}
  return out;
 }
 function near(mode,mark,old){const gap=Math.abs(old-mark);return LOW.has(mode)?'. '+gap.toFixed(1)+' seconds off.':gap<=3?'. '+['','One','Two','Three'][gap]+' short!':'.'}
 function grudge(name,r){
  const d=r.you-r.them;
  if(Math.abs(d)<=1)return name+': '+r.you+' to '+r.them+'. Too close to call.';
  return d>0?name+': you lead '+r.you+' to '+r.them+(d>=10?'. They cross the road now.':'.'):name+' leads '+r.them+' to '+r.you+(d<=-10?'. This is personal.':'. You owe them one.');
 }
 // Who to put on the card: the bot you most need to deal with, then the closest.
 function nemesis(raw){const rows=Object.entries(normalize(raw).rivals).filter(([,r])=>r.you+r.them>=3).sort((a,b)=>(b[1].them-b[1].you)-(a[1].them-a[1].you)||(b[1].them+b[1].you)-(a[1].them+a[1].you));return rows[0]?{name:rows[0][0],...rows[0][1]}:null}
 // Story keeps its own save. The ledger only reads it, so chapters finished long ago count too.
 function story(save){
  const all=Object.values(obj(obj(save).results)),spoons=all.map(r=>Array.isArray(r?.spoons)?r.spoons.filter(s=>s===true).length:0),add=l=>l.reduce((n,v)=>n+v,0);
  return {done:all.filter(r=>r?.spoons?.[0]===true).length,spoons:add(spoons),tries:add(all.map(r=>whole(r?.attempts)))};
 }
 return {story,KEY,normalize,read,write,apply,slot,show,plural,count,grudge,nemesis,LOW};
});
