// Offline contingency frames from the actual game cast. Only used if WebGL2 is unavailable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,errors,run})=>{
 const actors=['stirling','rice','marshal','pink','recruit','steve','mounted','archer'];
 await run("CK.toMenu();CK.freeze(true);0");
 for(const role of actors){
  const data=await run(`(()=>{
   const role='${role}',sheet=document.createElement('canvas');
   const s=384;sheet.width=8*s;sheet.height=6*s;
   const c=sheet.getContext('2d'),art=CKTournamentArt;
   for(let j=0;j<6;j++)for(let i=0;i<8;i++){
    const face=i*Math.PI/4,stageTime=j===1?.21:j===2?.57:1.7;
    c.save();c.translate(s*i,s*j);c.beginPath();c.rect(0,0,s,s);c.clip();
    const x=192,y=319,walk=j===1?1.5:j===2?4.68:0;
    if(role==='steve')art.drawSteve(c,x,y,stageTime,1.73,!!walk,{face,peck:j===3?1:0,flutter:j===4?1:0});
    else art.drawKnight(c,{x,y,scale:role==='mounted'?1.92:2.91,
      role:role==='archer'?'rice':role==='mounted'?'recruit':role,face,stageTime,walk,
      color:({stirling:'#69b0a4',pink:'#e26b92',rice:'#f0dfc6',archer:'#f0dfc6',marshal:'#a9bcca'})[role]||'#ffd23f',
      plume:role==='stirling'?'#f0e9dd':'#c9915e',rideSteve:role==='mounted',
      archer:role==='archer'?{pull:Math.min(1,j/3),empty:j>=4}:null,
      block:role!=='archer'&&j===3,attack:role!=='archer'&&j===4,ceremony:role!=='archer'&&j===5});
    c.restore();
   }
   const stats=CKArmour.stats();
   if(${process.argv.includes('--software')}?(!stats.cpu?.casts||stats.cpuFault):stats.renderer!=='webgl2')throw Error(JSON.stringify(stats));
   return sheet.toDataURL('image/webp',.95).split(',')[1];
  })()`);
  const bytes=Buffer.from(data,'base64');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  fs.writeFileSync(path.join(OUT,role+'.webp'),bytes);
  console.log(role,bytes.length);
 }
 assert.deepEqual(errors,[]);
};