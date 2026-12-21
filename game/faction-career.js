// Local honours are cosmetic. Never accept them as a server rating.
(function(root){
 const ranks=[['Page',0,'#f5d8ae'],['Squire',75,'#e59c74'],['Banner knight',200,'#98d2dd'],['Bridge warden',420,'#f6c957'],['Keeper of the table',800,'#d9aafa']];
 const modes={brawl:'Faction brawl',ctf:'Capture the flag',siege:'Castle siege'};
 const houses={custardia:'Custard Knights',rice:'Rice Pudding',angel:'Angel Delight'};
 const titles={custardia:'Keeper of the Spoon',rice:'Guardian of the Mills',angel:'Marshal of the Rose'};
 function read(data){
  const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,9999999):0;
  return {xp:count(data?.xp),games:count(data?.games),wins:count(data?.wins),
   honours:Object.fromEntries(Object.keys(houses).map(h=>[h,Object.keys(modes).filter(k=>
     Array.isArray(data?.honours?.[h])&&data.honours[h].includes(k))])),
   seals:Object.keys(modes).filter(k=>Array.isArray(data?.seals)&&data.seals.includes(k)),
   receipts:Array.isArray(data?.receipts)?data.receipts.filter(x=>typeof x==='string').slice(-24):[]};
 }
 function badge(data){
  const i=ranks.findLastIndex(r=>data.xp>=r[1]);
  const [name,,trim]=ranks[i],next=ranks[i+1],target=Object.keys(modes).find(k=>!data.seals.includes(k));
  return {name,trim,progress:next?(data.xp-ranks[i][1])/(next[1]-ranks[i][1]):1,goal:next?(next[1]-data.xp)+' XP to '+next[0]:'Highest honour',
    task:target?'Complete '+modes[target]+' for a seal and 25 XP':'All three campaign seals earned'};
 }
 // Awards belong to the selected house. Team slots can swap in an online match.
 function banner(data,house){
  if(!Object.hasOwn(houses,house))return null;
  const won=read(data).honours[house],next=Object.keys(modes).find(m=>!won.includes(m));
  const rewards=['Gate lanterns','Tower standards','Honour guard'];
  return {won,nextMode:next||null,title:titles[house],reward:rewards[won.length-1]||'',next:rewards[won.length]||'',goal:next?'Win '+modes[next]+' for '+houses[house]:titles[house]};
 }
 function finish(data,round,snap,me,house){
  const d=read(data);
  if(!round?.action||!round.roundId||d.receipts.includes(round.roundId)||!me||me.bot||
    snap?.status!=='finished'||snap.finishReason==='forfeit'||!Object.hasOwn(modes,snap.mode)||
    !['custardia','rice','draw'].includes(snap.winner))return null;
  const won=snap.winner===me.team,first=!d.seals.includes(snap.mode),before=badge(d);
  const bonus=won?20:snap.winner==='draw'?10:0,xp=30+bonus+(first?25:0);
  d.xp+=xp;d.games++;if(won)d.wins++;
  if(first)d.seals.push(snap.mode);
  const honour=won&&Object.hasOwn(houses,house)&&!d.honours[house].includes(snap.mode);
  if(honour)d.honours[house].push(snap.mode);
  d.receipts=[...d.receipts.slice(-23),round.roundId];
  const after=badge(d);
  return {data:d,xp,honour:honour?(d.honours[house].length===3?titles[house]:modes[snap.mode]+' pennant'):null,line:'+'+xp+' XP  ·  30 served'+(bonus?' + '+bonus+(won?' victory':' draw'):'')+(first?' + 25 new seal':'')+
    (before.name!==after.name?'  ·  Promoted to '+after.name:'  ·  '+after.goal)};
 }
 // Keep raw HP here. Rounded HUD percentages can hide a one-point win.
 function verdict(s,team){
  if(s?.status!=='finished')return '';
  if(s.finishReason==='forfeit')return 'Won by forfeit';
  const a=team.custardia.short,b=team.rice.short;
  const pair=(x,y)=>a+' '+x+'  –  '+y+' '+b;
  const points=()=>pair(s.scores.custardia,s.scores.rice);
  if(s.mode==='siege'){
   const hp=id=>s.castles?.find(c=>c.team===id)?.hp;
   const left=hp('custardia'),right=hp('rice');
   if(!Number.isFinite(left)||!Number.isFinite(right))return '';
   if(s.finishReason==='time'&&left===right&&s.scores.custardia!==s.scores.rice)
    return 'Keeps tied · '+left+' HP each · Points · '+points();
   return 'Keep HP · '+pair(left,right);
  }
  return (s.mode==='ctf'?'Flags':'Points')+' · '+points();
 }
 const api={read,badge,finish,banner,verdict};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.CKCareer=api;
})(globalThis);
