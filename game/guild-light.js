/* Shared art direction. All random variation is local to the art and replayable.
   Paths, light and ground cover go down before the interactive floor markings. */
(function(root){
'use strict';
const hues={
 grass:['#395b56','#66814c','#b7b953','#e0bb68','#b8ca65'],
 ice:['#2e4679','#547fb1','#94d8ed','#d5ecff','#eeffff'],
 roof:['#74364b','#b05244','#d0734c','#ffab50','#ffc492'],
 factory:['#43344d','#604453','#936458','#c28958','#ffbc6b'],
 bog:['#253352','#336162','#61804a','#8d9f50','#a6d366'],
 dungeon:['#2b203d','#47304c','#795063','#b6674e','#d8894b']
};
function ground(c,w,h,top,t,key){
 const pal=hues[key]||hues.grass;
 const garden=key==='grass'||key==='bog',frost=key==='ice';
 let seed=4627;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 c.save();c.beginPath();c.rect(0,top,w,h-top);c.clip();
 let g=c.createLinearGradient(0,top,w*.26,h);
 g.addColorStop(0,pal[0]);g.addColorStop(.31,pal[1]);g.addColorStop(.58,pal[2]);g.addColorStop(1,pal[0]);
 c.fillStyle=g;c.fillRect(0,top,w,h);
 const cy=(h+top)*.5;
 // Contiguous warm and cool pools break up the playfield at a distance.
 for(let i=0;i<85;i++){
  const x=rng()*w,y=top+rng()*(h-top),r=t*(1+rng()*5),v=pal[rng()<.35?0:2];
  const p=c.createRadialGradient(x,y,0,x,y,r);
  p.addColorStop(0,v+'67');p.addColorStop(1,v+'00');c.fillStyle=p;c.fillRect(x-r,y-r,r*2,r*2);
 }
 if(garden){
  // A pair of worn, curving carriage paths with soft grass verges.
  for(let j=0;j<2;j++){
   const lane=new Path2D(),dy=(j?1:-1)*(h-top)*.24;
   lane.moveTo(0,cy+dy);lane.bezierCurveTo(w*.30,cy+dy*1.3,w*.33,cy-dy*1.25,w*.5,cy);
   lane.bezierCurveTo(w*.67,cy+dy*1.25,w*.70,cy-dy*1.3,w,cy-dy);
   for(let n=0;n<5;n++){
    c.strokeStyle=pal[3]+'1f';c.lineWidth=t*(4.6-n*.75);c.stroke(lane);
   }
  }
 } else {
  // Cut blocks have warm bevels, staggered joints and irregular repairs.
  for(let j=0;j<Math.ceil((h-top)/t);j++)for(let i=-1;i<w/t;i++){
   const x=i*t*1.65+(j%2)*t*.825,y=top+j*t;
   c.fillStyle=(rng()<.5?'#170d27':'#fff2d8')+'0b';c.fillRect(x,y,t*1.65,t);
   c.beginPath();c.roundRect(x+1,y+1,t*1.65-2,t-2,4);
   c.strokeStyle='#21163137';c.lineWidth=1.5;c.stroke();
   c.fillStyle=pal[4]+'3f';c.fillRect(x+5,y+2,t*1.65-10,1.7);
   if(key==='roof'){
    c.strokeStyle='#451c3880';c.lineWidth=2;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+t*.77,y+t*.78,x+t*1.65,y);c.stroke();
   }
  }
 }
 for(let i=0;i<Math.round(w*h/210);i++){
  const x=rng()*w,y=top+rng()*(h-top),r=rng()*t*.14;
  c.fillStyle=pal[rng()<.5?0:4]+(garden?'49':'29');c.beginPath();
  c.moveTo(x,y);c.lineTo(x+r*2,y-r*.3);c.lineTo(x+r*.64,y+r*.51);c.fill();
 }
 for(let i=0;i<130;i++){
  const x=rng()*w,y=top+rng()*(h-top);
  if(garden){
   const flower=rng()<.16;
   for(let j=0;j<9;j++){
    const px=x+(rng()-.5)*t,py=y+(rng()-.5)*t*.63,sz=2+rng()*5;
    c.beginPath();c.moveTo(px,py);c.lineTo(px+(rng()-.5)*12,py-sz);c.lineTo(px+3.2,py-.4);
    c.fillStyle=j%3===1?pal[4]+'bb':pal[0]+'95';c.fill();
    if(flower&&j%3===0){c.fillStyle=j===3?'#ff9174':'#ffdf98';c.fillRect(px,py-sz,3.4,2.8);}
   }
  }else if(frost){
   c.strokeStyle='#daf6ff4d';c.beginPath();c.moveTo(x,y);c.lineTo(x+14,y-16);c.lineTo(x+22,y-15);c.lineTo(x+38,y-31);c.stroke();
  }else if(key==='factory'){
   for(let j=0;j<3;j++){c.fillStyle='#30203966';c.fillRect(x+6*j,y,3,3);c.fillStyle='#ffb57877';c.fillRect(x+6*j,y+3,3,1);}
  }
 }
 // Side light falling through the rafters.
 c.globalCompositeOperation='screen';
 for(let i=0;i<9;i++){
  const x=i*w/8+rng()*60,d=t*(.4+rng()*2.55);
  g=c.createLinearGradient(x,top,x*.92,h);g.addColorStop(0,pal[4]+'39');g.addColorStop(.84,pal[4]+'00');
  c.fillStyle=g;c.beginPath();c.moveTo(x,top);c.lineTo(x+d,top);c.lineTo(x+d*2+w*.29,h);c.lineTo(x+w*.29,h);c.fill();
 }
 c.restore();
}
function light(c,w,h,key){
 const pal=hues[key]||hues.grass;
 c.save();
 const g=c.createRadialGradient(.51*w,h*.45,h*.19,w*.5,h*.45,w*.6);g.addColorStop(0,'#23113300');g.addColorStop(.65,'#21143710');g.addColorStop(1,'#1b123ba0');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 c.globalCompositeOperation='screen';
 for(let j=0;j<4;j++)root.CKGilded.glow(c,(j+.5)*w/4,h*.12,w*.14,pal[4]+'66');
 c.restore();
}
const shades=new WeakMap();
function armour(c,s){
 let gradient=shades.get(c);
 if(!gradient){
  gradient=c.createLinearGradient(s*.26,s*.1,s*.69,s*.89);
  for(const [i,v] of [[0,'#fffcb260'],[.21,'#ffcf6320'],[.44,'#fff5d000'],[.64,'#42154d0d'],[.81,'#2a14443d'],[1,'#210e3266']])gradient.addColorStop(i,v);
  shades.set(c,gradient);
 }
 c.globalCompositeOperation='source-atop';c.fillStyle=gradient;c.fillRect(0,0,s,s);c.globalCompositeOperation='source-over';
}
// Shadows use this animation frame's alpha, including the worn helm and cape.
// Reuse one small mask. A pooled colour frame can be overwritten at any moment.
let mask;
function cast(c,frame,anchor,scale,mirror){
 if(!mask){
  const el=document.createElement('canvas');el.width=el.height=80;
  mask=el.getContext('2d');
 }
 mask.clearRect(0,0,80,80);mask.drawImage(frame,0,0,80,80);
 mask.globalCompositeOperation='source-in';mask.fillStyle='#190d30';mask.fillRect(0,0,80,80);
 mask.globalCompositeOperation='source-over';
 c.save();c.globalAlpha*=.32;c.transform(mirror?-.91:.91,.02,-.47,-.24,0,0);
 const width=frame.width*scale;c.drawImage(mask.canvas,-width*.5,-anchor*scale,width,width);c.restore();
}
function air(c,w,h,key,time){
 if(!time||!Number.isFinite(time))return;
 const frost=key==='ice',fire=key==='dungeon'||key==='factory',night=key==='bog';
 c.save();
 const band=w*.092;
 for(let i=0;i<4;i++){
  const x=(i*.31+.04+.05*Math.sin(time*.19+i*1.92))*w;
  c.save();c.transform(1,0,.41,1,x,0);
  const g=c.createLinearGradient(-band,0,band,0);
  g.addColorStop(0,'#23153100');g.addColorStop(.52,'#27173d14');g.addColorStop(1,'#23153100');
  c.fillStyle=g;c.fillRect(-band,0,2*band,h);c.restore();
 }
 for(let j=0;j<Math.min(86,w/25);j++){
  const v=.7+(j%7)*.12,u=time*v,phase=j*2.4+u;
  const x=(j*417.35+u*18+w+19*Math.sin(phase*.75))%w;
  const y=(j*113.77+(frost?30:night?3:fire?43:17)*u)%h;
  c.save();c.translate(x,night||fire?h-y:y);c.rotate(.9+.43*Math.sin(phase));
  c.globalAlpha=.19+.48*(.5+.5*Math.sin(phase));
  c.fillStyle=frost?'#edfaff':night?'#fff499':fire?'#ffac44':j%2?'#ffdc76':'#fff1c6';
  if((fire||night)&&j%3===0)root.CKGilded.glow(c,0,0,13);
  c.beginPath();c.moveTo(-1.4,0);c.quadraticCurveTo(0,-4,1.4,-2);c.lineTo(.35,3.7);c.closePath();c.fill();
  c.restore();
 }
 c.restore();
}
root.CKGuildLight={ground,light,armour,cast,air};
})(window);
