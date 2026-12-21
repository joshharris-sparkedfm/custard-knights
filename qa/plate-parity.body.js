// Runs inside the frozen renderer. Cover every cel and facing in each helm
// and visor atlas. Read back the same surface for both paths.
async ()=>{
 const grid=CK.cosmeticGrid(),frames=CK.spriteFrameCount();
 if(!await CK.sprLoadVisors())throw Error('Visors unavailable');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 CK.begin({humans:0});CK.sprites(true);
 const pixels=image=>{
  if(canvas.width!==image.width||canvas.height!==image.height){
   canvas.width=image.width;canvas.height=image.height;
  }
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0);
  return new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
 };
 const review=document.createElement('canvas');
 review.width=17*80;review.height=5*80*grid.helm.length*grid.visor.length;
 const sheet=review.getContext('2d');
 sheet.fillStyle='#624e70';sheet.fillRect(0,0,review.width,review.height);
 let checked=0;
 const initial=CK.spriteCache();
 const pick=(field,i)=>grid[field][i%grid[field].length];
 for(const visor of grid.visor)for(const helm of grid.helm){
  const reference=[],kits=[];
  CK.spriteCacheEnabled(false);
  for(let i=0;i<frames;i++){
   const kit={visor,helm};
   for(const key of ['plume','metal','color','cape','emblem','blade','pose'])kit[key]=pick(key,i+checked);
   const player=CK.mkKnight({id:42,kit,color:kit.color,cape:kit.cape,emblem:kit.emblem,blade:kit.blade,pose:kit.pose});
   kits.push(player);
   reference.push(pixels(CK.spriteCompose(player,i,visor==='open').image));
  }
  CK.spriteCacheEnabled(true);
  for(let i=0;i<frames;i++){
   const draw=()=>CK.spriteCompose(kits[i],i,visor==='open').image;
   const first=draw(),again=draw();
   const read=pixels(again);
   if(first!==again||read.length!==reference[i].length||read.some((v,n)=>v!==reference[i][n]))throw Error('Plate mismatch '+[visor,helm,i]);
   sheet.drawImage(again,(checked%17)*80,Math.floor(checked/17)*80,80,80);
   checked++;
  }
 }
 const stats=CK.spriteCache();
 if(stats.hits-initial.hits<checked||stats.bytes>stats.limit)throw Error('Cache hit or byte limit failure');
 CK.toMenu();
 return {frames,checked,stats,plates:review.toDataURL().split(",")[1]};
}
