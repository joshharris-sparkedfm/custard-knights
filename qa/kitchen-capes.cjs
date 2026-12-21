'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function inspect(turn=false){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 c.width=1440;c.height=1080;
 const poses=['','pony','steve'],houses=['custardia','rice','angel'];
 const capes=['checker','teaTowel','trim','burntToast'];
 ctx.fillStyle='#251927';ctx.fillRect(0,0,c.width,c.height);
 for(const [row,mount] of poses.entries()){
  const actors=capes.map((cape,i)=>CK.mkKnight({id:50+i,color:'#a32733',cape,house:houses[row],face:turn?-.07-(row*4+i)*Math.PI/6:-1.62,walk:.7,vx:row?120:0,blade:'steel'}));
  CKArmour.prepare(actors,1.53,true,{mounted:()=>mount,winner:()=>false});
  for(const [i,e] of actors.entries()){
   ctx.save();ctx.translate(360*i,360*row);
   ctx.beginPath();ctx.rect(0,0,360,360);ctx.clip();
   ctx.translate(180,row?252:260);
   if(!CKArmour.draw(ctx,e,row?57:90))throw Error('Missing cape '+e.cape);
   ctx.restore();
  }
 }
 return {image:c.toDataURL().split(',')[1],renderer:CKArmour.stats().renderer};
}
module.exports=async({OUT,run,errors,software,send,sleep,snap})=>{
 const data=await run('('+inspect.toString()+')()');
 fs.writeFileSync(path.join(OUT,'cloth.png'),Buffer.from(data.image,'base64'));
 assert.equal(data.renderer,software?'fallback':'webgl2');
 const turn=await run('('+inspect.toString()+')(true)');
 fs.writeFileSync(path.join(OUT,'turn.png'),Buffer.from(turn.image,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:process.argv.includes('--small')?800:1280,height:process.argv.includes('--small')?600:720,deviceScaleFactor:1,mobile:false});
 await run("CK.toMenu();CK.freeze(false);document.getElementById('tWardrobe').click();0");
 const saved=await run("CK.loadProfile(1).cape");
 for(const cape of ['teaTowel','burntToast']){
  const result=await run(`(()=>{
   const el=document.querySelector('[data-w=cape] [data-v=${cape}]');
   el.click();el.scrollIntoView({block:'center'});
   return {saved:CK.loadProfile(1).cape,back:document.querySelector('[data-look=back]').getAttribute('aria-pressed'),trial:el.classList.contains('trying')};
  })()`);
  assert.deepEqual(result,{saved,back:'true',trial:true});
  await sleep(620);await snap(cape);
 }
 if(!process.argv.includes('--baseline-cloth')){
  await run(`(()=>{
   const prepare=CKArmour.prepare;
   CKArmour.prepare=function(actors,t,detail,opts){
    if(detail&&actors.length===1&&actors[0].id===9){
     window.fit={ride:opts.mounted(actors[0]),face:actors[0].face};
    }
    return prepare.apply(this,arguments);
   };
  })()`);
  for(const [ride,look] of [['pony','front'],['pony','back'],['steve','front'],['steve','back'],['','front']]){
   const preview=await run(`(()=>{
    document.querySelector('[data-ride="${ride}"]').click();
    document.querySelector('[data-look="${look}"]').click();
    return {ride:document.querySelector('#wardMount [aria-pressed=true]').dataset.ride,look:document.querySelector('#wardTurn [aria-pressed=true]').dataset.look,saved:CK.loadProfile(1).cape};
   })()`);
   assert.deepEqual(preview,{ride,look,saved});
   await sleep(370);await snap((ride||'foot')+look);
   assert.equal(await run('window.fit?.ride'),ride);
  }
  await run("document.getElementById('cFlash').checked=true;document.getElementById('cFlash').dispatchEvent(new Event('change'));0");
  const faces=[];
  for(let i=0;i<9;i++){
   await run("document.querySelector('[data-look=turn]').click();0");
   await sleep(240);
   faces.push(await run('window.fit.face'));
  }
  assert.equal(new Set(faces).size,8);
  assert.equal(faces[0],faces[8]);
  await run("document.querySelector('[data-w=chick] [data-v=hen]').click();0");
  assert.ok(await run("document.getElementById('wardMount').hidden"));
 }
 assert.deepEqual(errors,[]);
 console.log('Verified collection trials and cloth poses',data.renderer);
};
