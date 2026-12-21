// Render the actual game rig to a transparent recovery sheet. No save mutations.
const fs=require('fs'),path=require('path');
module.exports=async({OUT,run,errors,software})=>{
 const test=()=>{
  const canvas=document.createElement('canvas'),size=320;
  canvas.width=9*size;canvas.height=4*size;
  const c=canvas.getContext('2d',{willReadFrequently:true}),coverage=[];
  for(let r=0;r<4;r++)for(let k=0;k<9;k++){
   c.save();c.translate(k*size,r*size);
   const name=['Mabel','Alf','Pip'][r],q=[0,0,.01,Math.PI/2,Math.PI,Math.PI*1.5,0,Math.PI/2,Math.PI*1.5][k];
   const scenery=['dray','kettle','membrane','grating','orders','sack','pail','winch','counter'][k];
   const ok=r===3?CKChapterArt.detail(c,[{scenery,x:160,y:160,scale:62.5,turn:[-.29,-.16,0,0,0,0,0,-.24,0][k],color:'#c84156'}]):
     CKTournamentArt.cook(c,name,160,288,256,q,k*.42,{carry:k>=6});
   if(!ok)throw Error('Missing '+r+'/'+k);
   c.restore();
   const pixels=c.getImageData(k*size,r*size,size,size).data;
   let count=0,border=0;
   for(let i=0;i<size*size;i++)if(pixels[4*i+3]>50){
    count++;
    if(i%size===0||i%size===size-1||i<size||i>=size*(size-1))border++;
   }
   coverage.push({r,k,count,border});
  }
  const data=canvas.toDataURL().split(',')[1];
  c.globalCompositeOperation='destination-over';c.fillStyle='#402635';c.fillRect(0,0,canvas.width,canvas.height);
  return {data,review:canvas.toDataURL().split(',')[1],coverage,stats:CKArmour.stats()};
 };
 const {data,review,...report}=await run('('+test.toString()+')()');
 for(const [name,src] of Object.entries({sheet:data,review}))fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(src,'base64'));
 console.log(report.stats,report.coverage.length);
 fs.writeFileSync(path.join(OUT,'review.json'),JSON.stringify({...report,errors},null,2));
 const bad=report.coverage.filter(d=>d.count<800||d.border);
 if(errors.length||bad.length||report.stats.renderer!==(software?'fallback':'webgl2'))throw Error(JSON.stringify({bad,errors,renderer:report.stats}));
};

