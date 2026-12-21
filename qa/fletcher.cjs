// Use the live WebGL uniforms so these checks exercise real grip placement.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({run,errors,OUT})=>{
 await run('CK.toMenu();CK.freeze(true);0');
 const checks=[];
 for(const mount of ['','pony','steve']){
  const row=await run(`(()=>{
   const mount='${mount}',c=document.createElement('canvas'),ctx=c.getContext('2d');
   const S=318;c.width=S*5;c.height=S*3;
   const proto=WebGL2RenderingContext.prototype,orig=proto.uniformMatrix4fv;
   let m,count=0,edge=0,error=0,flight=0,empty=0;
   proto.uniformMatrix4fv=function(l,t,a){if((a.length===15*16||a.length===19*16))m=a.slice();return orig.call(this,l,t,a)};
   function point(j,x=0,y=0,z=0){
    const offset=j*16;
    return [0,1,2].map(k=>m[offset+k]*x+m[offset+4+k]*y+m[offset+8+k]*z+m[offset+12+k]);
   }
   function gap(a,b){return Math.hypot(...a.map((x,i)=>x-b[i]))}
   try{
    for(let i=0;i<48;i++)for(let k=0;k<5;k++){
     const face=[0,Math.PI,4.1][i]??i*Math.PI/24,house=['custardia','rice','angel'][i%3];
     const nock=[0,.5,1,0,0][k],fired=k===3;
     const u=CKFactionArt.uniform(house,'ranger','bot-'+i);
     const e={id:1,face,kit:u,house,color:['#edb849','#67b2da','#fe98b5'][i%3],blade:'steel',
      wpn:{kind:'bow'},nock,blocking:k===4,regimentRole:'ranger',regimentBot:true,
      fired:fired?'bow':null,firedAt:2-.055,vx:126,vy:38,walk:1+(i%9)*.57};
     m=null;
     if(!CKArmour.prepare([e],2,true,{mounted:()=>mount,winner:()=>false,scene:'ctf'})||!m||!m.every(Number.isFinite))throw Error('Ranger pose failed');
     if(k!==4){
      const delta=Math.atan2(-m[105],m[104])-face;
      flight=Math.max(flight,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))));
      error=Math.max(error,gap(point(4,.62,-.15,.56),point(6)));
      if(!fired)error=Math.max(error,gap(point(3,-.62,-.15,.56),point(6,0,0,-.215-.48*nock)));
     }
     count++;
     if(i>2)continue;
     const x=k*S,y=i*S;
     ctx.save();ctx.translate(x+S/2,y+S*.724);CKArmour.draw(ctx,e,mount?39:52,false);ctx.restore();
     const pixels=ctx.getImageData(x,y,S,S).data;
     let solid=0;
     for(let n=3;n<pixels.length;n+=4)if(pixels[n]>90){
      solid++;const pos=n>>2;
      if(pos%S===0||pos%S===S-1||pos<S||pos>=S*(S-1))edge++;
     }
     if(solid<2500)empty++;
     ctx.save();ctx.globalCompositeOperation='destination-over';
     const grad=ctx.createRadialGradient(x+S/2,y+S*.5,15,x+S/2,y+S*.5,208);
     grad.addColorStop(0,'#756358');grad.addColorStop(1,'#221926');ctx.fillStyle=grad;ctx.fillRect(x,y,S,S);ctx.restore();
     ctx.fillStyle='#f7d694';ctx.textAlign='center';ctx.font='19px "Lilita One",sans-serif';
     ctx.fillText(['Ready','Half draw','Full draw','Release','Guard'][k],x+S/2,y+S-14);
    }
    return {mount,count,edge,error,flight,empty,pixels:c.toDataURL().split(',')[1]};
   }finally{proto.uniformMatrix4fv=orig;}
  })()`);
  fs.writeFileSync(path.join(OUT,(mount||'foot')+'.png'),Buffer.from(row.pixels,'base64'));
  delete row.pixels;checks.push(row);console.log(row);
 }
 fs.writeFileSync(path.join(OUT,'grip.json'),JSON.stringify({checks,errors},null,2));
 assert.equal(errors.length,0);
 for(const row of checks)assert.ok(row.count===240&&row.error<1e-5&&row.flight<1e-5&&row.edge===0&&row.empty===0);
};
