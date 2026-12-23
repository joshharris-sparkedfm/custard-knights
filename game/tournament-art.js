// Shared treatment for the arenas, character sprites and theatre.
(function(root){
 const ink='#221733',cream='#fff7e0',seal=new Image();
 seal.src='game/bakery-seal.png';
 const visitorReserve=new Image();visitorReserve.src='game/visitor-reserve.webp';
 const dais=new Image();dais.src='game/dais-stage.webp';
 const pantry=new Image();pantry.src='game/pantry-stage.webp';
 function visitor(c,x,y,height,options={}){
  if(root.CKArmour?.visitor?.(c,x,y,height,options))return true;
  if(visitorReserve.naturalWidth!==2304||visitorReserve.naturalHeight!==1536)return false;
  const row=options.load==='bun'?2:options.load==='spoon'?1:0;
  const col=options.crouch>.5?2:options.reach>.25?1:options.walk?4+Number(Math.sin(options.walk)<0):options.turn>0?3:0;
  const w=height*384/288;
  c.save();c.translate(x,y);
  if((col>2)!==(options.turn>0))c.scale(-1,1);
  c.drawImage(visitorReserve,384*col,384*row,384,384,-w/2,-w*332/384,w,w);
  c.restore();return true;
 }
 const kitchenReserve=new Image();kitchenReserve.src='game/kitchen-reserve.webp';
 const stageReserve=new Image();stageReserve.src='game/stage-reserve.webp';
 const bakehouse=new Image(),locks=new Image();
 bakehouse.src='game/stage-bakery.webp';locks.src='game/stage-locks.webp';
 const crossingCast=new Image();crossingCast.src='game/crossing-cast.webp';
 function understudy(c,p){
  const bran=p.guardName==='Bran';
  if(crossingCast.naturalWidth!==1920||(!bran&&p.role!=='recruit'))return false;
  const serve=bran&&p.serve>.58;
  const pose=serve?((p.stageTime||0)>10.5?5:4):p.walk?(Math.sin(p.walk)>0?2:3):Number(!!p.block);
  const k=p.scale/2.48;
  c.save();c.translate(p.x,p.y);
  if((Math.cos(p.face)<0)!==(bran&&!serve))c.scale(-1,1);
  c.drawImage(crossingCast,320*pose,bran?320:0,320,320,-160*k,-240*k,320*k,320*k);c.restore();
  return true;
 }
 const roostReserve=new Image();roostReserve.src='game/roost-reserve.webp';
 const shed=new Image();shed.src='game/shed.webp';
 const yard=new Image();yard.src='game/yard.webp';
 const causeway=new Image();causeway.src='game/causeway.webp';
 const crossing=new Image();crossing.src='game/crossing.webp';
 const valley=new Image();valley.src='game/custardia-valley.png';
 const harvest=new Image();harvest.src='game/harvest.png';
 function piece(c,i,x,y,w,angle=0){
  if(harvest.naturalWidth!==2048)return false;
  c.save();c.translate(x,y);c.rotate(angle);
  c.drawImage(harvest,i%4*512,Math.floor(i/4)*512,512,512,-w/2,-w/2,w,w);
  c.restore();return true;
 }
 // The distant margin stays clear of the playable grid and its hit effects.
 function weather(c,w,h,top,key,t){
  if(!Number.isFinite(t)||!top)return;
  c.save();c.beginPath();c.rect(0,0,w,top);c.clip();
  const night=key==='roof'||key==='dungeon',ice=key==='ice';
  for(let j=0;j<7;j++){
   const x=28+j*(w-56)/6;
   if(night||key==='factory'){
    piece(c,4,x,top*.72,top*.68);
    const y=top*.6,r=top*(.32+.036*Math.sin(t*3+j));
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#ffcd7566');glow.addColorStop(1,'#ff9c3300');
    c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
   }else if(key==='grass'&&j%3===0){
    piece(c,1,x,top*.72,top*.78);piece(c,2,x,top*.62,top*.73,t*.8+j);
   }else if(key==='bog'){
    piece(c,6,x,top*.91,top*.57);
    if(j%3===1)piece(c,3,x+24+Math.sin(t+j)*7,top*.67,top*.41,.05*Math.sin(t*3));
   }
  }
  for(let i=0;i<28;i++){
   const x=(i*139.21+t*(7+i%8))%(w+35)-15;
   const y=(i*17.37+top+(ice?1:-1)*t*(4+i%4))%top;
   c.fillStyle=ice?'#fff9e1bb':night?'#ffca6d99':'#fff2ac8a';
   c.beginPath();c.ellipse(x,y<0?y+top:y,ice?2:3.6,1.6,t*.4+i,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 const standards=new Image();standards.src='game/standards.png';
 const angelStandard=new Image();angelStandard.src='game/angel-standard.png';
 function standard(c,team,x,y,size,t=0){
  if(team==='angel'&&angelStandard.naturalWidth===1024){
   c.drawImage(angelStandard,Math.floor(t*6)%4*256,0,256,256,x-size*.25,y-size*.91,size,size);
   return true;
  }
  if(standards.naturalWidth!==1024||standards.naturalHeight!==512)return false;
  const frame=Math.floor(t*6)%4;
  c.save();c.translate(x,y);if(team==='rice')c.scale(-1,1);
  c.drawImage(standards,frame*256,team==='rice'?256:0,256,256,-size*.25,-size*.91,size,size);
  c.restore();return true;
 }
 const inlays=new Image(),palfrey=new Image();
 inlays.src='game/inlays.png';palfrey.src='game/palfrey.png';
 function inlay(c,i,x,y,w,h=w){
  if(inlays.naturalWidth!==1024)return false;
  c.drawImage(inlays,i%2*512,(i>>1)*512,512,512,x-w/2,y-h/2,w,h);return true;
 }
 function mount(c,e,r,moving){
  const facing=Math.cos(e.face)<0?-1:1,dy=Math.sin(e.face);
  const frame=moving?1+(Math.floor(Math.abs(e.walk)*.92)%4):0,row=Math.abs(dy)<.42?0:dy>0?1:2;
  const size=r*4.15;
  c.save();c.scale(facing,1);
  c.drawImage(palfrey,frame*256,row*256,256,256,-size*.5,-size*.667,size,size);
  c.restore();
  return r*(1.18+(moving?.062*Math.cos(e.walk*2.86):0));
 }
 // One lower-left knockout treatment, drawn in each mode's HUD units.
 function knockout(c,x,y,w,title,tip,progress,px=16){
  c.save();
  const wash=c.createLinearGradient(0,y,0,y+56);
  wash.addColorStop(0,'#3f1f2af5');wash.addColorStop(1,'#180f20f5');
  c.fillStyle=wash;c.beginPath();c.roundRect(x,y,w,56,8);c.fill();
  c.strokeStyle='#cb995c';c.lineWidth=1.3;c.stroke();
  c.textAlign='left';c.textBaseline='middle';
  const inset=w<280?10:16,size=w<280?14:px;
  c.font='900 '+size+'px Nunito,sans-serif';c.fillStyle='#ffd28a';
  c.fillText(title,x+inset,y+16,w-inset*2);
  c.font='700 '+(px>16?size:size-1)+'px Nunito,sans-serif';c.fillStyle=cream;
  c.fillText(tip,x+inset,y+37,w-inset*2);
  if(Number.isFinite(progress)){
   c.fillStyle='#ffd28a';c.fillRect(x+9,y+52,(w-18)*Math.max(0,Math.min(1,progress)),2);
  }
  c.restore();
 }
 // A tag belongs to the knight under it, whatever the crowd does. It stays over
 // its own helmet and may nudge a little to miss another tag. With somebody else
 // standing up there, the knight in front wears the bar like a belt instead. Every
 // health bar gets its place before any name does, and one with no honest place left
 // waits a moment rather than sit on somebody else.
 function brawlPlates(entries,left,right,ceiling,floor){
  const slots=new Map(),placed=[];
  const fit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const box=(p,x,y,under=false)=>({p,x,y,under,a:x-p.span/2,b:x+p.span/2,min:y-p.above,max:y+p.below});
  const clear=(a,b)=>a.a>=b.b||b.a>=a.b||a.min>=b.max+4||b.min>=a.max+4;
  const across=(p,x)=>fit(x,left+p.span/2,right-p.span/2);
  const over=p=>p.head-p.below-3,boots=p=>p.e.y+(p.foot||20)+p.above,feet=p=>fit(boots(p),ceiling+p.above,floor-p.below);
  // Would this tag sit on that knight? The painted bar is narrower than the room kept for it.
  // A tag that has already moved needs a clear gap to move back, so it never flickers.
  const covers=(o,t,top=t.y-9,slack=0)=>t.x-23-slack<o.e.x+20&&t.x+23+slack>o.e.x-20&&top<o.e.y-22+slack&&t.max>o.head+8-slack;
  // The people holding the controls come first and are never hidden. The tag
  // belongs over the helmet. If it would land on another knight it slides clear,
  // hangs under its own boots, steps aside on a string or, deep in a pile, is worn.
  const friends=entries.filter(p=>p.mine).sort((a,b)=>a.e.x-b.e.x||a.e.id-b.e.id);
  // How much of the other knights the painted bar and label would hide. A tag needs
  // a wider gap to move than to stay, and after a hop it stays a moment, so it never blinks.
  const hides=t=>{
   const was=t.p.was||'',slack=t.at===was||t.at==='slid'&&!was?0:8,mark=t.y-(t.under?45:41);let n=0;
   for(const o of entries)if(o!==t.p&&!(t.worn&&o.e.y<t.p.e.y)){
    const cut=(half,top,low)=>Math.max(0,Math.min(t.x+half,o.e.x+20+slack)-Math.max(t.x-half,o.e.x-20-slack))*Math.max(0,Math.min(low,o.e.y-22+slack)-Math.max(top,o.head-slack));
    n+=cut(23,t.y-9,t.y+1)+cut(14,mark,mark+25);
   }
   return n;
  };
  const put=(p,at,dx,y)=>{const t=box(p,across(p,p.e.x+dx),y,at==='under');t.at=at;t.worn=at==='worn';return t;};
  const home=p=>{const t=put(p,'',0,over(p));return t.min<ceiling?put(p,'under',0,feet(p)):t;};
  const spots=p=>{
   const y=Math.max(over(p),ceiling+p.above),slide=entries.flatMap(o=>o===p?[]:[o.e.x-43.5-p.e.x,o.e.x+43.5-p.e.x]).filter(d=>Math.abs(d)<=27).sort((a,b)=>Math.abs(a)-Math.abs(b));
   return [home(p),...slide.map(d=>put(p,'slid',d,over(p))),...[0,...slide].map(d=>put(p,'under',d,boots(p))),
    ...[y,y+38].flatMap(y=>(p.was==='left'?[-1,1]:[1,-1]).map(d=>put(p,d<0?'left':'right',d*52,y))),put(p,'worn',0,p.e.y-16)].filter((t,i)=>!i||t.min>=ceiling&&t.max<=floor);
  };
  // Two of them in one spot stand side by side, in the order their knights stand.
  const own=friends.map(p=>[home(p)]);
  for(let i=0;i<own.length;i++)for(let j=i+1;j<own.length;j++){
   if(own[i].every(a=>own[j].every(b=>clear(a,b))))continue;
   const row=own[i].concat(own[j]).sort((a,b)=>a.p.e.x-b.p.e.x||a.p.e.id-b.p.e.id),width=row.reduce((n,o)=>n+o.p.span,0);
   let x=fit(row.reduce((n,o)=>n+o.p.e.x,0)/row.length-width/2,left,Math.max(left,right-width));
   own[i]=row.map(o=>{const at=box(o.p,x+o.p.span/2,o.y,o.under);at.at=o.at;x+=o.p.span;return at;});own.splice(j,1);i=-1;break;
  }
  const row=own.flat(),total=list=>list.reduce((n,t)=>n+hides(t),0),picked=[];
  if(total(row)||friends.some(p=>p.keep))for(const p of friends){
   let best=null,least=Infinity;const list=spots(p);
   if(p.keep)list.sort((a,b)=>Number(b.at===p.was)-Number(a.at===p.was));
   for(const t of list)if(picked.every(o=>clear(o,t))){const n=hides(t);if(n<least){best=t;least=n;}if(!n)break;}
   if(!best)break;picked.push(best);
  }
  placed.push(...(picked.length===friends.length&&(total(picked)<total(row)||!total(picked))?picked:row));
  const body=p=>({a:p.e.x-27,b:p.e.x+27,min:p.head-6,max:p.e.y});
  const bodies=friends.map(body);
  // The bar must be nearer to its own helmet than to anybody else's.
  const honest=(p,x,y)=>{const mine=Math.hypot(x-p.e.x,y-p.head);return entries.every(o=>o===p||Math.hypot(x-o.e.x,y-o.head)>=mine);};
  const worn=q=>{
   const t=box(q,across(q,q.e.x),q.e.y-16),hides=o=>o.e!==q.e&&o.e.y>=q.e.y&&o.e.x-26<t.x+23&&o.e.x+26>t.x-23&&o.head<t.max&&o.e.y>t.min;
   t.worn=true;return t.x===q.e.x&&t.min>=ceiling&&t.max<=floor&&placed.every(o=>clear(o,t))&&!entries.some(hides)?t:null;
  };
  const free=t=>t.min>=ceiling&&t.max<=floor&&placed.concat(bodies).every(o=>clear(o,t));
  for(const p of entries.filter(p=>!p.mine).sort((a,b)=>Number(!!b.first)-Number(!!a.first)||a.e.id-b.e.id)){
   const q=p.slim?{...p,...p.slim}:p;let spot=null;
   // Behind the scoreboard the bar slides down over the knight's own crest.
   const low=Math.max(over(q),ceiling+q.above),home=low===over(q)||low+q.below<=q.e.y-14;
   for(const [dx,dy] of home?[[0,0],[-13,0],[13,0],[0,-11],[-26,0],[26,0],[-15,-11],[15,-11]]:[]){
    const t=box(q,across(q,q.e.x+dx),low+dy);
    if(Math.abs(t.x-q.e.x)<=27&&free(t)&&honest(p,t.x,t.y)&&(q.above>20||entries.every(o=>o===p||!covers(o,t,t.y-9,p.was==='worn'?8:0)))){spot=t;break;}
   }
   if(!spot&&q.above<=20)spot=worn(q);
   // At the top wall there is no room overhead. Boots will do if nobody is standing there.
   if(!spot&&!home){const t=box(q,across(q,q.e.x),feet(q),true);if(t.y===boots(q)&&Math.abs(t.x-q.e.x)<=27&&free(t)&&entries.every(o=>o===p||clear(body(o),t)))spot=t;}
   if(spot){spot.full=p;placed.push(spot);}else slots.set(p.e,{...p,x:p.e.x,y:over(p),hidden:true,under:false,min:over(p)-p.above,max:over(p)+p.below});
  }
  for(let i=0;i<placed.length;i++){
   const t=placed[i];if(!t.full?.slim||t.under||t.worn)continue;
   placed[i]={a:0,b:0,min:0,max:-9e9};const wide=box(t.full,across(t.full,t.x),t.y);
   placed[i]=Math.abs(wide.x-t.p.e.x)<=27&&free(wide)?wide:t;
  }
  for(const t of placed)slots.set(t.p.e,{...t.p,x:t.x,y:t.y,hidden:false,under:t.under,worn:!!t.worn,at:t.at??(t.worn?'worn':t.under?'under':''),min:t.min,max:t.max});
  return slots;
 }
 // A short string from a tag that had to step aside back to its own helmet.
 function leash(c,x,y,toX,toY,color){
  c.save();c.lineCap='round';
  for(const [width,ink2] of [[4.5,ink],[2,color]]){c.beginPath();c.moveTo(x,y);c.lineTo(toX,toY);c.lineWidth=width;c.strokeStyle=ink2;c.stroke();}
  c.restore();
 }
 function health(c,x,y,width,fraction,color,units=0){
  c.save();c.fillStyle=ink;c.beginPath();c.roundRect(x-width/2-2,y-2,width+4,10,3);c.fill();
  c.fillStyle=color;c.fillRect(x-width/2,y,width*Math.max(0,Math.min(fraction,1)),6);
  c.fillStyle=ink;for(let k=1;k<units;k++)c.fillRect(x-width/2+width*k/units-1,y,2,6);c.restore();
 }
 function marker(c,x,y,label,color,below=false){
  c.save();c.translate(x,y);c.font='15px "Lilita One", sans-serif';c.textAlign='center';c.textBaseline='bottom';
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle=ink;c.strokeText(label,0,-7);c.fillStyle=cream;c.fillText(label,0,-7);
  if(below){c.translate(0,-29);c.scale(1,-1);}
  c.beginPath();c.moveTo(-7,-5);c.lineTo(7,-5);c.lineTo(0,3);c.closePath();c.stroke();c.fillStyle=color;c.fill();c.restore();
 }
 const lantern=new Image(),company=new Image();
 lantern.src='game/lantern.png';company.src='game/company.png';
 const vale=new Image();vale.src='game/vale.png';
 // Five cells form a single town silhouette. The remaining cells are scenery.
 function district(c,key,col,x,y,w,h=w){
  const row=venues.indexOf(key);
  if(row<0||vale.naturalWidth!==2048||vale.naturalHeight!==1536)return false;
  c.drawImage(vale,256*col,256*row,col===0?1280:256,256,x-w/2,y-h/2,w,h);
  return true;
 }
 const venues=['grass','bog','factory','ice','roof','dungeon'];
 function tile(c,key,col,x,y,w,h=w){
  const row=venues.indexOf(key);
  if(row<0||lantern.naturalWidth!==2048)return false;
  c.drawImage(lantern,col*256,row*256,256,256,x-w/2,y-h/2,w,h);return true;
 }
 function feast(c,i,x,y,w,h=w){
  if(company.naturalHeight!==2560)return false;
  c.drawImage(company,i*320,2240,320,320,x-w/2,y-h/2,w,h);return true;
 }
 function actor(c,p){
  const row={recruit:0,stirling:1,rice:2,marshal:3,king:p.riceKing?5:4,pink:6}[p.role];
  if(row==null||company.naturalWidth!==1280)return false;
  const col=p.walk?2+Number(Math.sin(p.walk)>0):Number(p.block||p.attack||Math.sin(p.stageTime*2+row)>.89);
  const h=(p.riceKing?106:98)*p.scale;
  c.save();c.translate(p.x,p.y);if(Math.cos(p.face)<0)c.scale(-1,1);
  c.drawImage(company,col*320,row*320,320,320,-h/2,-h*.909,h,h);c.restore();return true;
 }
 const court=new Image();court.src='game/court.png';
 function model(c,i,x,y,w,h=w){
  if(court.naturalWidth!==2048)return false;
  c.drawImage(court,i%4*512,Math.floor(i/4)*512,512,512,x-w*.5,y-h*.866,w,h);
  return true;
 }
 const cast=new Image();cast.src='game/bakery-cast.png';
 // The old reels are seven megabytes, and only show where a scene cannot be acted
 // out live, so nobody downloads one until it is wanted.
 const reels=new Map();
 const pages=name=>{const film=[new Image(),new Image(),new Image()];reels.set(film,name);return film;};
 function sendFor(film){
  const name=reels.get(film);
  if(!reels.delete(film))return;
  film.forEach((img,i)=>{img.src='game/'+name+i+'.webp';});
 }
 const nightShift=new Image();nightShift.src='game/night-shift.webp';
 const supperTable=new Image();supperTable.src='game/supper-table.webp';
 const place=new Image();place.src='game/place.webp';
 const theft=pages('theft'),supper=pages('supper'),halfway=pages('halfway'),returning=pages('return');
 const winter=new Image(),doorstep=new Image();
 winter.src='game/memory-winter.webp';doorstep.src='game/memory-step.webp';
 const shots=new Map([[theft,['theft',.62,dais]],[halfway,['halfway',.61,winter]],
  [returning,['return',.54,doorstep]],[supper,['supper',.74,nightShift,supperTable]]]);
 // Chromium can leave decode() pending in a hidden desktop window,
 // even for a loaded image. A successful load with intrinsic dimensions
 // is sufficient for canvas.drawImage and avoids decoding unused reels.
 function filmImage(img){
  return new Promise((resolve,reject)=>{
   function ready(){
    img.removeEventListener('load',ready);
    img.removeEventListener('error',ready);
    if(img.naturalWidth&&img.naturalHeight)resolve();
    else reject(Error('Film image unavailable'));
   }
   if(img.complete)ready();
   else{
    img.addEventListener('load',ready);
    img.addEventListener('error',ready);
   }
  });
 }
 async function prepareFilm(film){
  const shot=shots.get(film);
  if(shot&&root.CKStoryScenes?.insert&&root.CKArmour?.liveRig?.()){
   try{await Promise.all(shot.slice(2).map(filmImage));return;}
   catch{/* A damaged backdrop can still use the original film. */}
  }
  sendFor(film);
  await Promise.all(film.map(filmImage));
 }
 function closeup(c,progress,film=theft,still=false){
  const shot=shots.get(film);
  if(still&&shot)progress=shot[1];
  if(shot&&root.CKStoryScenes?.insert?.(c,shot[0],5*Math.min(1,Math.max(0,progress))))return true;
  sendFor(film);
  if(!film.every(page=>page.naturalWidth===3200&&page.naturalHeight===2250))return false;
  const frame=Math.min(59,Math.max(0,Math.floor(progress*60)));
  c.drawImage(film[Math.floor(frame/20)],frame%4*800,Math.floor(frame%20/4)*450,800,450,0,-1.25,1000,562.5);
  return true;
 }
 const props=new Image();props.src='game/story-props.png';
 function prop(c,i,x,y,w,h=w,spin=0){
  if(i===0||i===1){
   const bowl=i===0,scale=w/(bowl?3.78:3.13),scenery=bowl?'kettle':'dray';
   if(root.CKChapterArt?.detail?.(c,[{scenery,x,y:y+(bowl?0:scale*.09),scale,spin,turn:bowl?-.16:-.29}]))return true;
  }
  if(!props.naturalWidth)return false;
  c.drawImage(props,(i%2)*512,Math.floor(i/2)*512,512,512,x-w/2,y-h/2,w,h);
  return true;
 }
 const cooks=['Mabel','Alf','Pip'];
 function cook(c,name,x,y,height,walk=0,idle=0,task={}){
  const time=root.CKTournamentArt?.stillScenery?.()?0:idle;
  if(root.CKArmour?.cook?.(c,name,x,y,height,walk,time,task))return true;
  const row=cooks.indexOf(name);
  if(row<0)return false;
  if(kitchenReserve.naturalWidth===2880&&kitchenReserve.naturalHeight===1280){
   const phase=Math.floor(((walk/(Math.PI/2)+.5)%4+4)%4);
   const frame=task.carry?(walk?7+Number(Math.sin(walk)<0):6):walk?2+phase:Number(Math.sin(time*2.4+row)>0);
   const w=height*1.25;
   c.drawImage(kitchenReserve,320*frame,row*320,320,320,x-w/2,y-w*.9,w,w);
   return true;
  }
  if(!cast.naturalWidth)return false;
  const frame=walk?2+Number(Math.sin(walk)<0):Number(Math.sin(time*2.4+row)>0);
  const d=height*256/200;
  c.drawImage(cast,frame*256,row*256,256,256,x-d/2,y-d*235/256,d,d);
  return true;
 }
 const themes={
  grass:   ['#49375e','#e4ae86','#a23d59','#75b16b','#6fac65','#7ab66e'],
  bog:     ['#2d3149','#73988b','#4d3666','#608468','#5d8064','#65896c'],
  dungeon: ['#341e3d','#ad5444','#823552','#665675','#60526e','#695978'],
  roof:    ['#211738','#665486','#553478','#bc6958','#b66454','#c06e5d'],
  ice:     ['#46406a','#a3bde7','#346798','#b3ceea','#adc9e5','#b9d4ed'],
  factory: ['#352d50','#a68a81','#246968','#91b9b3','#8cb4b0','#98bdb7']
 };
 function stamp(c,x,y,size){
  if(!seal.naturalWidth)return false;
  c.save();c.fillStyle=ink;c.beginPath();c.arc(x,y+size*.035,size*.5,0,Math.PI*2);c.fill();
  c.drawImage(seal,x-size/2,y-size/2,size,size);c.restore();return true;
 }
 function skyline(c,w,h,key){
  const [sky,haze]=themes[key];c.save();
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,sky);g.addColorStop(1,haze);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  // The same valley recedes behind every venue. Keep detail above the wall.
  if(valley.naturalWidth){
   c.globalAlpha=.4;
   const unit=h*2.81;
   for(let x=-unit*.28;x<w;x+=unit-1)c.drawImage(valley,x,0,unit,h);
  }
  if(vale.naturalWidth===2048){
   c.globalAlpha=1;
   // Keep the square-tiled playfield clear of the skyline.
   const repeats=Math.max(2,Math.round(w/(h*5.8))),span=w/repeats;
   for(let i=0;i<repeats;i++)district(c,key,0,(i+.5)*span,h*.445,span+3,h*1.04);
   c.restore();return;
  }
  // Layered town beyond the parapet, baked with the playfield.
  for(let i=0;i<25;i++){
   const x=i*w/24;
   c.globalAlpha=.53;tile(c,key,i%4===1?2:7,x,h*.68,h*.84,h*(.82+(i*7%5)/9));
  }
  c.globalAlpha=1;
  for(let i=0;i<17;i++){
   const x=i*w/16;
   if(i===4||i===12)tile(c,key,4,x,h*.6,h*1.44,h*1.37);
   else tile(c,key,i%3?3:7,x,h*.81,h*1.04,h*(.81+(i*5%3)*.13));
  }
  c.restore();
 }
 function floor(c,w,h,top,t,key){
  c.save();c.translate(0,top);h-=top;
  // Pressed double rule and lozenges sit under hazards and objectives.
  c.strokeStyle='#37204438';c.lineWidth=2;
  for(const inset of [1.18,1.35]){
   c.beginPath();c.roundRect(t*inset,t*inset,w-2*t*inset,h-2*t*inset,t*.7);c.stroke();
  }
  c.fillStyle='#fff2c350';
  for(let i=3;i<w/t-1.5;i+=2)for(const y of [1.26*t,h-1.26*t]){
   c.save();c.translate(i*t,y);c.rotate(Math.PI/4);c.fillRect(-4,-4,8,8);c.restore();
  }
  const light=c.createLinearGradient(0,0,w*.45,h);
  light.addColorStop(0,'#ffdf9c24');light.addColorStop(.47,'#ffedc008');light.addColorStop(1,'#37205228');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  c.restore();
 }
 function battlement(c,o){
  const r=o.radius||o.r;
  c.save();c.translate(o.x,o.y);c.lineWidth=4;c.strokeStyle=ink;
  const w=o.w||o.width||60,h=o.h||o.height||60;
  for(const dy of [9,0]){
   c.beginPath();
   if(r)c.arc(0,dy,r,0,Math.PI*2);else c.roundRect(0,dy,w,h,6);
   const grad=c.createLinearGradient(0,r?-r:0,0,r?r:h);
   grad.addColorStop(0,'#c5b9d9');grad.addColorStop(1,'#9182ac');
   c.fillStyle=dy?'#524568':grad;c.fill();c.stroke();
  }
  if(r){c.beginPath();c.arc(0,0,r*.76,0,Math.PI*2);c.strokeStyle='#67567c';c.stroke();stamp(c,0,0,r*1.17);}
  else{
   c.strokeStyle='#4b385a70';c.lineWidth=2;c.beginPath();
   for(let y=24;y<h-4;y+=24){c.moveTo(1,y);c.lineTo(w-1,y);}
   for(let y=0;y<h;y+=24)for(let x=24+(y%48);x<w-4;x+=48){c.moveTo(x,y);c.lineTo(x,Math.min(y+24,h));}
   c.stroke();c.fillStyle='#fff7e077';c.fillRect(5,3,w-10,3);
  }
  c.restore();
 }
 // An inner ink edge on baked colour layers brings them up to the weight
 // of hand-drawn accessories. Keep masks, frame rectangles and alpha intact.
 function enamel(img,key){
  if(!/\.(base|armfreeBase)$/.test(key))return img;
  const w=img.naturalWidth,h=img.naturalHeight;
  const layer=document.createElement('canvas');
  layer.width=w;layer.height=h;
  const c=layer.getContext('2d');
  const d=/^(h|ho):/.test(key)?4:1.5;
  c.drawImage(img,0,0);
  c.globalCompositeOperation='destination-in';
  for(const [dx,dy] of [[-d,0],[d,0],[0,-d],[0,d]])c.drawImage(img,dx,dy);
  c.globalCompositeOperation='destination-over';
  c.fillStyle=ink;c.globalAlpha=.85;c.fillRect(0,0,w,h);
  c.globalAlpha=1;c.drawImage(img,0,0);
  c.globalCompositeOperation='destination-in';c.drawImage(img,0,0);
  return layer;
 }
 root.CKTournamentArt={filmImage,prepareFilm,winter,doorstep,roostReserve,shed,yard,causeway,place,nightShift,supperTable,visitor,visitorReserve,dais,pantry,kitchenReserve,stageReserve,bakehouse,locks,crossingCast,understudy,crossing,standards,standard,vale,district,inlays,inlay,palfrey,mount,brawlPlates,leash,health,knockout,marker,return:returning,company,actor,feast,lantern,tile,harvest,piece,weather,court,model,theft,supper,halfway,closeup,props,prop,valley,cook,cast,enamel,themes,seal,stamp,skyline,floor,battlement};
})(window);
