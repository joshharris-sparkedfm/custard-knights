'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Set up an empty woodpile with one working barricade. Use real wave
// order, keyboard contact and a deliberate second bash by the wall.
function stage(){
 CK.toMenu();document.getElementById('quickHorde').click();CK.freeze(true);
 const g=CK.G(),s=g.horde;
 s.wave=4;s.seed=136;s.wood=3;
 CKHorde.build(s,s.sites[0]);
 CK.draw();
 return CKHorde.forecast(s).map(r=>!!r.bundle);
}
function flock(){
 const g=CK.G(),s=g.horde;
 s.time=.001;
 for(let n=0;n<350&&s.hatched!==6;n++)CK.adv(1);
 if(s.hatched!==6)throw Error('No runner');
 const bird=s.hens.find(b=>b.id===6);
 // Isolate it for the swing. The rest of the wave is still pending.
 s.hens=[bird];s.spawnIn=4;s.show=0;
 for(const e of g.ents)Object.assign(e,{x:e.human?878:260,y:e.human?440:480+e.id*46,vx:0,vy:0,face:0});
 CK.adv(72);CK.draw();
 const canvas=document.createElement('canvas');
 canvas.width=1120;canvas.height=270;
 const c=canvas.getContext('2d');c.fillStyle='#35202a';c.fillRect(0,0,1120,270);
 const rows=[0,Math.PI*.5,Math.PI,Math.PI*1.5].map((face,i)=>({...bird,face,id:i+200,vx:0,vy:0,walk:0}));
 if(!CKArmour.prepare(rows,1,true,{mounted:()=>'bird',winner:()=>false,beat:CK.combatBeat}))throw Error('cast');
 rows.forEach((b,i)=>{
  c.setTransform(1,0,0,1,140+280*i,199);
  if(!CKArmour.draw(c,b,78,true))throw Error('bird');
 });
 CK.draw();
 return {x:bird.x,bundle:!!bird.bundle,renderer:CKArmour.stats().renderer,img:canvas.toDataURL().split(',')[1]};
}
function bash(stoke){
 const g=CK.G(),s=g.horde,e=g.ents[0],p=s.sites[0];
 if(stoke){
  s.hens=[];CK.adv(72);
  Object.assign(e,{x:p.x,y:p.y,vx:0,vy:0,face:0});
 }
 CK.freeze(false);CK.keys.KeyE=true;CK.keys.Space=true;
 CK.adv(1);CK.keys.KeyE=CK.keys.Space=false;CK.adv(9);CK.freeze(true);CK.draw();
 return [e.swingKind,s.wood,s.earned,s.kindling,p.fuel,s.hens.some(b=>b.bundle)];
}
module.exports=async({OUT,errors,run,snap,software})=>{
 const forecast=await run('('+stage+')()');
 await snap('forecast');
 const {img,...bird}=await run('('+flock+')()');
 fs.writeFileSync(path.join(OUT,'runner.png'),Buffer.from(img,'base64'));
 await snap('intercept');
 const early=await run('('+bash+')(false)');await snap('dry');
 const stoke=await run('('+bash+')(true)');await snap('stoke');
 console.log('flight',forecast,bird);console.log('interception',early,stoke);
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.deepEqual(forecast,[false,true,false]);
 assert.equal(bird.renderer,software?'fallback':'webgl2');
 assert.ok(bird.bundle);
 assert.deepEqual(early,['bash',1,1,'dry',0,false]);
 assert.deepEqual(stoke,['bash',0,1,'spent',4,false]);
};
