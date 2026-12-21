'use strict';
// Real time and real bot simulation, with deliberate returns to the menu.
// This measures transitions and load. These are not completed matches.
const fs=require('node:fs'),path=require('node:path');
function install(){
 const t=window.tour={frames:0,last:performance.now(),gap:0,lost:0,errors:[]};
 addEventListener('error',e=>t.errors.push(String(e.message)));
 addEventListener('unhandledrejection',e=>t.errors.push(String(e.reason)));
 for(const name of ['contextlost','webglcontextlost'])document.addEventListener(name,()=>t.lost++,true);
 requestAnimationFrame(function tick(now){
  t.gap=Math.max(t.gap,now-t.last);t.frames++;t.last=now;requestAnimationFrame(tick);
 });
 t.leave=()=>{
  if(CK.massBattle().active())CK.massBattle().close();
  CK.toMenu();
  CK.freeze(false);
 };
 t.enter=({kind,mode,map})=>{
  if(kind==='front')CK.massBattle().qa.startPractice({mode,teamSize:50});
  else{
   Object.assign(CK.cfg,{map,mode,players:kind==='watch'?1:0,length:45,diff:'spicy',chaosSpeed:'fast'});
   CK.start(kind==='watch');
  }
 };
 t.poll=()=>{
  const front=CK.massBattle(),s=front.active()?front.qa.practiceState():null,g=CK.G();
  const sample={kind:s?'front':g.demo?'menu':g.horde?'watch':'brawl',
   mode:s?s.mode:g.mode,map:s?null:g.mapKey,count:s?s.players.length:g.ents.length,
   phase:g.horde?.phase,clock:s?s.elapsed:g.horde?g.horde.time:g.time,over:s?s.status!=='playing':!!g.over,
   lost:t.lost,errors:t.errors.slice(),frames:t.frames,gap:t.gap,renderer:CKArmour.stats().renderer,
   voices:CK.audioStats().active,heap:performance.memory?.usedJSHeapSize};
  t.gap=0;return sample;
 };
}
module.exports=async({evalJs,OUT,sleep,chromePid,packaged,errors})=>{
 const minutes=Number(process.env.CK_SOAK_MINUTES||60);
 if(!(minutes>=.1&&minutes<=180))throw Error('Invalid tour length');
 const report=path.join(OUT,'tour.json');
 const state={status:'running',startedAt:new Date().toISOString(),minutes,nodePid:process.pid,chromePid,packaged,visits:[]};
 const save=()=>fs.writeFileSync(report,JSON.stringify({...state,updatedAt:new Date().toISOString()},null,2));
 const deadline=Date.now()+minutes*60000;
 let frames=0;
 const maps=['courtyard','frost','factory','dungeon','roof','bog'];
 const modes=['ffa','teams','lks','kotp','heist','race','flags','hotpie'];
 try{
  await evalJs('('+install.toString()+')();0');save();
  for(let i=0;Date.now()<deadline;i++){
   const index=Math.floor(i/3);
   const visit=i%3===0?{kind:'front',mode:['siege','ctf','brawl'][index%3]}:
    i%3===1?{kind:'watch',mode:'teams',map:'courtyard'}:
     {kind:'brawl',mode:modes[index%8],map:maps[(index%8+Math.floor(index/8))%6]};
   state.visits.push(visit);visit.samples=[];save();
   await evalJs('tour.leave();0');await sleep(450);
   await evalJs('tour.enter('+JSON.stringify(visit)+');0');
   // Leave room for the 25-second construction period and the first attackers.
   for(let j=0;j<(visit.kind==='watch'?9:4);j++){
    await sleep(4000);
    const row=await evalJs('tour.poll()');
    const prev=visit.samples.at(-1);
    visit.samples.push(row);save();
    if(row.kind!==visit.kind||row.mode!==visit.mode||(visit.kind==='front'?row.count!==100:row.map!==visit.map))
     throw Error('Transition failed '+visit.kind);
    if(row.frames<=frames||prev&&!row.over&&prev.clock===row.clock)throw Error('Animation or game clock stopped');
    frames=row.frames;
    if(row.errors.length||errors.length||row.lost||row.voices>64||packaged&&row.renderer!=='webgl2')
     throw Error('Runtime fault '+JSON.stringify({row,errors}));
    if(j===8&&!visit.samples.some(v=>v.phase==='attack'))throw Error('No Horde attack');
    if(row.over||Date.now()>=deadline)break;
   }
  }
  await evalJs('tour.leave();0');
  state.status='passed';save();
 }catch(error){state.status='failed';state.error=String(error);save();throw error;}
};
