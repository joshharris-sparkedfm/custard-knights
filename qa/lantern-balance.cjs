if(require.main===module&&require('../scripts/battle-runtime.cjs').relaunchIfNeeded('balance'))return;
const core=require('../game/mass-battle.js'),fs=require('node:fs');
const count=Number(process.argv[3]??1);
if(!Number.isInteger(count)||count<1||count>100)throw Error('Expected 1 to 100 sweeps');
let previous;
for(let attempt=1;attempt<=count;attempt++){
const rows=[];
for(const n of [4,20,50])for(const seed of n===50?[123,429,670,12,99,851,217,777]:[123,429,670]){
 const s=core.create({mode:'siege',teamSize:n,seed});
 let launches=0;
 for(let k=0;k<36002&&s.status==='playing';k++){
   const d=s.delivery;core.step(s,1/60);
   if(!d&&s.delivery)launches++;
 }
 const row={n,seed,launches,sec:Math.round(s.elapsed),cause:s.finishReason,team:s.winner,keeps:s.castles.map(c=>Math.round(c.hp)),stores:s.castles.map(c=>Math.round(c.supplies))};
 rows.push(row);console.log(JSON.stringify(row));
}
require('node:assert/strict').ok(rows.every(r=>r.cause==='castle'||r.cause==='time'));
if(previous)require('node:assert/strict').deepEqual(rows,previous);
previous=rows;
console.log('Complete sweep',attempt);
}
fs.writeFileSync(process.argv[2],JSON.stringify(previous,null,2));
