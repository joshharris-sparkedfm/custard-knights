(async function(mount){
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d'),S=266;
 sheet.width=S*5;sheet.height=S*4;
 const proto=WebGL2RenderingContext.prototype,orig=proto.uniformMatrix4fv;
 const fallback=CKArmour.stats().renderer==='fallback';
 const typed=Float32Array.prototype;
 let bones;
 // A software draw never uploads matrices. Track the rig's mount
 // transform writes on this isolated test page instead.
 if(fallback){
  const set=typed.set;
  typed.set=function(src,offset){
   if(this.length===19*16&&offset===160&&src.length===16)bones=this;
   return set.call(this,src,offset);
  };
 }
 proto.uniformMatrix4fv=function(loc,trans,mat){
  if((mat.length===15*16||mat.length===19*16))bones=mat.slice();
  return orig.call(this,loc,trans,mat);
 };
 function point(i,x=0,y=0,z=0){
  const p=i*16;
  return [0,1,2].map(k=>bones[p+k]*x+bones[p+4+k]*y+bones[p+8+k]*z+bones[p+12+k]);
 }
 const raw=Uint8Array.from(atob(CKArmourKit.parts[mount==='pony'?'pony':'bird_base'][0]),c=>c.charCodeAt(0));
 const feet=[],dv=new DataView(raw.buffer),n=mount==='pony'?4:2;
 for(let k=0;k<raw.length;k+=12){
  const j=raw[k+7];
  if(j>=11&&j<11+n)feet.push([j,...[0,2,4].map(i=>dv.getInt16(k+i,true)/4096)]);
 }
 const feetMin=()=>{
  const out=Array(n).fill(50);
  for(const [j,x,y,z] of feet)out[j-11]=Math.min(out[j-11],point(j,x,y,z)[2]);
  return out;
 };
 const gaps=[],near=[],boots=[],seats=[],lifts=[],poseList=[],sample=(f,t,speed,win,kind,hero)=>{
  const house=['custardia','rice','angel'][hero];
  const e=CK.mkKnight({id:1,house,face:f,color:['#c8413e','#75aada','#cc65a3'][hero]});
  e.walk=t;e.vx=speed;e.blocking=kind===1;e.charge=kind===2?.6:0;e.dashT=kind===3?.11:0;
  e.kit.helm=['great','horned','barbute'][hero];e.kit.metal='silver';
  const strike=kind===4;e.swing=strike?.21:0;
  bones=null;
  if(!CKArmour.prepare([e],1+t,true,{mounted:()=>mount,winner:()=>win,beat:()=>({kind:'light',phase:'swing',p:.48})}))throw Error('mount render failed');
  if(!bones)throw Error('No mount transform on '+CKArmour.stats().renderer);
  const fz=feetMin(),ground=Math.min(...fz),z=point(10)[2];
  near.push(ground);lifts.push(Math.max(...fz));
  for(const sign of [-1,1]){
   const board=mount==='pony'?point(10,.06,sign*.739,-.167):point(10,sign*.619,.047,.968);
   const sole=point(sign<0?1:2,sign*.22,-.07,-.025);
   gaps.push(Math.hypot(...board.map((x,i)=>x-sole[i])));
  }
  const heel=point(1,-.22,-.07,-.025);boots.push(heel[2]-z);seats.push(point(0,0,0,.345)[2]-z);
  return e;
 };
 try{
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const f=[.04,Math.PI*.5,Math.PI,Math.PI*1.5,.75][i],e=sample(f,[0,1,3,1.5][j],j===1?186:0,j===3,j===2?i+1:0,j%3);
   ctx.save();ctx.translate(S*i,S*j);ctx.fillStyle=(i+j)%2?'#545169':'#443c56';ctx.fillRect(0,0,S,S);
   ctx.translate(S*.5,S*.756);CKArmour.draw(ctx,e,34);ctx.restore();
  }
  for(let i=0;i<48;i++)sample(i*.201,i*.173,188,false,i%5,0);
  const range=v=>[Math.min(...v),Math.max(...v)].map(x=>+x.toFixed(4));
  const capacities=[];
  for(const [size,detail] of [[3,true],[4,true],[8,false],[40,false],[56,false],[57,false],[100,false],[101,false],[128,false]]){
   const group=Array.from({length:size},(_,i)=>CK.mkKnight({id:i+1,face:i*.1}));
   const ok=CKArmour.prepare(group,1,detail,{mounted:e=>e.id%8?'':mount,winner:()=>false});
   const probe=document.createElement('canvas'),test=probe.getContext('2d',{willReadFrequently:true});
   probe.width=probe.height=144;
   const visible=group.filter(p=>{
    test.setTransform(1,0,0,1,0,0);test.clearRect(0,0,144,144);
    test.translate(72,102);CKArmour.draw(test,p,17,false);
    return test.getImageData(0,0,144,144).data.some((n,i)=>i%4===3&&n>128);
   }).length;
   if(visible!==size)throw Error('Blank packed cells at '+size);
   capacities.push({size,detail,visible,ready:ok?group.filter(p=>CKArmour.has(p)).length:0});
  }
  return {mount,capacities,boardGap:range(gaps),stats:CKArmour.stats(),count:near.length,ground:range(near),highestHoof:range(lifts),boots:range(boots),seats:range(seats),pixels:sheet.toDataURL().split(',')[1]};
 }finally{proto.uniformMatrix4fv=orig;if(fallback)delete typed.set;}
})