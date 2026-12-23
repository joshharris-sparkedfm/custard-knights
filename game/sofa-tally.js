// The running score between the people on one sofa. It lives for the evening and is never saved.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKSofaTally=api;})(typeof self==='undefined'?this:self,()=>{
 const fresh=(key='')=>({key,rounds:0,wins:{},draws:0,together:0,bonks:{},here:[],versus:false});
 // people: [{seat,name,team}]  winners: [seat]  deeds: [{by:seat,who:seat}]
 // The count belongs to a name, not to a chair. Whoever sits down next starts from nothing.
 function record(old,{people,teams=false,winners=[],drawn=false,deeds=[]}){
  if(!people||people.length<2)return old||null;
  const key=people.map(p=>p.seat).sort((a,b)=>a-b).join(),was=old&&old.key===key?old:fresh(key);
  const twins=n=>people.filter(p=>p.name===n).length>1,id=new Map(people.map(p=>[p.seat,twins(p.name)?p.name+' (P'+p.seat+')':p.name]));
  const here=[...id.values()].sort(),same=!was.rounds||here.join('\n')===was.here.join('\n');
  const t={...was,rounds:was.rounds+1,wins:{...was.wins},bonks:{...was.bonks},here,together:same?was.together:0};
  const won=winners.filter(s=>id.has(s));
  if(teams&&new Set(people.map(p=>p.team)).size===1){if(won.length)t.together++;}
  else{t.versus=true;if(drawn)t.draws++;else for(const s of won)t.wins[id.get(s)]=(t.wins[id.get(s)]||0)+1;}
  for(const d of deeds)if(d.by!==d.who&&id.has(d.by)&&id.has(d.who)){const k=id.get(d.by)+'\n'+id.get(d.who);t.bonks[k]=(t.bonks[k]||0)+1;}
  return t;
 }
 // Spelled out, because so many people are called Player 2.
 const ones=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'],tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
 const words=n=>n<20?ones[n]:n<100?tens[Math.floor(n/10)]+(n%10?'-'+ones[n%10]:''):n===100?'a hundred':'over a hundred';
 const times=n=>n===1?'once':n===2?'twice':words(n)+' times';
 const some=(n,one,many)=>words(n)+' '+(n===1?one:many),capital=s=>s[0].toUpperCase()+s.slice(1);
 // One short line. It teases the pair, never the person at the bottom of the list.
 function line(t){
  if(!t||!t.rounds)return '';
  const out=[],wins=Object.entries(t.wins).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),draws=t.draws?some(t.draws,'draw','draws'):'';
  const level=wins.length===t.here.length&&wins.every(([who,n])=>n===wins[0][1]&&t.here.includes(who));
  if(level&&wins.length)out.push('Level tonight, '+some(wins[0][1],'win','wins')+' each'+(draws&&' and '+draws)+'.');
  else if(wins.length)out.push('Wins tonight: '+wins.map(([who,n])=>words(n)+' for '+who).concat(draws||[]).join(', ')+'.');
  else if(draws)out.push(capital(draws)+' tonight and nobody ahead.');
  else if(t.together)out.push(capital(some(t.together,'win','wins'))+' together tonight.');
  const top=Object.entries(t.bonks).filter(([k])=>k.split('\n').every(n=>t.here.includes(n))).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  // Somebody who has gone home takes their bonks with them.
  if(!top&&Object.keys(t.bonks).length&&out.length)return out.join(' ');
  if(!top){
   out.push(t.versus?'Nobody has bonked anybody. Suspiciously polite.':t.together?'What a team.':'The bots are getting smug.');
   return out.join(' ');
  }
  const [a,b]=top[0].split('\n'),n=top[1],back=t.bonks[b+'\n'+a]||0;
  if(back===n)out.push(a+' and '+b+' have bonked each other '+times(n)+(n>2?' each':'')+'. Very fair.');
  else{
   out.push(a+' has bonked '+b+' '+times(n)+'.');
   // Four long names fill the line on their own.
   if(out.join(' ').length<130)out.push(n===1?'Probably an accident.':n<4?'Still friends, we think.':n<9?b+' is planning something.':b+' is keeping a list.');
  }
  return out.join(' ');
 }
 return {fresh,record,line,words};
});
