'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const {cleanUp}=require('./clean-up.cjs');
const make=()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-clean-'));fs.mkdirSync(path.join(dir,'updated-install','resources'),{recursive:true});fs.writeFileSync(path.join(dir,'updated-install','game.exe'),'x');return dir;};
const here=o=>({parent:os.tmpdir(),...o});
test('a program that is slow to let go of its files is waited for',{skip:process.platform!=='win32'},async()=>{
 // A running program locks its own exe. This one leaves by itself after four seconds.
 const dir=make(),exe=path.join(dir,'updated-install','slow.exe');fs.copyFileSync(process.execPath,exe);
 const child=spawn(exe,['-e','console.log(1);setTimeout(()=>{},4000)'],{stdio:['ignore','pipe','ignore'],windowsHide:true}),gone=new Promise(r=>child.once('exit',r));
 await new Promise(r=>child.stdout.once('data',r));
 assert.throws(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:20}),/EPERM|EBUSY|ENOTEMPTY|EACCES/,'the old way gives up');
 const done=cleanUp(dir,here());assert.equal(fs.existsSync(dir),false);assert.ok(done.tries>1&&done.ms>1000,JSON.stringify(done));await gone;
});
test('a folder that never comes free is named, with what is in it, and the wait has an end',()=>{
 const dir=make();try{let n=0;const stuck=()=>{n++;throw Object.assign(Error('no'),{code:'EPERM'})};assert.throws(()=>cleanUp(dir,here({wait:250,rm:stuck})),error=>/checks are done/.test(error.message)&&error.message.includes(dir)&&/game\.exe/.test(error.message));assert.ok(n>1);}
 finally{cleanUp(dir,here());}
});
test('a different kind of fault is not waited for, and only a folder of its own is ever deleted',()=>{
 const dir=make();let n=0;assert.throws(()=>cleanUp(dir,here({rm(){n++;throw Object.assign(Error('odd'),{code:'EIO'})}})),/odd/);assert.equal(n,1);
 for(const at of [os.tmpdir(),path.join(dir,'updated-install'),path.parse(dir).root])assert.throws(()=>cleanUp(at,here()),/Refusing/,at);assert.throws(()=>cleanUp(dir,{}),/Refusing/);
 assert.ok(fs.existsSync(path.join(dir,'updated-install','game.exe')));cleanUp(dir,here());assert.equal(fs.existsSync(dir),false);
});
