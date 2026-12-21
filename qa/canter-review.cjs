// Inspect the gameplay rig using the same pose, lighting and contact timing in both builds.
module.exports=async ({OUT,run,errors})=>{
 const fs=require('node:fs'),path=require('node:path'),asar=require('@electron/asar');
 const baseline=path.resolve('build/Steam-highhall/extracted/Custard Knights-win32-x64/resources/app.asar');
 const original=asar.extractFile(baseline,'game/armour.js').toString();
 await run(original.replace('root.CKArmour={','root.CKPrevious={')+';0');
 await run(`(async()=>{
  await document.fonts.ready;
  const hall=new Image(),stage=new Image();
  hall.src='game/great-hall.webp';stage.src='game/hall-plinth.png';
  await Promise.all([hall,stage].map(im=>new Promise((res,rej)=>{if(im.naturalWidth)return res();im.onload=res;im.onerror=rej})));
  const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=720;
  const c=sheet.getContext('2d'),combat=CKMassBattle.combat;
  const houses=['custardia','rice','angel'];
  window.paintComparison=i=>{
   const section=Math.floor(i/90),n=i%90,t=n/30,kind=section===0?'light':'heavy';
   const spec=combat.swords[kind],el=Math.min(spec.dur,Math.max(0,(t-.42)*spec.dur/2.1));
   const beat=t<.42||t>2.52?null:{kind,edge:spec.a0+combat.sweep(spec,el/spec.dur),el,d:spec.dur,active:el>.06&&el<spec.dur-.06,phase:el<=.06?'anticipation':el<spec.dur-.06?'contact':'recovery',p:(el-.06)/(spec.dur-.12),out:(el-spec.dur+.06)/.06};
   const house=houses[section];
   c.drawImage(hall,0,0,1280,720);
   const shade=c.createLinearGradient(0,0,0,720);shade.addColorStop(0,'#200e20eb');shade.addColorStop(.55,'#29152a96');shade.addColorStop(1,'#130d18fa');c.fillStyle=shade;c.fillRect(0,0,1280,720);
   c.textAlign='center';c.fillStyle='#f6ca86';c.font='900 18px Nunito';
   c.fillText('C U S T A R D   K N I G H T S     /     M O U N T E D   C O M B A T',640,43);
   c.font='44px "Lilita One"';c.fillStyle='#ffefcd';
   c.fillText(['Custard Knights','Rice Pudding','Angel Delight'][section]+'   ·   '+(section?'Heavy cut':'Light cut'),640,99);
   for(const [x,rig,label] of [[325,CKPrevious,'Beta 64'],[955,CKArmour,'Beta 65']]){
    const e=CK.mkKnight({id:1,house,face:[Math.PI/8,0,Math.PI/8][section],swingKind:kind,swingDur:spec.dur,swing:spec.dur-el,blade:section===2?'wooden':'steel',color:['#c83e37','#419bbc','#ec79ab'][section],kit:{helm:['great','riceGuard','horned'][section],plume:['feather','brush','flame'][section],metal:['steel','steel','dark'][section]}});
    if(!rig.prepare([e],1,true,{mounted:()=>'pony',winner:()=>false,beat:()=>beat})||rig.stats().renderer!=='webgl2')throw Error('Rig unavailable');
    c.drawImage(stage,x-214,461,428,203);
    c.save();c.translate(x,475);rig.draw(c,e,84,false);c.restore();
    c.fillStyle='#ffe1a6';c.font='32px "Lilita One"';c.fillText(label,x===325?135:1145,95);
   }
   c.fillStyle='#6a4443';c.fillRect(128,695,1024,4);c.fillStyle='#ffd58c';c.fillRect(128,695,1024*el/spec.dur,4);
   return sheet.toDataURL('image/jpeg',.96).split(',')[1];
  };
  return true;
 })()`);
 for(let i=0;i<270;i++){
  const b64=await run('paintComparison('+i+')');
  fs.writeFileSync(path.join(OUT,String(i).padStart(4,'0')+'.jpg'),Buffer.from(b64,'base64'));
  if(errors.length)throw Error(errors.join(' '));
 }
 console.log('270 frames');
}