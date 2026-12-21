// Compare the live shot, the saved film, and the tray's return in the game's own theatre.
module.exports=async({OUT,run,errors})=>{
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
 const loaded='[CKTournamentArt.crossing,CKTournamentArt.crossingCast,...CKTournamentArt.halfway,...CKTournamentArt.return,CKTournamentArt.props].every(x=>x.complete&&x.naturalWidth>0)';
 for(let i=0;i<100&&!await run(loaded);i++)await new Promise(r=>setTimeout(r,80));
 assert.ok(await run(loaded),'Missing crossing image');
 await run(`(()=>{
  const art=CKTournamentArt;

  const c=document.createElement('canvas');c.width=1000;c.height=560;
  window.paintStory=(t,id='guard',phase='intro',reducedMotion=false,jpg=false,vow)=>{
   CKStoryScenes.render(c,t,{id,phase,drawKnight:art.drawKnight,drawSteve:art.drawSteve,sharedBun:true,reducedMotion,vow});
   if(jpg){
    const screen=document.createElement('canvas'),g=screen.getContext('2d');
    screen.width=1000;screen.height=674;g.fillStyle='#20132b';g.fillRect(0,0,1000,674);g.drawImage(c,0,0);
    const line=CKStoryScenes.captions(id,phase,t,true,vow);
    g.fillStyle='#db914d';g.fillRect(0,560,1000,3);
    g.textAlign='center';g.font='900 21px Nunito, sans-serif';g.fillStyle='#ffc66b';
    g.fillText((line?.speaker||'').toUpperCase(),500,601);
    g.font='800 27px Nunito, sans-serif';g.fillStyle='#fff1cf';g.fillText(line?.text||'',500,644,928);
    return screen.toDataURL('image/jpeg',.965).split(',')[1];
   }
   return c.toDataURL('image/png').split(',')[1];
  };
  return true;
 })()`);
 const draw=async(...args)=>Buffer.from(await run('paintStory(...'+JSON.stringify(args)+')'),'base64');
 if(process.argv.includes('--mill')){
  assert.ok(await run("CKTournamentArt.locks.naturalWidth===1600&&CKTournamentArt.bakehouse.naturalWidth===1600"));
  if(!process.argv.includes('--software')){
   const sheet=await run(`(()=>{
    const cv=document.createElement('canvas');cv.width=1536;cv.height=384;
    const ctx=cv.getContext('2d');
    for(const [i,scenery] of ['millwheel','winch','counter','plate'].entries()){
     if(!CKArmour.stage(ctx,[{scenery,x:192+i*384,y:192,scale:75,color:'#38737c',turn:i===1?-.19:0}]))throw Error('Mesh upload');
    }
    return cv.toDataURL('image/webp',.97).split(',')[1];
   })()`);
   fs.writeFileSync(path.join(OUT,'stage-reserve.webp'),Buffer.from(sheet,'base64'));
  }
  const cuts=[...[['watch',.8,'banquet','disruption'],['reach',2.42,'banquet','disruption'],['steal',3.5,'banquet','disruption'],['flight',19.33,'banquet','intro'],['bakers',6.18,'banquet','disruption'],['bread',6,'bridge','outro'],['away',8.2,'bridge','outro'],['empty',10.42,'bridge','outro'],['clue',1.26,'rind','finale'],['departure',11.4,'rind','homecoming']],['ceremony',13.85,'rind','homecoming',false,false,'tray'],['knighted',15.91,'rind','homecoming',false,false,'tray'],['morning',12.6,'rind','homecoming',false,false,'bridge'],['lunch',16.21,'rind','homecoming',false,false,'bridge'],['default',13.5,'rind','homecoming'],['hen',3,'steve','intro'],['riding',4.7,'steve','outro'],['arrival',9,'steve','outro'],['kneel',10.6,'rind','homecoming'],['touch',4.24,'rind','finale'],['stalls',6,'puddings','intro'],['shop',7,'banquet','outro'],['crown',8.9,'rind','intro'],
   ['offer',2.35,'rind','finale'],['help',4.6,'rind','finale'],['stand',5.5,'rind','finale'],['together',8.6,'rind','finale'],
   ['mill',3,'rind','outro'],['basin',8,'rind','outro'],['oath',11.4,'rind','homecoming'],['doorstep',6,'rind','homecoming']];
  for(const [key,...args] of cuts)fs.writeFileSync(path.join(OUT,key+'.png'),await draw(...args));
  for(const [id,phase,t] of [['rind','finale',3.2],['rind','homecoming',9.12],['rind','outro',6.1],['puddings','intro',.5]]){
   const a=await draw(t,id,phase,true),b=await draw(t+.83,id,phase,true);
   assert.ok(a.equals(b),'Reduced motion '+id+' '+phase);
  }
  const endings=new Set();
  for(const vow of [undefined,'tray','bridge']){
   const render=t=>draw(t,'rind','homecoming',true,false,vow);
   const a=await render(12.1);assert.ok(a.equals(await render(13.8)),'Held ending '+vow);
   endings.add(require('node:crypto').createHash('sha256').update(a).digest('hex'));
  }
  assert.equal(endings.size,3);
  const stats=await run('CKArmour.stats()');
  assert.deepEqual(errors,[]);
  assert.equal(stats.renderer,process.argv.includes('--software')?'fallback':'webgl2');
  fs.writeFileSync(path.join(OUT,'mill.json'),JSON.stringify({cuts,stats,holds:7,endings:[...endings],errors},null,2));
  console.log(stats);
  if(process.argv.includes('--guest-film')){
   let i=0;
   for(const [id,phase,start,duration] of [['banquet','disruption',0,8],['bridge','outro',6,6],['rind','finale',0,9],['rind','outro',0,6],['rind','homecoming',3,13.5]]){
    for(let k=0;k<duration*16;k++)fs.writeFileSync(path.join(OUT,String(i++).padStart(4,'0')+'.jpg'),await draw(start+k/16,id,phase,false,true));
   }
  }
  if(process.argv.includes('--motion')){
   for(let i=0;i<615;i++){
    const t=i/15,phase=t<5?'intro':t<14?'finale':t<25?'outro':'homecoming';
    const frame=t<31?await draw(t<5?t+6:t<14?t-5:t<25?t-14:t-19.5,'rind',phase,false,true):
      await draw(11.5+(i-465)%75/15,'rind','homecoming',false,true,t<36?'tray':'bridge');
    fs.writeFileSync(path.join(OUT,String(i).padStart(4,'0')+'.jpg'),frame);
   }
  }
  return;
 }
 if(process.argv.includes('--bake')){
  const data=await run(`(()=>{
   const cv=document.createElement('canvas');cv.width=1920;cv.height=640;
   const ctx=cv.getContext('2d');
   for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const motion=i===2||i===3,offer=i>3,bran=!!j;
    const pose={x:i*320+160,y:j*320+240,role:bran?'rice':'recruit',guardName:bran?'Bran':undefined,
     scale:2.48,stageTime:offer?i===4?9.2:11.4:2.2,face:bran?offer?.58:i===1?1.9:2.13:.64,
     walk:motion?(i===2?1.58:4.71):0,guardLevel:i===1?.98:0,serve:bran&&offer?1:undefined};
    if(!CKTournamentArt.drawKnight(ctx,pose))throw Error('3D required');
   }
   return cv.toDataURL('image/webp',.96).split(',')[1];
  })()`);
  fs.writeFileSync(path.join(OUT,'understudy.webp'),Buffer.from(data,'base64'));return;
 }
 const start=await run('CKArmour.stats()');
 for(const [key,...args] of [['approach',.33],['challenge',2.5],['stripe',6],['answer',10.55],['flashback',3.3,'guard','outro'],['leaving',10,'guard','outro'],['winch',4,'rind','intro'],['tray',8.7,'rind','homecoming'],['table',8.04,'rind','homecoming'],['serve',10.7,'rind','homecoming'],['served',11.47,'rind','homecoming'],['thief',5.5,'rind','homecoming']]){
  fs.writeFileSync(path.join(OUT,key+'.png'),await draw(...args));
 }
 const first=await draw(4.5,'guard','intro',true),second=await draw(7,'guard','intro',true);
 assert.ok(first.equals(second),'Held dialogue frame drifted');
 const end=await run('CKArmour.stats()');assert.deepEqual(errors,[]);
 if(process.argv.includes('--software'))assert.equal(end.draws,0);
 else assert.ok(end.draws>start.draws&&end.renderer==='webgl2',JSON.stringify(end));
 fs.writeFileSync(path.join(OUT,'stage.json'),JSON.stringify({start,end,held:true,errors},null,2));
 console.log(end);
 if(process.argv.includes('--motion')){
  for(let i=0;i<420;i++){
   const frame=i>=360?await draw(7.5+(i-360)/15,'rind','homecoming',false,true):await draw(i%180/15,'guard',i<180?'intro':'outro',false,true);
   fs.writeFileSync(path.join(OUT,String(i).padStart(4,'0')+'.jpg'),frame);
  }
 }
};
