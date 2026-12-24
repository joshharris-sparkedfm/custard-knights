// Feathers, comic stars and hens on their way home. Presentation only: the watch
// has already scored the bonk before anything here begins.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKFlockFx=api;})(globalThis,()=>{
'use strict';
const TAU=Math.PI*2,{sin,cos,min,max,abs,PI}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const INK='#3a1730';
function dice(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---------- feathers ---------- */
// A tuft of down, a curled body feather, a long flight feather and a broad one.
// The vane runs from "bare" to the tip. Everything below it is loose fluff.
const SHAPES=[
 {long:86,wide:13,curl:2.1,bare:.30,fluff:15,split:1},
 {long:100,wide:14.5,curl:1.25,bare:.24,fluff:11,split:2},
 {long:116,wide:12,curl:.60,bare:.18,fluff:7,split:3},
 {long:98,wide:16.5,curl:-1.1,bare:.27,fluff:12,split:2},
];
// Two tones a coat. The second colours the tip, as it does on the bird herself.
// Each is a shade below the bird it came off, so the hen is always the brightest thing in the lane.
const COATS={
 hen:[['#f7e6c2','#ecca92'],['#f1dbae','#dca564']],
 rooster:[['#d9702f','#e39f42'],['#bd5122','#d9702f'],['#2f9aa9','#19697d']],
 knight:[['#dcb673','#935b31'],['#d3a257','#dfc48f']],
 queen:[['#f7e6c2','#c96c2c'],['#f1dbae','#ecca92']],
};
const art=new Map();
const SW=136,SH=96;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=a=>`rgb(${a.map(Math.round)})`;
const DUSK=rgb('#8a4a52');
function paintFeather(c,shape,pair,seed){
 const [base,tip]=pair.map(rgb),rnd=dice(seed),n=48,spine=[];
 let x=0,y=0,a=-shape.curl*.45;
 for(let i=0;i<=n;i++){const t=i/n;spine.push([x,y,a]);x+=cos(a)*shape.long/n;y+=sin(a)*shape.long/n;a+=shape.curl*(.30+1.4*t)/n;}
 const mid=k=>{const v=spine.map(p=>p[k]);return (max(...v)+min(...v))/2};
 c.translate(SW/2-mid(0),SH/2-mid(1));c.lineCap='round';c.lineJoin='round';
 const at=t=>spine[Math.round(clamp(t,0,1)*n)];
 // Loose fluff at the root curls back on itself, light enough to see through.
 for(let i=0;i<shape.fluff*2;i++){
  const t=.11+shape.bare*rnd(),side=i%2?1:-1,[px,py,pa]=at(t),len=shape.wide*(.85+.65*rnd())*(.55+.9*t/shape.bare*.5),b=pa+side*(.95+.45*rnd());
  c.strokeStyle=css(blend(base,DUSK,.04+.13*rnd()));c.lineWidth=2.1;c.globalAlpha=.9;
  c.beginPath();c.moveTo(px,py);c.bezierCurveTo(px+cos(b)*len*.5,py+sin(b)*len*.5,px+cos(b)*len*.95,py+sin(b)*len*.95,px+cos(b-side*.62)*len*1.08,py+sin(b-side*.62)*len*1.08);c.stroke();
 }
 c.globalAlpha=1;
 // The vane is one soft leaf. Its far side turns away from the light.
 // Full near the fluff and drawn out to a point. A blunt one looks like a banana from across the room.
 const wide=t=>{const u=clamp((t-shape.bare)/(1-shape.bare),0,1);return shape.wide*1.22*sin(PI*Math.pow(u*.98+.02,.60))*(1+.055*sin(u*41+seed));};
 const rim=(side,t)=>{const [px,py,pa]=at(t),w=wide(t)*(side<0?.86:1.1);return [px+cos(pa+side*1.12)*w,py+sin(pa+side*1.12)*w]};
 const ends=[...spine[0],...spine[n]],glow=dark=>{const g=c.createLinearGradient(ends[0],ends[1],ends[3],ends[4]);[[0,0],[.5,.05],[.78,.75],[1,1]].forEach(([t,k])=>g.addColorStop(t,css(blend(blend(base,tip,k),DUSK,dark))));return g};
 for(const side of [-1,1]){
  c.fillStyle=glow(side<0?0:.24);c.beginPath();c.moveTo(...at(shape.bare).slice(0,2));
  for(let t=shape.bare;t<=1.001;t+=.02)c.lineTo(...rim(side,t));
  for(let t=1;t>=shape.bare;t-=.05)c.lineTo(...at(t).slice(0,2));c.fill();
  // Fine barbs, all leaning towards the tip.
  for(let t=shape.bare+.03;t<.97;t+=.032){const [px,py]=at(t),[qx,qy]=rim(side,min(1,t+.05));c.strokeStyle=css(blend(blend(base,tip,clamp((t-.5)*2,0,1)),side<0?rgb('#ffffff'):DUSK,side<0?.35:.30));c.globalAlpha=.5;c.lineWidth=1;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo((px+qx)/2+cos(at(t)[2])*2,(py+qy)/2+sin(at(t)[2])*2,qx,qy);c.stroke();}
  c.globalAlpha=1;
 }
 // A split or two where it has been out in the weather.
 c.globalCompositeOperation='destination-out';
 for(let i=0;i<shape.split;i++){const side=(seed+i)%2?1:-1,t=.44+.14*i+.10*rnd(),[ax,ay]=rim(side,t),[bx,by]=rim(side,t+.075),[px,py]=at(t-.05);c.beginPath();c.moveTo(ax+(ax-px)*.2,ay+(ay-py)*.2);c.lineTo(px+(ax-px)*.26,py+(ay-py)*.26);c.lineTo(bx+(bx-px)*.2,by+(by-py)*.2);c.fill();}
 c.globalCompositeOperation='source-over';
 // The quill runs clear of the fluff and thins away before the tip.
 for(let i=0;i<n-3;i++){const [ax,ay]=spine[i],[bx,by]=spine[i+1];c.strokeStyle=css(blend(rgb('#e0a261'),blend(base,DUSK,.42),min(1,i/n*1.5)));c.lineWidth=4.6*(1-i/n)+.9;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();}
}
function feather(coat,tone,shape){
 const tones=COATS[coat]||COATS.hen,pair=tones[tone%tones.length],key=coat+tone%tones.length+shape;
 let out=art.get(key);if(out)return out;
 const plain=document.createElement('canvas');plain.width=SW;plain.height=SH;
 paintFeather(plain.getContext('2d'),SHAPES[shape],pair,shape*17+5);
 // The same soft dark line as the birds, so white down shows on pale stone.
 const line=document.createElement('canvas');line.width=SW;line.height=SH;
 const l=line.getContext('2d');for(let i=0;i<10;i++)l.drawImage(plain,cos(i/10*TAU)*2,sin(i/10*TAU)*2);
 l.globalCompositeOperation='source-in';l.fillStyle=INK;l.fillRect(0,0,SW,SH);
 out=document.createElement('canvas');out.width=SW;out.height=SH;
 const c=out.getContext('2d');c.globalAlpha=.72;c.drawImage(line,0,0);c.globalAlpha=1;c.drawImage(plain,0,0);
 art.set(key,out);return out;
}
// A busy floor holds two hundred of these. One sheet lets the browser draw them all in one go.
// It comes in two sizes, because fluff shrunk to a third in one step breaks into dots.
const sheets=[],ROW=8,coats=Object.values(COATS);
function slot(coat,tone,shape,sharp){
 // Asked for every feather in every frame, so the place is known by a number and not by its name.
 const tones=COATS[coat]||COATS.hen,key=coats.indexOf(tones)*64+tone%tones.length*8+shape,k=sharp?1:.5,w=SW*k,h=SH*k;
 let s=sheets[sharp];
 if(!s){s=sheets[sharp]={image:document.createElement('canvas'),slots:new Map(),w,h};s.image.width=ROW*(w+2);s.image.height=Math.ceil(Object.values(COATS).reduce((n,t)=>n+t.length,1)*SHAPES.length/ROW)*(h+2);}
 let at=s.slots.get(key);if(at)return at;
 const n=s.slots.size,c=s.image.getContext('2d');at={image:s.image,x:n%ROW*(w+2)+1,y:Math.floor(n/ROW)*(h+2)+1,w,h};
 c.imageSmoothingQuality='high';c.drawImage(feather(coat,tone,shape),at.x,at.y,w,h);s.slots.set(key,at);return at;
}
// The soft spot a feather throws on the floor sits in the last place on the same sheet.
function spot(sharp){
 const s=sheets[sharp],at=s.shade;if(at)return at;
 const k=sharp?1:.5,x=(ROW-1)*(s.w+2)+1,y=s.image.height-s.h-1,c=s.image.getContext('2d'),r=30*k;
 c.save();c.translate(x+s.w/2,y+s.h/2);c.scale(1,.36);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#160a1cff');g.addColorStop(.55,'#160a1cb0');g.addColorStop(1,'#160a1c00');
 c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.restore();
 return s.shade={x,y,w:s.w,h:s.h};
}
// How many may be about at once. A burst always gets in: the oldest on the floor are swept up to make room.
// Then the clouds in the air each give up a few, the biggest first, so that when four hens go
// together all four of them leave in a puff.
const ROOM={big:84,small:40};let bursts=0;
function sweep(parts,n,room){
 const all=parts.filter(p=>p.kind==='feather'&&p.life>0);let over=all.length+n-room;
 for(const p of all){if(over<=0)return;if(p.rest){p.life=0;over--;}}
 const clouds=new Map();for(const p of all)if(p.life>0){if(!clouds.has(p.burst))clouds.set(p.burst,[]);clouds.get(p.burst).push(p);}
 for(;over>0&&clouds.size;over--){
  let most=null;for(const c of clouds.values())if(!most||c.length>most.length)most=c;
  if(!most.length)return;most.pop().life=0;
 }
}
function shed({x,y,n,dir=null,coat='hen',random=Math.random}){
 const list=[],burst=++bursts,rand=(a,b)=>a+(b-a)*random();
 for(let i=0;i<n;i++){
  // Every other one is a scrap of down: out in a puff, and gone before it lands.
  const down=i%2===1,a=dir===null?random()*TAU:dir+rand(-1.2,1.2)*(down?1.4:1),v=down?rand(150,520):rand(40,340),life=down?rand(.40,.74):rand(2.4,2.9),shape=down?0:1+Math.floor(random()*3);
  // One feather in six lies about for a bit. The rest go almost as soon as they touch the flags.
  list.push({kind:'feather',burst,x:x+rand(-7,7),y:y+rand(-4,4),vx:cos(a)*v,vy:sin(a)*v*.6,z:rand(10,30),vz:rand(130,370),sway:random()*TAU,swing:rand(4.4,6.6),drift:rand(24,52)*(shape?1:.7),size:down?rand(.78,1.18):rand(.84,1.22),rot:random()*TAU,vr:rand(-10,10),flip:random()<.5?-1:1,shape,tone:random()<.62?0:1+Math.floor(random()*2),coat:COATS[coat]?coat:'hen',rest:0,lie:i%12===10?1.1:rand(.30,.62),life,max:life});
 }
 return list;
}
// Up with a jolt, then side to side on the way down like a leaf. Once it touches
// the flags it slides a hand's width, lies flat and is gone before the next hen
// arrives. The room is the open floor, so none of them settle on a wall.
function drift(p,dt,room){
 if(room){
  if(p.x<room.left){p.x=room.left;p.vx=abs(p.vx)*.4;}else if(p.x>room.right){p.x=room.right;p.vx=-abs(p.vx)*.4;}
  if(p.y<room.top){p.y=room.top;p.vy=abs(p.vy)*.4;}else if(p.y>room.bottom){p.y=room.bottom;p.vy=-abs(p.vy)*.4;}
 }
 if(p.rest){p.rest+=dt;const k=Math.exp(-7*dt);p.vx*=k;p.vy*=k;return;}
 p.vx-=p.vx*2.5*dt;p.vy-=p.vy*2.5*dt;
 p.vz=max(-104-26*abs(sin(p.sway)),p.vz-820*dt);
 p.sway+=dt*p.swing;p.vr*=1-2.1*dt;
 if(p.vz<0){const ease=min(1,-p.vz/90);p.x+=sin(p.sway)*p.drift*ease*dt;p.z+=abs(cos(p.sway))*9*ease*dt;p.rot+=(cos(p.sway)*1.5*ease+p.vr)*dt;}
 else p.rot+=p.vr*dt;
 p.z+=p.vz*dt;
 if(p.z<=0){p.z=0;p.vz=0;p.vx=sin(p.sway)*26;p.vy=0;p.rest=.0001;p.life=min(p.life,p.lie??.5);}
}
// Everything a player must be able to see coming: a hen making up her mind, where
// she will land, and a boss lining something up. Ovals of [x, y, half width, half height].
const LANDS=112,EGG=46;
function warnings(s){
 const out=[],body=b=>out.push([b.x,b.y-b.r*1.05,b.r*1.9,b.r*2.3]);
 if(!s)return out;
 for(const b of s.hens||[]){
  const a=b.act;
  if(b.peckWind>0||b.windTarget!=null||a&&a.step!=='on'&&a.step!=='run'&&a.step!=='oven')body(b);
  // Where a new hen's bang or honk will reach. Asked for by name, so no page has to load them.
  if(b.foe)for(const z of globalThis.CKFoeActs?.warns(b)||[])out.push(z);
  if(a?.kind==='cross'&&a.step==='wind')for(let i=1;i<=4;i++)out.push([b.x+cos(b.face)*i*52,b.y+7+sin(b.face)*i*44,42,28]);
  if(a?.kind==='pile'&&a.step==='jump')out.push([a.tx,a.ty,54,36]);
 }
 for(const q of s.fury?.eggs||[])out.push([q.tx,q.ty,EGG+10,EGG*.62+10],[q.x,q.y-q.z,18,20]);
 const b=s.boss;
 if(b&&(b.state==='tell'||b.state==='air'||b.state==='rush'||b.peckWind>0)){
  if(b.state!=='air')body(b);
  if(b.mark&&b.state!=='rush')out.push([b.mark.x,b.mark.y,LANDS+12,LANDS*.66+12]);
 }
 // A lane is a row of round patches. A ring is one.
 for(const m of globalThis.CKBossActs?.marks(s)||[]){
  if(m.kind==='ring'){if(!m.shade)out.push([m.x,m.y,m.r,m.r]);continue}
  for(let d=0;d<m.len;d+=m.w*1.4)out.push([m.x+cos(m.a)*d,m.y+sin(m.a)*d,m.w,m.w]);
 }
 return out;
}
function covers(zones,x,y){
 for(let i=0;i<zones.length;i++){const z=zones[i],dx=(x-z[0])/(z[2]+13),dy=(y-z[1])/(z[3]+9);if(dx*dx+dy*dy<1)return true;}
 return false;
}
// One sheet, one pass. The low pass goes on the floor before anything else, and takes
// the feathers in the air with it wherever they would hide a warning. On a small screen a
// feather's own shadow is a smudge three pixels wide, so it is left out.
function paint(c,parts,low,zones=[],small=false){
 let base=null,sharp=0,shade;
 for(const p of parts){
  if(p.kind!=='feather'||!(p.life>0)||low!==!!(p.rest||zones.length&&covers(zones,p.x,p.y-p.z)))continue;
  if(!base){base=c.getTransform();sharp=c.canvas?.width>1700?1:0;slot('hen',0,0,sharp);shade=spot(sharp);}
  const {a,b,c:k,d,e,f}=base,at=slot(p.coat,p.tone,p.shape,sharp),x=a*p.x+k*(p.y-p.z)+e,y=b*p.x+d*(p.y-p.z)+f;
  const fade=min(1,p.life*3),s=p.size*.27*(1+min(.22,p.z/420));
  if(!small&&p.shape&&p.z>5&&p.z<70){const w=.42*p.size;c.globalAlpha=.26*fade*(1-p.z/70);c.setTransform(a*w,b*w,k*w,d*w,a*p.x+k*(p.y+2)+e,b*p.x+d*(p.y+2)+f);c.drawImage(at.image,shade.x,shade.y,shade.w,shade.h,-SW/2,-SH/2,SW,SH);}
  // Foreshorten along the floor, not along the quill, once it is lying down.
  const turn=p.rest?.60+.36*Math.exp(-6*p.rest)*abs(cos(p.sway)):.34+.66*abs(cos(p.sway*.9+p.rot*.3)),flat=p.rest?turn:1,thin=s*p.flip*(p.rest?1:turn);
  const u=cos(p.rot),v=sin(p.rot),ax=s*u,ay=s*v*flat,bx=-thin*v,by=thin*u*flat;
  c.globalAlpha=fade;c.setTransform(a*ax+k*ay,b*ax+d*ay,a*bx+k*by,b*bx+d*by,x,y);
  c.drawImage(at.image,at.x,at.y,at.w,at.h,-SW/2,-SH/2,SW,SH);
 }
 if(base){c.setTransform(base);c.globalAlpha=1;}
}
/* ---------- the comic star ---------- */
const WORDS=['BONK!','DOINK!','CLONK!','BOINK!'];
// What a full big swing says when it lands. Numbered from BIG, so a hen never borrows one.
const BIG=10,BLOWS=['WALLOP!','DOLLOP!','SPLODGE!','THWACK!'],said=k=>WORDS[k]||BLOWS[k-BIG]||'';
const boards=new Map();
function spikes(c,points,outer,inner,seed){
 const rnd=dice(seed);c.beginPath();
 for(let i=0;i<points*2;i++){const a=i/(points*2)*TAU,d=i%2?inner*(.92+.16*rnd()):outer*(.76+.30*rnd());c.lineTo(cos(a)*d,sin(a)*d)}
 c.closePath();
}
function burst(kind,calm){
 const key=kind+(calm?'-calm':'');let out=boards.get(key);if(out)return out;
 out=document.createElement('canvas');out.width=out.height=220;const c=out.getContext('2d');c.translate(110,110);c.lineJoin='round';
 const word=kind>=0,points=word?13:9;
 spikes(c,points,96,word?66:46,kind+31);
 c.fillStyle=INK;c.strokeStyle=INK;c.lineWidth=11;c.stroke();c.fill();
 c.fillStyle=calm?'#e0a94e':'#ff8a22';c.fill();
 c.save();c.scale(.83,.83);spikes(c,points,96,word?68:47,kind+31);c.fillStyle=calm?'#ecc87e':'#ffd23c';c.fill();c.restore();
 if(!word){c.save();c.scale(.52,.52);spikes(c,points,96,50,kind+31);c.fillStyle=calm?'#f3dfb4':'#fffbe6';c.fill();c.restore();}
 else{
  c.rotate(-.12);c.textAlign='center';c.textBaseline='middle';c.font='900 47px "Lilita One", "Arial Black", sans-serif';
  const w=c.measureText(said(kind)).width,k=min(1,140/w);c.scale(k,k*1.12);
  c.lineWidth=13;c.strokeStyle=INK;c.strokeText(said(kind),0,3);c.fillStyle='#fffbe6';c.fillText(said(kind),0,3);
 }
 boards.set(key,out);return out;
}
const STAR=.30;
function star(x,y,size,word=-1,dir=0){const life=word>=0?.48:STAR;return {kind:'bonk',x,y,vx:0,vy:0,size,word,dir,life,max:life}}
function drawStar(c,p,flash,still){
 const age=p.max-p.life,u=clamp(age/p.max,0,1),calm=!flash||still;
 // Calm play keeps the star, small and steady: no pop, no streaks, no white heart.
 const pop=calm?.72:age<.05?.45+.80*age/.05:age<.11?1.25-.25*(age-.05)/.06:1-.10*u;
 const fade=calm?.62*min(1,(1-u)*2.2):min(1,(1-u)*(p.word>=0?4:2.6)),R=p.size*pop;
 c.save();c.translate(p.x,p.y-(p.word>=0?26*u*(calm?0:1):0));
 if(!calm){
  const reach=1-(1-u)*(1-u),rnd=dice(Math.round(p.x*7+p.y));
  c.lineCap='round';
  const streaks=[];for(let i=0;i<9;i++){const a=i/9*TAU+rnd()*.5,near=p.size*(.72+.62*reach),far=near+p.size*(.18+.42*rnd())*(1-u);streaks.push([cos(a)*near,sin(a)*near*.8,cos(a)*far,sin(a)*far*.8]);}
  // Three strokes for the lot: the dark edge, then the two golds.
  for(const [w,col,mine] of [[5.4,INK,()=>true],[2.6,'#ffe08a',i=>i%3],[2.6,'#fffbe6',i=>i%3===0]]){
   c.globalAlpha=(1-u)*(w>4?.62:1);c.strokeStyle=col;c.lineWidth=w*(1-.6*u);c.beginPath();
   streaks.forEach(([x,y,X,Y],i)=>{if(mine(i)){c.moveTo(x,y);c.lineTo(X,Y)}});c.stroke();
  }
 }
 c.globalAlpha=fade;if(!calm&&p.word<0)c.rotate(.5*u+p.dir);
 c.drawImage(burst(p.word,calm),-R*1.15,-R*1.15,R*2.3,R*2.3);c.restore();
}
// Three dizzy stars over a hen who has lost her place.
function dizzy(c,x,y,r,t,weight,still){
 c.save();c.globalAlpha=weight;c.lineJoin='round';
 for(let i=0;i<3;i++){
  const a=(still?.6:t*5.2)+i*TAU/3,px=x+cos(a)*r*.92,py=y+sin(a)*r*.30,s=r*(.23+.06*sin(a));
  c.save();c.translate(px,py);c.rotate(a);c.beginPath();for(let k=0;k<10;k++){const d=k%2?s*.46:s,b=k*PI/5;c.lineTo(cos(b)*d,sin(b)*d)}c.closePath();
  c.lineWidth=2.6;c.strokeStyle=INK;c.stroke();c.fillStyle=i?'#ffd84a':'#fff6cf';c.fill();c.restore();
 }
 c.restore();
}
/* ---------- a hen going home ---------- */
const FIELDS=['type','foe','chickSkin','bare','broodQueen','broodBoss','color','kit','r','face'];
// Only the plain facts of the bird travel, so every screen can throw the same one.
function parcel(b){const o={};for(const k of FIELDS)if(b[k]!=null)o[k]=b[k];return o}
// She turns to the room on her way past, because the face is the best part.
function ghost(facts,id){return {...facts,id,face:PI*(.5+(cos(facts.face||0)<0?.16:-.16)),chick:true,fx:{},startled:1,shove:{age:.15},flutter:1,stun:0,flash:.10,hp:1,max:1,walk:0,vx:0,vy:0,peck:0,peckWind:0,peckStrike:0}}
function flap(e,age){e.flutter=.5+.5*sin(age*34);e.flash=max(0,.10-age);e.startled=1}
// Heavier birds are harder to throw. The mother hen only ever tumbles.
function throwOf(b,{power=1,roll=1}={}){
 const heavy=b.type==='heavy'||b.broodBoss,sky=!b.broodBoss&&roll<(power>1?.45:.10);
 return {sky,speed:(heavy?250:360)*(.85+.25*power),word:sky||heavy||b.broodBoss};
}
return {COATS,SHAPES,WORDS,BIG,BLOWS,said,STAR,ROOM,feather,shed,sweep,drift,warnings,paint,star,drawStar,dizzy,parcel,ghost,flap,throwOf};
});
