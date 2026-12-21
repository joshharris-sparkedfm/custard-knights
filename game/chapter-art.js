// Static playing surfaces share a light direction with the baked miniatures.
// All coordinates are world coordinates. Props with height stay on solid cells.
(function(root){
 const watchBox=new Image();watchBox.src='game/watch-box.webp';
 const pantry=new Image();pantry.src='game/pantry.webp';
 const frieze=new Image();frieze.src='game/frieze.webp';
 const gallery=['bakery','biscuit','steve','guard','banquet','bridge','stirling','rind'];
 const sheet=new Image();sheet.src='game/hearth.png';
 function prop(c,i,x,y,w,h=w,a=0){
  if(sheet.naturalWidth!==1536)return false;
  if(a){c.save();c.translate(x,y);c.rotate(a);x=y=0}
  c.drawImage(sheet,(i%4)*384,(i>>2)*384,384,384,x-w/2,y-h/2,w,h);
  if(a)c.restore();return true;
 }
 const shades={
  guard:['#795e78','#9f7a80','#987482','#ffdb98','#362345'],
  biscuit:['#616e49','#90a35f','#8b9a56','#ffda84','#2d4445'],
  banquet:['#875648','#bd835c','#c88b62','#ffeab5','#442044'],
  kitchen:['#93827c','#d7bf98','#d0b891','#fff8dc','#442044'],
  bridge:['#705343','#c79569','#ba8a60','#ffe2ac','#263453'],
  stirling:['#5e5968','#ac9389','#a98d80','#ffdc96','#332747'],
  steve:['#956348','#cb986d','#c38e64','#fff3bc','#593149'],
  rind:['#463555','#765674','#785e78','#ffbc72','#291d43'],
  garden:['#43664d','#749456','#799653','#fbe39a','#294353']
 };
 // Keep only the current district and its two neighbours in the chapter cache.
 const fields=new Map(),available=new Set(gallery);
 const fieldName=id=>['opening','aftermath','homecoming','puddings'].includes(id)?'bakery':id;
 const surrounds=new Map();
 function perimeter(id){
  const key=['bakery','biscuit','steve'].includes(id)?'orchard':['bridge','rind','stirling'].includes(id)?'mill':'keep';
  if(!surrounds.has(key)){
   const img=new Image();img.src='game/field-'+key+'.webp';surrounds.set(key,img);
  }
  return surrounds.get(key);
 }
 let active=null,framed=false;
 function reset(){active=null;framed=false;}
 function warm(id){
  const key=fieldName(id);
  if(!available.has(key))return;
  perimeter(key);
  if(fields.has(key)){
   const img=fields.get(key);fields.delete(key);fields.set(key,img);return img;
  }
  if(fields.size>=3)fields.delete(fields.keys().next().value);
  const img=new Image();img.src='game/field-'+key+'.webp';fields.set(key,img);return img;
 }
 function field(c,id){
  reset();const img=warm(id);
  if(!img||img.naturalWidth!==1800||img.naturalHeight!==960||!c.drawImage)return false;
  active=fieldName(id);
  const border=perimeter(active);
  if(border.naturalWidth===1920&&border.naturalHeight===1200){
   c.drawImage(border,0,0,1280,800);
   const district=gallery.indexOf(active);
   const complete=district>=0&&frieze.naturalWidth===1920&&frieze.naturalHeight===1872;
   if(complete)c.drawImage(frieze,0,27+234*district,1920,180,0,0,1280,120);
   c.save();c.fillStyle=complete?'#1a0f2c2b':'#1a0f2c59';c.fillRect(0,0,1280,120);c.restore();
   framed=true;
  }
  c.drawImage(img,40,120,1200,640);return true;
 }
 function detail(c,items){
  if(!items.length)return true;
  if(root.CKArmour?.stage?.(c,items))return true;
  const guest=root.CKTournamentArt?.visitorReserve;
  const table=['cushion','relic','saucer'];
  if(guest?.naturalWidth===2304&&items.every(o=>table.includes(o.scenery))){
   for(const o of items){
    const w=o.scale*5.12;
    c.drawImage(guest,table.indexOf(o.scenery)*384,1152,384,384,o.x-w/2,o.y-w/2,w,w);
   }
   return true;
  }
  const reserve=root.CKTournamentArt?.kitchenReserve;
  if(reserve?.naturalWidth===2880&&reserve.naturalHeight===1280){
   const keys=['dray','kettle','membrane','grating','orders','sack','pail'];
   if(items.every(o=>keys.includes(o.scenery))){
    for(const o of items){
     const w=o.scale*5.12;
     c.drawImage(reserve,keys.indexOf(o.scenery)*320,960,320,320,o.x-w/2,o.y-w/2,w,w);
    }
    return true;
   }
  }
  const image=root.CKTournamentArt?.stageReserve;
  if(image?.naturalWidth!==1536)return false;
  for(const o of items){
   const i=['millwheel','winch','counter','plate'].indexOf(o.scenery);
   if(i<0)return false;
   const w=5.12*o.scale;c.drawImage(image,i*384,0,384,384,o.x-w/2,o.y-w/2,w,w);
  }
  return true;
 }
 function stillTime(t){return root.CKTournamentArt?.stillScenery?.()?0:t||0;}
 function stats(){return {active,framed,resident:[...fields.keys()]};}
 const layers=new Map();
 function ground(c,name,x=40,y=120,w=1200,h=640){
  if(!root.document||!c.drawImage)return;
  const key=name+'/'+w+'/'+h;
  if(!layers.has(key)){
   const surface=root.document.createElement('canvas');surface.width=w;surface.height=h;
   const g=surface.getContext('2d'),[mortar,base,alt,light,dark]=shades[name];
   const turf=name==='garden'||name==='biscuit',timber=name==='bridge'||name==='banquet'||name==='steve';
   let seed=2917;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const tileH=timber?32:40,tileW=timber?136:80;
   g.fillStyle=turf?base:mortar;g.fillRect(0,0,w,h);
   if(turf){
    for(let j=0;j<1500;j++){
     const x=rand()*w,y=rand()*h;
     g.strokeStyle=j%3?dark+'33':light+'42';g.lineWidth=1.7;
     g.beginPath();g.moveTo(x-4,y-5);g.lineTo(x,y);g.lineTo(x+3,y-6);g.stroke();
     if(j%13===0){g.fillStyle=j%2?'#f6b66b':'#ffeacd';g.fillRect(x+2,y-8,3,4)}
    }
   }else for(let j=0;j<h/tileH;j++)for(let i=-1;i<w/tileW+1;i++){
    const px=i*tileW+j%2*tileW*.5,py=j*tileH;
    g.fillStyle=rand()>.45?base:alt;
    g.beginPath();g.roundRect(px+.5,py+.5,tileW-1,tileH-1,timber?2:4);g.fill();
    g.fillStyle=light+'40';g.fillRect(px+4,py+1,tileW-8,2);
    g.fillStyle=dark+'30';g.fillRect(px+3,py+tileH-3,tileW-6,2);
    if(timber){
     for(let t=0;t<4;t++){
      const sx=px+rand()*57,sy=py+6+rand()*20;
      g.strokeStyle=dark+'1d';g.lineWidth=1;
      g.beginPath();g.moveTo(sx,sy);g.bezierCurveTo(sx+27,sy-3,sx+36,sy+4,sx+57+rand()*15,sy);g.stroke();
     }
     g.fillStyle=dark+'60';for(const dx of [6,tileW-8])g.fillRect(px+dx,py+14,2,2);
    }else{
     g.fillStyle=dark+'18';
     for(let t=0;t<4;t++)g.fillRect(px+5+rand()*55,py+6+rand()*26,3+rand()*10,2);
    }
   }
   const grade=g.createLinearGradient(0,0,w*.57,h);
   grade.addColorStop(0,light+'4d');grade.addColorStop(.56,light+'04');grade.addColorStop(1,dark+'4d');
   g.fillStyle=grade;g.fillRect(0,0,w,h);
   layers.set(key,surface);
  }
  c.drawImage(layers.get(key),x,y);
 }
 function light(c,x,y,r,strength=.26){
  c.save();c.globalAlpha*=strength;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffcf75');g.addColorStop(1,'#ffb34700');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
 }
 function windowLight(c,kitchen,t,r){
  c.save();
  c.beginPath();c.rect(41,172,1198,579);c.clip();
  const time=stillTime(t||0);
  c.globalCompositeOperation='screen';
  for(const x of kitchen?[140,360,581,793,1204]:[110,270,818,978,1138]){
   const oven=kitchen&&x<700;
   if(oven){
    light(c,x,x===360?232:185,135,.26+.04*Math.sin(time*4+x));continue;
   }
   // Lattice shadows interrupt each pool. Leave the central carpet open.
   c.save();c.translate(x,178);c.transform(1,0,-.34,1,0,0);
   const beam=c.createLinearGradient(0,0,0,154);
   beam.addColorStop(0,'#ffcc6b34');beam.addColorStop(.52,'#ffffcd1e');beam.addColorStop(1,'#ffde9700');
   c.fillStyle=beam;
   for(const offset of [-49,49])for(let j=-1;j<=1;j++){
    const start=offset+16*j-7;
    for(const [a,h] of [[0,47],[54,48],[111,43]])c.fillRect(start,a,14,h);
   }
   for(let i=0;i<19;i++){
    const a=i*4.815+x;
    c.globalAlpha=(.23+.14*Math.sin(time*1.3+a));
    c.fillStyle='#ffe7a4';
    c.fillRect(Math.cos(a)*73+5*Math.sin(time+a),20+(i*53+x)%214+8*Math.sin(.9*time+a),1+(i%2),1+(i%2));
   }
   c.restore();
  }
  if(kitchen){
   // Carry the light through the breached wall. No light on the far side
   // until the real barricade opens.
   if(r.barricadeOpen)light(c,740,422,128,.18);
   if(r.phase>=2)light(c,977,395,164,.21+.034*Math.sin(time*3));
   if(r.phase===3)light(c,1027,404,194,.14+.3*Math.min(1,r.hold/3));
  }else{
   light(c,548,210,148,.19+.087*(r.blocks||0));
  }
  c.restore();
 }
 function gardenLight(c,r,t){
  const time=stillTime(t),id=r.node.id,dusk=id==='steve',range=id==='biscuit';
  const morning=r.quietKind==='opening',late=r.quietKind==='homecoming';
  c.save();c.beginPath();c.rect(40,120,1200,640);c.clip();
  const tint=c.createLinearGradient(40,120,1210,700);
  tint.addColorStop(0,dusk?'#361e548c':range?'#33527c4f':morning?'#ffbe5f52':late?'#b4566b3e':'#efcfa41a');
  tint.addColorStop(.58,dusk?'#3c245126':'#d4caba00');
  tint.addColorStop(1,dusk?'#23105159':range?'#2540664d':late?'#ee7c343b':'#3b34552d');
  c.fillStyle=tint;c.fillRect(40,120,1200,640);
  if(dusk){
   for(const [x,y] of [[185,637],[575,686],[921,163],[698,158],[310,692],[202,201],[306,201],[883,567],[979,526]])
    light(c,x,y,126,.3+.04*Math.sin(2.4*time+x));
  }else if(range){
   for(const x of [83,321,957,1195])for(const y of [293,585])light(c,x,y,85,.24);
   light(c,640,206,156,.21+.04*Math.cos(time*4));
   const earned=Math.min(5,r.reflects||0);
   for(let i=0;i<earned;i++){
    const x=480+80*i,age=i===earned-1?Math.max(0,(r.elapsed||0)-(r.prizeAt??-1)):1;
    const hop=stillTime(1)?Math.sin(Math.PI*Math.min(1,age/.32)):0;
    light(c,x,648,56,.36+.16*hop);
    detail(c,[{scenery:'plate',x,y:654-22*hop,scale:23}]);
   }
  }else if(morning||late){
   // Broad diagonal pools of sunlight, away from the text and traffic.
   c.save();c.translate(morning?248:887,198);c.rotate(morning?-.35:.48);
   c.scale(1,2.05);light(c,0,0,255,.16);c.restore();
  }
  if(!dusk&&!range){
   const attack=id==='puddings'||r.quietKind==='aftermath';
   if(attack){
    const shadow=c.createLinearGradient(40,210,1050,475);
    shadow.addColorStop(0,'#24153858');shadow.addColorStop(1,'#2e386523');
    c.fillStyle=shadow;c.fillRect(40,120,1200,640);
   }
   light(c,206,356,139,(attack?.1:.34)+.031*Math.sin(time*5.5));
   if(late)for(const x of [146,274,389,506,571,917])light(c,x,369,120,.38);
   if(!attack&&time>0){
    for(let j=0;j<17;j++){
     const age=(j*.614+time*.46)%1;
     c.save();c.globalAlpha*=.44*Math.sin(age*3.142);
     light(c,204+27*Math.sin(j*5+3*age),352-65*age,1.2+3*age,.98);
     c.restore();
    }
   }
  }
  // Petals fall from the orchard edge, away from the playable lane.
  for(let i=0;i<22;i++){
   const p=(i*.618+time*.105)%1;
   const x=(i%2?1150:81)+62*Math.sin(i*17+p*2)+32*p;
   const y=(i%4<2?149:572)+p*150;
   c.save();c.translate(x,y);c.rotate(i+time*1.53);
   c.globalAlpha*=.62*Math.sin(p*Math.PI);
   c.fillStyle=dusk?'#ffcc70':i%3?'#ffdead':'#fea78a';
   c.beginPath();c.ellipse(0,0,1.1,3.25,0,0,Math.PI*2);c.fill();c.restore();
  }
  c.restore();
 }
 function trim(c,r){
  const id=r.prelude?'puddings':r.node.id,t=r.elapsed||0;
  const edges={puddings:[4,15],banquet:[0,1],guard:[6,3],biscuit:[9,15],bridge:[7,3],stirling:[5,2],steve:[5,9],rind:[6,3]}[id];
  if(!edges)return;
  c.save();
  // Contact shading runs inside the wall, beneath every moving actor.
  for(let i=0;i<4;i++){
   c.save();c.translate([40,1240,1240,40][i],[120,120,760,760][i]);c.rotate(i*Math.PI/2);
   const g=c.createLinearGradient(0,0,0,i===0?80:45);g.addColorStop(0,'#260e3f65');g.addColorStop(1,'#260e3f00');
   c.fillStyle=g;c.fillRect(0,0,i%2?640:1200,82);c.restore();
  }
  if(framed){
   if(id==='steve'||id==='puddings'||id==='biscuit')gardenLight(c,r,t);
   if(id==='guard'||id==='banquet')windowLight(c,id==='banquet',t,r);
   for(const x of [19,1261])for(let i=0;i<4;i++)light(c,x,128+i*200,58,.22+.035*Math.sin(3*stillTime(t)+i));
   c.restore();return;
  }
  for(const x of [21,1259])for(let j=0;j<8;j++){
   const y=155+j*81;
   prop(c,j%3===1?edges[1]:edges[0],x,y,52,j%3===1?67:83);
   if(j%3===1&&edges[1]===3)light(c,x,y,70,.49+.05*Math.sin(3*t+j));
  }
  for(let i=0;i<16;i++)prop(c,edges[i%5===2?1:0],40+80*i,779,93,55);
  c.restore();
 }
 function target(c,x,y,r,col,progress,danger=false){
  c.save();c.translate(x,y);
  // The prop and its sign identify the destination. Only the hold meter
  // belongs above the actors. Never outline a passive hit radius.
  if(!danger&&c.createRadialGradient)light(c,0,-15,Math.min(65,r+16),.14);
  if(progress!==undefined){
   const w=Math.min(100,r*1.55),p=Math.min(1,Math.max(0,progress||0));
   c.fillStyle='#2a1635';c.fillRect(-w/2-2,r+8,w+4,9);
   c.fillStyle=col;c.fillRect(-w/2,r+10,p*w,5);
  }
  c.restore();
 }
 function status(c,x,y,w,protection,shield,charge){
  if(protection>0||shield){
   c.save();c.globalAlpha*=shield?1:Math.min(1,protection*3);
   if(!prop(c,12,x-w/2-10,y+3,19)){
    c.fillStyle='#87e6de';c.fillRect(x-w/2-14,y,8,6);
   }
   c.restore();
  }
  if(charge>0){
   const p=Math.min(1,charge/.35);
   c.fillStyle='#291836';c.fillRect(x-w/2-1,y+7,w+2,5);
   c.fillStyle=p>=1?'#ffd35b':'#fff4d9';c.fillRect(x-w/2,y+8,w*p,3);
  }
 }
 root.CKChapterArt={watchBox,pantry,field,warm,reset,framed:()=>framed,ready:id=>Promise.all([warm(id),perimeter(fieldName(id))].map(img=>img.decode())),stats,detail,stillTime,status,sheet,ground,trim,prop,light,target};
})(globalThis);
