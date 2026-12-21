(inspect=false,charged=false)=>{
 const combat=CKMassBattle.combat,proto=WebGL2RenderingContext.prototype;
 const original=proto.uniformMatrix4fv;
 let hidden=false;
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1440;
 const ctx=sheet.getContext('2d',{willReadFrequently:true});
 const grid=CK.cosmeticGrid(),rows=[];
 const examples=document.createElement('canvas');examples.width=432;examples.height=432;
 const sample=examples.getContext('2d');let sampleCount=0;
 // Difference against the identical pose with joint 6 translated outside
 // the clip volume. Keep depth, illumination and all other joints intact.
 proto.uniformMatrix4fv=function(slot,transpose,data){
  if(hidden&&(data.length===15*16||data.length===19*16)){data=data.slice();data[108]=100}
  return original.call(this,slot,transpose,data);
 };
 try{
  for(const mount of ['','pony','steve'])for(const kind of ['light','heavy','stab']){
   const spec=combat.swords[kind];
   for(const blade of grid.blade){
    const actors=[],results=[];
    for(let i=0;i<16;i++)for(let k=0;k<6;k++){
     const p=(k+.5)/6,el=.06+(spec.dur-.12)*p;
     const actor=CK.mkKnight({face:i*Math.PI/8,id:1,swingKind:kind,heavyReach:charged&&kind==='heavy',swingDur:spec.dur,swing:spec.dur-el,blade});
     actor.beat={kind,el,d:spec.dur,phase:'contact',active:true,p,edge:spec.a0+combat.sweep(spec,el/spec.dur)};
     actors.push(actor);
    }
    function render(mask){
     hidden=mask;
     if(!CKArmour.prepare(actors,1,false,{mounted:()=>mount,beat:e=>e.beat,winner:()=>false}))throw Error('rig unavailable');
     // Recover the actual atlas footprint from the renderer. Every sample
     // occupies one whole 144px cell, including builds with shorter reach.
     let scale,anchor;
     CKArmour.draw({drawImage:(_sheet,_x,_y,_sw,_sh,_left,top,width)=>{scale=144/width;anchor=-top*scale}},actors[0],1,false);
     if(!Number.isFinite(scale+anchor))throw Error('No footprint');
     ctx.clearRect(0,0,1440,1440);
     actors.forEach((e,i)=>{
      ctx.save();ctx.translate(i%10*144+72,Math.floor(i/10)*144+anchor);
      CKArmour.draw(ctx,e,scale,false);ctx.restore();
     });
     return ctx.getImageData(0,0,1440,1440).data;
    }
    const a=render(false),b=render(true);
    for(let i=0;i<actors.length;i++){
     let n=0,touch=0;
     for(let y=0;y<144;y++)for(let x=0;x<144;x++){
      const j=((Math.floor(i/10)*144+y)*1440+(i%10)*144+x)*4;
      if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])+Math.abs(a[j+3]-b[j+3])>28){
       n++;
       if(x===0||x===143||y===0||y===143)touch++;
      }
     }
     // Keep the nine Beta 64 reference angles fixed so a repaired pose
     // still appears in the same cell on the next inspection.
     const frame=i%6,heading=Math.floor(i/6);
     const reference=mount==='pony'&&(
      blade==='steel'&&(kind==='light'||kind==='heavy')&&heading===1&&frame>=3||
      blade==='steel'&&kind==='heavy'&&heading===0&&frame>=4||
      blade==='wooden'&&kind==='heavy'&&heading===1&&frame===3);
     if(inspect&&reference&&sampleCount<9){
      const slice=new ImageData(a,1440,1440);
      const x=i%10*144,y=Math.floor(i/10)*144;
      sample.putImageData(slice,sampleCount%3*144-x,Math.floor(sampleCount/3)*144-y,x,y,144,144);
      sampleCount++;
     }
     results.push({angle:Math.floor(i/6)*22.5,step:i%6,n,touch});
    }
    rows.push({mount,kind,blade,results});
   }
  }
 }finally{proto.uniformMatrix4fv=original}
 return inspect?{rows,small:examples.toDataURL().split(",")[1],sampleCount}:rows;
}