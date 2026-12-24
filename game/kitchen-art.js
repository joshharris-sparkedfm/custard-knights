// Everything you can see of High Tea and The Cold Shoulder that is not a floor, a gate or a hen.
// It only ever looks at the match. Nothing here is saved, and no rule asks it anything.
(function(root){
'use strict';
const Z=root.CKKitchens,TAU=Math.PI*2,CELL=320,cap=(x,a,b)=>Math.min(b,Math.max(a,x));
const cream='#fff3dc',ink='#1b1026',gold='#ffcf6b';
const art=root.CKKitchenArt={};
// One sheet of models from art/blender/kitchens.py. Nobody pays for it until they pick one of these kitchens.
const sheet=new Image();let asked=false;
art.load=id=>{if(!id||id==='bakehouse'||asked)return;asked=true;sheet.onload=()=>art.ready?.();sheet.onerror=()=>{asked=false};sheet.src='game/kitchens.webp'};
const got=()=>sheet.naturalWidth>0,SILK={hen:0,runner:1,heavy:2,boss:3},TOWEL=14,HAM=15,LINKS=16,CHEESE=17,BLOCK=18,ICICLES=19;
function cell(c,i,x,y,size,flip=1,tall=1){
 if(!got())return false;
 c.save();c.translate(x,y);c.scale(flip,tall);c.drawImage(sheet,i%5*CELL,Math.floor(i/5)*CELL,CELL,CELL,-size/2,-size/2,size,size);c.restore();return true;
}
const hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
const kit=g=>g?.horde?.kitchen?Z.of(g.horde.kitchen):null;
const fade=(c,x0,y0,x1,y1,...stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([u,v])=>g.addColorStop(u,v));return g};
const glow=(c,x,y,r,...stops)=>{const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([u,v])=>g.addColorStop(u,v));return g};
// ---------- what stands round the floor, painted once ----------
const CHIMNEYS=[103,395,887,1179],DORMERS=[250,640,1030],LAMPS=[340,580,820,1060];
function skyBack(c,x,y,w,h,ridge){
 c.fillStyle=fade(c,0,y,0,ridge,[0,'#0a1236'],[.42,'#1c2c68'],[.76,'#4b4c94'],[1,'#c98390']);c.fillRect(x,y,w,h);
 for(let i=0;i<w/11;i++){
  const u=hash(i+x),v=hash(i*3.7+x+9),r=.6+1.1*hash(i*5.3);
  c.globalAlpha=.35+.6*hash(i*9.1);c.fillStyle=i%7?'#dfe8ff':'#ffe6ad';c.beginPath();c.arc(x+u*w,y+v*v*(ridge-y)*.86,r,0,7);c.fill();
 }
 c.globalAlpha=1;
}
// The rest of the town, a long way down. Every window with a light in it is somebody who can hear the hens.
const BRICK=[['#27305f','#1a2149'],['#222a57','#161c40'],['#1c234c','#121736'],['#171d42','#0e122c']];
function town(c,x,y,w,h,seed,far){
 for(let row=0;row<4;row++){
  const base=y+h*(row+1)/4,size=far*(.72+.2*row),tone=BRICK[row];
  for(let i=-1,px=x-size*hash(seed+row);px<x+w+size;i++){
   const n=seed+row*31+i,bw=size*(.8+.7*hash(n)),bh=size*(.72+.7*hash(n+7)),roof=bw*(.42+.25*hash(n+3));
   c.fillStyle=tone[1];c.fillRect(px,base-bh,bw,bh+h/4+4);c.fillStyle=tone[0];c.fillRect(px,base-bh,bw*.45,bh+h/4+4);
   c.fillStyle='#39427c';c.beginPath();c.moveTo(px-bw*.08,base-bh);c.lineTo(px+bw*.45,base-bh-roof);c.lineTo(px+bw*1.08,base-bh);c.fill();
   c.fillStyle='#2a3264';c.beginPath();c.moveTo(px+bw*.45,base-bh-roof);c.lineTo(px+bw*1.08,base-bh);c.lineTo(px+bw*.52,base-bh);c.fill();
   for(let k=0;k<3;k++)if(hash(n*3+k)>.42){c.fillStyle=k%2?'#ffd98a':'#ffb35c';const s=size*.13;c.fillRect(px+bw*(.17+.28*k),base-bh+size*.14,s,s*1.25)}
   px+=bw*1.02;
  }
  c.fillStyle='rgba(74,86,160,'+(.20-.045*row)+')';c.fillRect(x,y,w,h*(row+1)/4+h*.1);
 }
}
const cone=(c,x,y)=>{c.moveTo(x,y-34);c.quadraticCurveTo(x+8,y-26,x+36,y+38);c.lineTo(x+30,y+60);c.lineTo(x-30,y+60);c.lineTo(x-36,y+38);c.quadraticCurveTo(x-8,y-26,x,y-34);c.closePath()};
const flags=['#e8516e','#fff1d4','#3aa79c','#ffc65a'];
function bunting(c,x0,y0,x1,y1,drop,n,size){
 const at=u=>[x0+(x1-x0)*u,y0+(y1-y0)*u+drop*4*u*(1-u)];
 for(let pass=0;pass<2;pass++){
  c.strokeStyle=pass?'#f2dfc0':'rgba(16,8,30,.55)';c.lineWidth=pass?1.6:3.4;c.beginPath();for(let i=0;i<=20;i++)c.lineTo(...at(i/20));c.stroke();
  for(let i=0;i<n;i++){
   const [ax,ay]=at((i+.12)/n),[bx,by]=at((i+.88)/n),mx=(ax+bx)/2,my=(ay+by)/2,lean=(hash(i+x0)-.5)*3,o=pass?0:3;
   c.fillStyle=pass?flags[i%4]:'rgba(16,8,30,.42)';c.beginPath();c.moveTo(ax,ay+o);c.lineTo(bx,by+o);c.lineTo(mx+lean,my+size+o);c.fill();
   if(pass){c.fillStyle='rgba(20,8,40,.22)';c.beginPath();c.moveTo(mx,my);c.lineTo(bx,by);c.lineTo(mx+lean,my+size);c.fill()}
  }
 }
}
function roofBack(c){
 c.save();
 // Moonlight. The slates have to look as if there is nothing over them but sky.
 c.globalCompositeOperation='soft-light';c.fillStyle='rgba(140,176,255,.62)';c.fillRect(34,128,1212,672);
 c.globalCompositeOperation='screen';
 c.fillStyle=glow(c,1010,250,760,[0,'rgba(92,122,210,.42)'],[.5,'rgba(62,84,168,.22)'],[1,'rgba(40,56,130,0)']);c.fillRect(0,128,1280,672);
 c.fillStyle=glow(c,640,660,330,[0,'rgba(190,92,44,.30)'],[1,'rgba(150,60,40,0)']);c.fillRect(200,330,880,470);
 c.globalCompositeOperation='source-over';
 // Where the building opposite used to be there is now a great deal of evening.
 c.beginPath();c.rect(0,0,1280,131);
 for(const x of CHIMNEYS){c.rect(x-34,103,22,29);c.moveTo(x+18,97);c.ellipse(x,97,18,13,0,0,7);c.rect(x+13,103,22,29)}
 for(const x of DORMERS){c.moveTo(x,90);c.lineTo(x+54,140);c.lineTo(x-54,140);c.closePath()}
 for(const x of LAMPS){c.moveTo(x,87);c.lineTo(x+15,107);c.lineTo(x+11,135);c.lineTo(x-11,135);c.lineTo(x-15,107);c.closePath()}
 c.save();c.clip('evenodd');skyBack(c,0,0,1280,132,132);
 town(c,0,112,1280,22,4,15);
 c.fillStyle=fade(c,0,92,0,132,[0,'rgba(255,176,140,0)'],[1,'rgba(255,170,132,.34)']);c.fillRect(0,92,1280,40);c.restore();
 // Ridge tiles, with a lit edge so it is obvious where the roof stops.
 const taken=[...CHIMNEYS.map(q=>[q,38]),...DORMERS.map(q=>[q,57]),...LAMPS.map(q=>[q,13])];
 for(let x=-6;x<1290;x+=24){
  if(taken.some(([q,r])=>Math.abs(x+12-q)<r+6))continue;
  c.fillStyle='rgba(12,8,30,.5)';c.beginPath();c.roundRect(x,126,25,19,7);c.fill();
  c.fillStyle=fade(c,0,121,0,141,[0,'#b9c6f2'],[.24,'#7482b8'],[1,'#3b4272']);c.beginPath();c.roundRect(x+1,121,23,19,[8,8,4,4]);c.fill();
 }
 // The two long sides fall away as well.
 for(const [x,flip] of [[0,1],[1280,-1]]){
  c.save();c.translate(x,0);c.scale(flip,1);c.beginPath();c.rect(0,128,33,672);for(const y of [180,397,613])cone(c,20,y);
  c.save();c.clip('evenodd');c.fillStyle='#11163a';c.fillRect(0,128,33,672);town(c,0,150,33,650,flip+3,26);c.restore();
  c.fillStyle=fade(c,30,0,40,0,[0,'#c3cff8'],[.4,'#6a77ae'],[1,'#2c325c']);c.fillRect(31,138,8,616);c.restore();
 }
 bunting(c,136,112,222,118,12,6,15);bunting(c,1058,116,1144,110,12,6,15);
 for(const [x0,x1,n] of [[48,210,9],[292,366,5],[428,590,9],[692,850,9],[924,988,4],[1072,1232,9]])bunting(c,x0,760,x1,758,9,n,15);
 c.restore();
}
function drift(c,x,y,w,h,n,seed){
 for(const [dy,k,a] of [[5,'#7fa3bd',.9],[0,'#d5e6f1',1],[-4,'#f4fbff',.9]]){
  c.fillStyle=k;c.globalAlpha=a;
  for(let i=0;i<n;i++){const u=(i+.5)/n,r=h*(.55+.5*hash(seed+i))*(1-.55*Math.abs(u-.5)*2)*(dy<0?.72:1);c.beginPath();c.ellipse(x+(u-.5)*w,y+dy-r*.15,r*1.35,r*.8,0,0,7);c.fill()}
 }
 c.globalAlpha=1;
}
const BARRELS=[160,400,640,880,1120],TREES=[280,515,765,1000],POSTS=[100,340,580,820,1060];
function larderBack(c){
 c.save();
 // Ice, not paving: cold light over everything, long shine, and every skate mark since breakfast.
 const room=()=>{c.beginPath();c.roundRect(62,160,1156,584,26)};
 c.globalCompositeOperation='screen';c.fillStyle='rgba(74,138,180,.40)';room();c.fill();
 c.fillStyle=glow(c,640,430,640,[0,'rgba(120,190,230,.24)'],[1,'rgba(60,120,190,0)']);c.fillRect(40,150,1200,610);
 c.globalCompositeOperation='source-over';c.save();room();c.clip();
 for(const [x,w,a] of [[150,120,.17],[300,34,.13],[560,190,.15],[790,44,.12],[960,150,.18],[1150,40,.12]]){
  c.fillStyle=fade(c,x,0,x+w,0,[0,'rgba(225,246,255,0)'],[.3,'rgba(225,246,255,'+a+')'],[.7,'rgba(225,246,255,'+a+')'],[1,'rgba(225,246,255,0)']);
  c.beginPath();c.moveTo(x+170,150);c.lineTo(x+170+w,150);c.lineTo(x-110+w,760);c.lineTo(x-110,760);c.fill();
 }
 // Lamps and the oven, upside down in the shine.
 c.globalCompositeOperation='screen';
 c.globalCompositeOperation='source-over';
 const shine=(x,y,rx,ry,k)=>{c.save();c.translate(x,y);c.scale(rx,ry);c.fillStyle=glow(c,0,0,1,[0,'rgba(255,138,48,'+k+')'],[.45,'rgba(255,128,52,'+k*.55+')'],[1,'rgba(255,120,60,0)']);c.fillRect(-1,-1,2,2);c.restore()};
 for(const x of BARRELS)shine(x,196,34,92,.5);
 shine(640,500,250,120,.34);shine(640,520,74,118,.66);
 c.globalCompositeOperation='source-over';c.lineCap='round';
 for(let i=0;i<64;i++){
  const x=90+1100*hash(i),y=180+540*hash(i+50),r=40+150*hash(i+90),a=hash(i+20)*TAU,n=.25+.7*hash(i+70);
  c.strokeStyle='rgba(235,250,255,'+(.10+.20*hash(i+33))+')';c.lineWidth=.8+1.2*hash(i+11);c.beginPath();c.ellipse(x,y,r,r*.62,0,a,a+n);c.stroke();
  if(i%3===0){c.beginPath();c.ellipse(x+3,y+4,r,r*.62,0,a,a+n);c.stroke()}
 }
 // Cracks, the friendly kind.
 for(const [x,y,s] of [[214,452,1],[1062,612,2],[930,232,3]])for(let k=0;k<6;k++){
  let px=x,py=y,a=k/6*TAU+hash(s*9+k);c.strokeStyle='rgba(238,251,255,.42)';c.lineWidth=1.6;c.beginPath();c.moveTo(px,py);
  for(let j=0;j<4;j++){a+=(hash(s*31+k*5+j)-.5)*.9;px+=Math.cos(a)*(16-j*2);py+=Math.sin(a)*(10-j);c.lineTo(px,py)}
  c.stroke();
 }
 for(const [x0,y0,x1,y1] of [[0,160,0,250],[0,744,0,660],[62,0,170,0],[1218,0,1110,0]]){
  c.fillStyle=fade(c,x0,y0,x1,y1,[0,'rgba(236,250,255,.52)'],[.35,'rgba(214,240,255,.18)'],[1,'rgba(200,230,255,0)']);c.fillRect(60,158,1160,590);
 }
 c.restore();
 // The back wall of a very large larder, and what is hanging on it.
 c.beginPath();c.rect(0,0,1280,112);
 for(const x of BARRELS){c.moveTo(x+29,118);c.ellipse(x,118,29,24,0,0,7)}
 for(const x of POSTS)c.rect(x-14,88,28,30);
 c.save();c.clip('evenodd');c.fillStyle=fade(c,0,0,0,112,[0,'#0d2338'],[.55,'#23536e'],[1,'#4f8ea6']);c.fillRect(0,0,1280,112);
 c.strokeStyle='rgba(196,236,250,.20)';c.lineWidth=1.4;c.beginPath();
 for(let y=10;y<112;y+=17){c.moveTo(0,y);c.lineTo(1280,y);for(let x=(y%34?0:17);x<1280;x+=34){c.moveTo(x,y);c.lineTo(x,y+17)}}
 c.stroke();
 for(let i=0;i<40;i++){c.fillStyle='rgba(222,246,255,'+(.05+.10*hash(i))+')';c.fillRect(Math.floor(hash(i+4)*37)*34,10+17*Math.floor(hash(i+8)*6),34,17)}
 c.fillStyle='#4a2a1c';c.fillRect(0,64,1280,11);c.fillStyle='#8a5631';c.fillRect(0,64,1280,4);c.restore();
 for(const x of TREES)drift(c,x,136,130,26,7,x);
 for(let i=0;i<7;i++)cell(c,ICICLES,92+i*183,97,206,i%2?1:-1);
 for(const [x,i,s,y] of [[280,HAM,136,127],[515,LINKS,158,134],[765,LINKS,158,134],[1000,HAM,136,127],[214,LINKS,112,122],[1062,LINKS,112,122]])cell(c,i,x,y,s,x>640?-1:1);
 // More of it along the front, where the trees were. One of these contains an employee.
 for(const [x,i,s,y] of [[280,BLOCK,146,738],[515,CHEESE,138,744],[765,BLOCK,146,738],[1000,CHEESE,138,744]]){
  drift(c,x,772,150,26,7,x+1);c.fillStyle='rgba(8,18,40,.45)';c.beginPath();c.ellipse(x+4,772,58,17,0,0,7);c.fill();cell(c,i,x,y,s,x>640?-1:1);drift(c,x,790,150,13,7,x+4);
 }
 c.restore();
}
art.back=(c,s)=>{const k=Z.of(s.kitchen);if(k.trick==='wind')roofBack(c);else if(k.trick==='ice')larderBack(c)};
// ---------- beyond the edge of the court ----------
let past=null,pastKey='',mist=null;
function puff(){
 if(mist)return mist;
 mist=document.createElement('canvas');mist.width=256;mist.height=96;const c=mist.getContext('2d');
 // Long and thin, or it looks like somebody with a torch.
 for(let i=0;i<22;i++){const u=hash(i+2),r=30+22*hash(i+8);c.save();c.translate(44+168*u,50+20*(hash(i+5)-.5)*Math.sin(u*Math.PI));c.scale(1,.30);c.fillStyle=glow(c,0,0,r,[0,'rgba(196,206,250,.17)'],[1,'rgba(180,194,250,0)']);c.fillRect(-r,-r,r*2,r*2);c.restore()}
 return mist;
}
function beyondRoof(q,w,h,left,top,cw,ch){
 const sides=left>.5,u=ch/800,ridge=sides?h*.30:Math.max(top*.7,60);skyBack(q,0,0,w,h,ridge);
 const m=sides?left:top,r=Math.min(m*.36,64*u+18),mx=sides?w-m*.5:w*.78,my=sides?h*.215:top*.42;
 q.fillStyle=glow(q,mx,my,r*4,[0,'rgba(255,236,190,.55)'],[.35,'rgba(214,206,255,.20)'],[1,'rgba(180,190,255,0)']);q.fillRect(mx-r*4,my-r*4,r*8,r*8);
 q.fillStyle='#fff2cc';q.beginPath();q.arc(mx,my,r,0,7);q.fill();q.fillStyle='rgba(226,196,150,.55)';
 for(const [a,b,s] of [[-.3,-.25,.24],[.32,.1,.18],[-.1,.42,.15],[.18,-.5,.1]]){q.beginPath();q.arc(mx+a*r,my+b*r,s*r,0,7);q.fill()}
 town(q,0,ridge,w,h-ridge,11,sides?m*.52:46*u+20);
 if(!sides){town(q,0,top+ch,w,h-top-ch,5,46*u+20);return}
 for(const [x,d] of [[left,-1],[left+cw,1]]){q.fillStyle=fade(q,x,0,x+d*26*u,0,[0,'rgba(6,6,24,.72)'],[1,'rgba(6,6,24,0)']);q.fillRect(d<0?x-26*u:x,0,26*u,h)}
}
function beyondLarder(q,w,h,left,top,cw,ch){
 const sides=left>.5,u=ch/800,b=34*u,m=sides?left:top,size=Math.min(m*1.32,150*u+40);
 q.fillStyle=fade(q,0,0,0,h,[0,'#0c2136'],[.5,'#1d4c68'],[1,'#13314b']);q.fillRect(0,0,w,h);
 q.strokeStyle='rgba(188,232,248,.16)';q.lineWidth=Math.max(1,1.6*u);q.beginPath();
 for(let y=0,n=0;y<h;y+=b*.62,n++){q.moveTo(0,y);q.lineTo(w,y);for(let x=n%2?0:b/2;x<w;x+=b){q.moveTo(x,y);q.lineTo(x,y+b*.62)}}
 q.stroke();
 if(sides)for(const x of [left*.5,w-left*.5]){
  const f=x<w/2?1:-1,x0=x<w/2?0:left+cw;
  for(const [v,i,s] of [[.30,HAM,1],[.62,LINKS,1.06],[.90,CHEESE,.92]]){
   const y=i===CHEESE?h*v+size*.24:h*v-size*.52;q.fillStyle='#4a2a1c';q.fillRect(x0,y,left,10*u);q.fillStyle='#8f5a34';q.fillRect(x0,y,left,3.6*u);cell(q,i,x,h*v,size*s,f);
  }
  cell(q,ICICLES,x,m*.42,m*1.16,f);
 }
 for(const [x0,y0,x1,y1] of [[0,0,sides?m*.8:0,sides?0:m*.8],[w,h,sides?w-m*.8:w,sides?h:h-m*.8]]){q.fillStyle=fade(q,x0,y0,x1,y1,[0,'rgba(226,246,255,.62)'],[.4,'rgba(200,234,250,.22)'],[1,'rgba(190,226,250,0)']);q.fillRect(0,0,w,h)}
 if(sides)for(const [x,d] of [[left,-1],[left+cw,1]]){q.fillStyle=fade(q,x,0,x+d*22*u,0,[0,'rgba(4,14,30,.7)'],[1,'rgba(4,14,30,0)']);q.fillRect(d<0?x-22*u:x,0,22*u,h)}
}
art.surround=function(c,w,h,left,top,cw,ch,g,t){
 const k=kit(g);if(!k||left<.5&&top<.5)return;
 const key=[k.id,w,h,left|0,top|0,got()].join();
 if(key!==pastKey){
  past??=document.createElement('canvas');past.width=w;past.height=h;
  (k.trick==='wind'?beyondRoof:beyondLarder)(past.getContext('2d'),w,h,left,top,cw,ch);pastKey=key;
 }
 c.save();c.beginPath();if(left>.5){c.rect(0,0,left,h);c.rect(left+cw,0,w-left-cw,h)}if(top>.5){c.rect(0,0,w,top);c.rect(0,top+ch,w,h-top-ch)}c.clip();
 c.drawImage(past,0,0);
 if(k.trick==='wind'){
  const m=left>.5?left:top,s=m*2.1;c.globalAlpha=.75;
  for(let i=0;i<5;i++){const u=(hash(i+3)+t*(.012+.006*hash(i)))%1;c.drawImage(puff(),u*(w+s)-s,h*(.12+.17*i)+(i%2)*m*.2,s,s*.36)}
 }
 c.restore();
};
// ---------- what is going on this moment ----------
const seen=new WeakMap();
let live=null,last=0,still=false,bits=[],ghosts=[],trail=[],gust=0,vane=0,spun=0,rolls=0;
const roll=()=>hash(++rolls%9973),flock=s=>s.boss?[s.boss,...s.hens]:s.hens;
const bodySize=b=>b.r*(b.r<20?1.34:b.r<30?1.22:1.17),silkSize=b=>bodySize(b)*(b.r>38?4.3:b.r>24?4.7:5.4);
// Marks in the ice behind anything that is sliding, and the snow it kicks up.
function skid(g,id,x,y,v,wide,dt){
 let q=trail.find(q=>q.id===id&&q.on);if(!q)trail.push(q={id,on:true,wide,pts:[[x,y]],left:3.2});
 const [px,py]=q.pts.at(-1);if(Math.hypot(px-x,py-y)>13){q.pts.push([x,y]);if(q.pts.length>40)q.pts.shift()}
 q.left=3.2;q.hot=g.clock;
 if(!still&&v>170&&bits.length<56&&roll()<dt*26)bits.push({kind:'snow',x:x+(roll()-.5)*wide,y:y+4,vx:(roll()-.5)*150,vy:-40-90*roll(),a:0,va:0,size:2+3.4*roll(),flat:1,life:.42,max:.42});
}
function blow(w,dt,clock){
 const want=w.on==='blow'?1:w.on==='warn'?.08+.42*(1-w.t/1.5):0;gust+=(want-gust)*(1-Math.exp(-dt*(want>gust?9:2.6)));
 const aim=Math.atan2(w.y,w.x),off=Math.atan2(Math.sin(aim-vane),Math.cos(aim-vane));spun+=(off*70-spun*7)*dt;vane+=spun*dt+(gust>.4?Math.sin(clock*19)*.7*dt:0);
 if(gust<.5||bits.length>45||roll()>dt*16)return;
 const u=roll(),kind=roll(),[x,y]=w.x?[w.x>0?20:1260,140+600*u]:[80+1120*u,w.y>0?120:770];
 bits.push({kind:kind<.72?'leaf':kind<.9?'napkin':'silk',i:Math.floor(roll()*2),x,y,vx:w.x*(420+240*roll())+(roll()-.5)*70,vy:w.y*(420+240*roll())+(roll()-.5)*70,a:roll()*TAU,va:(roll()-.5)*12,size:kind<.9?9+7*roll():46,flat:1,life:2.4,max:2.4,tone:Math.floor(roll()*4)});
}
function tick(g){
 if(live!==g||g.clock<last-.5){live=g;last=g.clock;bits=[];ghosts=[];trail=[];gust=vane=spun=0}
 const dt=cap(g.clock-last,0,.05),s=g.horde,k=kit(g);last=g.clock;if(!k||!dt)return;
 for(const b of flock(s)){
  const was=seen.get(b);
  // Bloomers have a life of their own afterwards. They were only ever borrowed.
  if(was?.chute>0&&!(b.chute>0)&&bits.length<60){
   const up=b.fall<0,life=up?1.15:.9;
   bits.push({kind:'silk',i:b===s.boss?3:SILK[b.type]||0,x:b.x,y:b.y-was.high-b.r*(up?2.8:1.4),vx:s.wind?.on==='blow'?s.wind.x*320:(roll()-.5)*60,vy:up?-150:-58,a:0,va:(roll()-.5)*(up?5:2),size:silkSize(b),flat:up?1:.62,life,max:life});
  }
  seen.set(b,{chute:b.chute||0,high:b.lift||0,open:was?.open??(b.chute>0?g.clock:-9)});
 }
 if(s.wind)blow(s.wind,dt,g.clock);
 for(const p of bits){
  p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.va*dt;
  if(p.kind==='silk'&&gust<.3){p.vx*=1-dt;p.vy-=30*dt}
  if(p.kind==='snow'){p.vx*=1-3*dt;p.vy+=170*dt}
 }
 bits=bits.filter(p=>p.life>0&&p.x>-60&&p.x<1340&&p.y>40&&p.y<860);
 if(s.ham){const v=Math.hypot(s.ham.vx,s.ham.vy);if(v>34)skid(g,'ham',s.ham.x,s.ham.y+10,v,34,dt)}
 // Nobody can stop, so everybody leaves a line behind them.
 if(k.ice)for(const e of g.ents||[]){const v=Math.hypot(e.vx||0,e.vy||0);if(!e.dead&&v>120)skid(g,'k'+e.id,e.x,e.y+e.r*.5,v*.8,16,dt)}
 for(const a of s.sliders||[])skid(g,a.id,a.x,a.y+a.r*.4,Math.hypot(a.vx,a.vy),18,dt);
 for(const q of trail){if(q.hot<g.clock-.05)q.on=false;if(!q.on)q.left-=dt}
 trail=trail.filter(q=>q.left>0).slice(-30);
 for(const h of ghosts){
  h.age+=dt;
  if(h.kind==='slide'){
   const a=s.sliders?.find(a=>a.id===h.b.id);
   if(a){h.b.x=a.x;h.b.y=a.y;h.b.vx=a.vx;h.b.vy=a.vy;h.b.face+=h.spin*dt}
   else{h.done=true;root.henOff?.(h.b.x,h.b.y,h.b.vx*.8,h.b.vy*.8,root.CKFlockFx?.parcel(h.b),false)}
  }else{h.x+=h.vx*dt;h.y+=h.vy*dt;h.vx*=1-1.2*dt;h.vy-=16*dt;if(h.age>1.7)h.done=true}
 }
 ghosts=ghosts.filter(h=>!h.done);
}
// A hen who is beaten in one of these kitchens may leave by the scenic route. True if she did.
art.leave=function(g,b){
 const s=g.horde,k=kit(g);if(!k||!b||ghosts.length>9)return false;
 if(s.sliders?.some(a=>a.id===b.id)){b.ghostly=true;b.stun=0;b.flop=false;ghosts.push({kind:'slide',b,age:0,spin:(b.id%2?1:-1)*(7+b.id%3)});return true}
 if(b.chute>k.chute?.reach&&(b.x<90||b.x>1190||b.y<150||b.y>725)){
  const w=s.wind||{x:0,y:-1};b.ghostly=true;b.stun=0;
  ghosts.push({kind:'blown',b,age:0,x:b.x,y:b.y-(b.lift||0),vx:w.x*150,vy:w.y*90-(w.y>0?-20:150)});return true;
 }
 return false;
};
// The armour has to pose them before it can draw them.
art.cast=g=>{if(!kit(g))return[];tick(g);return ghosts.map(h=>h.b)};
// ---------- on the floor ----------
// The weathercock and the ham are there from the first minute, at home until somebody needs them, and are cleared away while the
// cards are on the table.
const away=s=>!!root.CKHorde?.logs?.(s),joint=(s,k)=>s.ham||{x:k.ham.at[0],y:k.ham.at[1],vx:0,vy:0,spin:0};
// One soft shadow, painted once and stretched. A gradient for every hen on every picture cost more than the hens did.
const sheets={};
function plate(name,w,h,paint){
 if(sheets[name])return sheets[name];
 const q=sheets[name]=document.createElement('canvas');q.width=w;q.height=h;paint(q.getContext('2d'));return q;
}
const shade=()=>plate('shade',96,96,c=>{c.fillStyle=glow(c,48,48,48,[0,'rgba(10,4,22,1)'],[.55,'rgba(12,5,24,.62)'],[1,'rgba(12,5,24,0)']);c.fillRect(0,0,96,96)});
function disc(c,x,y,rx,ry,a){const was=c.globalAlpha;c.globalAlpha=was*Math.min(1,a);c.drawImage(shade(),x-rx,y-ry,rx*2,ry*2);c.globalAlpha=was}
function ring(c,x,y,r,flat,style,width){c.save();c.translate(x,y);c.scale(1,flat);c.strokeStyle=style;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.restore()}
function washing(c,x0,x1,y,t,seed){
 const w=x1-x0,lean=gust*(live?.horde?.wind?.x||0),live1=still?0:1,sag=u=>y+15*4*u*(1-u);
 for(const [tone,wide,o] of [['rgba(14,8,30,.6)',3.4,1],['#f4e4c6',1.5,0]]){c.strokeStyle=tone;c.lineWidth=wide;c.beginPath();for(let i=0;i<=12;i++)c.lineTo(x0+w*i/12,sag(i/12)+o);c.stroke()}
 for(let i=0;i<4;i++){
  const u=(i+.5)/4,a=lean*-.75+live1*(Math.sin(t*1.7+i*1.3+seed)*.07+gust*Math.sin(t*13+i*2)*.13);
  c.save();c.translate(x0+w*u,sag(u));c.rotate(a);
  if((i+seed)%2){
   c.fillStyle='rgba(12,6,28,.35)';c.fillRect(-10,3,24,30);c.fillStyle=flags[(i+seed)%4];c.fillRect(-12,0,24,29);
   c.fillStyle=cream;c.globalAlpha=.75;c.fillRect(-12,5,24,3);c.fillRect(-12,20,24,3);c.globalAlpha=1;c.fillStyle='rgba(20,8,40,.16)';c.fillRect(2,0,5,29);
  }else cell(c,(i+seed)%3,0,17,50);
  c.fillStyle='#d99a55';c.fillRect(-9,-4,3,8);c.fillRect(6,-4,3,8);c.restore();
 }
}
function roofFloor(c,s,k,t){
 washing(c,434,566,96,t,0);washing(c,706,848,96,t,1);
 // Two sugars, a clean towel, and mind the hen.
 for(const q of k.gates){disc(c,q.x+4,q.y+10,82,44,.5);if(!cell(c,TOWEL,q.x,q.y,152)){c.fillStyle='#f3a3a0';c.fillRect(q.x-60,q.y-40,120,80)}}
 const [x,y]=k.wind.cock,ready=s.phase==='attack'&&!s.wind?.cd,rose=ready?'rgba(255,207,107,'+(.55+.25*Math.sin(t*4))+')':'rgba(214,224,255,.28)';
 if(!away(s)){
  disc(c,x+8,y+6,62,30,.62);ring(c,x,y+2,48,.55,rose,4);
  c.save();c.translate(x,y+2);c.scale(1,.55);c.strokeStyle=rose;c.lineWidth=3;for(let i=0;i<8;i++){const a=i*TAU/8,l=i%2?9:15;c.beginPath();c.moveTo(Math.cos(a)*48,Math.sin(a)*48);c.lineTo(Math.cos(a)*(48+l),Math.sin(a)*(48+l));c.stroke()}c.restore();
 }
 // Her shadow is the honest part. It says where she is going to be, and how soon.
 for(const b of flock(s))if(b.chute>0){
  const most=k.chute[b===s.boss?'boss':b.type]||3,near=1-b.chute/most,r=b.r*(1.5+.5*near);disc(c,b.x,b.y+b.r*.5,r*1.5,r*.72,.42+.5*near);
  if(b.chute<=k.chute.reach)ring(c,b.x,b.y+b.r*.5,r*1.25,.5,'rgba(255,221,140,.9)',3.4);
 }
}
function iceFloor(c,s,k,t){
 c.save();c.lineCap='round';c.lineJoin='round';
 // On the ice, not up the front of a henhouse.
 c.beginPath();c.rect(56,150,1168,600);for(const q of k.gates)c.rect(q.x<640?q.x-52:q.x-72,q.y-122,124,156);c.clip('evenodd');
 for(const q of trail){
  if(q.pts.length<2)continue;const a=Math.min(1,q.left/1.6);
  for(const [o,w,tone] of q.wide>20?[[-9,3.2,.62],[9,3.2,.62],[0,16,.15]]:[[-4,2,.55],[4,2,.55]]){c.strokeStyle='rgba(240,251,255,'+a*tone+')';c.lineWidth=w;c.beginPath();for(const [x,y] of q.pts)c.lineTo(x,y+o*.6);c.stroke()}
 }
 c.restore();
 const h=joint(s,k);
 if(!away(s)){disc(c,h.x+5,h.y+13,58,25,.62);if(s.phase==='attack'&&Math.hypot(h.vx,h.vy)<20){c.setLineDash([16,11]);c.lineDashOffset=-t*24;ring(c,h.x,h.y+8,58,.52,'rgba(255,221,140,'+(.42+.22*Math.sin(t*4))+')',4);c.setLineDash([])}}
 for(const a of ghosts)if(a.kind==='slide')disc(c,a.b.x+3,a.b.y+a.b.r*.6,a.b.r*1.5,a.b.r*.62,.6);
}
art.floor=function(c,g,t){const s=g.horde,k=kit(g);if(!k)return;still=!t;if(k.trick==='wind')roofFloor(c,s,k,t);else if(k.trick==='ice')iceFloor(c,s,k,t)};
// ---------- standing on it ----------
art.props=function(g){
 const k=kit(g),s=g.horde;if(!k||away(s))return[];
 if(k.trick==='wind')return[{own:true,kind:'cock',hp:1,x:k.wind.cock[0],y:k.wind.cock[1]}];
 if(k.trick==='ice'){const h=joint(s,k);return[{own:true,kind:'ham',hp:1,x:h.x,y:h.y}]}
 return[];
};
// Five ways round are modelled. The other three are those in a mirror.
const EIGHT=[[2,1],[3,1],[4,1],[3,-1],[2,-1],[1,-1],[0,1],[1,1]],eight=a=>EIGHT[((Math.round(a/(Math.PI/4))%8)+8)%8];
art.prop=function(c,g,p){
 if(p.kind==='cock'){
  const [i,f]=eight(vane),D=198;c.save();c.translate(p.x,p.y);if(gust>.4&&!still)c.rotate(Math.sin(g.clock*31)*.014);
  if(!cell(c,4+i,0,-.348*D,D,f)){c.fillStyle=gold;c.fillRect(-4,-90,8,90)}
  c.restore();return;
 }
 if(p.kind==='ham'){
  const h=joint(g.horde,kit(g)),v=Math.hypot(h.vx,h.vy),[i,f]=eight(h.spin*1.1),D=136,hop=still?0:Math.min(5,v*.012)*Math.abs(Math.sin(h.spin*2.4));
  if(!cell(c,9+i,p.x,p.y-.162*D-hop+8,D,f)){c.fillStyle='#e07c70';c.beginPath();c.ellipse(p.x,p.y-16,46,28,0,0,7);c.fill()}
 }
};
// ---------- hens in bloomers ----------
function bloom(c,i,size,x,y,open){
 // Cords, so nobody can say this is not a proper parachute.
 const cuff=size*.235;c.lineCap='round';
 for(const [tone,w] of [[ink,3.6],['#f6e2bd',1.7]]){c.strokeStyle=tone;c.lineWidth=w;c.beginPath();for(const d of [-1,1]){c.moveTo(x+d*cuff*1.5,y+size*.21);c.lineTo(d*size*.07,-size*.17);c.moveTo(x+d*cuff*.55,y+size*.21);c.lineTo(d*size*.05,-size*.17)}c.stroke()}
 if(!cell(c,i,x,y,size*open,1,.55+.45*open)){c.fillStyle=cream;c.beginPath();c.ellipse(x,y,size*.42,size*.24,0,Math.PI,0);c.fill()}
}
art.silk=function(c,g,b,size,motion){
 if(!(b.chute>0))return;
 const s=g.horde,k=kit(g);if(!k?.chute)return;
 const D=silkSize(b),age=g.clock-(seen.get(b)?.open??-9),sink=Math.max(0,1-b.chute/.3);
 const open=motion?age<.34?Math.min(1.12,.25+age*3.1):1+.03*Math.sin(g.clock*3+(b.id||0)):1;
 const lean=(motion?Math.sin(g.clock*2.1+(b.id||0))*.07:0)-gust*(s.wind?.x||0)*.22;
 c.rotate(lean);bloom(c,b===s.boss?3:SILK[b.type]||0,D,Math.sin(lean)*-D*.3,-D*.56+sink*D*.16,open*(1-.18*sink));
};
// ---------- over everybody's heads ----------
const LEAVES=['#ffb547','#e86a3c','#f3d16a','#b6c558'];
function leaf(c,p){
 const r=p.size;c.save();c.translate(p.x,p.y);c.rotate(p.a);c.globalAlpha=Math.min(1,p.life*3);c.scale(1,.35+.65*Math.abs(Math.cos(p.a*1.7+p.x*.02)));
 if(p.kind==='napkin'){
  c.fillStyle='#8d5a68';c.fillRect(-r+1,-r+2,r*2,r*2);c.fillStyle=flags[p.tone];c.fillRect(-r,-r,r*2,r*2);c.fillStyle='rgba(255,246,226,.8)';c.fillRect(-r,-r*.35,r*2,r*.3);c.fillRect(-r,r*.3,r*2,r*.3);
 }else{
  c.fillStyle='rgba(30,12,20,.8)';c.beginPath();c.ellipse(0,1.5,r,r*.48,0,0,7);c.fill();c.fillStyle=LEAVES[p.tone];c.beginPath();c.ellipse(0,0,r*.92,r*.42,0,0,7);c.fill();
  c.strokeStyle='rgba(90,34,16,.6)';c.lineWidth=1;c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.stroke();
 }
 c.restore();
}
// Three ribbons of air, one with a curl on the end.
const ribbon=n=>plate('ribbon'+n,320,96,c=>{
 const at=u=>[14+250*u,54+Math.sin(u*4+n*2.1)*13];c.lineCap='round';
 for(const [tone,k,o] of [['28,16,52',.42,5],['255,247,230',1,0]]){
  for(let j=0;j<12;j++){c.strokeStyle='rgba('+tone+','+k*(j+1)/12+')';c.lineWidth=3+3.4*j/11;c.beginPath();for(let q=0;q<=2;q++){const [x,y]=at((j+q/2)/12);c.lineTo(x,y+o)}c.stroke()}
  if(n===2){const [x,y]=at(1);c.lineWidth=6;c.beginPath();c.ellipse(x+4,y-22+o,27,22,0,Math.PI/2,-2.6,true);c.stroke()}
 }
});
function streaks(c,w,t){
 const span=w.x?1280:640,wide=w.x?620:1180;c.save();c.lineCap='round';
 if(w.x){c.translate(w.x>0?0:1280,130);c.scale(w.x,1)}else{c.translate(50,w.y>0?130:770);c.scale(1,w.y);c.transform(0,1,1,0,0,0)}
 for(let i=0;i<30;i++){
  const v=(w.x?1050:760)*(.75+.5*hash(i+2)),len=(w.x?150:96)*(.7+.9*hash(i+5)),x=((hash(i+9)*span+t*v)%(span+len*2))-len,y=wide*((i+.5*hash(i+3))/30),a=gust*(.30+.5*hash(i+7));
  const tall=(i%4?34:50)*(1+.18*Math.sin(t*3+i));c.globalAlpha=Math.min(1,a);c.drawImage(ribbon(i%5?i%2:2),x,y-tall*.56,len*1.28,tall);
 }
 c.restore();
}
function arrow(c,x,y,a,size){
 c.save();c.translate(x,y);c.rotate(a);c.scale(size,size);c.lineJoin='round';c.beginPath();c.moveTo(-1,-.24);c.lineTo(.18,-.24);c.lineTo(.18,-.62);c.lineTo(1,0);c.lineTo(.18,.62);c.lineTo(.18,.24);c.lineTo(-1,.24);c.closePath();
 c.strokeStyle=ink;c.lineWidth=.24;c.stroke();c.fillStyle=cream;c.fill();c.restore();
}
function cold(c,s,t,motion){
 c.fillStyle='#f2fbff';
 for(let i=0;i<44;i++){
  const v=13+22*hash(i),q=motion?t:9,x=(hash(i+4)*1280+q*(6+9*hash(i+1))+Math.sin(q*.8+i)*16)%1280,y=118+(hash(i+8)*660+q*v)%660;
  c.globalAlpha=.30+.5*hash(i+12);c.beginPath();c.arc(x,y,1.1+1.7*hash(i+16),0,7);c.fill();
 }
 c.globalAlpha=1;if(!motion)return;
 // It is cold enough to see what the hens are saying.
 for(const b of s.hens){
  const u=(t*.55+b.id*.37)%1;if(u>.5||b.type==='runner')continue;
  const d=Math.cos(b.face||0)<0?-1:1;c.fillStyle='rgba(232,248,255,'+.42*Math.sin(u*TAU)+')';c.beginPath();c.arc(b.x+d*(b.r*1.1+u*20),b.y-b.r*1.25-u*16,3+u*9,0,7);c.fill();
 }
}
function ghost(c,h,motion){
 const b=h.b,size=bodySize(b);if(!root.CKArmour.has(b))return;c.save();
 if(h.kind==='slide'){
  // On her back, going round and round, and honestly quite enjoying it.
  c.translate(b.x,b.y-size*.55-(motion?Math.abs(Math.sin(h.age*9))*4:0));c.rotate(Math.sin(h.age*11)*.22);c.scale(1,-1);
 }else{
  const u=h.age/1.7;c.globalAlpha=Math.min(1,(1-u)*2.4);c.translate(cap(h.x,34,1246)+Math.sin(h.age*7)*12,Math.max(118,h.y));c.scale(1-.62*u,1-.62*u);c.rotate(Math.sin(h.age*7)*.3);
  bloom(c,SILK[b.type]||0,silkSize(b),0,-silkSize(b)*.56,1);
 }
 root.CKArmour.draw(c,b,size,motion);c.restore();
}
art.over=function(c,g,motion){
 const k=kit(g);if(!k)return;const s=g.horde,t=g.clock,w=s.wind;
 for(const p of bits){
  if(p.kind==='snow'){c.globalAlpha=Math.min(1,p.life/p.max*1.4);c.fillStyle='#f4fcff';c.beginPath();c.arc(p.x,p.y,p.size,0,7);c.fill();c.globalAlpha=1}
  else if(!motion)continue;
  else if(p.kind!=='silk')leaf(c,p);
  else{c.save();c.globalAlpha=Math.min(1,p.life/p.max*2);c.translate(p.x,p.y);c.rotate(p.a);cell(c,p.i,0,0,p.size*(.82+.18*p.life/p.max),1,p.flat*(.86+.14*Math.sin(t*9+p.x)));c.restore()}
 }
 for(const h of ghosts)ghost(c,h,motion);
 if(w&&(gust>.03||w.on!=='calm')){
  if(motion)streaks(c,w,t);
  if(w.on!=='calm'){const [x,y]=k.wind.cock,beat=motion?1+.09*Math.sin(t*(w.on==='warn'?14:8)):1;arrow(c,x+w.x*74,y-58+w.y*(w.y>0?88:92),Math.atan2(w.y,w.x),24*beat)}
 }
 if(k.trick==='ice')cold(c,s,t,motion);
};
// A bun aimed at a floating hen has to go up to meet her.
art.climb=function(g,p){
 if(!kit(g)?.chute)return 0;let up=0;
 for(const b of flock(g.horde))if(b.chute>0){const d=Math.hypot(b.x-p.x,b.y-p.y);if(d<190)up=Math.max(up,(b.lift||0)*(1-d/190))}
 return up;
};
})(globalThis);
