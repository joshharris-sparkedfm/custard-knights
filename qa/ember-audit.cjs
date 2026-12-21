const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,errors,run})=>{
 const save=(name,data)=>fs.writeFileSync(path.join(OUT,name),JSON.stringify(data,null,2));
 await run("CK.toMenu();CK.freeze(true);0");
 if(process.argv.includes('--crowd-audit')){
  const profile=await run(`(()=>{
   const g=CK.cosmeticGrid(),knights=Array.from({length:100},(_,i)=>CK.mkKnight({id:i+1,face:.9,color:g.color[i%11],house:'custardia',emblem:g.emblem[i%8],cape:g.cape[Math.floor(i/8)%6],blade:g.blade[Math.floor(i/48)],kit:{helm:'great',visor:'closed',metal:'steel',plume:'brush'}}));
   if(${process.argv.includes('--company-gear')})for(const [i,e] of knights.entries()){
    e.house=['custardia','rice','angel'][i%3];e.regimentRole=['vanguard','ranger','engineer','support'][i%4];
    e.factionSpriteCache=true;e.waterDepth=i%2;e.lightX=i*29;e.lightY=634;
    if(i%4===1){e.wpn={kind:'bow'};e.nock=.8;}
   }
   window.crowd=knights;
   const gl=WebGL2RenderingContext.prototype,upload=gl.bufferData,create=gl.createBuffer;
   let bytes=0,count=0;
   gl.bufferData=function(t,d,...rest){if(t===this.ELEMENT_ARRAY_BUFFER)bytes+=d.byteLength;return upload.call(this,t,d,...rest)};
   gl.createBuffer=function(){count++;return create.call(this)};
   const rounds=[];
   try{
    for(let i=0;i<16;i++){
     count=0;bytes=0;
     if(!CKArmour.prepare(knights,i/60,false,{mounted:()=>'',winner:()=>false}))throw Error('context unavailable');
     rounds.push({count,bytes});
    }
   }finally{gl.bufferData=upload;gl.createBuffer=create}
   return {g,rounds,stats:CKArmour.stats()};
  })()`);
  save('cache.json',profile);console.log(profile.rounds[0],profile.rounds[15],profile.stats);
  if(!process.argv.includes('--baseline'))assert.equal(profile.rounds.slice(1).reduce((n,r)=>n+r.bytes,0),0);
  if(process.argv.includes('--context-loss')){
   const states=[];
   for(let i=0;i<4;i++){
    await run("window.rigGL=[...qaContexts].find(g=>g.canvas.width===1536);window.ext=rigGL.getExtension('WEBGL_lose_context');ext.loseContext();0");
    for(const lost of [true,false]){
     if(!lost)await run('ext.restoreContext();0');
     assert.ok(await run('new Promise(resolve=>{let i=0;const id=setInterval(()=>{if(rigGL.isContextLost()==='+lost+'){clearInterval(id);resolve(true)}else if(++i>80){clearInterval(id);resolve(false)}},50)})'));
     const result=await run(`(async()=>{
      const start=CKArmour.stats().draws,prior=CKArmour.stats().cpu?.casts||0;
      for(let j=0;j<${lost?2:90};j++){
       await new Promise(resolve=>requestAnimationFrame(resolve));
       for(const e of crowd){e.face+=.08;e.walk+=.2;e.vx=88;}
       const ok=CKArmour.prepare(crowd,j/60,false,{scene:'ctf',world:{width:3200,height:1800},mounted:()=>['','pony','steve',''][${i}],winner:()=>false});
       if(ok&&!crowd.every(k=>CKArmour.has(k)))throw Error('missing actor');
       if(!ok)throw Error('live rig unavailable');
      }
      return {...CKArmour.stats(),delta:CKArmour.stats().draws-start,cpuDelta:(CKArmour.stats().cpu?.casts||0)-prior}
     })()`);
     states.push(result);save('crowd-recovery.json',{states,errors});
     assert.equal(result.cpuFault,'');assert.ok(lost?result.delta===0&&result.cpuDelta>=100:result.delta>=9000&&result.cpuDelta===0);assert.equal(result.renderer,lost?'fallback':'webgl2');
    }
   }
   assert.deepEqual(errors,[]);
  }
  return;
 }
 await require('./wardrobe-audit.cjs')({OUT,errors,run,save});
};