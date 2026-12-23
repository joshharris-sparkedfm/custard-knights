'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function setup(){
 const id=k=>document.getElementById(k),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const story=id('campaignStory'),ui=CK.adventure.ui;
 const read=()=>story.querySelector('canvas'),slider=()=>story.querySelector('input[type=range]');
 const button=i=>story.querySelectorAll('.campaign-story-actions button')[i];
 function seek(el,t){el.value=t;el.dispatchEvent(new Event('input'));}
 function fault(canvas,once=true){
  const c=canvas.getContext('2d'),original=c.drawImage;
  const f={count:0,remove:()=>{c.drawImage=original;}};
  c.drawImage=function(){
   if(once)f.remove();
   f.count++;
   throw new DOMException('QA: synthetic scene frame unavailable','InvalidStateError');
  };
  return f;
 }
 const clean=canvas=>{
  const c=canvas.getContext('2d'),m=c.getTransform();
  return m.isIdentity&&c.globalAlpha===1&&c.globalCompositeOperation==='source-over';
 };
 const sample=()=>({time:Number(read().dataset.time),playback:read().dataset.playback,line:story.querySelector('.campaign-captions span').textContent,enabled:read().dataset.playback==='complete',picture:read().dataset.picture});
 const until=async test=>{for(let i=0;i<160;i++){if(test())return;await sleep(30);}throw Error('Wait for '+test);};
 globalThis.storyTest={id,sleep,story,ui,read,slider,button,seek,fault,clean,sample,until};
}
async function campaign(){
 const {id,sleep,ui,read,slider,seek,fault,clean,sample,until}=storyTest;
 id('tAdventure').click();await sleep(450);ui.brief('banquet',false);
 await until(()=>sample().time>0);
 seek(slider(),15.8);
 const before=sample(),fail=fault(read());
 await sleep(850);
 return {before,after:sample(),count:fail.count,clean:clean(read())};
}
async function gallery(){
 const {id,sleep,ui,seek,fault,clean,until}=storyTest;
 ui.close();CK.toMenu();await sleep(420);id('tCinema').click();
 const film=id('cinemaFrame'),slider=id('cinemaSeek');
 await until(()=>!slider.disabled);
 id('cinemaBridge').click();
 await until(()=>!slider.disabled);
 seek(slider,2.3);id('cinemaPlay').click();
 const sample=()=>({time:+slider.value,line:id('cinemaLine').textContent,playing:id('cinemaPlay').textContent==='Pause',picture:film.dataset.picture});
 const before=sample(),fail=fault(film);
 await sleep(850);
 return {before,after:sample(),count:fail.count,clean:clean(film)};
}
async function heldFilm(){
 const {id,seek,fault,sleep,until,clean}=storyTest,film=id('cinemaFrame'),slider=id('cinemaSeek'),toggle=id('cinemaPlay');
 seek(slider,2.3);
 const fail=fault(film,false);
 film.dispatchEvent(new Event('contextlost'));
 film.width=film.width;
 film.dispatchEvent(new Event('contextrestored'));
 const held=+slider.value===2.3&&toggle.textContent==='Play'&&film.dataset.picture==='still';
 toggle.click();
 await until(()=>+slider.value>2.6);
 const subtitle=id('cinemaLine').textContent;
 seek(slider,slider.max);
 const complete=toggle.textContent==='Replay';
 fail.remove();
 toggle.click();await until(()=>+slider.value>.16);
 const live=film.dataset.picture==='live'&&clean(film);
 seek(slider,2.2);
 const first=id('cinemaLine').textContent;
 film.dispatchEvent(new Event('contextlost'));film.width=film.width;toggle.click();
 await until(()=>+slider.value>2.65);
 const lost=film.dataset.picture==='still'&&first!==id('cinemaLine').textContent;
 toggle.click();
 const pause=slider.value;
 film.dispatchEvent(new Event('contextrestored'));await sleep(220);
 const restore=film.dataset.picture==='live'&&slider.value===pause&&clean(film);
 const art=CKTournamentArt,prepare=art.prepareFilm;
 let fallback=false,reselected=false,stale=false,reject;
 try{
  art.prepareFilm=async()=>{throw Error('Synthetic missing film');};
  id('cinemaSupper').click();
  await until(()=>!slider.disabled);
  seek(slider,3.3);
  fallback=film.dataset.picture==='still'&&id('cinemaTime').textContent.includes('Still')&&id('cinemaLine').textContent.includes('table');
  art.prepareFilm=()=>new Promise((_,no)=>{reject=no;});
  id('cinemaTheft').click();
  art.prepareFilm=prepare;
  id('cinemaSupper').click();await until(()=>!slider.disabled);
  seek(slider,3.3);
  reselected=film.dataset.picture==='live'&&clean(film);
  reject(Error('Synthetic delayed failure'));await sleep(60);
  stale=film.dataset.picture==='live'&&+slider.value===3.3&&!toggle.disabled;
 }finally{art.prepareFilm=prepare;}
 id('cinemaBack').click();
 return {held,subtitle,complete,live,lost,restore,count:fail.count,fallback,reselected,stale};
}
async function replayReel(){
 const {id,until,seek,clean,sleep}=storyTest;
 const film=id('cinemaFrame'),slider=id('cinemaSeek'),select=id('cinemaScene'),play=id('cinemaPlay');
 const line=()=>id('cinemaLine').textContent;
 const rows=[];
 id('tCinema').click();await until(()=>!slider.disabled);
 const buttons=['cinemaTheft','cinemaBridge','cinemaReturn','cinemaSupper'];
 for(let i=0;i<buttons.length+select.length-1;i++){
  if(i<buttons.length)id(buttons[i]).click();
  else{
   select.selectedIndex=i-buttons.length+1;
   select.dispatchEvent(new Event('change'));
  }
  await until(()=>!slider.disabled);
  seek(slider,.35);
  const first=line();
  film.dispatchEvent(new Event('contextlost'));film.width=film.width;
  seek(slider,+slider.max-.25);
  const last=line(),waiting=film.dataset.picture==='still';
  film.dispatchEvent(new Event('contextrestored'));
  const restored=film.dataset.picture==='live'&&clean(film)&&last===line();
  seek(slider,slider.max);
  if(!first||!last||!waiting||!restored||play.textContent!=='Replay')throw Error('Bad reel '+i);
  rows.push(i);
 }
 id('cinemaBack').click();await sleep(200);
 return rows.length;
}
async function heldStory(){
 const {id,sleep,ui,read,seek,slider,button,fault,clean,sample}=storyTest;
 await sleep(400);id('tAdventure').click();await sleep(400);ui.brief('banquet',false);
 button(0).click();seek(slider(),16.8);
 const shot=read(),before=sample();
 shot.dispatchEvent(new Event('contextlost'));shot.width=shot.width;
 const once=fault(shot);shot.dispatchEvent(new Event('contextrestored'));
 const paused=clean(shot)&&once.count===1&&JSON.stringify(before)===JSON.stringify(sample());
 const many=fault(shot,false);
 shot.dispatchEvent(new Event('contextlost'));shot.width=shot.width;shot.dispatchEvent(new Event('contextrestored'));
 const still=sample().picture==='still'&&clean(shot)&&sample().time===16.8;
 const save=JSON.stringify(CK.adventure.campaign.save);
 seek(slider(),23.6);button(0).click();
 await storyTest.until(()=>sample().enabled);
 const end=sample();
 many.remove();
 storyTest.resume={save,shot};
 return {paused,still,count:many.count,end};
}
async function exitStory(){
 const {story,read,slider,sample,button,seek,until,ui,resume:{shot,save},fault,id}=storyTest;
 const saved=()=>JSON.stringify(CK.adventure.campaign.save)===save;
 const noWrite=saved();
 button(1).click();await until(()=>sample().time>0);
 const live=sample().picture==='live'&&!sample().enabled;
 shot.dispatchEvent(new Event('contextlost'));shot.width=shot.width;
 seek(slider(),19.8);await until(()=>sample().time>20.1);
 const missing=sample().picture==='still'&&/door/i.test(sample().line);
 button(0).click();const time=sample().time;
 shot.dispatchEvent(new Event('contextrestored'));
 const resumed=sample().picture==='live'&&sample().time===time&&sample().playback==='paused';
 const fail=fault(shot,false);seek(slider(),16.6);
 const stale=button(2);
 story.querySelector('button[data-back]').click();
 stale.click();shot.dispatchEvent(new Event('contextrestored'));
 const left=story.hidden&&!id('campaignMap').hidden&&saved()&&fail.count===2;
 fail.remove();
 let runs=0;
 ui.disruption(()=>runs++);
 const stuck=fault(read(),false);seek(slider(),16.4);
 const skip=button(2);skip.click();skip.click();
 const skipped=runs===1&&stuck.count===2&&saved();
 stuck.remove();ui.close();CK.toMenu();
 return {noWrite,live,missing,resumed,left,skipped};
}
module.exports=async({run,snap,errors,OUT})=>{
 const record=process.argv.includes('--record-only');
 const check=fn=>run('('+fn+')()');
 await check(setup);
 const a=await check(campaign);
 console.log('Story',JSON.stringify(a));await snap('story');
 const b=await check(gallery);
 console.log('Films',JSON.stringify(b));await snap('films');
 fs.writeFileSync(path.join(OUT,'progress.json'),JSON.stringify({a,b,exceptions:errors.length}));
 if(record)return;
 for(const row of [a,b]){
  assert.equal(row.count,1);
  assert(row.clean);
  assert(row.after.time>row.before.time+.2);
  assert.notEqual(row.after.line,row.before.line);
 }
 const film=await check(heldFilm);
 console.log('Replay',film);
 assert.equal(film.count,2);assert.match(film.subtitle,/tray/);
 for(const k of ['held','complete','live','lost','restore','fallback','reselected','stale'])assert.equal(film[k],true,k);
 const reel=await check(replayReel);
 console.log('Restored gallery scenes',reel);
 assert.equal(reel,4+Object.values(require('../game/story-scenes.js').scenes).flatMap(Object.keys).length);
 const scene=await check(heldStory);console.log('Persistent',scene);
 assert(scene.paused&&scene.still&&scene.end.enabled&&scene.end.time===24&&scene.end.picture==='still'&&scene.count===2);
 await snap('still');
 const exit=await check(exitStory);
 console.log('Exit',exit);
 for(const [name,ok] of Object.entries(exit))assert.equal(ok,true,name);
 assert.deepEqual(errors,[]);
};
