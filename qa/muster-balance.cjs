// Run whole 60 Hz matches in both roster orders. No teleports, shortened clocks or scripted victories.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [out,mode,number='2']=process.argv.slice(2);
const core=require('../game/mass-battle.js'),rows=[];
assert.ok(['ctf','brawl','siege'].includes(mode));
fs.mkdirSync(out,{recursive:true});
for(const size of [4,20,50])for(const seed of [123,429,670,12,99,851].slice(0,Number(number)))for(const reverse of [false,true]){
 const s=core.create({mode,teamSize:size,seed});
 if(reverse)s.players.push(...s.players.splice(0,size));
 let owner=null,peak=0,first=null,seconds=0;
 const rings={rice:0,custardia:0};
 for(let k=0;k<36002&&s.status==='playing';k++){
  core.step(s,1/60);
  if(s.bell.owner!==owner){
   owner=s.bell.owner;
   if(owner){rings[owner]++;if(!first)first=owner;}
  }
  if(owner&&k%6===0){
   let live=0;
   for(const p of s.players)if(p.alive&&p.team===owner&&p._intent==='flank')live++;
   peak=Math.max(live,peak);seconds+=live*.1;
  }
 }
 assert.equal(s.status,'finished');
 assert.ok(s.players.every(p=>Number.isFinite(p.x+p.y+p.hp)));
 const row={mode,size,seed,reverse,first,rings,peak,seconds:Math.round(seconds),result:s.winner,time:Math.round(s.elapsed),end:s.finishReason,score:s.scores};
 rows.push(row);console.log(JSON.stringify(row));
 fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(rows,null,2));
}
