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
const chrome=packaged?spawn(require('electron'),[path.join(__dirname,'soundtrack-electron.cjs'),...(process.argv.includes('--offscreen')?['--qa-cinema','--disable-gpu']:[]),'--qa-archive='+archive,'--qa-profile='+profile,'--remote-debugging-port=0','--mute-audio'],{env,windowsHide:true}):spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1920,1080','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore',windowsHide:true});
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
  if(packaged&&name!=='arena'){
   const pixels=await run(`(()=>{
    const c=document.querySelector('.ck-battle-canvas'),g=c.getContext('2d');
    const data=g.getImageData(c.width/2-100,c.height/2-100,200,200).data;
    return [c.width,c.height,new Set(new Uint32Array(data.buffer)).size];
   })()`);
   console.log('canvas',name,pixels);
   if(pixels[2]<10)throw Error(name+' missing field');
  }
  // The offscreen compositor can lag the canvas. Sample the final surface too.
  for(let retry=0;retry<5;retry++){
   await run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
   const data=await send('Page.captureScreenshot',{format:'png'});
   const png=Buffer.from(data.data,'base64');
   if(name==='arena'||png.length>180000){
    fs.writeFileSync(path.join(OUT,name+'.png'),png);return;
   }
   console.log('Incomplete frame',name,retry,png.length);
   await run('CK.massBattle().qa.captureStep(0,{});0');
  }
  throw Error('Battle surface stayed empty for '+name);
 };
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 await run("CK.toMenu();CK.begin({humans:1});CK.sprites(true);CK.freeze(false);0");
 await run("CKTournamentArt.palfrey.decode()");
 const press=()=>run("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyR',bubbles:true}));0");
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await run("window.dispatchEvent(new Event('focus'));0");
 const key=async(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code:'Key'+code,key:code.toLowerCase(),windowsVirtualKeyCode:code.charCodeAt(0)});
 await key('H',true);await run("CK.adv(3);0");
 await check("CK.G().ents.find(p=>p.human===1).blocking&&localStorage.getItem('ck-ride')!=='yes'");
 await key('H',false);await key('R',true);await run("CK.adv(3);0");
 await check("!CK.G().ents.find(p=>p.human===1).blocking&&localStorage.getItem('ck-ride')==='yes'");
 await key('R',false);await snap('arena');
 await press();await check("localStorage.getItem('ck-ride')==='no'");
 await run("CK.toMenu();tFactionBattle.click();0");
 for(const mode of ['brawl','siege','ctf']){
  await run(`CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:50,role:'vanguard'});CK.massBattle().qa.captureMode(true);0`);
  await press();await check("localStorage.getItem('ck-ride')==='yes'&&CK.massBattle().snapshot().players.length===100");
  for(const [i,d] of [[0,0],[1,1],[2,-1]]){
   await run(`CK.massBattle().qa.captureStep(.34,{local:{moveX:1,moveY:${d},aimX:1,aimY:${d}}});0`);
   await snap(mode+i);
  }
  await press();await check("localStorage.getItem('ck-ride')==='no'");
  await run('CK.massBattle().qa.captureStep(.1,{});0');await snap(mode+'-foot');
 }
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
