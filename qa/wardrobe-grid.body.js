async ({house,view,mount=null})=>{
 const grid=CK.cosmeticGrid(),n=grid.helm.length*grid.visor.length*grid.plume.length;
 const variants=grid.cape.length*grid.blade.length*grid.emblem.length;
 const cols=32,size=100,count=n*grid.metal.length+variants;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=cols*size;canvas.height=Math.ceil(count/cols)*size;
 const issues=[];let min=Infinity,max=0,fringe=0,edgeMax=0;
 for(let start=0;start<count;start+=80){
  const actors=[];
  for(let i=start;i<Math.min(start+80,count);i++){
   const head=i<n*grid.metal.length,j=head?i:i-n*grid.metal.length;
   const pick=(key,stride=1)=>grid[key][Math.floor(j/stride)%grid[key].length];
   const e=CK.mkKnight({id:1,house,face:mount?[.05,Math.PI+.04,Math.PI*.45,Math.PI*1.58][view]:view?Math.PI*1.39:Math.PI*.55,color:pick('color'),
    emblem:pick('emblem',head?5:grid.cape.length*grid.blade.length),blade:pick('blade',head?1:grid.cape.length),cape:pick('cape'),
    kit:{helm:pick('helm',10),plume:pick('plume'),visor:pick('visor',5),metal:pick('metal',head?n:3)}});
   e.vx=mount?207:140;e.walk=j*.41+view*1.37;if(mount&&view===2)e.blocking=true;actors.push(e);
  }
  if(!CKArmour.prepare(actors,1,false,{mounted:()=>mount,winner:()=>false}))throw Error('3D inactive');
  actors.forEach((actor,k)=>{
   const i=k+start;c.save();c.translate(i%cols*size+50,Math.floor(i/cols)*size+(mount?75:71));
   if(!CKArmour.draw(c,actor,mount?13:15))throw Error('Empty rig');c.restore();
  });
  await new Promise(r=>setTimeout(r,10));
 }
 // Inspect the bottom row of a full 80-actor batch before compositing.
 // Faint traces of the preceding menu portraits can cross into the next row.
 const detail=document.createElement('canvas');detail.width=300;detail.height=120;
 detail.getContext('2d').drawImage(canvas,700,200,300,120,0,0,300,120);
 const {data}=c.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<count;i++){
  const x=i%cols*size,y=Math.floor(i/cols)*size;let area=0,edge=false;
  for(let r=0;r<size;r++)for(let k=0;k<size;k++){
   const alpha=data[((y+r)*canvas.width+x+k)*4+3];
   if(!k||!r||k===size-1||r===size-1){
    edgeMax=Math.max(edgeMax,alpha);
    if(alpha>0&&alpha<100)fringe++;
   }
   if(alpha<100)continue;
   area++;if(!k||!r||k===size-1||r===size-1)edge=true;
  }
  if(area<400||edge)issues.push({i,area,edge});min=Math.min(min,area);max=Math.max(max,area);
  c.globalCompositeOperation='destination-over';c.fillStyle=(i+Math.floor(i/cols))%2?'#493148':'#35223a';c.fillRect(x,y,size,size);
 }
 return {house,view,mount,count,min,max,issues,fringe,edgeMax,head:n*grid.metal.length,variants,crop:detail.toDataURL().split(',')[1],pixels:canvas.toDataURL('image/jpeg',.94).split(',')[1]};
}
