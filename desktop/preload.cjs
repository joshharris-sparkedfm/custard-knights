'use strict';
// The only door between the game page and the program around it. The page gets
// these few calls and nothing else. Isolation and the sandbox stay on.
const {contextBridge,ipcRenderer}=require('electron');
const MARK='ck.shell.seq',EVERY=1000;
const home=location.protocol==='custard:'&&location.host==='game';
// The number of the last save this browser store took part in.
const seen=()=>Number(localStorage.getItem(MARK))||0;
let skip=null,last=null,busy=false,blocked=!home,misses=0,wait=0,wiped=0;

function snapshot(){
 const all={};
 for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(/^ck[-.]/.test(key)&&!skip?.test(key))all[key]=localStorage.getItem(key);}
 return Object.fromEntries(Object.entries(all).sort(([a],[b])=>a<b?-1:1));
}
// The new number goes into the store in the same breath as the reading of it.
// A store that falls back in time then falls back to an older number as well.
function next(){
 const data=snapshot(),text=JSON.stringify(data);
 // A slate that is still being wiped, key by key, is not progress to keep.
 if(wiped){wiped=text==='{}'?0:wiped-1;last=text;return null;}
 if(text===last)return null;
 const from=seen(),seq=from+1;
 if(text==='{}'&&!from){last=text;return null;} // An untouched store stays untouched.
 try{localStorage.setItem(MARK,String(seq));}catch{}
 return {text,ask:{seen:from,seq,data}};
}
function heard(reply,text,seq){
 if(!reply?.ok){wait=Math.min(60,5*++misses);return false;}
 misses=0;wait=0;last=text;
 if(reply.seq>seq&&reply.seq>seen())try{localStorage.setItem(MARK,String(reply.seq));}catch{}
 return true;
}
async function tick(){
 if(blocked||busy||wait-->0)return;wait=0;
 const job=next();if(!job)return;
 busy=true;
 try{heard(await ipcRenderer.invoke('ck:save',job.ask),job.text,job.ask.seq);}
 catch{heard(null);}
 finally{busy=false;}
}
// On the way out there is no time to wait for an answer.
function now(){
 if(blocked)return false;
 const job=next();return job?heard(ipcRenderer.sendSync('ck:save-now',job.ask),job.text,job.ask.seq):true;
}
// Before the game reads anything, a store that is empty or behind is filled.
function begin(){
 const mine=snapshot(),reply=ipcRenderer.sendSync('ck:begin',{seen:seen(),data:mine});
 if(!reply){blocked=true;return;}
 skip=new RegExp(reply.skip);
 if(!reply.restore)return;
 try{
  for(const key of Object.keys(mine))if(!skip.test(key)&&!(key in reply.restore))localStorage.removeItem(key);
  for(const [key,value] of Object.entries(reply.restore))localStorage.setItem(key,value);
  localStorage.setItem(MARK,String(reply.seq));
 }catch{
  // Half filled is worse than the file. Leave the file alone until next time.
  blocked=true;
 }
}
if(home){
 begin();
 setInterval(tick,EVERY);
 // Closing the window does not wait for pagehide, so both are used.
 for(const last of ['beforeunload','pagehide'])addEventListener(last,()=>{now();ipcRenderer.sendSync('ck:leaving');});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)tick();});
}
contextBridge.exposeInMainWorld('CKShell',{
 info:()=>ipcRenderer.invoke('ck:info'),
 fullscreen:on=>ipcRenderer.invoke('ck:fullscreen',!!on),
 save:()=>now(),
 // Finished by the time it returns. The caller then empties the browser store.
 wipe(){
  const gone=ipcRenderer.sendSync('ck:wipe')===true;
  wiped=10;try{localStorage.removeItem(MARK);}catch{}
  return gone;
 },
 open:which=>ipcRenderer.invoke('ck:open',which==='saves'?'saves':'crashes'),
 unlock:id=>/^[A-Z0-9_]{1,64}$/.test(String(id))?ipcRenderer.invoke('ck:unlock',String(id)):Promise.resolve(false)
});
