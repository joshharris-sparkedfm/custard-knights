// Years of baking, trodden into the flags. Painted once under everything the
// watch draws, so no mark, puddle or bird can ever be covered by it.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKKitchenFloor=api;})(globalThis,()=>{
'use strict';
const {sin,cos,sqrt,log,PI,max}=Math,TAU=PI*2;
function dice(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LANES=[240,440,640],DOOR=1180;
function glow(c,x,y,rx,ry,col,alpha){
 c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,col+Math.round(alpha*255).toString(16).padStart(2,'0'));g.addColorStop(.45,col+Math.round(alpha*140).toString(16).padStart(2,'0'));g.addColorStop(1,col+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
// Draw small and enlarge. Every browser blurs that way, and a filter is not needed.
function soft(c,W,H,paint,k=8){
 const small=document.createElement('canvas');small.width=W/k;small.height=H/k;
 const s=small.getContext('2d');s.scale(1/k,1/k);paint(s);
 const keep=c.imageSmoothingQuality;c.imageSmoothingQuality='high';c.drawImage(small,0,0,W,H);c.imageSmoothingQuality=keep;
}
// Lamplight from the row of windows falls across the flags with the cross of the frame
// in it. Four panes, because a row of narrow bars ran together and looked like a curtain.
function windows(c,W,H){
 c.save();c.globalCompositeOperation='screen';
 soft(c,W,H,s=>{
  for(const [x,col,a] of [[160,'255,196,112',.34],[520,'255,196,112',.38],[880,'255,196,112',.38],[280,'96,196,214',.15],[640,'96,196,214',.17],[1000,'96,196,214',.17]]){
   const lean=(640-x)*.05-26,top=172,deep=150;
   for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const wide=30,u=i?4:-4-wide,v=top+[0,64][j],e=v+[55,74][j],at=(px,py)=>[x+px*(1+(py-top)/deep*.34)+lean*(py-top)/deep,py];
    const fade=s.createLinearGradient(0,top,0,top+deep);fade.addColorStop(0,`rgba(${col},${a})`);fade.addColorStop(.5,`rgba(${col},${a*.72})`);fade.addColorStop(1,`rgba(${col},${a*.16})`);
    s.fillStyle=fade;s.beginPath();s.moveTo(...at(u,v));s.lineTo(...at(u+wide,v));s.lineTo(...at(u+wide,e));s.lineTo(...at(u,e));s.fill();
   }
  }
 },4);
 c.restore();
}
function flour(c,R,x,y,rx,ry,amount){
 for(let i=0;i<9;i++){const a=R()*TAU,d=sqrt(R())*.62;glow(c,x+cos(a)*rx*d,y+sin(a)*ry*d,rx*(.32+.4*R()),ry*(.32+.4*R()),'#fff0d8',.085*amount);}
 for(let i=0;i<rx*ry*.05*amount;i++){
  const a=R()*TAU,d=sqrt(-log(max(.02,R())))*.55;
  c.fillStyle=`rgba(255,243,222,${.16+.34*R()})`;c.beginPath();c.arc(x+cos(a)*rx*d,y+sin(a)*ry*d,.4+R()*R()*1.35,0,TAU);c.fill();
 }
}
// Three toes and a heel, one after the other, all the way from the hatch.
function tracks(c,R,x,y,length,drop,ink){
 let left=1;const start=R()*TAU,gap=15+R()*4;
 for(let d=0;d<length;d+=gap){
  const u=d/length,px=x-d,py=y+drop*u+sin(d*.021+start)*13+left*4.6,a=PI+.33*cos(d*.021+start)+(R()-.5)*.3;left=-left;
  c.save();c.translate(px,py);c.scale(1,.78);c.rotate(a);c.globalAlpha=(1-u)*.9;c.strokeStyle=ink;c.lineWidth=2.1;c.lineCap='round';c.beginPath();
  for(const t of [-.55,0,.55]){c.moveTo(0,0);c.lineTo(cos(t)*6.6,sin(t)*6.6)}c.moveTo(0,0);c.lineTo(-3.6,0);c.stroke();c.restore();
 }
}
function boots(c,R,points,ink){
 let left=1;
 for(let i=0;i+1<points.length;i++){
  const [ax,ay]=points[i],[bx,by]=points[i+1],a=Math.atan2(by-ay,bx-ax),n=Math.floor(Math.hypot(bx-ax,by-ay)/27);
  for(let k=0;k<n;k++){const u=(k+.5)/n;c.save();c.translate(ax+(bx-ax)*u-sin(a)*left*6,ay+(by-ay)*u+cos(a)*left*5);left=-left;c.rotate(a+(R()-.5)*.2);c.globalAlpha=.55+.45*R();c.fillStyle=ink;c.beginPath();c.ellipse(2.5,0,5.4,3.2,0,0,TAU);c.fill();c.beginPath();c.ellipse(-6,0,2.7,2.5,0,0,TAU);c.fill();c.restore();}
 }
}
function straw(c,R,x,y,sx,sy,n){
 const tint=['#d9a84c','#c08a38','#edc877','#9c6d2c','#e2b861'];
 for(let i=0;i<n;i++){
  const a=R()*TAU,d=sqrt(-2*log(max(.03,R())))*.72,px=x+cos(a)*sx*d,py=y+sin(a)*sy*d,t=(R()-.5)*2.5,l=5+R()*11,bend=(R()-.5)*6;
  const ex=cos(t)*l,ey=sin(t)*l*.62;
  const stroke=(ox,oy,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(px+ox-ex/2,py+oy-ey/2);c.quadraticCurveTo(px+ox,py+oy+bend,px+ox+ex/2,py+oy+ey/2);c.stroke()};
  c.lineCap='round';c.globalAlpha=.30;stroke(.6,1.4,'#150a17',1.7);c.globalAlpha=.42+.32*R();stroke(0,0,tint[i%5],1+R()*.7);
 }
 c.globalAlpha=1;
}
function scuffs(c,R,n){
 for(let i=0;i<n;i++){
  const x=230+R()*850,y=190+R()*520,r=9+R()*26,a=R()*TAU,w=.5+R()*.9,pale=R()<.62;
  c.strokeStyle=pale?'#d9c9cf':'#160d1c';c.globalAlpha=pale?.07+.07*R():.07+.07*R();c.lineWidth=.7+R()*1.1;c.lineCap='round';
  for(let k=0;k<2+R()*2;k++){c.beginPath();c.ellipse(x,y+k*2.4,r+k*1.5,(r+k*1.5)*.5,a,0,w);c.stroke();}
 }
 c.globalAlpha=1;
}
function crumbs(c,R,x,y,sx,sy,n){
 for(let i=0;i<n;i++){const a=R()*TAU,d=sqrt(R()),px=x+cos(a)*sx*d,py=y+sin(a)*sy*d,r=.7+R()*1.7;c.fillStyle='#120915';c.globalAlpha=.4;c.beginPath();c.ellipse(px+.6,py+1,r*1.1,r*.7,0,0,TAU);c.fill();c.globalAlpha=.85;c.fillStyle=['#d99a4e','#b8722f','#f0c27c'][i%3];c.beginPath();c.ellipse(px,py,r,r*.72,R()*3,0,TAU);c.fill();}
 c.globalAlpha=1;
}
// The feather art belongs to the flock. The floor only decides where they lie.
function paint(c,W,H,feather){
 const R=dice(1047);c.save();c.lineJoin='round';
 // The fire reaches well into the room. Cool moonlight keeps the far side.
 c.globalCompositeOperation='soft-light';glow(c,250,430,740,470,'#ff9a3c',.64);glow(c,DOOR+20,440,470,460,'#6f8cff',.42);
 c.globalCompositeOperation='source-over';
 windows(c,W,H);
 // Three trodden paths, a shade paler where a thousand claws have passed.
 for(const y of LANES)for(let i=0;i<7;i++)glow(c,330+i*118+R()*30,y+26+(R()-.5)*16,120,30+R()*10,'#e6d2cf',.040);
 scuffs(c,R,64);
 for(const [x,y,rx,ry,a] of [[470,176,96,34,1.1],[768,178,104,36,1.1],[1090,170,70,24,.7],[150,196,84,30,.8],[470,706,98,30,.9],[770,708,96,30,.9],[330,452,74,34,.7]])flour(c,R,x,y,rx,ry,a);
 for(let i=0;i<8;i++)flour(c,R,300+R()*720,230+R()*440,34+R()*34,14+R()*14,.34);
 boots(c,R,[[474,184],[420,236],[352,330],[312,404]],'#fff0dc3c');boots(c,R,[[466,700],[420,640],[346,548],[306,478]],'#fff0dc34');
 glow(c,292,446,92,44,'#1a0a10',.36);
 for(const [i,y] of LANES.entries()){
  tracks(c,R,DOOR-92,y+44,330+R()*170,-14+i*9,i===1?'#fff2de78':'#120a1880');
  tracks(c,R,DOOR-104,y+62,190+R()*120,-30,'#fff2de60');tracks(c,R,DOOR-96,y+52,240+R()*150,14,'#120a1870');
  straw(c,R,DOOR-84,y+54,44,15,78);straw(c,R,DOOR-150,y+46,52,17,18);
 }
 crumbs(c,R,470,186,58,16,20);crumbs(c,R,770,188,60,16,20);crumbs(c,R,474,694,58,12,14);crumbs(c,R,772,694,58,12,14);crumbs(c,R,336,446,34,24,12);
 if(feather)for(let i=0;i<17;i++){
  const near=i<12,lane=LANES[i%3],x=near?DOOR-70-R()*150:330+R()*640,y=near?lane+30+R()*44:210+R()*480;
  c.save();c.translate(x,y);c.scale(1,.72);c.rotate(R()*TAU);const s=.25+R()*.08;c.scale(s,s*(R()<.5?-1:1));c.globalAlpha=near?.78:.5;
  const art=feather(['hen','hen','rooster','knight'][i%4],i%2,i%4);c.drawImage(art,-art.width/2,-art.height/2);c.restore();
 }
 c.restore();
}
return {paint,LANES,DOOR};
});
