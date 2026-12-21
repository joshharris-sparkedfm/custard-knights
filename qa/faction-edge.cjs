'use strict';
// Start a few steps from each corner, run into the boundary, then dash.
// Exercise the normal collision pass and camera without touching profile data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({send,run,fieldImage,OUT,errors})=>{
 const rows=[];
 await run("CK.toMenu();tFactionBattle.click();0");
 for(const [width,height,mode] of [[640,480,'brawl'],[799,600,'ctf'],[800,600,'ctf'],[959,600,'brawl'],[960,600,'siege'],[1119,680,'brawl'],[1120,680,'siege'],[1280,720,'ctf']]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await run(`(async()=>{
   const qa=CK.massBattle().qa;qa.startPractice({mode:'${mode}',teamSize:4,role:'vanguard'});qa.captureMode(true);
   for(let i=0;i<100&&!CKFactionArt.landscape('${mode}');i++)await new Promise(r=>setTimeout(r,40));
  })()`);
  for(const [x,y] of [[80,269],[80,1531],[3120,1531],[3120,269]]){
   const row=await run(`(()=>{
    const qa=CK.massBattle().qa,s=qa.practiceState(),p=s.players.find(p=>!p.bot);
    Object.assign(p,{x:${x},y:${y},hp:p.maxHp,alive:true,dashCooldown:0,vx:0,vy:0,stun:0});
    const command={moveY:${y<900?-1:1},dash:true};
    for(let i=0;i<10;i++){
     qa.captureStep(.13,{[p.humanId]:command});command.dash=false;
    }
    const {camera,zoom,mapWidth}=qa.aimState();
    const X=(p.x-camera.x)*zoom+innerWidth/2,Y=(p.y-camera.y)*zoom+innerHeight/2;
    const overlap=['.ck-battle-bottom','.ck-battle-objective','.ck-battle-score','.ck-battle-tools'].filter(sel=>{
     const r=document.querySelector(sel).getBoundingClientRect();
     return r.width&&r.height&&r.left<X+22&&r.right>X-22&&r.top<Y+6&&r.bottom>Y-58*zoom;
    });
    return {x:p.x,y:p.y,X,Y,zoom,mapWidth,alive:p.alive,overlap};
   })()`);
   rows.push({width,height,mode,...row});
   // Resizing can asynchronously clear the canvas while captureMode pauses RAF.
   await run(`(async()=>{
    for(let k=0;k<2;k++){await new Promise(requestAnimationFrame);CK.massBattle().qa.captureStep(0,{});}
    await new Promise(requestAnimationFrame);
   })()`);
   row.colours=await fieldImage([width,x,y].join('-'));
   assert.ok(row.colours>=80,'Unpainted view '+[width,x,y]);
  }
 }
 fs.writeFileSync(path.join(OUT,'corners.json'),JSON.stringify({rows,errors},null,2));
 console.log('corners',rows.length,'bounds',Math.min(...rows.map(p=>p.y)),Math.max(...rows.map(p=>p.y)),'overlaps',rows.filter(r=>r.overlap.length).length);
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 for(const row of rows){
  assert.ok(row.alive&&row.y>=236&&row.y<=1564,JSON.stringify(row));
  assert.deepEqual(row.overlap,[]);
  if(row.X>row.width-row.mapWidth-44&&row.Y>row.height/2)
   assert.ok(row.height-row.Y>82+row.mapWidth*9/16+6,JSON.stringify(row));
 }
};
