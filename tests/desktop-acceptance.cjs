// node tests/desktop-acceptance.cjs [path/to/Custard Knights.exe]
// Launches independent real processes. Never opens the player's normal save profile.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process'),{cleanUp}=require('./clean-up.cjs');
const root=path.resolve(__dirname,'..');
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'custard-acceptance-'));
const profile=path.join(temporary,'user-data');
fs.writeFileSync(path.join(temporary,'acceptance-profile.marker'),'Isolated acceptance profile\n');
const packaged=process.argv[2]&&path.resolve(process.argv[2]);
const executable=packaged||require('electron');
const run=(exe,phase)=>{
 const args=[...(!packaged?[root]:[]),`--acceptance-phase=${phase}`,`--acceptance-profile=${profile}`];
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(exe,args,{cwd:temporary,env,encoding:'utf8',timeout:60000,windowsHide:true});
 if(result.error||result.status!==0||!result.stdout.includes('DESKTOP_ACCEPTANCE_PASS'))
  throw Error(`Acceptance ${phase} failed: ${result.error||result.status}\n${result.stdout}\n${result.stderr}`);
 console.log(result.stdout.trim());
};
let failed=false;
try{
 run(executable,'write');run(executable,'read');run(executable,'launcher');
 run(executable,'recovery');
 const deadline=Date.now()+30000,wait=new Int32Array(new SharedArrayBuffer(4));
 while(!fs.existsSync(path.join(profile,'recovery-returned'))){
  if(Date.now()>deadline)throw Error('No saved hall after restart');
  Atomics.wait(wait,0,0,100);
 }
 console.log('DESKTOP_RECOVERY_PASS: simulated stall, cancelled obsolete choice, real locked relaunch and saved hall');
 if(packaged){
  const relocated=path.join(temporary,'updated-install');
  fs.cpSync(path.dirname(packaged),relocated,{recursive:true});
  run(path.join(relocated,path.basename(packaged)),'read');
 }
 console.log('DESKTOP_RESTART_PASS: fresh profile, normal close, separate processes'+(packaged?', relocated complete installation':'')+', earned legacy/collection rewards, pinned partial goal, outfit preset, campaign spoons/unlock/assistance, settings, offline assets, launcher reuse and fullscreen');
}catch(error){failed=true;throw error;}
finally{
 // The harness made this marked folder, and everything it started has been told to go.
 try{const {tries,ms}=cleanUp(temporary,{parent:os.tmpdir()});console.log(`DESKTOP_CLEAN_UP: temporary folder deleted, ${tries} ${tries===1?'try':'tries'}, ${ms} ms`);}
 catch(error){if(!failed)throw error;console.error(error.message);} // Never in place of what went wrong first.
}
