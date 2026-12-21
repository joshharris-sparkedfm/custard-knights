'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,run,errors,software})=>{
 const baseline=process.argv.includes('--record-only');
 await run(`(()=>{
  CK.toMenu();CK.freeze(true);CK.presentationSettings({flash:true,shake:1});
  const art=CKTournamentArt;
  const sheets=[...art.theft,...art.halfway,...art.return,...art.supper];
  const original=CanvasRenderingContext2D.prototype.drawImage;
  window.flatCuts=0;
  CanvasRenderingContext2D.prototype.drawImage=function(page,...args){
   if(sheets.includes(page))flatCuts++;
   return original.call(this,page,...args);
  };
  document.getElementById('tCinema').click();
  return true;
 })()`);
 const shots=[];
 for(const [id,title,node,phase,start] of [
  ['theft','Theft','banquet','intro',14],['halfway','Bridge','guard','consequence',1.5],
  ['return','Return','rind','homecoming',3],['supper','Supper','rind','homecoming',24.5]
 ]){
  const data=await run(`(async()=>{
   const art=CKTournamentArt,seek=document.querySelector('#cinemaSeek');
   document.getElementById('cinema${title}').click();
   for(let i=0;i<100&&seek.disabled;i++)await new Promise(r=>setTimeout(r,50));
   if(seek.disabled)throw Error('Did not load ${title}: '+cinemaLine.textContent);
   seek.step='any';
   const story=document.createElement('canvas');story.width=1000;story.height=560;
   const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=810;
   const c=sheet.getContext('2d'),opts={id:'${node}',phase:'${phase}',sharedBun:true,vow:'spoon',drawKnight:art.drawKnight,drawSteve:art.drawSteve};
   const sample=t=>{seek.value=t;seek.dispatchEvent(new Event('input'));};
   const counts=[],lines=[];
   for(const [i,t] of [.14,1.7,2.86,4.6].entries()){
    const before=flatCuts;
    sample(t);c.drawImage(cinemaFrame,i*480,0,480,270);
    lines.push(cinemaLine.textContent);
    const mid=flatCuts;
    CKStoryScenes.render(story,${start}+t,opts);c.drawImage(story,i*480,270,480,270);
    counts.push([mid-before,flatCuts-mid]);
   }
   const stats=CKArmour.stats();
   const last=cinemaFrame.toDataURL();sample(.14);sample(4.6);
   const repeat=last===cinemaFrame.toDataURL();
   const fixed={...opts,reducedMotion:true};
   const hold=t=>{CKStoryScenes.render(story,${start}+t,fixed);return story.toDataURL()};
   const still=hold(1.16)===hold(1.24);
   for(const [i,t] of [.96,2.27,3.62,4.94].entries()){
    sample(t);c.drawImage(cinemaFrame,i*480,540,480,270);
   }
   const img=sheet.toDataURL('image/webp',.95).split(',')[1];
   return {counts,lines,repeat,still,img,stats};
  })()`);
  fs.writeFileSync(path.join(OUT,id+'.webp'),Buffer.from(data.img,'base64'));delete data.img;
  if(process.argv.includes('--preview-reel')){
   for(let i=0;i<120;i++){
    const jpg=await run(`(()=>{
     cinemaSeek.value=${i}/24;
     cinemaSeek.dispatchEvent(new Event('input'));
     return cinemaFrame.toDataURL('image/jpeg',.96).split(',')[1];
    })()`);
    const frame=String(shots.length*120+i).padStart(4,'0');
    fs.writeFileSync(path.join(OUT,'frame'+frame+'.jpg'),Buffer.from(jpg,'base64'));
   }
  }
  shots.push({id,...data});
  console.log(id,data.counts.flat().join(''),data.repeat,data.still,data.stats.renderer);
 }
 const emergency=baseline?null:await run(`(async()=>{
  const art=CKTournamentArt,rig=CKArmour,live=rig.liveRig;
  const films=[art.theft,art.halfway,art.return,art.supper];
  const c=document.createElement('canvas').getContext('2d');
  const before=flatCuts;
  let decoded=0;
  try{
   for(const img of films.flat())Object.defineProperty(img,'naturalWidth',{configurable:true,get(){decoded++;return 0;}});
   await Promise.all(films.map(art.prepareFilm));
  }finally{for(const img of films.flat())delete img.naturalWidth;}
  try{
   rig.liveRig=()=>false;
   for(const film of films){
    await art.prepareFilm(film);
    if(!art.closeup(c,.47,film))throw Error('emergency film unavailable');
   }
  }finally{rig.liveRig=live;}
  art.doorstep.decode=()=>new Promise(()=>{});
  for(const btn of [cinemaTheft,cinemaSupper,cinemaBridge,cinemaReturn])btn.click();
  for(let i=0;i<100&&cinemaSeek.disabled;i++)await new Promise(r=>setTimeout(r,50));
  delete art.doorstep.decode;
  return {decoded,drawn:flatCuts-before,latest:!cinemaSeek.disabled&&cinemaLine.textContent.includes('Pip')&&cinemaReturn.getAttribute('aria-pressed')==='true'};
 })()`);
 fs.writeFileSync(path.join(OUT,'inserts.json'),JSON.stringify({shots,emergency,errors},null,2));
 assert.deepEqual(errors,[]);
 if(baseline)return;
 assert.deepEqual(emergency,{decoded:0,drawn:4,latest:true});
 for(const shot of shots){
  assert.ok(shot.lines.every(Boolean)&&shot.still&&shot.repeat,shot.id);
  assert.ok(shot.counts.flat().every(n=>n===0),shot.id);
  assert.ok(!shot.stats.cpuFault&&(software?shot.stats.cpu?.casts>0:shot.stats.renderer==='webgl2'));
 }
};
