'use strict';
// node tests/desktop-safety.cjs "path/to/Custard Knights.exe" [--pictures=folder]
// Breaks a packaged copy of the game on purpose and checks that nothing is lost.
// Every run uses a temporary save folder of its own. It never goes near the
// player's saves, and it only ever ends programs that it started itself.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn,spawnSync}=require('node:child_process'),{cleanUp}=require('./clean-up.cjs');
const exe=path.resolve(process.argv[2]||''),install=path.dirname(exe),pictures=process.argv.find(a=>a.startsWith('--pictures='))?.slice(11);
if(!exe.endsWith('.exe')||!fs.existsSync(exe))throw Error('Give me the packaged program');
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'custard-safety-')),sleep=ms=>new Promise(r=>setTimeout(r,ms)),mine=new Set(),results=[];
const end=pid=>spawnSync('taskkill',['/PID',String(pid),'/T','/F'],{windowsHide:true});
process.on('exit',()=>mine.forEach(end));
async function until(check,ms,label){const stop=Date.now()+ms;for(;;){const v=await check();if(v)return v;if(Date.now()>stop)throw Error('Waited too long for '+label);await sleep(60);}}
function socket(url,gone=()=>{}){return new Promise((ok,no)=>{const ws=new WebSocket(url),wait=new Map();let n=0;
 ws.onerror=()=>no(Error('no socket'));ws.onclose=()=>{for(const p of wait.values())p[1](Error('socket closed'));wait.clear();gone();};
 ws.onmessage=m=>{const d=JSON.parse(m.data),p=wait.get(d.id);if(!p)return;wait.delete(d.id);d.error?p[1](Error(d.error.message)):p[0](d.result);};
 ws.onopen=()=>ok((method,params={})=>new Promise((a,b)=>{wait.set(++n,[a,b]);ws.send(JSON.stringify({id:n,method,params}));}));});}
function start(folder,{args=[],env={},program=exe}={}){
 const full={...process.env,...env};if(!('ELECTRON_RUN_AS_NODE' in env))delete full.ELECTRON_RUN_AS_NODE;
 const child=spawn(program,['--save-folder='+folder,'--mute-audio',...args],{cwd:temporary,env:full,stdio:['ignore','pipe','pipe']}),app={pid:child.pid,out:'',over:null};
 mine.add(child.pid);for(const s of [child.stdout,child.stderr])s.on('data',d=>app.out+=d);
 app.done=new Promise(r=>child.once('exit',(code,signal)=>{mine.delete(child.pid);r(app.over={code,signal});}));app.kill=async()=>{end(child.pid);await app.done;};return app;
}
// The window must be gone by now. On a very busy PC Windows can take longer to
// clear the program itself away, so that is waited for and always written down.
async function slow(app){
 if(!app.gone)throw Error('The window would not close');const t=Date.now();
 const left=spawnSync('powershell',['-NoProfile','-Command',`Get-CimInstance Win32_Process | ? { $_.ProcessId -eq ${app.pid} -or $_.ParentProcessId -eq ${app.pid} } | % { [string]$_.ProcessId + ' ' + [regex]::Match($_.CommandLine,'--type=\\S+').Value }; 'processor ' + (Get-CimInstance Win32_Processor).LoadPercentage + '%'`],{encoding:'utf8',windowsHide:true}).stdout.trim().split(/\s*\n/).join(', ');
 if(!await Promise.race([app.done,sleep(60000)]))throw Error('The window closed but the program never ended: '+left);
 console.log(`NOTE slow to end: ${15+Math.round((Date.now()-t)/1000)}s after Quit, window already gone. Still there at 15s: ${left}`);
}
async function game(folder,o={}){
 fs.rmSync(path.join(folder,'DevToolsActivePort'),{force:true});
 const app=start(folder,{...o,args:['--remote-debugging-port=0','--remote-allow-origins=*',...(o.args||[])]});
 const port=await until(()=>{if(app.over)throw Error('It closed at once: '+JSON.stringify(app.over)+app.out);try{return fs.readFileSync(path.join(folder,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}},40000,'the game');
 const get=async at=>(await fetch(`http://127.0.0.1:${port}${at}`)).json();
 app.browser=await socket((await get('/json/version')).webSocketDebuggerUrl);
 app.page=await socket((await until(async()=>(await get('/json')).find(t=>t.type==='page'&&t.url.startsWith('custard:')),40000,'the page')).webSocketDebuggerUrl,()=>{app.gone=true;});
 app.js=async code=>{const r=await app.page('Runtime.evaluate',{expression:code,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 app.info=()=>app.js('CKShell.info()');app.matches=()=>app.js("JSON.parse(localStorage.getItem('ck-progress')||'{}').matches||0");
 app.play=n=>app.js(`localStorage.setItem('ck-progress',JSON.stringify({version:1,earned:${n*5},matches:${n},wins:0,ch:{},unlocked:[],receipts:[]}));localStorage.setItem('ck-name','Bln')`);
 app.quit=async()=>{app.js("document.getElementById('quitConfirm').click()").catch(()=>{});if(!await Promise.race([app.done,sleep(15000)]))await slow(app);return app.over;};
 app.shot=async name=>{if(!pictures)return;const r=await app.page('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(pictures,name),Buffer.from(r.data,'base64'));};
 await until(()=>app.js("document.readyState==='complete'&&(!document.getElementById('menu').hidden||!document.getElementById('firstLaunch').hidden)").catch(()=>false),40000,'the menu');
 return app;
}
const fresh=name=>fs.mkdtempSync(path.join(temporary,name+'-')),saves=folder=>path.join(folder,'saves','local'),file=folder=>path.join(saves(folder),'progress.json');
const row=folder=>JSON.parse(fs.readFileSync(file(folder),'utf8')),count=folder=>{try{return JSON.parse(row(folder).data['ck-progress']).matches}catch{return 0}};
const dumps=folder=>{try{return fs.readdirSync(path.join(folder,'crashes'),{recursive:true}).filter(f=>f.endsWith('.dmp'))}catch{return []}},log=folder=>{try{return fs.readFileSync(path.join(folder,'crashes','app-errors.jsonl'),'utf8')}catch{return ''}};
const forget=folder=>{for(const name of ['Local Storage','Session Storage'])fs.rmSync(path.join(folder,name),{recursive:true,force:true,maxRetries:30,retryDelay:200});};
const same=(a,b,what)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${what}: ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);},ok=(v,what)=>{if(!v)throw Error(what);};
async function prove(name,work){const t=Date.now();let detail;try{detail=await work();}catch(error){error.message=name+': '+error.message;throw error;}results.push(name);console.log(`PASS ${name}${detail?' ('+detail+')':''} ${((Date.now()-t)/1000).toFixed(1)}s`);}
const history=async(folder,upTo)=>{const a=await game(folder);for(let n=1;n<=upTo;n++){await a.play(n);same(await a.js('CKShell.save()'),true,'save '+n);}await a.quit();same(count(folder),upTo,'saved');};

(async()=>{
 await prove('a forced crash of the main program leaves a crash file, and the next start says so',async()=>{
  const folder=fresh('main'),a=await game(folder);await a.play(3);await a.js('CKShell.save()');a.browser('Browser.crash').catch(()=>{});await Promise.race([a.done,sleep(20000)]);
  ok(a.over&&a.over.code!==0,'it did not crash');await until(()=>dumps(folder).length===1,15000,'the crash file');
  const size=fs.statSync(path.join(folder,'crashes',dumps(folder)[0])).size;ok(size>50000,'the crash file is empty');
  const b=await game(folder);ok(/never closed properly/.test(log(folder))&&log(folder).includes('.dmp'),'not noted');same(await b.matches(),3,'progress');same((await b.info()).crashes,1,'count');await b.quit();return Math.round(size/1024)+' KB';
 });
 await prove('a forced crash of the page leaves a crash file and a line saying where it was',async()=>{
  const folder=fresh('page'),a=await game(folder);a.page('Page.crash').catch(()=>{});await until(()=>dumps(folder).length===1,15000,'the crash file');
  await until(()=>{try{return /"reason":"crashed"/.test(fs.readFileSync(path.join(folder,'crashes','renderer-faults.jsonl'),'utf8'))}catch{}},15000,'the line');ok(!a.over,'the program went down with its page');await a.kill();
 });
 await prove('only the newest ten crash files are kept',async()=>{
  const folder=fresh('ten'),at=path.join(folder,'crashes','reports');fs.mkdirSync(at,{recursive:true});
  for(let i=0;i<14;i++){const f=path.join(at,`old-${i}.dmp`);fs.writeFileSync(f,'x');fs.utimesSync(f,1e9+i,1e9+i);}
  const a=await game(folder);await a.quit();same(dumps(folder).map(f=>path.basename(f)).sort(),[4,5,6,7,8,9,10,11,12,13].map(i=>`old-${i}.dmp`).sort(),'kept');
 });
 await prove('the browser store is deleted: progress comes back',async()=>{
  const folder=fresh('store');await history(folder,6);forget(folder);const a=await game(folder);same(await a.matches(),6,'matches');same(await a.js("localStorage.getItem('ck-name')"),'Bln','name');same((await a.info()).save.notice,null,'notice');await a.quit();
 });
 await prove('something won a moment before leaving is saved, by the Quit button and by the cross',async()=>{
  const folder=fresh('leave');for(const [n,how] of [[4,'button'],[5,'cross']]){
   const a=await game(folder);
   // Set and gone within the same second, so only the save on the way out can have it.
   if(how==='button'){a.js(`localStorage.setItem('ck-progress',JSON.stringify({version:1,earned:${n*5},matches:${n},wins:0,ch:{},unlocked:[],receipts:[]}));document.getElementById('quitConfirm').click()`).catch(()=>{});}
   else{await a.play(n);spawnSync('taskkill',['/PID',String(a.pid)],{windowsHide:true});}
   if(!await Promise.race([a.done,sleep(15000)]))await slow(a);same(count(folder),n,'saved by the '+how);
  }
 });
 await prove('the newest save is damaged as well: an older copy is used, and the player is told',async()=>{
  const folder=fresh('older');await history(folder,6);forget(folder);fs.writeFileSync(file(folder),Buffer.alloc(900));
  const a=await game(folder);same(await a.matches(),5,'matches');same((await a.info()).save.notice,'older','notice');await until(()=>a.js("!!document.getElementById('saveNotice')"),20000,'the notice');await a.shot('save-older-packaged.png');
  await a.js("document.getElementById('saveNoticeDone').click()");await a.quit();ok(fs.readdirSync(saves(folder)).some(f=>f.startsWith('progress.damaged-')),'damaged file thrown away');
 });
 await prove('every copy is damaged: the game starts with a clear message and keeps the damaged files',async()=>{
  const folder=fresh('all');await history(folder,6);forget(folder);const names=fs.readdirSync(saves(folder));for(const f of names)fs.writeFileSync(path.join(saves(folder),f),'broken '+f);
  const a=await game(folder);same((await a.info()).save.notice,'damaged','notice');await until(()=>a.js("/fresh start/.test(document.getElementById('saveNotice')?.innerText)"),20000,'the message');await a.shot('save-damaged-packaged.png');
  await a.play(1);await a.js('CKShell.save()');await a.quit();same(count(folder),1,'new progress');
  const all=fs.readdirSync(saves(folder)).map(f=>fs.readFileSync(path.join(saves(folder),f),'utf8'));for(const f of names)ok(all.includes('broken '+f),f+' thrown away');return names.length+' damaged files kept';
 });
 await prove('killed in the middle of saving, again and again: no loss',async()=>{
  const folder=fresh('kill');let said=0,rounds=8,half=0;
  for(let i=0;i<rounds;i++){
   const a=await game(folder),found=await a.matches();ok(found>=said,`kill ${i}: had ${said}, found ${found}`);
   // Saves back to back, telling us the number of each one that has finished.
   a.js(`(async()=>{let n=${found};window.last=n;for(;;){n++;localStorage.setItem('ck-progress',JSON.stringify({version:1,earned:n*5,matches:n,wins:0,ch:{},unlocked:[],receipts:[]}));localStorage.setItem('ck-ledger-1',JSON.stringify({rounds:n,pad:'x'.repeat(n%9*3000)}));if(CKShell.save())window.last=n;await new Promise(r=>setTimeout(r,0));}})()`).catch(()=>{});
   const stop=Date.now()+300+Math.random()*700;while(Date.now()<stop)said=Math.max(said,await a.js('window.last||0').catch(()=>said));
   await a.kill();if(fs.readdirSync(saves(folder)).some(f=>/\.(new|spare)$/.test(f)))half++;ok(count(folder)>=said-0||fs.existsSync(file(folder)+'.new'),'file behind');
  }
  // The harder half: the browser store is gone too, so only the file can answer.
  forget(folder);const a=await game(folder),found=await a.matches();ok(found>=said,`file alone: had ${said}, found ${found}`);await a.quit();return `${rounds} kills, ${found} saves, ${half} caught half way`;
 });
 await prove('an older game leaves a newer kind of save alone, and says so',async()=>{
  const folder=fresh('newer');fs.mkdirSync(saves(folder),{recursive:true});const text='{"format":2,"seq":90,"data":{"from":"the future"}}';fs.writeFileSync(file(folder),text);
  const a=await game(folder);same((await a.info()).save.notice,'newer','notice');await a.play(4);same(await a.js('CKShell.save()'),false,'save');await a.quit();same(fs.readFileSync(file(folder),'utf8'),text,'file');
 });
 await prove('a save folder nobody may write to: the game plays on, says so, and catches up afterwards',async()=>{
  const folder=fresh('locked');await history(folder,2);const acl=(...a)=>spawnSync('icacls',[saves(folder),...a],{windowsHide:true}),who=os.userInfo().username;
  acl('/deny',who+':(OI)(CI)(WD,AD,DE,DC)');try{const a=await game(folder);same(await a.matches(),2,'matches');await a.play(3);same(await a.js('CKShell.save()'),false,'save');same((await a.info()).save.notice,'stuck','notice');await a.quit();}finally{acl('/remove:d',who);}
  same(count(folder),2,'file while locked');const b=await game(folder);same(await b.matches(),3,'browser store');await until(()=>count(folder)===3,8000,'the file to catch up');await b.quit();
 });
 await prove('two copies at once: the second one hands over to the first and closes',async()=>{
  const folder=fresh('two'),a=await game(folder),b=start(folder);same((await Promise.race([b.done,sleep(20000)]))?.code,0,'second copy');await a.play(2);same(await a.js('CKShell.save()'),true,'save');await a.quit();same(count(folder),2,'saved');
 });
 await prove('CKShell.wipe() deletes the save and every copy, and they stay gone',async()=>{
  const folder=fresh('wipe');await history(folder,6);const a=await game(folder);same(await a.js('(()=>{const r=CKShell.wipe();localStorage.clear();return r})()'),true,'wipe');same(fs.readdirSync(saves(folder)),[],'files');await sleep(2500);await a.quit();same(fs.readdirSync(saves(folder)),[],'files after');
  const b=await game(folder);same(await b.matches(),0,'matches');await b.quit();
 });
 await prove('full screen survives a restart, and a Deck starts full screen without changing that choice',async()=>{
  const folder=fresh('full');let a=await game(folder);same((await a.info()).fullscreen,false,'first');same(await a.js('CKShell.fullscreen(true)'),true,'switch');await sleep(900);await a.quit();
  a=await game(folder);same((await a.info()).fullscreen,true,'restart');await a.js('CKShell.fullscreen(false)');await sleep(900);await a.quit();
  a=await game(folder,{env:{SteamDeck:'1'}});same((await a.info()).fullscreen,true,'Deck');await a.quit();a=await game(folder);same((await a.info()).fullscreen,false,'afterwards');await a.quit();
 });
 await prove('no network: the game still starts and still saves',async()=>{
  // Every address is sent nowhere, so a call out fails as it would with the cable out.
  const folder=fresh('offline'),a=await game(folder,{args:['--host-resolver-rules=MAP * ~NOTFOUND','--proxy-server=127.0.0.1:9']});same(await a.js("fetch('https://example.com/').then(()=>'online',()=>'offline')"),'offline','network');await a.play(1);same(await a.js('CKShell.save()'),true,'save');await a.quit();
 });
 await prove('a PC in German still starts, with two language files',async()=>{const a=await game(fresh('german'),{args:['--lang=de']});same(await a.js("document.getElementById('tQuit').hidden"),false,'menu');await a.quit();});
 // The switches inside the program. Each trick is first shown to work on a copy with them turned back on.
 await prove('the program cannot be run as Node, take NODE_OPTIONS, open an inspector or run a loose folder',async()=>{
  const open=path.join(temporary,'unsealed');fs.cpSync(install,open,{recursive:true});const other=path.join(open,path.basename(exe)),{flipFuses,FuseVersion,FuseV1Options:F}=await import('@electron/fuses');
  await flipFuses(other,{version:FuseVersion.V1,[F.RunAsNode]:true,[F.EnableNodeOptionsEnvironmentVariable]:true,[F.EnableNodeCliInspectArguments]:true,[F.OnlyLoadAppFromAsar]:false});
  const hook=path.join(temporary,'hook.cjs'),slip=hook.replaceAll('\\','/');fs.writeFileSync(hook,"require('fs').writeFileSync(process.env.CK_HOOK,'got in')");
  const sealed=path.join(temporary,'sealed');fs.cpSync(install,sealed,{recursive:true});const shut=path.join(sealed,path.basename(exe)),got=[];
  // As Node, a program with the switches on never reads the game at all. A sealed
  // one is given its temporary folder first, and must be seen to start as the game.
  // The folder is named even to plain Node, in case it turns out not to be one.
  const asNode=(program,mark,env,args)=>spawnSync(program,[...args,'--','--save-folder='+fresh('trick')],{cwd:temporary,env:{...process.env,ELECTRON_RUN_AS_NODE:'1',CK_HOOK:mark,...env},timeout:15000,windowsHide:true});
  const asGame=async(program,o)=>{const folder=fresh('trick'),a=start(folder,{program,...o});await until(()=>a.over||fs.existsSync(path.join(folder,'crashes','running.json')),20000,'the game');await sleep(1500);if(!a.over)await a.kill();return {...a,game:fs.existsSync(path.join(folder,'crashes','running.json'))};};
  const write=mark=>`require('fs').writeFileSync(${JSON.stringify(mark)},'got in')`;
  // The archive comes first while it is there, so whoever tries this takes it away.
  const loose=async(program,mark)=>{const at=path.join(path.dirname(program),'resources','app'),kept=at+'.asar';fs.renameSync(kept,kept+'.away');fs.mkdirSync(at,{recursive:true});fs.writeFileSync(path.join(at,'package.json'),'{"name":"loose","main":"main.js"}');
   fs.writeFileSync(path.join(at,'main.js'),"const fs=require('fs'),{app}=require('electron');fs.mkdirSync(process.env.CK_HOOK+'-data');app.setPath('userData',process.env.CK_HOOK+'-data');fs.writeFileSync(process.env.CK_HOOK,'got in');app.exit(0)");
   try{// With the archive gone none of our own code can read --save-folder, so Electron is told as well.
    const folder=fresh('trick'),a=start(folder,{program,env:{CK_HOOK:mark},args:['--user-data-dir='+folder]});for(let i=0;i<80&&!a.over;i++)await sleep(100);if(!a.over)await a.kill();}finally{fs.rmSync(at,{recursive:true,force:true});fs.renameSync(kept+'.away',kept);}};
  const tricks={
   'plain Node':{open:mark=>asNode(other,mark,{},['-e',write(mark)]),shut:mark=>asGame(shut,{env:{ELECTRON_RUN_AS_NODE:'1'},args:['-e',write(mark)]})},
   // Electron listens to NODE_OPTIONS fully only when it runs as Node, so that is where the switch is shown to matter.
   'NODE_OPTIONS':{open:mark=>asNode(other,mark,{NODE_OPTIONS:'--require='+slip},['-e','0']),
    half:async mark=>{await flipFuses(other,{version:FuseVersion.V1,[F.EnableNodeOptionsEnvironmentVariable]:false});asNode(other,mark,{NODE_OPTIONS:'--require='+slip},['-e','0']);},
    shut:mark=>asGame(shut,{env:{ELECTRON_RUN_AS_NODE:'1',NODE_OPTIONS:'--require='+slip,CK_HOOK:mark}})},
   'an inspector':{open:async mark=>{const a=await asGame(other,{args:['--inspect=127.0.0.1:0']});if(/Debugger listening/.test(a.out))fs.writeFileSync(mark,'got in');},
    shut:async mark=>{const a=await asGame(shut,{args:['--inspect=127.0.0.1:0']});if(/Debugger listening/.test(a.out))fs.writeFileSync(mark,'got in');return a;}},
   'a loose folder':{open:mark=>loose(other,mark),shut:mark=>loose(shut,mark)}
  };
  for(const [name,trick] of Object.entries(tricks)){
   const mark=way=>path.join(temporary,`mark-${got.length}-${way}`);
   await trick.open(mark('open'));ok(fs.existsSync(mark('open')),name+' did not work even with the switches on, so this proves nothing');
   if(trick.half){await trick.half(mark('half'));ok(!fs.existsSync(mark('half')),name+' still works with its own switch off');}
   const seen=await trick.shut(mark('shut'));ok(!fs.existsSync(mark('shut')),name+' got into the sealed program');if(seen)ok(seen.game,name+': the sealed program did not start as the game');got.push(name);
  }
  return got.length+' tricks, each one shown to work before it is shown to fail';
 });
 console.log(`DESKTOP_SAFETY_PASS ${results.length} of ${results.length} on ${exe}`);
})().catch(error=>{console.error('DESKTOP_SAFETY_FAIL after '+results.length+' passed\n',error);process.exitCode=1;}).finally(()=>{mine.forEach(end);try{cleanUp(temporary,{parent:os.tmpdir()});}catch(error){console.error(error.message);process.exitCode=1;}});
