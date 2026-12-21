'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({run,send,sleep,errors,OUT})=>{
 const dir=process.argv[process.argv.indexOf('--check-outfit-book')+1];
 const file=path.resolve(dir,'index.html');
 assert(fs.existsSync(file));
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:930,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:require('node:url').pathToFileURL(file).href});
 const ready=async()=>{
  for(let i=0;i<90;i++){
   await sleep(80);
   if(await run("document.getElementById('state')?.textContent.startsWith('Outfit ')"))return;
  }
  throw Error('Gallery unavailable '+JSON.stringify(errors)+' '+await run("document.getElementById('state')?.textContent"));
 };
 const shot=async name=>{
  const {data}=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));
 };
 await ready();await shot('start');
 const check=async(expression)=>{
  await run(expression+';0');await ready();
  const r=await run("({hash:location.hash,files:[...document.links].map(a=>a.href),overflow:document.body.scrollWidth-innerWidth})");
  assert.equal(r.files.length,3);
  const [outfit,mount,back]=r.hash.slice(1).split('-').map(Number);
  const sheet=String(Math.floor(outfit/960)*960).padStart(6,'0');
  const prefix='sheets/'+(back?'rear-':'')+['foot','pony','steve'][mount]+'-';
  for(const [i,house] of ['custardia','rice','angel'].entries()){
   assert(r.files[i].endsWith(prefix+house+'-'+sheet+'.jpg'));
  }
  assert(r.overflow<=0);return r.hash;
 };
 const rear=await run("!document.getElementById('turn').hidden");
 assert.equal(await check("by('prev').click()"),'#107519-0-0');
 assert.equal(await check("by('next').click()"),'#0-0-0');
 for(const [k,v] of Object.entries({helm:'sallet',visor:'open',plume:'brush',metal:'gold',blade:'goldenWhisk',emblem:'sun',cape:'burntToast'})){
  await check("inputs."+k+".value='"+v+"';inputs."+k+".onchange()");
 }
 assert.equal(await check('0'),'#107338-0-0');
 await shot('chosen');
 for(let i=0;i<3;i++){
  assert.equal(await check("buttons["+i+"].click()"),'#107338-'+i+'-0');
  if(rear){
   assert.equal(await check("by('turn').click()"),'#107338-'+i+'-1');
   await shot('reverse'+i);
   await check("by('turn').click()");
  }
 }
 await send('Page.reload',{});
 await sleep(300);await ready();
 assert.equal(await check('0'),'#107338-2-0');
 for(const width of [1090,981,768,641,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:false});
  await check("by('mix').click()");
 }
 await shot('small');
 assert.deepEqual(errors,[]);console.log('Gallery passed',rear?'front and rear':'front');
};
