'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Repaint each actor separately at the production transform to separate
// their opaque pixels from the carpet shadows. Keep room for overdraw.
function meter(){
 const draw=CKArmour.draw;
 const pad=48,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const poses=[];let capture=false;
 CKArmour.draw=function(c,e,r,f){
  const painted=draw(c,e,r,f);
  if(!capture||!painted||![31,32,33,55].includes(e.id))return painted;
  const {width:w,height:h}=c.canvas;
  if(canvas.width!==w+pad*2||canvas.height!==h+pad*2){canvas.width=w+pad*2;canvas.height=h+pad*2}
  const m=c.getTransform();
  ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.translate(pad,pad);ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
  draw(ctx,e,r,f);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let left=w,right=0,top=h,bottom=0;
  const actor=poses.push({id:e.id,pixels})-1;
  for(let p=3;p<pixels.length;p+=4){
   if(pixels[p]<128)continue;
   const x=(p>>2)%canvas.width-pad,y=Math.floor((p>>2)/canvas.width)-pad;
   left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  if(left>right||top>bottom)throw Error('Missing actor '+e.id);
  poses[actor].edge=Math.min(left,top,w-1-right,h-1-bottom);
  return painted;
 };
 const measure=()=>{
  let shared=0;
  const last=poses.pop();
  if(!last||poses.length!==2)throw Error('Expected three performers');
  for(let p=3;p<last.pixels.length;p+=4){
   if(last.pixels[p]>127&&(poses[0].pixels[p]>127||poses[1].pixels[p]>127))shared++;
  }
  return {shared,edge:Math.min(last.edge,...poses.map(o=>o.edge))};
 };
 window.hallTest=(house,blade,t,n)=>{
  const p=CK.loadProfile(1);
  Object.assign(p,{house,blade,helm:['great','horned','kettle','roosterCrown'][n],plume:['feather','brush','flame','mohawk'][n]});
  poses.length=0;
  const group=!document.getElementById('friendsRoute').hidden;
  capture=true;
  if(group)CK.companyFrame(t,[0,.625,1.25,4][n]);else CK.portraitFrame(t);
  capture=false;
  const result=measure();
  poses.length=0;
  return {group,house,blade,t,...result};
 };
 window.releaseMeter=()=>{CKArmour.draw=draw;poses.length=0;};
}
module.exports=async({run,OUT,snap,send,sleep,errors})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run("CK.toMenu();CK.freeze(true);0");
 await run('('+meter.toString()+')()');
 const all=[];
 for(const house of ['custardia','rice','angel']){
  for(const blade of await run('CK.cosmeticGrid().blade')){
   const rows=await run(`[0,1.9,4.6,6.7].map((t,n)=>hallTest('${house}','${blade}',t,n))`);
   all.push(...rows);
   if(blade==='steel'||blade==='spoon'||blade==='goldenWhisk'){
    await run(`hallTest('${house}','${blade}',1.3,0)`);
    await snap(house+'-'+blade);
   }
  }
 }
 if(await run("!!CK.companyFrame")){
  await run("document.getElementById('tFriends').click();0");await sleep(200);
  for(const house of ['custardia','rice','angel']){
   for(const blade of await run('CK.cosmeticGrid().blade')){
    const rows=await run(`[0,1.9,4.6,6.7].map((t,n)=>hallTest('${house}','${blade}',t,n))`);
    all.push(...rows);
    if(blade==='steel')await snap(house+'-party');
   }
  }
 }
 await run('releaseMeter();0');
 fs.writeFileSync(path.join(OUT,'poses.json'),JSON.stringify(all));
 console.log('total',all.length,'overlap',all.filter(r=>r.shared).length,'max',Math.max(...all.map(r=>r.shared)),'clearance',Math.min(...all.map(r=>r.edge)));
 assert.deepEqual(errors,[]);
 if(!process.argv.includes('--record-only')){
  assert.equal(all.length,168);
  assert.ok(all.every(r=>r.shared===0&&r.edge>=0));
 }
};
