// Where a bonked knight goes next: cartwheeling into a wall, or over the horizon.
// Presentation only. The knockout has already been scored when this starts.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKSendOff=api;})(globalThis,()=>{
 'use strict';
 const GRAVITY=1250,LAND=.42,SKY=1.15;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const BIG=new Set(['heavy','bombs','bomb','mine','cannon','blob','catapult','meteor','steve','hotpie','flop']);
 // Big hits usually go over the horizon. A plain sword manages it now and then.
 function kind(src,power,roll){
  if(BIG.has(src))return roll<.55?'sky':'tumble';
  return power>900&&roll<.3||roll<.07?'sky':'tumble';
 }
 function launch({x,y,vx=0,vy=0,kind='tumble',calm=false}){
  let speed=Math.hypot(vx,vy),dx=vx,dy=vy;if(speed<1){dx=1;dy=0;speed=1}dx/=speed;dy/=speed;
  const pace=clamp(speed,230,600),side=dx<0?-1:1;
  if(kind==='sky')return {kind,x,y,z:14,vx:dx*pace*.55,vy:dy*pace*.2,vz:600,rot:0,vr:calm?0:side*15,size:1,age:0,bounces:0,done:false};
  return {kind:'tumble',x,y,z:14,vx:dx*pace,vy:dy*pace,vz:calm?250:330+pace*.2,rot:0,vr:calm?0:side*(9+pace*.009),size:1,age:0,bounces:0,done:false};
 }
 // Returns what happened, so the arena can add the noise and the dust.
 function step(b,dt,box){
  if(b.done||!(dt>0))return null;
  b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;let news=null;
  if(b.kind==='sky'){
   b.vz-=300*dt;b.z+=b.vz*dt;b.size=Math.max(.06,1-b.age/SKY*.94);
   if(b.age>=SKY){b.done=true;return 'twinkle'}
   return null;
  }
  if(b.x<box.left||b.x>box.right){b.x=clamp(b.x,box.left,box.right);b.vx*=-.62;b.vr*=-1;news='wall'}
  if(b.y<box.top||b.y>box.bottom){b.y=clamp(b.y,box.top,box.bottom);b.vy*=-.62;news='wall'}
  b.vz-=GRAVITY*dt;b.z+=b.vz*dt;
  if(b.z<=0&&b.vz<0){
   b.z=0;b.bounces++;
   if(b.bounces>2||-b.vz*LAND<70){b.done=true;return 'land'}
   b.vz*=-LAND;b.vx*=.6;b.vy*=.6;b.vr*=.75;news='bounce';
  }
  return news;
 }
 return {kind,launch,step,BIG,SKY};
});
