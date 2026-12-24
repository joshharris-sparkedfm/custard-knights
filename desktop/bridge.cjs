'use strict';
// Answers the few calls in preload.cjs, and only when the game's own page asks.
const fs=require('node:fs'),{HERE}=require('./savefile.cjs');
function attach({ipcMain,win,shell,saves,crashes,place,platform,version}){
 const page=win.webContents;
 const own=event=>!win.isDestroyed()&&event.sender===page&&event.senderFrame===page.mainFrame&&String(event.senderFrame?.url).startsWith('custard://game/');
 const safe=(name,work)=>(event,arg)=>{
  if(!own(event))return null;
  try{return work(arg);}catch(error){crashes.log('call '+name,error);return null;}
 };
 // A sync call with no answer would freeze the page for good.
 const sync=(name,work)=>{const run=safe(name,work);ipcMain.on('ck:'+name,(event,arg)=>{event.returnValue=run(event,arg);});};
 const ask=(name,work)=>ipcMain.handle('ck:'+name,safe(name,work));
 sync('begin',arg=>({...saves.begin(arg||{}),skip:HERE.source}));
 sync('save-now',arg=>saves.save(arg||{}));
 // The Quit button closes the page, and the window then goes without a 'close'
 // event. This is the only word of it, so the last few things are done here.
 sync('leaving',()=>{place.keep();page.session.flushStorageData();return true;});
 sync('wipe',()=>saves.wipe());
 ask('save',arg=>saves.save(arg||{}));
 ask('info',()=>({version,fullscreen:win.isFullScreen(),crashes:crashes.count(),save:saves.status()}));
 ask('fullscreen',on=>place.choose(on===true));
 ask('open',async which=>{const folder=which==='saves'?saves.dir:crashes.folder;fs.mkdirSync(folder,{recursive:true});return !await shell.openPath(folder);});
 ask('unlock',id=>platform.unlock(id)===true);
}
module.exports={attach};
