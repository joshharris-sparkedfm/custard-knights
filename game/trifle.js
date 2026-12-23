'use strict';
// Custard, toppings and party tricks. One sheet, baked by art/blender/trifle.py.
// Everything here is paint. It reads the match and never changes it.
window.CKTrifle=(()=>{
const TAU=Math.PI*2,{sin,cos,max,min,floor}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),hash=n=>{const v=sin(n*127.1+31.7)*43758.5453;return v-floor(v);};
const sheet=new Image();sheet.src='game/trifle.webp';
const ready=()=>sheet.naturalWidth===1024&&sheet.naturalHeight===2192;
const blit=(c,s,x,y,w,h)=>c.drawImage(sheet,s[0],s[1],s[2],s[3],x,y,w,h);

// Soft light and fog are painted once at a small size and stretched.
const soft={};
function paint(key,w,h,draw){
 if(soft[key])return soft[key];
 const t=document.createElement('canvas');t.width=w;t.height=h;draw(t.getContext('2d'),w,h);return soft[key]=t;
}

/* ---------- custard ---------- */
// Sheet x, y, w, h, then the middle of the pool and half its width.
const pools=[[0,0,624,416,308,200,205],[624,0,400,208,209,97,111],[624,208,400,208,203,99,113],[0,416,336,208,162,99,93],[336,416,336,208,155,106,104],[672,416,336,208,164,99,110]];
// A splat lands flat, overshoots and settles. Keyed by place, because a guest
// is sent a fresh list of splats many times a second.
const landed=new Map();
function landing(x,y,clock){
 const key=Math.round(x)+'|'+Math.round(y);let at=landed.get(key);
 if(at===undefined||clock<at||clock-at>14){
  at=clock;if(landed.size>80)for(const [k,v] of landed)if(clock<v||clock-v>14)landed.delete(k); // Only forget the dry ones.
  landed.set(key,at);
 }
 return clock-at;
}
// A small splat is only a thumbnail in play, so it gets a dark rim, a shaded belly and
// a wet highlight. Turned over first and lit afterwards: the lamp never changes sides.
const EDGE=12;
const splat=(i,flip)=>paint('splat'+i+flip,(pools[i][2]+EDGE*2)*.75,(pools[i][3]+EDGE*2)*.75,c=>{
 const p=pools[i],w=p[2]+EDGE*2,h=p[3]+EDGE*2,x=flip?w-EDGE-p[4]:EDGE+p[4],y=EDGE+p[5],R=p[6];
 const lay=(a,b)=>{c.save();if(flip){c.translate(w,0);c.scale(-1,1);}blit(c,[p[0]+3,p[1]+3,p[2]-6,p[3]-6],EDGE+3+(flip?-a:a),EDGE+3+b,p[2]-6,p[3]-6);c.restore();}; // Trimmed, or the next splat along bleeds in.
 const glow=(a,b,rx,ry,tint)=>{c.save();c.translate(x+a*R,y+b*R);c.rotate(-.3);c.scale(rx*R,ry*R);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,tint);g.addColorStop(.55,tint);g.addColorStop(1,tint.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();};
 c.scale(.75,.75);for(let k=0;k<14;k++)lay(7.5*cos(k*TAU/14),7.5*sin(k*TAU/14));
 c.globalCompositeOperation='source-in';c.fillStyle='#6d330b';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';lay(0,0);
 c.globalCompositeOperation='source-atop';const g=c.createLinearGradient(x-R*.25,y-R*.5,x+R*.25,y+R*.6);
 g.addColorStop(0,'#fff3a800');g.addColorStop(.52,'#f0a02c00');g.addColorStop(1,'#d97a12b8');c.fillStyle=g;c.fillRect(0,0,w,h);
 glow(-.3,-.24,.52,.25,'#fff6c0a6');glow(-.4,-.29,.26,.085,'#fffef4ff');glow(-.02,-.36,.07,.05,'#fffef4f0');
});
function puddle(c,x,y,r,seed,age=9,large=false){
 if(!ready())return false;
 const i=large?0:1+floor(hash(seed)*5),p=pools[i],k=r*1.14/p[6],u=clamp(age/.34),flip=!large&&hash(seed+4)>=.5;
 const spread=u<1?.3+.7*(1-(1-u)**3)+.16*sin(u*Math.PI):1,squash=u<1?1-.12*sin(u*TAU):1;
 c.save();c.translate(x,y);c.scale(k*spread,k*spread*squash);
 if(large)blit(c,p,-p[4],-p[5],p[2],p[3]);
 else c.drawImage(splat(i,+flip),(flip?p[4]-p[2]:-p[4])-EDGE,-p[5]-EDGE,p[2]+EDGE*2,p[3]+EDGE*2);
 c.restore();return true;
}
// Rims are laid in half cells: straight runs, outer corners and inner corners.
// Any shape of pool closes up with a round lip. Returns sheet x and y.
const RIM=1152,HOLE=[784,624];
function rim(ok,col,row,u,v){
 const side=!ok(col+u,row),end=!ok(col,row+v),k=40*(1+floor(hash(col*7.3+row*3.1+u*1.7+v*.9)*6));
 if(side&&end)return [u<0?0:280,RIM+(v<0?0:280),'corner'];
 if(side)return [u<0?0:280,RIM+k,'side'];
 if(end)return [k,RIM+(v<0?0:280),'end'];
 return ok(col+u,row+v)?null:[HOLE[0]+(u<0?120:0),HOLE[1]+(v<0?120:0),'inner'];
}
// Custard for one cell, if ok() says its neighbours match. The surface repeats
// every twelve cells by eight. It stops short of a bank, under the lip.
function pourCell(c,ok,q,r,T,OY){
 if(!ready())return false;
 const h=T/2,lip=T*.1,scale=64/T,x=q*T,y=OY+r*T,sx=8+q%12*64,sy=632+r%8*64,edges=[];
 const fill=(a,b,w,d)=>c.drawImage(sheet,sx+a*scale,sy+b*scale,w*scale,d*scale,x+a,y+b,w,d);
 for(const v of [-1,1])for(const u of [-1,1]){const e=rim(ok,q,r,u,v);if(e)edges.push([u,v,e]);}
 if(!edges.length){fill(0,0,T,T);return true;}
 for(const v of [-1,1])for(const u of [-1,1]){
  const kind=edges.find(e=>e[0]===u&&e[1]===v)?.[2][2],a=u<0?0:h,b=v<0?0:h;
  const near=kind==='side'||kind==='corner'?lip:0,far=kind==='end'||kind==='corner'?lip:0;
  if(kind==='inner'){fill(a,v<0?lip:h,h,h-lip);fill(u<0?lip:h,v<0?0:T-lip,h-lip,lip);continue;}
  fill(u<0?a+near:a,v<0?b+far:b,h-near,h-far);
 }
 for(const [u,v,e] of edges)c.drawImage(sheet,e[0],e[1],40,40,x+(u<0?0:h),y+(v<0?0:h),h,h);
 return true;
}
// The whole flood goes down in a few big sheets and is then cut back to the lips.
// Laying it cell by cell would show the joins.
function pour(c,ok,{cols,rows,T,OY}){
 if(!ready())return false;
 const h=T/2,lip=T*.1,over=T/64,lips=[];
 for(let y=0;y<rows;y+=8)for(let x=0;x<cols;x+=12)c.drawImage(sheet,7,631,770,514,x*T-over,OY+y*T-over,12*T+over*2,8*T+over*2);
 for(let r=0;r<rows+8;r++)for(let q=0;q<cols+12;q++){
  const x=q*T,y=OY+r*T;
  if(q>=cols||r>=rows||!ok(q,r)){c.clearRect(x,y,T,T);continue;}
  for(const v of [-1,1])for(const u of [-1,1]){
   const e=rim(ok,q,r,u,v);if(!e)continue;
   const a=x+(u<0?0:h),b=y+(v<0?0:h),kind=e[2];lips.push([e,a,b]);
   if(kind!=='end')c.clearRect(u<0?x:x+T-lip,kind==='inner'?(v<0?y:y+T-lip):b,lip,kind==='inner'?lip:h);
   if(kind==='end'||kind==='corner')c.clearRect(a,v<0?y:y+T-lip,h,lip);
  }
 }
 c.clearRect(-over,OY-over,cols*T+over*2,over);c.clearRect(-over,OY-over,over,rows*T+over*2);
 for(const [e,a,b] of lips)c.drawImage(sheet,e[0],e[1],40,40,a,b,h,h);
 return true;
}
// Cut a round hole for a plinth, with a dip at the brass and a bright lip outside it.
function lap(c,x,y,T){
 const ring=(k,w,col)=>{c.beginPath();c.ellipse(x,y+T*.03,T*.6*k,T*.5*k,0,0,TAU);if(!w)return c.fill();c.lineWidth=T*w;c.strokeStyle=col;c.stroke();};
 c.save();c.globalCompositeOperation='destination-out';ring(1,0);c.globalCompositeOperation='source-atop';
 ring(1.13,.12,'#e09a2c80');ring(1.05,.1,'#a8621cc0');ring(1.16,.035,'#fff0b4d0');c.restore();
}
// The Custard Bog has four deep pools, all one shape turned over. Each is a single
// casting laid over its slow tiles. Any other plan is poured a tile at a time.
const POOL=['mm...','mm...','mmm..','.mmm.','...mm','....m'];
function bogPools(at,cols,rows){
 const out=[];
 for(const down of [0,1])for(const across of [0,1]){
  const left=across?cols-11:6,top=down?rows-7:1;
  for(let r=0;r<6;r++)for(let q=0;q<5;q++)
   if((at(left+(across?4-q:q),top+(down?5-r:r))==='m')!==(POOL[r][q]==='m'))return null;
  out.push([left,top,across,down]);
 }
 return out;
}
function drawBog(c,at,{cols,rows,T,OY}){
 const plan=ready()&&bogPools(at,cols,rows);if(!plan)return false;
 for(const [left,top,across,down] of plan){
  c.save();c.translate((left+(across?5:0))*T,OY+top*T);c.scale(across?-T/80:T/80,T/80);
  c.drawImage(sheet,down*512,1616,512,576,-56,-48,512,576);c.restore();
 }
 return true;
}
// Bubbles swell in fixed places, go pop, and leave a ring. t of 0 holds them.
function simmer(c,ok,t,alpha,{T,OY,W,H}){
 if(!ready())return;
 for(let i=0;i<26;i++){
  const beat=t?t*(.34+.2*hash(i))+hash(i+40):.3+.4*hash(i),n=floor(beat),u=beat-n;
  const x=T+hash(i*3.1+n*7.7)*(W-2*T),y=OY+T+hash(i*5.3+n*4.9)*(H-OY-2*T),q=floor(x/T),r=floor((y-OY)/T);
  if(!ok(q,r)||!ok(floor((x-12)/T),r)||!ok(floor((x+12)/T),r)||!ok(q,floor((y-OY-10)/T))||!ok(q,floor((y-OY+10)/T)))continue;
  const big=13+15*hash(i+9),popped=u>.86,k=popped?1+(u-.86)*3.4:.25+.75*min(1,u*1.5);
  c.globalAlpha=alpha*(popped?(1-u)/.14:min(1,u*5));
  blit(c,popped?[944,688,64,64]:[944,624,64,64],x-big*k*.5,y-big*k*.44,big*k,big*k*.88);
 }
 c.globalAlpha=alpha;
}
// A soft fold opens behind anyone who wades, lit along its upper edge.
const wash=()=>paint('wash',160,96,c=>{
 for(let i=0;i<46;i++){
  const u=i/45,x=150-140*u,d=11+27*u**.8,fat=(3.2+5*sin(u*Math.PI))*(1-u*.35),a=sin(min(1,u*3.4)*1.571)*(1-u)**1.15;
  for(const k of [-1,1])for(const [tint,lift,wide,deep] of [['196,112,22',2.6,1.25,.34],['255,214,104',0,1,.6],['255,250,214',-2.2,.52,.92]]){
   const g=c.createRadialGradient(x,48+k*d+lift,0,x,48+k*d+lift,fat*wide);g.addColorStop(0,`rgba(${tint},${a*deep*.5})`);g.addColorStop(1,`rgba(${tint},0)`);
   c.fillStyle=g;c.fillRect(x-12,30+k*d,24,36);
  }
 }
});
function wake(c,x,y,vx,vy,speed){
 const w=30+min(34,speed*.12);c.save();c.globalAlpha*=clamp((speed-30)/90)*.95;c.translate(x,y);c.scale(1,.72);c.rotate(Math.atan2(vy/.72,vx));
 c.drawImage(wash(),-w+4,-w*.36,w,w*.72);c.restore();
}
const collar=(c,x,y,w)=>ready()&&blit(c,[784,928,176,96],x-w*.5,y-w*.25,w,w*.545);
// Custard on the helmet. It lands, runs down and slides off.
function dollop(c,x,y,w,left){
 if(!ready())return false;
 c.save();c.globalAlpha*=min(1,left*1.6);const run=1+.34*clamp(1-left/2.5);
 blit(c,[784,784,144,144],x-w*.5,y-w*.32,w,w*run);c.restore();return true;
}

/* ---------- toppings ---------- */
const crown=(c,x,top,w,tilt=0)=>{
 if(!ready())return false;
 c.save();c.translate(x,top+w*.9);c.rotate(tilt);c.fillStyle='rgba(66,18,22,.34)';c.beginPath();c.ellipse(0,-w*.1,w*.44,w*.115,0,0,7);c.fill();blit(c,[320,1320,160,144],-w*.5,-w*.9,w,w*.9);c.restore();return true;
};
// A studded collar, in a rear and a front half so the wearer stands inside it.
function belt(c,r,y,turn,front){
 if(!ready())return false;
 const i=(floor(turn*6)%6+6)%6+(front?6:0),w=r*3.3,k=w/172;
 blit(c,[320+i%4*172,1152+floor(i/4)*56,172,56],-w*.5,y-(front?14:46)*k,w,56*k);return true;
}
// A peel is yellow, and so is the custard it lies in, so it carries a dark edge.
const peelInk=i=>paint('peel'+i,152,112,c=>{
 const cell=[480+i*136,1320,136,96];
 for(let k=0;k<16;k++)blit(c,cell,8+5.6*cos(k*TAU/16),8+5.6*sin(k*TAU/16),136,96);
 c.globalCompositeOperation='source-in';c.fillStyle='#3a1409';c.fillRect(0,0,152,112);
 c.globalCompositeOperation='source-over';blit(c,cell,8,8,136,96);
});
function peel(c,x,y,a,left=9){
 if(!ready())return false;
 c.save();c.globalAlpha*=min(1,left);
 c.fillStyle='rgba(58,20,9,.42)';c.beginPath();c.ellipse(x+1.5,y+4,19,8.5,0,0,7);c.fill();
 c.drawImage(peelInk(floor(a/TAU*8+8)%4),x-23.5,y-22.5,47,34.6);c.restore();return true;
}
function bees(c,x,y,t,still=false){
 if(!ready())return false;
 const swarm=[];
 for(let i=0;i<6;i++){
  const home=i*2.39996,a=t*(6+i%3)+i*1.7,wide=7+i*3.4;
  swarm.push([cos(home)*wide+cos(a)*9,sin(home)*wide*.62+sin(a*1.3)*6,-sin(a)*(6+i%3)*9,i]);
 }
 c.fillStyle='rgba(24,10,26,.2)';
 for(const [px,py] of swarm){c.beginPath();c.ellipse(x+px,y+5+py*.5,5,2.2,0,0,7);c.fill();}
 swarm.sort((a,b)=>a[1]-b[1]);
 for(const [px,py,vx,i] of swarm){
  c.save();c.translate(x+px,y-12+py);if(vx<0)c.scale(-1,1);
  blit(c,[464+(still?0:floor(t*34+i)%2)*88,1472,88,96],-13,-16,26,28.4);c.restore();
 }
 return true;
}

/* ---------- the arena joins in ---------- */
const pool=tint=>paint('pool'+tint,128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,tint+'ee');g.addColorStop(.42,tint+'8c');g.addColorStop(.76,tint+'24');g.addColorStop(1,tint+'00');
 c.fillStyle=g;c.fillRect(0,0,128,128);
});
// One tile of the mirror ball, thrown on the floor.
const fleck=tint=>paint('fleck'+tint,48,48,c=>{
 // Soft edges from stacked diamonds: Safari's canvas ignores its blur filter.
 c.fillStyle=tint;c.globalAlpha=.3;
 for(let i=0;i<7;i++){const k=1.24-.09*i;c.beginPath();c.moveTo(24,24-12*k);c.lineTo(24+14*k,24);c.lineTo(24,24+12*k);c.lineTo(24-14*k,24);c.fill();}
});
// Bright at the lamp, gone by the floor, and feathered down both sides.
const beam=tint=>paint('beam'+tint,64,256,c=>{
 for(let y=0;y<256;y++){
  const u=y/255,half=3+29*u,a=(1-u)**1.35*min(1,u*14),g=c.createLinearGradient(32-half,0,32+half,0);
  const hex=v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0');
  g.addColorStop(0,tint+'00');g.addColorStop(.5,tint+hex(a));g.addColorStop(1,tint+'00');c.fillStyle=g;c.fillRect(32-half,y,half*2,1.2);
 }
});
// Clear in the middle, coloured at the edge of the picture.
const edge=(tint,start)=>paint('edge'+tint+start,192,120,(c,w,h)=>{
 c.scale(w/2,h/2);c.translate(1,1);const g=c.createRadialGradient(0,0,start,0,0,1.36);
 g.addColorStop(0,tint+'00');g.addColorStop(.34,tint+'30');g.addColorStop(.7,tint+'a6');g.addColorStop(1,tint+'f2');c.fillStyle=g;c.fillRect(-1,-1,2,2);
});
const gust=()=>paint('gust',256,24,c=>{
 for(let y=0;y<24;y++){
  const a=Math.exp(-(((y-12)/4.4)**2)),g=c.createLinearGradient(0,0,256,0),hex=v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0');
  g.addColorStop(0,'#fff6e000');g.addColorStop(.72,'#fff6e0'+hex(a*.5));g.addColorStop(.95,'#ffffff'+hex(a*.95));g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,y,256,1);
 }
});
// A gale that is not allowed to move still has to say which way it shoves.
const arrow=()=>paint('arrow',192,72,c=>{
 const shape=()=>{c.beginPath();c.moveTo(8,36);c.lineTo(112,25);c.lineTo(112,8);c.lineTo(182,36);c.lineTo(112,64);c.lineTo(112,47);c.closePath();};
 c.lineJoin='round';shape();c.strokeStyle='#1c0b26b0';c.lineWidth=9;c.stroke();
 const g=c.createLinearGradient(8,0,182,0);g.addColorStop(0,'#fff6e000');g.addColorStop(.45,'#fff6e0b8');g.addColorStop(1,'#fffdf2');
 c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.fill();c.globalCompositeOperation='source-over';c.fillStyle=g;c.fill();
});
// Two tricks and a pudding tint the whole picture: flat colour, then the edges.
// They reach the edge of the screen, not the edge of the arena, so there is no seam.
const washes={
 mirror:{flat:['#4a1fb0',.2],low:[['#5b1fd0',.52,.95],['#a45bff',.8,.42,.08]],high:[['#7a35f0',.86,.4]]},
 slowmo:{flat:['#0b3f9c',.16],low:[['#0f5fd8',.5,.95],['#5fc4ff',.82,.4]],high:[['#2f86ee',.86,.42]]},
 jelly:{flat:['#ff2f74',.24],low:[],high:[['#ff3f86',.8,.4]]}};
const washing=s=>[[s.ev?.kind,s.ev,3],[s.mayhem?.kind,s.mayhem,4]].filter(([k])=>washes[k]).map(([k,o,quick])=>[washes[k],fade(o,quick)]);
function tint(c,s,w,a,layer){
 const v=s.screen||s.view,t=s.still?0:s.t;c.save();
 if(layer==='low'&&w.flat){c.globalAlpha=a*w.flat[1];c.fillStyle=w.flat[0];c.fillRect(v.x,v.y,v.w,v.h);}
 w[layer].forEach(([hue,start,deep,beat=0],i)=>{if(i)c.globalCompositeOperation='lighter';c.globalAlpha=a*(deep+beat*sin(t*2.2));c.drawImage(edge(hue,start),v.x,v.y,v.w,v.h);});
 c.restore();
}
// The frame beside the arena takes the same colour.
function surround(c,s){
 const on=washing(s),v=s.screen;if(!on.length||v.x>=0&&v.y>=0&&v.x+v.w<=s.W&&v.y+v.h<=s.H)return;
 c.save();c.beginPath();c.rect(v.x,v.y,v.w,v.h);c.rect(0,0,s.W,s.H);c.clip('evenodd');
 for(const [w,a] of on)for(const layer of ['low','high'])tint(c,s,w,a,layer);
 c.restore();
}
const lights=['#ff3f6e','#21d8c6','#8f5bff','#ffc02e','#ff5fd0','#3f9bff'];
const fade=(e,quick=3)=>clamp(min((e.max-e.t)*quick,e.t*quick));
// s: {ev,mayhem,t,still,W,H,OY,T,view:{x,y,w,h},ents}. The clock stands still
// whenever flashing or shaking has been turned off, so nothing here can move.
function under(c,s){
 const t=s.still?0:s.t,{W,H,OY}=s,ev=s.ev,m=s.mayhem;
 for(const [w,a] of washing(s))tint(c,s,w,a,'low');
 if(ev?.kind==='disco'){
  const a=fade(ev);c.save();c.globalAlpha=a*.36;c.fillStyle='#180a38';c.fillRect(0,OY,W,H-OY);
  c.globalCompositeOperation='lighter';
  lights.forEach((tint,i)=>{
   const p=t*(.62+.07*i)+i*TAU/6,x=W*(.5+.36*cos(p)),y=OY+(H-OY)*(.5+.32*sin(p*1.31+i)),w=W*(.2+.022*sin(t*1.7+i*2));
   c.globalAlpha=a*(.6+.12*sin(t*3.1+i*1.7));c.drawImage(pool(tint),x-w,y-w*.7,w*2,w*1.4);
  });
  // Flecks from the mirror ball run round the floor in rings.
  for(let i=0;i<70;i++){
   const ring=1+i%6,b=i*2.39996+t*.42*(ring%2?1:-1),d=ring/6.2,x=W*(.5+.52*d*cos(b)),y=OY+(H-OY)*(.5+.56*d*sin(b)),w=11+ring*2.4;
   if(y<OY+8||y>H-8)continue;
   c.globalAlpha=a*(.4+.36*hash(i));c.drawImage(fleck(i%3?'#fff1d6':lights[i%6]),x-w,y-w*.5,w*2,w);
  }
  c.restore();
 }else if(ev?.kind==='jelly'){
  const a=fade(ev);c.save();
  // The sheen on a turned out jelly, sliding as the plate tips.
  c.globalCompositeOperation='lighter';
  for(let i=0;i<5;i++){
   const x=W*(.12+.19*i+.03*sin(t*1.9+i*1.3)),y=OY+(H-OY)*(.28+.44*hash(i+3)+.03*cos(t*2.3+i)),w=W*(.13+.05*hash(i+7));
   c.globalAlpha=a*.32;c.drawImage(pool('#ff8fb8'),x-w,y-w*.36,w*2,w*.72);
   c.globalAlpha=a*.3;c.drawImage(pool('#ffe9f2'),x-w*.62,y-w*.2,w*.8,w*.17);
  }
  c.restore();
 }
 if(m?.kind==='gust')blow(c,s,t,0);
}
const span=s=>s.H-s.OY+240;
// Low flour and long gusts go by the boots. Leaves and napkins go over the top.
function blow(c,s,t,high){
 const {W,H,OY,mayhem:m}=s,a=fade(m),across=m.dx!==0,far=across?W+240:span(s),way=across?m.dx:m.dy,turn=Math.atan2(m.dy,m.dx);
 const at=(i,speed)=>{
  const run=t?t*speed/far+hash(i*1.7):hash(i*1.7),lap=floor(run),u=run-lap,p=(way>0?u:1-u)*far-120,o=hash(i*3.3+lap*5.1);
  return across?[p,OY+30+o*(H-OY-50)]:[24+o*(W-48),OY+p];
 };
 // A phone sees part of the hall at a time, so it gets more of everything.
 const v=s.view,close=v.w<W*.8?1.9:1,seen=(x,y,pad)=>x>v.x-pad&&x<v.x+v.w+pad&&y>v.y-pad&&y<v.y+v.h+pad;
 c.save();
 if(!high&&!t)for(let i=0,y=OY+70;y<H-30;i++,y+=112)for(let x=70+i%2*105;x<W-40;x+=210){
  if(!seen(x,y,60))continue;c.globalAlpha=a*.9;c.save();c.translate(x,y);c.rotate(turn);c.drawImage(arrow(),-46,-17.25,92,34.5);c.restore();
 }
 if(!high){
  for(let i=0;i<11*close;i++){
   const [x,y]=at(i+60,430+90*hash(i)),w=62+52*hash(i+8);if(!seen(x,y,w*2))continue;
   c.globalAlpha=a*(.58+.27*hash(i+2));c.save();c.translate(x,y);c.rotate(turn);c.drawImage(pool('#ffe9c4'),-w*1.5,-w*.34,w*2.2,w*.68);c.restore();
  }
  for(let i=0;i<20*close;i++){
   const [x,y]=at(i+20,860+240*hash(i+5)),w=150+130*hash(i+3);if(!seen(x,y,w))continue;
   c.globalAlpha=a*(.42+.4*hash(i+1));c.save();c.translate(x,y);c.rotate(turn+.05*sin(i*2.1));c.drawImage(gust(),-w,-7,w,14);c.restore();
  }
 }else if(ready()){
  for(let i=0;i<50*close;i++){
   const cloth=i%5===4,[x,y]=at(i,(cloth?330:410)+190*hash(i+4)),n=i%4,lift=11*sin(t*5.1+i*2.3),w=cloth?37:29+11*hash(i+6);if(!seen(x,y,50))continue;
   const src=cloth?[640+floor(i/5)%3*84,1528,84,88]:[640+n*72+(n?12:0),1472,n?72:84,56],flip=t?cos(t*(3.7+2*hash(i))+i):.8;
   c.globalAlpha=a*.2;c.fillStyle='#1a0c1e';c.beginPath();c.ellipse(x,y+22,w*.36,w*.13,0,0,7);c.fill();
   c.globalAlpha=a;c.save();c.translate(x,y+lift);c.rotate(turn+(t?t*(2.2+3*hash(i+9)):0)*(i%2?1:-1)+i*1.9);c.scale(1,.55+.45*Math.abs(flip));
   blit(c,src,-w*.5,-w*.5*src[3]/src[2],w,w*src[3]/src[2]);c.restore();
  }
 }
 c.restore();
}
function over(c,s){
 const t=s.still?0:s.t,{W,OY,H,view:v}=s,ev=s.ev,m=s.mayhem;
 if(ev?.kind==='disco'){
  // The ball drops in under the scoreboard. It thins out for a knight behind it, and more for a prize.
  const a=fade(ev),x=clamp(W*.5,v.x+60,v.x+v.w-60),drop=1-(1-clamp((ev.max-ev.t)*1.4))**3,y=max(OY,v.y+v.top)+(s.still?26:-50+76*drop);
  const behind=(list,low)=>list?.some(e=>!e.dead&&Math.abs(e.x-x)<54&&e.y>y-34&&e.y<y+low),near=behind(s.loot,80)?.2:behind(s.ents,100)?.45:1;
  c.save();c.globalCompositeOperation='lighter';
  const long=max(v.h,520)*1.02;
  for(let i=0;i<6;i++){
   const way=(i-2.5)*.4+.24*sin(t*(.9+.13*i)+i*2.1);
   c.globalAlpha=a*(near<1?.12:.27);c.save();c.translate(x,y);c.rotate(-way);c.drawImage(beam(lights[i]),-long*.15,0,long*.3,long);c.restore();
  }
  c.restore();
  if(ready()){
   c.save();c.globalAlpha=a*near;c.strokeStyle='#2b1a2c';c.lineWidth=2.2;c.beginPath();c.moveTo(x,y-90);c.lineTo(x,y-26);c.stroke();
   blit(c,[floor(t*7)%4*116,1472,116,132],x-27,y-34,54,61.4);c.restore();
  }
 }else if(ev?.kind==='mirror'){
  const a=fade(ev);c.save();
  // Splinters hang round the frame and turn. The middle is left clear.
  if(ready())for(let i=0;i<22;i++){
   const p=(i/22+t*.006*(i%2?1:-1)+1)%1*4,q=floor(p),u=p-q,inset=16+40*hash(i+2)+5*sin(t*.9+i),k=v.w/v.h;
   const [x,y]=q===0?[u*v.w,inset+v.top]:q===1?[v.w-inset*k*.7,v.top+u*(v.h-v.top)]:q===2?[(1-u)*v.w,v.h-inset]:[inset*k*.7,v.top+(1-u)*(v.h-v.top)],w=17+19*hash(i+5);
   c.save();c.translate(v.x+x,v.y+y+6*sin(t*.8+i*1.9));c.rotate(i*1.3+t*.34*(i%3-1));c.globalAlpha=a*.95;
   blit(c,[784+i%3*64,1024,64,72],-w*.5,-w*.56,w,w*1.125);c.restore();
   const glint=t?max(0,sin(t*2.1+i*2.7))**12:0;
   if(glint>.05){c.globalAlpha=a*glint;c.fillStyle='#fff';c.fillRect(v.x+x-5,v.y+y-.6,10,1.2);c.fillRect(v.x+x-.6,v.y+y-5,1.2,10);}
  }
  c.restore();
 }
 if(m?.kind==='gust')blow(c,s,t,1);
 for(const [w,a] of washing(s))tint(c,s,w,a,'high');
}
// Set a crate or a hedge in raspberry jelly. The model is tinted once, then
// leans from the foot. draw(c) must paint it into a 192 pixel square.
function jelly(c,key,draw,x,foot,size,below,t,seed,amount){
 c.save();const cup=paint('jelly'+key,192,192,q=>{
  draw(q);q.globalCompositeOperation='source-atop';
  const g=q.createLinearGradient(30,20,150,180);g.addColorStop(0,'#ff9cc0b8');g.addColorStop(.45,'#ff3d7e96');g.addColorStop(1,'#c4124fb0');q.fillStyle=g;q.fillRect(0,0,192,192);
  q.fillStyle='#fff0f6d0';q.beginPath();q.ellipse(66,50,25,6.5,-.12,0,7);q.fill();q.beginPath();q.ellipse(46,84,4.6,19,.06,0,7);q.fill();q.fillStyle='#ffd3e4a0';q.beginPath();q.ellipse(100,47,6,4,0,0,7);q.fill();
 });
 c.globalAlpha*=amount;const lean=t?.13*sin(t*8.3+seed*1.7)*amount:0,puff=t?.065*sin(t*16.6+seed*3.4)*amount:0;
 c.translate(x,foot);c.transform(1+puff,0,-lean,1-puff,0,0);c.drawImage(cup,-size*.5,below-size,size,size);c.restore();
}
// Slow motion leaves a streak behind anyone moving. The knight is copied once to a
// scrap of canvas and laid down three times. draw(c) may decline, and then only
// the streak shows.
let scrap=null;
function trail(c,e,r,draw){
 const speed=Math.hypot(e.vx,e.vy);if(speed<45)return;
 const u=e.vx/speed,v=e.vy/speed,long=r*(1.7+min(1.6,speed/170)),half=r*4,up=r*5.4,tall=r*6.6;
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.5;c.save();c.translate(e.x-u*long*.55,e.y-r*.55-v*long*.55);c.rotate(Math.atan2(v,u));
 c.drawImage(pool('#3f9bff'),-long,-r*.95,long*2,r*1.9);c.restore();
 scrap??=document.createElement('canvas');const q=scrap.getContext('2d'),k=192/(half*2),high=Math.ceil(tall*k);
 if(scrap.width!==192||scrap.height<high){scrap.width=192;scrap.height=high;}
 q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,192,scrap.height);q.setTransform(k,0,0,k,96,up*k);
 if(draw(q))for(const n of [3,2,1]){c.globalAlpha=.44-.1*n;c.drawImage(scrap,0,0,192,high,e.x-u*n*r*.62-half,e.y-v*n*r*.62-up,half*2,tall);}
 c.restore();
}
return {trail,sheet,ready,landing,puddle,rim,pourCell,pour,lap,bogPools,drawBog,simmer,wake,collar,dollop,crown,belt,peel,bees,under,over,surround,jelly,fade,pools};
})();
