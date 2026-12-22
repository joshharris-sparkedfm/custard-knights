/* Authored, deterministic, real-time story theatre. No media downloads or timers.
 * Times are seconds. drawKnight(ctx, pose) uses a feet anchor in the 1000x560
 * stage; scale=1 means a knight about 72px tall. The host supplies its game art.
 * captions() returns the current {speaker,text,start,end}, or null after the end.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKStoryScenes=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const INK='#291c31',GOLD='#ffd46b',CREAM='#fff2c9',RICE='#c3d6e3',PINK='#eda0b4';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,p)=>a+(b-a)*clamp(p);
 const ease=(t,a,b)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
 const cue=(start,end,speaker,text)=>Object.freeze({start,end,speaker,text});
 const scenes={
  banquet:{intro:{duration:24,cues:[cue(0,4,'Recruit','One night guarding the Spoon. Then I get my spurs.'),cue(4,7,'Rice King','Six guests. Clear that seventh place.'),cue(7,11,'Pip','Wait. There’s a hand under the cloth.'),cue(11,16,'Mabel','Leave his plate, love. Last winter he licked flour off the floor.'),cue(16,20,'Recruit','Mum! That bit of pudding skin’s got the Spoon!'),cue(20,24,'Pip','He’s jammed the Spoon in the door! We’re stuck!')]},outro:{duration:16,cues:[cue(0,3,'Pip','You had him. The little thief.'),cue(3,5.5,'Pip','Then you put your sword down.'),cue(5.5,8,'Recruit','I needed both hands to pull you through.'),cue(8,10,'Pip','I tore your sleeve.'),cue(10,13,'Sir Stirling','The king struck your name off the list.'),cue(13,16,'Recruit','Pip, look at me. I’d put it down again.')]}},
  puddings:{intro:{duration:12,cues:[cue(0,4,'Mabel','That’s a Rice Pudding siege bowl. Pointed at my ovens.'),cue(4,8,'Alf','Thirty sacks of flour I sent them. I tied every knot.'),cue(8,12,'Pip','Then why did their children come here for breakfast?')]},outro:{duration:12,cues:[cue(0,3,'Alf','Found this sewn inside the last sack.'),cue(3,7,'Recruit','Thirty sacks of flour. Marshal Rind signed for every one.'),cue(7,12,'Mabel','Find Bran by the cooling channel. He counted the carts.')]},consequence:{duration:10,cues:[cue(0,3,'Alf','Found this sewn inside the last sack.'),cue(3,7,'Recruit','Thirty sacks. Rind signed for flour the ovens never saw.'),cue(7,10,'Mabel','Bran counted the carts. Find his striped shield.')]}},
  guard:{intro:{duration:12,cues:[cue(0,4,'Bran','Rind’s got my son. If I open this gate, he keeps him.'),cue(4,8,'Recruit','That’s Mum’s baking tray. She sent me to find you.'),cue(8,12,'Bran','His men are watching. Make it look like a fight.')]},outro:{duration:12,cues:[cue(0,4,'Bran','Last winter your mum met me halfway with one loaf.'),cue(4,8,'Bran','Rind and I split it. Now he keeps thirty sacks under lock.'),cue(8,12,'Bran','Get to the mill. I’m going back for my boy.')]},consequence:{duration:12,cues:[cue(0,4,'Bran','Last winter Mabel met me halfway. One loaf on this tray.'),cue(4,8,'Bran','I gave Rind half. He cried. Don’t tell him I said.'),cue(8,12,'Bran','Now he’s got thirty sacks and my boy. Meet me at the winch.')]}},
  biscuit:{intro:{duration:12,cues:[cue(0,3,'Biscuit Keeper','Optional lesson. I need three arrows back.'),cue(3,5,'Recruit','Where did you lose them?'),cue(5,7.5,'Biscuit Keeper','I haven’t fired them yet.'),cue(7.5,10,'Biscuit Keeper','Face me. Hold your shield up.'),cue(10,12,'Recruit','That’s a biscuit!')]},outro:{duration:12,cues:[cue(0,3.8,'Biscuit Keeper','Three out, three back. Lovely economy.'),cue(3.8,6.5,'Recruit','Can I have one for Bran’s boy?'),cue(6.5,9,'Biscuit Keeper','Take the big one.'),cue(9,12,'Biscuit Keeper','Tell him to eat round the pointy bits.')]},consequence:{duration:8,cues:[cue(0,2.7,'Recruit','One for Bran’s boy?'),cue(2.7,5.6,'Biscuit Keeper','Take the big one.'),cue(5.6,8,'Biscuit Keeper','Eat round the pointy bits.')]}},
  bridge:{intro:{duration:12,cues:[cue(0,4,'Sir Stirling','Hear the birds? First time in thirty years.'),cue(4,8,'Recruit','Rind’s chained the wheel. How do we get across?'),cue(8,12,'Sir Stirling','See the flour on the dry boards? Follow those little feet.')]},outro:{duration:12,cues:[cue(0,5,'Recruit','I was supposed to bring the Spoon back.'),cue(5,9,'Sir Stirling','I saw you pull Pip out with your bare hands.'),cue(9,12,'Recruit','She mended my sleeve. The stitches spell Pip.')] }},
  stirling:{intro:{duration:12,cues:[cue(0,4,'Sir Stirling','My millers are trapped. I’ll take the north lane.'),cue(4,8,'Recruit','Our tool cart. Why’s your shield raider guarding it?'),cue(8,12,'Sir Stirling','She thinks we cut the water. Hold the tools.')]},outro:{duration:12,cues:[cue(0,5,'Sir Stirling','Three knocks. That’s a miller’s distress call.'),cue(5,8,'Steve','BAWK!'),cue(8,12,'Recruit','That’s our breakfast call. Steve?')] }},
  steve:{intro:{duration:15,cues:[cue(0,5,'Recruit','Bakery scraps again? Steve, you saw him tie the string.'),cue(5,9,'Steve','Bawk.'),cue(9,12,'Sir Stirling','Break the lock. Take the egg. Three gates to the winch.'),cue(12,15,'Recruit','Has anybody taught him to stop?')]},outro:{duration:12,cues:[cue(0,5,'The Official History','This was the last recorded use of a chicken as a siege engine.'),cue(5,9,'Recruit','Bran’s striped shield! Bakery scraps by the winch.'),cue(9,12,'Sir Stirling','Rind got to him first.')]}},
  rind:{intro:{duration:19,cues:[cue(0,4,'Marshal Rind','Last winter I fed the town. I buried six soldiers.'),cue(4,7,'Recruit','You locked up the flour. And Bran’s boy?'),cue(7,11,'Marshal Rind','I let him go. His father fed my prisoners.'),cue(11,15,'Recruit','He split his last loaf with you, Rind.'),cue(15,19,'Recruit','Give me the keys. Mum’s kept your place.')]},outro:{duration:18,cues:[cue(0,4,'Pip','The cooling channel is open! Listen!'),cue(4,8.6,'Mabel','Straight into the catch basin. Clear of our ovens!'),
   cue(8.6,10.9,'Bran’s son','Dad! I brought two.'),cue(10.9,13.6,'Bran','One for me. Who gets the other?'),
   cue(13.6,15.9,'Bran’s son','Him. On the winch side.'),cue(15.9,18,'Recruit','Come on, Rind. We all go home.')]}}
 };
 scenes.banquet.disruption={duration:8,cues:[cue(0,2.5,'Rice King','Clear that seventh place!'),cue(2.5,5,'Recruit','That pudding skin’s got the Golden Spoon!'),cue(5,8,'Pip','The Spoon’s jammed in the door! Help!')]};
 scenes.rind.finale={duration:9,cues:[cue(0,3,'Pip','Tools, quick! Old pudding skin’s jammed the gate!'),cue(3,6,'Marshal Rind','Bran, give me your hand. I’ll take the weight.'),cue(6,9,'Recruit','Turn the water away from the ovens!')]};
 scenes.rind.keys={duration:15,cues:[
  cue(0,3,'Marshal Rind','Thirty sacks. I counted them every morning.'),
  cue(3,6,'Recruit','Did you count the people at the door?'),
  cue(6,8.7,'Marshal Rind','I knew every one by name.'),
  cue(8.7,12,'Recruit','Then call them in at dawn. You’re baking.'),
  cue(12,15,'Bran’s son','Start with me. I’ll show you how.')
 ]};
 scenes.rind.homecoming={duration:35,cues:[
  cue(0,3,'Mabel','Open it, love. It’s got your name on.'),
  cue(3,5.5,'Pip','I found it on the step.'),
  cue(5.5,8,'Pip','He knocked and ran. Look at the wrapping.'),
  cue(8,11,'Recruit','The Golden Spoon. Bent right where the door came down.'),
  cue(11,14,'Pip','He wasn’t shutting us in. He was holding it open.'),
  cue(14,17,'Mabel','That bend is why I’ve still got a daughter.'),
  cue(17,19.5,'Bran','Seventh tray, Mabel. For the night shift.'),
  cue(19.5,22,'Mabel','Down on one knee, love.'),
  cue(22,24.5,'Mabel','Rise, Knight of the Seventh Tray.'),
  cue(24.5,26.8,'Pip','Where shall I put the thief?'),
  cue(26.8,29.5,'Mabel','Beside me. Nobody eats under the table here.'),
  cue(29.5,32.5,'Guest','Will you be here tomorrow?'),
  cue(32.5,35,'Pip','I’m on mornings. Save me half.')
 ]};
 for(const scene of Object.values(scenes))for(const beat of Object.values(scene)){Object.freeze(beat.cues);Object.freeze(beat);}for(const scene of Object.values(scenes))Object.freeze(scene);Object.freeze(scenes);
 function beat(id,phase){return scenes[id]&&scenes[id][phase]||null;}
 function duration(id,phase='intro'){const b=beat(id,phase);return b?b.duration:0;}
 function captions(id,phase='intro',time=0,shared=false,vow,supper,biscuit=false){
  const b=beat(id,phase);if(!b)return null;
  const t=Number.isFinite(time)?Math.max(0,time):0;
  const q=b.cues.find(c=>t>=c.start&&t<c.end)||null;
  if(q&&id==='steve'&&phase==='intro'&&biscuit){
   if(q.start===0)return {...q,text:'Oi! That biscuit’s for Bran’s boy. You can have the crumbs.'};
   if(q.start===5)return {...q,speaker:'Sir Stirling',text:'Scatter a few by the bells. He’ll come back for them.'};
   if(q.start===12)return {...q,text:'Just the crumbs, Steve. We promised.'};
  }
  if(q&&id==='puddings'&&phase!=='intro'&&q.start===0&&supper){
   const wet=supper.dish==='soupDish';
   return {...q,speaker:supper.speaker,text:supper.speaker==='Pip'?
    (wet?'The bucket broke. Look what fell out.':'Look what was stuck under my bucket.'):
    (wet?'When the sack burst, this came out.':'Feel that lump in the seam? A receipt.')};
  }
  if(q&&id==='rind'&&phase==='homecoming'){
   if(q.start===0&&supper)return {...q,speaker:supper.speaker,text:supper.text};
   if(shared&&q.start===3)return {...q,text:'He brought half your bun back.'};
   if(shared&&q.start===5.5)return {...q,speaker:'Recruit',text:'I left him a whole one. He saved my half.'};
   const reply={
    spoon:{17:['Pip','Shall I get Alf to straighten it?'],19.5:['Recruit','Leave it. He earned that bend.'],22:['Recruit',shared?'Ask him. He’s sitting beside you.':'Set his place. I’ll take the first watch.']},
    bridge:{17:['Recruit','I’ll walk your boy across at dawn, Bran.'],19.5:['Bran','He’s packed two lunches.'],22:['Recruit','Tell him his knight likes the burnt bits.']},
    tray:{17:['Sir Stirling','Six cooks signed. One thumbprint in jam.'],19.5:['Pip','Mine. Kneel, please.']}
   }[vow]?.[q.start];
   if(reply)return {...q,speaker:reply[0],text:reply[1]};
  }
  if(shared&&q){
   if(id==='rind'&&phase==='finale'&&q.start===0)return {...q,text:'Crumbs in the crack! Your little friend got here first.'};
   if(id==='bridge'&&phase==='outro'){
    if(q.start===0)return {...q,text:'I left him my supper. He still thinks I’m after him.'};
    if(q.start===5)return {...q,text:'Twice now you’ve let a thief go.'};
    if(q.start===9)return {...q,text:'He didn’t steal this one.'};
   }
  }
  return q;
 }
 function path(c,points,fill,stroke=INK,width=3){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
 function box(c,x,y,w,h,fill,stroke=INK,r=8){c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}}
 function ellipse(c,x,y,rx,ry,fill,stroke=null,width=3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
 function line(c,x,y,a,b,color,width=3){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();}
 function gradient(c,y1,y2,a,b){const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
 function shadow(c,x,y,rx=45,depth=.22){
  if(!c.createRadialGradient||!rx)return;
  c.save();c.translate(x,y);c.scale(rx,rx*depth);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'rgba(32,10,18,.51)');shade.addColorStop(.56,'rgba(37,12,18,.29)');shade.addColorStop(1,'rgba(37,12,18,0)');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
 }
 function spark(c,x,y,r=10,col=CREAM){path(c,[[x,y-r],[x+r*.25,y-r*.25],[x+r,y],[x+r*.25,y+r*.25],[x,y+r],[x-r*.25,y+r*.25],[x-r,y],[x-r*.25,y-r*.25]],col,null);}
 function burst(c,x,y,p,col=GOLD){if(p<=0||p>=1)return;c.save();c.globalAlpha=1-p;for(let i=0;i<9;i++){const a=i*2.399;ellipse(c,x+Math.cos(a)*(18+65*p),y+Math.sin(a)*(14+48*p),4+4*(1-p),3,col);}c.restore();}
 function spoon(c,x,y,angle=0,s=1,gold=true){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);if(gold&&globalThis.CKTournamentArt?.inlay?.(c,0,0,-15,123)){c.restore();return;}line(c,0,19,0,-38,INK,13);line(c,0,18,0,-39,gold?GOLD:RICE,8);ellipse(c,0,-51,13,19,gold?GOLD:RICE,INK);ellipse(c,-2,-54,7,12,gold?'#fff0ab':'#8499b5');line(c,-2,-25,-2,12,CREAM,2);c.restore();}
 function pie(c,x,y,s=1,tilt=0){c.save();c.translate(x,y);c.rotate(tilt);c.scale(s,s);if(globalThis.CKTournamentArt?.feast?.(c,0,0,0,74)){c.restore();return;}ellipse(c,0,7,32,9,'#88919d',INK);path(c,[[-30,0],[-23,11],[23,11],[30,0]],'#c18a4e');ellipse(c,0,-1,31,9,'#ffeeb5',INK);for(let i=-2;i<=2;i++)ellipse(c,i*10,-5-Math.abs(i%2)*4,10,7,'#fff4d6');c.restore();}
 function crown(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);path(c,[[-23,5],[-27,-20],[-13,-8],[0,-28],[13,-8],[27,-20],[23,5]],GOLD);ellipse(c,0,-3,4,4,'#df6967');c.restore();}
 function flag(c,x,y,color,symbol='spoon',s=1){c.save();c.translate(x,y);c.scale(s,s);line(c,0,-14,0,150,'#42303c',7);path(c,[[3,0],[76,0],[76,79],[40,100],[3,79]],color);line(c,14,8,65,8,'rgba(255,245,218,.4)',3);if(symbol==='spoon')spoon(c,40,48,0,.48,true);else if(symbol==='rice'){for(let i=0;i<5;i++)ellipse(c,25+i%3*12,30+Math.floor(i/3)*15,5,8,CREAM);}else crown(c,40,45,.7);c.restore();}
 function door(c,x,y,w=100,h=165,open=false){box(c,x-10,y-12,w+20,h+12,'#a88069');box(c,x,y,w,h,open?'#282435':'#775039');if(!open){for(let i=1;i<5;i++)line(c,x+w*i/5,y+5,x+w*i/5,y+h-4,'#523529',2);box(c,x-3,y+35,w+6,10,'#3b3540');box(c,x-3,y+h-40,w+6,10,'#3b3540');ellipse(c,x+w-18,y+h*.56,6,6,GOLD,INK);}else{path(c,[[x,y],[x+24,y+13],[x+24,y+h-8],[x,y+h]],'#795b43');}}
 function candle(c,x,y,t){line(c,x,y,x,y-30,CREAM,8);ellipse(c,x,y-37,4,8+Math.sin(t*3)*1.5,'#ffe59a');ellipse(c,x,y-39,2,4,'#fff8d0');ellipse(c,x,y+2,13,4,'#c18e43',INK,2);}
 function pudding(c,x,y,color=GOLD,s=1){c.save();c.translate(x,y);c.scale(s,s);if(globalThis.CKTournamentArt?.feast?.(c,1,0,-8,82)){c.restore();return;}ellipse(c,0,6,37,10,'#c3d4dd',INK);path(c,[[-29,2],[-23,-26],[23,-26],[29,2]],color);ellipse(c,0,-26,23,8,CREAM,INK,2);for(let i=-1;i<=1;i++)line(c,i*13,-20,i*15,-2,'rgba(100,55,42,.23)',3);ellipse(c,0,-31,5,5,'#cd526b');c.restore();}
 function chair(c,x,y,tilt=0){c.save();c.translate(x,y);c.rotate(tilt);if(globalThis.CKTournamentArt?.feast?.(c,2,0,-29,131)){c.restore();return;}box(c,-26,-80,52,62,'#68403e');box(c,-30,-23,60,15,'#af7060');line(c,-21,-8,-24,28,'#513442',8);line(c,21,-8,24,28,'#513442',8);c.restore();}
 function fallbackKnight(c,p){c.save();c.translate(p.x,p.y);c.scale(p.scale,p.scale);const bob=p.walk?Math.sin(p.walk)*2:0;c.translate(0,-bob);line(c,-10,-13,-12+Math.sin(p.walk||0)*3,0,'#665044',12);line(c,10,-13,12-Math.sin(p.walk||0)*3,0,'#665044',12);path(c,[[-20,-45],[-25,-8],[22,-8],[18,-46]],p.color);box(c,-18,-41,36,30,RICE,INK,12);ellipse(c,0,-57,22,20,RICE,INK);box(c,-17,-64,34,13,'#3b364b',null,5);line(c,-7,-61,-7,-54,CREAM,2);line(c,2,-61,2,-54,CREAM,2);ellipse(c,-2,-82,9,14,p.plume,INK);ellipse(c,p.face>1?-24:24,-29,12,18,p.color,INK);c.restore();}
 function knight(c,o,x,y,role='recruit',extra={}){const colors={recruit:GOLD,stirling:'#69b0a4',rice:RICE,king:RICE,pink:PINK,cook:CREAM,marshal:'#a9bcca'};const p={x,y,scale:1.75,face:0,walk:0,color:colors[role]||GOLD,plume:role==='rice'||role==='marshal'?'#c9915e':role==='stirling'?'#f0e9dd':'#da6873',role,stageTime:o.stageTime,block:false,attack:false,apron:role==='recruit',...extra};if(role==='cook'&&globalThis.CKArmour&&c.createRadialGradient){
   c.save();c.translate(x,y+3);c.scale(32*p.scale,6.8*p.scale);
   const shade=c.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,'rgba(47,16,19,.52)');shade.addColorStop(.54,'rgba(47,16,19,.27)');shade.addColorStop(1,'rgba(47,16,19,0)');
   c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
  }else if(!o.drawKnight||!globalThis.CKArmour||role==='king'||role==='cook')shadow(c,x,y+4,26*p.scale);
  if(role==='cook'&&globalThis.CKTournamentArt?.cook(c,p.cookName||'Mabel',x,y,84*p.scale,p.walk,o.stageTime,p.task))return;
  if(typeof o.drawKnight==='function'&&globalThis.CKArmour&&role!=='cook'&&role!=='king'){
   c.save();const live=o.drawKnight(c,p);c.restore();return live;
  }
  if(globalThis.CKTournamentArt?.actor?.(c,p))return;
  c.save();(typeof o.drawKnight==='function'?o.drawKnight:fallbackKnight)(c,p);c.restore();if(role==='king')crown(c,x,y-(p.riceKing?93:80)*p.scale,.7*p.scale);if(role==='cook'){ellipse(c,x,y-73*p.scale,15*p.scale,8*p.scale,CREAM,INK);for(let i=-1;i<=1;i++)ellipse(c,x+i*9*p.scale,y-81*p.scale,8*p.scale,9*p.scale,CREAM);}if(p.apron){c.save();c.translate(x,y);c.scale(p.scale,p.scale);path(c,[[-12,-33],[11,-33],[15,-10],[-15,-10]],'#f4e7cc',INK,1.5);line(c,-12,-31,12,-31,'#c09c77',2);c.restore();}}
 function stonework(c,y=340,color='#8d766b'){c.fillStyle=color;c.fillRect(0,0,1000,y);for(let r=0;r<Math.ceil(y/48);r++){line(c,0,r*48,1000,r*48,'rgba(41,28,49,.11)',2);for(let x=(r%2)*70;x<1000;x+=140)line(c,x,r*48,x,r*48+48,'rgba(41,28,49,.1)',2);}}
 function floor(c,color='#ad805b',horizon=350){c.fillStyle=gradient(c,horizon,560,color,'#765240');c.fillRect(0,horizon,1000,560-horizon);for(let i=-5;i<12;i++)line(c,500+(i-3)*55,horizon,500+(i-3)*170,560,'rgba(42,27,39,.13)',2);for(let y=horizon+25;y<560;y+=45)line(c,0,y,1000,y,'rgba(42,27,39,.12)',2);}
 // Location plates share the same Blender miniatures as the playable maps.
 function miniature(c,i,x,y,w,h=w){
  return globalThis.CKTournamentArt?.model?.(c,i,x,y,w,h);
 }
 function pennants(c,x,y,width,t,blue=false){
  let prev=[x,y];
  for(let i=1;i<=12;i++){
   const px=x+width*i/12,py=y+Math.sin(Math.PI*i/12)*34;
   line(c,prev[0],prev[1],px,py,INK,2);
   const sway=Math.sin(t*1.7+i*.57)*4;
   path(c,[[prev[0]+3,prev[1]],[px-3,py],[(px+prev[0])/2+sway,py+18]],i%2?'#ffce70':blue?'#35998f':'#b64258',INK,1.8);
   prev=[px,py];
  }
 }
 function warmWindows(c,t){
  stonework(c,350,'#593856');
  for(const x of [120,373,627,880]){
   if(!miniature(c,8,x,299,314,353)){
    box(c,x-84,21,168,276,'#624559',INK,60);
    box(c,x-72,36,144,242,gradient(c,46,251,'#f29851','#ffedaf'),INK,56);
   }
   path(c,[[x-73,300],[x+73,300],[x+154,402],[x-47,402]],'#ffca6930',null);
  }
  for(const x of [-6,245,500,755,1006]){
   box(c,x-27,-6,54,362,'#45304d',INK,4);
   box(c,x-32,332,64,25,'#80506a');
   path(c,[[x-30,-3],[x+30,-3],[x+30,185],[x,214],[x-30,185]],'#a13653',INK,3);
   path(c,[[x-15,166],[x,151],[x+15,166],[x,181]],GOLD,INK,2);
  }
  floor(c,'#87545c');
  path(c,[[350,351],[650,351],[832,560],[168,560]],'#813149','#e7a456',6);
  path(c,[[369,352],[631,352],[806,560],[194,560]],'#9d3850','#ecb165',2);
  for(const x of [52,948])miniature(c,11,x,386,170);
  for(let j=0;j<28;j++)ellipse(c,(j*327+Math.sin(t*.75+j)*13)%1000,80+(j*47)%232+8*Math.cos(j*3+t),2,2,'#ffe8a68a');
 }
 function horizonSet(c,t,kind){
  const fortress=kind==='fortress'||kind==='locks',market=kind==='range',mill=kind==='bridge';
  const [sky,sun]=fortress?['#33274a','#ec9772']:mill?['#497694','#ffe6a6']:market?['#5f8faf','#ffe3a0']:['#7a5686','#ffcb7e'];
  c.fillStyle=gradient(c,0,332,sky,sun);c.fillRect(0,0,1000,560);
  const sx=fortress?225:758;
  for(const r of [115,82,54])ellipse(c,sx,99,r,r,r===54?'#fff1b9':'#ffe8a823');
  for(let i=0;i<7;i++){
   const x=i*180-85+Math.sin(t*.11+i)*15;
   ellipse(c,x,67+i%3*42,88,9,'#ffe2c246');
  }
  for(let j=0;j<2;j++){
   const ridge=[[0,360]];
   for(let k=0;k<=15;k++)ridge.push([k*73,146+j*71+Math.sin(k*3.7+j*21)*44+Math.cos(k)*32]);
   ridge.push([1000,360]);path(c,ridge,j?'#59496385':'#74496846',null);
  }
  const art=globalThis.CKTournamentArt;
  if(art?.valley?.naturalWidth){
   c.save();c.globalAlpha=.46;c.drawImage(art.valley,-6+Math.sin(t*.1)*4,118,1014,253);c.restore();
  }
  const base=fortress?'#56455f':mill?'#49786a':'#82794e';
  ellipse(c,124,350,478,95,base);ellipse(c,869,340,417,82,base);
  if(kind==='locks'||mill){
   for(const x of [55,143,837,934])miniature(c,3,x,328,142+x%41);
   miniature(c,mill?4:1,mill?286:745,307,257);
   miniature(c,mill?6:9,mill?849:163,321,189);
   return;
  }
  if(art?.lantern?.naturalWidth){
   const venue=fortress?'factory':market?'roof':'grass';
   for(let i=0;i<11;i++){
    const x=i*100;
    art.tile(c,venue,i%3===1?7:3,x,271,156,147+(i%3)*25);
    art.tile(c,venue,i%4===0?2:1,x,331,119,i%4===0?171:112);
   }
  }else stoneWall(c,0,302,1000,76);
  floor(c,fortress?'#9a7881':'#c19068',374);
  for(const side of [-1,1]){
   const x=500+side*410;
   miniature(c,fortress?6:market?2:3,x,385,209);
   miniature(c,fortress?3:2,x+side*68,391,150);
  }
  if(fortress){
   if(!art?.tile?.(c,'factory',4,500,253,419,352))miniature(c,9,500,385,358,295);
   flag(c,240,175,'#2e7886','rice');flag(c,716,175,'#2e7886','rice');
   for(const x of [340,662])miniature(c,11,x,393,128);
  }else if(market){
   miniature(c,10,854,397,225);pennants(c,10,73,440,t);pennants(c,450,73,560,t);
  }else if(kind==='cart'){
   miniature(c,6,870,386,261);miniature(c,7,110,413,147);miniature(c,9,707,392,276,237);
  }else{
   miniature(c,10,219,377,176);pennants(c,6,84,442,t);
  }
  for(let i=0;i<16;i++){
   const x=(i*193)%1000,y=410+(i*47)%146;line(c,x,y,x+8,y-6,'#f4d48f4a',2);
  }
 }

 function hall(c,t,chaos=false){warmWindows(c,t);if(chaos){chair(c,205,403,-.8);chair(c,770,421,.95);}else{chair(c,205,375);chair(c,770,375);} }
 function banquetTable(c,t,hasSpoon=true){shadow(c,500,448,320);if(!globalThis.CKTournamentArt?.feast?.(c,3,500,371,716,225))box(c,180,337,640,49,'#984b59');for(const x of [265,390,635,753])pie(c,x,329,.9);candle(c,333,325,t);candle(c,685,325,t);if(hasSpoon)spoon(c,515,335,Math.PI/2,1.15);}
 function halfway(c,t,o){
  outdoors(c,t,'range');
  box(c,0,341,1000,219,'#6fada7');
  for(let i=0;i<14;i++)line(c,i*81,385,i*81+51,385,'#a9dacc',5);
  for(const x of [85,320,675,921])box(c,x,288,32,192,'#7f4a44');
  box(c,0,314,1000,19,'#bd784b');
  for(let i=0;i<14;i++){
   const x=i*80-60;
   path(c,[[x+34,412],[x+108,412],[x+80,556],[x,556]],i%2?'#cc8957':'#d99b63','#764248',3);
  }
  knight(c,o,305,448,'cook',{cookName:'Mabel',scale:3.55});
  shadow(c,724,452,101);
  for(const x of [670,749])ellipse(c,x,434,40,22,'#503652',INK);
  ellipse(c,720,361,85,71,'#358584',INK);
  ellipse(c,718,261,108,101,'#a0b3c7',INK);
  ellipse(c,700,253,99,91,'#e2dfca');
  ellipse(c,683,263,85,53,'#2c213a',INK);
  for(const x of [638,702])ellipse(c,x,259+Math.sin(t*2)*3,10,18,'#ffda67');
  path(c,[[590,156],[835,156],[790,210],[636,210]],'#438684',INK);
  ellipse(c,713,154,122,27,'#25354b',INK);
  for(let i=0;i<10;i++)ellipse(c,622+(i%5)*45,150-(i>4?19:0)+Math.cos(i)*6,25,14,CREAM,INK);
  ellipse(c,776,345,33,35,'#514361',INK);
  ellipse(c,612,372,32,31,'#514361',INK);
  const x=454+ease(t,1,4)*99;
  ellipse(c,x,371,114,23,'#7b3545',INK);
  ellipse(c,x,362,113,21,CREAM,INK);
  line(c,x-102,367,x+94,367,'#b74448',7);
  ellipse(c,x,341,73,37,'#b76034',INK);
  ellipse(c,x,332,67,29,'#ffbd58');
  for(const d of [-29,0,29])line(c,x+d-7,313,x+d+5,331,'#fff0b8',9);
  ellipse(c,x-91,378,19,20,'#954332',INK);
  for(let j=0;j<3;j++){
   const k=t*19%40;
   line(c,x-31+j*28,291-k,x-24+j*28,264-k,'#fff0c899',5);
  }
 }
 function outdoors(c,t,kind='yard',showFlag=true){
  horizonSet(c,t,kind);
  if(kind==='yard'&&showFlag)flag(c,326,222,'#b25f68');
 }
 function stoneWall(c,x,y,w,h){box(c,x,y,w,h,'#9c8a77',null,1);for(let r=0;r<3;r++)for(let j=0;j<12;j++){const a=x+j*75+(r%2)*30;if(a<x+w)box(c,a,y+r*32,69,28,r%2?'#a1907b':'#958472',null,2);}for(let j=0;j<w/40;j++)box(c,x+j*40,y-17,27,26,'#9c8a77',null,1);}
 function pantry(c,t){
  const room=globalThis.CKTournamentArt?.pantry;
  if(room?.naturalWidth===1600){c.drawImage(room,0,0,1000,560);return;}
  stonework(c,355,'#75526a');floor(c,'#bc8560');miniature(c,8,551,261,191,266);miniature(c,7,132,420,188);miniature(c,11,867,365,163);door(c,680,185,155,195,true);for(const y of [105,180,255]){box(c,45,y,245,12,'#533f38');for(let i=0;i<5;i++){const x=65+i*44;box(c,x,y-42,31,42,i%2?'#d9b387':'#ac8666');ellipse(c,x+15,y-44,17,5,'#684d3e',INK,2);}}for(let i=0;i<3;i++)spoon(c,365+i*48,125,Math.PI,.8,false);line(c,335,54,510,54,'#574137',6);box(c,295,344,257,19,'#785343');box(c,317,361,17,107,'#634333');box(c,511,361,17,107,'#634333');pie(c,378,333);pudding(c,479,333);ellipse(c,930,425,52,25,'#79644f',INK);box(c,882,387,96,31,'#9a8064');candle(c,559,255,t);}
 // Both sets use the same 1000 x 560 camera. Keep the handoff on a clear strip of floor.
 function stageParts(c,items){
  if(globalThis.CKArmour?.stage?.(c,items))return true;
  const sheet=globalThis.CKTournamentArt?.stageReserve;
  if(!sheet||sheet.naturalWidth!==1536)return false;
  for(const o of items){
   const index=['millwheel','winch','counter','plate'].indexOf(o.scenery);
   if(index===-1)return false;
   const w=o.scale*5.12;
   c.drawImage(sheet,384*index,0,384,384,o.x-w/2,o.y-w/2,w,w);
  }
  return true;
 }
 function stagePlate(c,x,y,s){
  shadow(c,x,y+7,s*1.23);
  if(!stageParts(c,[{scenery:'plate',x,y,scale:s}]))pie(c,x,y,s/31);
 }
 function serviceQuarter(c,t,saved){
  const art=globalThis.CKTournamentArt;
  if(art?.bakehouse?.naturalWidth!==1600)return false;
  c.drawImage(art.bakehouse,0,0,1000,560);
  if(!saved){
   const x=mix(256,364,ease(t,3,11));
   shadow(c,x,398,107);art.prop(c,0,x,321,233,228,(x-256)/24);
  }
  return true;
 }
 function millFloor(c,t,progress=0){
  const art=globalThis.CKTournamentArt;
  if(art?.locks?.naturalWidth!==1600)return false;
  c.drawImage(art.locks,0,0,1000,560);
  if(!stageParts(c,[{scenery:'millwheel',x:195,y:226,scale:56,angle:-.17-progress*.68,color:'#3a7d89'}]))return false;
  // Short streaks sit inside the recessed river channel.
  if(progress>0){
   c.save();c.beginPath();c.rect(0,321,1000,13);c.clip();
   c.globalAlpha=clamp(progress*.75);
   for(let j=0;j<31;j++){
    const x=1038-((j*123+progress*126)%1110),y=322+j*11%11.7;
    line(c,x,y,x+17+10*Math.sin(j*7),y,'#d1f8ed99',1.7);
   }
   c.restore();
  }
  return true;
 }
 function mechanism(c,x,y,t){
  shadow(c,x,y+55,65);
  if(!stageParts(c,[{scenery:'winch',x,y,scale:39,turn:-.19,spin:t}]))bowlWinch(c,x,y+55);
 }
 function basin(c,t,out){
  // The cart rolls left, drops behind the front edge, and settles into the race.
  const p=out?ease(t,.5,5):0,x=840-289*p,y=201+97*ease(p,.55,1);
  c.save();c.beginPath();c.rect(0,0,1000,326);c.clip();
  globalThis.CKTournamentArt?.prop(c,0,x,y,165,163,-p*16.5);
  c.restore();
 }
 function liftScene(c,t,o){
  if(!millFloor(c,t,0))return false;
  basin(c,t,false);
  const help=ease(t,2.55,4.2)*(1-ease(t,5.41,6.41)),stand=ease(t,4.26,5.56);
  const close=ease(t,2.01,4.25),release=ease(t,5.46,7.79);
  const bx=469+71*close+11*release,rx=745-73*close+117*release;
  const grip=ease(t,3.69,4.2)*(1-ease(t,5.42,5.95));
  const palmY=398-14*stand,hand=(side)=>({x:(bx+rx)/2+side*8,y:palmY+side*2,weight:grip});
  knight(c,o,294,438,'stirling',{scale:1.5,face:0,block:true});
  knight(c,o,125,483,'cook',{scale:1.47,color:'#2ec4b6',cookName:'Pip'});
  toolCart(c,229,502);
  knight(c,o,375,501,'recruit',{scale:1.83,face:.37});
  knight(c,o,bx,471-22*stand,'rice',{scale:2.06,face:.39-.49*help+.25*release,contact:hand(-1),guardName:'Bran',tray:false,
   glance:-.18*help,assist:help,walk:close>0&&close<1?t*7:0});
  knight(c,o,rx,451,'marshal',{scale:2.15,face:2.84+.42*help-2.38*release,contact:hand(1),assist:help,
   glance:.19*help,walk:close>0&&close<1||release>0&&release<1?t*7:0});
  mechanism(c,877,430,Math.max(0,t-7.4)*1.83);
  if(t<6){
   membrane(c,858,435,54,42,t);
   if(o.sharedBun)for(let i=0;i<6;i++)globalThis.CKTournamentArt?.piece?.(c,7,763+i*13,450+4*Math.cos(i*3),9+i%3);
  }
  return true;
 }
 function locksEncounter(c,t,o,out){
  const flow=out?Math.max(0,t-.18)*ease(t,0,2):0;
  if(!millFloor(c,t,flow))return false;
  basin(c,t,out);
  if(out){
   const offer=ease(t,13.87,15.83),accept=ease(t,15.21,17.23);
   knight(c,o,793,443,'marshal',{scale:2.24,face:.64+1.83*ease(t,12.88,15.2),assist:.66*accept,
    kneel:.85*accept,glance:.17*Math.sin(t*.96)-.28*offer});
   mechanism(c,880,424,t*1.99);
   const step=ease(t,2,6);
   const run=ease(t,8,10.9),turn=ease(t,13.28,14.67),embrace=ease(t,10.42,11.38)*(1-turn);
   knight(c,o,620-135*step,442+35*step,'rice',{scale:2.28,face:2.64-.45*step-1.68*run+.22*turn,
    kneel:.72*embrace,assist:embrace,glance:.49*turn,guardName:'Bran',tray:false,walk:step>0&&step<1?t*6:0});
   if(t>8)knight(c,o,mix(1040,570,run)+128*offer,mix(517,494,run)-17*offer,'rice',{guardName:'Bran',boy:true,scale:1.46,serve:1,rolls:2,
    face:2.89-.47*embrace-2.79*turn,glance:-.46*embrace,offer:accept,walk:run<1?run*Math.PI*8:offer*Math.PI*4});
   knight(c,o,263,476,'recruit',{scale:2.31,face:.66,glance:-.22*ease(t,12,14)});
  }else{
   mechanism(c,918,404,0);
   knight(c,o,818,402,'rice',{scale:1.48,face:2.27,guardName:'Bran',tray:false,glance:-.35*ease(t,7.2,8.7)});
   shadow(c,899,467,34);
   stageParts(c,[{scenery:'tray',x:899,y:441,scale:62,angle:-.35,turn:.2,storyPose:true}]);
   membrane(c,818,376,52,70,t);
   const draw=ease(t,7,10)*(1-ease(t,11.6,13.55)),hesitate=ease(t,12,13.5);
   knight(c,o,621,481,'marshal',{scale:2.81,face:2.38+.28*hesitate,glance:-.22*draw-.38*hesitate,raise:draw});
   knight(c,o,287,477,'recruit',{scale:2.59,block:t>10&&t<13.4,face:.57,guardLevel:ease(t,9.7,10.54)*(1-ease(t,12.55,14.2)),assist:ease(t,15.5,17.2)});
  }
  return true;
 }
 function bakery(c,t,saved=false){if(serviceQuarter(c,t,saved))return;outdoors(c,t,'yard',!saved);
  shadow(c,700,397,142);
  for(let j=0;j<4;j++){
   const k=(j/4+t*.26)%1;
   ellipse(c,796+Math.sin(k*6)*12,116-116*k,8+14*k,9+16*k,'rgba(255,241,195,'+(.53*(1-k))+')');
  }
  if(!miniature(c,5,704,396,407,384)){
  box(c,570,184,265,209,'#e2bc83');path(c,[[544,189],[703,79],[858,189]],'#875049');for(let i=0;i<7;i++)line(c,570+i*39,175,635+i*20,129,'#ad7160',3);globalThis.CKTournamentArt?.stamp(c,703,157,61);door(c,673,261,64,132);box(c,593,242,58,67,'#684644');box(c,758,242,52,67,'#684644');for(const x of [605,626,770,789])ellipse(c,x,296,9,6,'#dfb970');path(c,[[575,228],[831,228],[851,260],[553,260]],'#af5a65');for(let i=0;i<6;i++)path(c,[[579+i*43,229],[599+i*43,229],[600+i*45,259],[577+i*45,259]],'#f1dcad',null);}if(!saved){const x=mix(160,330,ease(t,3,11));shadow(c,x,372,105);if(!globalThis.CKTournamentArt?.prop(c,0,x,300,221,222)){ellipse(c,x,295,97,35,'#d5dcda',INK);path(c,[[x-96,292],[x-71,345],[x+73,345],[x+98,292]],'#8a99a8');ellipse(c,x,287,91,22,'#e8ddbf',INK);for(let i=0;i<16;i++)ellipse(c,x-75+i*10,284+(i%3)*3,6,3,CREAM);for(const a of [-58,58])ellipse(c,x+a,352,20,20,'#664738',INK);}flag(c,x-7,161,'#7393a8','rice',.65);}}
 function thief(c,x,y,t,s=1,load='',turn=-.72){
  if(globalThis.CKTournamentArt?.visitor){
   shadow(c,x,y+11,31*s);
   if(globalThis.CKTournamentArt.visitor(c,x,y+12,91*s,{t,load,turn,walk:t*9,look:Math.sin(t)}))return true;
  }
  c.save();c.translate(x,y);c.scale(s,s);shadow(c,0,15,29);
  if(globalThis.CKTournamentArt?.prop(c,2,0,-26+Math.sin(t*11)*3,83,102)){c.restore();return;}
  path(c,[[-26,8],[-16,-38],[-4,-62],[13,-41],[26,8],[8,1],[-1,10]],'#4b4148');path(c,[[-16,-31],[14,-32],[8,-10],[-9,-11]],'#251f30',null);line(c,-7,-23,-2,-24,'#e7c876',2);line(c,4,-24,9,-25,'#e7c876',2);line(c,-7,7,-15-Math.sin(t*7)*5,19,'#403843',6);line(c,8,7,16+Math.sin(t*7)*5,19,'#403843',6);c.restore();}
 function membrane(c,x,y,w,h,t,torn=false){
  if(!torn&&globalThis.CKChapterArt?.detail?.(c,[{scenery:'membrane',x,y,scale:w*.35,angle:Math.PI/2+.032*Math.sin(3*t)}]))return;
  c.save();c.globalAlpha=.84;const pts=[];for(let i=0;i<=16;i++){const a=i*Math.PI*2/16,wiggle=1+Math.sin(i*4+t)*.08;pts.push([x+Math.cos(a)*w*.5*wiggle,y+Math.sin(a)*h*.5*wiggle]);}path(c,pts,'#b9a777','#706a53',3);for(let i=0;i<6;i++)line(c,x-w*.35+i*w*.14,y-h*.25,x-w*.24+i*w*.1,y+h*.29,'#d9cd98',2);if(torn)path(c,[[x-9,y-h*.5],[x+10,y-h*.12],[x-16,y+9],[x+10,y+h*.5],[x-10,y+h*.2],[x-24,y]],'#514c4a',null);c.restore();}
 function chicken(c,o,x,y,t,s=1,running=false){if(o.drawSteve){shadow(c,x,y+12*s,72*s);o.drawSteve(c,x,y,t,s,running);return;}c.save();c.translate(x,y);c.scale(s,s);shadow(c,0,10,72);for(const k of [-1,1]){line(c,k*28,0,k*31+Math.sin(t*7+k)*8,27,'#d19a49',8);line(c,k*31,27,k*31+17,30,'#d19a49',6);}for(let i=0;i<3;i++)ellipse(c,-55-i*7,-66+i*7,16,39,['#528789','#4b686c','#7b9d7d'][i],INK);ellipse(c,0,-52,68,57,CREAM,INK);ellipse(c,13,-46,35,31,'#decda2',INK);ellipse(c,52,-102,28,32,CREAM,INK);for(let i=0;i<3;i++)ellipse(c,35+i*15,-129-(i===1?8:0),9,15,'#cb5261',INK,2);path(c,[[76,-111],[101,-102],[77,-94]],'#e9a74e');ellipse(c,61,-110,5,6,INK);ellipse(c,62,-112,1.5,2,'#fff');ellipse(c,71,-79,9,17,'#d95c66',INK,2);c.restore();}
 function cage(c,x,y,w=270,h=240,open=0){shadow(c,x+w/2,y+h+8,w*.65);box(c,x-8,y-12,w+16,23,'#846345');box(c,x-8,y+h-9,w+16,23,'#846345');for(let i=0;i<=6;i++){const bx=x+i*w/6,offset=(i-3)*open*22;line(c,bx,y,bx+offset,y+h,'#463b38',13);line(c,bx-2,y,bx+offset-2,y+h,'#a08562',6);}line(c,x,y+h*.42,x+w,y+h*.42,'#71523d',12);if(!open){box(c,x+w/2-17,y+h*.43,34,40,GOLD);ellipse(c,x+w/2,y+h*.43+17,4,6,INK);}}
 function arrow(c,x,y,dir=1){line(c,x-dir*40,y,x+dir*8,y,'#f0d59f',4);path(c,[[x+dir*17,y],[x+dir*4,y-6],[x+dir*4,y+6]],RICE,INK,1);line(c,x-dir*27,y,x-dir*39,y-7,'#ca797a',4);line(c,x-dir*27,y,x-dir*39,y+7,'#ca797a',4);}
 // The target is the last giant biscuit in the shop. The return flight
 // ends at its centre, which stays pinned to the Blender camera plate.
 function theLastBiscuit(c,o,t,out){
  const art=globalThis.CKTournamentArt;
  if(art?.yard?.naturalWidth!==1600)return false;
  c.drawImage(art.yard,0,0,1000,560);
  const shaft=(x,y,angle,scale)=>({scenery:'bow_shaft',x,y,angle,scale,storyPose:true});
  const loose=8.25,clang=9.03,land=9.73;
  const impact=clamp((t-clang)/.43),jolt=Math.sin(impact*Math.PI)*(1-impact);
  const arrowIn=(i,age)=>shaft(500+i*21,198+Math.abs(i)*14,
   1.08+.36*i+.12*Math.sin(42*age)*Math.exp(-age*6),58);
  if(out){
   const short=o.phase==='consequence',u=short?t*1.5:t;
   const step=ease(u,.35,4.32),offer=ease(u,3.9,5.94),look=ease(u,6.65,8.11);
   const turn=ease(u,8.37,10.92);
   const resting=[];
   for(const i of [-1,0,1])resting.push(arrowIn(i,3));
   stageParts(c,resting);
   knight(c,o,783-126*step,422-48*step,'rice',{scale:2.22-.38*step,
    walk:step>0&&step<1?u*8:0,face:3.14+.78*step-1.32*turn,glance:.42*offer-.58*look,assist:look,
    contact:{x:594,y:262,weight:look*(1-turn)}});
   knight(c,o,190+154*step,458-62*step,'recruit',{scale:2.4-.39*step,
    walk:step>0&&step<1?u*8:0,face:.23-1.46*step+1.81*look-1.36*turn,
    glance:.29*offer-.34*turn,assist:offer*(1-look),contact:{x:396,y:307,weight:offer*(1-look)}});
   return true;
  }
  const walk=ease(t,.12,2.19),draw=ease(t,4.73,7.57),braced=ease(t,7.43,8.36)*(1-ease(t,9.6,10.56));
  const look=ease(t,9.47,11.14);
  if(t>=land)stageParts(c,[arrowIn(0,t-land)]);
  const archer={pull:t<loose?draw:0,empty:t>=loose,loose:t>=loose?loose:null};
  knight(c,o,791,446,'rice',{scale:2.41,face:2.65+.49*draw+.82*look,archer,glance:.31*look});
  knight(c,o,120+97*walk-18*jolt,461,'recruit',{scale:2.53,face:.45-.35*braced-1.31*look,
   walk:walk>0&&walk<1?t*8:0,guardLevel:braced,training:true,block:braced>.5,glance:-.16*draw-.26*look});
  if(t>=loose&&t<clang){
   const u=(t-loose)/(clang-loose);
   stageParts(c,[shaft(mix(666,296,u),368-11*4*u*(1-u)+2*u,-1.54+.09-.23*u,90)]);
  }else if(t>=clang&&t<land){
   const u=(t-clang)/(land-clang);
   // Rotate around the shaft centre so the tail clears the guard.
   // Anchoring both directions on the tip drove the tail into the visor.
   const angle=-1.68+2.45*ease(u,0,.21)+.31*ease(u,.21,1);
   const scale=90-32*u,half=.573*scale;
   const x=mix(347,470.7,u),y=mix(364.5,213.3,u)-13*4*u*(1-u);
   stageParts(c,[shaft(x+Math.sin(angle)*half,y-.974*Math.cos(angle)*half,angle,scale)]);
  }
  return true;
 }
 function archery(c,o,t,out){outdoors(c,t,'range');flag(c,760,203,'#8e724d','crown');box(c,627,355,132,72,'#79533b');for(let i=0;i<6;i++){ellipse(c,649+(i%3)*36,372+Math.floor(i/3)*30,16,14,'#d8ac6d',INK,2);for(let j=0;j<3;j++)ellipse(c,644+(i%3)*36+j*5,370+Math.floor(i/3)*30,1.5,2,'#886242');}for(const d of [-1,1])line(c,543,303,543+36*d,387,'#654132',9);
  if(!out)line(c,409,389,855,389,'#5a4037',10);line(c,835,285,835,438,'#5a4037',13);ellipse(c,543,295,38,38,'#c9a57c',INK);ellipse(c,543,295,24,24,'#a75a5b',INK);ellipse(c,543,295,10,10,GOLD,INK);knight(c,o,725,444,'rice',{scale:1.65,face:Math.PI});knight(c,o,300,453,'recruit',{block:true});}
 function toolCart(c,x,y){shadow(c,x,y+8,43);if(globalThis.CKTournamentArt?.prop(c,1,x,y-35,122,127,x/15.5))return;for(const a of [-30,30])ellipse(c,x+a,y+4,10,12,'#4d4140',INK);box(c,x-44,y-39,88,38,'#9b744f');box(c,x-36,y-62,32,23,'#d9b77c');box(c,x+6,y-74,27,35,'#73b4c5');line(c,x-12,y-42,x-2,y-100,RICE,7);line(c,x-25,y-91,x+13,y-96,RICE,7);}
 // The chained wheel is motionless. The last sign of movement is the
 // visitor following the flour prints along the safe northern walkway.
 function millApproach(c,t,o){
  const art=globalThis.CKTournamentArt,plate=art?.causeway;
  if(!plate?.naturalWidth)return false;
  const follow=ease(t,7,10.8),listen=ease(t,.3,2.7);
  c.save();
  if(!o.reducedMotion){
   const z=1+.114*ease(t,3.5,7.7)-.092*follow;
   c.translate(662*(1-z),244*(1-z));c.scale(z,z);
  }
  c.drawImage(plate,0,0,1000,560);
  // The tiny figure passes behind the party, never across the pits.
  if(t>5.25){
   const travel=ease(t,5.35,11.93),x=-56+1132*travel;
   shadow(c,x,338,29);
   art.visitor?.(c,x,338,87,{t,turn:1.27,walk:t*12,look:-.84});
  }
  const step=ease(t,.1,3.7);
  knight(c,o,mix(42,138,step),454,'recruit',{scale:2.08,face:.39-.87*listen+.55*follow,
   walk:step<1?t*6:0,glance:-.52*listen+.39*follow});
  knight(c,o,376,457,'stirling',{scale:2.3,face:2.72+1.31*listen-3.47*follow,
   glance:.39*Math.sin(t*1.6)-.16,ceremony:true});
  c.restore();return true;
 }
 function breadOnTheRail(c,t,o){
  const art=globalThis.CKTournamentArt;
  if(!art?.crossing?.naturalWidth)return false;
  c.drawImage(art.crossing,0,0,1000,560);
  if(!o.sharedBun){
   const move=ease(t,.5,5),turn=ease(t,5,6.63);
   knight(c,o,672+122*move,449,'stirling',{scale:2.67,face:.31+2.21*turn,walk:move>0&&move<1?t*7:0});
   knight(c,o,174+196*move,477,'recruit',{scale:3.12,face:.46,walk:move>0&&move<1?t*8:0,
    glance:.41*ease(t,8.4,9.65),ceremony:true,kneel:.28*ease(t,9.3,11.4)});
   return true;
  }
  // Cut back to the saucer with the recruit looking away. The bun changes
  // hands at the bottom of the crouch, before the visitor turns to leave.
  const arrive=ease(t,.22,2.93),bend=ease(t,2.94,4.16)*(1-ease(t,4.88,5.94));
  const take=t>=4.65,lookBack=ease(t,5.69,6.77),flee=ease(t,7.48,10.85);
  const x=204-324*flee-296*(1-arrive),y=464;
  const step=ease(t,.28,3.38),turn=ease(t,6.88,8.51);
  knight(c,o,786+95*step,427,'stirling',{scale:2.08,face:.42+2.17*lookBack,walk:step>0&&step<1?t*7:0,ceremony:true});
  knight(c,o,474+132*step,475,'recruit',{scale:2.67,face:.51+2.07*turn,glance:.27*lookBack-.32*turn,walk:step>0&&step<1?t*8:0,ceremony:true});
  const dish={scenery:take?'saucer':'plate',x:277,y:476,scale:39,storyPose:true};
  shadow(c,277,483,69);
  if(!stageParts(c,[dish])&&!take)pie(c,277,456,.85);
  shadow(c,x,y,72);
  const reach=ease(t,3.53,4.65)*(1-ease(t,4.65,5.83));
  const from=reach?{x:277,y:467,weight:reach}:null;
  const opts={t,turn:1.07-2.24*ease(t,7.11,7.96),walk:arrive<1||flee>0?t*9:0,
   look:.73*lookBack-.79*bend,crouch:bend,reach,load:take?'bun':'',takeFrom:from};
  art.visitor?.(c,x,y,223,opts);
  return true;
 }
 function bridgeScene(c,t,o,out){outdoors(c,t,'bridge');c.fillStyle=gradient(c,312,560,'#518d99','#315b68');c.fillRect(0,312,1000,248);
  for(let i=0;i<7;i++)line(c,(i*157+t*9)%1100-60,385+i%3*60,(i*157+t*9)%1100,385+i%3*60,'#9ed6d740',4);
  // Dry banks and three broad landings are distinct from the narrow water gaps.
  for(const [x,w] of [[0,225],[265,215],[520,215],[775,225]]){box(c,x,351,w,151,'#cf9158');for(let a=x+10;a<x+w;a+=40)line(c,a,354,a,498,'#854e40',2);}
  box(c,0,309,1000,37,'#bbaa85');box(c,0,508,1000,40,'#bbaa85');line(c,20,326,980,326,'#2ec4b6',4);line(c,20,528,980,528,'#2ec4b6',4);
  for(const x of [49,304,559,814,957])miniature(c,11,x,349,95);
  for(const x of [205,460,715]){path(c,[[x-18,420],[x,405],[x+18,420]],GOLD,INK,2);}
  const p=ease(t,out?0:5,out?5:10),x=out?mix(760,804,p):mix(95,185,p);knight(c,o,x,470,'recruit',{walk:p>0&&p<1?t*8:0,scale:1.6});knight(c,o,821,319,'stirling',{scale:1.35,block:true,face:Math.PI});toolCart(c,out?914:930,472);
 }
 // Cut from a live shot on the same dais into the saved spoon close-up.
 function atTheTable(c,t,escaping=false){
  const art=globalThis.CKTournamentArt;
  if(art?.dais?.naturalWidth!==1600||!art.visitor)return false;
  c.drawImage(art.dais,0,0,1000,560);
  const arrive=ease(t,0,1.48),reach=ease(t,1.31,2.42),leave=ease(t,.02,1.21);
  const x=escaping?mix(627,1132,leave):mix(890,624,arrive);
  const y=414-31*reach;
  shadow(c,412,489,132);
  shadow(c,x,440,112);
  if(!art.visitor(c,x,438,317,{t,turn:escaping?.92:-.74+.17*reach,load:escaping?'spoon':'',
   walk:escaping||arrive<1?10*t:0,look:-.47+.54*Math.cos(3*t),reach:escaping?0:reach,crouch:escaping?0:reach*.86}))return false;
  const stage=globalThis.CKChapterArt;
  if(!stage?.detail?.(c,[{scenery:'cushion',x:412,y:400,scale:153,color:'#a62144'}]))return false;
  if(!escaping){
   if(!stage.detail(c,[{scenery:'relic',x:414+32*reach,y,scale:163,angle:-.17*reach}]))return false;
  }
  return true;
 }
 // What Pip remembers. The camera stays with her instead of cutting
 // to a second fight after the player has already cleared the guards.
 function pantryChoice(c,t,o){
  pantry(c,t);
  const lay=ease(t,1.35,2.94),reach=ease(t,3,4.38);
  const escape=ease(t,3.48,6.67),open=ease(t,2.82,5.53);
  const step=ease(t,4.22,7.61),hug=ease(t,6.39,7.78);
  const turn=ease(t,9.43,10.58),answer=ease(t,13,14.33);
  const art=globalThis.CKTournamentArt;
  const x=mix(766,585,step),y=mix(411,479,step);
  const dx=mix(165,-147,escape);
  if(t<6.7){
   shadow(c,dx,428,54);
   if(!art?.visitor?.(c,dx,427,182,{t,walk:escape?t*10:0,turn:.66-1.93*ease(t,2.83,3.72),
    load:'spoon',look:.47*lay,crouch:.22*lay}))thief(c,dx,418,t,1.86,'spoon',.6);
  }
  if(t>8.2){
   const come=ease(t,8.2,10.24);
   knight(c,o,mix(-124,136,come),430,'stirling',{scale:2.49,walk:come<1?t*7:0,face:.41,
    glance:.3*ease(t,11,12)-.43*answer,ceremony:true});
  }
  const door=()=>{
   // The pivot is the outer hinge, not the centre of the panel.
   const swing=1.28*open;
   shadow(c,887-119*Math.cos(swing),421+27*open,137-75*open);
   return stageParts(c,[{scenery:'pantryDoor',x:889,y:244,scale:105,turn:swing,storyPose:true}]);
  };
  const pip=()=>knight(c,o,x,y,'cook',{cookName:'Pip',scale:1.94+.51*step,walk:step>0&&step<1?t*7.6:0,
   task:{turn:-.52-.58*step+.19*turn,cling:.17+.83*hug}});
  stageParts(c,[{scenery:'pantryFrame',x:889,y:244,scale:105,storyPose:true}]);
  if(t<4.26)pip();
  door();
  if(lay>.8)shadow(c,281,512,143*(lay-.8)*5,.105);
  const glance=.71*(1-ease(t,.2,1.52))-.28*reach+.97*turn-.81*answer;
  knight(c,o,417,468,'recruit',{scale:3.52,face:.54,kneel:.88*lay-.42*reach-.26*turn+.25*answer,
   glance,rescue:{lay,reach}});
  if(t>=4.26)pip();
 }
 // A second invitation mirrors the rescue. The same knight leaves the
 // weapon on the floor and slides out the seat that was refused at dinner.
 function seventhPlace(c,t,o){
  const art=globalThis.CKTournamentArt;
  if(!art?.bakehouse?.naturalWidth||!globalThis.CKArmour?.stage)return false;
  c.drawImage(supperRoom(art),0,0,1000,560);
  const lay=ease(t,9.05,9.92),reach=ease(t,9.95,10.54),slide=ease(t,10.32,11.31);
  const enter=o.sharedBun?ease(t,9.55,11.43):0;
  const walk=enter>0&&enter<1?t*7:0;
  const seat=591-84*slide;
  knight(c,o,142,430,'cook',{scale:2.48,cookName:'Mabel',task:{turn:.8}});
  shadow(c,seat,474,83);
  if(!stageParts(c,[{scenery:'seventhChair',x:seat,y:355,scale:77,color:'#9f3646',turn:-.42+.77*slide,storyPose:true}]))return false;
  if(lay>.8)shadow(c,244,500,123*(lay-.8)*5,.105);
  knight(c,o,360,461,'recruit',{scale:3.04,face:.47,kneel:.69*lay-.43*reach,
   glance:-.17*slide,rescue:{lay,reach}});
  if(o.sharedBun){
   const vx=986-292*enter;
   shadow(c,vx,492,71);
   if(!art.visitor?.(c,vx,486,207,{t,turn:-.93,walk,load:'bun',look:-.45*slide,crouch:.12*slide}))return false;
  }else{
   knight(c,o,800,470,'cook',{scale:2.14,cookName:'Pip',task:{turn:-.88+.91*ease(t,13,15)}});
  }
  return true;
 }
 // Follow the place setting from the royal table to the child under it.
 // Draw the visitor behind the cloth, with his mitts tracking the plate.
 function seventhGuest(c,t,o){
  const art=globalThis.CKTournamentArt;
  if(art?.dais?.naturalWidth!==1600||!art.visitor||!globalThis.CKArmour?.stage)return false;
  const order=ease(t,4.15,5.44),duck=ease(t,8.78,10.84),glance=ease(t,6.29,7.5);
  if(t<4){
   c.drawImage(art.dais,0,0,1000,560);
   knight(c,o,277,447,'recruit',{scale:3.65,face:.47+.48*ease(t,1.35,3.2),glance:.31});
   knight(c,o,759,394,'rice',{scale:2.57,face:2.35});
   shadow(c,500,500,128);
   return stageParts(c,[{scenery:'cushion',x:520,y:402,scale:149,color:'#a22445',storyPose:true},
    {scenery:'relic',x:520,y:402,scale:166,angle:-.08,storyPose:true}]);
  }
  const x=435,y=321,s=133;
  const frame=ease(t,5.7,7.12),hide=ease(t,8.18,10.52);
  const zoom=1+.24*frame;
  c.translate(659*(1-zoom),403*(1-zoom));c.scale(zoom,zoom);
  c.drawImage(art.dais,0,0,1000,560);
  const rush=ease(t,5.42,6.26),drop=ease(t,6.23,6.81),pull=ease(t,7.25,8.61);
  const px=623+82*rush-56*drop-52*pull-142*hide,py=208+29*rush+194*drop+6*pull;
  const set=scenery=>({scenery,x,y,scale:s,color:'#972542',storyPose:true});
  shadow(c,x,477,325,.6);
  if(t<11){
   knight(c,o,642-57*frame,249+170*frame,'rice',{scale:2.76,face:2.26-.72*order,attack:rush>0&&rush<1,riceKing:true});
   knight(c,o,248,261+168*frame,'pink',{scale:2.63,face:.42});
  }
  if(!stageParts(c,[set('trestle')]))return false;
  shadow(c,601,474,81);
  if(!art.visitor(c,449+164*ease(t,5.96,6.88)-148*hide,466,163,{t,turn:.67-.86*glance,look:.55-1.24*glance,
   crouch:1.24-.88*glance+.82*duck,reach:glance,takeFrom:{x:px,y:py+13,weight:ease(t,6.51,6.82)}}))return false;
  if(pull>.45)stagePlate(c,px,py,37);
  if(!stageParts(c,[set('damask')]))return false;
  for(const at of [174,252,330,408,485,554])stagePlate(c,at,207,29);
  if(pull<=.45)stagePlate(c,px,py,37);
  if(t>6.32)knight(c,o,1026-205*glance,486,'cook',{scale:2.72,cookName:'Pip',task:{turn:-1.13,cling:.33}});
  return true;
 }
 function opening(c,t,o,out){
  if(out){pantryChoice(c,t,o);return;}
  if(t<11){c.save();const ready=seventhGuest(c,t,o);c.restore();if(ready)return;}
  if(t>=11&&t<14&&atTheTable(c,(t-11)*.83))return;
  if(t>=14&&t<19&&atTheTable(c,(t-14)*.155,true))return;
  if(t>=19&&t<20&&atTheTable(c,t-19,true))return;
  if(t>=20&&globalThis.CKArmour?.stage){
   pantry(c,t);
   const burst=ease(t,20,21.9),lunge=ease(t,21.72,23.8);
   stageParts(c,[{scenery:'pantryFrame',x:889,y:244,scale:105,storyPose:true}]);
   knight(c,o,730,414,'cook',{cookName:'Pip',scale:2.14,task:{turn:-.91,cling:.6}});
   stageParts(c,[{scenery:'pantryDoor',x:889,y:244,scale:105,turn:.44+.49*burst-.34*lunge,storyPose:true}]);
   knight(c,o,121+132*burst,473,'rice',{scale:2.36,walk:t*9,face:.33,attack:true});
   knight(c,o,388+102*lunge,486,'recruit',{scale:2.84,block:true,walk:lunge?t*7:0,face:2.63-2.15*lunge});
   return;
  }
  if(t>=20){pantry(c,t);knight(c,o,mix(505,627,ease(t,20,22)),455,'recruit',{block:true,walk:t<22?t*8:0});for(let i=0;i<3;i++)knight(c,o,mix(431-i*112,850-i*72,ease(t,20+i*.6,24)),357+i*53,'cook',{scale:1.21,walk:t*9,cookName:['Mabel','Alf','Pip'][i]});knight(c,o,126,481,'rice',{face:0,attack:true});return;}
  hall(c,t,t>8);const fighting=t>8,rx=701+(fighting?Math.sin(t*5)*9:0),ry=359-7*ease(t,3,5);knight(c,o,288+(fighting?Math.sin(t*5+2)*18:0),360,'king',{scale:1.6,color:GOLD,attack:fighting,face:0});knight(c,o,rx,ry,'king',{scale:1.75,riceKing:true,face:Math.PI,attack:fighting});knight(c,o,501,345,'pink',{scale:1.48,face:Math.PI/2});const stolen=t>=15;banquetTable(c,t,!stolen);if(t>=5.7&&t<7.2){const p=ease(t,5.7,7.2);pie(c,mix(229,rx,p),mix(279,ry-96,p)-Math.sin(p*Math.PI)*115,.83,p*5);}if(t>=7.2&&t<7.9)burst(c,rx,ry-102,clamp((t-7.2)/.7));if(fighting){knight(c,o,124+Math.sin(t*3)*17,451,'rice',{attack:true,face:0,walk:t*8});knight(c,o,351+Math.sin(t*3+2)*16,458,'recruit',{attack:true,face:Math.PI,walk:t*8});if(t<12){pie(c,440+Math.sin(t*2)*110,178+Math.cos(t*2)*55,.6,t);}}if(t>11){const x=t<15?mix(867,539,ease(t,11,15)):mix(539,1040,ease(t,15,20));const carrying=thief(c,x,438,t,1.1,stolen?'spoon':'',stolen?.82:-.82);if(stolen&&!carrying)spoon(c,x+31,400,.65,.86);else if(!stolen&&t>14)line(c,x-6,410,520,345,'#55434b',8);}if(t<5)spark(c,527,319,6+Math.sin(t*3)*3,GOLD);
 }
 // From the bakery to the cooling channel. The cook at the station
 // the recruit chose keeps the evidence even if that station fell.
 function theLastOven(c,t,o,out){
  const art=globalThis.CKTournamentArt;
  if(!globalThis.CKArmour?.stage||art?.bakehouse?.naturalWidth!==1600||art?.crossing?.naturalWidth!==1600)return false;
  const baker=(who,x,y,scale,turn,dish='',show=0,walk=0)=>knight(c,o,x,y,'cook',{cookName:who,scale,walk,task:{turn,dish,show}});
  if(!out){
   if(t<4){
    c.drawImage(art.bakehouse,0,0,1000,560);
    const move=ease(t,0,3.7),x=909-224*move;
    shadow(c,x,441,198);
    knight(c,o,x+218,447,'rice',{scale:2.48,face:2.97,walk:move<1?t*8:0});
    if(!stageParts(c,[{scenery:'kettle',x,y:322,scale:114,turn:.29,spin:-2*move,storyPose:true}]))return false;
    knight(c,o,405-33*move,439,'recruit',{scale:2.69,face:.24,block:move>.29,glance:-.14});
    baker('Mabel',178,479,3.41,.77-.61*move);
   }else if(t<8){
    pantry(c,t);
    const advance=ease(t,4.03,6.23),x=811-162*advance;
    shadow(c,291,483,176);
    if(!stageParts(c,[{scenery:'dray',x:292,y:363,scale:113,turn:-.27,spin:0,storyPose:true}]))return false;
    baker('Alf',x,469,3.93,-.96+.74*advance,'sack',0,advance<1?t*7:0);
   }else{
    c.drawImage(art.bakehouse,0,0,1000,560);
    const arrive=ease(t,8.12,10.76),x=944-273*arrive;
    shadow(c,x,464,92);
    if(!stageParts(c,[{scenery:'seventhChair',x:521,y:366,scale:65,turn:.52,storyPose:true,color:'#b63b47'}]))return false;
    baker('Pip',305,450,3.81,.81-.33*arrive,'orders');
    if(!art.visitor?.(c,x,468,220,{t,walk:arrive<1?t*7:0,turn:-1.06+.33*arrive,look:-.57,crouch:.39-.26*arrive}))return false;
   }
   return true;
  }
  const reader=o.supper?.speaker==='Pip'?'Pip':'Alf',raise=ease(t,.65,2.64);
  if(t<3){
   pantry(c,t);
   const slide=ease(t,0,1.53);
   knight(c,o,231+72*slide,451,'recruit',{scale:3.44,face:.29,walk:slide<1?t*6:0,glance:.13*raise});
   baker(reader,694,455,4.11,-.91+.84*raise,'dispatch',raise);
   return true;
  }
  if(t<7){
   pantry(c,t);
   const show=ease(t,3,4.08),turn=ease(t,4.51,6.97);
   const x=512-26*show+23*turn;
   c.fillStyle='rgba(37,17,27,.43)';c.fillRect(0,0,1000,560);
   shadow(c,x,512,336,.45);
   return stageParts(c,[{scenery:'dispatch',x,y:257+36*(1-show),scale:126+34*show,
     turn:-.39+.28*show+.23*turn,angle:-.083+.119*show-.076*turn,storyPose:true}]);
  }
  c.drawImage(art.crossing,0,0,1000,560);
  const wait=ease(t,7.33,9.61),turn=ease(t,8.78,9.93);
  // Cross-cut to the man guarding the service lane. His striped tray
  // is visible before the player sees him lift it as a shield.
  knight(c,o,828,392,'rice',{scale:2.08,face:2.85,block:true});
  knight(c,o,291-167*wait,396,'rice',{scale:2.04,face:2.71,walk:wait<1?t*7:0});
  knight(c,o,521,473,'rice',{scale:3.87,face:2.36-.94*turn,glance:-.22+.29*wait,
   guardName:'Bran',guardLevel:.21+.44*turn,block:turn>.5});
  return true;
 }
 function supplyScene(c,t,o,out){
  if(theLastOven(c,t,o,out))return;
  bakery(c,t);
  const stations=[{x:255,color:PINK,role:'Mabel'},{x:443,color:GOLD,role:'Alf'},{x:625,color:'#2ec4b6',role:'Pip'}];
  for(const s of stations)knight(c,o,s.x-15,out?407:419,'cook',{scale:1.2,color:s.color,cookName:s.role});
  const counters=stations.map(s=>({scenery:'counter',x:s.x,y:439,scale:33,color:s.color}));
  for(const s of stations)shadow(c,s.x,480,62);
  if(!stageParts(c,counters))for(const s of stations)box(c,s.x-49,414,98,14,'#876048');
  for(const s of stations)pudding(c,s.x,411,s.color,.73);
  if(!globalThis.CKChapterArt?.detail?.(c,[{scenery:'sack',x:406,y:404,scale:38},{scenery:'pail',x:586,y:403,scale:42}])){
   box(c,407,402,29,20,'#e0c99d');box(c,596,399,22,25,'#68a8bc');
  }
  // The skin-choked outlet sits in the service lane beside the known bakery.
  if(!globalThis.CKChapterArt?.detail?.(c,[{scenery:'grating',x:780,y:457,scale:67}])){
   box(c,675,447,209,24,'#6b8588');line(c,694,460,864,460,'#9ed6d7',7);
  }
  membrane(c,740,459,68,29,t);
  knight(c,o,out?575:137,509,'recruit',{scale:1.3,face:out?0:-.7});
 }
 function stripedShield(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);if(globalThis.CKTournamentArt?.prop(c,3,0,0,54,74)){c.restore();return;}ellipse(c,0,0,22,31,'#9bafb9',INK,3);line(c,-14,15,14,-15,CREAM,7);c.restore();}
 function scraps(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);box(c,-30,-12,60,24,'#99744e');for(let i=0;i<5;i++){ellipse(c,-19+i*10,-14-i%2*5,8,5,'#e8bd71',INK,1);line(c,-23+i*10,-15-i%2*5,-17+i*10,-15-i%2*5,'#9b683e',1);}c.restore();}
 function hoist(c,x,y,right){
  // Tie the rolling bowl to the winch and show the track under its wheels.
  const end=x+right;
  line(c,x-100,y+80,end,y+80,INK,18);
  line(c,x-100,y+78,end,y+78,'#b58250',11);
  for(const post of [x-86,end-12]){
   line(c,post,y+86,post,358,'#513342',14);line(c,post,y+87,post,355,'#b58250',7);
  }
  if(!globalThis.CKTournamentArt?.prop(c,0,x,y+18,177,174)){
   ellipse(c,x,y,77,20,'#d5dcda',INK);path(c,[[x-77,y],[x-57,y+43],[x+57,y+43],[x+77,y]],'#8a99a8');
   for(const a of [-42,42])ellipse(c,x+a,y+61,16,16,'#664738',INK);
  }
 }
 function bowlWinch(c,x,y){if(stageParts(c,[{scenery:'winch',x,y:y-56,scale:36,turn:-.24}]))return;box(c,x-55,y-12,110,21,'#7c6048');for(const dx of [-38,38])box(c,x+dx-6,y-93,12,84,'#997d54');line(c,x-47,y-65,x+47,y-65,'#6e7279',12);for(let i=0;i<6;i++)line(c,x-17+i*6,y-78,x-17+i*6,y-50,'#e4c483',4);line(c,x+52,y-90,x+52,y-37,'#c4d0cf',7);line(c,x+42,y-90,x+64,y-90,'#c4d0cf',7);line(c,x-1,y-65,x-1,y-145,'#e4c483',4);}
 // One physical set connects the tool escort, the knock, and the rescue.
 // No drawn sound rings. The bars move on Steve's three taps.
 function storeroom(c,t,o,cart,knock){
  const art=globalThis.CKTournamentArt;
  if(art?.shed?.naturalWidth!==1600)return false;
  const approach=ease(t,.17,3.56),answer=ease(t,4.38,6.05),turn=ease(t,7.67,9.72);
  c.save();
  if(!o.reducedMotion){
   const push=cart?.083*ease(t,2.7,5.41):knock?.164*ease(t,1.53,5.22):.178*(1-ease(t,6.4,10.76));
   c.translate((cart?402:605)*-push,-306*push);c.scale(1+push,1+push);
  }
  c.drawImage(art.shed,0,0,1000,560);
  if(cart){
   const x=202+196*approach,step=approach>0&&approach<1?t*7:0;
   knight(c,o,430+82*approach,371,'stirling',{scale:1.89,face:.59+2.12*answer-2.91*turn,
    walk:step,guardLevel:.82*(1-turn),glance:-.45*turn});
   knight(c,o,726-33*approach,399,'rice',{scale:2.17,face:2.67,walk:step*.44,block:true,guardLevel:.15+.85*approach});
   shadow(c,x,471,115);
   stageParts(c,[{scenery:'dray',x,y:401,scale:64,turn:-.21,spin:approach*6.4,storyPose:true}]);
   knight(c,o,x-149,479,'recruit',{scale:2.38,face:.15-.44*answer,walk:step,glance:-.24*answer,assist:.84*(1-turn),
    contact:{x:x-87,y:418,weight:1-turn}});
  }else{
   const strike=when=>{const u=clamp((t-when)/.38);return Math.sin(Math.PI*u)**2;};
   const peck=knock?strike(1.03)+strike(1.52)+strike(2.19)+strike(4.41)+strike(4.86)+strike(5.37):
    strike(3.85)+strike(4.39)+strike(11.41);
   const crow=knock?ease(t,5.25,5.6)*(1-ease(t,6.5,7.4)):ease(t,5,5.31)*(1-ease(t,7.25,8.5));
   const wing=crow*(.52+.48*Math.cos(t*19));
   const x=717,y=295,scale=99;
   shadow(c,x,y+133,188);
   const part=(scenery,extra={})=>({scenery,x,y,scale,storyPose:true,...extra});
   stageParts(c,[part('coopBack')]);
   const face=2.33+.55*approach-1.5*crow+.1*Math.sin(t*2);
   if(o.drawSteve)o.drawSteve(c,x+18-12*peck,y+73,t,1.4,false,{face,peck,flutter:wing});
   else chicken(c,o,x+18,y+73,t,1.4);
   const egg={scenery:'yolkKey',x:608,y:377,scale:39,storyPose:true,turn:t*.63};
   stageParts(c,[egg,part('coopFront',{angle:.021*peck,x:x-4*peck})]);
   const walk=knock?approach:ease(t,.3,3.46);
   const moving=walk>0&&walk<1?t*7:0;
   knight(c,o,136+102*walk,416,'stirling',{scale:1.91,face:.22-.31*answer-.3*turn,walk:moving,glance:-.22*crow});
   knight(c,o,296+123*walk-22*crow,473,'recruit',{scale:2.57,face:-.43+(knock?.57:2.97)*turn,
    kneel:.74*walk*(1-crow)*(1-turn),walk:moving,glance:.39*peck-.3*crow,ceremony:true});
  }
  c.restore();return true;
 }
 function steveScene(c,t,o,out){
  if(!out&&storeroom(c,t,o,false,false))return;
  if(out&&globalThis.CKTournamentArt?.locks?.naturalWidth===1600&&millFloor(c,t,0)){
   basin(c,t,false);
   const p=ease(t,0,6.6),x=mix(103,529,p);
   knight(c,o,886,454,'marshal',{scale:1.87,face:2.48-.42*ease(t,7.5,10.5)});
   mechanism(c,746,427,0);
   for(const [x,y,size,turn] of [[623,470,21,.8],[647,477,14,-.5],[668,470,12,.4],[699,484,17,-1],[726,479,11,1.2]]){
    shadow(c,x,y+3,size*.48);
    globalThis.CKTournamentArt?.piece?.(c,7,x,y,size,turn);
   }
   shadow(c,672,469,46);
   stageParts(c,[{scenery:'tray',x:672,y:426,scale:88,angle:-.35,turn:.2,storyPose:true}]);
   const live=!!globalThis.CKTournamentArt?.liveRider?.();
   if(!live)chicken(c,o,x,479,t,.8,p<1);
   knight(c,o,x,live?478:417,'recruit',{scale:live?1.61:1.08,rideSteve:live,face:.13-.35*ease(t,5.62,7.4),walk:p<1?t*8:0,glance:.37*ease(t,6.21,8.35)});
   return;
  }
  outdoors(c,t,'bridge');floor(c,'#bc956d',350);miniature(c,7,64,389,117);pennants(c,2,55,441,t,true);box(c,0,315,1000,28,'#66868b');line(c,15,330,985,330,'#9ed6d7',6);
  if(!out){
   box(c,506,161,345,250,'#77583e');path(c,[[481,171],[678,67],[879,171]],'#51434a');door(c,550,206,256,202,true);chicken(c,o,672,425,t,1.1);cage(c,528,184,282,255);
   scraps(c,420,493,1.1);for(let i=0;i<5;i++)ellipse(c,455+i*90,510-i%2*14,5,3,'#e8bd71',INK,1);
   knight(c,o,280,495,'recruit',{face:-.6});knight(c,o,119,452,'stirling',{scale:1.5});ellipse(c,478,443,12,17,GOLD,INK);spark(c,474,427,6+Math.sin(t*3)*3);
  }else{
   for(const x of [180,430,680]){line(c,x,445,x,505,GOLD,7);line(c,x+90,445,x+90,505,GOLD,7);line(c,x,445,x+90,445,GOLD,5);}
   const p=ease(t,0,8),x=mix(105,780,p);chicken(c,o,x,485,t,.8,p<1);knight(c,o,x-8,423-(p<1?6*Math.sin(t*11.2)**2:0),'recruit',{scale:1.08,walk:p<1?t*8:0});
   scraps(c,855,512,.9);bowlWinch(c,875,421);line(c,875,276,711,254,'#e4c483',4);
   // Steve reaches the mechanism; the bowl remains on its approach to home.
   hoist(c,650,212,114);
   knight(c,o,917,422,'marshal',{scale:1.55,face:Math.PI});for(let i=0;i<8;i++)ellipse(c,95+i*97,530-i%2*10,5,3,'#e8bd71',INK,1);
  }
 }
 function sluiceScene(c,t,o){
  if(liftScene(c,t,o))return;
  outdoors(c,t,'locks');floor(c,'#96747c',350);box(c,565,237,130,68,'#718789');box(c,620,300,300,24,'#718789');membrane(c,742,310,25,35,t);
  bowlWinch(c,710,475);hoist(c,855,198,110);line(c,709,330,807,245,GOLD,4);membrane(c,688,376,45,48,t);
  knight(c,o,500,482,'recruit',{scale:1.5});knight(c,o,318,328,'stirling',{scale:1.25,block:true,face:Math.PI});if(!knight(c,o,870,466,'rice',{scale:1.3,face:2.32,guardName:'Bran'}))stripedShield(c,843,433,.8);knight(c,o,926,351,'marshal',{scale:1.5});
  toolCart(c,280,485);for(let i=0;i<3;i++)knight(c,o,90+i*66,487,'cook',{scale:.9,color:[PINK,GOLD,'#2ec4b6'][i],cookName:['Mabel','Alf','Pip'][i]});
 }
 // These scenes belong to the final witness the player spoke with in the yard.
 function witnessEnding(c,t,o){
  const art=globalThis.CKTournamentArt;
  if(o.vow==='bridge'&&art?.crossing?.naturalWidth){
   c.drawImage(art.crossing,0,0,1000,560);
   const path=ease(t,11.54,16.4),stride=t<16.18?t*7:0;
   const hero=mix(459,751,path),child=hero-197;
   knight(c,o,115,433,'rice',{guardName:'Bran',scale:1.97,face:.6,glance:-.23*path});
   knight(c,o,hero,457,'recruit',{walk:stride,scale:2.79,ceremony:true,face:.63+1.93*ease(t,14.5,16.28),glance:.16});
   knight(c,o,child,487,'rice',{guardName:'Bran',boy:true,serve:1,rolls:2,scale:1.66,walk:stride*1.36,face:.44});
   return true;
  }
  if((o.vow==='tray'||!o.vow)&&art?.bakehouse?.naturalWidth){
   c.drawImage(supperRoom(art),0,0,1000,560);
   const bend=ease(t,11.55,12.74)*(1-ease(t,14,15.42));
   knight(c,o,163,420,'stirling',{face:.61,scale:1.92});
   knight(c,o,869,421,'cook',{scale:1.66,cookName:'Alf',color:GOLD});
   knight(c,o,404,462,'recruit',{scale:2.79,face:.67,ceremony:true,kneel:bend,glance:.06*bend});
   knight(c,o,699,468,'cook',{scale:2.60,cookName:'Mabel',color:PINK});
   knight(c,o,mix(790,580,ease(t,11.5,13.61)),497,'cook',{scale:1.6,cookName:'Pip',
    walk:t<13.6?t*7:0,color:'#2ec4b6'});
   return true;
  }
  return false;
 }
 const supperRoom=art=>art?.nightShift?.naturalWidth?art.nightShift:art.bakehouse;
 function tomorrow(c,t,o){
  const art=globalThis.CKTournamentArt;
  if(!art?.nightShift?.naturalWidth||!art?.supperTable?.naturalWidth||!art.visitor)return false;
  const turn=ease(t,.3,1.68),answer=ease(t,2.53,3.57),offer=ease(t,3.54,5.02);
  c.drawImage(art.nightShift,0,0,1000,560);
  knight(c,o,217,416,'recruit',{scale:3.78,ceremony:true,face:.55,glance:-.26*answer});
  knight(c,o,787,398,'cook',{scale:3.39,cookName:'Pip',color:'#2ec4b6',task:{turn:-.91+.39*answer}});
  const x=500+36*offer;
  art.visitor(c,x,454,383,{t,turn:-.18+.57*turn+.21*offer,look:.71*turn-.33*offer,load:'bun',
   crouch:.42-.36*turn+.13*offer,reach:.36*offer,takeFrom:{x:661,y:350,weight:offer}});
  c.drawImage(art.supperTable,0,24,1000,560);
  return true;
 }
 // The invitation belongs to this visit only. Both hands share a point
 // at the cut so a seek or a held frame never duplicates the keys.
 function flourStore(c,t,o){
  const art=globalThis.CKTournamentArt;
  if(art?.bakehouse?.naturalWidth)c.drawImage(supperRoom(art),0,0,1000,560);else bakery(c,t,true);
  const give=ease(t,.45,3.2),accept=ease(t,3,5.16),withdraw=ease(t,5.48,7.34);
  const regret=ease(t,5.85,7.04)*(1-ease(t,8.72,10.35));
  const child=ease(t,10.77,13.49),turn=ease(t,11.22,12.96);
  const gaze=ease(t,2.42,3.67)*(1-ease(t,6.53,7.7));
  const link={x:501+63*(1-give)-75*withdraw,y:337-32*give+28*withdraw,
   swing:.23*Math.sin(5*t)*(give*(1-accept)+withdraw*(1-withdraw))};
  const taken=t>=5.3;
  knight(c,o,666-24*give*(1-withdraw),454,'marshal',{scale:3.74,face:2.31-.28*turn,ceremony:true,
   keyGrip:{...link,weight:1-withdraw},storeKeys:!taken,glance:-.31*give+.23*regret,kneel:.52*regret+.61*turn});
  knight(c,o,345+19*accept*(1-withdraw),457,'recruit',{scale:3.74,face:.74+.19*turn,ceremony:false,
   keyGrip:{...link,weight:accept},storeKeys:taken,glance:.28*gaze-.26*turn,kneel:.23*accept});
  if(t>=10.77)knight(c,o,mix(1083,544,child),514,'rice',{guardName:'Bran',boy:true,scale:2.04,
   face:2.84-2.25*ease(t,12.86,13.84),walk:child<1?child*23:0,serve:1,rolls:1,offer:ease(t,13.14,14.7)});
 }
 function homecomingScene(c,t,o){
  if(t>=29.5&&tomorrow(c,t-29.5,o))return;
  if(t<3&&o.supper){
   const art=globalThis.CKTournamentArt,alf=o.supper.speaker==='Alf';
   if(art?.bakehouse?.naturalWidth)c.drawImage(supperRoom(art),0,0,1000,560);else bakery(c,t,true);
   const step=ease(t,.05,1.45);
   knight(c,o,310,470,'recruit',{scale:3.38,face:.55,ceremony:true,kneel:.24*ease(t,1.3,2.4)});
   knight(c,o,747-98*step,434+35*step,'cook',{scale:3.4,cookName:o.supper.speaker,task:{dish:o.supper.dish,turn:-.64+.21*step},color:alf?GOLD:'#2ec4b6',walk:step*Math.PI*4});
   return;
  }
  // The reveal belongs to every path. The witness still chooses the dedication.
  const art=globalThis.CKTournamentArt;
  if(t>=8&&t<11&&art?.place?.naturalWidth){
   const z=o.reducedMotion?1.16:1.02+.24*ease(t,8,11);
   c.drawImage(art.place,500*(1-z),342*(1-z),1000*z,562.5*z);
   return;
  }
  if(t>=11&&t<17&&art?.bakehouse?.naturalWidth){
   c.drawImage(supperRoom(art),0,0,1000,560);
   const step=ease(t,11.35,14.15),turn=ease(t,13.13,14.82);
   knight(c,o,247,452,'recruit',{scale:2.94,ceremony:true,face:.7,glance:-.32*step,kneel:.4*step});
   knight(c,o,810-150*step,426+28*step,'cook',{scale:3.43,cookName:'Mabel',color:PINK,walk:step>0&&step<1?t*6:0,task:{turn:-.68+.39*step}});
   knight(c,o,487,494,'cook',{scale:2.18,cookName:'Pip',color:'#2ec4b6',task:{turn:-.7+1.82*turn}});
   return;
  }
  // Time within the visit. The changed route neither shortens the guest's
  // film nor changes the speed of the walk across the bridge.
  if(t>=17)t=Math.min(16.5,t-8);
  else if(t>=3)t=3+(t-3)*1.16;
  if(t>=11.5&&witnessEnding(c,t,o))return;
  if(t>=9&&o.vow==='spoon'&&seventhPlace(c,t,o))return;
  if(t>=9&&art?.nightShift?.naturalWidth){
   c.drawImage(art.nightShift,0,0,1000,560);
   const lead=ease(t,9,11.5);
   knight(c,o,265,451,'recruit',{scale:3.29,face:.63,ceremony:true,glance:.3*lead});
   knight(c,o,760-102*lead,427+24*lead,o.vow==='tray'?'stirling':'rice',{scale:2.92,face:2.59,walk:lead<1?t*7:0,guardName:o.vow==='tray'?undefined:'Bran',serve:1,rolls:o.vow==='tray'?0:3,offer:lead});
   return;
  }
  bakery(c,t,true);
  // The seventh setting is reserved for the visitor at the door.
  const approach=ease(t,5.4,8.9),leaving=ease(t,11.5,14);
  const bx=mix(157,381,approach)-leaving*135,by=421+approach*57;
  const vow=o.vow==='bridge',salute=o.vow==='tray'?11.72:9.47;
  const kneel=vow?0:ease(t,salute,salute+.86)*(1-ease(t,salute+2.24,salute+3.06));
  knight(c,o,262,390,'recruit',{scale:1.43,face:.49,kneel,glance:vow?.16:0});
  knight(c,o,536,464,'cook',{scale:1.44,color:PINK,cookName:'Mabel'});
  knight(c,o,676,440,'cook',{scale:1.07,color:GOLD,cookName:'Alf'});
  knight(c,o,796,461,'cook',{scale:1.1,color:'#2ec4b6',cookName:'Pip'});
  knight(c,o,92,480,'stirling',{scale:1.22,face:0});
  const liveBran=knight(c,o,bx,by,'rice',{scale:1.28,face:leaving?Math.PI:.58,guardName:'Bran',serve:ease(t,7.9,9.15),
    walk:approach>0&&approach<1||leaving>0?t*8:0});
  chicken(c,o,912,482,t,.49);scraps(c,949,477,.48);
  if(t>=3&&t<6){
   membrane(c,651,506,115,31,t,true);
   for(let i=0;i<7;i++)ellipse(c,778+i*22,504+Math.sin(i*8)*8,5,3,'#eac180',INK,1);
  }
  if(t>=9){
   // A seventh place for the guest the king sent away.
   const arrive=ease(t,9,10.7);
   stagePlate(c,mix(540,835,arrive),mix(420,499,arrive)-45*Math.sin(arrive*Math.PI),31);
   if(t>9){
    const arrive=ease(t,9.04,11.08),x=1029-134*arrive;
    shadow(c,x,411,36);
    if(!globalThis.CKTournamentArt?.visitor?.(c,x,415,114,{t,turn:-.78,walk:arrive<1?t*9:0,look:-.32,load:o.sharedBun?'bun':''}))
     thief(c,x,394,t,.74);
   }
  }
  // The same striped shield seen at the crossing is Mabel's missing tray.
  if(liveBran)return;
  const turn=ease(t,7.9,9.15),tx=bx+mix(-25,54,turn)-108*leaving,ty=by-41;
  c.save();c.translate(tx,ty);c.rotate(turn*Math.PI/2);c.scale(1-.62*turn,1+.26*turn);
  stripedShield(c,0,0,1.17);c.restore();
  for(let i=0;i<3;i++){
   const pass=ease(t,9+i*.58,10.2+i*.58);
   if(!pass)continue;
   const x=mix(525,tx+(i-1)*25,pass),y=mix(423,ty-12,pass)-Math.sin(pass*Math.PI)*46;
   ellipse(c,x,y,15,11,'#d58940',INK,2);line(c,x-6,y-2,x-2,y-8,CREAM,3);line(c,x+2,y-2,x+6,y-8,CREAM,3);
  }
 }
 function crossingScene(c,t,o,out){
  const art=globalThis.CKTournamentArt;
  if(art?.crossing?.naturalWidth===1600)c.drawImage(art.crossing,0,0,1000,560);
  else outdoors(c,t,'fortress');
  const arrival=ease(t,.35,3.3),offer=ease(t,4,5.55),accept=ease(t,7.8,9.5);
  const depart=out?ease(t,8.2,11.65):0;
  const x=out?355+depart*108:mix(201,335,arrival),gx=650+depart*190;
  const turn=out?ease(t,7.6,8.45):0;
  const look=out?-.15+.27*turn:-.17+.29*offer-.29*accept;
  const guardLevel=out?.08:1-.26*offer-.65*accept;
  const step=out?depart:arrival;
  knight(c,o,x,470,'recruit',{scale:2.62,walk:step>0&&step<1?t*7:0,
   face:out?.39-.27*depart:.24+.43*arrival,glance:-.1+.18*offer});
  const live=knight(c,o,gx,467,'rice',{scale:3.2,face:2.13-.27*offer-1.82*turn,
   guardLevel,glance:look,block:guardLevel>.55,walk:depart>0&&depart<1?t*6:0,guardName:'Bran'});
  if(!live)stripedShield(c,gx-46,416,1.31);
 }
 function renderEncounter(c,id,t,o,out){
  if(id==='banquet'){opening(c,t,o,out);return;}
  if(id==='bridge'){
   if(!(out?breadOnTheRail(c,t,o):millApproach(c,t,o)))bridgeScene(c,t,o,out);
   return;
  }
  if(id==='puddings'){supplyScene(c,t,o,out);return;}
  if(id==='guard'){crossingScene(c,t,o,out);return;}
  if(id==='biscuit'){if(theLastBiscuit(c,o,t,out))return;archery(c,o,t,out);if(out){for(let i=0;i<3;i++)arrow(c,663+i*27,427+i*7,1);line(c,407,389,407+280*(1-ease(t,0,4)),389-140*ease(t,0,4),'#825c40',12);spark(c,349,381,10);}else if(t>4){const p=((t-4)%4)/4;const x=p<.5?mix(692,338,p*2):mix(338,686,(p-.5)*2);arrow(c,x,392,p<.5?-1:1);burst(c,337,392,clamp((p-.48)*10),'#d5f6f0');}return;}
  if(id==='stirling'){if(storeroom(c,t,o,!out,out))return;outdoors(c,t,'cart');box(c,680,313,64,166,'#706d61');box(c,694,333,36,105,out?'#383d42':'#b8a068');if(!out)line(c,698,428,727,340,CREAM,7);
   line(c,70,349,450,349,'#df8b72',5);knight(c,o,400,355,'stirling',{scale:1.55,face:Math.PI,block:true});knight(c,o,mix(95,310,ease(t%4,0,3)),353,'rice',{scale:1.2,face:0});
   const p=ease(t,0,6);toolCart(c,out?807:mix(330,501,p),477);knight(c,o,out?899:mix(219,388,p),473,'recruit',{walk:!out&&p<1?t*8:0,face:0});if(!out)knight(c,o,639,464,'rice',{scale:1.5,block:true,face:Math.PI});else{line(c,766,519,951,519,'#2ec4b6',5);for(let i=0;i<3;i++){c.beginPath();c.arc(932,221,25+i*15,-.9,.9);c.strokeStyle='#f6dfa1';c.lineWidth=4;c.stroke();}}return;}
  if(id==='steve'){steveScene(c,t,o,out);return;}
  if(id==='rind'){
   if(locksEncounter(c,t,o,out))return;
   outdoors(c,t,'locks');floor(c,'#96747c',350);bowlWinch(c,835,386);line(c,835,241,835,222,'#e4c483',4);if(!out){hoist(c,835,192,107);}
   if(out){
    const p=ease(t,1,5),gx=mix(484,551,p),gy=mix(467,500,p),rx=mix(739,795,ease(t,5,9));
    box(c,505,242,180,62,'#718789');line(c,540,270,805,270,'#9ed6d7',13);const bx=mix(835,595,ease(t,0,5)),by=mix(192,269,ease(t,0,5));hoist(c,bx,by,936-bx);line(c,835,240,bx+40,by+50,GOLD,4);
    knight(c,o,rx,477+Math.sin(t*2),'marshal',{scale:2.25,face:Math.PI,block:false,walk:t>5&&t<9?t*5:0});
    if(!knight(c,o,gx,gy,'rice',{scale:1.4,face:1.1,walk:t<5?t*6:0,guardName:'Bran'}))stripedShield(c,gx-28,gy-35,.8);knight(c,o,306,479,'recruit',{face:0});membrane(c,529,473,80,31,t,true);
   }else{
    knight(c,o,287,472,'recruit',{block:t>11,face:0});knight(c,o,704,475,'marshal',{scale:2.5,face:Math.PI,raise:ease(t,10,13)});if(!knight(c,o,859,443,'rice',{scale:1.3,block:false,face:2.37,guardName:'Bran'}))stripedShield(c,832,410,.8);membrane(c,859,425,48,72,t);
    if(t>11)ellipse(c,466,485,83,20,'rgba(230,105,78,.15)','#db9169',3);
   }return;
  }

 }
 // All four five-second close-ups use the battle cast. Seeking computes
 // a pose directly so neither playback order nor a prior shot can leak in.
 function insert(c,kind,t){
  const {PI}=Math;
  const art=globalThis.CKTournamentArt,rig=globalThis.CKArmour;
  if(!rig?.liveRig?.()||!art?.drawKnight)return false;
  const plate={theft:art.dais,halfway:art.winter,return:art.doorstep,supper:art.nightShift}[kind];
  if(!plate?.complete||!plate.naturalWidth)return false;
  if(kind==='supper'&&!(art.supperTable?.complete&&art.supperTable.naturalWidth))return false;
  const actor=(x,y,h,opts)=>{
   shadow(c,x,y,h*.34);
   return rig.visitor(c,x,y,h,{...opts,t});
  };
  const baker=(name,x,y,h,stride,task)=>{
   shadow(c,x,y,h*.29);
   return rig.cook(c,name,x,y,h,stride,t,task);
  };
  c.save();
  try{
   c.beginPath();c.rect(0,0,1000,560);c.clip();
   const push=ease(t,0,3.9)*(1-ease(t,4.03,5));
   const z=1+push*(kind==='supper'?.047:.077);
   c.translate(500*(1-z),319*(1-z));c.scale(z,z);
   c.drawImage(plate,0,0,1000,560);
   if(kind==='theft'){
    const lift=ease(t,.61,2.33),listen=ease(t,2.14,2.88),turn=ease(t,3.44,4.84);
    const x=627+53*lift-52*turn,y=438;
    shadow(c,412,489,132);
    if(!rig.stage(c,[{scenery:'cushion',x:412,y:400,scale:153,color:'#a62144',storyPose:true}]))return false;
    const look=-.39+.95*listen-.41*turn;
    return actor(x,y,317,{turn:-.57+.29*lift+1.2*turn,load:'spoon',reach:1-.81*lift-.19*turn,
     crouch:.86*(1-lift)+.14*Math.sin(PI*turn),look,walk:turn*PI*2,
     spoonFrom:{x:458,y:378,weight:1-lift}});
   }
   if(kind==='halfway'){
    const step=ease(t,.12,1.98),offer=ease(t,.65,2.53),receive=ease(t,2.13,3.28),part=ease(t,3.39,4.91);
    // Mabel brings the bread. Keep the same roll on screen from her
    // first step to Bran carrying it back across the bridge.
    const x=682-59*step+88*part,mx=245+74*step;
    const setDown=ease(t,1.88,2.77),free=ease(t,2.71,3.48);
    const gift={x:mx+119+33*offer,y:346-46*offer+23*setDown-6*(1-Math.cos(step*8*PI))};
    if(!baker('Mabel',mx,471,396,step*PI*4,{turn:.97+.07*step-.25*part,
     cling:(.66+.34*offer)*(1-.96*free),loaf:{...gift,weight:1-free}}))return false;
    const bran={x,y:459,role:'rice',guardName:'Bran',scale:4.53,stageTime:t,face:2.72-.34*part,
     walk:step<1?step*PI*4:part*PI*2,serve:1,rolls:1,rollFrom:{...gift,weight:1-setDown},offer:offer-.37*part,kneel:.29*receive,glance:-.42*receive+.54*part};
    shadow(c,x,459,113);
    return !!art.drawKnight(c,bran);
   }
   if(kind==='return'){
    const arrive=ease(t,0,1.89),down=ease(t,1.47,2.61),away=ease(t,2.82,3.51);
    const leave=ease(t,3.92,5),turn=ease(t,3.43,4.32);
    const x=653+175*(1-arrive)+455*leave;
    const y=451,h=312;
    const from={x:497,y:439,weight:down*(1-away)};
    shadow(c,497,478,113);
    if(!rig.stage(c,[{scenery:'saucer',x:497,y:468,scale:79,storyPose:true}]))return false;
    if(!actor(x,y,h,{turn:-.96+1.98*turn,load:t<2.61?'bun':'',half:true,
     takeFrom:t<3.51?from:null,walk:(arrive*4+leave*7)*PI,look:-.48*down+.84*away,
     reach:from.weight,crouch:from.weight+.35*ease(t,2.95,3.15)*(1-ease(t,3.15,3.35))}))return false;
    return t<2.61||rig.stage(c,[{scenery:'halfBun',x:497,y:439,scale:h*1.18/2.585,turn:.93,storyPose:true}]);
   }
   // Pip makes room. The guest rises behind the empty setting, then
   // Mabel moves beside him. Hold the last pose for the following line.
   const rise=ease(t,.37,2.92),settle=ease(t,2.54,4.58);
   if(!baker('Mabel',106+111*settle,429,379,settle*PI*2,{turn:.85-.27*settle,cling:.72*settle}))return false;
   if(!baker('Pip',741+46*rise,398,291,0,{turn:-.46-.53*rise,cling:.49*(1-settle)}))return false;
   if(!actor(503,675-221*rise,383,{turn:.54-.86*settle,look:.36-.82*settle,
    crouch:.49-.35*rise+.31*settle,load:'bun'}))return false;
   c.drawImage(art.supperTable,0,24,1000,560);
   return true;
  }finally{c.restore();}
 }
 function render(canvas,time=0,options={}){
  if(!canvas||typeof canvas.getContext!=='function')return false;const c=canvas.getContext('2d');if(!c)return false;
  const id=scenes[options.id]?options.id:'banquet',phase=beat(id,options.phase||'intro')?options.phase||'intro':'intro';
  let t=clamp(Number.isFinite(time)?time:0,0,duration(id,phase));
  // Reduced motion uses held story tableaux: actions remain legible, without
  // camera motion, repeated bobbing, flight, flashes, or screen shake.
  if(options.reducedMotion){const active=captions(id,phase,Math.min(t,duration(id,phase)-.001),options.sharedBun,options.vow,options.supper,options.biscuit);t=active?active.start+(active.end-active.start)*.65:t;}
  const w=Number.isFinite(canvas.width)?canvas.width:1000,h=Number.isFinite(canvas.height)?canvas.height:560;if(w<=0||h<=0)return false;
  const scale=Math.min(w/1000,h/560),x=(w-scale*1000)/2,y=(h-scale*560)/2;
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle=INK;c.fillRect(0,0,w,h);c.translate(x,y);c.scale(scale,scale);c.beginPath();c.rect(0,0,1000,560);c.clip();
  options={...options,stageTime:t};
  const art=globalThis.CKTournamentArt;
  let film,progress;
  if(id==='guard'&&(phase==='outro'||phase==='consequence')&&t>=1.5&&t<6.5){
   film=art?.halfway;progress=(t-1.5)/5;
  }else if(id==='banquet'&&(phase==='intro'||phase==='disruption')){
   progress=phase==='intro'?(t-14)/5:(t-2.5)/2.5;
   if(progress>=0&&progress<1)film=art?.theft;
  }else if(id==='rind'&&phase==='homecoming'){
   if(options.sharedBun&&t>=3&&t<8){film=art?.return;progress=(t-3)/5;}
   if(t>=24.5&&t<29.5){film=art?.supper;progress=(t-24.5)/5;}
  }
  // A full-frame insert replaces the shot. Do not also pose and shade
  // the entire cast underneath it on the same frame.
  const shown=film&&art.closeup?.(c,progress,film,!!options.reducedMotion);
  if(!shown&&id==='guard'&&phase!=='intro'&&t>=1.5&&t<6.5){
   halfway(c,options.reducedMotion?2.5:t-1.5,options);
  }else if(!shown){
   // Follow the speaker with a short, eased push. Keep the dialogue UI fixed.
   c.save();
   // Cut in for the boy's answer. The winch stays in view as he turns
   // to offer the other roll. Held tableaux use the same framing.
   if(id==='rind'&&phase==='keys'){
    const close=options.reducedMotion?(t>=3&&t<6?1:0):ease(t,2,3.52)*(1-ease(t,5.78,7.15));
    c.translate(500,280);c.scale(1+.55*close,1+.55*close);c.translate(-500,-280-21*close);
   }else if(id==='rind'&&phase==='outro'&&t>=10.9&&t<15.9){
    const pan=options.reducedMotion?(t>=13.6?1:0):ease(t,13.25,15.55);
    c.translate(500,280);c.scale(1.64,1.64);c.translate(-655-36*pan,-367);
   }else if(id==='rind'&&phase==='intro'&&t>=7&&t<11){
    c.translate(500,280);c.scale(1.58,1.58);c.translate(-680,-335);
   }else if(!options.reducedMotion){
    const voice=captions(id,phase,Math.min(t,duration(id,phase)-.001),options.sharedBun,options.vow,options.supper,options.biscuit);
    const push=voice?ease(t,voice.start,voice.start+1.3)*(1-ease(t,voice.end-.8,voice.end)):0;
    const focus={Mabel:650,Bran:625,'Marshal Rind':724,'Biscuit Keeper':719,Recruit:345,'Rice King':692,'Sir Stirling':391,Steve:615}[voice?.speaker]||500;
    const zoom=1+push*(id==='bridge'||id==='steve' ? .045 : .089);
    c.translate(focus*(1-zoom),316*(1-zoom));c.scale(zoom,zoom);
   }
   if(phase==='keys')flourStore(c,t,options);else if(phase==='homecoming')homecomingScene(c,t,options);else if(phase==='finale')sluiceScene(c,t,options);else if(phase==='disruption'){
    if(t>=2.5||!atTheTable(c,t))opening(c,t<2.5?5.7+t*1.06:t<5?15+(t-2.5)*1.56:20+(t-5)*1.3,options,false);
   }else renderEncounter(c,id,t,options,phase==='outro'||phase==='consequence');
   c.restore();
  }
  // Quiet proscenium edges frame the action, with no stage text to compete
  // with the accessible subtitle track in the host UI.
  const vignette=c.createLinearGradient(0,0,1000,0);vignette.addColorStop(0,'rgba(30,17,33,.3)');vignette.addColorStop(.12,'rgba(30,17,33,0)');vignette.addColorStop(.88,'rgba(30,17,33,0)');vignette.addColorStop(1,'rgba(30,17,33,.3)');c.fillStyle=vignette;c.fillRect(0,0,1000,560);c.fillStyle='rgba(30,17,33,.15)';c.fillRect(0,0,1000,9);c.restore();return true;
 }
 // Catch only the painting step, never narration, controls or progression.
 // A failed draw can leave several nested saves, transforms and clips.
 // Retry once from a clean surface at the original time. A second failure
 // holds the chapter art until replay, a different clip or context recovery.
 function createPicture(canvas,id){
  let lost=false,failed=false,poster=id;
  function cover(){
   if(canvas.dataset.picture==='still')return;
   canvas.dataset.picture='still';
   canvas.style.backgroundImage='url("game/chapter-'+poster+'.webp")';
   canvas.style.backgroundSize='contain';
   canvas.style.backgroundPosition='center';
   canvas.style.backgroundRepeat='no-repeat';
  }
  function clear(){
   try{
    const c=canvas.getContext('2d');
    if(c?.reset){c.reset();return;}
   }catch{}
   try{canvas.width=canvas.width;}catch{}
  }
  function restart(next=poster){
   poster=next;failed=false;
   canvas.dataset.picture='pending';
   canvas.style.backgroundImage='';
   clear();
   if(lost)cover();
  }
  function fallback(){failed=true;cover();}
  function present(draw){
   if(lost||failed)return false;
   for(let attempt=0;attempt<2;attempt++){
    try{
     if(draw()!==false){
      if(canvas.dataset.picture!=='live')canvas.dataset.picture='live';
      return true;
     }
    }catch{}
    canvas.dataset.pictureFaults=String((Number(canvas.dataset.pictureFaults)||0)+1);
    clear();
   }
   fallback();return false;
  }
  return {present,restart,fallback,
   lost(){lost=true;cover();},
   restored(){lost=false;restart();}
  };
 }
 return Object.freeze({scenes,duration,captions,insert,render,createPicture});
});
