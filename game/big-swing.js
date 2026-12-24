/* Big swings: hold Swing, or press the big swing button once. Quick Brawl, Horde and Story.
   The Faction Front keeps its own sword (mass-battle.js) and never comes here.
   e.charge keeps the scale it always had, .35 for full, so a friend on an older
   build still sees the right pose, the right bar and the right reach. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKBigSwing=api;})(globalThis,()=>{
 'use strict';
 const FULL=.35,HALF=.175;
 // Seconds. WIND is the whole warning a rival gets. HOLD is how long Swing is held before it starts.
 const WIND=.55,HOLD=.22,EARLY=.35,MERCY=.6,OPEN=.5,FRESH=1;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fill=e=>clamp((e.charge||0)/FULL,0,1),ready=e=>(e.charge||0)>=FULL;

 /* ---------- winding up ---------- */
 // Runs on every step, even through a stumble, so a press is never invented later.
 function press(e,inp,dt){
  const now=!!inp.heavy;
  if(now&&!e.bigWas)e.bigBuf=.25;else if(e.bigBuf>0)e.bigBuf-=dt;
  e.bigWas=now;
 }
 function drop(e){e.charge=0;e.bigGo=false;}
 // Says what just happened: '' nothing, 'hum' it can be heard, 'ready', 'swing', 'down' or 'build'.
 // slow stretches the wind-up. Easier rivals take longer over theirs.
 function step(e,inp,dt,pressed,slow=1){
  if(!(e.charge>0)){
   const held=(inp.atk&&!pressed||inp.heavy)&&e.holdT>HOLD;
   if(e.swing>0||e.atkCd>EARLY||e.blocking||!(e.bigBuf>0||held))return '';
   e.bigGo=e.bigBuf>0||!inp.atk;e.bigBuf=0;e.charge=.001;return 'build';
  }
  const was=e.charge;e.charge=Math.min(1,was+dt*FULL/(WIND*slow));
  // One tap of the button winds all the way up and lets go by itself. Holding it waits.
  if(!(e.bigGo?inp.heavy:inp.atk)){
   if(e.charge>=(e.bigGo?FULL:HALF)){e.bigGo=false;return 'swing';}
   if(!e.bigGo){drop(e);return 'down';}
  }
  return was<FULL&&e.charge>=FULL?'ready':was<FULL*.16&&e.charge>=FULL*.16?'hum':'build';
 }

 /* ---------- landing one ---------- */
 const blows={
  full:Object.freeze({full:true,dmg:2,kb:1180,stun:.36,push:130}),
  half:Object.freeze({full:false,dmg:1,kb:820,stun:.2,push:0})
 };
 const blow=charge=>charge>=FULL?blows.full:blows.half;
 // A shield takes one of the two hearts with it. Nobody is ever sent off from full health, nor by a quick cut
 // and then a big one: whoever had every heart a second ago keeps the last. since: how long ago that was.
 function hearts(b,hp,most,guarded,since=Infinity,giant=false){
  const n=giant?2:guarded?1:b.dmg;return (hp>=most||since<FRESH)&&hp>1?Math.min(n,hp-1):n;
 }
 // How long they are left alone afterwards. Straight from full health, it is the rest of that second.
 const mercy=since=>Math.max(MERCY,FRESH-since);

 // Is any of a body of size r standing on the patch p, and has the blade come round that far yet?
 // Answers like the sword's own contact test, so whoever it meets first is hit first.
 const WIDE=1.4;
 function on(p,x,y,r,swept=2*WIDE){
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),off=Math.atan2(dy,dx)-p.face,a=Math.atan2(Math.sin(off),Math.cos(off));
  if(Math.abs(a)<=WIDE){if(d>p.r+r)return null;}
  else{
   const edge=p.face+Math.sign(a)*WIDE,ex=Math.cos(edge),ey=Math.sin(edge),t=clamp(dx*ex+dy*ey,0,p.r);
   if(Math.hypot(dx-ex*t,dy-ey*t)>r)return null;
  }
  const entry=clamp(a+WIDE-Math.asin(Math.min(1,r/Math.max(1,d))),0,2*WIDE);
  return entry<=swept?{entry,d}:null;
 }

 /* ---------- rivals ---------- */
 // go: how often one is tried, each time a rival thinks. slow: how long they take over it. wait: how long they
 // stand there with it ready. see: how long before they notice yours. poke, dodge: what they then do about it.
 const levels=Object.freeze({
  easy:Object.freeze({go:.035,slow:1.9,wait:.6,see:.6,poke:0,dodge:.12}),
  medium:Object.freeze({go:.07,slow:1.25,wait:.35,see:.42,poke:.25,dodge:.25}),
  hard:Object.freeze({go:0,slow:1.05,wait:.5,see:.26,poke:.5,dodge:.35}),
  steve:Object.freeze({go:0,slow:1,wait:.6,see:.2,poke:.6,dodge:.36})
 });
 // Winding one up. Returns null when there is nothing to do.
 // near: how far a full one reaches this rival. walk: 1 to close in.
 function wind(e,c){
  const ai=e.ai;
  if(!(ai.big>0)&&!(e.charge>0))return null;
  if(!c.foe||c.armed||c.away){ai.big=0;return e.charge>0?{heavy:false,walk:0}:null;}
  if(!(e.charge>0)){
   ai.big-=c.dt;ai.bigWait=0;
   return {heavy:ai.big>0&&(e.atkCd<=EARLY&&e.swing<=0),walk:c.d>c.near?1:0};
  }
  // Let go once they are in reach, or when the arm gives out. Misses are part of the fun.
  if(ready(e))ai.bigWait=(ai.bigWait||0)+c.dt;
  const hold=!(ready(e)&&(c.d<c.near-4||ai.bigWait>c.level.wait));
  if(!hold)ai.big=0;
  return {heavy:hold,walk:c.d>c.near*.72?1:0};
 }
 // Seeing one coming. Nobody reacts before a person could have, and everybody misses some.
 function spot(e,o,c){
  const ai=e.ai,eye=ai.eye;
  if(!(o.charge>0)||c.d>c.far+46){ai.eye=null;return '';}
  if(!eye||eye.id!==o.id){ai.eye={id:o.id,at:c.now,does:null};return '';}
  if(c.now-eye.at<c.level.see)return '';
  if(eye.does===null){const r=c.random();eye.does=r<c.level.poke?'poke':r<c.level.poke+c.level.dodge?'dodge':'';}
  return eye.does;
 }

 /* ---------- drawing ---------- */
 const TAU=Math.PI*2,INK='#2b1230';
 // The patch of floor it will land on fills up from the knight's feet. It is the real reach, so stepping off it is safe.
 function floor(c,p){
  const u=clamp(p.fill,0,1),full=u>=1,a0=p.face-WIDE,a1=p.face+WIDE,beat=p.calm||!full?0:.5+.5*Math.sin(p.clock*26);
  c.save();c.translate(p.x,p.y);c.lineJoin='round';c.lineCap='round';
  const slice=r=>{c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a0,a1);c.closePath();};
  c.globalAlpha=.16+.1*u;c.fillStyle=p.col;slice(p.r);c.fill();
  c.globalAlpha=full?.5+.16*beat:.34;slice(Math.max(p.r*.2,p.r*u));c.fill();
  c.globalAlpha=full?.95:.6+.35*u;c.strokeStyle=INK;c.lineWidth=full?7:5;slice(p.r);c.stroke();
  c.strokeStyle=full?'#fff6d2':p.col;c.lineWidth=full?3.4:2.2;slice(p.r);c.stroke();
  c.restore();
 }
 // A four-pointed glint on the blade. It pops the moment the swing is ready.
 function glint(c,p){
  const age=p.age,pop=p.calm?1:age<.06?.4+1.6*age/.06:age<.17?2-1*(age-.06)/.11:1,r=p.size*pop;
  c.save();c.translate(p.x,p.y);if(!p.calm)c.rotate(Math.sin(p.clock*5)*.18);
  const star=(r,k)=>{c.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU,d=i%2?r*k:r;c.lineTo(Math.cos(a)*d,Math.sin(a)*d);}c.closePath();};
  c.lineJoin='round';star(r,.26);c.strokeStyle=INK;c.lineWidth=5;c.stroke();c.fillStyle='#ffd23c';c.fill();star(r*.62,.3);c.fillStyle='#fffdf0';c.fill();
  c.restore();
 }
 return Object.freeze({FULL,HALF,WIND,HOLD,EARLY,MERCY,OPEN,FRESH,levels,fill,ready,press,step,drop,blow,hearts,mercy,on,wind,spot,floor,glint});
});
