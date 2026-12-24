'use strict';
// node tests/desktop-store.cjs [ordinary.exe] [store.exe]
// The shop build is the same game with the self checks taken out. Every switch is
// first shown to do something in the ordinary build, then nothing in the shop one.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn,spawnSync}=require('node:child_process'),{createHash}=require('node:crypto'),{cleanUp}=require('./clean-up.cjs');
const dist=path.join(__dirname,'..','dist'),name=path.join('Custard Knights-win32-x64','Custard Knights.exe'),plain=path.resolve(process.argv[2]||path.join(dist,name)),shop=path.resolve(process.argv[3]||path.join(dist,'store',name));
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'custard-store-')),sleep=ms=>new Promise(r=>setTimeout(r,ms)),mine=new Set(),ok=(v,what)=>{if(!v)throw Error(what);};
const end=pid=>spawnSync('taskkill',['/PID',String(pid),'/T','/F'],{windowsHide:true});process.on('exit',()=>mine.forEach(end));
function start(exe,args){
 const folder=fs.mkdtempSync(path.join(temporary,'play-')),temp=fs.mkdtempSync(path.join(temporary,'temp-')),env={...process.env,TMP:temp,TEMP:temp};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(exe,['--save-folder='+folder,'--mute-audio',...args],{cwd:temporary,env,stdio:['ignore','pipe','pipe']}),app={pid:child.pid,folder,temp,out:'',over:null};mine.add(child.pid);
 for(const s of [child.stdout,child.stderr])s.on('data',d=>app.out+=d);app.done=new Promise(r=>child.once('exit',code=>{mine.delete(child.pid);r(app.over={code});}));return app;
}
const title=pid=>spawnSync('powershell',['-NoProfile','-Command',`(Get-Process -Id ${pid}).MainWindowTitle`],{encoding:'utf8',windowsHide:true}).stdout.trim();
(async()=>{
 const asar=await import('@electron/asar'),read=exe=>{const at=path.join(path.dirname(exe),'resources','app.asar'),out={};for(const e of asar.listPackage(at)){const f=e.replace(/^[/\\]+/,'');if(!asar.statFile(at,f).files)out[f.replaceAll('\\','/')]=asar.extractFile(at,f);}return out;};
 const a=read(plain),b=read(shop),checks=['checks','acceptance','online-smoke','faction-smoke'].map(f=>`desktop/${f}.cjs`),hash=v=>createHash('sha256').update(v).digest('hex');
 ok(Object.keys(a).filter(f=>!(f in b)).sort().join()===checks.sort().join(),'Files left out: '+Object.keys(a).filter(f=>!(f in b)));ok(!Object.keys(b).some(f=>!(f in a)),'Files added');
 for(const f of Object.keys(b))if(f!=='package.json')ok(hash(a[f])===hash(b[f]),'Different: '+f);
 ok(JSON.parse(b['package.json']).flavour==='store'&&!JSON.parse(a['package.json']).flavour,'mark');
 for(const [f,v] of Object.entries(b))if(f.startsWith('desktop/')&&f.endsWith('.cjs'))ok(!/smoke|acceptance/i.test(v.toString()),'Mentioned in '+f);
 console.log(`PASS same game, ${Object.keys(b).length} files, only the ${checks.length} check files left out`);
 const version=JSON.parse(b['package.json']).version;
 // Ordinary first: the switch works, so silence from the shop build means something.
 const one=start(plain,['--smoke-test']);await Promise.race([one.done,sleep(60000)]);ok(one.over?.code===0&&one.out.includes('DESKTOP_SMOKE_PASS'),'The ordinary build no longer answers --smoke-test\n'+one.out);console.log('PASS ordinary build answers --smoke-test');
 const profile=path.join(temporary,'custard-acceptance-x','user-data');fs.mkdirSync(path.dirname(profile));fs.writeFileSync(path.join(path.dirname(profile),'acceptance-profile.marker'),'x');
 for(const args of [['--smoke-test'],['--online-smoke'],['--faction-smoke'],['--acceptance-phase=write','--acceptance-profile='+profile]]){
  const app=start(shop,args);await sleep(12000);ok(!app.over,args[0]+' closed the shop build: '+JSON.stringify(app.over)+app.out);ok(!/DESKTOP_|SMOKE|ACCEPTANCE/.test(app.out),args[0]+' was answered: '+app.out);
  ok(fs.existsSync(path.join(app.folder,'crashes','running.json')),args[0]+': not started as the game');ok(!fs.readdirSync(app.temp).some(f=>f.startsWith('custard-smoke-')),args[0]+' made a check folder');ok(!fs.existsSync(profile),args[0]+' made a check profile');
  ok(title(app.pid)===`Custard Knights ${version}`,'Window: '+title(app.pid));
  spawnSync('taskkill',['/PID',String(app.pid)],{windowsHide:true});await Promise.race([app.done,sleep(15000)]);ok(app.over?.code===0,args[0]+': did not close by its own cross');ok(!fs.existsSync(path.join(app.folder,'crashes','running.json')),'It was not a clean close');
  console.log('PASS shop build ignores '+args[0]+': an ordinary window, closed by its own cross');
 }
 for(const [exe,expected] of [[plain,true],[shop,false]]){
  const app=start(exe,['--remote-debugging-port=0']);let opened=false;for(let i=0;i<80&&!opened;i++){await sleep(100);opened=fs.existsSync(path.join(app.folder,'DevToolsActivePort'))||/DevTools listening/.test(app.out);}
  ok(opened===expected,`debugging port ${expected?'did not open in the ordinary build, so this proves nothing':'opened in the shop build'}`);end(app.pid);await app.done;
 }
 console.log('PASS shop build opens no debugging port');console.log('DESKTOP_STORE_PASS');
})().catch(error=>{console.error('DESKTOP_STORE_FAIL',error);process.exitCode=1;}).finally(()=>{mine.forEach(end);try{cleanUp(temporary,{parent:os.tmpdir()});}catch(error){console.error(error.message);process.exitCode=1;}});
