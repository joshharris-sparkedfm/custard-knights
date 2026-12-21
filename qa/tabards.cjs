// Inspect the same models used on the field with the role gear fitted.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({OUT,run,errors})=>{
 await run("CK.toMenu();CK.freeze(true);0");
 const rows=[];
 for(const view of ['front','rear','mounted','guard','aim','wade']){
  const result=await run(`(()=>{
   const view='${view}',sheet=document.createElement('canvas'),c=sheet.getContext('2d');
   sheet.width=1400;sheet.height=970;
   const jobs=['vanguard','ranger','engineer','support'],houses=['custardia','rice','angel'];
   const mount=view==='mounted'?'pony':'',checks=[];
   c.fillStyle='#1b1520';c.fillRect(0,0,1400,970);
   c.font='24px "Lilita One",sans-serif';c.textAlign='center';c.fillStyle='#ffe5b0';
   c.fillText(view.toUpperCase(),106,46);
   jobs.forEach((name,j)=>c.fillText(name.toUpperCase(),350+j*300,46));
   houses.forEach((house,i)=>{
    const h=CKMassBattle.houses[house],top=70+i*300;
    c.fillStyle=h.color;c.fillText(h.short.toUpperCase(),106,top+150);
    const cast=jobs.map((role,id)=>{
     const u=CKFactionArt.uniform(house,role,'bot-'+(3+id));
     return {id,kit:{...u,visor:'closed'},house,regimentRole:role,regimentBot:true,emblem:u.emblem,cape:u.cape,
      face:view==='rear'?-1.18:view==='aim'?(i===1?0:Math.PI):1.2,color:h.color,blade:u.blade,
      blocking:view==='guard',factionSpriteCache:true,wpn:role==='ranger'?{kind:'bow'}:null,nock:view==='aim'&&role==='ranger'?1:0,
      waterDepth:view==='wade'?1:0,lightX:1520,lightY:750,walk:1.7,vx:view==='mounted'?210:0,vy:0};
    });
    cast.forEach((actor,j)=>{
     if(!CKArmour.prepare([actor],1.7,true,{scene:'ctf',mounted:()=>mount,winner:()=>false}))throw Error('actor failed');
     const x=350+j*300;
     c.clearRect(x-149,top+2,298,296);
     c.save();c.translate(x,top+216);CKArmour.draw(c,actor,mount?37:54,false);c.restore();
     const a=c.getImageData(x-149,top+2,298,296).data;
     let total=0,edge=0;
     for(let k=3;k<a.length;k+=4)if(a[k]>120){
      total++;const n=k>>2;
      if(n%298===0||n%298===297||n<298||n>=298*295)edge++;
     }
     checks.push({house,role:actor.regimentRole,total,edge});
     c.save();c.globalCompositeOperation='destination-over';
     const g=c.createRadialGradient(x,top+140,20,x,top+154,182);
     g.addColorStop(0,view==='wade'?'#37788c':'#635050');g.addColorStop(1,'#281f2b');
     c.fillStyle=g;c.fillRect(x-149,top+2,298,296);c.restore();
    });
   });
   return {view,checks,image:sheet.toDataURL(),stats:CKArmour.stats()};
  })()`);
  const {image,...row}=result;
  fs.writeFileSync(path.join(OUT,view+'.png'),Buffer.from(image.split(',')[1],'base64'));
  rows.push(row);
  assert.equal(row.stats.renderer,'webgl2');
  console.log(view,row.checks.filter(x=>x.edge||x.total<3000));
 }
 fs.writeFileSync(path.join(OUT,'tabards.json'),JSON.stringify({rows,errors},null,2));
 assert.deepEqual(errors,[]);
 assert.ok(rows.every(row=>row.checks.every(x=>x.total>=3000&&x.edge===0)));
};