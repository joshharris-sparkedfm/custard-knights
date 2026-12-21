'use strict';
const assert=require('node:assert/strict');
function tryPresets(){
 CK.toMenu();CK.freeze(false);
 for(let n=1;n<=4;n++)CK.saveProfile(n,{...CK.loadProfile(n),house:['rice','angel','custardia','rice'][n-1],plume:'brush'});
 const q=s=>document.querySelector(s);
 q('#tWardrobe').click();
 const summary={};
 q('[data-ck-focus="preset:0:save"]').click();
 const data=CKCollection.exportBackup(localStorage);
 const save=JSON.parse(data).saves;
 summary.saved=save['ck-collection'].presets[0].house||null;
 const mock=new Map();
 try{
  CKCollection.importBackup({getItem:k=>mock.get(k)??null,setItem:(k,v)=>mock.set(k,v),removeItem:k=>mock.delete(k)},data);
  summary.imported=['','2','3','4'].map(n=>JSON.parse(mock.get('ck-profile'+n)).house);
 }catch(e){summary.imported=e.message}
 q('[data-house-picker=wardrobe] [data-house=angel]').click();
 q('[data-ck-focus="preset:0:wear"]').click();
 summary.worn=CK.loadProfile(1).house;
 q('[data-house-picker=wardrobe] [data-house=rice]').click();
 return summary;
}
module.exports=async({OUT,run,errors,software,send,sleep,snap})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:software?800:1280,height:software?600:720,deviceScaleFactor:1,mobile:false});
 const summary=await run('('+tryPresets.toString()+')()');
 const baseline=process.argv.includes('--record-only');
 console.log(JSON.stringify(summary));
 if(!baseline)assert.deepEqual(summary,{saved:'rice',imported:['rice','angel','custardia','rice'],worn:'rice'});
 for(const helm of ['riceGuard','roosterCrown','great']){
  const result=await run(`(()=>{
   const q=s=>document.querySelector(s);
   q('[data-w=helm] [data-v=${helm}]').click();
   q('[data-w=plume]').scrollIntoView({block:'center'});
   q('[data-look=front]').click();
   return {disabled:[...q('[data-w=plume]').children].every(b=>b.disabled),saved:CK.loadProfile(1).plume};
  })()`);
  await sleep(530);await snap(helm);
  if(!baseline)assert.deepEqual(result,{disabled:helm!=='great',saved:'brush'});
 }
 if(!baseline){
  const legacy=await run(`(async()=>{
   const old=CKCollection.normalize({});
   old.presets[1]={helm:'sallet',plume:'brush',emblem:'sun',metal:'gold'};
   const data=JSON.stringify({format:'custard-knights-wardrobe',version:1,saves:{'ck-collection':old}});
   const transfer=new DataTransfer();
   transfer.items.add(new File([data],'outfit.json',{type:'application/json'}));
   const f=document.querySelector('#collectionGoals input[type=file]');
   f.files=transfer.files;
   await f.onchange();
   document.querySelector('[data-ck-focus="preset:1:wear"]').click();
   const p=CK.loadProfile(1);
   return [p.helm,p.house,p.emblem];
  })()`);
  assert.deepEqual(legacy,['sallet','rice','sun']);
 }
 assert.deepEqual(errors,[]);
};
