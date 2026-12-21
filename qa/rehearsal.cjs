'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,run,errors,software})=>{
 const scenes=await run(`(async()=>{
  CK.toMenu();CK.freeze(true);
  const art=CKTournamentArt;
  const sheets=[art.roostReserve,art.shed,art.yard,art.causeway,art.crossing,art.pantry,art.bakehouse,art.nightShift,art.supperTable,art.place,...art.halfway,...art.return,...art.supper];
  for(let i=0;i<100&&!sheets.every(a=>a.complete&&a.naturalWidth);i++)await new Promise(r=>setTimeout(r,40));
  if(!sheets.every(a=>a.complete&&a.naturalWidth))throw Error('Missing film plates');
  const stage=document.createElement('canvas');stage.width=1000;stage.height=560;
  window.rehearse=(id,phase,times,vow,detail)=>{
   const sheet=document.createElement('canvas');const width=detail?800:400;
   sheet.width=times.length*width;sheet.height=width*.56;
   const ctx=sheet.getContext('2d'),records=[];
   for(const t of times){
    const cast=[];
    const opts={id,phase,sharedBun:true,vow,drawSteve:art.drawSteve,
     drawKnight:(c,p)=>{cast.push({role:p.role,x:p.x,y:p.y,scale:p.scale,boy:p.boy,guardName:p.guardName,tray:p.tray,serve:p.serve,rolls:p.rolls});return art.drawKnight(c,p)}};
    CKStoryScenes.render(stage,t,opts);
    ctx.drawImage(stage,records.length*width,0,width,sheet.height);
    const cue=CKStoryScenes.captions(id,phase,t,true,vow);
    records.push({t,cast,line:cue?.text});
   }
   const stats=CKArmour.stats();
   return {records,image:sheet.toDataURL('image/webp',.94).split(',')[1],stats};
  };
  return Object.entries(CKStoryScenes.scenes).flatMap(([id,p])=>Object.keys(p).map(phase=>[id,phase,CKStoryScenes.duration(id,phase)]));
 })()`);
 const rows=[];
 for(const [id,phase,duration] of scenes){
  const times=[.1,duration*.34,duration*.68,duration-.15];
  const {records,image,stats}=await run('rehearse('+JSON.stringify(id)+','+JSON.stringify(phase)+','+JSON.stringify(times)+',"spoon")');
  fs.writeFileSync(path.join(OUT,id+'-'+phase+'.webp'),Buffer.from(image,'base64'));
  assert.ok(!stats.cpuFault);
  rows.push({id,phase,duration,records,stats});
 }
 const props={};
 for(const [name,id,phase,times,vow] of [
  ['winch','steve','outro',[6.9,9.1]],['prison','rind','intro',[2,8.9,13.8]],
  ['son','rind','outro',[9.34,9.72,10.71,11.45]],['lift','rind','finale',[.5,4.76,7.9]],
  ['offer','rind','outro',[12.1,14.19,15.63,17.54]],
  ['serve','rind','homecoming',[17.04,17.9,18.62,19.4]],['lunch','rind','homecoming',[19.6,21.7,24.35],'bridge']
 ]){
  const {records,image}=await run('rehearse('+JSON.stringify(id)+','+JSON.stringify(phase)+','+JSON.stringify(times)+','+JSON.stringify(vow||null)+',true)');
  fs.writeFileSync(path.join(OUT,name+'.webp'),Buffer.from(image,'base64'));
  props[name]=records;
 }
 fs.writeFileSync(path.join(OUT,'props.json'),JSON.stringify(props,null,2));
 fs.writeFileSync(path.join(OUT,'rehearsal.json'),JSON.stringify({rows,errors},null,2));
 const stats=rows.at(-1).stats;
 console.log(rows.length,'scenes',rows.length*4,'frames',stats.renderer,stats.cpu?.casts);
 assert.ok(software?stats.cpu?.casts>0:stats.renderer==='webgl2');
 assert.deepEqual(errors,[]);
};
