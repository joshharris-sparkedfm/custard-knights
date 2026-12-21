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
const chrome=packaged?spawn(require('electron'),[path.join(__dirname,'soundtrack-electron.cjs'),'--qa-archive='+archive,'--qa-profile='+profile,'--remote-debugging-port=0','--mute-audio'],{env,windowsHide:true}):spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1920,1080','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore',windowsHide:true});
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
 const snap=async name=>{
  if(packaged && name.startsWith('scene-')){
   const data=await run("cinemaFrame.toDataURL().split(',')[1]");
   fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));return;
  }
  await sleep(130);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 await run("CK.toMenu();tFactionBattle.click();CK.massBattle().qa.startPractice({mode:'siege',teamSize:4,role:'engineer'});0");
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await run("window.dispatchEvent(new Event('focus'));0");
 await sleep(500);
 await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
 for(let i=0;i<35;i++){
  await sleep(100);if(await run("CK.massBattle().snapshot().players.find(p=>p.humanId==='local').vx>0"))break;
 }
 await check("CK.massBattle().snapshot().players.find(p=>p.humanId==='local').vx>0");
 await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
 // Shorten the bot round after a real key press. No edits to the reward or profile.
 await run("const battle=CK.massBattle().qa.practiceState();battle.castles.find(c=>c.team!==battle.players.find(p=>p.humanId==='local').team).hp=0;battle.time=.01;0");
 await sleep(950);
 await snap('earned');
 await check("JSON.parse(localStorage.getItem('ck.front.honours.1'))?.xp===75");
 await check("document.querySelector('.ck-battle-modal').textContent.includes('Promoted to Squire')");
 await sleep(300);await check("JSON.parse(localStorage.getItem('ck.front.honours.1')).games===1");
 await send('Page.reload');await sleep(1400);
 for(let i=0;i<80;i++){await sleep(140);if(await run('!!window.CK'))break;}
 await run("CK.toMenu();tFactionBattle.click();0");await sleep(450);if(!packaged)await snap('squire');
 await check("document.querySelector('.ck-battle-setup').textContent.includes('Squire')");
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
