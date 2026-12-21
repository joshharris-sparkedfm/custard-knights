/* Cooling/service routes: exact tile footprints and scripted scenery, no combat AI. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKChannelSupport=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const ink='#34253e',cream='#fff2cf',gold='#ffd23f',teal='#2ec4b6';
 const accessCells=[8,9,10];
 function access(g,open){for(const r of accessCells)g.grid[r][21]=open?'.':'#';}
 function layout(g,id){
  if(id==='bridge'){
   for(const c of [8,16,24])for(let r=4;r<=14;r++)g.grid[r][c]='o';
   // Landing abutments occupy real solid cells, leaving the gold route and
   // two entirely dry outer paths open to the engine's 17.6px move radius.
   for(const c of [10,18,26])for(const r of [4,14])g.grid[r][c]='#';
  }else{
   // Tool yard, north pursuer entrance, and a three-tile service gate.
   for(let c=12;c<30;c++)for(let r=1;r<=3;r++)g.grid[r][c]='#';
   for(let r=4;r<=16;r++)if(!accessCells.includes(r))g.grid[r][21]='#';
   for(let c=4;c<=17;c++)g.grid[14][c]='#';
   access(g,false);
  }
 }
 function text(c,s,x,y,size=16,col=cream){c.font='bold '+size+'px Nunito,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle=ink;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);}
 function line(c,x,y,a,b,col,w=3){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
 function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(x,y,w,h);}
 function oval(c,x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();}
 function crumbs(c,x,y){for(let i=0;i<5;i++){oval(c,x-17+i*8,y-i%2*4,5,3,'#e8bd71');line(c,x-19+i*8,y-i%2*4,x-15+i*8,y-i%2*4,'#9b683e',1);}}
 function winch(c,x,y,spin=0){
  if(globalThis.CKChapterArt?.detail?.(c,[{scenery:'winch',x,y:y-35,scale:24,turn:-.23,spin}]))return;
  if(globalThis.CKChapterArt?.prop(c,2,x,y-35,125,110))return;
  box(c,x-43,y-9,86,17,'#7c6048');for(const dx of [-30,30])box(c,x+dx-5,y-67,10,58,'#997d54');
  line(c,x-38,y-47,x+38,y-47,'#6e7279',10);for(let i=0;i<5;i++)line(c,x-12+i*6,y-58,x-12+i*6,y-37,'#e4c483',3);
  line(c,x+43,y-68,x+43,y-27,'#c4d0cf',5);line(c,x+34,y-68,x+51,y-68,'#c4d0cf',5);
 }
 function steveScenery(c,r){
  // These are markings and scenery only. The original open arena, crate and
  // three gate radii remain the only route rules; no invented water collision.
  c.fillStyle='#b89571';c.fillRect(40,120,1200,640);
  const stage=globalThis.CKChapterArt;
  const baked=stage?.field?.(c,'steve');
  if(!baked){
  stage?.ground(c,'steve');
  for(let i=0;i<9;i++){
   const x=96+134*i;
   stage?.prop(c,i%3===2?8:5,x,134,151,97);
  }
  c.beginPath();c.moveTo(380,420);for(const q of r.gates)c.lineTo(q.x,q.y);c.lineJoin='bevel';c.strokeStyle='#6b353e8c';c.lineWidth=98;c.stroke();
  c.strokeStyle='#edbc70';c.lineWidth=91;c.stroke();c.strokeStyle='#b56a4b';c.lineWidth=83;c.stroke();
  c.save();c.setLineDash([4,24]);c.strokeStyle='#ffda8e';c.lineWidth=5;c.stroke();c.restore();
  // A lean-to on the north boundary identifies the service shed without
  // painting an apparently solid building over traversable floor.
  box(c,240,126,222,42,'#77583e');line(c,228,124,474,124,'#51434a',10);
  }
  if(!baked){text(c,'SERVICE SHED',350,152,16);
  text(c,'MABEL’S BAKERY SCRAPS',250,542,16);crumbs(c,280,505);crumbs(c,405,482);}
  for(let i=0;i<r.gates.length;i++){
   const q=r.gates[i];
   for(const dx of [-q.r,q.r]){
    c.save();
    if(i>r.route)c.globalAlpha*=.59;
    const lit=i<r.route,age=lit?stage?.stillTime?.(r.elapsed-(r.crossed?.[i]??0))||0:0;
    if(!globalThis.CKFactionArt?.beacon?.(c,lit?'custardia':null,q.x+dx,q.y+8,67,age,true))
     stage?.prop(c,3,q.x+dx,q.y-21,43,65);
    c.restore();
    if(i<r.route){
     stage?.light?.(c,q.x+dx,q.y-20,68,.21+.24*Math.max(0,1-age));
    }
    if(i===r.route)stage?.light(c,q.x+dx,q.y-29,49,.31+.07*Math.sin((stage?.stillTime?.(r.elapsed)||0)*3));
   }
   if(!baked){const prev=i?r.gates[i-1]:r.cage;crumbs(c,(prev.x+q.x)/2,(prev.y+q.y)/2);}
   else if(i===r.route&&r.player?.fx?.steve){
    const t=stage.stillTime(r.elapsed);
    for(const dx of [-q.r,q.r])stage.light(c,q.x+dx,q.y-24,79,.27+.09*Math.sin(t*4));
   }
  }
  // The biscuit itself is for Bran's boy. Only the loose crumbs fall.
  if(r.trail&&r.egg){
   const {x,y}=r.trail,dx=r.egg.x-x,dy=r.egg.y-y;
   const count=Math.min(22,Math.floor(Math.hypot(dx,dy)/22));
   for(let k=1;k<count;k++){
    const a=k/count,px=x+dx*a+5*Math.sin(k*9),py=y+dy*a+6*Math.cos(k*4);
    globalThis.CKTournamentArt?.piece?.(c,7,px,py,8+4*a,k*2);
   }
   stage?.light?.(c,r.egg.x,r.egg.y-15,69,.44);
  }
  if(!baked){box(c,1086,538,68,19,'#99744e');crumbs(c,1120,536);}
  winch(c,1130,339);line(c,1130,292,1130,230,'#e4c483',4);
  if(!globalThis.CKTournamentArt?.prop(c,0,1120,217,152,132)){oval(c,1120,205,73,20,'#d5dcda');c.beginPath();c.moveTo(1047,205);c.lineTo(1067,248);c.lineTo(1173,248);c.lineTo(1193,205);c.closePath();c.fillStyle='#8a99a8';c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke();oval(c,1120,202,67,12,'#e8ddbf');
  for(const dx of [-43,43])oval(c,1120+dx,252,14,14,'#664738');}if(baked)return;
  text(c,'SIEGE BOWL',1110,164,17);text(c,'WINCH',1130,358,16,gold);
  text(c,'Bowl → bakery · reach the winch',850,690,18);line(c,1040,250,965,250,'#df8b72',4);line(c,977,241,965,250,'#df8b72',4);line(c,977,259,965,250,'#df8b72',4);
 }
 function rindScenery(c,r){
  // The mechanism remains scenery in the alliance slice; saving the bakery
  // will require the later playable sluice action, never this rescue alone.
  const art=globalThis.CKTournamentArt;
  c.fillStyle='#423857';c.fillRect(40,120,1200,640);
  const stage=globalThis.CKChapterArt;
  const baked=stage?.field?.(c,'rind');
  if(!baked){
  stage?.ground(c,'rind');
  c.fillStyle='#236978';c.fillRect(42,358,1196,155);
  for(const y of [362,505])line(c,45,y,1236,y,'#edbf79',4);
  for(let i=0;i<24;i++)for(const y of [375,492]){
   c.save();c.translate(65+i*50,y);c.rotate(Math.PI/4);c.fillStyle='#fcd6888c';c.fillRect(-4,-4,8,8);c.restore();
  }
  for(const x of [171,481,787]){
   art?.tile?.(c,'dungeon',4,x,145,229,143);
   for(const dx of [-116,116]){
    stage?.prop(c,3,x+dx,155,74,116);stage?.light(c,x+dx,145,87,.31+.03*Math.cos(r.elapsed*3+x));
   }
  }
  }else{
   const angle=r.finale?.channelOpen?-stage.stillTime(r.elapsed)*.75:0;
   stage.detail(c,[172,490,791].map(x=>({scenery:'millwheel',x,y:158,scale:18,angle,color:'#397483'})));
  }
  const f=r.finale,p=f?.bowlProgress||0,bx=1100-p*300,by=184+p*110;
  const t=stage?.stillTime?.(r.elapsed)||0;
  if(baked){
   // Let the pumps cool the room as the water reaches the catch basin.
   const tint=f?.channelOpen?'#55eafa66':r.phase===2?'#f9b3535c':r.phase===1?'#f4684154':'#34469130';
   const wash=c.createLinearGradient(0,120,0,593);
   wash.addColorStop(0,tint);wash.addColorStop(1,'#23162b00');
   c.fillStyle=wash;c.fillRect(40,120,1200,473);
   for(const u of [172,490,791]){
    for(const d of [-81,81])stage.light(c,u+d,179,77,.22+.035*Math.cos(t*3+u+d));
   }
   if(r.phase===2&&!r.rescue?.freed)stage.light(c,900,421,146,.32);
   // The pitch of the gratings is shared with pilgrimage.py.
   c.save();c.globalCompositeOperation='screen';
   for(const y of [228,685]){
    const leading=y===228?1.82*p:1.82*p-.46;
    for(let i=0;i<78;i++){
     const x=102+i*14,cold=!!f?.channelOpen&&i/78>1-leading;
     const hot=r.phase===1||r.phase===3&&!cold;
     c.globalAlpha=.38+.2*Math.cos(t*(hot?4.9:2.3)+i*.45+y);
     c.fillStyle=cold?'#63edff':hot?'#ff7935':'#1965cb';
     c.fillRect(x,y-23,4,46);
    }
   }
   c.restore();
  }
  if(f){
   if(!baked){
    box(c,810,335,300,25,'#454457');
    if(!stage?.prop(c,14,820,303,145,139))box(c,760,260,120,96,'#718789');
   }
   if(f.channelOpen){
    for(let i=0;i<9;i++)line(c,785+10*i,268,785+10*i,330,'#51bad7ad',5);
    line(c,820,345,1109,345,'#5baabcdb',10);
    for(let i=0;i<12;i++){
     const u=1094-((i*23+t*92)%270);
     line(c,u,343+4*(i%2),u+10,343+4*(i%2),'#c2f4ffbd',1.5);
    }
   }
   // The cable follows the moving trolley and reels onto its drum.
   const rope=(col,w)=>line(c,970,553,bx,by+32,col,w);
   rope('#321d26a8',5);rope('#c79558',3);rope('#ead3a0',1);
   winch(c,970,600,(f.hold||0)*3+p*6);
   if(!f.jammed)stage?.light?.(c,970,565,98,.25);
  }else{winch(c,1100,300);line(c,1100,253,1100,216,'#e4c483',4);}
  if(!globalThis.CKTournamentArt?.prop(c,0,bx,by+18,147,117,-p*17)){oval(c,bx,by,70,18,'#d5dcda');c.beginPath();c.moveTo(bx-70,by);c.lineTo(bx-52,by+40);c.lineTo(bx+52,by+40);c.lineTo(bx+70,by);c.closePath();c.fillStyle='#8a99a8';c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke();oval(c,bx,by-3,65,11,'#e8ddbf');
  for(const dx of [-40,40])oval(c,bx+dx,by+43,13,13,'#664738');}
 }
 function scenery(c,r){c.save();if(r.node.id==='steve'){steveScenery(c,r);c.restore();return;}if(r.node.id==='rind'){rindScenery(c,r);c.restore();return;}
  const stage=globalThis.CKChapterArt,baked=stage?.field?.(c,r.node.id);
  if(!baked)stage?.ground(c,r.node.id);
  // Draw every traversable, solid and pit tile at its actual collision extent.
  if(!baked)for(let row=1;row<17;row++)for(let col=1;col<31;col++){
   const x=col*40,y=80+row*40,t=r.g.grid[row][col];
   if(t==='o'){
    c.fillStyle='#28546b';c.fillRect(x,y,40,40);
    c.fillStyle='#37858e';c.fillRect(x+5,y,30,40);
    c.fillStyle='#55adb0';c.fillRect(x+9,y,3,40);
    line(c,x+11,y+18,x+27,y+18,'#75c2cb',2);
   }else if(t==='#'){
    c.fillStyle='#52384e';c.fillRect(x,y,40,40);
    stage?.prop(c,r.node.id==='bridge'?7:0,x+20,y+19,48,47);
   }
  }
  if(r.node.id==='bridge'){
   const t=stage?.stillTime?.(r.elapsed)||0;
   if(!baked){
   for(const x of [420,740,1060])for(const y of [260,660])stage?.prop(c,3,x,y-23,62,95);
   for(const x of [340,660,980]){
    stage?.prop(c,10,x,263,64,64,r.elapsed*.53);
    stage?.prop(c,14,x,668,57,53);
   }
   for(let i=0;i<12;i++)stage?.prop(c,i%2?4:5,91+100*i,126,119,69);
   }else{
    stage.detail(c,[340,660,980].map((x,i)=>{
     const running=i<r.route,age=running?stage.stillTime(Math.max(0,r.elapsed-(r.crossed?.[i]??0))):0;
     return {scenery:'millwheel',x,y:262,scale:10,angle:-age*1.25,color:running?'#66bfc9':'#70422e'};
    }));
   }
   for(const [i,x] of [340,660,980].entries()){
    const opened=i<r.route,age=opened?Math.max(0,r.elapsed-(r.crossed?.[i]??0)):0;
    if(baked&&opened){
     const span=stage.stillTime(1)?Math.min(388,age*255):388;
     c.save();c.globalCompositeOperation='screen';
     c.fillStyle='#33cddd42';c.fillRect(x-12,273,24,span);
     c.restore();
     if(span<388)stage.light(c,x,273+span,48,.41);
    }
    // Water glints run downstream inside the real 40px pit.
    for(let j=0;j<31;j++){
     const y=266+((j*137+(opened?t:t*.21)*(49+j%4*9))%381),u=x+Math.sin(j*12.2)*8;
     line(c,u,y,u+Math.sin(t+j)*2,y+2+j%7,j%4?'#94dfe955':'#ccfbfaad',1.25);
    }
    for(const y of [191,591])stage?.light?.(c,x+80,y,92,(opened?.34:i===r.route?.24:.1)+.04*Math.sin(t*4+x));
   }
   if(r.bun){
    const {x,y,left,visit,offered,side:bank=1}=r.bun;
    const age=visit!=null?r.elapsed-visit:offered!=null?0:left?20:0;
    const taken=left&&age>=3.2;
    if(!stage?.detail?.(c,[{scenery:left&&!taken?'plate':'saucer',x,y:y+7,scale:21}])){
     oval(c,x,y,35,15,cream);line(c,x-28,y+5,x+28,y+5,'#b64254',4);
     if(left&&!taken)globalThis.CKTournamentArt?.piece?.(c,7,x,y-10,55);
    }
    // This is a witness only. Stay on the safe planks and clear of the player.
    if(left&&age>1.3&&age<5.9&&!globalThis.CKTournamentArt?.stillScenery?.()){
     const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u);};
     const inwards=smooth((age-1.3)/1.43),away=smooth((age-3.45)/2.45);
     const gx=x+bank*(30+146*(1-inwards)+225*away),gy=181+9*inwards;
     if(Math.hypot(gx-r.player.x,gy-r.player.y)>34){
      c.save();c.globalAlpha*=Math.min(1,(age-1.3)*4,(5.9-age)*4);
      oval(c,gx,gy,17,4,ink+'55');
      globalThis.CKTournamentArt?.visitor?.(c,gx,gy,57,{t:age,walk:age<2.73||age>3.45?age*13:0,
       reach:smooth((age-2.78)*3)-smooth((age-3.24)*4),crouch:smooth((age-2.8)*3)-smooth((age-3.21)*4),
       turn:bank*(-1.07+2.1*smooth((age-3.34)*3)),load:taken?'bun':'',
       takeFrom:age>2.75&&age<3.68?{x,y:y+1,weight:smooth((age-2.75)/.45)*(1-smooth((age-3.2)/.48))}:null});
      c.restore();
     }
    }
    if(taken)crumbs(c,x+30,y+1);
    if(!left||age<=1.3){
     const side=r.player.x<x?1:-1;
     const waiting=r.bun.waiting||0;
     const message=left?visit==null?'Step away from the bun':'For the night shift':waiting?'Sharing your bun…':'Stop here to share · optional';
     text(c,message,x+side*139,y-27,15,left?cream:gold);
    }
   }
   if(!baked)for(const y of [200,720])line(c,90,y,1170,y,'#dbac66',2);
  }else{
   if(!baked)for(const x of [558,723,888,1053]){
    stage?.prop(c,x===888?2:x===723?0:8,x,167,177,144);
   }
   if(!baked)for(const x of [211,316,422,528,634])globalThis.CKTournamentArt?.model?.(c,7,x,684,73,54);
   if(baked){
    for(const y of [331,491])stage.light(c,860,y,68,.27);
    const t=stage.stillTime(r.elapsed);
    stage.light(c,r.tools.x,r.tools.y-20,101,.19+.038*Math.sin(t*4));
    for(const x of [603,1091])stage.light(c,x,179,117,.19);
    if(r.phase===2){
     const p=Math.min(1,r.hold/8);
     stage.light(c,860,448,92+p*99,.28*p);
     for(const y of [384,496])stage.light(c,620+p*187,y,64,.33*p);
    }
   }
   if(!r.serviceOpen){for(const row of accessCells){const y=80+row*40;stage?.prop(c,11,860,y+20,47,52);}}
   else stage?.light?.(c,860,459,97,.32);
  }c.restore();
 }
 function knight(c,x,y,color,shield=true){
  const art=globalThis.CKTournamentArt;
  if(art?.drawKnight){
   const role=color==='#69b0a4'?'stirling':color==='#a9bcca'?'marshal':'rice';
   const bran=color==='#cfe6ff';
   art.drawKnight(c,{x,y,color,role,face:role==='stirling'?Math.PI:bran?2.16:0,scale:role==='marshal'?1.14:.94,
    guardName:bran?'Bran':undefined,block:shield,raise:role==='marshal'?-.97:0});
   // The foreground pass keeps the label and supplies a tray for the fallback.
   return;
  }
  oval(c,x,y+5,21,7,ink+'55');line(c,x-8,y-9,x-11,y+2,ink,8);line(c,x+8,y-9,x+11,y+2,ink,8);
  oval(c,x,y-25,23,25,ink);oval(c,x,y-26,19,21,color);oval(c,x,y-51,21,19,ink);oval(c,x,y-52,17,15,'#c9d8dd');
  box(c,x-16,y-58,32,11,'#3b364b');line(c,x-6,y-56,x-6,y-49,cream,2);line(c,x+4,y-56,x+4,y-49,cream,2);
  oval(c,x,y-75,8,14,color);if(shield){oval(c,x-24,y-25,15,22,ink);oval(c,x-24,y-26,11,18,color);line(c,x-31,y-31,x-18,y-20,cream,4);}
 }
 function cart(c,t,caption=true){
  oval(c,t.x,t.y+6,33,9,ink+'55');if(!globalThis.CKTournamentArt?.prop(c,1,t.x,t.y-33,95,107,t.x/12.1)){for(const x of [t.x-23,t.x+23]){oval(c,x,t.y+3,8,10,ink);oval(c,x,t.y+3,4,5,'#c4ac81');}
  box(c,t.x-33,t.y-31,66,29,'#936c49');box(c,t.x-27,t.y-43,23,17,'#d9b77c');box(c,t.x+2,t.y-50,20,24,'#73b4c5');
  line(c,t.x-11,t.y-33,t.x-5,t.y-70,'#d7dfe0',5);line(c,t.x-17,t.y-65,t.x+4,t.y-67,'#d7dfe0',5);
  }if(caption)text(c,'COOLING TOOLS',t.x,t.y+36,16,gold);
 }
 function rescueForeground(c,r){
  const s=r.rescue;if(!s)return;c.save();
  // Render-only witnesses are absent from engine entities, damage and push
  // loops. Rind's slow breath and lowered spoon distinguish a KO from death.
  const breath=Math.sin(r.elapsed*2)*1.2;
  c.save();c.translate(s.rind.x,s.rind.y);c.scale(1.35,1.35);knight(c,0,breath,'#a9bcca',false);
  if(!globalThis.CKTournamentArt?.drawKnight){line(c,24,-18,55,-8,'#cbd6dc',6);oval(c,64,-5,14,9,'#cbd6dc');}c.restore();
  if(!globalThis.CKChapterArt)text(c,s.rind.supporting?'RIND · WINCH SIDE':'RIND · SPOON LOWERED',s.rind.x,s.rind.y+48,14,teal);
  knight(c,s.guard.x,s.guard.y,'#cfe6ff',false);
  if(!s.freed){
   // Cover the actual 40px breakable tile with skin instead of wood, and
   // show the wrapping rising around Bran. Its collision remains one tile.
   const {x,y}=r.cage;
   if(!globalThis.CKChapterArt?.detail?.(c,[{scenery:'membrane',x,y:y-25,scale:31}])){
   box(c,x-20,y-20,40,40,'#b9a777');
   for(let i=0;i<5;i++)line(c,x-18+i*8,y-61,x-12+i*7,y+17,'#d9cd98',4);
   line(c,x-20,y-27,x+20,y-37,'#706a53',5);}
   if(!globalThis.CKChapterArt)text(c,'BRAN · TRAPPED',x,y+55,16,gold);
  }else{line(c,881,423,893,409,'#b9a777',5);line(c,906,432,918,417,'#b9a777',5);}
  c.restore();
 }
 function cook(c,x,y,color,name,r){
  oval(c,x,y+3,15,6,ink+'55');
  if(!globalThis.CKTournamentArt?.cook(c,name[0]+name.slice(1).toLowerCase(),x,y,78,r.finale.toolsReady?0:r.elapsed*9+x*.014,r.elapsed,{turn:r.finale.toolsReady?.22:.61})){box(c,x-13,y-32,26,29,color);box(c,x-8,y-30,16,25,cream);oval(c,x,y-43,10,11,'#e9b889');box(c,x-12,y-62,24,13,cream);for(const dx of [-7,0,7])oval(c,x+dx,y-64,7,7,cream);}
 }
 function impact(c,x,y,value){
  if(value<=0||globalThis.CKTournamentArt?.stillScenery?.())return;
  const t=1-value;
  globalThis.CKChapterArt?.light?.(c,x,y,48,.59*value);
  c.save();c.globalAlpha*=value;
  for(let i=0;i<6;i++){
   const speed=14+17*Math.sin(i*1.22)**2,a=i*2.4;
   const u=speed*Math.cos(a),v=speed*Math.sin(a)-16;
   line(c,x+t*u,y+t*v+26*t*t,x+(t+.13)*u,y+(t+.13)*v+26*t*t,gold,1.7);
  }
  c.restore();
 }
 function captain(c,x,y,time){
  globalThis.CKTournamentArt?.drawKnight?.(c,{x,y,scale:.96,role:'angel',color:'#ff92b6',face:2.95,block:true,stageTime:time,glance:.12*Math.cos(time*2)});
 }
 function tearOrder(c,r){
  if(r.phaseT>3||!c.clip||!c.rect)return;
  const t=globalThis.CKTournamentArt?.stillScenery?.()?1.68:r.phaseT;
  const torn=Math.min(1,Math.max(0,(t-.66)/1.08));
  // Two halves of the signed order. Keep the receipt intact for the trial.
  for(const side of [-1,1]){
   c.save();
   c.translate(r.support.x+side*(torn*34),r.support.y-36-9*Math.sin(Math.min(1,t/.66)*Math.PI)+54*torn*torn);
   c.rotate(side*torn*1.15);
   c.globalAlpha*=Math.min(1,Math.max(0,(3-t)*1.2));
   c.beginPath();c.rect(side<0?-52:0,-52,52,104);c.clip();
   globalThis.CKChapterArt?.detail?.(c,[{scenery:'decree',x:0,y:0,scale:29,storyPose:true}]);
   c.restore();
  }
 }
 function finaleForeground(c,r){
  const f=r.finale,s=r.rescue;c.save();
  // The guest who ate the recruit's bun stays and braces the handle.
  const leave=f.departure||0;
  if(leave<1){
   const now=globalThis.CKChapterArt?.stillTime?.(r.elapsed)??r.elapsed;
   c.save();c.globalAlpha=Math.min(1,(1-leave)*4);
   globalThis.CKTournamentArt?.visitor?.(c,1050+leave*159,676+leave*41,84,
    {t:now,turn:leave?.88:-.85,load:f.cracked?'bun':'',walk:leave*20,
     reach:f.cracked?.61+.25*Math.sin(f.hold*6):0,crouch:f.cracked?.51:0,look:Math.sin(now)*.16});
   c.restore();
  }
  // Keep the crew clear of the winch and let the active objective lead.
  knight(c,s.rind.x,s.rind.y+Math.sin(r.elapsed*2),'#a9bcca',false);if(!globalThis.CKTournamentArt?.drawKnight){line(c,s.rind.x+20,s.rind.y-19,s.rind.x+52,s.rind.y-7,'#cbd6dc',6);oval(c,s.rind.x+61,s.rind.y-4,12,8,'#cbd6dc');}
  knight(c,s.guard.x,s.guard.y,'#cfe6ff',false);
  knight(c,f.north.pursuerX,300,'#a7bacb');knight(c,640,300,'#69b0a4');
  knight(c,f.east.pursuerX,530,'#a7bacb');
  if(f.whiskReady)captain(c,730,329,r.elapsed);
  for(const [side,x,y] of [[f.north,610,275],[f.east,1170,500]])impact(c,x,y,side.flash/.5);
  const t=f.tools;cart(c,t,false);cook(c,t.x-80,690,'#ff8fb1','MABEL',r);cook(c,t.x-140,690,'#ffd23f','ALF',r);cook(c,t.x-200,690,'#2ec4b6','PIP',r);
  if(f.jammed){const q=f.jam;
   if(f.cracked){
    crumbs(c,q.x-46,q.y+8);
    crumbs(c,q.x-87,q.y+25);
   }
   if(!globalThis.CKChapterArt?.detail?.(c,[{scenery:'membrane',x:q.x,y:q.y-6,scale:20,angle:f.cracked?.16:0}])){box(c,q.x-20,q.y-20,40,40,'#b9a777');for(let i=0;i<4;i++)line(c,q.x-17+i*10,q.y-18,q.x-11+i*9,q.y+17,'#d9cd98',4);}}
  c.restore();
 }
 function draw(c,r){
  if(r.node.id==='steve'){
   if(r.g.grid[r.cage.r][r.cage.c]==='x'){
    // Steve is visibly inside the real breakable tile, with no extra entity.
    c.save();const {x,y}=r.cage;
    // The collision tile has already drawn its crate. The pen and bird sit
    // above it, disappearing together when the actual tile opens.
    const artist=globalThis.CKTournamentArt,stage=globalThis.CKArmour;
    const coop={x,y:y-10,scale:16.4};
    if(artist?.drawSteve&&stage?.stage?.(c,[{...coop,scenery:'coopBack'}])){
     const time=artist.stillScenery?.()?0:r.elapsed||0;
     const peck=Math.sin(Math.PI*Math.min(1,time%1.43/.36))**2;
     artist.drawSteve(c,x+2,y+2,time,.228,false,{face:2.39,peck,flutter:.35*peck});
     stage.stage(c,[{...coop,scenery:'coopFront',angle:.022*peck}]);
     c.restore();return;
    }
    if(!globalThis.CKTournamentArt?.drawSteve)box(c,x-21,y-24,42,43,'#392941');
    if(globalThis.CKTournamentArt?.drawSteve)globalThis.CKTournamentArt.drawSteve(c,x,y+10,r.elapsed||0,.28,false);else{oval(c,x,y-4,15,12,cream);oval(c,x+10,y-15,7,8,cream);oval(c,x+11,y-24,4,4,'#d95c66');line(c,x+16,y-15,x+23,y-13,'#e9a74e',4);oval(c,x+12,y-17,1.5,2,ink);}
    if(!globalThis.CKChapterArt?.detail?.(c,[{scenery:'membrane',x,y:y-8,scale:21}])){
    for(const dx of [-20,-8,8,20])line(c,x+dx,y-28,x+dx,y+16,'#af805c',dx%20?2:4);
    for(const dy of [-28,16])line(c,x-21,y+dy,x+21,y+dy,'#daa56b',4);
    box(c,x-5,y+6,10,10,gold);}c.restore();
   }return;
  }
  if(r.node.id!=='stirling')return;c.save();const s=r.support;
  knight(c,s.pursuerX,300,'#a7bacb');knight(c,s.x,s.y,'#69b0a4');if(!globalThis.CKTournamentArt?.drawKnight)line(c,s.x-34,s.y-32,s.x-41,s.y-74,'#d7dfe0',6);
  impact(c,s.x-45,s.y-30,s.flash/.7);
  if(r.phase===2){
   tearOrder(c,r);
   if(r.persuaded)captain(c,468,595,r.elapsed);
  }
  if(s.flash>0&&r.phase!==2)text(c,'Held back · '+s.blocked,s.x,s.y+40,15,cream);
  cart(c,r.tools,false);
  if(r.phase===0)text(c,r.tools.waiting?'Walk beside the cart':'Stay with the cart',r.tools.x,r.tools.y+64,16);
  if(r.phase===1)globalThis.CKChapterArt?.light?.(c,860,458,103,.22);
  c.restore();
 }
 return Object.freeze({layout,access,scenery,draw,rescueForeground,finaleForeground});
});
