// Reproducible footage from the running game. Simulation advances 2 x 1/60 per 30fps frame.
// Uses isolated QA saves and bots/scripted keyboard input; no fabricated gameplay imagery.
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.argv[2]||path.join(ROOT,'build','lanternlight','preview'));
const CHROME=process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ffmpeg=process.env.FFMPEG||'ffmpeg',sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ck-footage-'));
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1920,1080','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],{stdio:'ignore',windowsHide:true});
let encoder,ws;process.on('exit',()=>{chrome.kill();if(encoder)encoder.kill();});
(async()=>{
 let port;for(let i=0;i<60;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{await sleep(250);}}
 if(!port)throw Error('Chrome debugger unavailable');
 const tab=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
 ws=new WebSocket(tab.webSocketDebuggerUrl);let serial=0;const pending=new Map();
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 ws.onmessage=m=>{const d=JSON.parse(m.data),p=pending.get(d.id);if(p){pending.delete(d.id);d.error?p.reject(Error(JSON.stringify(d.error))):p.resolve(d.result);}};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const run=async(expression)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,timeout:25000});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'file:///'+path.join(ROOT,'index.html').replace(/\\/g,'/')+'?qa=1'});
 for(let i=0;i<80;i++){await sleep(100);if(await run('!!window.CK'))break;}
 await run('CK.freeze(true);CK.sprLoadAll()');
 if(!await run("CK.saveProfile(1,{...CK.loadProfile(1),visor:'open'});CK.sprLoadVisors()"))throw Error('Complete open visor assets are required for this capture');
 await run(`window.captureFactions=()=>{const state=CK.massBattle().qa.practiceState(),p=state.players.find(p=>p.humanId==='local'),target=state.players.filter(q=>q.team!==p.team&&q.alive).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];const point=state.mode==='siege'?state.control:state.bell;
 const dx=target?target.x-p.x:1,dy=target?target.y-p.y:0,d=Math.hypot(dx,dy)||1;
 const ax=point.x-p.x,ay=point.y-p.y,r=Math.hypot(ax,ay)||1;for(let k=0;k<2;k++)CK.massBattle().qa.captureStep(1/60,{local:{moveX:r>46?ax/r:0,moveY:r>46?ay/r:0,aimX:dx/d,aimY:dy/d,attack:d<105,heavy:false,guard:false,dash:false,ability:d<130}});};0`);
 const scenes=[
  {name:'courtyard',seconds:3,setup:"CK.begin({map:'courtyard',mode:'ffa',humans:0});CK.adv(340)"},
  {name:'rooftops',seconds:3,setup:"CK.begin({map:'roof',mode:'race',humans:0});CK.adv(175)"},
  {name:'theft',seconds:5,film:true,setup:"CK.toMenu();CK.freeze(true);tCinema.click()",after:"cinemaBack.click()"},
  {name:'market',mode:'brawl',seconds:4,size:20},
  {name:'ford',mode:'ctf',seconds:4,size:50},
  {name:'locks',mode:'siege',seconds:5,size:50,ride:true},
  {name:'main-menu',seconds:4,setup:"CK.massBattle().close();CK.toMenu();CK.freeze(true)",static:true}
 ];
 const toggle="document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyR',bubbles:true}));0";
 await run("Promise.all([document.fonts.ready,...[CKTournamentArt.vale,CKTournamentArt.harvest,CKTournamentArt.palfrey,CKTournamentArt.lantern,CKTournamentArt.standards,...CKTournamentArt.theft].map(a=>a.decode())]).then(()=>true)");
 const seconds=scenes.reduce((n,s)=>n+s.seconds,0),output=path.join(OUT,'Terrace.mp4');
 encoder=spawn(ffmpeg,['-y','-loglevel','warning','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-stream_loop','-1','-i',path.join(ROOT,'audio/16-banners-of-buttergold.wav'),'-t',String(seconds),'-c:v','libx264','-preset','veryfast','-threads','4','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-af',`afade=t=in:d=1,afade=t=out:st=${seconds-2}:d=2`,'-movflags','+faststart',output],{stdio:['pipe','ignore','pipe'],windowsHide:true});
 let encoderError='';encoder.stderr.on('data',d=>encoderError+=d);const ended=new Promise((resolve,reject)=>{encoder.on('error',reject);encoder.on('exit',code=>code===0?resolve():reject(Error('ffmpeg '+code+': '+encoderError)));});
 for(const scene of scenes){
  if(scene.mode){
   await run(`CK.massBattle().qa.startPractice({mode:'${scene.mode}',teamSize:${scene.size},role:'vanguard'});CK.massBattle().qa.captureMode(true);0`);
   if(scene.ride)await run(toggle);
   await run('for(let k=0;k<90;k++)captureFactions();0');
  }else await run(scene.setup+';0');
  await sleep(380);
  for(let f=0;f<scene.seconds*30;f++){
   if(scene.name==='main-menu')await run('CK.G().clock='+f+'/30;CK.portraitFrame(CK.G().clock);0');
   if(scene.mode)await run('captureFactions();0');
   else if(scene.film)await run(`if(cinemaSeek.disabled)throw Error('cinema');cinemaSeek.value=${f/30};cinemaSeek.dispatchEvent(new Event('input'));0`);
   else if(!scene.static)await run('CK.adv(2);CK.draw();0');
   const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:92,captureBeyondViewport:false});
   const bytes=Buffer.from(shot.data,'base64');
   if(f===Math.floor(scene.seconds*15))fs.writeFileSync(path.join(OUT,scene.name+'.jpg'),bytes);
   if(!encoder.stdin.write(bytes))await new Promise(resolve=>encoder.stdin.once('drain',resolve));
  }
  if(scene.ride)await run(toggle);
  if(scene.after)await run(scene.after+';0');console.log('Captured '+scene.name+' ('+scene.seconds+'s)');
 }
 encoder.stdin.end();await ended;encoder=null;
 fs.writeFileSync(path.join(OUT,'CAPTURE-NOTES.json'),JSON.stringify({created:new Date().toISOString(),version:JSON.parse(fs.readFileSync(path.join(ROOT,'package.json'),'utf8')).version,indexSha256:require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT,'index.html'))).digest('hex'),spriteSha256:Object.fromEntries(['knight','hero','knight-open','hero-open','chicken'].map(name=>[name,require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT,'sprites',name+'.js'))).digest('hex')])),width:1920,height:1080,fps:30,seconds,scenes,source:'actual game viewport; automated bots and scripted keyboard; deterministic 60Hz simulation, rendered 30fps',audio:'Banners of Buttergold, Suno; no synthetic gameplay sound added',limitations:'QA candidate footage for review; not a human playtest, online demonstration or performance benchmark'},null,2));
 console.log(output);ws.close();chrome.kill();
})().catch(error=>{console.error(error);if(ws)ws.close();chrome.kill();if(encoder)encoder.kill();process.exitCode=1;});
