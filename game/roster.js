// Who is in the ring. One place decides how many knights a brawl has, which
// corner each player takes and how many bots fill the rest.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKRoster=api;})(globalThis,()=>{
 'use strict';
 const FULL=8,CHOICES=['full','few','none'];
 const choice=v=>CHOICES.includes(v)?v:'full';
 // One a side in a heist jams: both carry a pie and neither may swing or score.
 const LEAST={heist:2};
 // Slots 0 to 3 are red and 4 to 7 are blue in a team mode.
 function plan({humans=0,bots='full',mode='',teams=false,split=false}={}){
  const h=Math.max(0,Math.min(FULL,Math.floor(humans)||0)),want=h?choice(bots):'full';
  // With nobody else in the ring, people have to be on opposite sides.
  const apart=teams&&h>1&&(split||want==='none');
  const seats=Array.from({length:h},(_,n)=>apart?(n%2?4:0)+(n>>1):n);
  const blue=seats.filter(s=>s>3).length,most=Math.max(h-blue,blue);
  let slots=Array.from({length:FULL},(_,i)=>i);
  if(want!=='full'&&teams){
   let side=want==='none'?Math.max(LEAST[mode]||1,most):Math.max(2,most);
   // A few bots means at least one. Both sides always have the same number.
   if(want==='few'&&2*side===h)side++;
   side=Math.min(4,side);
   slots=slots.filter(s=>s%4<side);
  }else if(want!=='full'){
   slots.length=Math.min(FULL,want==='none'?Math.max(2,h):h+(h<2?3:2));
  }
  return {want,humans:h,teams,seats,slots,apart,knights:slots.length,bots:slots.length-h,small:slots.length<FULL,guards:teams&&want==='none'&&!!LEAST[mode]&&most<LEAST[mode]};
 }
 const number=['','one','two','three','four','five','six','seven','eight'];
 const some=n=>number[n]+(n===1?' bot':' bots');
 // One short line for the screen where the choice is made.
 function line(p){
  const n=p.humans;
  if(!n||!p.small)return '';
  if(p.guards)return 'A heist needs two a side, so '+some(p.bots)+' will join.';
  if(p.teams&&!p.apart&&n>1)return number[n][0].toUpperCase()+number[n].slice(1)+' of you against '+some(p.bots)+'.';
  if(n===1)return p.bots===1?'You against one bot.':'You and '+some(p.bots)+'.';
  if(!p.bots)return 'Just the '+number[n]+' of you.';
  if(p.want==='none')return 'Just the '+number[n]+' of you. One bot evens the teams.';
  return number[n][0].toUpperCase()+number[n].slice(1)+' of you and '+some(p.bots)+'.';
 }
 // Fewer knights share fewer treats, so nobody wears everything at once.
 const larder=p=>p.small?{gap:Math.min(1.7,1+(FULL-p.knights)*.11),most:p.knights<5?3:4}:{gap:1,most:4};
 // The furthest corner from everybody already standing somewhere.
 function spread(points,n){
  const left=points.slice(),out=[];
  while(out.length<n&&left.length){
   let at=0,best=-1;
   left.forEach((p,i)=>{const d=Math.min(1e9,...out.map(q=>Math.hypot(p.x-q.x,p.y-q.y)));if(d>best+1e-6){best=d;at=i}});
   out.push(left.splice(at,1)[0]);
  }
  return out;
 }
 return {FULL,CHOICES,choice,plan,line,larder,spread};
});
