// Inspect the live menu, portrait samples and three 100-player faction layouts.
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.argv[2]||path.join(ROOT,'build','court','probe'));
const CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const packaged=process.argv.includes('--packaged');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
const profile=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ck-soundtrack-browser-')),'chrome');
const archive=process.env.CK_QA_ARCHIVE?path.resolve(process.env.CK_QA_ARCHIVE):path.join(ROOT,'dist/Custard Knights-win32-x64/resources/app.asar');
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
 await run('Promise.all([CKTournamentArt.standards,CKTournamentArt.vale,CKChapterArt.sheet,CKTournamentArt.company,CKTournamentArt.palfrey].map(image=>image.decode())).then(()=>true)');
 const active=process.argv.includes('--active');
 const finished=[],finish=process.argv.includes('--finish');
 const snap=async name=>{
  if(packaged && name.startsWith('scene-')){
   const data=await run("cinemaFrame.toDataURL().split(',')[1]");
   fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));return;
  }
  await sleep(130);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))};
 const check=async(expr)=>{if(!await run(expr))throw Error(expr);console.log('PASS',expr.slice(0,55))};
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run("Promise.all([CKTournamentArt.company,CKTournamentArt.inlays,CKTournamentArt.lantern,CKTournamentArt.palfrey].map(a=>a.decode())).then(()=>true)");
 const errors=[];const processMessage=ws.onmessage;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);processMessage(e)};
 await send('Runtime.enable');
 if(process.argv.includes('--parity')){
  if(!packaged)throw Error('Plate comparison needs the packaged origin');
  const report=await run('('+fs.readFileSync(path.join(__dirname,'plate-parity.body.js'),'utf8')+')()');
  fs.writeFileSync(path.join(OUT,'plates.png'),Buffer.from(report.plates,'base64'));delete report.plates;
  console.log('Plate comparison',report);
  fs.writeFileSync(path.join(OUT,'plates.json'),JSON.stringify(report,null,2));
 }
 const frames=[];
 for(const [width,height] of [[1920,1080],[1280,720],[1024,768],[800,600]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const sample=await run(`(async()=>{
   CK.toMenu();CK.freeze(true);await document.fonts.ready;await new Promise(r=>setTimeout(r,340));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const c=document.getElementById('heroCv'),g=c.getContext('2d'),counts=[];
   for(let f=0;f<24;f++){
    CK.portraitFrame(f*.25);
    if(!${packaged})continue;
    const px=g.getImageData(0,0,c.width,c.height).data;
    let solid=0;
    for(let i=3;i<px.length;i+=148)if(px[i]>246)solid++;
    counts.push(solid);
   }
   return {width:innerWidth,counts,visible:c.getBoundingClientRect().width,menu:document.querySelector('.home-left').getBoundingClientRect().toJSON()};
  })()`);
  await snap('home-'+width);frames.push(sample);
  if(sample.menu.bottom>height||sample.menu.top<0||!sample.visible)throw Error('Bad viewport '+JSON.stringify(sample));
  if(Math.min(...sample.counts)<1200||Math.max(...sample.counts)>Math.min(...sample.counts)*1.14)throw Error(JSON.stringify(sample));
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run("tSettings.click();0");await snap('settings');await run("CK.toMenu();tFactionBattle.click();0");
 for(const mode of ['brawl','siege','ctf']){
  await run(`CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:50,role:'vanguard'});CK.massBattle().qa.captureMode(true);CK.massBattle().qa.captureStep(.55,{local:{moveX:1,moveY:0,aimX:1,aimY:0}});0`);
  await snap('front-'+mode);
  if(process.argv.includes('--crowd')){
   await run(`(()=>{
    const qa=CK.massBattle().qa,s=qa.practiceState(),me=s.players.find(p=>!p.bot);
    const cx=me.x+145,cy=me.y+66;me.x=cx;me.y=cy;
    const enemy=s.players.find(p=>p.bot&&p.team!==me.team);
    for(let k=0;k<22;k++){
     const p=s.players.filter(p=>p.bot)[k];
     p.x=cx+(k%6-3)*40;p.y=cy+(Math.floor(k/6)-2)*37;
     p.hp=Math.round(p.maxHp*(.1+.15*(k%6)));p.protection=0;
     if(k%2){p.bot=false;p.name='Orchard Guard '+k}
    }
    enemy.x=cx;enemy.y=cy+31;enemy.bot=false;enemy.name='Rival';
    if(s.mode==='ctf')s.flags.find(f=>f.team===me.team).carrier=enemy.id;
    qa.captureStep(0,{});
    return true;
   })()`);
   await snap('crowd-'+mode);
   await run(`CK.massBattle().qa.startPractice({mode:'${mode}',teamSize:50,role:'vanguard'});CK.massBattle().qa.captureMode(true);CK.massBattle().qa.captureStep(.55,{local:{moveX:1,moveY:0,aimX:1,aimY:0}});0`);
  }
  await run(`for(let i=0;i<6;i++)CK.massBattle().qa.captureStep(1,{local:{moveX:1,moveY:0,aimX:1,aimY:0}});0`);
  await snap('centre-'+mode);
  if(mode==='ctf'){
   const result=await run(`(()=>{
    const api=CK.massBattle().qa,s=api.practiceState(),me=s.players.find(p=>!p.bot);
    const own=s.flags.find(f=>f.team===me.team),flag=s.flags.find(f=>f.team!==me.team);
    me.x=own.homeX+145;me.y=own.homeY;flag.carrier=me.id;flag.x=me.x;flag.y=me.y;
    api.captureStep(.17,{});return CK.massBattle().snapshot().flags.some(f=>f.carrier===me.id);
   })()`);
   if(!result)throw Error('Carrier fixture failed');
   await snap('carrier');
   if(process.argv.includes('--flags')){
    for(const [event,expected] of [['dropped','Touch your dropped flag'],['stolen','Stop their carrier'],['escort','Stay near your flag carrier'],['pickup','Pick up the enemy flag'],['blocked','Hold at your stand']]){
     const message=await run(`(()=>{
      const api=CK.massBattle().qa,s=api.practiceState(),me=s.players.find(p=>!p.bot);
      const home=s.flags.find(f=>f.team===me.team),away=s.flags.find(f=>f.team!==me.team);
      const ally=s.players.find(p=>p.bot&&p.team===me.team&&p.alive),enemy=s.players.find(p=>p.team!==me.team&&p.alive);
      const event='${event}';
      for(const f of s.flags)Object.assign(f,{carrier:null,dropped:false,returnTimer:0,x:f.homeX,y:f.homeY});
      if(event==='blocked'||event==='stolen')Object.assign(home,{carrier:enemy.id,x:enemy.x,y:enemy.y});
      if(event==='blocked')Object.assign(away,{carrier:me.id,x:me.x,y:me.y});
      if(event==='escort')Object.assign(away,{carrier:ally.id,x:ally.x,y:ally.y});
      if(event==='pickup'||event==='dropped')Object.assign(event==='pickup'?away:home,{x:1750,y:330,dropped:true,returnTimer:9.2});
      api.captureStep(0,{});
      return document.querySelector('.ck-battle-objective').textContent;
     })()`);
     if(!message.includes(expected))throw Error(event+' HUD mismatch '+message);
     await snap('flag-'+event);
    }
   }
  }
  if(!packaged)continue;
  const image=await run(`(()=>{const c=document.createElement('canvas');c.width=1280;c.height=720; CKFactionArt.overview(c,'${mode}');return c.toDataURL().split(',')[1];})()`);
  fs.writeFileSync(path.join(OUT,'map-'+mode+'.png'),Buffer.from(image,'base64'));
 }
 fs.writeFileSync(path.join(OUT,'frames.json'),JSON.stringify({frames,errors,packaged},null,2));
 console.log(frames.map(f=>[f.width,f.visible,Math.min(...f.counts),Math.max(...f.counts)]),errors);
 if(errors.length)throw Error('Runtime errors');
 ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();process.exitCode=1;});
