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
    e.samplePart=k;
    return e;
   });
   if(!CKArmour.prepare(actors,0,true,{mounted:e=>e.chick?'bird':'',winner:()=>false}))throw Error('Could not render '+k);
   for(const [i,e] of actors.entries()){
    c.save();c.translate((start+i)*size,y*size);c.beginPath();c.rect(0,0,size,size);c.clip();
    {
     const tile=document.createElement('canvas');tile.width=tile.height=480;
     const t=tile.getContext('2d',{willReadFrequently:true});
     t.translate(240,300);
     if(!CKArmour.draw(t,e,65))throw Error('Missing '+k);
     const data=t.getImageData(0,0,480,480).data;
     let l=480,r=0,top=480,b=0;
     for(let p=3;p<data.length;p+=4)if(data[p]){
      const x=(p>>2)%480,y=Math.floor(p/1920);
      l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);b=Math.max(b,y);
     }
     if(l<=0||top<=0||b>=479||r>=479||l>r)throw Error('Clipped or absent '+k);
     const w=r-l+1,h=b-top+1,scale=(size-14)/Math.max(w,h);
     c.imageSmoothingQuality='high';
     c.drawImage(tile,l,top,w,h,(size-w*scale)/2,(size-h*scale)/2,w*scale,h*scale);
    }
    c.restore();
   }
   await new Promise(requestAnimationFrame);
  }
 }
 return {variants:rows.map((k,i)=>({part:k,house:i>=8?'angel':i>=6?'rice':'custardia',choices:grid[k]})),pixels:canvas.toDataURL().split(',')[1]};
}