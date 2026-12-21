'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Real loss on both GL surfaces. For 2D simulate backing-store loss by
// clearing it between the standard lost and restored notifications.
async function trial(){
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const id=k=>document.getElementById(k);
 const seek=(slider,value)=>{slider.value=value;slider.dispatchEvent(new Event('input'))};
 const erase=c=>{
  c.dispatchEvent(new Event('contextlost'));
  c.width=c.width;
  c.dispatchEvent(new Event('contextrestored'));
 };
 const proof=document.createElement('canvas');proof.width=960;proof.height=810;
 const out=proof.getContext('2d');
 out.fillStyle='#15111b';out.fillRect(0,0,960,810);
 const show=(c,col,row)=>out.drawImage(c,col*480,row*270,480,270);
 // Keep readback on a separate canvas so a probe cannot change the
 // game's backing store from GPU to software between frames.
 function sample(c){
  const scratch=document.createElement('canvas');scratch.width=c.width;scratch.height=c.height;
  const ctx=scratch.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0);
  return ctx.getImageData(0,0,c.width,c.height).data;
 }
 function diff(c,before){
  const after=sample(c);
  let changed=0,peak=0,sum=0;
  for(let i=0;i<before.length;i++){
   const d=Math.abs(before[i]-after[i]);
   if(d)changed++;
   peak=Math.max(peak,d);sum+=d;
  }
  return {changed,peak,mean:sum/after.length,same:changed===0};
 }
 function covered(c){
  const data=sample(c);
  let count=0;
  for(let i=3;i<data.length;i+=4)if(data[i]>100)count++;
  return count;
 }
 const rows=[];
 function reset(label,c,read,row){
  const before=sample(c),state=read(),pixels=covered(c);
  if(row!=null)show(c,0,row);
  erase(c);
  if(row!=null)show(c,1,row);
  rows.push({label,pixels,after:covered(c),...diff(c,before),state:state===read()});
 }
 CK.begin({map:'courtyard',humans:1});CK.freeze(true);CK.draw();
 const contexts=[...qaContexts],extensions=new Map(contexts.map(gl=>[gl,gl.getExtension('WEBGL_lose_context')]));
 const change=async lost=>{
  await Promise.all(contexts.map(context=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Context timeout')),4200);
   context.canvas.addEventListener(lost?'webglcontextlost':'webglcontextrestored',()=>{clearTimeout(timer);resolve()},{once:true});
   const ext=extensions.get(context);if(lost)ext.loseContext();else ext.restoreContext();
  })));
 };
 const herald=document.createElement('canvas');herald.width=herald.height=210;
 function standard(moving){
  const c=herald.getContext('2d');
  let surface;
  c.clearRect(0,0,210,210);
  const draw=c.drawImage;
  c.drawImage=function(src,...args){surface=src;return draw.call(this,src,...args)};
  try{CKGilded.standard(c,'grass',105,145,55,moving?11:0)}finally{delete c.drawImage;}
  return surface;
 }
 for(const moving of [false,true]){
  const source=standard(moving),pixels=covered(herald),before=sample(herald);
  erase(source);standard(moving);
  rows.push({label:moving?'wind':'atlas',pixels,after:covered(herald),...diff(herald,before),state:true});
 }
 const actors=()=>[CKArmour.stats().renderer,CKGilded.stats().renderer,qaContexts.size];
 const before=actors();
 await change(true);
 CK.begin({map:'roof',humans:1});CK.freeze(true);CK.draw();
 const during=actors();
 CK.toMenu();CK.freeze(true);
 CK.portraitFrame(.8);const hero=covered(id('heroCv'));
 await sleep(350);id('tCinema').click();await sleep(360);id('cinemaBridge').click();
 for(let i=0;i<150&&id('cinemaSeek').disabled;i++)await sleep(33);
 if(id('cinemaSeek').disabled)throw Error('player failed to prepare '+JSON.stringify([id('cinema').hidden,id('cinemaLine').textContent,id('cinemaBridge').getAttribute('aria-pressed'),CKArmour.stats()]));
 const film=id('cinemaFrame'),line=()=>[id('cinemaSeek').value,id('cinemaLine').textContent,id('cinemaPlay').textContent].join('|');
 seek(id('cinemaSeek'),2.3);
 reset('bridge',film,line,0);
 const cpu=CKArmour.stats().cpu?.casts;
 await sleep(210);
 await change(false);
 id('cinemaSupper').click();
 for(let i=0;i<150&&id('cinemaSeek').disabled;i++)await sleep(33);
 seek(id('cinemaSeek'),3.6);reset('supper',film,line,1);
 id('cinemaBack').click();
 erase(film);
 const inactive=id('cinema').hidden&&covered(film)===0;
 await sleep(350);id('tAdventure').click();await sleep(350);
 const ui=CK.adventure.ui;
 ui.brief('banquet',false);
 const story=id('campaignStory'),canvas=story.querySelector('canvas'),slider=story.querySelector('input[type=range]');
 const read=()=>[slider.value,canvas.dataset.playback,story.querySelector('.campaign-captions').textContent].join('|');
 story.querySelector('.campaign-story-actions button').click();
 seek(slider,16.8);reset('paused',canvas,read,2);
 seek(slider,slider.max);reset('complete',canvas,read);
 ui.close();erase(canvas);
 const left=covered(canvas)===0;
 CK.toMenu();CK.freeze(true);CK.portraitFrame(.8);
 const back=covered(id('heroCv'));
 // Recover in place with a full local Siege, then cross back to Brawl.
 const mass=CK.massBattle(),qa=mass.qa;
 qa.startPractice({mode:'siege',teamSize:50,role:'vanguard'});qa.captureMode(true);
 const field=document.querySelector('.ck-battle-canvas'),army=[];
 const step=()=>{
  qa.captureStep(.04);
  army.push({count:qa.practiceState().players.length,cast:CKArmour.stats().renderer,visible:covered(field)/(field.width*field.height)});
 };
 step();await change(true);erase(field);step();
 await sleep(220);await change(false);step();
 mass.close();CK.toMenu();
 CK.begin({map:'factory',humans:1});CK.freeze(true);CK.draw();
 standard(false);const after=actors();
 return {rows,before,during,after,hero,back,inactive,left,cpu,army,img:proof.toDataURL('image/webp',.94).split(',')[1]};
}
module.exports=async({OUT,run,errors})=>{
 const result=await run('('+trial.toString()+')()');
 fs.writeFileSync(path.join(OUT,'recovery.webp'),Buffer.from(result.img,'base64'));delete result.img;
 fs.writeFileSync(path.join(OUT,'recovery.json'),JSON.stringify({result,errors},null,2));
 console.log(result.rows.map(r=>r.label+' '+r.pixels+' > '+r.after+' '+r.same).join('\n'));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.deepEqual(result.before,['webgl2','webgl2',2]);
 assert.deepEqual(result.during,['fallback','software',2]);
 assert.deepEqual(result.after,result.before);
 assert.ok(result.hero>1000&&result.back>1000&&result.cpu>0);
 assert.ok(result.inactive&&result.left);
 assert.deepEqual(result.army.map(r=>r.cast),['webgl2','fallback','webgl2']);
 assert.ok(result.army.every(r=>r.count===100&&r.visible>.96));
 for(const row of result.rows)assert.ok(row.pixels>80&&row.same&&row.state,row.label);
};
