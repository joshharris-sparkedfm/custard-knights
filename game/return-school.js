// The arena still owns the shield cone, parry window, incoming flight and
// collisions. This drill only stages volleys and recognises their outcomes.
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CKReturnSchool=api;
})(globalThis,()=>{
 'use strict';
 // The two throws use the live Bomb Bag and the arena's actual blast
 // contacts. A near miss is safe but cannot stand in for a return.
 function bombDrill(g,{fire,sound}) {
  const [me,moss,rose]=g.ents;
  let stage='moss',phase,shot,coach,time,feedback,attempts=0,early,clipped,hit;
  function reset(){
   g.bombs.length=0;g.proj.length=0;
   coach=stage==='moss'?moss:rose;
   for(const [i,p] of g.ents.entries()){
    Object.assign(p,{x:[640,890,390][i],y:438,face:p===moss?Math.PI:0,vx:0,vy:0,inv:0,protect:0,spot:0,
     hp:3,flash:0,stun:0,fireCd:0,guard:1.5,guardLock:0,blocking:false,charge:0,holdT:0,
     bashCd:0,atkCd:0,atkBuf:0,dashT:0,dashCd:0,dashBuf:0,dashAtkT:0,swing:0,
     wpn:p===coach?{kind:'bombs',ammo:3,lvl:0}:null});
   }
   phase='ready';feedback='';shot=null;early=clipped=hit=false;
  }
  function blast(p){
   if(!shot?.done)return;
   if(p===me)clipped=true;
   if(p===coach)hit=true;
   p.flash=.14;
  }
  function result(message,success=false){
   feedback=message;phase=success?'clear':'retry';time=success?1.5:2;
   if(success)sound('unlock');
  }
  function tick(dt){
   if(phase==='done')return;
   if(phase==='retry'||phase==='clear'){
    time-=dt;
    if(time>0)return;
    if(phase==='clear'){
     if(stage==='rose'){phase='done';return;}
     stage='rose';
    }
    reset();return;
   }
   if(!shot){
    const dx=coach.x-me.x,dy=coach.y-me.y;
    coach.face=Math.atan2(-dy,-dx);
    if(Math.hypot(me.x-640,me.y-438)>68){phase='centre';return;}
    phase='ready';
    if(!me.blocking||me.bashCd>0||me.atkWas||me.guard<1.15){
     if(me.guard<1.15||me.atkWas||me.bashCd>0)phase='rest';
     return;
    }
    const angle=Math.atan2(dy,dx);
    if(Math.cos(me.face-angle)<.86){phase='turn';return;}
    coach.ai.aimX=me.x+42*Math.cos(angle);
    coach.ai.aimY=me.y+42*Math.sin(angle);
    const index=g.bombs.length;
    fire(coach);shot=g.bombs[index];attempts++;
    if(!shot){result('Missed the throw. Try again.');return;}
    phase='incoming';return;
   }
   if(shot.done){
    if(shot.returned&&shot.owner===me){
     if(clipped)result('Too late. Bash as it lands to clear the blast.');
     else if(stage==='rose'&&!hit)result('Safe! Turn towards Rose and hit it sooner.');
     else result(stage==='moss'?'Clear! Now turn to Rose on the left.':'Right back to Rose!',true);
    }else if(early)result('Too early. Swing when the bomb touches down.');
    else if(me.bashCd>0)result('Keep the bomb in front of your shield. Stay close.');
    else result('Keep holding Block and tap Swing as it lands.');
   }else if(shot.returned)phase='return';
   else if(early&&me.swing<=0)phase='early';
   else if(shot.t>=shot.fl)phase='landed';
   else if(me.bashCd>0)early=true;
  }
  reset();
  return Object.freeze({tick,blast,state:()=>({stage,phase,attempts,feedback,completed:phase==='done'})});
 }
 function create(g,{fire,sound,bombs=false}){
  const [me,coach,partner]=g.ents;
  const marks=[[420,508,0],[860,508,Math.PI],[590,338,Math.PI*.75]];
  Object.assign(coach,{house:'rice',name:'Moss',color:'#329da1',plume:'#9ae1ff',kit:{helm:'great',visor:'closed',metal:'steel',plume:'feather'}});
  Object.assign(partner,{house:'angel',name:'Rose',color:'#c44178',plume:'#ffb2d9',kit:{helm:'great',visor:'closed',metal:'gold',plume:'feather'}});
  // Leave an unobstructed practice lane inside the courtyard.
  for(let r=4;r<=12;r++)for(let c=8;c<=23;c++)g.grid[r][c]='.';
  if(bombs)return bombDrill(g,{fire,sound});
  let stage='catch',phase='ready',time=0,attempts=0,feedback='',bolt=null,aimed=false;
  function reset(){
   g.proj.length=0;
   for(const [i,e] of g.ents.entries()){
    const [x,y,face]=marks[i];
    Object.assign(e,{x,y,face,vx:0,vy:0,inv:0,protect:0,spot:0,hp:3,flash:0,fireCd:0,stun:0,
     dashT:0,dashCd:0,guard:1.5,guardLock:0,charge:0,wpn:i===1?{kind:'crossbow',ammo:4,lvl:1}:null});
   }
   bolt=null;aimed=false;phase='ready';time=attempts?1.45:2.3;feedback='';
  }
  function result(message,success=false){
   feedback=message;
   phase=success?'clear':'retry';time=success?1.65:1.9;
   if(bolt)bolt.life=0;
   if(success)sound('unlock');
  }
  function shield(p,e,timed){
   if(p!==bolt||e!==me||phase!=='incoming')return;
   phase='return';aimed=timed;
  }
  function contact(p,e){
   if(p!==bolt)return;
   e.flash=.14;
   if(phase==='incoming')result('The bolt got through. Face Moss and raise your shield.');
   else if(phase==='return'){
    if(stage==='catch')result('Good block. Now try a bank shot.',true);
    else if(!aimed)result('Too early. Release Block and tap it closer to impact.');
    else if(e===partner)result('Rose caught it! A perfect return.',true);
    else result('Right timing. Turn towards Rose before you block.');
   }
  }
  function tick(dt){
   if(phase==='done')return;
   time-=dt;
   if(phase==='ready'){
    coach.face=Math.atan2(me.y-coach.y,me.x-coach.x);
    // Answer the first raised shield before its normal 1.5 s guard expires.
    // The timed lesson keeps the full lead-in and the real parry window.
    if(stage==='catch'&&me.blocking)time=Math.min(time,.52);
    if(time>0)return;
    attempts++;
    const before=g.proj.length;
    fire(coach);bolt=g.proj[before];
    if(!bolt){result('Back to your mark. Try again.');return;}
    phase='incoming';
   }else if(phase==='incoming'||phase==='return'){
    if(bolt.life>0&&g.proj.includes(bolt))return;
    if(phase==='incoming')result('You dodged it. Stay in the lane and block.');
    else if(stage==='catch')result('Good block. Now try a bank shot.',true);
    else result(aimed?'Good timing. Aim up and right towards Rose.':'Wait a little longer before you block.');
   }else if(time<=0){
    if(phase==='clear'){
     if(stage==='turn'){phase='done';return;}
     stage='turn';
    }
    reset();
   }
  }
  reset();
  return Object.freeze({tick,contact,shield,state:()=>({stage,phase,attempts,feedback,aimed,completed:phase==='done'})});
 }
 return Object.freeze({create});
});
