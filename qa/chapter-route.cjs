// Test cinema access, scene frames and faction terrain with isolated saves.
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.argv[2]||path.join(ROOT,'build','court','probe'));
const CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const packaged=process.argv.includes('--packaged');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
const profile=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ck-soundtrack-browser-')),'chrome');
const archive=path.join(ROOT,'dist/Custard Knights-win32-x64/resources/app.asar');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let diagnostics='';
const chrome=packaged?spawn(require('electron'),[path.join(__dirname,'soundtrack-electron.cjs'),'--qa-cinema','--qa-archive='+archive,'--qa-profile='+profile,'--remote-debugging-port=0','--mute-audio'],{env,windowsHide:true}):spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1920,1080','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;chrome.stderr?.on('data',d=>diagnostics+=d);process.on('exit',()=>chrome.kill());
(async()=>{
 let port;for(let i=0;i<60;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(diagnostics);if(m){port=+m[1];break;}await sleep(250);}}
 if(!port)throw Error('Chrome debugger unavailable');
 const tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
 ws=new WebSocket(tab.webSocketDebuggerUrl);let serial=0;const pending=new Map();
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>reject(Error(method+' timed out')),30000);timer.unref();pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
 ws.onmessage=m=>{const d=JSON.parse(m.data),p=pending.get(d.id);if(p){clearTimeout(p.timer);pending.delete(d.id);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result);}};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const run=async(expression)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:25000});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:packaged?'custard://game/index.html?qa=1':'file:///'+path.join(ROOT,'index.html').replace(/\\/g,'/')+'?qa=1'});
 for(let i=0;i<80;i++){await sleep(100);if(await run('!!window.CK'))break;}
 await run('CK.freeze(true);CK.sprLoadAll()');
 await run('Promise.all([CKTournamentArt.vale,CKChapterArt.sheet,CKTournamentArt.company,CKTournamentArt.palfrey].map(image=>image.decode())).then(()=>true)');
 const snap=async name=>{
  if(packaged && name.startsWith('scene-')){
   const data=await run("cinemaFrame.toDataURL().split(',')[1]");
   fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));return;
  }
  await sleep(130);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run("Promise.all([CKTournamentArt.company,CKTournamentArt.inlays,CKTournamentArt.lantern,CKTournamentArt.palfrey].map(a=>a.decode())).then(()=>true)");
 const errors=[];const processMessage=ws.onmessage;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);processMessage(e)};
 await send('Runtime.enable');
 await run('window.routeQA='+fs.readFileSync(path.join(__dirname,'chapter-route.body.js'),'utf8')+';0');
 const log=[];
 for(const id of ['opening','banquet','aftermath','puddings','guard','biscuit','bridge','stirling','steve','rind','rescue','winch','homecoming']){
  if(!['rescue','winch'].includes(id))await run("routeQA.start('"+id+"')");
  if(!process.argv.includes('--fast'))await snap(String(log.length).padStart(2,'0')+'-'+id);
  const result=await run("routeQA.play('"+id+"')");
  console.log(id,JSON.stringify(result));log.push({id,...result});
  const expected=['opening','aftermath','homecoming'].includes(id)?'quiet-complete':['rescue','rind'].includes(id)?'playing':'won';
  if(result.status!==expected)throw Error(id+' expected '+expected);
 }
 if(log.at(-1).won.length!==8||!log.at(-1).shared)throw Error('Missing reward or bun choice');
 fs.writeFileSync(path.join(OUT,'route.json'),JSON.stringify({log,packaged,method:'Single isolated profile, sequential chapter launches, scripted positioning, injected damage and projectiles, actual objective and reward handling. No manual saves or forced wins.',errors},null,2));
 console.log('Runtime errors',errors);if(errors.length)throw Error('runtime exceptions');
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
