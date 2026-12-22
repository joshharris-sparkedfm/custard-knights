// The results stage. Whoever won stands in the middle, even when that is a
// bot. A knight at this screen who lost stands smaller beside them, sulking
// under a small custard cloud. Presentation only: the score is already settled.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKPodium=api;})(globalThis,()=>{
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 // here: the knights played at this screen, seat order. won: every winner.
 // Returns who to draw, the middle of the stage first.
 function cast(here,won){
  const mine=here.map(e=>({e,won:won.includes(e),here:true})),lost=mine.filter(m=>!m.won);
  // A draw, or everybody here won: the picture is simply of you.
  if(!won.length||here.length&&!lost.length)return mine;
  const local=mine.filter(m=>m.won);if(local.length)return [...local,...lost];
  // The best of the winning side leads. Four sulking friends leave room for one.
  const rank=won.slice().sort((a,b)=>b.score-a.score||a.deaths-b.deaths);
  return [...rank.slice(0,lost.length>2?1:3).map(e=>({e,won:true,here:false})),...lost];
 }
 // Who took it, in words. On a shared screen both sides may be sitting here,
 // so the ones on the step are named and nobody is told the wrong result.
 function sides(here,won){
  const took=here.filter(e=>won.includes(e));
  if(!here.length||!won.length)return '';
  if(took.length===here.length)return ' Your side takes the pie.';
  return took.length?' '+took.map(e=>e.name).join(' and ')+(took.length>1?' take':' takes')+' the pie.':' Not your side this time.';
 }
 // Places on the 800 x 600 stage. The carpet in vigil.webp is an oval around
 // 400, 485, 262 out to each side and 84 to the front and back. Boots stay on it.
 const EVEN=[[],[[400,478,3.85]],[[274,478,3.02],[526,478,3.02]],[[192,478,2.65],[400,506,2.65],[608,478,2.65]],[[319,513,2.13],[481,513,2.13],[205,440,1.917],[595,440,1.917]]];
 const FRONT=[[],[[400,470,3.5]],[[318,470,2.85],[482,470,2.85]],[[400,486,3.02],[280,446,2.4],[520,446,2.4]]];
 const SIDE=[[],[[624,500,2.3]],[[626,494,2.2],[174,494,2.2]],[[628,468,2],[172,468,2],[542,513,1.85]],[[616,456,1.85],[184,456,1.85],[530,513,1.75],[270,513,1.75]]];
 function places(list){
  const won=list.filter(m=>m.won).length,lost=list.length-won;
  if(!won||!lost)return EVEN[list.length].map(([x,y,size])=>({x,y,size}));
  let w=0,l=0;
  return list.map(m=>{const [x,y,size]=m.won?FRONT[won][w++]:SIDE[lost][l++];return {x,y,size}});
 }
 // Head down, shield hanging. Every so often a look across at the winner, then
 // straight back to the floor. side: 1 when the winner is on the viewer's left.
 function sulk(t,i,side,still){
  const cycle=((t+i*1.7)%5.4)/5.4,peek=still?0:ease((cycle-.52)/.07)*(1-ease((cycle-.76)/.09)),sigh=still?0:Math.sin(t*1.5+i);
  return {bow:.98-.62*peek+.05*sigh,glance:side*(-.62*peek+.16*(1-peek)),face:Math.PI*.5-side*.42*(1-peek*1.6)};
 }
 // The dark patch lifts a sulking knight off the candles behind. Every patch
 // goes down before any knight, so nobody's gloom lands on a friend.
 function gloom(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  const dark=c.createRadialGradient(0,58,8,0,58,104);
  dark.addColorStop(0,'#17081ccc');dark.addColorStop(.55,'#17081c8c');dark.addColorStop(1,'#17081c00');
  c.fillStyle=dark;c.fillRect(-104,-46,208,208);
  c.restore();
 }
 // A cloud of its own, with custard in it. Drawn after the knight, so the
 // drips land in front of the helm. art is game/sulk-cloud.webp, 288 x 186.
 function cloud(c,x,y,s,t,still,art){
  c.save();c.translate(x,y+(still?0:Math.sin(t*1.3)*2.2*s));c.scale(s,s);
  for(let i=0;i<4;i++){
   const u=still?(i*.31+.2)%1:(t*(.55+i*.06)+i*.31)%1,dx=[-22,-8,13,28][i],drop=18+u*u*62;
   c.globalAlpha=clamp(u*7)*clamp((1-u)*6);
   c.fillStyle='#a4500b';c.beginPath();c.ellipse(dx,drop,3.5,6.4+u*2,0,0,7);c.fill();
   c.fillStyle='#ffb629';c.beginPath();c.ellipse(dx,drop,2.6,5.4+u*2,0,0,7);c.fill();
   c.fillStyle='#fff0b4';c.beginPath();c.ellipse(dx-.8,drop-1.6,.8,1.9,0,0,7);c.fill();
  }
  c.globalAlpha=1;if(art?.naturalWidth)c.drawImage(art,-48,-34,96,62);
  c.restore();
 }
 return {cast,sides,places,sulk,gloom,cloud};
});
