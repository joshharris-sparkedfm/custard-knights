// Motion proof captured from the private desktop renderer with no game saves.
const fs=require('node:fs'),path=require('node:path');
module.exports=async({OUT,run,errors})=>{
 await run(`(()=>{
  CK.toMenu();CK.freeze(true);
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  c.width=1280;c.height=720;
  const houses=['custardia','rice','angel'],inks=['#ffca63','#97ddff','#ff9ab8'];
  const names=['Custard Knights','Rice Pudding','Angel Delight'];
  const troupe=houses.map((house,id)=>{
   const u=CKFactionArt.uniform(house,'ranger','bot-'+id);
   return {id,house,kit:u,cape:u.cape,emblem:u.emblem,regimentRole:'ranger',regimentBot:true,color:inks[id],wpn:{kind:'bow'},blade:'steel',mount:['','pony','steve'][id]};
  });
  const bg=ctx.createLinearGradient(0,0,0,720);
  bg.addColorStop(0,'#241822');bg.addColorStop(.68,'#52313a');bg.addColorStop(1,'#190f1b');
  window.studyArchers=frame=>{
   const t=frame/30,phase=t%3;
   const ease=n=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,n)));
   ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
   const text=(x,y,s,z,color)=>{ctx.font=z+'px "Lilita One",sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,x,y)};
   text(640,70,'Custard Knights',46,'#ffe4ab');
   text(640,112,'Archery study   /   Private Beta 55',24,'#ebbf8e');
   for(const e of troupe){
    e.face=.2+.42*Math.cos(t*2*Math.PI/3)+Math.PI*ease((t-2.35)/.98)+Math.PI*ease((t-5.12)/.87);
    e.nock=phase<1.6?ease((phase-.38)/.96):0;
    e.walk=t*6;e.vx=e.mount?152:0;e.vy=0;
    e.fired=phase>=1.6?'bow':null;e.firedAt=t-phase+1.6;
    e.blocking=phase>=2.28&&phase<2.89;
   }
   if(!CKArmour.prepare(troupe,t,true,{mounted:e=>e.mount,winner:()=>false,scene:'ctf'}))throw Error('No 3D archers');
   troupe.forEach((e,i)=>{
    const x=220+i*420,r=i===0?94:75;
    const g=ctx.createRadialGradient(x,364,4,x,364,217);
    g.addColorStop(0,inks[i]+'48');g.addColorStop(1,inks[i]+'00');ctx.fillStyle=g;ctx.fillRect(x-220,142,440,450);
    // A soft studio contact shadow under the feet and the two saddles.
    ctx.save();ctx.translate(x,559);ctx.scale(1,.154);
    const shadow=ctx.createRadialGradient(0,0,5,0,0,i===1?165:120);
    shadow.addColorStop(0,'#160b16c0');shadow.addColorStop(1,'#160b1600');
    ctx.fillStyle=shadow;ctx.fillRect(-170,-170,340,340);ctx.restore();
    ctx.save();ctx.translate(x,560-r*.72);CKArmour.draw(ctx,e,r,false);ctx.restore();
    text(x,627,names[i],29,inks[i]);
    text(x,659,['On foot','Bramble','Steve'][i],19,'#ecd5c4');
   });
   return c.toDataURL('image/jpeg',.96).split(',')[1];
  };
  return true;
 })()`);
 for(let f=0;f<180;f++){
  const frame=await run('studyArchers('+f+')');
  fs.writeFileSync(path.join(OUT,String(f).padStart(3,'0')+'.jpg'),Buffer.from(frame,'base64'));
 }
 if(errors.length)throw Error(JSON.stringify(errors));
 console.log('180 rendered poses');
};
