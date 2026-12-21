'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function sheet(mount){
 const canvas=document.createElement('canvas'),w=346,h=325;
 canvas.width=w*5;canvas.height=h*3;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const cols=[['Ready',1],['Loose',.08],['Span',.52],['Nock',.88],['Guard',1]];
 const opts={mounted:()=>mount,winner:()=>false,beat:CK.combatBeat};
 const rows=[];
 for(const [j,[name,age]] of cols.entries()){
  const actors=['custardia','rice','angel'].map((house,i)=>CK.mkKnight({id:i+1,house,kit:{helm:'great',plume:'feather',visor:'closed',metal:'steel'},
   color:['#d44b42','#329da1','#c44178'][i],face:[.29,.98,-.47][i],vx:0,vy:0,walk:0,
   wpn:{kind:'crossbow',lvl:1,ammo:3},fired:'crossbow',firedAt:2-age*.95,blocking:j===4}));
  if(!CKArmour.prepare(actors,2,true,opts))throw Error('No cast');
  for(const [i,e] of actors.entries()){
   const x=w*j,y=h*i;
   c.setTransform(1,0,0,1,x+w/2,y+226);
   if(!CKArmour.draw(c,e,mount?43:60,false))throw Error('Missing crossbow');
   c.resetTransform();
   const {data}=c.getImageData(x,y,w,h);
   let area=0,edge=0;
   for(let n=0;n<w*h;n++)if(data[n*4+3]>30){
    area++;if(n%w===0||n%w===w-1||n<w||n>=w*(h-1))edge++;
   }
   rows.push({name,i,area,edge});
   c.fillStyle='#ffdd91';c.textAlign='center';c.font='23px "Lilita One"';
   c.fillText(name,x+w/2,y+300);
  }
 }
 c.globalCompositeOperation='destination-over';
 c.fillStyle='#32202c';c.fillRect(0,0,canvas.width,canvas.height);
 return {image:canvas.toDataURL().split(',')[1],rows,renderer:CKArmour.stats().renderer};
}
module.exports=async({OUT,run,errors})=>{
 await run('CK.toMenu();CK.freeze(true);0');
 for(const mount of ['','pony','steve']){
  const result=await run('('+sheet+')('+JSON.stringify(mount)+')');
  const {image,rows,renderer}=result;
  fs.writeFileSync(path.join(OUT,(mount||'foot')+'.png'),Buffer.from(image,'base64'));
  console.log(mount||'foot',renderer,Math.min(...rows.map(r=>r.area)),rows.filter(r=>r.edge).length);
  assert.equal(renderer,process.argv.includes('--software')?'fallback':'webgl2');
  assert(rows.every(r=>r.area>1000&&!r.edge));
 }
 assert.deepEqual(errors,[]);
};
