'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function poses(){
 const art=CKWatch,old=!art.workshop;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=768;
 const c=canvas.getContext('2d');
 const empty=()=>{},watch=art.install({alive:()=>false,angle:()=>0,sound:empty,spark:empty,float:empty,music:empty});
 const result=[];
 for(const img of [art.art,art.workshop].filter(Boolean)){
  for(let k=0;k<100&&!(img.complete&&img.naturalWidth);k++)await new Promise(r=>setTimeout(r,40));
  if(!img.naturalWidth)throw Error('unloaded art');
 }
 for(const [row,kind] of ['cannon','wall','trap'].entries()){
  for(let i=0;i<4;i++){
   const g={ents:Array.from({length:4},(_,id)=>({id,human:id===0?1:0,hitSet:[]})),grid:[],clock:10};
   art.reset(g,136);
   const s=g.horde,p=s.sites.find(q=>q.kind===kind);
   CKHorde.build(s,p);CKHorde.start(s);s.spawnIn=30;
   const hen=(dx,dy)=>s.hens.push({x:p.x+dx,y:p.y+dy,r:16,speed:80,walk:0,id:s.nextId++,hp:1,max:1,cd:0,lock:0,lane:1});
   if(kind==='wall'){
    p.hp=[12,7,3,1][i];if(i===3)hen(31,0);
   }else if(kind==='cannon'){
    if(i===1)hen(231,-219);
    if(i===2)hen(-177,197);
    if(i===3){p.hp=1;hen(275,0);}
   }else if(i){
    if(i===3)p.hp=1;
    hen(44,7);
   }
   const ticks=kind==='cannon'?[1,15,16,3][i]:kind==='trap'?[1,5,21,18][i]:[1,1,1,8][i];
   for(let j=0;j<ticks;j++){g.clock+=1/60;watch.step(g,1/60);}
   const x=i*256,y=row*256;
   const light=c.createLinearGradient(x,y,x+256,y+256);
   light.addColorStop(0,'#69443d');light.addColorStop(1,'#352a39');
   c.fillStyle=light;c.fillRect(x,y,256,256);
   c.save();c.beginPath();c.rect(x,y,256,256);c.clip();
   c.translate(x+128,y+162);c.scale(1.86,1.86);c.translate(-p.x,-p.y);
   const present=art.props(g).includes(p);
   let cell=-1;
   const draw=c.drawImage;
   c.drawImage=function(img,sx,sy,...args){
    if(img===art.workshop&&cell===-1)cell=sx/320+sy/320*8;
    return draw.call(this,img,sx,sy,...args);
   };
   if(present)art.paintProp(c,g,p,g.clock);
   if(!old&&kind==='cannon'&&i===3)art.paintShots(c,g,true);
   delete c.drawImage;
   c.restore();
   result.push({kind,i,hp:p.hp,present,cell,targets:s.shots.length});
  }
 }
 return {img:canvas.toDataURL('image/webp',.97).split(',')[1],result};
}
module.exports=async({OUT,errors,run})=>{
 const {img,result}=await run('('+poses.toString()+')()');
 fs.writeFileSync(path.join(OUT,'workshop.webp'),Buffer.from(img,'base64'));
 fs.writeFileSync(path.join(OUT,'workshop.json'),JSON.stringify(result,null,2));
 console.log(result.map(q=>q.cell).join(' '));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.ok(result.every(q=>q.present&&q.cell>=0));
 assert.deepEqual(result.slice(4).map(q=>q.cell),[48,49,50,62,51,52,53,63]);
 assert.equal(result[0].cell,0);
 assert.ok(result[1].cell>=19&&result[1].cell<=23);
 assert.ok(result[2].cell>=6&&result[2].cell<=11);
 assert.ok(result[3].cell>=24&&result[3].cell<48);
};
