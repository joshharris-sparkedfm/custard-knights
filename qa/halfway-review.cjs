// Check the optional loaf and its story payoff in a temporary profile.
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
 const ready=async()=>{for(let i=0;i<80;i++){if(await run("!document.getElementById('cinemaPlay').disabled"))return;await sleep(100)}throw Error('cinema unavailable')};
 // Isolated local save and player positions. Exercise real trigger, gates,
 // result, stored reload, and end caption without awarding other chapters.
 await run(`(()=>{
  CK.toMenu();const s=CKCampaign.normalize({});
  const add=id=>{for(const p of CKCampaign.byId[id].requires){s.results[p]={spoons:[true,false,false],attempts:1,best:70,assisted:false};add(p)}};
  add('bridge'); CK.adventure.campaign.restore(s);CK.adventure.launch('bridge',false);CK.freeze(false)
 })()`);
 const advance=async n=>run("CK.freeze(false);CK.adv("+n+");CK.freeze(true);CK.draw();0");
 await advance(195);
 await check("CK.adventure.campaign.run.node.id==='bridge'&&!CK.adventure.campaign.save.sharedBun");
 await snap('north');
 await run("Object.assign(CK.adventure.campaign.run.player,{x:592,y:194});0");
 await advance(42);
 console.log('rest',await run("((r)=>[r.elapsed,r.bun,r.player.x,r.player.y,r.player.stun,r.player.vx,r.player.vy])(CK.adventure.campaign.run)"));
 await check("CK.adventure.campaign.run.bun.left&&!CK.adventure.campaign.save.sharedBun");
 await snap('placed');
 await check("CK.adventure.campaign.run.bun.visit==null");
 await run("Object.assign(CK.adventure.campaign.run.player,{x:430,y:194});0");
 for(const [age,frame] of [[2.2,'visitor'],[3,'reach'],[3.68,'taken'],[5.98,'crumbs']]){
  const expr='((r)=>r.bun.visit!=null&&r.elapsed-r.bun.visit>='+age+')(CK.adventure.campaign.run)';
  await run("CK.freeze(false);for(let i=0;i<210&&!"+expr+";i++)CK.adv(1);CK.freeze(true);CK.draw();0");
  await check(expr);await snap(frame);
 }
 for(const x of [440,760,1100]){
  await run("Object.assign(CK.adventure.campaign.run.player,{x:"+x+",y:440});0");
  await advance(20)
 }
 await advance(192);
 await check("CK.adventure.campaign.save.sharedBun===true");
 await run("CK.toMenu();window.qaLeaving=true");
 await send('Page.reload');
 for(let i=0;i<80;i++){await sleep(100);if(await run('!window.qaLeaving&&!!window.CK'))break;}
 await check("CK.adventure.campaign.save.sharedBun===true");
 await run("CK.adventure.ui.homecomingHook(()=>{},false);0");
 await sleep(250);
 await run("const seek=document.querySelector('#campaignStory input[type=range]');seek.value=4;seek.dispatchEvent(new Event('input'));0");
 await check("document.querySelector('.campaign-captions').textContent.includes('half your bun')");
 await snap('shared');
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
