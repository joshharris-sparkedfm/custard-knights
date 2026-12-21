// Every suit on every house at one inspection pose per suit. The older
// --grid checks add several mounted views of the separate parts.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function inspect(house,start,limit,mount,keys,face){
 const grid=CK.cosmeticGrid();
 const total=keys.reduce((n,k)=>n*grid[k].length,1);
 const count=Math.min(limit,total-start),cols=32,side=100;
 const canvas=document.createElement('canvas');
 canvas.width=cols*side;canvas.height=Math.ceil(count/cols)*side;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 let low=Infinity,high=0,fringe=0;
 const issues=[];
 for(let base=0;base<count;base+=80){
  const actors=[];
  for(let i=base;i<Math.min(base+80,count);i++){
   const index=start+i;
   let n=index;
   const suit={};
   for(const k of keys){
    suit[k]=grid[k][n%grid[k].length];n=Math.floor(n/grid[k].length);
   }
   const {helm,plume,metal,visor,blade,cape,emblem}=suit;
   actors.push(CK.mkKnight({id:1,house,kit:{helm,plume,metal,visor},blade,cape,emblem,
    color:{custardia:'#ce4137',rice:'#329da1',angel:'#c44178'}[house],
    face,vx:0,vy:0,walk:0}));
  }
  if(!CKArmour.prepare(actors,1,false,{mounted:()=>mount,winner:()=>false}))throw Error('Cast unavailable');
  actors.forEach((actor,k)=>{
   const i=base+k;
   c.setTransform(1,0,0,1,i%cols*side+50,Math.floor(i/cols)*side+(mount?75:71));
   if(!CKArmour.draw(c,actor,mount?13:15,false))throw Error('Missing outfit '+(start+i));
  });
 }
 c.resetTransform();
 const {data}=c.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<count;i++){
  const x=i%cols*side,y=Math.floor(i/cols)*side;
  let area=0,edge=0;
  for(let r=0;r<side;r++){
   let at=((y+r)*canvas.width+x)*4+3;
   for(let k=0;k<side;k++,at+=4){
    const a=data[at];if(!a)continue;
    if(!r||!k||r===side-1||k===side-1){edge++;if(a<100)fringe++;}
    if(a>=100)area++;
   }
  }
  if(area<400||edge)issues.push({index:start+i,area,edge});
  low=Math.min(low,area);high=Math.max(high,area);
 }
 c.globalCompositeOperation='destination-over';c.fillStyle='#39273a';c.fillRect(0,0,canvas.width,canvas.height);
 const stats=CKArmour.stats();
 return {total,count,low,high,fringe,issues,renderer:stats.renderer,cache:stats.outfits,
  image:canvas.toDataURL('image/jpeg',.91).split(',')[1]};
}

module.exports=async({run,OUT,errors,houses})=>{
 const mount=process.argv.includes('--pony')?'pony':process.argv.includes('--steve')?'steve':null;
 const keys=['metal','visor','plume','helm','cape','emblem','blade'];
 const face=process.argv.includes('--reverse')?4.38:1.24;
 const grid=await run('CK.cosmeticGrid()');
 const axes=Object.fromEntries(keys.map(k=>[k,grid[k]]));
 const pages=[],size=960;
 let total=1,checked=0;
 for(let start=0;start<total;start+=size){
  for(const house of houses){
   const {image,...record}=await run('('+inspect+')('+JSON.stringify(house)+','+start+','+size+','+JSON.stringify(mount)+','+JSON.stringify(keys)+','+face+')');
   total=record.total;checked+=record.count;
   const file=house+'-'+String(start).padStart(6,'0')+'.jpg';
   fs.writeFileSync(path.join(OUT,file),Buffer.from(image,'base64'));
   pages.push({file,house,start,...record});
  }
  fs.writeFileSync(path.join(OUT,'outfits.json'),JSON.stringify({mount,axes,face,checked,pages,errors}));
  if(start%(10*size)===0)console.log(checked,'checked',new Date().toISOString());
 }
 const issues=pages.flatMap(p=>p.issues);
 console.log(checked,'suits',pages.length,'pages',issues.length,'issues');
 assert.equal(checked,total*houses.length);
 assert.equal(issues.length,0);
 assert(pages.every(p=>p.renderer==='webgl2'&&!p.fringe&&p.cache<=128));
 assert.deepEqual(errors,[]);
};
