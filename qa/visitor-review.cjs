const fs=require('fs'),path=require('path');
module.exports=async({OUT,run,software,errors})=>{
 const test=()=>{
  const canvas=document.createElement('canvas'),size=384;
  canvas.width=6*size;canvas.height=4*size;
  const c=canvas.getContext('2d',{willReadFrequently:true}),cells=[];
  const draw=CKTournamentArt.visitor||CKArmour.visitor;
  for(let j=0;j<4;j++)for(let k=0;k<6;k++){
   const t=k*.47,reach=k===1?.56:k===2?1:0,crouch=k===2?.85:0;
   const pose={t,turn:[-.54,-.811,-.64,.27,.87,.67][k],walk:k>3?(k===4?1.44:4.4):0,load:['','spoon','bun'][j],look:Math.sin(t*2.7),reach,crouch};
   c.save();c.translate(k*size,j*size);
   let ok;
   if(j===3){
    const scenery=['cushion','relic','saucer','dray','kettle','membrane'][k];
    ok=CKChapterArt.detail(c,[{scenery,x:192,y:192,scale:75,color:'#ae2d46'}]);
   }else ok=draw(c,192,332,288,pose);
   if(!ok)throw Error('Missing pose '+j+'/'+k);
   c.restore();
   const data=c.getImageData(k*size,j*size,size,size).data;
   let count=0,edge=0;
   for(let n=0;n<size*size;n++)if(data[n*4+3]>90){
    count++;if(n<size||n%size===0||n%size===size-1||n>=size*(size-1))edge++;
   }
   cells.push({j,k,count,edge});
  }
  const png=canvas.toDataURL().split(',')[1];
  c.globalCompositeOperation='destination-over';c.fillStyle='#a57870';c.fillRect(0,0,canvas.width,canvas.height);
  return {png,paper:canvas.toDataURL().split(',')[1],cells,stats:CKArmour.stats()};
 };
 const {png,paper,...info}=await run('('+test.toString()+')()');
 for(const [key,img] of Object.entries({png,paper}))fs.writeFileSync(path.join(OUT,key+'.png'),Buffer.from(img,'base64'));
 fs.writeFileSync(path.join(OUT,'cast.json'),JSON.stringify({...info,errors},null,2));
 const bad=info.cells.filter(d=>d.edge||d.count<1000);
 console.log(info.stats,bad,errors);
 if(errors.length||bad.length||info.stats.renderer!==(software?'fallback':'webgl2'))throw Error('Visitor art');
};
