'use strict';
const assert=require('node:assert/strict');
// Stage a runner between the oven and a hen, then use ordinary local inputs.
function exercise(){
 CK.toMenu();document.getElementById('quickHorde').click();
 CK.freeze(false);
 const g=CK.G(),s=g.horde,[me,...crew]=g.ents;
 s.wave=4;s.time=.001;CK.adv(2);
 s.spawnIn=0;CK.adv(1);s.spawnIn=0;CK.adv(1);
 const [,hen,runner]=s.hens;
 if(runner.type!=='runner'||hen.type!=='hen')throw Error('unexpected hatch order');
 s.hens=[runner,hen];s.spawnIn=4;s.show=0;
 crew.forEach((e,i)=>Object.assign(e,{x:966,y:290+i*160,vx:0,vy:0}));
 Object.assign(me,{x:290,y:440,face:0,vx:0,vy:0});
 Object.assign(runner,{x:364,y:440,lane:1});Object.assign(hen,{x:470,y:440,lane:1});
 CK.keys.KeyE=true;CK.keys.Space=true;
 CK.adv(1);CK.keys.Space=false;CK.keys.KeyE=false;
 CK.freeze(true);CK.draw();
}
module.exports=async({run,errors,snap,software})=>{
 await run('('+exercise+')()');
 const frames=[];
 for(const [label,count] of [['ready',0],['flight',8],['land',15]]){
  const row=await run(`(()=>{
   CK.freeze(false);if(${count})CK.adv(${count});CK.freeze(true);CK.draw();
   const g=CK.G(),e=g.ents[0],s=g.horde;
   return {kind:e.swingKind,score:e.score,kills:s.kills,wood:s.wood,hp:s.oven.hp,
    birds:s.hens.map(b=>[b.type,b.hp,Math.round(b.x),!!b.shove,CKArmour.has(b)]),renderer:CKArmour.stats().renderer};
  })()`);
  frames.push(row);console.log(label,JSON.stringify(row));
  await snap(label);
 }
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 const [first,fly,end]=frames;
 assert.equal(first.kind,'bash');
 assert.equal(fly.birds[0][1],2);
 assert(fly.birds[0][2]>first.birds[0][2]+22&&fly.birds[0][3]);
 assert.deepEqual(end.birds.map(b=>b.slice(0,2)),[['runner',1]]);
 assert.equal(end.kills,1);assert.equal(end.score,1);
 for(const row of frames){
  assert.equal(row.wood,10);assert.equal(row.hp,36);
  assert(row.birds.every(b=>b[4]));
  assert.equal(row.renderer,software?'fallback':'webgl2');
 }
};
