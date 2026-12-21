// Shared Canvas 2D resources. Terrain is lit once per map bake, before actors and HUD.
(function(root){
 'use strict';
 const paving=typeof Image==='undefined'?null:new Image();
 if(paving)paving.src='game/paving.png';
 // A lost surface can be restored with an empty bitmap. Rebuild derived plates
 // instead of trusting a still-valid cache key on the next frame.
 // Assigning an unchanged canvas dimension clears the backing store, even
 // during a redundant resize notification. Leave the current frame intact.
 function fitSurface(canvas,w,h){
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
 }
 function watch(surfaces,invalidate){
  const missing=new Set();
  for(const surface of surfaces){
   surface.addEventListener('contextlost',()=>{missing.add(surface);invalidate()});
   surface.addEventListener('contextrestored',()=>{missing.delete(surface);invalidate()});
  }
  return ()=>missing.size===0;
 }
 function framePool(limit,make=()=>document.createElement('canvas')){
  const entries=new Map();
  let bytes=0,hits=0,misses=0;
  function drop(key){
   const image=entries.get(key);
   if(!image)return;
   entries.delete(key);bytes-=image.width*image.height*4;
  }
  function get(key){
   const image=entries.get(key);
   if(!image){misses++;return null}
   entries.delete(key);entries.set(key,image);hits++;
   return image;
  }
  function retain(key,source){
   const size=source.width*source.height*4;
   drop(key);
   if(size>limit||!size)return source;
   let image;
   while(bytes+size>limit){
    const first=entries.keys().next().value;
    image=entries.get(first);drop(first);
   }
   // Recycle the oldest backing store. A returned sprite is drawn immediately.
   image=image||make();
   image.width=source.width;image.height=source.height;
   const ctx=image.getContext('2d');
   if(!ctx||ctx.isContextLost?.())return source;
   ctx.drawImage(source,0,0);
   image.oncontextlost=()=>{if(entries.get(key)===image)drop(key)};
   entries.set(key,image);bytes+=size;
   return image;
  }
  return {get,retain,clear(){entries.clear();bytes=0},stats:()=>({entries:entries.size,bytes,limit,hits,misses})};
 }
 function pave(c,x,y,w,h,width,opacity){
  if(!paving?.naturalWidth)return;
  const tile=c.createPattern(paving,'repeat');
  if(!tile)return;
  c.save();c.translate(x,y);
  const scale=width/paving.width;c.scale(scale,scale);
  c.globalCompositeOperation='multiply';c.globalAlpha=opacity;
  c.fillStyle=tile;c.fillRect(0,0,w/scale,h/scale);c.restore();
 }
 // Sky light, reflected lantern light and cool shadow vary with the district.
 const districts={
  grass:['#ffdb81','#282343'],ice:['#c3f4ff','#243069'],
  bog:['#d9ff8c','#172641'],roof:['#ffac61','#371944'],
  dungeon:['#ffab4a','#1e1235'],factory:['#ffe39c','#1e2a49'],
  brawl:['#ffdb81','#282343'],ctf:['#bdfaff','#203353'],siege:['#ffaa54','#1e153b']
 };
 function light(c,w,h,key,top=0){
  const [sun,shade]=districts[key]||districts.grass;
  c.save();c.beginPath();c.rect(0,top,w,h-top);c.clip();
  const sky=c.createLinearGradient(0,top,w,h);
  for(const [at,a] of [[0,'84'],[.21,'18'],[.44,'36'],[.58,'08'],[1,'8c']])sky.addColorStop(at,shade+a);
  c.globalCompositeOperation='multiply';c.fillStyle=sky;c.fillRect(0,top,w,h-top);
  c.globalCompositeOperation='screen';
  const rays=c.createLinearGradient(w*.12,0,w*.87,h*.54);
  for(const [at,a] of [[0,'00'],[.16,'25'],[.235,'08'],[.26,'14'],[.29,'09'],[.51,'00'],[.7,'23'],[.81,'00']])rays.addColorStop(at,sun+a);
  c.fillStyle=rays;c.fillRect(0,top,w,h-top);
  c.restore();
 }
 // Limit retries to rendering. Never repeat input, scoring or a simulation tick.
 function frameGuard(label,restore,stop=showFailure,now=()=>performance.now()){
  let first=-Infinity,count=0,stopped=false;
  return paint=>{
   if(stopped)return false;
   try{paint();return true;}
   catch(error){
    const time=now();
    if(time-first>10000){first=time;count=0;}
    const kind=error?.name==='InvalidStateError'?'surface':error?.name==='RangeError'?'range':'paint';
    console.warn('Display failure',label,kind,error);
     if(root.location?.protocol==='custard:')console.warn('CK_FAULT '+label+' '+kind);
    try{root.sessionStorage?.setItem('ck-display-fault',JSON.stringify({label,kind,time:Date.now()}));}catch{}
    if(++count<=2){
     try{restore();return true;}catch{}
    }
    stopped=true;stop(label);return false;
   }
  };
 }
 // An exception outside drawing must never replay a partial tick. Leave
 // a way back to the menu even when requestAnimationFrame stopped.
 function protectLoop(label,tick,fail=showFailure){
  let halted=false;
  return now=>{
   if(halted)return;
   try{tick(now);}
   catch(error){
    halted=true;
    const match=String(error?.stack||'').match(/(?:index\.html(?:\?qa=1)?|[\w-]+\.js):\d+:\d+/);
    const site=match?match[0]:'unknown';
    console.error('Interrupted frame',label,site,error);
     if(root.location?.protocol==='custard:')console.error('CK_FAULT '+label+' loop '+site);
    try{root.sessionStorage?.setItem('ck-loop-fault',JSON.stringify({label,site,time:Date.now()}));}catch{}
    fail(label,site);
   }
  };
 }
 function showFailure(label,site){
  if(document.getElementById('displayFailure'))return;
  const box=document.createElement('dialog');box.id='displayFailure';box.className='panel';
  const title=document.createElement('h2');title.textContent=site?'Play was interrupted':'The display stopped responding';
  const text=document.createElement('p');text.textContent='Reopen the main menu to load your last save. This match will end. Reference '+label+(site?' · '+site:'')+'.';
  const button=document.createElement('button');button.className='btn';button.textContent='Reopen main menu';
  button.onclick=()=>location.reload();box.oncancel=e=>e.preventDefault();
  box.append(title,text,button);document.body.append(box);box.showModal();button.focus();
 }
 const api={protectLoop,fitSurface,frameGuard,watch,framePool,paving,pave,light};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.CKRenderer=api;
})(globalThis);
