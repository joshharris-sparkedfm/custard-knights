// Isolated shot clock, grip and projectile review on the packaged renderer.
module.exports=async({run,snap,errors,OUT})=>{
 const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
 const ready=await run(`(()=>{CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);return CKArmour.stats()})()`);
 console.log(ready);
 const study=await run(`(()=>{
 const kinds=['bow','crossbow','cannon','bombs','croissant','ak47'];
 const sheet=document.createElement('canvas');sheet.width=1200;sheet.height=840;
 const c=sheet.getContext('2d');c.fillStyle='#493e4e';c.fillRect(0,0,1200,840);
 const p=WebGL2RenderingContext.prototype,old=p.uniformMatrix4fv;
 let m,n=0,error=0;
 p.uniformMatrix4fv=function(l,t,data){if((data.length===15*16||data.length===19*16))m=Array.from(data);return old.call(this,l,t,data)};
 try{
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){
  const k=kinds[j],face=[0,.85,Math.PI/2,Math.PI,4.3,5.75][i];
  const e=CK.mkKnight({id:5,face,wpn:i===5?null:{kind:k,lvl:1,ammo:3},fired:k,firedAt:5-(i%2?.055:.24)});
  const ride=i===4?'pony':i===5?'steve':'';
  m=null;CKArmour.prepare([e],5,true,{mounted:()=>ride,winner:()=>false});
  if(!m||!m.every(Number.isFinite))throw Error('nonfinite pose '+k);
  if(['bow','crossbow','cannon','ak47'].includes(k)){
   const a=Math.atan2(-m[105],m[104])-face;
   error=Math.max(error,Math.abs(Math.atan2(Math.sin(a),Math.cos(a))));
  }
  c.save();c.translate(100+i*200,108+j*140);CKArmour.draw(c,e,ride?19:25,false);c.restore();n++;
 }
 }finally{p.uniformMatrix4fv=old}
 return {image:sheet.toDataURL().split(',')[1],n,error,stats:CKArmour.stats()};
 })()`);
 fs.writeFileSync(path.join(OUT,'study.png'),Buffer.from(study.image,'base64'));delete study.image;
 console.log(study);
 assert.equal(study.n,36);assert.ok(study.error<1e-5);
 const shots=await run(`(async()=>{
 const g=CK.G(),player=g.ents.find(e=>e.human===1),i=g.ents.indexOf(player);
 const kinds=['bow','crossbow','bombs','cannon','croissant','ak47'],out=[];
 g.clock=5;g.banner=null;
 for(const kind of kinds){
  player.wpn={kind,lvl:1,ammo:1};player.fireCd=0;player.stun=0;
  CK.freeze(false);CK.keys.Space=true;CK.adv(1);CK.keys.Space=false;CK.freeze(true);
  if(player.fired!==kind)throw Error('missed '+kind+' '+JSON.stringify([g.clock,player.human,player.wpn,player.swing,player.slip,g.over,player.dead,CK.controlLine(1)]));
  const data=JSON.parse(JSON.stringify(CK.snapshot()));
  const skew=[.26,-.26,.55,-.55,.095,-.095][out.length];
  data.cl=g.clock+skew;
  player.fired=null;player.firedAt=-1;
  CK.NET.role='client';CK.NET.me=i;
  await new Promise(r=>setTimeout(r,45));
  CK.clientRecv(data);
  const age=g.clock-player.firedAt;
  if(player.fired!==kind||Math.abs(age)>1e-5)throw Error('bad guest release '+kind+' '+age);
  data.e[i].length=38;CK.clientRecv(data);
  if(player.fired)throw Error('old packet');
  CK.NET.role=null;out.push({kind,skew,age});
 }
 return out;
 })()`);
 console.log(shots);assert.equal(shots.length,6);assert.deepEqual(errors,[]);
 await run(`(()=>{
  CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);
  const g=CK.G();g.clock=9;g.banner=null;
  const kinds=['bow','crossbow','bombs','cannon','croissant','ak47'];
  g.ents.forEach((e,j)=>{
   if(j>=6){e.dead=true;return}
   Object.assign(e,{x:200+165*j,y:246,face:.45,wpn:{kind:kinds[j],ammo:3,lvl:1},fired:kinds[j],firedAt:8.94});
  });
  g.proj=['arrow','bolt','blob','croissant','bullet'].map((k,j)=>({k,x:236+j*196,y:566,vx:360,vy:-90,r:k==='blob'?19:7,life:1,owner:g.ents[j]}));
  g.mines=[{x:680,y:660,t:1}];
  g.bombs=[{x:337,y:458,z:0,t:.74,fl:.55,lvl:1,fuse:.6},{x:931,y:430,z:78,t:.48,fl:.64,meteor:true,tx:931,ty:430}];
  CK.draw();return true;
 })()`);
 await snap('range');assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(OUT,'release.json'),JSON.stringify({study,shots},null,2));
};