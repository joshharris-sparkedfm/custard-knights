'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function study(){
 CK.toMenu();CK.freeze(true);
 const art=CKArmour,canvas=document.createElement('canvas');canvas.width=1440;canvas.height=960;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const cast=['custardia','rice','angel'].map((house,i)=>CK.mkKnight({id:i+1,house,face:1.78,
   color:['#bb384d','#347983','#f5709c'][i],emblem:'star',blade:'steel',cape:'trim',
   kit:{helm:['great','riceGuard','crest'][i],plume:'feather',visor:'closed',metal:i===0?'gold':'steel'}}));
 const opts={mounted:()=>'',winner:()=>false};
 const times=[[],[]];
 for(let k=0;k<21;k++){
  c.clearRect(0,0,1440,960);
  const t=2.4+(k-20)*.02,start=performance.now();
  if(!art.prepare(cast,t,true,opts))throw Error('no armour');
  for(let j=0;j<3;j++){
   c.save();c.translate(j*480+240,320);
   if(!art.draw(c,cast[j],108))throw Error('knight');
   c.restore();
  }
  const mid=performance.now();
  if(!art.visitor(c,240,901,381,{load:'spoon',turn:-.32,t,reach:.35}))throw Error('visitor');
  if(!art.cook(c,'Mabel',720,901,390,0,t,{turn:.46}))throw Error('cook');
  if(!art.cook(c,'Pip',1200,895,370,0,t,{turn:-.6}))throw Error('child');
  if(k>3){times[0].push(mid-start);times[1].push(performance.now()-mid);}
 }
 const coverage=[];
 for(let y=0;y<2;y++)for(let x=0;x<3;x++){
  const bytes=c.getImageData(x*480,y*480,480,480).data;
  let visible=0,edge=0,partial=0;
  for(let i=3;i<bytes.length;i+=4){
   if(bytes[i]>90)visible++;
   if(bytes[i]>0&&bytes[i]<255)partial++;
   const p=i>>2;
   if(p<480||p>=480*479||p%480===0||p%480===479)edge=Math.max(edge,bytes[i]);
  }
  coverage.push({visible,partial,edge});
 }
 const transparent=canvas.toDataURL().split(',')[1];
 c.globalCompositeOperation='destination-over';c.fillStyle='#302236';c.fillRect(0,0,1440,960);
 return {img:canvas.toDataURL('image/webp',.96).split(',')[1],transparent,coverage,stats:art.stats(),
  median:times.map(list=>+list.sort((a,b)=>a-b)[8].toFixed(2))};
}
module.exports=async({run,OUT,errors,software})=>{
 const {img,transparent,...data}=await run('('+study.toString()+')()');
 for(const [file,s] of [['cast.webp',img],['cast.png',transparent]])fs.writeFileSync(path.join(OUT,file),Buffer.from(s,'base64'));
 fs.writeFileSync(path.join(OUT,'cast.json'),JSON.stringify(data,null,2));
 console.log(data.median,data.stats.renderer,JSON.stringify(data.coverage));
 assert.deepEqual(errors,[]);
 assert.equal(data.stats.renderer,software?'fallback':'webgl2');
 assert.ok(!data.stats.cpuFault);
 for(const actor of data.coverage)assert.ok(actor.visible>20000&&!actor.edge);
};
