// Accelerate the normal 60 Hz sim. Countdown, seed, seat type and purchases are scripted.
const fs=require('node:fs'),path=require('node:path');
module.exports=async({OUT,errors,run,snap})=>{
 const data={errors,runs:[]};
 const study=process.argv.includes('--oven-seeds');
 const tactics=study?['watch','crew','fortify','crust','cream']:['watch','crew','fortify'];
 for(const seed of study?[136,334405,97118,81555552,23,1853687]:[136])for(const tactic of tactics){
  await run(`CK.toMenu();document.getElementById('quickHorde').click();CK.freeze(true);CK.G().horde.seed=${seed};
  if('${tactic}'!=='watch')CK.G().ents[0].human=0;
  0`);
  const rows=[];data.runs.push({seed,tactic,rows});
  for(let i=1;i<=15;i++){
   const row=await run(`(()=>{
    const g=CK.G(),s=g.horde;
    if(s.phase!=='build'||s.wave!==${i})throw Error('Unexpected state '+s.phase+' '+s.wave);
    if(!['watch','crew'].includes('${tactic}')){
      if('${tactic}'==='crust')CKHorde.choose(s,s.wave===6?0:2);
      if('${tactic}'==='cream')CKHorde.choose(s,s.wave===6?1:3);
      for(const site of [s.oven,s.sites[2],s.sites[0],s.sites[1],...s.sites.slice(3)])CKHorde.build(s,site);
    }
    s.time=.03;
    const wood=s.wood,oven=s.oven.hp,kills=s.kills,clock=g.clock;
    CK.adv(4);const boss=s.boss?.name;
    const breaches=[];let hp=oven;
    for(let j=0;j<160&&s.phase==='attack';j++){
     CK.adv(60);if(!${study}&&j%13===0)CK.draw();
     if(s.oven.hp<hp){
      hp=s.oven.hp;
      const pos=b=>[Math.round(b.x),Math.round(b.y)];
      breaches.push({t:j+1,hp,boss:s.boss&&pos(s.boss),crew:g.ents.map(e=>e.dead?null:pos(e)),
       flock:s.hens.filter(b=>b.x<355).map(b=>[b.type,...pos(b)])});
     }
    }
    return {wave:${i},breaches,boss,wood,hp:oven,after:s.oven.hp,kills:s.kills-kills,seconds:Math.round(g.clock-clock),phase:s.phase,alive:s.hens.length,pending:s.pending,deaths:g.ents.map(e=>e.deaths)};
   })()`);
   rows.push(row);if(!study||row.phase!=='build')console.log(seed,tactic,JSON.stringify({...row,breaches:row.breaches.length}));
   fs.writeFileSync(path.join(OUT,'tour.json'),JSON.stringify(data,null,2));
   if(row.phase==='lost'||row.phase==='won'||row.phase==='attack'){if(!study)await snap(tactic);break}
  }
 }
 if(errors.length||data.runs.some(r=>r.rows.some(x=>x.phase==='attack')))throw Error('Tour did not resolve');
};
