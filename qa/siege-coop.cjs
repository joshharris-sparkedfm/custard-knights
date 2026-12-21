'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function exercise(){
 CK.toMenu();document.getElementById('quickHorde').click();CK.freeze(true);
 const g=CK.G(),s=g.horde;
 s.wave=10;s.time=.01;CK.adv(2);
 const b=s.boss;
 if(b.id!=='coop')throw Error('wrong boss');
 Object.assign(b,{x:838,y:400});
 const sheet=document.createElement('canvas');sheet.width=1680;sheet.height=1260;
 const c=sheet.getContext('2d',{willReadFrequently:true});
 const rows=[];
 for(const [i,pose] of [
  {walk:0},{walk:1.17,face:2.39},{face:1.57},{face:-.67},
  {peckWind:.98},{peckStrike:1},{signal:.5},{stun:1.56},
  {face:1.57,peckWind:.9},{face:1.57,peckStrike:1},{face:-1.57,peckWind:.94},{face:-1.57,peckStrike:1}
 ].entries()){
  Object.assign(b,{walk:0,peckWind:0,peckStrike:0,face:Math.PI,stun:0,signal:0},pose);
  b.peck=.24*b.peckStrike;
  CK.draw();
  const x=i%4*420,y=Math.floor(i/4)*420;
  c.save();c.translate(x+210,y+313);c.scale(2.06,2.06);c.translate(-b.x,-b.y);
  CKWatch.paintEnemy(c,g,b,()=>{},true);c.restore();
  const data=c.getImageData(x,y,420,420).data;
  let visible=0,edge=0,cream=0;
  for(let k=3;k<data.length;k+=4){
   const p=k>>2;
   if(data[k]>128)visible++;
   // The cream ram head should emerge below the roof on the approach.
   if(p%420>=169&&p%420<251&&(p/420|0)>=223&&(p/420|0)<286&&
    data[k-3]>150&&data[k-2]>115&&data[k-1]>69&&data[k-3]-data[k-2]<67)cream++;
   if(p<420||p>=420*419||p%420===0||p%420===419)edge=Math.max(edge,data[k]);
  }
  rows.push({i,visible,edge,cream,live:CKArmour.has(b)});
 }
 c.globalCompositeOperation='destination-over';
 const light=c.createLinearGradient(0,0,0,1260);
 light.addColorStop(0,'#71433e');light.addColorStop(1,'#372943');c.fillStyle=light;c.fillRect(0,0,1680,1260);
 Object.assign(b,{face:2.74,peck:0,peckWind:0,peckStrike:0,signal:.5});
 s.brood={left:4,delay:.68,queen:false};s.doors[0].lift=s.doors[2].lift=1;
 CK.draw();
 return {rows,stats:CKArmour.stats(),img:sheet.toDataURL('image/webp',.97).split(',')[1]};
}
module.exports=async({OUT,run,errors,snap,software})=>{
 const {img,...data}=await run('('+exercise.toString()+')()');
 fs.writeFileSync(path.join(OUT,'poses.webp'),Buffer.from(img,'base64'));
 fs.writeFileSync(path.join(OUT,'poses.json'),JSON.stringify(data,null,2));
 await snap('arena');
 console.log(data.stats.renderer,data.rows.filter(q=>q.live).length,Math.max(...data.rows.map(q=>q.edge)));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.equal(data.stats.renderer,software?'fallback':'webgl2');
 assert.ok(!data.stats.cpuFault);
 for(const [front,back] of [[8,10],[9,11]])assert.ok(data.rows[front].cream>data.rows[back].cream+400,'ram travelling backwards');
 for(const r of data.rows)assert.ok(r.visible>6000&&r.edge===0&&r.live,JSON.stringify(r));
};
