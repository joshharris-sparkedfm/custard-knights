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
 const snap=async name=>{
  if(packaged && name.startsWith('scene-')){
   const data=await run("cinemaFrame.toDataURL().split(',')[1]");
   fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));return;
  }
  await sleep(130);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 const ready=async()=>{for(let i=0;i<80;i++){if(await run("!document.getElementById('cinemaPlay').disabled"))return;await sleep(100)}throw Error('cinema unavailable')};
 await run("CK.toMenu();0");await snap('menu');await run('window.beforeFilm=JSON.stringify(CK.adventure.campaign.save);0');
 await run("document.getElementById('tCinema').click();0");await ready();
 await check("!cinema.hidden&&cinemaScene.options.length===23");
 await run('cinemaSeek.value=2.4;cinemaSeek.dispatchEvent(new Event("input"));0');await snap('theft');
 await run('cinemaBridge.click();0');await ready();
 await run('cinemaSeek.value=3.9;cinemaSeek.dispatchEvent(new Event("input"));0');
 await check("cinemaLine.textContent.includes('Rind')&&cinemaBridge.getAttribute('aria-pressed')==='true'");
 await snap('halfway');
 await run('cinemaReturn.click();0');await ready();
 await run('cinemaSeek.value=3.6;cinemaSeek.dispatchEvent(new Event("input"));0');await check("cinemaLine.textContent.includes('saved my half')");await snap('doorstep');
 await run('cinemaSupper.click();0');await ready();
 await run('cinemaSeek.value=1.8;cinemaSeek.dispatchEvent(new Event("input"));0');await snap('supper');
 await send('Emulation.setDeviceMetricsOverride',{width:800,height:500,deviceScaleFactor:1,mobile:false});
 await snap('small');await check("cinemaBack.getBoundingClientRect().bottom<=innerHeight");
 for(let i=1;i<=22;i++){
  await run('cinemaScene.selectedIndex='+i+';cinemaScene.dispatchEvent(new Event("change"));0');await ready();
  await run('cinemaSeek.value=cinemaSeek.max/2;cinemaSeek.dispatchEvent(new Event("input"));0');
  // Local file URLs have opaque origins. Browser screenshots use CDP while Electron also verifies canvas pixels.
  const pixels=packaged?"&&cinemaFrame.getContext('2d').getImageData(480,270,1,1).data[3]>0":"";
  await check("cinemaScene.selectedIndex==="+i+"&&cinemaLine.textContent.includes('·')&&Number(cinemaSeek.value)>0"+pixels);
  await snap('scene-'+String(i).padStart(2,'0'));
 }
 await check("beforeFilm===JSON.stringify(CK.adventure.campaign.save)");
 await run("cinemaBack.click();0");await check("cinema.hidden&&!menu.hidden&&document.activeElement===tCinema");
 await run("tAdventure.click();0");await snap('map');
 await run("Array.from(campaignMap.querySelectorAll('button')).find(x=>x.textContent==='Watch cinematics').click();0");await ready();
 await check("!cinema.hidden&&campaignMap.hidden");
 await run('cinemaBack.click();0');await check("cinema.hidden&&!campaignMap.hidden");
 // The packaged runner covers the cinema. The separate desktop faction suite exercises the shipped lobby.
 if(packaged){ws.close();chrome.kill();return;}
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await run("CK.toMenu();tFactionBattle.click();0");await snap('setup');
 for(const mode of ['brawl','ctf','siege']){
  await run(`CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:20,role:'vanguard'});CK.massBattle().qa.captureMode(true);0`);await sleep(200);
  for(const [i,steps] of [35,280,215].entries()){
   await run(`for(let k=0;k<${steps};k++)CK.massBattle().qa.captureStep(1/60,{local:{moveX:1,moveY:0,aimX:1,aimY:0,attack:false}});0`);await snap(mode+i);
  }
 }
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
