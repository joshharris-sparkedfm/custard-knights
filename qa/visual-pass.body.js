// Inspect the actual browser decode. Every cell is drawn from its own atlas
// rectangle. The knight strips use the final game renderer as a separate pass.
(async()=>{
 const S=window.CK_SPRITES,art=window.CKTournamentArt;
 if(!await CK.sprLoadVisors())throw Error('Visors did not load');
 await Promise.all([document.fonts.ready,...art.theft.concat(art.supper,art.halfway,art.return).map(p=>p.decode()),art.inlays.decode(),art.palfrey.decode(),art.lantern.decode(),art.company.decode(),art.court.decode(),art.props.decode(),art.cast.decode(),art.seal.decode(),art.valley.decode()]);
 CK.begin({humans:0});CK.sprites(true);CK.G().clock=1;
 const cache=new Map();
 function grid(cols,rows,w,h){
  const canvas=document.createElement('canvas');canvas.width=cols*w;canvas.height=rows*h;
  const c=canvas.getContext('2d');
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   c.fillStyle=(i+j)%2?'#a8a5b6':'#c9c4cc';c.fillRect(i*w,j*h,w,h);
  }
  return c;
 }
 async function blit(c,layer,i,x,y,size,side){
  if(!cache.has(layer)){
   const image=new Image();image.src=layer.u;await image.decode();cache.set(layer,image);
  }
  const [sx,sy,w,h,dx,dy]=layer.r[i],scale=size/side;
  if(!w||!h)throw Error('Missing body '+i);
  c.drawImage(cache.get(layer),sx,sy,w,h,x+dx*scale,y+dy*scale,w*scale,h*scale);
 }
 const output={};
 const store=(id,c)=>{output[id]=c.canvas.toDataURL('image/webp',.96).split(',')[1];};
 for(const key of ['hero','heroOpen']){
  const set=S[key],c=grid(6,6,124,148);
  for(const [row,body] of Object.values(set.helms).entries())
   for(let i=0;i<6;i++)await blit(c,body.base,i,i*124-51,row*148-46,226,set.cell);
  store(key,c);
 }
 const chicks=grid(15,12,72,80);
 for(const [row,skin] of Object.values(S.chicken.chicks).entries()){
  for(let i=0;i<30;i++)await blit(chicks,skin.base,i,(i%15)*72-24,(row*2+Math.floor(i/15))*80-24,120,160);
 }
 store('chickens',chicks);
 for(const visor of ['closed','open']){
  const set=visor==='open'?S.knightOpen:S.knight;
  for(const [n,helm] of CK.cosmeticGrid().helm.entries()){
   if(set.helms[helm]){
   const c=grid(17,5,68,78);
   for(let i=0;i<85;i++){
    const x=(i%17)*68,y=Math.floor(i/17)*78;
    await blit(c,set.helms[helm].base,i,x-26,y-24,120,160);
   }
   store(visor+'-'+helm,c);
   }
   const rendered=grid(17,5,90,105),g=CK.G();
   for(let i=0;i<85;i++){
    const k=i%17,face=Math.PI/2-Math.floor(i/17)*Math.PI/4;
    const kit={visor,helm,plume:Object.keys(set.plumes)[n%5],metal:['steel','gold','dark'][n%3]};
    const player=CK.mkKnight({id:0,face,kit,plume:'#ff5770',color:['#ff5a4e','#2ec4b6','#ff8fb1'][n%3]});
    g.clock=k===1?.8:k===13?.4:0;
    if(k>=2&&k<=7){player.walk=(k-2+.25)*Math.PI/3;player.vx=100;}
    if(k>=8&&k<=11)player.swing=.22-[.04,.09,.14,.20][k-8];
    if(k===12||k===13)player.blocking=true;
    if(k===14)player.stun=.3;
    g.over=k>=15;g.winners=g.over?[player]:[];
    if(g.over)player.id=(k-15+Math.floor(performance.now()/260))%2;
    CK.withCtx(rendered,()=>{rendered.save();rendered.translate(k*90+45,Math.floor(i/17)*105+73);
     rendered.scale(.87,.87);CK.drawKnight(player);rendered.restore();});
   }
   g.over=false;g.winners=[];store('play-'+visor+'-'+helm,rendered);

  }
 }
 // Time samples of event and movement poses, including the alternative renderer.
 for(const classic of [false,true]){
  CK.sprites(!classic);
  const c=grid(8,9,150,160),g=CK.G();
  for(let j=0;j<9;j++)for(let k=0;k<8;k++){
   const t=k/8,a=t*Math.PI*2;
   const e=CK.mkKnight({id:0,face:a,walk:a,color:'#ed5648',plume:'#ffcf48',vx:95});
   g.clock=t;g.ev=null;
   if(j===0)e.falling=.7*(1-t);
   if(j===1)e.fx.steve=1;
   if(j===2)e.chick=true;
   if(j===3)g.ev={kind:'boss',owner:e};
   if(j===4)e.fx.ghost=1;
   if(j===5){e.dashT=.14;e.vx=620*Math.cos(a);e.vy=620*Math.sin(a);}
   if(j===6)e.charge=t+.02;
   if(j===7){e.collectionPreview=true;e.pose='steveStrut';}
   if(j===8){e.blocking=true;e.guardLock=.5;e.guard=0;}
   CK.withCtx(c,()=>{c.save();c.translate(k*150+75,j*160+105);c.scale(.88,.88);CK.drawKnight(e);c.restore();});
  }
  g.ev=null;store(classic?'events-classic':'events',c);
 }
 CK.sprites(true);
 // Warm the actual high-resolution menu sheets before capturing.
 const stage=document.createElement('canvas');
 for(const role of ['rice','recruit','stirling','king','marshal'])art.drawKnight(stage.getContext('2d'),{x:40,y:100,scale:1,role,face:0});
 await new Promise(r=>setTimeout(r,400));stage.width=1000;stage.height=560;
 const story=CKStoryScenes;
 for(const [id,phases] of Object.entries(story.scenes)){
  const cells=Object.entries(phases).flatMap(([phase,def])=>def.cues.map(q=>[phase,(q.start+q.end)/2]));
  const c=grid(3,Math.ceil(cells.length/3),400,224);
  cells.forEach(([phase,t],i)=>{
   story.render(stage,t,{id,phase,drawKnight:art.drawKnight,drawSteve:art.drawSteve});
   c.drawImage(stage,(i%3)*400,Math.floor(i/3)*224,400,224);
  });
  store('story-'+id,c);
 }
 return output;
})()
