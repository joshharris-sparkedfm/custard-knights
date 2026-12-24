// What is worth shouting in a big battle. It only compares one picture of the
// field with the next, so it works the same for practice and online, and it can
// never change a score. game/herald.js owns the words, the caption and the sound.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKFrontNews=api;})(globalThis,()=>{
 'use strict';
 const HEN='hen',other=t=>t==='custardia'?'rice':'custardia';
 // Bots are "Rice 11" to the server. On screen they get a proper silly name in
 // their own house's flavour, always the same one for the same seat.
 const TITLES=['Sir','Dame','Lord','Lady','Baron','Squire','Duchess','Count','Captain','Nurse'];
 const PANTRY={
  custardia:['Dollop','Wobble','Ladle','Crumble','Splodge','Trifle','Syllabub','Nutmeg','Eggcup','Whisk','Lumpy','Treacle','Sponge','Rhubarb','Ramekin','Drizzle','Jugful','Skimmer','Tartlet','Gloop','Pastry','Cobbler','Suet','Dribble','Spillage'],
  rice:['Basmati','Risotto','Clump','Stodge','Cinnamon','Tapioca','Semolina','Colander','Sultana','Raisin','Paella','Porridge','Saucepan','Spatula','Puddle','Milkjug','Starch','Kedgeree','Sieve','Simmer','Soggy','Jamblob','Steamer','Grainy','Overboil'],
  angel:['Fluff','Sprinkle','Wafer','Meringue','Sherbet','Mousse','Froth','Sundae','Cherub','Frosting','Doily','Glitter','Puff','Bubbles','Marzipan','Parfait','Sorbet','Cupcake','Whip','Floss','Nougat','Swirl','Pinkie','Velvet','Dimple']
 };
 function called(p,house){
  if(!p)return '';
  const n=/^(?:Custard|Rice) (\d+)$/.exec(p.name||'');
  if(!p.bot||!n)return p.name||'Knight';
  const i=Number(n[1])-1,words=PANTRY[house]||PANTRY[p.team]||PANTRY.custardia;
  return TITLES[(i*3+Math.floor(i/words.length)*4)%TITLES.length]+' '+words[i%words.length];
 }
 const share=k=>k?Math.ceil(100*Math.max(0,k.hp)/k.maxHp):0;
 // How the battle stands, always from your side of it.
 function standing(s,team){
  const them=other(team);
  if(s.mode==='siege'){
   const keep=t=>share(s.castles.find(k=>k.team===t)),a=keep(team),b=keep(them);
   return {lead:Math.sign(a-b),line:'Our keep '+a+'%  ·  theirs '+b+'%'};
  }
  const a=s.scores[team],b=s.scores[them];
  return {lead:Math.sign(a-b),line:a===b?'Level at '+a+' each':a>b?'We lead '+a+' to '+b:"We're behind, "+a+' to '+b};
 }
 const NEAR=60,LAST=15,STRETCH=.8;
 function reader(rules={storm:15,hens:25},house=team=>team){
  let old=null,out=null,warned=false,near=false,lead=0;const heard=new Map();
  // The same small news twice in a few seconds is noise.
  const fresh=(key,t,gap)=>{if(t-(heard.get(key)??-1e9)<gap)return false;heard.set(key,t);return true;};
  return {
   // by: who knocked a player out, when this machine knows.
   read(s,me,by=()=>undefined){
    const p=old;old=s;
    if(!p||!me||p===s||s.elapsed<p.elapsed){if(!p||s.elapsed<p.elapsed)lead=me?standing(s,me.team).lead:0;return [];}
    const us=me.team,them=other(us),t=s.elapsed,news=[],mates=new Map(s.players.map(q=>[q.id,q]));
    const name=q=>!q?'':q.id===me.id?'You':called(q,house(q.team)),tell=(call,about,icon,note,more)=>news.push({call,by:'news',about,icon,note,...more});
    const mine=before(p,me.id);
    // Your own knockouts, and who it was.
    const got=(me.kills||0)-(mine?.kills||0);
    if(mine&&got>0){
     const down=s.players.filter(q=>q.team===them&&(q.deaths||0)>(before(p,q.id)?.deaths||0));
     const sure=down.filter(q=>by(q.id)===me.id),them2=sure.length?sure:down.length===got&&down.every(q=>by(q.id)===undefined)?down:[];
     tell('bonk',us,'',them2.length?'You got '+them2.slice(0,2).map(name).join(' and '):'One of yours!',{by:me.id,turn:me.kills-1});
    }
    if(s.status==='finished'){
     if(p.status!=='finished')tell(s.winner==='draw'?'drawn':s.winner===us?'won':'lost',s.winner==='draw'?null:s.winner,s.mode==='siege'?'pie':s.mode==='ctf'?'flag':'bell',standing(s,us).line,{flag:s.winner===us?them:us});
     return news;
    }
    const now=standing(s,us);
    if(s.mode==='ctf')flags();
    else if(s.mode==='siege')keeps();
    else if(s.control.owner!==p.control.owner&&s.control.owner&&fresh('square',t,9)){
     const ours=s.control.owner===us;
     tell(ours?'square':'lostsquare',s.control.owner,'bell',ours?'It scores while we hold it':'Get in there and take it back');
    }
    clock();
    lead=now.lead;
    return news;

    function flags(){
     const goal=['custardia','rice'].find(k=>s.scores[k]>p.scores[k]);
     if(goal){
      const runner=mates.get(p.flags.find(f=>f.team!==goal).carrier),top=Math.max(s.scores.custardia,s.scores.rice),one=top===s.scoreLimit-1;
      const next=!one?s.scores[us]+s.scores[them]===1?'  ·  First to '+s.scoreLimit:'':now.lead===0?'  ·  Next flag wins':'  ·  One more and '+(s.scores[us]===top?'we win':'they win');
      const me2=runner?.id===me.id;
      tell(goal===us?me2?'mygoal':'scored':'conceded',goal,'flag',(me2||!runner?'':name(runner)+' ran it home  ·  ')+now.line+next,{flag:other(goal)});
     }
     const hens=s.flags.some(f=>f.carrier===HEN);
     if(hens&&!p.flags.some(f=>f.carrier===HEN)){tell('hens',null,'hen','Both flags to the middle bridge. Run!');out=null;return;}
     // Nobody can score while both flags are away from home.
     if(hens||!s.flags.every(f=>f.carrier||f.dropped)){out=null;warned=false;}
     else{
      out??=t;
      if(!warned&&t-out>=rules.storm){warned=true;tell('stale',null,'hen','Both flags are out. The hens step in after '+Math.round(rules.hens-rules.storm)+' seconds');}
     }
     if(hens)return;
     for(const f of s.flags){
      const b=p.flags.find(q=>q.team===f.team),ours=f.team===us;
      if(f.carrier&&f.carrier!==b.carrier){
       const q=mates.get(f.carrier),self=q?.id===me.id;
       if(self)tell('mypinch',us,'flag','Run it home to our stand',{flag:f.team});
       else if(!b.dropped&&!b.carrier&&fresh('taken'+f.team,t,9))tell(ours?'robbed':'pinched',other(f.team),'flag',name(q)+(ours?' has it. Stop them!':' has it. Look after them!'),{flag:f.team});
      }else if(b.dropped&&!f.dropped&&!f.carrier){
       // Whoever stood on it sent it home. Otherwise it went by itself.
       const far=q=>Math.hypot(q.x-b.x,q.y-b.y),saver=s.players.filter(q=>q.alive&&q.team===f.team&&far(q)<70).sort((a,c)=>far(a)-far(c))[0];
       const self=ours&&me.alive&&far(me)<70&&(me.score||0)>=(mine?.score||0)+75;
       if(self||fresh('home'+f.team,t,9))tell(ours?'home':'away',f.team,'flag',self?'You rescued it!':ours?(saver?name(saver)+' rescued it':'It found its own way'):'Go and pinch it again',{flag:f.team});
      }
     }
    }
    function keeps(){
     const pie=p.delivery&&(!s.delivery||s.delivery.left>p.delivery.left)?p.delivery.team:null;
     for(const k of s.castles){
      const b=p.castles.find(q=>q.team===k.team),ours=k.team===us;
      if(pie===other(k.team))tell(ours?'ouch':'pied',pie,'pie',(ours?'Our keep ':'Their keep ')+share(k)+'%'+(ours?'  ·  Win the centre back':'  ·  Hold the centre for another'));
      else for(const line of [.5,.2])if(b.hp>line*b.maxHp&&k.hp<=line*k.maxHp){
       tell(ours?'groan':'crumble',other(k.team),'pie',(ours?'Only ':'Just ')+share(k)+'% left');break;
      }
     }
    }
    // The last stretch: a minute to go, or somebody nearly at the target.
    function clock(){
     const crossed=n=>p.time>n&&s.time<=n&&s.duration>n*1.5;
     if(crossed(NEAR)){near=true;tell('minute',null,'bell',now.line);return;}
     if(crossed(LAST)){tell('crumbs',null,'bell',now.line);return;}
     if(s.mode!=='brawl'&&!near)return;
     if(s.mode==='brawl'&&!near){
      const top=Math.max(s.scores.custardia,s.scores.rice);
      if(top<s.scoreLimit*STRETCH)return;
      near=true;
      if(now.lead===0)tell('level',null,'bell',now.line+'  ·  First to '+s.scoreLimit);
      else tell(now.lead>0?'nearly':'hurry',now.lead>0?us:them,'bell',top+' of '+s.scoreLimit+'  ·  '+now.line);
      return;
     }
     if(s.mode==='ctf')return; // its goals already say the score
     if(now.lead!==lead&&fresh('lead',t,7))tell(now.lead>0?'ahead':now.lead<0?'behind':'level',now.lead>0?us:now.lead<0?them:null,'bell',now.line);
    }
   }
  };
 }
 const before=(s,id)=>s.players.find(q=>q.id===id);
 return {reader,standing,called,TITLES,PANTRY};
});
