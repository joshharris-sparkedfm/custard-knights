async ()=>{
 const grid=CK.cosmeticGrid(),size=144,rows=['helm','plume','emblem','cape','blade','chick','helm','plume','helm','plume'];
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=8*size;canvas.height=rows.length*size;
 for(const [y,k] of rows.entries()){
  const variants=grid[k];if(variants.length>8)throw Error('Extend atlas for '+k);
  for(let start=0;start<variants.length;start+=4){
   const actors=variants.slice(start,start+4).map((v,i)=>{
    const e=CK.mkKnight({id:i+1,house:y>=8?'angel':y>=6?'rice':'custardia',color:'#e33239',plume:'#f83735',face:k==='cape'?-1.65:k==='emblem'?1.21:k==='blade'?1.97:k==='plume'?.55:1.23,kit:{helm:'great',visor:'closed',plume:'feather',metal:'steel'},emblem:'crown',blade:'steel',cape:'trim'});
    if(k==='chick'){e.chick=true;e.chickSkin=v}
    else if(k in e.kit)e.kit[k]=v;else e[k]=v;
    if(k==='emblem')e.blocking=true;
    return e;
   });
   if(!CKArmour.prepare(actors,0,true,{mounted:e=>e.chick?'bird':'',winner:()=>false}))throw Error('Could not render '+k);
   for(const [i,e] of actors.entries()){
    c.save();c.translate((start+i)*size,y*size);c.beginPath();c.rect(0,0,size,size);c.clip();
    const [x0,y0,r]={helm:[68,157,49],plume:[79,159,45],emblem:[17,74,83],cape:[74,42,66],blade:[154,116,58],chick:[72,95,47]}[k];c.translate(x0,y0);
    if(!CKArmour.draw(c,e,r))throw Error('Missing '+k);
    c.restore();
   }
   await new Promise(requestAnimationFrame);
  }
 }
 return {variants:rows.map((k,i)=>({part:k,house:i>=8?'angel':i>=6?'rice':'custardia',choices:grid[k]})),pixels:canvas.toDataURL().split(',')[1]};
}