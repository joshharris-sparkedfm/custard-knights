/* FE08 scenery and authored footprints. No save, rewards, or combat rules. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKBakeryOpening=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 // The community fallback owns the shared walkable map and visible planter bounds.
 const community=typeof module==='object'&&module.exports?require('./bakery-community.js'):globalThis.CKBakeryCommunity;
 const {footprints,gardens,layout}=community;
 const ink='#34253e',cream='#fff2cf';
 let fittings;
 function fixture(c,part,x,y){
  if(typeof Image==='undefined')return false;
  if(!fittings){fittings=new Image();fittings.src='game/yard-fittings.webp';}
  if(fittings.naturalWidth!==960||!c.drawImage)return false;
  if(part==='siege')c.drawImage(fittings,0,0,400,480,x-20,y-30,200,240);
  else c.drawImage(fittings,456,part==='flow'?70:270,480,120,x-119,y-35,240,60);
  return true;
 }
 function tools(c){
  const box=(x,y,w,h,col,r=5)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.strokeStyle=ink;c.lineWidth=3;c.fill();c.stroke();};
  const oval=(x,y,rx,ry,col)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();};
  const text=(s,x,y,size=17,col=cream)=>{c.font=`bold ${size}px Nunito,sans-serif`;c.textAlign='center';c.lineWidth=4;c.strokeStyle=ink;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);};
  return {box,oval,text};
 }
 function cook(c,s,label=s.name){const {box,oval,text}=tools(c);c.save();c.translate(s.x,s.y);oval(0,4,20,7,ink+'55');
  if(globalThis.CKTournamentArt?.cook(c,s.name||'Mabel',0,2,81,s.walk||0,s.clock||0,{carry:s.carry,turn:s.turn})){text(label,0,-94,16);c.restore();return;}
  c.strokeStyle=ink;c.lineWidth=6;c.beginPath();c.moveTo(-8,-7);c.lineTo(-10,3);c.moveTo(8,-7);c.lineTo(10,3);c.stroke();
  box(-17,-37,34,32,s.color,9);box(-10,-34,20,29,cream,5);oval(0,-49,13,13,'#e9b889');
  box(-15,-69,30,14,cream);for(let i=-1;i<=1;i++)oval(i*10,-71,10,10,cream);text(label,0,-94,16);c.restore();
 }
 function tray(c,x,y,covered=true){
  if(globalThis.CKChapterArt?.detail?.(c,[{scenery:'orders',x,y:y+14,scale:43}]))return;
  const {oval,box}=tools(c);oval(x,y+6,31,9,'#b8c5cc');oval(x,y+3,29,7,'#e0e7e4');for(let i=-1;i<=1;i++){oval(x+i*16,y-2,11,9,'#e2a759');oval(x+i*16-3,y-5,3,3,cream);}if(covered){box(x-29,y-15,58,14,cream,8);c.strokeStyle='#ca7886';c.lineWidth=3;c.beginPath();c.moveTo(x-15,y-13);c.lineTo(x-15,y-1);c.moveTo(x+15,y-13);c.lineTo(x+15,y-1);c.stroke();}}
 function siege(c,r){const {oval,box,text}=tools(c),x=1166+75*(1-r.supplyProgress);c.save();c.translate(x,30);c.scale(.86,.86);
  if(globalThis.CKTournamentArt?.prop(c,0,-4,295,180,215,-(r.supplyProgress||0)*4)){
   c.restore();return;
  }
  for(const wx of [-68,62]){oval(wx,370,24,28,ink);oval(wx,370,14,17,'#b48b61');}
  box(-93,330,175,25,'#87624b',8);box(-13,194,15,158,'#80684f');box(-73,240,128,18,'#80684f');
  c.beginPath();c.moveTo(-99,273);c.quadraticCurveTo(-79,365,-10,365);c.quadraticCurveTo(68,365,92,273);c.closePath();c.fillStyle='#d9e4df';c.strokeStyle=ink;c.lineWidth=5;c.fill();c.stroke();
  oval(-4,273,98,26,'#a5c3c9');oval(-4,272,89,18,'#e5bc56');box(-37,190,62,41,'#778db2',4);text('RICE',-6,217,18);text('SIEGE BOWL',-8,161,21,'#ffe28a');c.restore();
 }
 function scenery(c,r){const stage=globalThis.CKChapterArt;c.save();const {box,oval,text}=tools(c);
  if(!r.prelude&&r.node.id==='banquet'){
   if(stage?.field?.(c,'banquet')){
    // The hearths and bread are built into the Cycles set.
    c.restore();return;
   }
   // Stone trim follows the four solid perimeter walls of the pantry.
   c.fillStyle='#4c3357';c.fillRect(0,80,1280,720);
   for(let i=0;i<32;i++){
    for(const y of [80,760]){
     box(i*40,y,40,40,'#75526b',3);
     c.fillStyle='#af7b80';c.fillRect(i*40+3,y+3,34,5);
    }
    if(i<16)for(const x of [0,1240]){
     box(x,120+i*40,40,40,'#75526b',3);
     if(i%4===1){
      box(x+3,114+i*40,34,45,'#583455');
      oval(x+20,135+i*40,9,14,'#ffb034');
      oval(x+20,139+i*40,5,8,cream);
     }
    }
   }
   c.fillStyle='#9c7861';c.fillRect(40,120,680,640);c.fillStyle='#c9c1a0';c.fillRect(760,120,480,640);
   stage?.ground(c,'banquet',40,120,680,640);
   stage?.ground(c,'kitchen',760,120,480,640);
   // Woven runners lead to the pantry door without adding false obstacles.
   c.save();
   for(const [l,w,col] of [[40,680,'#89354f'],[760,480,'#28666a']]){
    c.fillStyle=col+'93';c.fillRect(l,340,w,160);
    for(const y of [345,488]){
     c.fillStyle='#ffdf91bb';c.fillRect(l,y,w,4);
     for(let dx=20;dx<w;dx+=40){
      c.save();c.translate(l+dx,y+(y===345?15:-12));c.rotate(Math.PI/4);
      c.fillRect(-4,-4,8,8);c.restore();
     }
    }
   }
   c.restore();
   // Keep the central strip clear for the chapter title and objective.
   for(const x of [118,308,501,639,854,990,1159]){
    const oven=x===308||x===990;
    stage?.prop(c,oven?1:0,x,141,oven?133:98,oven?112:97);
    if(oven)stage?.light(c,x,175,130,.23+.06*Math.sin(3*r.elapsed+x));
   }
   for(let row=1;row<17;row++){
    if(row===8)continue;
    const y=100+row*40;
    if(!stage?.prop(c,0,740,y,48,46))box(720,y-20,40,40,'#80634e',2);
   }
   for(const y of [350,487]){stage?.prop(c,3,740,y,53,66);stage?.light(c,740,y,64)}
   text('SERVICE LANE →',1100,700,19,'#2ec4b6');c.restore();return;
  }
  const baked=stage?.field?.(c,'bakery'),art=globalThis.CKTournamentArt;
  if(!baked){c.restore();community.scenery(c,r);return;}
  // Both solid planters and their contact shadows are part of the baked field.
  {
   if(!stage.framed())for(let i=0;i<26;i++)art?.model?.(c,3,30+i*48,127,91,67);
   for(const x of [205,431])stage.light(c,x,312,69,.23+.035*Math.sin(stage.stillTime(r.elapsed)*3+x));
   const t=stage.stillTime(r.elapsed);
   // Thin wisps from the chimney fade before the upper frame.
   c.save();
   for(let i=0;i<6;i++){
    const p=(i/6+t*.28)%1;
    c.globalAlpha=.18*Math.sin(Math.PI*p);
    const x=446+Math.sin(p*5+t*.66)*10+p*26,y=151-77*p;
    const haze=c.createRadialGradient(x,y,0,x,y,10+p*15);
    haze.addColorStop(0,'#fff5dd');haze.addColorStop(1,'#fff0d400');
    c.fillStyle=haze;c.fillRect(x-27,y-27,54,54);
   }
   c.restore();
  }
  if(r.node.id==='puddings'&&r.stands){
   if(!supplies(c,r))r.stands.forEach((q,i)=>{
    if(!q.hp)return;
    stage?.prop?.(c,16+i,q.x,q.y-6,74)||art?.feast?.(c,1,q.x,q.y-9,69);
   });
  }else if(!stage.detail(c,[{scenery:'counter',x:620,y:480,scale:35,color:'#a93454'}])){
   if(!art?.feast?.(c,3,620,499,143,125))box(560,480,120,40,'#916c50',6);
  }
  if(r.quietKind==='opening'&&r.phase===2||r.quietKind==='aftermath'&&r.phase){
   box(1060,419,150,32,'#615141',5);text(r.quietKind==='opening'?'BANQUET \u2192':'PUDDINGS \u2192',1135,442,18);
  for(let j=0;j<7;j++){
   c.save();c.translate(736+58*j,558);c.rotate(Math.PI/4);c.fillStyle='#96583ea1';c.fillRect(-5,-5,10,10);c.fillStyle='#ffe4a2';c.fillRect(-3,-3,6,6);c.restore();
  }
  }
  if(r.quietKind==='aftermath'||r.node.id==='puddings'){
   // The closed siege approach has the exact extra solid footprint c27..30,
   // r3..7. Its stone rim makes the blockade readable even beside the bowl.
   if(!fixture(c,'siege',1080,200)){box(1080,200,160,200,'#8e8b77',7);box(1080,200,160,12,'#c4b697',2);box(1080,388,160,12,'#c4b697',2);box(1080,212,10,176,'#b4a385',2);box(1230,212,10,176,'#b4a385',2);}siege(c,r);
   if(r.node.id==='puddings'){
    if(!fixture(c,'blocked',634,592)&&!stage?.detail?.(c,[{scenery:'grating',x:634,y:592,scale:64}])){
    box(535,579,200,27,'#688a91',6);oval(578,591,37,14,'#b6a775');for(let i=0;i<5;i++){c.strokeStyle='#756b54';c.lineWidth=3;c.beginPath();c.moveTo(552+i*13,581);c.lineTo(561+i*13,602);c.stroke();}}
   }
  }
  if(r.quietKind==='homecoming'){if(!fixture(c,'flow',655,402)){box(545,390,220,24,'#688a91',5);c.strokeStyle='#a9dce4';c.lineWidth=8;c.beginPath();c.moveTo(555,402);c.lineTo(755,402);c.stroke();}c.strokeStyle=cream;c.lineWidth=2;
  for(let j=0;j<5;j++){const x=555+(j*39+(stage?.stillTime?.(r.elapsed)||0)*24)%185;c.beginPath();c.moveTo(x,400+j%3);c.lineTo(x+12,399+j%3);c.stroke();}
  }
  c.restore();
 }
 function draw(c,r,drawActor){
  if(!globalThis.CKTournamentArt)return community.draw(c,r,drawActor);
  c.save();const {box,oval,text}=tools(c);
  if(r.quietKind==='opening'){
   if(r.phase<2)tray(c,620,475);
   // Steve darts in, shuts his beak on the roll, then takes it back to the coop.
   const t=r.steve.theft;
   const smooth=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
   const reach=smooth(.04,.69),back=smooth(1.14,2.33),lift=smooth(.84,1.12);
   const peck=smooth(.52,.79)*(1-lift),gulp=smooth(1.69,2.1);
   const still=globalThis.CKTournamentArt.stillScenery?.();
   const x=940+49*(reach-back),y=341-7*reach+7*back;
   const headX=x+30;
   let tip;
   oval(x,y+6,41,11,ink+'44');
   if(globalThis.CKTournamentArt.drawSteve){
    const wings=still?0:Math.sin(Math.PI*smooth(.8,1.39));
    const moving=!still&&(t>.05&&t<.66||t>1.19&&t<2.31);
    tip=globalThis.CKTournamentArt.drawSteve(c,x,y,r.elapsed,.59,moving,
     {face:.34,peck,flutter:wings,carry:t>=.76&&t<2.1});
   }else{
   oval(938,311,47,35,cream);oval(headX,278+8*reach,22,24,cream);oval(headX-8,253+8*reach,9,11,'#c95664');oval(headX+5,253+8*reach,7,10,'#c95664');oval(headX+6,273+8*reach,3,4,ink);
   c.beginPath();c.moveTo(headX+17,281+8*reach);c.lineTo(headX+35,289+8*reach);c.lineTo(headX+16,296+8*reach);c.closePath();c.fillStyle='#edb55d';c.fill();
   }
   if(t<2.1){
    const bite=smooth(.76,.84),size=36*(1-gulp);
    const bx=(tip?.x??headX+5)+size*.29,by=(tip?.y??y-34)+size*.09;
    globalThis.CKTournamentArt.piece?.(c,7,1040+(bx-1040)*bite,318+(by-318)*bite,size);
   }
   oval(1051,326,5,3,'#e8b86d');
   text(t>=1.6?'Steve · stolen bun!':'Scraps',1040,350,13);
   const m={...r.mabel,clock:r.elapsed};if(r.steve.stolen){const d=Math.min(1,Math.max(0,(r.phaseT-1.6)/4));m.walk=d>0&&d<1?r.elapsed*11:0;m.x+=d*550;m.y=424+Math.min(1,d*5)*132;}cook(c,m,Math.hypot(m.x-r.player.x,m.y-r.player.y)<113?'':dName(r,m));
  }else if(r.quietKind==='homecoming'){homecoming(c,r);
  }else{
   const names=['Mabel','Alf','Pip'];
   r.staff.forEach((s,i)=>cook(c,{...s,carry:i>0,clock:r.elapsed,y:s.y+(i===1?25*r.supplyProgress:0),x:s.x-(i===2?35*r.supplyProgress:0)},names[i]));
   if(!globalThis.CKChapterArt?.detail?.(c,[{scenery:'sack',x:547,y:498,scale:45},{scenery:'pail',x:699,y:498,scale:45}])){
   box(530,468,34,27,'#e0c99d',9);box(684,465,29,30,'#68a8bc',7);oval(699,466,14,5,'#a9dce4');}
   if(!r.phase){
    const near=r.player.x>620;
    text('Flour',547,559,18,near?'#fff1d6':'#ffda6e');
    text('Water',699,559,18,near?'#ffda6e':'#fff1d6');
   }else text(r.promise==='pip'?'Pip has cover':'Alf has cover',625,559,18,'#ffe28a');
  }
  const target=interactAt(r);
  // Homecoming has no combat targets. The remapped interaction key appears in the HUD.
  if(r.homecoming){c.restore();return;}
  globalThis.CKChapterArt?.target(c,target.x,target.y,52,'#ffe28a');
  if(inReach(r,target))text('INTERACT',target.x,target.y+84,16,'#ffe28a');c.restore();
 }
 // The road out is the whole right-hand side, so a player who follows the
 // arrow to the edge has arrived instead of walking past the spot.
 const leaving=r=>r.phase===(r.quietKind==='opening'?2:1);
 // Where Interact works now. The sign and the action both ask here.
 function interactAt(r){
  const opening=r.quietKind==='opening';
  if(r.quietKind==='homecoming'||opening&&r.phase===0)return r.mabel;
  if(leaving(r)||r.phase>(opening?2:1))return {x:1130,y:500};
  return {x:opening?605:r.player.x>620?699:547,y:505};
 }
 function inReach(r,target){
  const p=r.player;
  if(leaving(r)&&p.x>=1040&&p.y>330&&p.y<690)return true;
  return Math.hypot(p.x-target.x,p.y-target.y)<=(leaving(r)?82:110);
 }
 function homeKnight(c,e,col){const {box,oval,text}=tools(c);c.save();c.translate(e.x,e.y);if(!globalThis.CKTournamentArt?.drawKnight)oval(0,4,22,7,ink+'55');
  if(globalThis.CKTournamentArt?.drawKnight){
   const live=globalThis.CKTournamentArt.drawKnight(c,{x:0,y:0,guardName:e.name,role:e.name==='Bran'?'rice':'stirling',scale:1.04,color:col,face:Math.PI/2});
   text(e.name,0,34,14);c.restore();return live;
  }
  oval(0,-26,21,25,col);oval(0,-52,20,18,'#c9d8dd');box(-17,-58,34,11,'#3b364b',4);oval(0,-75,7,12,col);c.strokeStyle=cream;c.lineWidth=2;for(const x of [-6,3]){c.beginPath();c.moveTo(x,-56);c.lineTo(x,-49);c.stroke();}text(e.name,0,34,14);c.restore();}
 function homecoming(c,r){const {box,oval,text}=tools(c);
  for(const [i,s]of r.staff.entries()){cook(c,{...s,clock:r.elapsed,carry:i>0},s.name);}
  tray(c,620,475,false);
  text(r.homecoming.vow==='spoon'?'Parcel collected':'Check the tray',610,520,15,cream);
  const live=homeKnight(c,r.homecoming.bran,'#cfe6ff');
  if(!live&&!globalThis.CKTournamentArt?.prop(c,3,r.homecoming.bran.x+22,r.homecoming.bran.y-22,37,47))crossingShield(c,r.homecoming.bran);
  homeKnight(c,r.homecoming.stirling,'#69b0a4');
  const m=r.homecoming.rind;
  if(m){
   const still=globalThis.CKTournamentArt?.stillScenery?.();
   globalThis.CKTournamentArt?.drawKnight?.(c,{x:m.x,y:m.y,role:'marshal',color:'#a9bcca',plume:'#c9915e',
    scale:1.18,face:m.walk?2.79:m.invited?2.2:1.97,walk:m.walk||0,stageTime:still?0:r.elapsed,
    storeKeys:true,glance:m.asked?-.23:.02});
   text(m.invited?'Rind':m.asked?'Invite Rind':'Marshal Rind',m.x,m.y+34,15,m.asked?cream:'#ffda6e');
  }
  // The same food interest is at home now: Steve eats the scraps in his pen.
  const dip=(1+Math.sin(r.elapsed*2))*.5,hx=982,hy=283+dip*19;oval(943,338,50,17,ink+'44');
  if(globalThis.CKTournamentArt?.drawSteve){
   c.save();c.translate(949,339);c.rotate(dip*.19);globalThis.CKTournamentArt.drawSteve(c,0,0,r.elapsed,.65,false);c.restore();
  }else{oval(938,311,47,35,cream);oval(hx,hy,22,24,cream);oval(hx-5,hy-25,9,11,'#c95664');oval(hx+6,hy-5,3,4,ink);c.beginPath();c.moveTo(hx+17,hy+3);c.lineTo(hx+35,hy+11);c.lineTo(hx+16,hy+18);c.closePath();c.fillStyle='#edb55d';c.fill();}for(let i=0;i<5;i++)oval(1020+i*7,329-i%2*5,5,3,'#e8b86d');text('Steve · eating scraps',982,433,14);
 }
 function dName(r){return r.steve.stolen?'Mabel · to the pantry':'Mabel';}
 function foreground(c,r){if(r.tray.state==='carried'){c.save();tray(c,r.player.x+Math.cos(r.player.face)*18,r.player.y-34);c.restore();}}
 function crossingShield(c,e,caption=true,hasTray=false){const {text}=tools(c);c.save();c.translate(e.x,e.y);
  if(!hasTray&&!globalThis.CKTournamentArt?.prop(c,3,-23,-25,30,43)){c.beginPath();c.ellipse(-23,-25,12,18,0,0,Math.PI*2);c.fillStyle='#9bafb9';c.strokeStyle=ink;c.lineWidth=2;c.fill();c.stroke();c.beginPath();c.moveTo(-31,-15);c.lineTo(-15,-35);c.strokeStyle=cream;c.lineWidth=4;c.stroke();}if(caption&&!e.campaignTell)text('Bran · striped shield',0,-103,13);c.restore();}
 // Only six intact combinations and three damaged versions. Store them
 // on their own canvas. Redrawing props must not replace a staged fighter.
 const stalls=new Map();
 function supplies(c,r){
  const live=globalThis.CKArmour;
  if(!live?.stage||typeof document==='undefined')return false;
  const sheets=r.stands.map((q,i)=>{
   const colour=r.staff[i].color;
   const kind=q.hp<=0?'fallen':q.barricade?'braced':'stall',key=i+kind+colour;
   if(stalls.has(key))return stalls.get(key);
   const sheet=document.createElement('canvas');sheet.width=sheet.height=256;
   const pen=sheet.getContext('2d');if(!pen)return null;
   const part=scenery=>({scenery,x:128,y:127,scale:49,color:colour});
   const parts=[part(kind==='fallen'?kind:'stall')];
   if(kind==='braced')parts.push(part('slats'));
   if(!live.stage(pen,parts))return null;
   if(stalls.size>=12)stalls.clear();
   stalls.set(key,sheet);return sheet;
  });
  if(sheets.some(s=>!s))return false;
  r.stands.forEach((q,i)=>{
   c.save();c.translate(q.x,q.y+22);c.scale(62,14);
   const shade=c.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,'#260e1d98');shade.addColorStop(1,'#39101700');
   c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
   c.drawImage(sheets[i],q.x-74,q.y-74,148,148);
   if(q.hp&&!globalThis.CKChapterArt?.prop(c,16+i,q.x,q.y-23,65))
    globalThis.CKTournamentArt?.feast?.(c,1,q.x,q.y-22,65);
  });
  return true;
 }
 // A stand takes a hit, never the player standing beside it. Use one
 // inlaid clock per counter, even if two raiders are attacking together.
 function stationName(c,r,q,i){
  const hits=r.warnings.filter(w=>w.actor!==undefined&&w.x===q.x&&w.y===q.y);
  const urgent=hits.length>0,active=q.hp>0;
  const close=Math.hypot(q.x-r.player.x,q.y-r.player.y)<111;
  const held=r.spill&&r.spill.x===q.x&&r.spill.y===q.y&&r.elapsed-r.spill.at<1.05;
  const max=q.max||4;
  if(active&&q.hp===max&&!urgent&&!close&&!q.barricade&&!held)return;
  const name=r.staff[i].name;
  const label=urgent?'Save '+name:!active?name+' · Lost':held?name+' · Held':q.barricade?name+' · Braced':name;
  // The compact controls cover the lower edge of the yard. Put the
  // southern counter's clock in the clear strip above the grating.
  const south=q.y>570;
  // Raiders approach from the right. Keep the shield and its health
  // pips clear of the clock even as the raider recoils.
  c.save();c.translate(q.x-(south?34:18),q.y+(south?-81:49));c.font='900 15px Nunito, sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  const half=Math.max(Math.ceil(c.measureText(label).width/2)+12,42);
  c.fillStyle=urgent?'#6b1926':'#291724ef';
  c.strokeStyle=urgent?'#ff8d63':q.barricade?'#ffd066':'#ad7561';c.lineWidth=1.6;
  c.beginPath();c.moveTo(-half+6,-15);c.lineTo(half-6,-15);c.lineTo(half,-9);
  c.lineTo(half,10);c.lineTo(half-6,16);c.lineTo(-half+6,16);c.lineTo(-half,10);
  c.lineTo(-half,-9);c.closePath();c.fill();c.stroke();
  c.fillStyle=active?'#fff2d5':'#dcc8ba';c.fillText(label,0,active?-3:1);
  // Assistance gives a pudding more hits. The row keeps its width.
  const step=68/max;
  if(active)for(let j=0;j<max;j++){
   c.fillStyle=j<q.hp?(urgent?'#ffba69':r.staff[i].color):'#62404a';
   c.fillRect(-32+j*step,7,step-4,4);
  }
  if(urgent){
   const progress=Math.max(...hits.map(w=>1-w.t/w.max));
   c.fillStyle='#3f1925';c.fillRect(-half,18,2*half,9);
   c.fillStyle='#ff664b';c.fillRect(2-half,20,(2*half-4)*Math.max(0,Math.min(1,progress)),5);
  }
  c.restore();
 }
 function siegeStaff(c,r){c.save();const {box,oval,text}=tools(c);
  const routes=[[{x:348,y:443},{x:244,y:443}],[{x:575,y:448},{x:523,y:448},{x:523,y:360}],[{x:398,y:622},{x:318,y:622}]];
  function job(route,t){const lengths=route.slice(1).map((p,i)=>Math.hypot(p.x-route[i].x,p.y-route[i].y)),total=lengths.reduce((a,b)=>a+b,0);let d=(t*58)%(total*2);const dir=d>total?-1:1;if(dir<0)d=total*2-d;for(let i=0;i<lengths.length;i++){if(d>lengths[i]){d-=lengths[i];continue;}const f=d/lengths[i];return {turn:.74*dir*Math.sign(route[i+1].x-route[i].x),x:route[i].x+(route[i+1].x-route[i].x)*f,y:route[i].y+(route[i+1].y-route[i].y)*f};}return route.at(-1);}
  for(const s of r.staff){const station=r.stands[s.station],working=station.hp>0,position=working?job(routes[s.station],r.elapsed+s.station*2):s;cook(c,{...s,...position,carry:working,walk:working?r.elapsed*9:0,clock:r.elapsed},working?'':s.name);
   if(working&&!globalThis.CKTournamentArt?.kitchenReserve?.naturalWidth&&!globalThis.CKArmour?.cook){if(s.station===2){box(position.x-13,position.y-34,26,24,'#68a8bc',8);oval(position.x,position.y-34,12,4,'#a9dce4');}else if(s.station===0)tray(c,position.x,position.y-28,false);else if(!globalThis.CKChapterArt?.prop(c,19,position.x,position.y-22,43)){box(position.x-18,position.y-33,36,25,'#e0c99d',10);text('FLOUR',position.x,position.y-18,10,ink);}}
  }c.restore();}
 // The same cook and parcel from the supply room return for the shield wall.
 function relief(c,r,still){
  const a=r.aid;
  if(a&&r.elapsed-a.start<2.6){
   const t=r.elapsed-a.start,u=Math.max(0,Math.min(1,(t-.72)/.63));
   const leave=Math.max(0,t-1.6),step=Math.max(0,1-t/.68)+leave;
   const x=a.x+step*93;
   c.save();c.globalAlpha=Math.min(1,t*6,(2.6-t)*5);
   globalThis.CKTournamentArt?.cook(c,a.cook,x,a.y,82,step?t*13:0,r.elapsed,
    {carry:t<.72,show:Math.min(1,t*1.7),turn:leave ? .96 : -.96});
   if(t>=.72&&!a.done&&!a.guard.dead){
    const px=x-18+(a.guard.x-x+18)*u,py=a.y-54+(a.guard.y-a.y+23)*u-272*u*(1-u);
    c.save();c.translate(px,py);c.rotate(still?0:-u*4.8);
    globalThis.CKChapterArt?.detail?.(c,[{scenery:a.cook==='Pip'?'pail':'sack',x:0,y:0,scale:32}]);c.restore();
   }
   c.restore();
  }
 }
 function counter(c,r,still){
  const f=r.spill;
  if(!f||r.elapsed-f.at>.92)return;
  const age=r.elapsed-f.at,wet=f.cook==='Pip',t=still ? .16 : age;
  c.save();c.translate(f.x,f.y-27);
  // Gravity separates falling water from the lingering dust. Neither
  // shifts the camera or draws a boundary around the impact.
  for(let i=0;i<(wet?35:23);i++){
   const dir=2.4*i,v=100+(i*71)%229,dx=Math.cos(dir)*v,dy=-90-(i*79)%254;
   const height=dy*t+400*t*t;
   if(wet&&height>31)continue;
   const x=dx*(wet?t:Math.min(t,.36)*.8),y=wet?height:Math.sin(dir)*17-60*t;
   c.globalAlpha=(1-age/.92)*(wet ? .95 : .55);
   if(wet){
    c.strokeStyle=['#78dfef','#bfeff9','#3995bf','#edfaff'][i%4];
    c.lineCap='round';c.lineWidth=1.7+i%4;
    c.beginPath();c.moveTo(x,y);c.lineTo(x-dx*.034,y-(dy+800*t)*.034);c.stroke();
   }else{
    const radius=9+i%8+22*t;
    const cloud=c.createRadialGradient(x,y,0,x,y,radius);
    cloud.addColorStop(0,'#fffcea');cloud.addColorStop(.48,'#ffecc9a8');cloud.addColorStop(1,'#efd3ac00');
    c.fillStyle=cloud;c.fillRect(x-radius,y-radius,radius*2,radius*2);
   }
  }
  c.restore();
 }
 return Object.freeze({inReach,interactAt,leaving,layout,footprints,gardens,scenery,draw,foreground,crossingShield,siegeStaff,stationName,relief,counter});
});
