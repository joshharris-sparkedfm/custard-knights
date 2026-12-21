'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Model a failed submission without exhausting the host machine. Only
// the isolated test window sees an injected error or a stepped clock.
async function exercise(){
 CK.toMenu();CK.freeze(true);CK.portraitFrame(1);
 const rig=CKArmour,gl=[...qaContexts].find(g=>g.canvas.width===1536);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=480;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=480;
 const pen=sheet.getContext('2d');
 pen.fillStyle='#302236';pen.fillRect(0,0,1440,480);
 const date=Date.now;
 let time=date(),checks=0,issue=0,attempts=0,creations=0,deletions=0,programs=0;
 const hit=(name,observe)=>{
  const call=gl[name];
  gl[name]=function(...args){observe();return call.apply(this,args)};
 };
 const rows=[];
 try{
  Date.now=()=>time;
  hit('drawElements',()=>attempts++);
  hit('createProgram',()=>programs++);
  hit('createBuffer',()=>creations++);
  hit('deleteBuffer',()=>deletions++);
  const actual=gl.getError.bind(gl);
  gl.getError=()=>{
   const real=actual();
   if(real!==gl.NO_ERROR)throw Error('Unexpected real GL error '+real);
   checks++;
   if(issue<=0)return gl.NO_ERROR;
   return issue--===2?gl.OUT_OF_MEMORY:gl.INVALID_OPERATION;
  };
  const draw=()=>{
   c.clearRect(0,0,480,480);
   if(!rig.visitor(c,240,419,381,{load:'spoon',turn:-.32,t:2.4,reach:.35}))throw Error('Failed to render');
  };
  const record=(name,dt=0,column)=>{
   time+=dt;draw();
   const {renderer,fault,outfits}=rig.stats();
   const rgba=c.getImageData(0,0,480,480).data;
   let covered=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>96)covered++;
   rows.push({name,renderer,fault,outfits,covered,attempts,checks,creations,deletions,programs,lost:gl.isContextLost()});
   if(column!=null)pen.drawImage(canvas,column*480,0);
  };
  const fail=()=>{
   issue=2;
   for(let i=0;i<181&&issue;i++)draw();
  };
  record('before',0,0);
  fail();
  record('fault',0,1);record('waiting',999);record('retry',1,2);
  fail();issue=500;
  record('second');record('first probe',1000);record('early',3999);
  record('second probe',1);record('third probe',16000);record('capped',120000);
  // A real restore must lift the retry cap, even if its first vertex
  // allocation fails. Arm the failure in the restoration event itself.
  issue=0;
  const ext=gl.getExtension('WEBGL_lose_context');
  const next=name=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('timeout '+name)),4000);
   gl.canvas.addEventListener(name,()=>{clearTimeout(timer);resolve()},{once:true});
  });
  const lost=next('webglcontextlost');ext.loseContext();await lost;
  await new Promise(resolve=>setTimeout(resolve,225));
  const restored=next('webglcontextrestored');ext.restoreContext();await restored;
  issue=2;record('upload failure');
  record('fresh program',1000);
  return {rows,img:sheet.toDataURL('image/webp',.96).split(',')[1]};
 }finally{
  Date.now=date;
  for(const key of ['getError','drawElements','createProgram','createBuffer','deleteBuffer'])delete gl[key];
 }
}
module.exports=async({OUT,run,errors})=>{
 const {rows,img}=await run('('+exercise.toString()+')()');
 fs.writeFileSync(path.join(OUT,'retry.webp'),Buffer.from(img,'base64'));
 fs.writeFileSync(path.join(OUT,'retry.json'),JSON.stringify({rows,errors},null,2));
 console.log(rows.map(r=>[r.name,r.renderer,r.attempts,r.covered].join(' ')).join('\n'));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 for(const r of rows){
  assert.ok(!r.lost&&r.covered>30000,r.name);
  if(!['upload failure','fresh program'].includes(r.name))assert.equal(r.programs,0);
  assert.equal(r.renderer,['before','retry','fresh program'].includes(r.name)?'webgl2':'fallback',r.name);
 }
 const [start,fault,wait,ready,again,first,early,second,third,capped,upload,fresh]=rows;
 assert.equal(upload.fault,'Mesh upload failed');
 assert.equal(upload.attempts,capped.attempts);
 assert.equal(fresh.programs,2);
 assert.equal(fresh.fault,'');
 assert.equal(fresh.covered,start.covered);
 assert.equal(start.covered,ready.covered);
 assert.equal(wait.attempts,fault.attempts);
 assert.equal(ready.attempts,wait.attempts+1);
 assert.equal(ready.fault,'');
 assert.equal(ready.creations,wait.creations+1);
 assert.equal(first.attempts,again.attempts+1);
 assert.equal(early.attempts,first.attempts);
 assert.equal(second.attempts,first.attempts+1);
 assert.equal(third.attempts,second.attempts+1);
 assert.equal(capped.attempts,third.attempts);
 assert.equal(capped.outfits,0);
 assert.ok(capped.deletions>=capped.creations);
};
