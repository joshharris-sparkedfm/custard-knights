()=>{
 // Compare the real rig on both sides of startSwing, including the lunge.
 // Keep the clock and gait fixed so the only change is the release.
 CK.begin({map:'roof',mode:'ffa',humans:1});CK.freeze(true);
 const proto=WebGL2RenderingContext.prototype,orig=proto.uniformMatrix4fv;
 const sheet=document.createElement('canvas');sheet.width=6*222;sheet.height=6*208;
 const c=sheet.getContext('2d');c.fillStyle='#26303c';c.fillRect(0,0,sheet.width,sheet.height);
 const matrices=[],rows=[];
 const options={beat:CK.combatBeat,winner:()=>false,mounted:e=>e.mount};
 const jointError=(a,b,n)=>{
  let max=0;
  for(let i=n*16;i<(n+1)*16;i++)max=Math.max(max,Math.abs(a[i]-b[i]));
  return max;
 };
 proto.uniformMatrix4fv=function(slot,transpose,data){
  if(data.length===19*16)matrices.push(data.slice());
  return orig.call(this,slot,transpose,data);
 };
 let line=0;
 try{
  for(const mount of ['','pony','steve'])for(const charge of [.04,.18,.65]){
   for(const blade of CK.cosmeticGrid().blade){
    const actors=[];
    for(let i=0;i<16;i++){
     const e=CK.mkKnight({id:1,blade,charge,face:i*Math.PI/8,mount,walk:1.4,vx:0,vy:0});
     actors.push({...e});
     CK.startSwing(e,'heavy');
     for(const elapsed of [0,.00001,.02,.04,.06])actors.push({...e,swing:e.swingDur-elapsed});
    }
    matrices.length=0;
    if(!CKArmour.prepare(actors,1,false,options)||matrices.length!==actors.length)throw Error('Missing rig '+matrices.length);
    for(let i=0;i<16;i++){
     const [a,b,d]=matrices.slice(i*6,i*6+3);
     const errors=other=>[0,3,5,6,7].map(n=>jointError(a,other,n));
     rows.push({mount,charge,blade,i,release:errors(b),next:errors(d)});
    }
    if(blade==='steel'&&charge!==.04){
     // The first two cells are the held frame and zero-time release.
     for(const [col,elapsed] of [-1,0,.02,.04,.06,.12].entries()){
      const e={...actors[elapsed<0?0:1]};
      if(elapsed>=0)e.swing=e.swingDur-elapsed;
      if(!CKArmour.prepare([e],1,true,options))throw Error('No detailed rig');
      c.save();c.translate(col*222+111,line*208+(mount?166:160));
      CKArmour.draw(c,e,mount?29:37,false);c.restore();
     }
     line++;
    }
   }
  }
 }finally{proto.uniformMatrix4fv=orig;}
 return {rows,line,image:sheet.toDataURL().split(',')[1]};
}
