'use strict';
// Contain a failed renderer. Never recover into a match or write over a save.
const fs=require('node:fs'),path=require('node:path');
function decodeSample(message){
 if(typeof message!=='string'||message.length>180||!message.startsWith('CK_STATE '))return null;
 try{
  const [room,mode,scene,count,renderer,outfits,seconds,wave,phase]=JSON.parse(message.slice(9));
  const pick=(value,allowed)=>allowed.split(' ').includes(value)?value:null;
  const number=(value,max)=>Number.isInteger(value)&&value>=0&&value<=max?value:null;
  const area=pick(room,'menu story arena front');
  if(!area)return null;
  return {room:area,mode:pick(mode,'ffa teams lks kotp heist race flags hotpie brawl siege ctf horde'),
   scene:pick(scene,'courtyard frost factory dungeon roof bog bakehouse opening banquet aftermath puddings guard biscuit bridge stirling steve rind homecoming'),
   actors:number(count,200),renderer:pick(renderer,'webgl2 cold fallback'),outfits:number(outfits,128),seconds:number(seconds,86400),
   ...(area==='arena'&&mode==='horde'&&scene==='bakehouse'&&number(wave,15)>0?
     {wave,phase:pick(phase,'build attack won lost')}:{})};
 }catch{return null}
}
function record(directory,version,details,context){
 const file=path.join(directory,'renderer-faults.jsonl');
 try{
  const row={time:new Date().toISOString(),version,reason:details.reason,exitCode:details.exitCode};
  if(context)row.context=context;
  const old=fs.existsSync(file)?fs.readFileSync(file,'utf8').trim().split('\n').slice(-9):[];
  fs.writeFileSync(file,[...old,JSON.stringify(row),''].join('\n'));
 }catch{console.warn('Could not record the renderer failure.');}
}
function attach({win,app,dialog,directory,now=Date.now,reloadLimit=30000}){
 let leaving=false,pending=false,reopening=false,lastAttempt=-Infinity;
 const active=()=>!leaving&&!win.isDestroyed();
 function failedReload(){
  if(!active()||!reopening)return;
  reopening=false;
  dialog.showErrorBox('Custard Knights','The main menu could not reopen. Launch the game again to load your last save.');
  win.close();
 }
 let hangTimer,abortLoad,sample,lastSample;
 function log(details){
  const age=now()-lastSample;
  const context=sample&&age>=0&&age<60000?{...sample,ageMs:Math.round(age)}:null;
  record(directory,app.getVersion(),details,context);
 }
 function onConsole(event){
  const msg=event?.message;
  if(!active()||typeof msg!=='string'||msg.length>180||!msg.startsWith('CK_'))return;
  const next=decodeSample(msg);
  if(next){sample=next;lastSample=now();return;}
  const context=/^CK_CONTEXT (cast|scenery) (lost|restored)$/.exec(msg);
  if(context){log({reason:'webgl-'+context[1]+'-'+context[2],exitCode:0});return;}
  const fault=/^CK_FAULT (hall|front) (surface|range|paint|loop)(?: (unknown|(?:index\.html(?:\?qa=1)?|[a-z-]+\.js):\d{1,7}:\d{1,7}))?$/.exec(msg);
  if(fault)log({reason:fault.slice(1).filter(Boolean).join('-'),exitCode:0});
 }
 win.webContents.on('console-message',onConsole);
 win.webContents.on('did-start-loading',()=>{sample=null});

 function responsive(){clearTimeout(hangTimer);hangTimer=null;}
 function gpuExit(_event,details){
  if(active()&&details.type==='GPU'&&details.reason!=='clean-exit')
   log({reason:'gpu-'+details.reason,exitCode:details.exitCode});
 }
 app.on?.('child-process-gone',gpuExit);
 win.on('unresponsive',()=>{
  if(hangTimer||!active())return;
  hangTimer=setTimeout(()=>{
   if(active())log({reason:'unresponsive',exitCode:0});
  },10000);
  hangTimer.unref?.();
 });
 win.on('responsive',responsive);
 win.once('close',()=>{
  leaving=true;win.webContents.removeListener('console-message',onConsole);responsive();abortLoad?.();app.removeListener?.('child-process-gone',gpuExit);
 });
 win.webContents.on('render-process-gone',async(_event,details)=>{
  if(!active()||details.reason==='clean-exit')return;
  responsive();log(details);
  // A dead replacement may leave loadURL unresolved. Only suppress
  // duplicate events while the initial decision is still being made.
  if(reopening){failedReload();return;}
  if(pending)return;
  pending=true;
  try{
   const retry=now()-lastAttempt>=60000;
   const {response}=await dialog.showMessageBox(win,{
    type:'warning',title:'Custard Knights',message:'The game window stopped working.',
    detail:retry?'You can reopen the main menu. Your last saved progress will load. The current match cannot resume.':'The game stopped again during recovery. Close it and try a fresh launch.',
    buttons:retry?['Reopen main menu','Close game']:['Close game'],defaultId:0,cancelId:retry?1:0
   });
   if(!active())return;
   if(!retry||response!==0){win.close();return;}
   lastAttempt=now();reopening=true;
   let timer;
   const deadline=new Promise((_,reject)=>{
    abortLoad=()=>reject(new Error('Window closed'));
    timer=setTimeout(()=>{
     if(active())log({reason:'recovery-timeout',exitCode:0});
     reject(new Error('Menu recovery timed out'));
    },reloadLimit);
   });
   try{await Promise.race([win.loadURL('custard://game/index.html'),deadline]);}
   finally{clearTimeout(timer);abortLoad=null;}
  }catch{
   if(reopening)failedReload();
   else if(active())win.close();
  }finally{pending=false;reopening=false;}
 });
}
module.exports={attach,record};
