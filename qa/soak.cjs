const fs=require('node:fs'),path=require('node:path');
module.exports=async({evalJs,OUT,sleep,chromePid,packaged=false})=>{
 const minutes=Number(process.env.CK_SOAK_MINUTES||60);
 if(!Number.isFinite(minutes)||minutes<0.1||minutes>180)throw Error('CK_SOAK_MINUTES must be between 0.1 and 180');
 const report=process.env.CK_SOAK_REPORT||path.join(OUT,'soak-status.json');
 const state={status:'running',startedAt:new Date().toISOString(),plannedMinutes:minutes,nodePid:process.pid,chromePid,engine:packaged?'Electron with packaged game assets and muted output':'Chrome headless, real-time rendering, audio graph active; speakers muted',completedMatches:[],samples:[]};
 const save=()=>fs.writeFileSync(report,JSON.stringify({...state,updatedAt:new Date().toISOString()},null,2));
 const maps=['courtyard','frost','factory','dungeon','roof','bog'],modes=['ffa','teams','lks','kotp','heist','race','flags','hotpie'];
 // Rotate the starting map by one for each eight-mode tour. Adding the
 // entire round index used to revisit just 16 out of 48 distinct pairs.
 const cycle=Array.from({length:maps.length*modes.length},(_,i)=>({
  map:maps[(i%modes.length+Math.floor(i/modes.length))%maps.length],mode:modes[i%modes.length]
 }));
 if(new Set(cycle.map(r=>r.mode+'/'+r.map)).size!==48)throw Error('Incomplete arena tour');
 let round=0,lastFrame=0;
 const begin=async()=>{const options={...cycle[round%cycle.length],players:0,length:packaged?45:180,diff:'spicy',chaosSpeed:'fast'};round++;await evalJs(`Object.assign(CK.cfg,${JSON.stringify(options)});CK.start();0`);};
 try{
  await evalJs(`window.soakQA={frames:0,maxFrameGap:0,last:performance.now(),errors:[],gaps:[],lost:0,restored:0};
   addEventListener('error',e=>soakQA.errors.push(String(e.message)));
   addEventListener('unhandledrejection',e=>soakQA.errors.push(String(e.reason)));
   for(const key of ['contextlost','webglcontextlost'])document.addEventListener(key,()=>soakQA.lost++,true);
   for(const key of ['contextrestored','webglcontextrestored'])document.addEventListener(key,()=>soakQA.restored++,true);
   requestAnimationFrame(function tick(now){
    const delta=now-soakQA.last;
    if(delta>100&&soakQA.gaps.length<32){
     const game=CK.G();
     soakQA.gaps.push({frame:soakQA.frames,delta,mode:game?.mode,map:game?.mapKey,roundId:game?.roundId,over:!!game?.over,time:game?.time});
    }
    soakQA.frames++;soakQA.maxFrameGap=Math.max(soakQA.maxFrameGap,delta);soakQA.last=now;requestAnimationFrame(tick);
   });0`);
  await begin();save();console.log('SOAK_STARTED '+report);
  const deadline=Date.now()+minutes*60000;
  while(Date.now()<deadline){
   await sleep(Math.min(10000,deadline-Date.now()));
   const sample=await evalJs(`({roundId:CK.G().roundId,map:CK.G().mapKey,mode:CK.G().mode,over:CK.G().over,timeLeft:CK.G().time,voices:CK.audioStats().active,renderer:window.CKArmour?.stats(),frames:soakQA.frames,maxFrameGapMs:soakQA.maxFrameGap,errors:soakQA.errors.slice(),stalls:soakQA.gaps.splice(0),lost:soakQA.lost,restored:soakQA.restored,heapBytes:performance.memory?performance.memory.usedJSHeapSize:null})`);
   state.samples.push({at:new Date().toISOString(),...sample});save();
   if(packaged&&sample.renderer?.renderer!=='webgl2')throw Error('Unexpected character fallback');
   if(sample.errors.length)throw Error('Browser errors: '+sample.errors.join('; '));
   if(sample.frames<=lastFrame)throw Error('Animation frames stopped');lastFrame=sample.frames;
   if(sample.voices>64)throw Error('Audio voice limit exceeded');
   if(sample.over){state.completedMatches.push({roundId:sample.roundId,map:sample.map,mode:sample.mode});await begin();save();}
  }
  state.coveredPairs=new Set(state.completedMatches.map(v=>v.mode+'/'+v.map)).size;state.status='passed';state.finishedAt=new Date().toISOString();save();
  fs.writeFileSync(path.join(OUT,'summary.md'),`# Real-time stability soak\n\nCompleted ${minutes} real minutes with ${state.completedMatches.length} completed matches and automatic rematches. No captured browser errors, stopped animation frames or audio voice-limit violations.\n\nEngine: ${state.engine}. This does not certify physical controllers, minimum hardware or different-network multiplayer.\n`);
  console.log('SOAK_PASS '+report);
 }catch(error){state.status='failed';state.error=String(error.stack||error);state.finishedAt=new Date().toISOString();save();throw error;}
};
