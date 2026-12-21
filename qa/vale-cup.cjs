// Play all three Cup rounds through to results using keyboard states.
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
 await run('Promise.all([CKTournamentArt.vale,CKChapterArt.sheet,CKTournamentArt.company,CKTournamentArt.palfrey].map(image=>image.decode())).then(()=>true)');
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run("Promise.all([CKTournamentArt.company,CKTournamentArt.inlays,CKTournamentArt.lantern,CKTournamentArt.palfrey].map(a=>a.decode())).then(()=>true)");
 const errors=[];const processMessage=ws.onmessage;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);processMessage(e)};
 await send('Runtime.enable');
 const history=[];
 await run("CK.toMenu();document.getElementById('tCup').click();CK.freeze(true);0");
 for(let i=0;i<4;i++){
  const round=await run(`(()=>{
   const cup=CK.cup(),g=CK.G(),p=g.ents.find(e=>e.human===1);
   if(!cup||cup.status!=='playing')throw Error('Cup failed to start');
   CK.freeze(false);let inputs=0;
   for(let i=0;i<15000&&!g.over;i++){
    if(!p.dead){
     const a=CK.botInput(p,1/60);
     Object.assign(CK.keys,{KeyW:a.my<-.28,KeyS:a.my>.28,KeyA:a.mx<-.28,KeyD:a.mx>.28,Space:a.atk,KeyE:a.block,ShiftLeft:a.dash});
     inputs++;
    }
    CK.adv(1);
   }
   for(const k of ['KeyW','KeyS','KeyA','KeyD','Space','KeyE','ShiftLeft'])CK.keys[k]=false;
   CK.freeze(true);return {mode:g.mode,map:g.mapKey,elapsed:g.clock,status:cup.status,round:cup.round,inputs};
  })()`);
  console.log(round);history.push(round);
  if(round.status==='complete')break;
  await run('for(const p of CK.cup().players)CK.cupReady(p.key,0,true);CK.nextCupRound();CK.freeze(true);0');
 }
 if(history.length!==3||history.at(-1).status!=='complete'||history.some(q=>!q.inputs))throw Error('Cup did not complete');
 fs.writeFileSync(path.join(OUT,'cup.json'),JSON.stringify({packaged,history,errors},null,2));
 console.log('Runtime errors',errors);if(errors.length)throw Error('runtime exceptions');
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
