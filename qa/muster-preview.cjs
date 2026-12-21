// Only local practice and a throwaway profile. Exercise the real radio groups.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
module.exports=async({send,run,snap,sleep,OUT,errors,software})=>{
 const baseline=process.argv.includes('--record-only');
 const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 await size(1280,720);
 await run(`(()=>{
  CK.toMenu();
  window.hall=document.querySelector('.ck-battle-setup');
  window.pick=(k,id)=>hall.querySelector('[data-pick='+k+'] [data-piece="'+id+'"]').click();
  window.poses=[]; window.skipCast=false;

  const prepare=CKArmour.prepare;
  CKArmour.prepare=function(actors,t,detail,opt){
   if(detail&&actors.length&&actors.every(e=>e.regimentRole)){
    if(skipCast)return false;
    poses.push(actors.map(e=>({house:e.house,local:e.human===1,role:e.regimentRole,gear:e.wpn?.kind,angle:e.face,metal:e.kit.metal})));
   }
   return prepare.apply(this,arguments);
  };
  CK.massBattle().open();window.hall=document.querySelector('.ck-battle-setup');
 })()`);
 const rows=[];
 for(const [house,role,width,height] of [['custardia','vanguard',1280,720],['rice','ranger',1600,900],['angel','engineer',800,600],['angel','support',390,844],['rice','vanguard',800,500],['custardia','support',1920,1080]]){
  await size(width,height);
  await run(`pick('house','${house}');pick('role','${role}');hall.scrollTop=0`);
  await sleep(1700);
  await snap(house+width);
  const stats=await run(`(()=>{
   const row=hall.querySelector('[data-pick=role]');
   return {overflow:hall.scrollWidth-hall.clientWidth,start:hall.querySelector('.ck-primary').getBoundingClientRect().bottom,party:poses.filter(a=>a.length===4).at(-1),count:poses.length,
    role:row.querySelector('[aria-checked=true]').dataset.piece,art:[...row.querySelectorAll('img')].map(c=>{
     return c.complete&&c.naturalWidth===240&&c.naturalHeight===240;
    })};
  })()`);
  if(!baseline){
   // A detached GPU bitmap can contain pixels while its on-screen card
   // stays blank. Sample helmet highlights from the final composite too.
   const data=fs.readFileSync(path.join(OUT,house+width+'.png')).toString('base64');
   stats.visible=await run(`(async()=>{
    const img=new Image();img.src='data:image/png;base64,${data}';await img.decode();
    const stage=document.createElement('canvas');stage.width=img.width;stage.height=img.height;
    const ctx=stage.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
    return [...hall.querySelectorAll('[data-pick=role] img')].map(c=>{
     const {x,y,width:w,height:h}=c.getBoundingClientRect();
     const pixels=ctx.getImageData(x+.32*w,y+.14*h,w*.36,h*.54).data;
     let seen=0;
     for(let i=0;i<pixels.length;i+=4)if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>182)seen++;
     return seen;
    });
   })()`);
   assert(stats.visible.every(n=>n>15),width+' composite pixels '+stats.visible);
  }
  rows.push({house,width,height,...stats});
  if(!baseline){
   assert.equal(stats.role,role);
   assert.equal(stats.art.length,4);
   assert(stats.art.every(Boolean));
   assert(stats.party.every(e=>e.house===house&&e.local));
   assert.equal(stats.party[1].gear,'bow');
   assert(stats.overflow<2);
   if(width>=390)assert(stats.start<=height+1,stats.start+' at '+width);
  }
 }
 await sleep(200);
 if(!baseline){
  assert.equal(await run('poses.length'),rows.at(-1).count);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const previous=await run("poses.length");
  await run("pick('house','rice');pick('role','engineer')");
  await sleep(550);
  assert.equal(await run("poses.length"),previous+1);
  assert.equal(await run("poses.at(-1)[0].house"),'rice');
  await run("skipCast=true;pick('house','angel')");
  await sleep(250);await snap('fallback');
  assert.equal(await run("hall.querySelectorAll('[data-pick=role] img:not([hidden])').length"),0);
  await run("skipCast=false;pick('role','support')");
  await sleep(450);
  assert.equal(await run("hall.querySelectorAll('[data-pick=role] img:not([hidden])').length"),4);
 }
 fs.writeFileSync(path.join(OUT,'checks.json'),JSON.stringify(rows,null,1));
 console.log(rows.map(r=>[r.width,r.start,r.count]),errors);
 assert.deepEqual(errors,[]);
};
