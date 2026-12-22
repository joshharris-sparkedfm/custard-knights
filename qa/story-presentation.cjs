'use strict';
// Isolated synthetic integration checks. Exported test observations are not human playtest evidence.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||path.join(__dirname,'results','story-presentation'));
const packaged=process.argv.includes('--packaged'),archive=path.join(root,'dist/Custard Knights-win32-x64/resources/app.asar');
fs.mkdirSync(out,{recursive:true});
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),packaged?'ck-soundtrack-browser-':'ck-story-presentation-')),profile=path.join(temporary,'chrome');
let chrome,ws,diagnostics='';
if(packaged){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;chrome=spawn(require('electron'),[path.join(__dirname,'soundtrack-electron.cjs'),'--qa-archive='+archive,'--qa-profile='+profile,'--remote-debugging-port=0','--mute-audio','--autoplay-policy=no-user-gesture-required'],{env,stdio:['ignore','ignore','pipe'],windowsHide:true});chrome.stderr.on('data',d=>{diagnostics+=d;});}
else chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--window-size=1280,800','--remote-debugging-port=0','--user-data-dir='+profile,'--mute-audio','--autoplay-policy=no-user-gesture-required','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),report={checks:[],errors:[],network:[],packaged,limitations:'Synthetic browser integration checks; simulated visibility, controller menu activation and a direct campaign completion fixture. Packaged hidden-window checks explicitly simulate a visible document after checking actual hidden suspension. Bounded frame waits are not responsiveness measurements. No human playtest, physical controller, or genuine foreground/background OS acceptance.'};
const timeout=setTimeout(()=>{chrome.kill();process.exitCode=1;},150000);
const check=(name,pass,details)=>{report.checks.push({name,pass:!!pass,...(details===undefined?{}:{details})});if(!pass)throw Error(name);};
(async()=>{
 let port;for(let i=0;i<120;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(diagnostics);if(m){port=+m[1];break;}await sleep(100);}}if(!port)throw Error('Browser failed to start '+diagnostics);
 const tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page');ws=new WebSocket(tab.webSocketDebuggerUrl);let serial=0;const pending=new Map();
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'));},30000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
 ws.onmessage=e=>{const d=JSON.parse(e.data),p=pending.get(d.id);if(p){clearTimeout(p.timer);pending.delete(d.id);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result);}if(d.method==='Runtime.exceptionThrown')report.errors.push(d.params.exceptionDetails);if(d.method==='Network.requestWillBeSent'){const u=d.params.request.url;report.network.push(u.startsWith('data:')?'data:[embedded asset omitted]':u);}};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const run=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,timeout:25000});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const url=packaged?'custard://game/index.html':require('node:url').pathToFileURL(path.join(root,'index.html')).href;
 const ready=async query=>{await send('Page.navigate',{url:'about:blank'});await send('Page.navigate',{url:url+query});for(let i=0;i<150;i++){if(await run('!!document.getElementById("reportConsent")&&!!window.CKProductEvents'))return;await sleep(100);}throw Error('Reporting UI did not load');};
 const stored='JSON.parse(localStorage.getItem(CKProductEvents.KEY)||\'{"records":[]}\')';
 await send('Runtime.enable');await send('Network.enable');await send('Page.enable');await send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:out});


 await ready('?qa=1');for(let i=0;i<100&&!await run('!!window.CK');i++)await sleep(100);

 check('Authored scene module loaded',await run('!!window.CKStoryScenes'));
 await run(`CK.toMenu();CK.freeze(true);window.sceneCalls=0;window.sceneKnightCalls=0;window.sceneOriginal=CKStoryScenes;CKStoryScenes={...sceneOriginal,render(canvas,time,options){sceneCalls++;window.sceneReduced=options.reducedMotion;if(typeof options.drawKnight==='function')sceneKnightCalls++;return sceneOriginal.render(canvas,time,options);}};window.sceneButton=label=>[...document.querySelectorAll('#campaignStory button')].find(b=>b.textContent===label);window.seekScene=t=>{const s=document.querySelector('#campaignStory input[type=range]');s.value=t;s.dispatchEvent(new Event('input',{bubbles:true}));};CK.adventure.open('banquet');CK.adventure.ui.brief('banquet',false);`);
 check('Opening canvas has speaker and subtitle',await run(`document.querySelector('canvas[data-scene="banquet"]').width===1000&&document.querySelector('.campaign-captions strong').textContent.length>0&&document.querySelector('.campaign-captions span').textContent.length>0`));
 check('Intro cannot start without an explicit completion or skip action',await run(`!sceneButton('Start encounter')&&sceneButton('Next')===document.activeElement&&!CK.G().campaign`));
 report.initialVisibility=await run('({hidden:document.hidden,state:document.visibilityState})');
 if(packaged&&report.initialVisibility.hidden){
  const t=await run("+document.querySelector('.campaign-theatre').dataset.time");await sleep(250);
  check('Actually hidden packaged window suspends the story',await run("+document.querySelector('.campaign-theatre').dataset.time")===t);
  await run("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))");
  report.simulatedVisibleDocument=true;
 }
 const waitAdvance=async base=>{for(let i=0;i<50;i++){const t=await run("+document.querySelector('.campaign-theatre').dataset.time");if(t>base)return t;await sleep(100);}return base;};
 const initial=await run("+document.querySelector('.campaign-theatre').dataset.time");check('Scene advances with animation frames',await waitAdvance(initial)>initial);
 check('Scene renderer receives game knight art callback',await run('sceneKnightCalls>0'));
 await run("sceneButton('Pause scene').focus();CK.menuActivate()");const paused=await run("+document.querySelector('.campaign-theatre').dataset.time");await sleep(250);check('Controller activation pauses story time',await run("+document.querySelector('.campaign-theatre').dataset.time")===paused);
 await run("sceneButton('Resume scene').focus()");await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});check('Keyboard Enter resumes scene',await waitAdvance(paused)>paused);
 await run("sceneButton('Replay scene').click()");check('Replay resets the visible timeline',await run("+document.querySelector('.campaign-theatre').dataset.time<.1"));
 await run("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))");const hidden=await run("+document.querySelector('.campaign-theatre').dataset.time"),hiddenCalls=await run('sceneCalls');await sleep(220);check('Hidden document suspends both timeline and render work',await run("+document.querySelector('.campaign-theatre').dataset.time")===hidden&&await run('sceneCalls')===hiddenCalls);
 await run((report.simulatedVisibleDocument?"Object.defineProperty(document,'hidden',{configurable:true,value:false});":"delete document.hidden;")+"document.dispatchEvent(new Event('visibilitychange'))");const restored=await waitAdvance(hidden);check('Visibility restoration resumes without fast-forwarding',restored>hidden&&restored<hidden+.5);
 await run('seekScene(24)');await sleep(100);check('Natural endpoint holds for explicit Start encounter',await run("document.querySelector('.campaign-theatre').dataset.playback==='complete'&&!sceneButton('Start encounter').disabled&&!CK.G().campaign"));
 await run("sceneButton('Start encounter').focus();CK.menuActivate();CK.freeze(true)");check('Controller Start launches the playable staged banquet',await run("CK.G().campaign&&CK.adventure.campaign.run.phase===0&&CK.adventure.campaign.run.staff.length===3"));const startedCalls=await run('sceneCalls');await sleep(150);check('Starting gameplay cancels story animation',await run('sceneCalls')===startedCalls);
 await run('CK.adventure.campaign.finish(true)');check('Victory keeps the saved reward result visible',await run("!document.getElementById('campaignResult').hidden"));
 const beforeReplay=await run('JSON.stringify({results:CK.adventure.campaign.save.results,receipts:CK.adventure.campaign.save.receipts,collection:CK.collection(),prog:CK.PROG})');
 await run("[...document.querySelectorAll('#campaignResult button')].find(b=>b.textContent==='Replay aftermath scene').click()");check('Victory offers the authored outro',await run("document.querySelector('.campaign-theatre').dataset.phase==='outro'"));
 await run("sceneButton('Replay scene').click();seekScene(16);sceneButton('Skip story').click()");check('Outro replay and skip never duplicate rewards',await run('JSON.stringify({results:CK.adventure.campaign.save.results,receipts:CK.adventure.campaign.save.receipts,collection:CK.collection(),prog:CK.PROG})')===beforeReplay);
 await run("CK.adventure.open('banquet');[...document.querySelectorAll('.campaign-brief button')].find(b=>b.textContent==='Replay opening scene').click()");check('Map replays intro without launching encounter',await run("document.querySelector('.campaign-theatre').dataset.phase==='intro'&&CK.G().over"));
 await run("sceneButton('Back to map').click()");const closedCalls=await run('sceneCalls');await sleep(180);check('Back to map cancels every story frame',await run('sceneCalls')===closedCalls);
 await run("CK.adventure.ui.brief('banquet');sceneButton('Skip story').click();CK.freeze(true)");check('Existing Skip story intentionally starts gameplay',await run("CK.adventure.campaign.run.status==='playing'&&document.getElementById('campaignStory').hidden"));
 await run("CK.adventure.open('banquet');CK.adventure.ui.brief('banquet');CK.adventure.stop()");const stoppedCalls=await run('sceneCalls');await sleep(180);check('Campaign stop clears scene and runtime',await run('sceneCalls')===stoppedCalls&&await run('CK.adventure.campaign.run===null'));
 await send('Emulation.setDeviceMetricsOverride',{width:640,height:640,deviceScaleFactor:1,mobile:false});await run("CK.adventure.open('banquet');CK.adventure.ui.brief('banquet');sceneButton('Pause scene').click();seekScene(7.5)");
 const smallShot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'story-640.png'),Buffer.from(smallShot.data,'base64'));report.smallLayout=await run("(()=>{const p=document.querySelector('#campaignStory .campaign-panel'),c=document.querySelector('.campaign-theatre');return {panel:{client:p.clientWidth,scroll:p.scrollWidth},canvas:c.getBoundingClientRect().toJSON(),buttons:[...document.querySelectorAll('#campaignStory button')].map(b=>({label:b.textContent,rect:b.getBoundingClientRect().toJSON()}))}})()");
 check('Scene and controls fit a 640px viewport',await run("(()=>{const p=document.querySelector('#campaignStory .campaign-panel'),c=document.querySelector('.campaign-theatre'),buttons=[...document.querySelectorAll('#campaignStory button')];return p.scrollWidth<=p.clientWidth+1&&c.getBoundingClientRect().width>300&&buttons.every(b=>b.getBoundingClientRect().width>=40&&b.getBoundingClientRect().height>=40);})()"));
 const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'story-640.png'),Buffer.from(shot.data,'base64'));
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});const wide=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'story-desktop.png'),Buffer.from(wide.data,'base64'));

 for(const [name,time] of [['banquet-theft',17],['banquet-pantry',22]]){await run('seekScene('+time+')');const frame=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(frame.data,'base64'));}
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await run('seekScene(17)');check('Reduced-motion preference reaches the story renderer',await run('sceneReduced===true'));await send('Emulation.setEmulatedMedia',{features:[]});
 await run("CK.adventure.launch('banquet',false);CK.freeze(true);CK.adventure.campaign.finish(true);[...document.querySelectorAll('#campaignResult button')].find(b=>b.textContent==='Replay aftermath scene').click();sceneButton('Pause scene').click();seekScene(8)");await sleep(350);const outro=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'banquet-outro.png'),Buffer.from(outro.data,'base64'));
 await run('CK.adventure.ui.destroy()');const destroyedCalls=await run('sceneCalls');await sleep(180);check('Destroy removes scene DOM and frame work',await run('sceneCalls')===destroyedCalls&&await run("!document.getElementById('campaignStory')"));
 check('No external network requests during local story presentation',report.network.every(u=>!/^(https?|wss?):/.test(u)));
 check('No browser exceptions',report.errors.length===0);
 report.sourceHashes={};const hash=v=>require('node:crypto').createHash('sha256').update(v).digest('hex'),asar=packaged?await import('@electron/asar'):null;
 for(const file of ['index.html','game/story-scenes.js','game/campaign-ui.js','game/campaign-integration.js'])report.sourceHashes[file]=hash(packaged?asar.extractFile(archive,file):fs.readFileSync(path.join(root,file)));
 if(packaged)report.archiveSha256=hash(fs.readFileSync(archive));
})().catch(error=>{report.failure=error.stack;process.exitCode=1;}).finally(()=>{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks:report.checks.length,failed:report.checks.filter(c=>!c.pass),errors:report.errors.length,failure:report.failure,out}));clearTimeout(timeout);ws?.close();chrome.kill();});

