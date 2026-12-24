'use strict';
// Where the window was, how big, on which screen and whether it filled it.
const fs=require('node:fs'),path=require('node:path');
const SIZE={width:1280,height:800},LEAST={width:800,height:600};
const num=v=>Number.isFinite(v)&&Math.abs(v)<1e6;
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));

// saved: what read() returned. screens: Electron's list, each with an id and the
// area a window may use. Always answers with a window that can be seen and moved.
function place(saved,screens,main=screens[0]){
 const was=saved&&['x','y','width','height'].every(k=>num(saved[k]))&&saved.width>0&&saved.height>0?saved:null;
 const area=s=>s.workArea||s.bounds;
 if(!was)return {...fit({...SIZE},area(main)),maximized:false,fullscreen:!!saved?.fullscreen};
 const box={x:was.x,y:was.y,width:was.width,height:was.height};
 // The same screen, if it is still there and the window still touches it. A
 // screen that has been unplugged, moved or shrunk gives way to the best other.
 const same=screens.find(s=>s.id===was.screen&&overlap(box,area(s))>0);
 const seen=screens.map(s=>[overlap(box,area(s)),s]).sort((a,b)=>b[0]-a[0])[0];
 const on=same||(seen[0]>0?seen[1]:null);
 const spot=on?fit(box,area(on),true):fit({width:box.width,height:box.height},area(main));
 return {...spot,maximized:!!was.maximized,fullscreen:!!was.fullscreen};
}
function fit(box,room,keep=false){
 const width=Math.round(Math.min(Math.max(box.width,Math.min(LEAST.width,room.width)),room.width)),height=Math.round(Math.min(Math.max(box.height,Math.min(LEAST.height,room.height)),room.height));
 const inside=(v,from,space,size)=>Math.round(Math.min(Math.max(v,from),from+space-size));
 return keep?{x:inside(box.x,room.x,room.width,width),y:inside(box.y,room.y,room.height,height),width,height}:
  {x:Math.round(room.x+(room.width-width)/2),y:Math.round(room.y+(room.height-height)/2),width,height};
}
// A Deck and a living room PC in Big Picture have no desktop to put a window on.
const wantsFull=env=>['SteamDeck','SteamTenfoot'].some(k=>env[k]&&env[k]!=='0');

function read(file){try{const v=JSON.parse(fs.readFileSync(file,'utf8'));return v&&typeof v==='object'&&!Array.isArray(v)?v:null;}catch{return null;}}
function write(file,state){
 try{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.new',JSON.stringify(state));fs.renameSync(file+'.new',file);return true;}catch{return false;}
}
// forced: a Deck or Big Picture. That is not the player's choice for this PC, so
// it is not remembered as one until they change it themselves.
function remember({win,file,screen,forced=false,saved=null,delay=600}){
 let timer=null,last=JSON.stringify(saved),chosen=!forced,big=!!saved?.maximized;
 function keep(){
  clearTimeout(timer);timer=null;if(win.isDestroyed())return;
  const box=win.getNormalBounds(),full=win.isFullScreen();
  if(!full)big=win.isMaximized(); // Full screen hides whether it was maximised underneath.
  // The screen it is on now. Full screen on the second monitor stays there.
  const state={...box,screen:screen.getDisplayMatching(win.getBounds()).id,maximized:big,fullscreen:chosen?full:!!saved?.fullscreen};
  const text=JSON.stringify(state);if(text===last)return;
  if(write(file,state))last=text;
 }
 const soon=()=>{clearTimeout(timer);timer=setTimeout(keep,delay);timer.unref?.();};
 for(const event of ['resize','move','maximize','unmaximize','enter-full-screen','leave-full-screen'])win.on(event,soon);
 win.on('close',keep);
 return {keep,choose(on){chosen=true;win.setFullScreen(on);soon();return win.isFullScreen();}};
}
module.exports={place,wantsFull,read,write,remember,SIZE};
