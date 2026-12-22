/* Live faction armour only: geometry stays outside baked sprite caches and combat state. */
(function(root){'use strict';
 const bastions=typeof Image==='undefined'?null:new Image();
 if(bastions)bastions.src='game/bastions.webp';
 const muster=typeof Image==='undefined'?null:new Image();
 if(muster)muster.src='game/muster.webp';
 const frontage=typeof Image==='undefined'?null:new Image();
 if(frontage)frontage.src='game/tour-front.webp';
 const mantle=typeof Image==='undefined'?null:new Image();
 if(mantle)mantle.src='game/mantle.webp';
 const eaves=typeof Image==='undefined'?null:new Image();
 if(eaves)eaves.src='game/eaves.webp';
 const galleryReady=()=>eaves?.complete&&eaves.naturalWidth===1920&&eaves.naturalHeight===1152;
 // Only the live field needs a full-resolution decode. Setup uses small
 // independent plates so a late preview cannot replace a different match.
 const maps=['brawl','ctf','siege'],previews={},sails=typeof Image==='undefined'?null:new Image();
 let terrain=null,active='';
 // Header dimensions may be visible long before a WebP is drawable.
 // Never cache an empty field under the key for the completed image.
 const decoded=new WeakSet();
 function loadPlate(src){
  const img=new Image();img.decoding='async';
  if(!img.decode)img.onload=()=>decoded.add(img);
  img.src=src;
  img.decode?.().then(()=>decoded.add(img),()=>{
   if(img.complete&&img.naturalWidth)decoded.add(img);
  });
  return img;
 }
 if(sails){
  sails.src='game/ford-sails.png';
  for(const key of maps){
   previews[key]=loadPlate('game/front-'+key+'-small.webp');
  }
 }
 function landscape(mode){
  if(!sails||!maps.includes(mode))return null;
  if(mode!==active){
   active=mode;terrain=loadPlate('game/front-'+mode+'.webp');
  }
  return decoded.has(terrain)&&terrain.naturalWidth===3200&&terrain.naturalHeight===1800?terrain:null;
 }
 function available(mode){
  const plate=previews[mode];
  return decoded.has(plate)&&plate.naturalWidth===800&&plate.naturalHeight===450?plate:null;
 }
 function leave(){active='';terrain=null;}
 const sigil=id=>id==='angel'?2:id==='rice'?1:0;
 function keep(c,id,x,y,width){
  if(bastions?.complete&&bastions.naturalWidth===2304){
   const span=width*1.105;
   c.drawImage(bastions,768*sigil(id),0,768,768,x-span/2,y-span*.84,span,span);
   return true;
  }
  if(!mantle?.naturalWidth)return false;
  c.drawImage(mantle,640*sigil(id)+1,4,638,510,x-width/2,y-width*.8,width,width*.8);
  return true;
 }
 // Keep complete shopfronts on each bank. Never stretch a house over a ford.
 function galleryBays(f){
  const bays=[];
  for(let team=0;team<2;team++){
   const end=1600*(team+1);let left=team*1600;
   const span=right=>{
    if(right<=left)return;
    const width=right-left,count=Math.round(width/100);
    for(let i=0;i<count;i++){
     const x=left+Math.round(i*width/count);
     bays.push({team,x,width:left+Math.round((i+1)*width/count)-x});
    }
   };
   for(const cx of f.rivers){
    if(cx+f.half<=left||cx-f.half>=end)continue;
    span(cx-f.half);left=cx+f.half;
   }
   span(end);
  }
  return bays;
 }
 function gallery(c,houses,f){
  const ready=galleryReady();
  for(const [index,bay] of galleryBays(f).entries()){
   const row=sigil(houses[bay.team]);
   for(const y of [0,1652]){
    const cell=(index+(y?3:0))%8;
    if(ready)c.drawImage(eaves,cell*240+1,row*384+2,238,358,bay.x,y-3,bay.width,151);
    else c.drawImage(mantle,cell*240+1,530+row*217.5,238,214,bay.x,y,bay.width,144);
    const x=bay.x+bay.width*.12,h=y+124;
    const g=c.createRadialGradient(x,h,0,x,h,56);
    g.addColorStop(0,'#ffd58d69');g.addColorStop(1,'#ff772000');
    c.fillStyle=g;c.fillRect(x-56,h-56,112,112);
   }
  }
 }
 const INK='#291A33',STEEL='#D4D8CE',SHADE='#87928D',CREAM='#FFF0CF';
 function shape(c,points,fill){c.beginPath();for(let i=0;i<points.length;i++)c[i?'lineTo':'moveTo'](...points[i]);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=INK;c.lineWidth=.105;c.lineJoin='round';c.stroke();}
 function oval(c,x,y,rx,ry,fill,rotation=0){c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=INK;c.lineWidth=.105;c.stroke();}
 function drawBack(c,e,r,options={}){
  const faction=e&&e.faction;if(!['custardia','rice'].includes(faction)||!(r>0))return;
  // This layer is behind the entire accepted knight, including both visors, cosmetics and arms.
  // Symmetric shoulder attachments remain visible from every facing without reflecting an attack.
  c.save();c.translate(0,-(options.bob||0));c.scale(r,r);
  if(faction==='custardia'){
   // Saucepan handles have actual hollow centres; the rounded bell rim widens at the waist.
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.beginPath();c.ellipse(1.05,-.38,.34,.24,0,0,Math.PI*2);c.strokeStyle=INK;c.lineWidth=.23;c.stroke();c.strokeStyle=STEEL;c.lineWidth=.105;c.stroke();
    c.beginPath();c.moveTo(.64,-.56);c.quadraticCurveTo(.89,-.65,.96,-.34);c.lineTo(1.03,.49);c.quadraticCurveTo(.97,.68,.55,.55);c.closePath();c.fillStyle=CREAM;c.fill();c.strokeStyle=INK;c.lineWidth=.105;c.stroke();c.restore();
   }
   c.beginPath();c.moveTo(-.96,.46);c.quadraticCurveTo(0,.77,.96,.46);c.strokeStyle=INK;c.lineWidth=.14;c.stroke();c.strokeStyle=STEEL;c.lineWidth=.06;c.stroke();
  }else{
   // Broad bowl rim and tiered shoulder plates contrast with Custardia's hollow handles.
   for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,[[.51,-.78],[1.26,-.78],[1.26,-.53],[1.12,-.53],[1.12,-.25],[.97,-.25],[.97,.04],[.59,.16]],STEEL);
    shape(c,[[.59,-.23],[1.07,-.23],[1.07,.07],[.94,.07],[.94,.35],[.62,.46]],SHADE);
    // A short grain crest sits outboard of the helm, never on top of its visor.
    c.beginPath();c.moveTo(.94,-.73);c.quadraticCurveTo(1.02,-1.1,.91,-1.43);c.strokeStyle=INK;c.lineWidth=.1;c.stroke();
    oval(c,.84,-1.22,.1,.22,CREAM,-.48);oval(c,1.05,-1.05,.1,.21,CREAM,.48);c.restore();
   }
  }
  c.restore();
 }
 // This background is baked on mode change. Keep the centre clear for combat.
 function field(c,mode,f,art,renderer,houses=['custardia','rice'],preview=false){
  // The first playable frame and the minimap share the overview's render.
  // When the full field decodes it replaces the same composition in place.
  const plate=preview?available(mode):landscape(mode)||available(mode);
  if(plate){
   c.save();c.drawImage(plate,0,0,3200,1800);
   if(galleryReady()||mantle?.naturalWidth)gallery(c,houses,f);
   if(mode!=='ctf'){
    c.save();c.translate(1600,890);c.rotate(-.51);c.globalAlpha=.63;
    art.inlay?.(c,0,0,0,153);c.restore();
   }
   c.strokeStyle='#291e36';c.lineWidth=17;c.strokeRect(0,0,3200,1800);c.restore();
   return true;
  }
  const festival=!!mantle?.naturalWidth;
  const fair=mode==='brawl',locks=mode==='siege',
   ground=locks?['#53465e','#928095','#554965']:fair?['#577941','#aac363','#5c864b']:['#356865','#81aa78','#406662'];
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
  function line(points,width,col){
   c.beginPath();points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function set(i,x,y,w){oval(x+9,y-3,w*.4,w*.105,'#271b3f44');art.model(c,i,x,y,w);}
  c.save();c.lineCap='round';c.lineJoin='round';
  const g=c.createLinearGradient(0,0,0,1800);ground.forEach((s,i)=>g.addColorStop(i/2,s));rect(0,0,3200,1800,g);
  const guild=root.CKGilded,stone=locks?'dungeon':fair?'grass':'bog';
  if(guild)root.CKGuildLight.ground(c,3200,1800,0,68,stone);
  for(let i=0;i<2800;i++){
   const x=((i+9)*2654435761>>>0)/4294967296*3200,y=(Math.sin(i*22.31)*6743%1+1)%1*1800;
   if(locks){rect(x,y,18+i%19,12,'#2411340c');rect(x+1,y+1,17+i%19,1,'#fff6a216')}
   else line([[x,y],[x+20,y+2],[x+27,y-4]],3,'#253a380f');
   if(i%3===1)line([[x-4,y-5],[x,y],[x+6,y-8]],2,locks?'#452a4b33':'#2c4b3655');
   if(!locks&&i%9===2)line([[x,y],[x+3,y-5]],2,'#ffdd80a1');
  }
  for(const y of f.lanes){
   const route=[[250,900],[420,y],[2780,y],[2950,900]];
   for(const [width,color] of [[f.road*2+20,'#281f3c36'],[f.road*2+8,'#4b38467a'],[f.road*2,locks?'#aa8c83':'#d1ad78'],[f.road*2-15,locks?'#907583':'#e1bd87']])line(route,width,color);
   if(renderer?.paving?.naturalWidth)renderer.pave(c,420,y-f.road+8,2360,2*f.road-16,4*(f.road-8)/2,.89);
   else for(let j=0;j<5;j++)for(let i=0;i<39;i++){
    const x=436+60*i+j%2*28;
    rect(x,y-69+28*j,54,24,(i+j)%3?'#3629410c':'#ffe1b42b');
   }
   if(frontage?.naturalWidth){
    for(let i=0;i<3;i++)c.drawImage(frontage,1,1+(locks?600:fair?0:300),1918,298,420+i*2360/3,y-f.road,2360/3+.5,2*f.road);
   }
   if(fair)for(let i=0;i<16;i++){
    const x=530+140*i;
    if(Math.abs(x-1600)<310&&y===900)continue;
    for(const dy of [-60,60])line([[x,y+dy-9],[x+(x<1600?11:-11),y+dy],[x,y+dy+9]],4,'#fff6c79c');
   }
  }
  for(const cx of f.rivers){
   const a=cx-f.half,w=f.half*2;
   rect(a-19,0,w+38,1800,locks?'#49394e':'#466a56');
   rect(a-8,0,w+16,1800,locks?'#bba494':'#b6cd85');
   const water=c.createLinearGradient(a,0,a+w,0);
   for(const [u,col] of [[0,'#32606a'],[.08,'#50adb4'],[.5,locks?'#344d6d':'#3d899f'],[.95,'#57b3b1'],[1,'#336278']])water.addColorStop(u,col);
   rect(a,0,w,1800,water);
   for(let i=0;i<185;i++){
    const x=a+14+i*61.5%(w-60),y=i*54.91%1800;
    line([[x,y],[x+14,y+2],[x+25,y-1]],2,'#d1fff477');
   }
   for(const side of [-1,1])for(let j=0;j<43;j++){
    const x=cx+side*(f.half+10),y=j*43;
    if(locks)rect(x-12,y,24,39,'#867284');
    else {oval(x,y,14,13,'#5d8648');oval(x-2,y-3,10,9,'#98be68');}
   }
   for(const y of f.lanes){
    const r=f.road;
    rect(a-32,y-r,w+64,r*2+10,'#482c44');
    const n=Math.floor((w+58)/27),s=(w+58)/n;
    for(let j=0;j<n;j++){
     const x=a-29+j*s;
     rect(x,y-r,s-2,r*2,j%2?'#b9764d':'#c88753');
     rect(x+1,y-r,3,r*2,'#ffdb8e84');
     for(const z of [-1,1])oval(x+s*.5,y+z*(r-15),2.7,2.7,'#4e3244');
    }
    if(frontage?.naturalWidth)c.drawImage(frontage,locks?962:2,902,956,296,a-31,y-r,w+62,2*r);
    for(const z of [-1,1]){
     const h=y+z*r;
     line([[a-32,h],[a+w+32,h]],11,'#543447');line([[a-32,h-3],[a+w+32,h-3]],5,'#e4b572');
     for(const x of [a-26,a+w+26]){
      oval(x,h,14,11,'#301f39');oval(x,h-5,10,9,'#efbf66');
      if(locks)set(11,x,h,65);
     }
    }
   }
  }
  if(mode!=='ctf'){
   c.save();c.translate(1600,900);
   for(const [r,col] of [[218,'#36253e99'],[212,'#daac77'],[206,'#514059']]){
    c.beginPath();c.roundRect(-r,-r,r*2,r*2,r*.68);c.fillStyle=col;c.fill();
   }
   c.clip();
   const stones=locks?['#927e95','#857288','#887789']:['#c49b81','#c79f86','#b98d78'];
   if(renderer?.paving?.naturalWidth){
    rect(-210,-210,420,420,locks?'#a796ab':'#d6ae92');
    renderer.pave(c,-210,-210,420,420,240,.93);
   }else for(let j=-6;j<6;j++)for(let i=-4;i<4;i++){
    const x=i*72+(j%2)*36,y=j*36;
    rect(x,y,71,35,stones[Math.abs(i*7+j*19)%3]);rect(x,y,69,2,'#ffe3a839');
   }
   c.restore();
  }
  // A distant skyline outside the travelled lanes matches the tournament sets.
  const district=locks?'dungeon':fair?'grass':'ice';
  if(festival)gallery(c,houses,f);
  else if(art.district)for(const y of [74,1726]){
   for(let i=0;i<4;i++)art.district(c,district,0,400+i*800,y,810,170);
  }
  // Paved margins and orchard beds follow the map's existing banks.
  // Only paint ground patterns in open lanes. Tall pieces stay on the perimeter.
  for(const y of [188,1612]){
   let start=0;
   for(const end of [...f.rivers.map(cx=>cx-f.half-28),3200]){
    const span=end-start;
    rect(start,y-40,span,80,locks?'#24183652':'#21412e39');
    rect(start,y+(y>900?-40:38),span,3,locks?'#e5b76f99':'#d9db9085');
    start=end+2*((f.half||0)+28);
   }
   for(let x=65;x<3200;x+=92){
    if(f.rivers.some(cx=>Math.abs(x-cx)<f.half+50))continue;
    const k=Math.floor(x/92);
    if(!fair&&!locks&&k%4===2)continue;
    if(locks){
     if(k%3===1)art.tile?.(c,district,5,x,y,86,86);
     else art.tile?.(c,district,k%4?1:2,x,y,92,87);
    }else if(fair){
     if(k%5===2)art.model(c,10,x,y+33,96);
     else art.district?.(c,district,6,x,y,90,73);
    }else{
     art.model(c,k%4===1?2:3,x,y+34,76+(k*9%24));
    }
   }
  }
  // The side streets share the arena's gold and jade heraldry.
  for(const y of f.lanes)for(const side of [-1,1]){
   const ink=side<0?'#7c334a':'#195569',edge=side<0?'#ffc454':'#73e0db';
   for(const dir of [-1,1]){
    const h=y+dir*(f.road-9);
    for(let x=458;x<1440;x+=35){
     const u=side<0?x:3200-x;
     if(f.rivers.some(cx=>Math.abs(u-cx)<f.half+56))continue;
     rect(u-16,h-3,32,6,ink);rect(u-14,h-2,28,2,edge);
    }
   }
   if(!fair)for(const shift of [625,1195]){
    const x=side<0?shift:3200-shift;
    c.save();c.translate(x,y);c.scale(-side,1);c.globalAlpha=.44;
    for(const offset of [-10,10])line([[offset-9,-19],[offset+9,0],[offset-9,19]],6,'#fff0b5');
    c.restore();
   }
  }
  if(!fair){
   // Recessed sluice gutters and rivets at the ends of each drawbridge.
   for(const cx of f.rivers)for(const y of f.lanes)for(const side of [-1,1]){
    const x=cx+side*(f.half+24);
    rect(x-7,y-f.road,14,2*f.road,'#513450');
    rect(x-5,y-f.road,10,2*f.road,'#a28078');
    for(const k of [-.67,-.22,.22,.67])rect(x-3,y+k*f.road-3,6,6,'#ffe199');
   }
  }
  if(mode!=='ctf'){
   c.save();c.globalAlpha=.39;
   c.translate(1600,900);c.rotate(-.56);
   art.inlay?.(c,0,0,0,228);c.restore();
  }
  for(const side of [0,1]){
   const X=x=>side?3200-x:x;
   for(const y of [900]){
    for(const [r,color] of [[208,'#48324c'],[201,'#cfa97d'],[193,side?'#488390':'#9d4b62']]){
     c.beginPath();c.roundRect(X(260)-r,y-r*.82,r*2,r*1.64,42);c.fillStyle=color;c.fill();
    }
   }
   if(!festival&&!guild)for(let i=0;i<16;i++){
    const x=X(62+i*94);
    for(const y of [134,1797]){
     if(locks&&Math.abs(62+i*94-930)<133)continue;
     if(art.vale?.naturalWidth&&i%3!==1)continue;
     if(i===4&&art.tile?.(c,locks?'factory':fair?'grass':'ice',4,x,y-77,255,213))continue;
     set(locks&&i%4===1?6:i%5===0&&fair?5:fair?2:3,x,y+sinus(i)*21,144+i%4*18);
    }
   }
  }
  if(guild&&!festival){
   // Heraldry follows the same colour temperature as the court of origin.
   for(const y of [137,1792])for(let j=0;j<20;j++){
    const x=80+j*160;
    if(f.rivers.some(cx=>Math.abs(cx-x)<f.half+35))continue;
    if(j%5===4||j%3!==0)guild.model(c,stone,j%5===4?'guild':locks?'kiln':'pine',x,y,j%5===4?78:101,74);
    if(j%3===0)guild.glow(c,x,y-40,81,'#ffb04477');
   }
  }
  for(const prop of f.props){
   const {i,x,y,w,r}=prop;
   // Small inset paving and planting make the collision footprint legible.
   c.save();c.translate(x,y);c.scale(1,.57);
   for(const [size,col] of [[r+21,'#271d374a'],[r+16,locks?'#c9a286':'#bfbe6e'],[r+10,locks?'#705b76':'#578054']]){
    c.fillStyle=col;c.beginPath();c.roundRect(-size,-size,2*size,2*size,22);c.fill();
   }
   c.restore();
   for(const sign of [-1,1]){
    if(locks)art.tile?.(c,district,3,x+sign*(r+5),y+20,44,43);
    else art.piece?.(c,6,x+sign*(r+4),y+19,47);
   }
   if(guild&&i!==4&&i!==5){
    const shape=({2:'pine',3:'standard',6:'kiln',7:'spire',10:'belfry'})[i]||'spire';
    const size=r*1.88;
    oval(x+15,y+3,r*1.27,r*.54,'#29133c55');
    guild.model(c,stone,shape,x,y,size,shape==='standard'?r*1.18:1.55*r);
    if(i!==2)guild.glow(c,x-5,y-r*.78,r*1.49,'#ffbf5259');
   }else if(i===4&&art.harvest?.naturalWidth){
    oval(x+5,y,w*.37,w*.09,'#271b3f44');
    art.piece(c,1,x,y+r*.56-w*.366,w);
   }else if(i===2&&art.vale?.naturalWidth){
    oval(x+5,y,w*.37,w*.09,'#271b3f44');
    art.district(c,district,6,x,y-w*.23,w,w*.92);
   }else set(i,x,y+r*.56,w);
   if(i===10)art.piece?.(c,5,x+w*.32,y,63);
  }
  for(const cx of f.rivers)for(let j=0;j<16;j++){
   const y=j*117+35;
   if(f.lanes.every(ly=>Math.abs(y-ly)>f.road+52))art.piece?.(c,6,cx+(j%2?1:-1)*(f.half-37),y,61,j);
  }
  // Light the scenery once, below knights, team colours and telegraphs.
  const sky=c.createLinearGradient(0,0,780,1800);
  sky.addColorStop(0,locks?'#ed9b7540':'#ffe19633');
  sky.addColorStop(.54,'#ffd87008');
  sky.addColorStop(1,'#2c163846');
  rect(0,0,3200,1800,sky);
  if(guild)root.CKGuildLight.light(c,3200,1800,stone);
  function sinus(i){return Math.sin(i*2.43)}
  c.strokeStyle='#281e39';c.lineWidth=27;c.strokeRect(0,0,3200,1800);c.restore();
 }
 function overview(canvas,mode,houses=['custardia','rice']){
  const c=canvas.getContext('2d'),art=root.CKTournamentArt,f=root.CKMassBattle.fields[mode];
  c.save();c.scale(canvas.width/3200,canvas.height/1800);
  const baked=field(c,mode,f,art,root.CKRenderer,houses,true);
  for(const [x,i] of [[260,0],[2940,1]])if(!keep(c,houses[i],x,1080,530))art.model(c,i,x,1080,530);
  life(c,mode,f,art,0,baked);
  for(const lane of [0,2]){
   const y=f.lanes[lane];art.piece?.(c,0,1600,y,182);
  }
  c.restore();
 }

 function ambience(c,mode,f,t){
  c.save();
  // Lantern light is reflected in the water and interrupted by the bridges.
  for(const cx of f.rivers){
   const edge=cx-f.half;
   // Reflections stop at the inner face of each gallery, clear of the parapet.
   const inset=mode==='siege'?15:31;
   c.save();c.beginPath();let last=151;
   for(const y of [...f.lanes,1644+f.road+10]){
    const end=y-f.road-10;
    if(end>last)c.rect(edge+inset,last,2*(f.half-inset),end-last);
    last=y+f.road+10;
   }
   c.clip();
   const depth=c.createLinearGradient(edge+inset,0,cx+f.half-inset,0);
   for(const [a,color] of [[0,'#12364100'],[.13,'#15536612'],[.5,'#1d476436'],[.87,'#15536612'],[1,'#12364100']])depth.addColorStop(a,color);
   c.fillStyle=depth;c.fillRect(edge,0,2*f.half,1800);
   for(let i=0;i<105;i++){
    const u=Math.sin(i*4.325+t*.19),x=cx+u*(f.half-28),y=(i*83+t*24)%1800;
    c.fillStyle=i%3?'#ffe7b2':'#adfffd';c.globalAlpha=.08+.14*(1+Math.sin(t*2.3+i*3));
    c.fillRect(x,y,6+Math.cos(t+i)*5,1.2);
   }
   c.globalAlpha=1;
   for(const y of f.lanes)for(const side of [-1,1])for(const d of [-1,1]){
    const x=cx+side*(f.half-13),v=y+d*(f.road+6);
    const glow=c.createRadialGradient(x,v,0,x,v,84);
    glow.addColorStop(0,'#ffc2638a');glow.addColorStop(1,'#ff981100');c.fillStyle=glow;c.fillRect(x-84,v-84,168,168);
   }
   c.restore();
  }
  for(const {i,x,y} of f.props){
   if(i===4&&sails?.naturalWidth===512){
    c.save();c.translate(x,y-29);c.scale(1,.83);c.rotate(t*.61+x);
    c.drawImage(sails,-84,-84,168,168);c.restore();
   }
   if(i===6){
    const cy=y-82;
    const flame=c.createRadialGradient(x,cy,2,x,cy,84+4*Math.sin(x+t*7));
    flame.addColorStop(0,'#ffe68da3');flame.addColorStop(.36,'#ff9c3759');flame.addColorStop(1,'#ff6d1000');
    c.fillStyle=flame;c.fillRect(x-90,cy-90,180,180);
    for(let j=0;j<9;j++){
     const p=(x*.035+j*.37+t*.67)%1;
     c.globalAlpha=(1-p)*.97;c.fillStyle=j%2?'#ffd372':'#ff8531';
     c.fillRect(x+16*Math.sin(x+j*2+p*3)+p*20,cy-p*92,2,3.6);
    }
   }
   if(i===2||i===3){
    for(let j=0;j<3;j++){
     const p=(j/3+x*.113+t*.21)%1;
     c.save();c.translate(x-36+Math.sin(j*6.1+x)*43+109*p,y-93+130*p+9*Math.sin(j+p*13));
     c.rotate(5*p+j);c.globalAlpha=Math.sin(Math.PI*p)*.87;
     c.scale(.38+Math.abs(Math.cos(t*2+j))*.62,1);
     c.fillStyle=i===3?'#9ecd88':j%2?'#fee7c6':'#e9a29a';
     c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(1,-5,5,0);c.quadraticCurveTo(0,5,-5,0);c.fill();c.restore();
    }
   }
   c.globalAlpha=1;
  }
  c.restore();
 }
 function life(c,mode,f,art,t,baked=active===mode&&(decoded.has(terrain)&&terrain?.naturalWidth===3200||!!available(mode))){
  if(baked){ambience(c,mode,f,t);return;}
  if(!art?.piece)return;
  c.save();
  if(mantle?.naturalWidth){
   // Smoke and window light sit behind the fighters. No floor markers.
   for(const y of [6,1658])for(let j=0;j<16;j++){
    const x=j*200+178;
    for(let k=0;k<3;k++){
     const p=(t*.37+j*.61+k/3)%1,r=9+25*p;
     const g=c.createRadialGradient(0,0,0,0,0,r);
     g.addColorStop(0,'rgba(251,214,190,'+(.31*(1-p))+')');g.addColorStop(1,'#ffddbb00');
     c.save();c.translate(x+21*p+5*Math.sin(p*5+j),y-90*p);c.scale(.88,1.24);
     c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
   }
  }else if(root.CKGilded)for(const y of [137,1792])for(let j=0;j<20;j+=3){
   const x=80+j*160;
   if(j%5===4||f.rivers.some(cx=>Math.abs(cx-x)<f.half+35))continue;
   root.CKGilded.standard(c,mode==='siege'?'dungeon':mode==='ctf'?'bog':'grass',x,y,76,t);
  }
  for(const {i,x,y,w,r} of f.props){
   if(i===4)art.piece(c,2,x,y+r*.56-w*.47,w*.97,t*.8+x);
   if(i===5||i===6){
    for(let j=0;j<4;j++){
     const q=(t*.27+.25*j+x*.11)%1;
     oval(c,x+w*.21+Math.sin(q*5)*9,y-w*(.61+q*.47),3+q*14,4+q*7,'rgba(255,231,198,'+(.52*(1-q))+')');
    }
   }
  }
  for(const cx of f.rivers){
   for(let j=0;j<44;j++){
    const y=(j*47+t*23)%1800,x=cx+Math.sin(j*6.8)*(f.half-35);
    if(f.lanes.some(ly=>Math.abs(ly-y)<f.road+20))continue;
    oval(c,x,y,10+6*Math.sin(t*2+j),1.8,'#fffad483');
   }
   for(const y of f.lanes){
    for(const side of [-1,1])for(const k of [-1,1]){
     const x=cx+side*(f.half+31),h=y+k*(f.road+16);
     art.piece(c,4,x,h-24,68);
     const r=47+5*Math.sin(t*3+x);
     const g=c.createRadialGradient(x,h-36,1,x,h-36,r);
     g.addColorStop(0,'#ffdc8780');g.addColorStop(1,'#fff59100');
     c.fillStyle=g;c.fillRect(x-r,h-36-r,2*r,2*r);
    }
   }
   for(const side of [-1,1]){
    const y=900+side*268+Math.sin(t*.43)*47;
    for(let j=0;j<3;j++){
     const x=cx+Math.sin(t*.65-j*.5+side)*f.half*.48+36-j*34,h=y+j*16+Math.sin(t*2+j)*4;
     oval(c,x,h+9,26-j*4,5,'#f4f6d395');art.piece(c,3,x,h,55-j*10,.09*Math.sin(t*2+j));
    }
   }
  }
  if(mode==='brawl'){
   for(const y of [243,1530])for(let a=400;a<2800;a+=400){
    c.strokeStyle='#573047';c.lineWidth=4;c.beginPath();c.moveTo(a,y);c.quadraticCurveTo(a+200,y+74,a+400,y);c.stroke();
    for(let j=1;j<10;j++){
     const x=a+j*40,h=y+j*(10-j)*1.48;
     shape(c,[[x-14,h],[x+14,h],[x+7*Math.sin(t*3+j),h+24+4*Math.sin(t*2+j)]],['#ed7181','#ffda77','#69d5c9'][j%3]);
    }
   }
  }
  // Flashes of lamplight and moving water stay behind the fighters.
  for(const cx of f.rivers){
   for(let i=0;i<14;i++){
    const y=(i*121+t*19)%1800;
    if(f.lanes.some(ly=>Math.abs(y-ly)<f.road+33))continue;
    const side=i%2?1:-1,x=cx+side*(f.half-19);
    c.fillStyle='#d7fcf8a1';c.fillRect(x-9,y,18+7*Math.sin(t*2+i),2);
   }
  }
  if(mode==='siege')for(const y of [188,1612])for(let k=1;k<35;k+=3){
   const x=65+k*92;
   if(f.rivers.some(cx=>Math.abs(x-cx)<f.half+50))continue;
   const radius=81+7*Math.sin(t*2.9+k);
   const lamp=c.createRadialGradient(x,y,0,x,y,radius);
   lamp.addColorStop(0,'#fff299a3');lamp.addColorStop(.4,'#ffae5750');lamp.addColorStop(1,'#ff632400');
   c.fillStyle=lamp;c.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  for(let i=0;i<78;i++){
   const x=(i*439+t*27)%3200,y=(i*317+t*14+Math.sin(t+i)*17)%1800;
   oval(c,x,y,3+Math.cos(t+i),2,mode==='siege'?'#ffcd8899':mode==='ctf'?'#fff9d770':'#fbd9ad9c');
  }
  c.restore();
 }
 function beacon(c,house,x,y,size,t,bell=false){
  if(muster?.naturalWidth!==1536)return false;
  const index=house?sigil(house)+1:0;
  c.save();c.translate(x,y);
  const radius=size*.58;
  c.save();c.scale(1,.42);
  const shade=c.createRadialGradient(2,0,0,3,0,radius);
  shade.addColorStop(0,'#180e22ad');shade.addColorStop(1,'#140c2200');
  c.fillStyle=shade;c.fillRect(-radius,-radius,radius*2,radius*2);c.restore();
  c.drawImage(muster,index*384,bell?0:384,384,384,-size*.5,-size*.85,size,size);
  if(house){
   c.globalCompositeOperation='screen';
   const power=.66+.15*Math.sin(t*3+x);
   c.globalAlpha=power;
   const light=c.createRadialGradient(0,-size*.6,0,0,-size*.6,radius);
   light.addColorStop(0,['','#ff9d28','#54bdff','#fc5596'][index]);
   light.addColorStop(1,'rgba(52,26,66,0)');
   c.fillStyle=light;c.fillRect(-radius,-radius-size*.6,2*radius,2*radius);
  }
  c.restore();return true;
 }
 function rally(c,b,mode,t,palette){
  if(!b?.owner)return;
  const team=palette[b.owner],dir=b.owner==='custardia'?1:-1;
  const edge=b.lane===0?-1:1,stamp=12-b.left;
  // Send the light from the bell towards the far end of the chosen lane.
  const posts=mode==='siege'?[-720,-424,-180,180,424,720,896]:
    mode==='ctf'?[-470,-247,247,470]:[-645,-411,-188,188,411,645];
  for(const offset of posts){
   const x=1600+offset*dir,y=b.y+edge*(mode==='siege'?92:101);
   const age=stamp-(offset+900)*.00065;
   if(t&&age<=0)continue;
   c.save();
   c.globalAlpha=t?Math.min(1,age*4,b.left*3):1;
   const radius=135+8*Math.cos(t*2+offset);
   const g=c.createRadialGradient(x,y,0,x,y,radius);
   g.addColorStop(0,team.color+'83');g.addColorStop(1,team.color+'00');
   c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);
   beacon(c,team.id,x,y,85,t);
   c.restore();
  }
 }
 function supper(c,b,t,palette,art){
  if(!b)return;
  const {x,y,radius:r}=b;
  const team=b.owner||(b.progress>0?'custardia':'rice');
  const color=b.contested?'#ffad9b':b.owner||b.progress?palette[team].color:'#ffe18c';
  c.save();c.translate(x,y);
  // The bell's plinth lights from the advancing house's side of the bridge.
  const fill=b.owner?1:Math.min(1,Math.abs(b.progress||0));
  if(!beacon(c,b.owner?palette[b.owner].id:null,0,-24,112,t,true))
   art.piece(c,0,0,-61,85,.15*Math.sin(t*3));
  c.save();c.translate(0,-r-8);
  c.fillStyle='#2c1b29';c.fillRect(-45,-3,90,13);
  c.fillStyle='#b98651';c.fillRect(-43,-3,86,9);
  c.fillStyle='#513243';c.fillRect(-40,-1,80,5);
  c.fillStyle=color;
  if(b.contested){
   c.fillRect(-40,-1,34,5);c.fillRect(6,-1,34,5);
  }else c.fillRect(team==='rice'?40-fill*80:-40,-1,fill*80,5);
  c.restore();

  c.restore();
 }
 // Keep the local silhouette readable. Each candidate stays attached to its
 // own actor. Occluded labels disappear instead of sliding over a neighbour.
 function labels(actors,smallBattle){
  const local=actors.find(a=>a.local),reserved=[],out=[];
  const priority=a=>a.local?0:a.carrier?1:!a.p.bot?2:a.p.hp<a.p.maxHp*.35?3:4;
  const distance=a=>local?Math.hypot(local.x-a.x,local.y-a.y):Infinity;
  const sorted=actors.slice().sort((a,b)=>priority(a)-priority(b)||distance(a)-distance(b)||a.index-b.index);
  function claim(x,y,w,h,force){
   if(!force&&reserved.some(r=>Math.abs(x-r.x)<(w+r.w)*.5&&Math.abs(y-r.y)<(h+r.h)*.5))return false;
   reserved.push({x,y,w,h});return true;
  }
  if(local)claim(local.x,local.top-10,102,112,true);
  for(const actor of sorted){
   const {p,x,top,local,carrier}=actor;
   const range=distance(actor);
   const nearby=range<230,critical=p.hp<p.maxHp*.35;
   const bar=local||carrier||!p.bot||smallBattle||critical||nearby&&p.hp<p.maxHp;
   const shield=p.protection>0;
   if(!bar&&!shield)continue;
   const flag=carrier&&!local;
   const flagBelow=flag&&!claim(x,top-40,56,32,false);
   if(flagBelow)claim(x,actor.y+33,56,32,true);
   // Reserve the helmet itself, not just its label. A meter behind
   // another fighter's face makes that fighter look like the injured one.
   const covers=(y,other)=>other!==actor&&Math.abs(other.x-x)<45&&y>other.top-5&&y<other.y+5;
   const masked=!local&&actors.some(other=>(other.local||(!smallBattle&&p.bot&&!carrier))&&covers(top-7,other));
   const below=masked&&(smallBattle||!p.bot||carrier)&&!flagBelow&&!actors.some(other=>covers(actor.y+20,other));
   const barY=below?actor.y+20:top-7;
   const showBar=bar&&(!masked||below)&&claim(x-(shield?8:0),barY+3,shield?68:50,smallBattle||!p.bot?16:23,local);
   const badge=shield&&!bar&&!masked&&claim(x,top-7,22,22,false);
   const name=!local&&!p.bot&&!carrier&&!below&&showBar&&claim(x,top-21,104,18,false);
   if(showBar||badge||flag)out.push({actor,bar:showBar,barY,badge,name,flag,flagBelow});
  }
  return out;
 }
 // Launches cannot be intercepted. Direct defenders to the objective
 // that prevents the next one. Engineers repair with their normal bomb.
 function siegeTask(s,me,interval){
  const home=s.castles?.find(k=>k.team===me?.team),owner=s.control?.owner;
  const centre={...s.control,team:me?.team,label:'CENTRE'};
  if(home&&me?.role==='engineer'&&home.hp<=home.maxHp*.65){
   if(home.supplies>0){
    const near=Math.hypot(me.x-home.x,me.y-home.y)<240;
    return {...home,label:'REPAIR',title:near?'Bomb to repair':'Return to your keep',
     message:near?'Repairs up to '+Math.ceil(Math.min(55,home.supplies))+' health':'Use Bomb beside the keep'};
   }
   if(s.bell&&!s.bell.owner)return {...s.bell,team:me.team,label:'BELL',title:'Ring the supper bell',message:'Restock repair supplies'};
  }
  if(s.delivery){
   const ours=s.delivery.team===me?.team;
   return {...centre,title:ours?'Giant pie away!':'Incoming pie!',
    message:owner===me?.team?'Hold the centre for the next launch':'Take the centre for the next launch'};
  }
  if(!owner)return {...centre,title:'Hold the centre for '+interval+'s',message:'Launch a giant pie at their keep'};
  const friendly=owner===me?.team;
  const seconds=Math.max(0,Math.ceil(interval-s.control.tick));
  return {...centre,title:friendly?'Defend the centre':'Retake the centre',
   message:(friendly?'Your pie':'Enemy pie')+' launches in '+seconds+'s'};
 }
 // Use one flag state for the HUD instruction and the edge pointer.
 function flagTask(flags,me,escorted){
  const home=flags.find(f=>f.team===me.team),away=flags.find(f=>f.team!==me.team);
  if(!home||!away)return null;
  const target=(flag,label,title,message,team=flag.team)=>({x:flag.x,y:flag.y,team,label,title,message});
  const timer=f=>Math.max(1,Math.ceil(f.returnTimer||0))+'s';
  if([home,away].some(f=>f.carrier==='hen'))return {x:1600,y:900,team:me.team,label:'HENS!',title:'Race for the middle',message:'The hens are dropping both flags there'};
  if(away.carrier===me.id){
   const waiting=home.carrier||home.dropped;
   const title=waiting?'Hold at your stand':'Run to your stand';
   const message=waiting?(home.dropped?'Your flag returns in '+timer(home):'Your flag must be recovered'):
     escorted?'Escorted · speed boosted':'An ally nearby helps you run faster';
   return {x:home.homeX,y:home.homeY,team:home.team,label:waiting?'HOLD HERE':'RETURN HOME',title,message};
  }
  if(home.dropped)return target(home,'RECOVER','Touch your flag','Automatic return in '+timer(home));
  if(home.carrier)return target(home,'INTERCEPT','Stop their carrier','Recover your flag before they score');
  if(away.carrier)return target(away,'ESCORT','Escort your carrier','Stay close to speed them up',me.team);
  if(away.dropped)return target(away,'PICK UP','Grab their fallen flag','Returns in '+timer(away));
  return target(away,'ENEMY FLAG','Steal their flag','Bring it back to your stand');
 }
 // House colours read from above. The same shield device always means the
 // same role. Precompute the three variants so a crowd allocates no new kits.
 const guards={
  custardia:{helms:['great','barbute','kettle','sallet'],plumes:['brush','feather','mohawk'],metal:'gold',capes:['checker','chevron','trim']},
  rice:{helms:['riceGuard','sallet','kettle','riceGuard'],plumes:['feather','twin','brush'],metal:'steel',capes:['trim','stripes','chevron']},
  angel:{helms:['horned','crest','kettle','horned'],plumes:['twin','flame','feather'],metal:'dark',capes:['stars','trim','stars']}
 };
 const roles=['vanguard','ranger','engineer','support'];
 const regiments=Object.fromEntries(Object.entries(guards).map(([house,g])=>[house,
  roles.map((_,role)=>g.capes.map((cape,i)=>Object.freeze({
   helm:g.helms[role],metal:g.metal,plume:g.plumes[(i+role)%3],
   emblem:['crown','moon','bolt','heart'][role],blade:'steel',cape
  })))
 ]));
 function uniform(house,role,id){
  const team=Object.hasOwn(regiments,house)?regiments[house]:regiments.custardia;
  const slot=Number(String(id).split('-').pop());
  return team[Math.max(0,roles.indexOf(role))][Number.isSafeInteger(slot)&&slot>=0?slot%3:0];
 }
 // Follow the presented feet and hooves, including interpolated network
 // motion. A blocked movement command must not keep marching on the spot.
 // Place the kitchen crew on existing scenery, out of the traversable lanes.
 // These are ordinary Blender poses, with no player slots or collision bodies.
 const errands={
  brawl:[[0,850,646,'custardDish'],[1,612,1152,'sack'],[2,2350,646,'soupDish']],
  ctf:[[1,1340,594,'sack'],[2,1860,1206,'pail'],[0,2350,584,'orders']],
  siege:[[2,1340,631,'pail'],[1,1860,1169,'sack'],[0,612,1169,'orders']]
 };
 function attendants(mode,t,camera,hw,hh){
  const people=[];
  for(const [chef,x,y,parcel] of errands[mode]||[]){
   if(Math.abs(x-camera.x)>hw+69||Math.abs(y-camera.y)>hh+86)continue;
   const phase=t*(.93+chef*.09)+chef*1.7,step=Math.sin(phase);
   const px=22*step,py=mode==='siege'?37:43;
   people.push({chef,x:x+px,y:y+py,parcel,fx:{},size:chef===0?14:15,
    color:['#d04c73','#fbb335','#16b9ad'][chef],
    stride:px/7.1,turn:.87*Math.tanh(3*Math.cos(phase)),cling:.07*(1+step)});
  }
  return people;
 }
 // Small broken highlights on the surface in front of the immersed boots.
 // Wet edges still read at rest or with motion disabled.
 function foam(c,depth,t,mounted){
  if(!depth)return;
  const k=mounted?1.39:1;
  c.save();c.scale(k,.72*k);c.globalAlpha=.72*depth;
  for(let i=0;i<3;i++){
   const x=(i-1)*13+2*Math.sin(t*3+2*i),y=8+(i%2)*3+Math.cos(4*t+i);
   c.fillStyle=i===1?'#ecfff8':'#a8e8de';
   c.beginPath();c.moveTo(x-7,y);c.quadraticCurveTo(x-1,y-2,x+8,y+1);
   c.quadraticCurveTo(x,y+3,x-7,y);c.fill();
  }
  c.restore();
 }
 function waterDepth(field,x,y){
  if(!field?.rivers.length)return 0;
  let depth=0;
  for(const river of field.rivers)depth=Math.max(depth,field.half-Math.abs(x-river));
  for(const lane of field.lanes)depth=Math.min(depth,Math.abs(y-lane)-field.road);
  const a=Math.max(0,Math.min(1,depth/37));
  return a*a*(3-2*a);
 }
 function wake(c,p,depth,time,mounted){
  const speed=Math.hypot(p.vx||0,p.vy||0);
  if(speed<18||!time||!depth)return;
  const length=Math.min(speed/180,1),radius=mounted?16:9;
  c.save();c.scale(1,.74);c.rotate(Math.atan2(p.vy/.74,p.vx));
  // Two tapering bow waves behind the moving feet. Broken tips fade away.
  for(const side of [-1,1]){
   c.save();c.scale(1,side);
   for(let i=0;i<3;i++){
    const t=(time*2.4+i*.33+(p.slot||0)*.31+side*.085)%1;
    const x=7-t*36*length,y=radius+t*14;
    c.globalAlpha=depth*length*(1-t)*.69;
    c.fillStyle=i===1?'#a2d9df':'#e1ffff';c.beginPath();
    c.moveTo(x+7,y-6);c.quadraticCurveTo(x,y+4,x-24*length,y+8);
    c.quadraticCurveTo(x-4,y+6,x+7,y-6);c.fill();
   }
   c.restore();
  }
  c.restore();
 }
 function locomotion(p,prior){
  const time=p.elapsed||0,x=p.x,y=p.y;
  const step=prior?Math.hypot(x-prior.x,y-prior.y):0;
  const continuous=prior&&time>=prior.time&&time-prior.time<.45&&step<110;
  const walk=continuous?prior.walk+step*.055:0;
  const attack=p.attack;
  const since=attack?.kind==='arrow'?attack.elapsed-attack.windup:-1;
  const fired=since>=0&&since<.22?'bow':null;
  return {time,x,y,walk,fired,firedAt:fired?time-since:0};
 }
 const api={bastions,galleryReady,galleryBays,eaves,rally,beacon,waterDepth,wake,attendants,foam,locomotion,landscape,available,leave,previews,uniform,district:frontage,mantle,keep,drawBack,field,overview,life,supper,labels,flagTask,siegeTask};root.CKFactionArt=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
