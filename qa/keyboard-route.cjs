// Play the story on an isolated save using the keyboard input state and real UI buttons.
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.argv[2]||path.join(ROOT,'build','court','probe'));
const CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const packaged=process.argv.includes('--packaged');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
const profile=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ck-soundtrack-browser-')),'chrome');
const archive=process.argv.includes('--trial-archive')?path.join(OUT,'app.asar'):path.join(ROOT,process.argv.includes('--extracted-embers')?'build/Steam-chapel/extracted/Custard Knights-win32-x64/resources/app.asar':process.argv.includes('--baseline-65')?'build/chapel/beta65/app.asar':'dist/Custard Knights-win32-x64/resources/app.asar');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let diagnostics='';
const chrome=packaged?spawn(require('electron'),[path.join(__dirname,'soundtrack-electron.cjs'),...(process.argv.includes('--cinema')||process.argv.includes('--watch-pip')?['--qa-cinema']:[]),...(process.argv.includes('--software')?['--disable-gpu','--disable-webgl']:[]),'--qa-archive='+archive,'--qa-profile='+profile,'--remote-debugging-port=0','--mute-audio'],{env,windowsHide:true}):spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1920,1080','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore',windowsHide:true});
let ws;chrome.stderr?.on('data',d=>diagnostics+=d);process.on('exit',()=>chrome.kill());
(async()=>{
 let port;for(let i=0;i<60;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(diagnostics);if(m){port=+m[1];break;}await sleep(250);}}
 if(!port)throw Error('Chrome debugger unavailable');
 const tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
 ws=new WebSocket(tab.webSocketDebuggerUrl);let serial=0;const pending=new Map();
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>reject(Error(method+' timed out '+(params.expression||'').slice(0,98))),30000);timer.unref();pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
 ws.onmessage=m=>{const d=JSON.parse(m.data),p=pending.get(d.id);if(p){clearTimeout(p.timer);pending.delete(d.id);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result);}};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const run=async(expression)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:25000});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 if(process.argv.includes('--software')){
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
   const real=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type==='webgl2'||type==='webgl'?null:real.call(this,type,...args);
   };
  })()`});
 }
 await send('Page.navigate',{url:packaged?'custard://game/index.html?qa=1':'file:///'+path.join(ROOT,'index.html').replace(/\\/g,'/')+'?qa=1'});
 for(let i=0;i<80;i++){await sleep(100);if(await run('!!window.CK'))break;}
 await run('CK.freeze(true);CK.sprLoadAll()');
 // Offscreen Electron sometimes leaves decode() pending after a resize.
 // Check the actual images, then draw from each without a second decode.
 const warm=async()=>{
  const missing=await run(`(()=>{
   const probe=document.createElement('canvas').getContext('2d');
   return Object.entries({sheet:CKChapterArt.sheet,...Object.fromEntries(
    ['vale','company','palfrey','inlays','lantern'].map(k=>[k,CKTournamentArt[k]]))
   }).filter(([,image])=>{
    if(!image?.complete||!image.naturalWidth)return true;
    probe.drawImage(image,0,0,1,1,0,0,1,1);
    return false;
   }).map(([name])=>name);
  })()`);
  return missing;
 };
 const snap=async name=>{
  await sleep(130);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 const [width,height]=process.argv.includes('--hd-moments')?[1920,1080]:[1280,720];
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 for(let i=0;;i++){
  const missing=await warm();
  if(!missing.length)break;
  if(i>=120)throw Error('Unavailable story art '+missing.join(', '));
  await sleep(100);
 }
 const errors=[];const processMessage=ws.onmessage;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);console.error(errors.at(-1));}processMessage(e)};
 await send('Runtime.enable');
 const preferred=process.argv.includes('--rice')?'rice':'angel';
 await run("CK.saveProfile(1,{...CK.loadProfile(1),house:'"+preferred+"'})");
 await run('window.pilot='+fs.readFileSync(path.join(__dirname,'keyboard-route.body.js'),'utf8')+';pilot.start()');
 const clip=process.argv.includes('--combat-film')?'clashes':process.argv.includes('--action-film');let serialFrame=0;
 const share=!process.argv.includes('--skip-bun');
 const wait=process.argv.includes('--egg-run'),skip=process.argv.includes('--skip-test'),relay=process.argv.includes('--quick-gates');
 await run('Object.assign(pilot.rideTest,'+JSON.stringify({wait,skip,relay})+')');
 const moments=process.argv.includes('--moments'),shots=[];
 const withFilms=process.argv.includes('--cinema'),scenes=[];
 const witness=['bran','stirling','spoon'].find(name=>process.argv.includes('--'+name));
 for(let i=0;i<(skip?10:11);i++){
  if(clip||moments||process.argv.includes('--tableaux')){
   const stage=await run("CK.draw();CK.adventure.campaign.run?.quietKind||CK.adventure.campaign.run?.node?.id");
   if(stage){
    // Electron offscreen can defer decode() indefinitely on hidden surfaces.
    // Wait for the renderer to draw both images from the actual archive.
    for(let wait=0;wait<80;wait++){
     if(await run("CK.draw();CKChapterArt.framed()"))break;
     await sleep(60);
    }
    const info=await run("CK.draw();CKChapterArt.stats()");
    const key=['opening','aftermath','puddings','homecoming'].includes(stage)?'bakery':stage;
    if(!info.framed||info.active!==key||info.resident.length>3)throw Error(stage+' field '+JSON.stringify(info));
    console.log('SET',stage,info.active,info.resident.length);
    if(process.argv.includes('--tableaux'))await snap('start-'+stage);
   }
  }
  let row=await run('pilot.play('+JSON.stringify(witness)+','+moments+','+share+','+JSON.stringify(clip)+','+JSON.stringify(process.argv.includes('--pip')?'pip':'alf')+','+process.argv.includes('--truce')+','+process.argv.includes('--invite')+')');
  while(row.status==='ride'){
   if(row.field!=='steve'||row.house!=='custardia')throw Error('Wrong ride scene');
   shots.push(row);if(!process.argv.includes('--no-stills'))await snap(row.name);row=await run('pilot.play()');
  }
  if(wait&&row.id==='steve'&&shots.filter(s=>s.status==='ride').length<4)throw Error('Missing return pictures');
  if(row.status==='handoff'){
   if(row.time!==120||row.house!=='custardia')throw Error('Unexpected rescue boundary');
   const phase=await run("document.querySelector('#campaignStory canvas').dataset.phase");
   if(phase!=='finale')throw Error('Missing winch handoff');
   const line=await run("document.querySelector('#campaignStory .campaign-captions').textContent");
   if(line.includes('Crumbs in the crack')!==share)throw Error('Wrong bread clue '+line);
   console.log('Rescue held',row.time,line);
   const deadline=Date.now()+80000;
   let a=await run('pilot.next('+withFilms+')');
   while(a==='playing'&&Date.now()<deadline){await sleep(250);a=await run('pilot.next(true)');}
   if(withFilms&&a?.phase!=='finale')throw Error('Handoff did not finish');
   if(typeof a==='object')scenes.push(a);
   row=await run('pilot.play()');
  }else if(row.id==='rind')throw Error('Rescue film bypassed');
  console.log(JSON.stringify(row));
  if(relay&&row.id==='steve'&&!process.argv.includes('--record-only')&&(row.refunds!==2||row.dashes.join()!=='0,1,2'||row.remount||row.dashTicks[2]-row.dashTicks[1]>22))
   throw Error('Missed a dash gate '+JSON.stringify(row));
  if(wait&&row.id==='steve'&&!process.argv.includes('--record-only')){
   const gift=!skip,egg=row.eggs[0];
   if(row.eggs.length!==1||!row.remount||egg[0]!== (gift?row.gate:row.cage)||egg[2]!==1||
    !egg[3].includes(gift?'Shed exit':'cage')||row.refunds!==2||row.dashes.join()!=='0,1')throw Error('Ride mismatch '+JSON.stringify(row));
  }
  if(row.id==='rind'&&row.jamStrength!==(share?2:3))throw Error('Unexpected jam strength '+row.jamStrength);
  if(clip){
   let count=await run('pilot.reel.length');
   console.log('Frames',row.id,count);
   while(count>0){
    const batch=await run('pilot.reel.splice(0,8)');
    for(const frame of batch)fs.writeFileSync(path.join(OUT,String(serialFrame++).padStart(4,'0')+'.jpg'),Buffer.from(frame,'base64'));
    count-=batch.length;
   }
  }
  if(moments){
   const count=await run('pilot.stills.length');
   if(!count)throw Error('No action recorded '+row.id);
   // Send only one lossless frame per debugger message, even on long routes.
   for(let j=0;j<count;j++){
    const {image,...meta}=await run('pilot.stills.shift()');
    if(!meta.field||meta.house!=='custardia')throw Error('Wrong set or house '+meta.name);
    fs.writeFileSync(path.join(OUT,meta.name+'.png'),Buffer.from(image,'base64'));
    shots.push(meta);
   }
  }
  if(row.house!=='custardia')throw Error('Story house leaked at '+row.id+' as '+row.house);
  if(!['won','quiet-complete'].includes(row.status)){await snap('stop');throw Error('Blocked '+row.id);}
  if(row.id==='homecoming'&&process.argv.includes('--invite')&&!withFilms){
   await check("document.querySelector('#campaignStory canvas').dataset.phase==='keys'");
   for(const t of [1,4.3,5.2,5.3,6.8,9.5,14.6]){
    const line=await run(`(()=>{
     const box=document.querySelector('#campaignStory'),seek=box.querySelector('input[type=range]');
     seek.value='${t}';seek.dispatchEvent(new Event('input'));
     return box.querySelector('.campaign-captions').textContent;
    })()`);
    console.log(t,line);await sleep(110);await snap('keys-'+t);
   }
   await run("pilot.next(false)");
   await check("document.querySelector('#campaignStory canvas').dataset.phase==='homecoming'");
  }
  if(row.id==='homecoming'&&witness&&!withFilms){
   const meal=await run(`(()=>{
    const box=document.querySelector('#campaignStory'),seek=box.querySelector('input[type=range]');
    seek.value='1.8';seek.dispatchEvent(new Event('input'));
    return {line:box.querySelector('.campaign-captions').textContent,save:CK.adventure.campaign.save.ovenMemory};
   })()`);
   console.log(meal);await sleep(155);await snap('supper');
   const cook=process.argv.includes('--pip')?'Pip':'Alf';
   if(!meal.save?.startsWith(cook.toLowerCase()+'-')||!meal.line.includes(cook))throw Error('Wrong supper '+JSON.stringify(meal));
   if(witness==='spoon'&&!withFilms){
    await run("(()=>{const seek=document.querySelector('#campaignStory input[type=range]');seek.value='8.6';seek.dispatchEvent(new Event('input'));})()");
    await sleep(170);await snap('parcel');
   }
   const line=await run(`(()=>{
    const box=document.querySelector('#campaignStory');
    const seek=box.querySelector('input[type=range]');
    seek.value='23';seek.dispatchEvent(new Event('input'));
    return box.querySelector('.campaign-captions').textContent;
   })()`);
   console.log(line);await snap(witness);
   if(!line.includes(witness==='spoon'?(share?'beside you':'first watch'):witness==='bran'?'burnt bits':'Knight of the Seventh Tray'))throw Error('Wrong witness');
  }
  for(let j=0;j<8;j++){
   if(moments&&['banquet','puddings','rind'].includes(row.id)&&await run("!document.getElementById('campaignResult').hidden")){
    await sleep(230);await snap('outcome-'+row.id);
   }
   if(wait&&row.id==='stirling'||process.argv.includes('--watch-range')&&['aftermath','puddings','guard','biscuit','bridge','stirling','steve'].includes(row.id)){
    const current=await run("(()=>{const box=document.querySelector('#campaignStory:not([hidden]) canvas.campaign-theatre');return box?box.dataset.scene+'-'+box.dataset.phase:''})()");
    const sample={'puddings-intro':6.4,'puddings-consequence':4.82,'biscuit-intro':8.2,'biscuit-consequence':4.9,'bridge-intro':9.5,'stirling-intro':4.9,'stirling-outro':5.7,'steve-intro':3.84,'steve-outro':4.1}[current];
    if(sample){
     const caption=await run("(()=>{const box=document.querySelector('#campaignStory');const seek=box.querySelector('input[type=range]');seek.value="+sample+";seek.dispatchEvent(new Event('input'));return box.querySelector('.campaign-captions').textContent;})()");
     if(wait&&current==='steve-intro'&&!process.argv.includes('--record-only')&&caption.includes('biscuit')===skip)
      throw Error('Wrong biscuit scene '+caption);
     if(!process.argv.includes('--no-stills')){await sleep(90);await snap(current);}console.log(current,caption);
     scenes.push({sample,current,caption});
    }
   }
   const firstWin=process.argv.includes('--watch-pip')&&row.id==='banquet'&&j===1;
   const deadline=Date.now()+80000;
   let a=await run('pilot.next('+(withFilms||firstWin)+')');
   let shotsTaken=0;
   while(a==='playing'&&Date.now()<deadline){
    if(firstWin&&shotsTaken<3){
     const t=await run("Number(document.querySelector('#campaignStory canvas').dataset.time)");
     if(t>=[2.8,7.9,13.9][shotsTaken]){await snap('rescue-'+shotsTaken);shotsTaken++;}
    }
    await sleep(250);a=await run('pilot.next(true)');
   }
   if(firstWin&&(shotsTaken!==3||a.id!=='banquet'||a.phase!=='outro'||!a.caption.includes('again')))throw Error('Missing rescue '+JSON.stringify(a));
   if(a==='playing')throw Error('Cinematic playback timeout');
   if(typeof a==='object')scenes.push(a);
   if(a==='ready'||row.id==='homecoming'&&typeof a==='string'&&a.startsWith('Continue'))break;
   console.log(a);
  }
 }
 if(process.argv.includes('--watch-range')&&scenes.filter(s=>s.sample).map(s=>s.current).join()!=='puddings-intro,puddings-consequence,'+(skip?'':'biscuit-intro,biscuit-consequence,')+'bridge-intro,stirling-intro,stirling-outro,steve-intro,steve-outro')throw Error('Range film order '+JSON.stringify(scenes));
 if(wait&&!scenes.some(s=>s.current==='steve-intro'))throw Error('Missed the Steve introduction');
 if(withFilms){
  const last=scenes.filter(s=>s.id==='rind').map(s=>s.phase);
  if(last.join(',')!==(process.argv.includes('--invite')?'intro,finale,outro,keys,homecoming':'intro,finale,outro,homecoming'))throw Error('Film order '+last);
 }
 const result=await run('({log:pilot.log,save:CK.adventure.campaign.save})');
 if(result.log.at(-1).id!=='homecoming'||Object.values(result.save.results).filter(r=>r.spoons[0]).length!==(skip?7:8)||!!result.save.results.biscuit===skip||Boolean(result.save.sharedBun)!==share)throw Error('Missing progress');
 const brawl=await run("CK.toMenu();CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);CK.draw();({saved:CK.loadProfile(1).house,active:CK.G().ents.find(p=>p.human===1).house})");
 if(brawl.saved!==preferred||brawl.active!==preferred)throw Error('Brawl choice lost '+JSON.stringify(brawl));
 result.actors=await run("CKArmour.stats()");
 if(process.argv.includes('--software')&&(result.actors.draws!==0||result.actors.renderer!=='fallback'))throw Error('Expected software renderer');
 result.brawl=brawl;console.log('Brawl after story',brawl);
 fs.writeFileSync(path.join(OUT,'journey.json'),JSON.stringify({...result,errors,packaged,scenes,shots},null,2));
 const cues={banquet:['custardia'],puddings:['thief'],guard:['rice'],rind:['winch','marshal','half-bun','winch'],homecoming:['bakery'],bridge:share?['frost','half-bun']:['frost'],steve:['thief','race'],stirling:result.save.whisk==='joined'?['factory','mills']:['factory']};
 for(const [id,expected] of Object.entries(cues)){
  const actual=result.log.find(entry=>entry.id===id)?.music;
  if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(id+' music '+JSON.stringify(actual));
 }
 console.log('Runtime errors',errors);if(errors.length)throw Error('runtime exceptions');
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
