// The running score between the people on one sofa. It lives for the evening and is never saved.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKSofaTally=api;})(typeof self==='undefined'?this:self,()=>{
 const fresh=(key='')=>({key,rounds:0,wins:{},together:0,bonks:{},names:{},versus:false});
 // people: [{seat,name,team}]  winners: [seat]  deeds: [{by:seat,who:seat}]
 function record(old,{people,teams=false,winners=[],deeds=[]}){
  if(!people||people.length<2)return old||null;
  const key=people.map(p=>p.seat).sort((a,b)=>a-b).join(),was=old&&old.key===key?old:fresh(key);
  const t={...was,rounds:was.rounds+1,wins:{...was.wins},bonks:{...was.bonks},names:{...was.names}},here=new Set(people.map(p=>p.seat));
  for(const p of people)t.names[p.seat]=p.name;
  const won=winners.filter(s=>here.has(s));
  if(teams&&new Set(people.map(p=>p.team)).size===1){if(won.length)t.together++;}
  else{t.versus=true;for(const s of won)t.wins[s]=(t.wins[s]||0)+1;}
  for(const d of deeds)if(d.by!==d.who&&here.has(d.by)&&here.has(d.who)){const k=d.by+'>'+d.who;t.bonks[k]=(t.bonks[k]||0)+1;}
  return t;
 }
 const times=n=>n===1?'once':n===2?'twice':n+' times';
 // One short line. It teases the pair, never the person at the bottom of the list.
 function line(t){
  if(!t||!t.rounds)return '';
  const name=s=>t.names[s],out=[],wins=Object.entries(t.wins).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  if(wins.length)out.push('Wins tonight: '+wins.map(([s,n])=>name(s)+' '+n).join(', ')+'.');
  else if(t.together)out.push(t.together===1?'One win together tonight.':t.together+' wins together tonight.');
  const top=Object.entries(t.bonks).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  if(!top){
   out.push(t.versus?'Nobody has bonked anybody. Suspiciously polite.':t.together?'What a team.':'The bots are getting smug.');
   return out.join(' ');
  }
  const [by,who]=top[0].split('>'),n=top[1],back=t.bonks[who+'>'+by]||0,a=name(by),b=name(who);
  if(back===n)out.push(a+' and '+b+' have bonked each other '+times(n)+(n>2?' each':'')+'. Very fair.');
  else out.push(a+' has bonked '+b+' '+times(n)+'. '+(n===1?'Probably an accident.':n<4?'Still friends, we think.':n<9?b+' is planning something.':b+' is keeping a list.'));
  return out.join(' ');
 }
 return {fresh,record,line};
});
