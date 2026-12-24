'use strict';
// What happened when the game fell over. One folder on this PC holds all of it,
// and nothing in it is ever sent anywhere.
const fs=require('node:fs'),path=require('node:path');
const KEEP=10,ROWS=50,PER_RUN=200;
const NOTE=`Custard Knights keeps its own notes here for when it falls over.

Files ending in .dmp      a snapshot of the game at the moment it crashed. The newest ten are kept.
app-errors.jsonl          faults in the program around the game.
renderer-faults.jsonl     faults in the game window or the graphics.

None of this is sent to anyone, not even to us. A snapshot can hold things that were in the
game's memory, such as the name you typed in. If you would like us to look into a crash, you
choose what to send. You can delete anything in this folder.
`.replace(/\n/g,'\r\n');

function dumps(folder){
 const found=[];
 for(const place of ['','reports','pending','completed','new']){
  const at=path.join(folder,place);let names=[];
  try{names=fs.readdirSync(at);}catch{}
  for(const name of names)if(name.endsWith('.dmp'))
   try{const file=path.join(at,name);found.push({file,at:fs.statSync(file).mtimeMs});}catch{}
 }
 return found.sort((a,b)=>b.at-a.at);
}
// A dump that Windows still has open is left for the next start.
function prune(folder,keep=KEEP){
 let gone=0;
 for(const {file} of dumps(folder).slice(keep))try{fs.unlinkSync(file);gone++;}catch{}
 return gone;
}
function addRow(file,row,keep=ROWS){
 let old=[];
 try{old=fs.readFileSync(file,'utf8').trim().split('\n').filter(Boolean).slice(1-keep);}catch{}
 fs.writeFileSync(file,[...old,JSON.stringify(row),''].join('\n'));
}
function open({app,crashReporter,folder,version}){
 let written=0;
 const errors=path.join(folder,'app-errors.jsonl'),running=path.join(folder,'running.json');
 fs.mkdirSync(folder,{recursive:true});
 function log(where,error){
  // A fault that repeats every frame must not grind the disk.
  if(written++>=PER_RUN)return;
  try{addRow(errors,{time:new Date().toISOString(),version,where,error:String(error?.stack||error).slice(0,2000)});}
  catch{console.warn('Could not write to the crash folder.');}
 }
 try{fs.writeFileSync(path.join(folder,'READ ME.txt'),NOTE);}catch{}
 try{
  app.setPath('crashDumps',folder);
  crashReporter.start({uploadToServer:false,globalExtra:{version}});
 }catch(error){log('crash reporter',error);}
 prune(folder);
 return {folder,log,prune:()=>prune(folder),count:()=>dumps(folder).length,
  // Left behind by a crash, a power cut or a forced close, and by nothing else.
  begin(){
   let last=null;try{last=JSON.parse(fs.readFileSync(running,'utf8'));}catch{}
   if(last){
    const after=dumps(folder).find(d=>d.at>=Date.parse(last.started));
    log('last run',`The run that began ${last.started} (${last.version}) never closed properly. `+
     (after?'Its crash file is '+path.basename(after.file)+'.':'It left no crash file, so the power, Windows or a forced close may have ended it.'));
   }
   try{fs.writeFileSync(running,JSON.stringify({started:new Date().toISOString(),version}));}catch{}
   return !!last;
  },
  end(){try{fs.unlinkSync(running);}catch{}}
 };
}
module.exports={open,dumps,prune,KEEP};
