'use strict';
// node --expose-gc qa/long-runs.cjs <new jsonl file> [--sample]
// One game world for the whole run. Only the local inputs and the final
// presentation are replaced. Rounds end when the simulation calls endMatch.
const fs=require('node:fs'),sim=require('../tests/arena-sim.cjs');
const frontGame=require('../game/mass-battle.js');
function schedule(){
 const arena=[],front=[],rand=sim.seeded(149);
 for(const mode of ['ffa','teams','lks','kotp','heist','race','flags','hotpie'])
 for(const map of sim.maps)for(const size of ['classic','roomier'])
 for(const diff of ['easy','medium','hard','steve'])for(let players=1;players<=4;players++)
  arena.push({mode,map,size,diff,players,length:90,seed:13007+arena.length*7919});
 // Spread each setting across the memory samples.
 for(let i=arena.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));[arena[i],arena[j]]=[arena[j],arena[i]];
 }
 for(const mode of ['ctf','brawl','siege'])for(const size of [4,20,50])
 for(const level of Object.keys(frontGame.difficulties))
  front.push({mode,size,level,seed:11+front.length*7919});
 return {arena,front};
}
function checkPlayer(e,width,top,height){
 if(!Number.isFinite(e.x)||!Number.isFinite(e.y)||!Number.isFinite(e.vx)||!Number.isFinite(e.vy)||
    !Number.isFinite(e.hp)||!Number.isFinite(e.score))throw Error('Non-finite knight '+e.id);
 if(e.x<0||e.x>=width||e.y<top||e.y>=height)throw Error('Outside floor '+e.id+' at '+e.x+','+e.y);
}
function scan(objects){
 for(const e of objects)for(const k in e)if(Number.isNaN(e[k]))throw Error('NaN in '+k+' at '+e.id);
}
function untilFinished(done,tick,limit){
 let frames=0;
 while(frames<limit&&!done())tick(++frames);
 if(!done())throw Error('Round never finished after '+frames+' frames');
 return frames;
}
function openArena(){
 const signature='function humanInput(n,ent){';
 const a=sim.open(undefined,source=>{
  if(source.split(signature).length!==2)throw Error('Local input moved');
  return source.replace(signature,signature+'if(globalThis.drive)return globalThis.drive(n,ent);');
 });
 a.world.endMatch=()=>{a.G.over=true;};
 return a;
}
function playArena(a,job){
 const {seed,mode,map,size,diff,players,length}=job;
 a.random(sim.seeded(seed));
 Object.assign(a.cfg,{players,mode,map,arenaSize:size,diff,length,chaosSpeed:'normal',bots:'full',teamSplit:false});
 a.newGame(false);a.initArenaChaos();
 const g=a.G,humans=g.ents.filter(e=>e.human).length,driven=new Set();
 if(humans!==players||g.arenaSize!==size||g.mapKey!==map||g.mode!==mode)throw Error('Actual arena differs from requested settings');
 const width=g.grid[0].length*a.T,height=a.OY+g.grid.length*a.T;
 // Separate, deterministic local players pursue the nearest rival, with a
 // different rhythm for each seat. Exercise swings, blocks, dashes and heavies.
 a.world.drive=(n,e)=>{
  driven.add(n);
  let x=0,y=0,d=Infinity;
  for(const foe of g.ents){
   if(e===foe||foe.dead||foe.falling>0||e.team&&e.team===foe.team)continue;
   const dx=foe.x-e.x,dy=foe.y-e.y,r=dx*dx+dy*dy;
   if(r<d){x=dx;y=dy;d=r;}
  }
  const len=Math.sqrt(d)||1,beat=(g.stats.frames+n*17+seed)%120;
  const heavy=d<18000&&beat>=40&&beat<70;
  return {mx:x/len,my:y/len,atk:d<12000&&beat%15<4&&!heavy,heavy,dash:d>13000&&beat===4,block:beat>100,faceTo:Math.atan2(y,x)};
 };
 const frames=untilFinished(()=>g.over,frame=>{
  a.update(1/60);
  if(!Number.isFinite(g.clock)||!Number.isFinite(g.time))throw Error('Non-finite arena clock');
  for(const e of g.ents)checkPlayer(e,width,a.OY,height);
  if(frame%60===0||g.over){scan(g.ents);for(const k of ['shots','pickups','bombs','mines','bees'])if(Array.isArray(g[k]))scan(g[k]);}
 },(length+30)*60);
 if(driven.size!==players)throw Error('Some local seats were not driven');
 return {frames,humans,driven:driven.size,clock:g.clock,actions:g.stats.swings.h};
}
function playFront(job){
 const s=frontGame.create({mode:job.mode,teamSize:job.size,difficulty:job.level,seed:job.seed});
 if(s.players.length!==job.size*2||s.mode!==job.mode||s.difficulty!==job.level)throw Error('Wrong Front settings');
 const frames=untilFinished(()=>s.status!=='playing',frame=>{
  frontGame.step(s,1/30,{});
  if(!Number.isFinite(s.elapsed)||!Number.isFinite(s.time))throw Error('Non-finite Front clock');
  for(const e of s.players)checkPlayer(e,s.world.width,0,s.world.height);
  if(frame%30===0){scan(s.players);scan(s.projectiles);}
 },30*(s.duration+600));
 if(!s.finishReason)throw Error('Front stopped without a result');
 return {frames,clock:s.elapsed,why:s.finishReason,scores:s.scores};
}
async function run(file,sample){
 if(!file||!global.gc)throw Error('Use node --expose-gc and a new output file');
 const fd=fs.openSync(file,'wx'),write=value=>fs.writeSync(fd,JSON.stringify(value)+'\n');
 const game=openArena(),plan=schedule();
 let bad=0;
 const memory=async(kind,count)=>{
  await new Promise(resolve=>setImmediate(resolve));
  global.gc();
  const {rss,heapUsed,external,arrayBuffers}=process.memoryUsage();
  write({kind,count,rss,heapUsed,external,arrayBuffers});
  fs.fsyncSync(fd);
  console.log(kind,count,'heap',heapUsed,'rss',rss,'failures',bad);
 };
 try{
  write({kind:'start',at:new Date().toISOString(),sample,version:process.version});
  for(const [kind,jobs] of Object.entries(plan)){
   await memory(kind,0);
   const max=sample?(kind==='arena'?8:1):jobs.length;
   for(let i=0;i<max;i++){
    const job=jobs[i],start=Date.now();
    try{
     const result=kind==='arena'?playArena(game,job):playFront(job);
     write({kind,i,...job,...result,ms:Date.now()-start});
    }catch(err){
     bad++;write({kind,i,...job,error:err.message,at:err.stack.split('\n')[1]});
     if(bad>=8||sample)throw err;
    }
    if((i+1)%(kind==='arena'?24:6)===0||i===max-1)await memory(kind,i+1);
   }
  }
  write({kind:'end',at:new Date().toISOString(),bad});
  if(bad)process.exitCode=1;
 }finally{fs.closeSync(fd);}
}
if(require.main===module)run(process.argv[2],process.argv.includes('--sample')).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={openArena,playArena,playFront,schedule,untilFinished,checkPlayer};
