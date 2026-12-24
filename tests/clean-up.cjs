'use strict';
// Windows lets go of a program's files a little after the program itself has
// gone: its crash watcher and the virus scanner are the last to leave. One try, or
// five in three seconds, was not enough. This waits, then says plainly what is stuck.
const fs=require('node:fs'),path=require('node:path');
const LATER=new Set(['EPERM','EBUSY','ENOTEMPTY','EACCES','EMFILE','ENFILE']),pause=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
function left(at){try{return fs.statSync(at).isDirectory()?fs.readdirSync(at).flatMap(name=>left(path.join(at,name))):[at];}catch{return [];}}
function cleanUp(folder,{parent,wait=30000,rm=at=>fs.rmSync(at,{recursive:true,force:true})}={}){
 // Only ever a folder this run made, directly inside the one it was told about.
 if(!parent||path.dirname(path.resolve(folder))!==path.resolve(parent)||!path.basename(folder))throw Error('Refusing to delete '+folder);
 const began=Date.now();let tries=0;
 for(;;){
  tries++;
  try{rm(folder);if(!fs.existsSync(folder))return {tries,ms:Date.now()-began};}
  catch(error){if(!LATER.has(error.code))throw error;}
  if(Date.now()-began>=wait){
   const files=left(folder);
   throw Error(`The checks are done, but their temporary folder could not be deleted after ${Math.round(wait/1000)} seconds: ${folder}\nStill there: ${files.slice(0,5).join(', ')||'empty folders'}${files.length>5?` and ${files.length-5} more`:''}`);
  }
  pause(Math.min(1000,100*tries));
 }
}
module.exports={cleanUp};
