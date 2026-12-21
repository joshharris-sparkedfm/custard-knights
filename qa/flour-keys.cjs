const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({run,OUT,errors,software})=>{
 await run(`(async()=>{
  CK.toMenu();CK.freeze(true);
  const art=CKTournamentArt;
  // decode() can hang on an offscreen surface even after a successful draw.
  for(let i=0;i<120&&!art.nightShift.naturalWidth;i++)await new Promise(r=>setTimeout(r,35));
  if(!art.nightShift.naturalWidth)throw Error('Bakery plate unavailable');
  const c=document.createElement('canvas');c.width=1000;c.height=560;
  window.keysShot=(t,quiet)=>{
   CKStoryScenes.render(c,t,{id:'rind',phase:'keys',drawKnight:art.drawKnight,reducedMotion:quiet});
   return c.toDataURL('image/webp',.98).split(',')[1];
  };
 })()`);
 const shot=async(t,quiet=false)=>run('keysShot('+t+','+quiet+')');
 for(const t of [0,1.5,3.4,4.7,5.25,5.3,5.45,6.5,8,10,12,13,14.5]){
  const image=await shot(t);fs.writeFileSync(path.join(OUT,'keys-'+t+'.webp'),Buffer.from(image,'base64'));
 }
 const a=await shot(5.25);await shot(14.2);const b=await shot(5.25);
 assert.ok(a===b,'seek changed a frame');
 assert.ok((await shot(3.1,true))===(await shot(5.9,true)),'quiet frame moved');
 const stats=await run('CKArmour.stats()');
 assert.equal(stats.renderer,software?'fallback':'webgl2');assert.ok(!stats.cpuFault);
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--reel')){
  for(let i=0;i<360;i++){
   fs.writeFileSync(path.join(OUT,'shot-'+String(i).padStart(3,'0')+'.webp'),Buffer.from(await shot(i/24),'base64'));
  }
 }
 console.log(stats.renderer,'13 poses, repeat seek, reduced motion');
};
