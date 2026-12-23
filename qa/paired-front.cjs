'use strict';
// Two separate Chromium renderers and storage partitions. Game files come from the staged ASAR.
const {app,protocol,net,BrowserWindow,session}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const WS=require('ws'),{createBattleServer}=require('../server/mass-battle-server.cjs');
const saddle=process.argv.includes('--saddle'),livery=saddle||process.argv.includes('--livery'),baseline=process.argv.includes('--baseline');
const jitter=process.argv.includes('--jitter'),observed={up:[],down:[]};
const trial=process.argv.find(s=>/^--trial=[0-9]{1,3}$/.test(s));
const out=path.resolve(trial?'build/Steam-highhall/trials/'+trial.slice(8):process.argv.includes('--canter')?'build/canter':process.argv.includes('--lantern')?'build/lantern':process.argv.includes('--rally')?'build/rally':process.argv.includes('--tally')?'build/tally':process.argv.includes('--tide')?'build/tide':process.argv.includes('--raster')?'build/raster':process.argv.includes('--roost')?'build/roost':process.argv.includes('--fletching')?'build/fletching':process.argv.includes('--causeway')?'build/causeway':process.argv.includes('--hinge')?'build/hinge':process.argv.includes('--haft')?'build/haft':process.argv.includes('--signal')?'build/signal':process.argv.includes('--tabard')?'build/tabard':process.argv.includes('--bramble')?'build/bramble':process.argv.includes('--sluice')?'build/sluice':process.argv.includes('--loggia')?'build/loggia':process.argv.includes('--crest')?'build/crest':process.argv.includes('--standard')?'build/standard':process.argv.includes('--orchard')?'build/orchard':saddle?'build/saddle':livery?'build/livery':process.argv.includes('--beacon')?'build/beacon':'build/ember',baseline?'baseline':process.argv.includes('--timing')?'timing':jitter?'jitter':process.argv.includes('--verify')?'verification':'paired');fs.mkdirSync(out,{recursive:true});
const archive=path.resolve('dist/Custard Knights-win32-x64/resources/app.asar');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'ck-paired-')));
protocol.registerSchemesAsPrivileged([{scheme:'custard',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const events=[],errors=[],peers=[],windows=[];
const traceClose=process.argv.includes('--trace-close'),drain=process.argv.includes('--drain');
const phases=[];
function phase(step){
 if(!traceClose)return;
 phases.push({step,at:new Date().toISOString(),windows:windows.filter(w=>!w.isDestroyed()).length});
 console.log('LIFETIME',step,phases.at(-1).at);
}
if(traceClose)app.on('child-process-gone',(_event,info)=>{
 phase('child '+info.type+' '+info.reason);
 if(info.reason!=='clean-exit')errors.push(['child',info.type,info.reason,info.exitCode]);
});
// The proxy lives on this same event loop. Compressing a PNG here while
// inputs are arriving can look like a quarter-second networking stall.
// Hold at most four 1280x720 captures per mode until both sockets close.
const frames=[],inlineEncoding=process.argv.includes('--encode-inline');
const streams=[],captures=[],stillFrames=!process.argv.includes('--no-stills');
let server,proxy;
const wait=async(task,why,ms=10500)=>{
 const end=Date.now()+ms;while(Date.now()<end){if(await task())return;await delay(35);}
 throw Error('Timeout '+why);
};
async function client(name){
 const store=session.fromPartition('paired-'+name);
 store.protocol.handle('custard',require(archive+'/desktop/assets.cjs').createAssetHandler(archive,net));
 store.setPermissionRequestHandler((_a,_b,cb)=>cb(false));
 const win=new BrowserWindow({width:1280,height:720,show:false,webPreferences:{session:store,backgroundThrottling:false,nodeIntegration:false,contextIsolation:true,sandbox:true,offscreen:true}});
 windows.push(win);
 const wc=win.webContents;wc.setFrameRate(30);wc.on('paint',()=>{});
 wc.on('render-process-gone',(_e,d)=>errors.push([name,d.reason]));
 wc.on('console-message',d=>{if(d.level==='error')errors.push([name,d.message.slice(0,155)])});
 const run=s=>wc.executeJavaScript(s);
 await win.loadURL('custard://game/index.html?qa=1');
 await run(`(()=>{
  window.shown=new Set();
  const note=()=>{for(const p of CK.massBattle().snapshot()?.players||[]){
   if(p.bot)continue;if(p.dashCooldown>0)shown.add(p.name+' dash');if(!p.attack)continue;
   shown.add(p.name+' '+p.attack.kind);if(p.attack.releaseCharge>=.35)shown.add(p.name+' full '+p.attack.kind);
  }};
  setInterval(note,8);window.WebSocket=class extends WebSocket{constructor(...a){super(...a);this.addEventListener('message',note);}};
 })()`);
 await run('CK.toMenu();CK.sprLoadAll()');await run('CK.sprLoadVisors()');
 if(livery){
  const kit=name==='Bran'?{helm:'horned',metal:'dark',plume:'brush',emblem:'heart',visor:'open'}:{helm:'crest',metal:'gold',plume:'twin',emblem:'bolt',visor:'closed'};
  await run(`(()=>{
   CK.saveProfile(1,{...CK.loadProfile(1),...${JSON.stringify(kit)}});
   window.people={};const prepare=CKArmour.prepare;
   CKArmour.prepare=function(actors,...args){
    for(const p of actors)if(p.factionSpriteCache)people[p.faction+'-'+p.id]={...p.kit,emblem:p.emblem,cape:p.cape,blade:p.blade,...(args[2]?.mounted?.(p)==='pony'?{horse:true}:{})};
    return prepare(actors,...args);
   };
  })()`);
 }
 const join=async (mode,size)=>{
  const port=name==='Pip'?proxy.address().port:address.port;
  await run(`(()=>{
   CK.massBattle().open();
   const field=label=>Array.from(document.querySelectorAll('.ck-battle label')).find(l=>l.firstChild.textContent===label).querySelector('input,select');
   for(const [label,value] of [['Battle mode','${mode}'],['Army size','${size}'],['Knight name','${name}'],['Room code (optional)','pair-${mode}']]){
    const el=field(label);el.value=value;el.dispatchEvent(new Event('change'));
   }
   document.querySelector('.ck-battle input[type=url]').value='ws://127.0.0.1:${port}/battle';
   Array.from(document.querySelectorAll('.ck-battle button')).find(b=>b.textContent==='Join online battle').click();
  })()`);
  await wait(()=>run("!!CK.massBattle().snapshot()&&CK.massBattle().qa.networkStats().delta>=2"),name+' join '+mode);
 };
 const key=(code,down)=>run("document.dispatchEvent(new KeyboardEvent('"+(down?'keydown':'keyup')+"',{bubbles:true,code:'"+code+"'}))");
 const state=()=>run("CK.massBattle().snapshot().players.filter(p=>!p.bot).map(p=>({id:p.id,name:p.name,x:p.x,block:p.guarding,dash:p.dashCooldown,hit:p.attack?.kind}))");
 // A light swing is over in a third of a second. On a busy PC two looks from out here can fall
 // either side of it, and one frame can take in several updates. So the page keeps a note of
 // every swing it has been shown: before each update arrives, and between frames.
 const watch=()=>run("window.shown=new Set();0");
 const saw=what=>run("shown.has('"+what+"')");
 const stats=()=>run('CK.massBattle().qa.networkStats()');
 return {join,key,state,watch,saw,run,stats,pid:wc.getOSProcessId(),close:()=>run('CK.massBattle().close();0'),snap:async id=>{
  if(!stillFrames)return;
  const start=performance.now(),frame=await wc.capturePage(),ready=performance.now();
  if(inlineEncoding)fs.writeFileSync(path.join(out,id+'.png'),frame.toPNG());
  else frames.push({frame,id});
  captures.push({id,start,ready,end:performance.now()});
 }};
}
let address,drop=false;
app.on('window-all-closed',()=>{});app.on('will-quit',()=>{if(errors.length)process.exitCode=1;});
const timeout=setTimeout(()=>{console.error('Deadline');app.exit(1)},145000);
app.whenReady().then(async()=>{
 server=createBattleServer({host:'127.0.0.1',port:0});address=await server.listen();
 proxy=new WS.WebSocketServer({host:'127.0.0.1',port:0});await new Promise(r=>proxy.once('listening',r));
 proxy.on('connection',front=>{
  const back=new WS('ws://127.0.0.1:'+address.port+'/battle',{origin:'custard://game'});
  peers.push(front);
  // WebSocket deliveries must remain ordered even when delay changes.
  // Each direction owns a FIFO with its own deterministic latency trace.
  function channel(dest,samples){
   const queue=[];let i=0;
   function flush(){
    while(queue.length&&queue[0].due<=performance.now()){
     const {bytes,at}=queue.shift();
     if(dest.readyState===1){samples.push(performance.now()-at);dest.send(bytes.toString());}
    }
    if(queue.length)setTimeout(flush,Math.max(1,queue[0].due-performance.now()));
   }
   return bytes=>{
    const at=performance.now(),latency=jitter?[32,42,70,45,22,96,38,49,58,39,120,30][i++%12]:45;
    queue.push({bytes,at,due:at+latency});
    if(queue.length===1)setTimeout(flush,latency);
   };
  }
  const up=channel(back,observed.up),down=channel(front,observed.down);
  const send=(dest,bytes)=>(dest===back?up:down)(bytes);
  const times=[];streams.push(times);
  front.on('message',m=>{if(JSON.parse(m).type==='input')times.push(performance.now());if(back.readyState===0)back.once('open',()=>send(back,m));else send(back,m)});
  back.on('message',m=>{if(drop&&JSON.parse(m).type==='delta'){drop=false;return;}send(front,m)});
  front.on('close',()=>back.close());back.on('close',()=>front.close());
  for(const ws of [front,back])ws.on('error',e=>errors.push(['socket',e.message]));
 });
 const a=await client('Bran'),b=await client('Pip');
 assert.notEqual(a.pid,b.pid);
 for(const [mode,size] of [['brawl',4],['ctf',20],['siege',50]]){
  console.log(mode,'joining');await a.join(mode,size);await b.join(mode,size);
  const humans=()=>server.rooms.get('pair-'+mode)?.state.players.filter(p=>!p.bot)||[];
  await wait(async()=>humans().length===2&&(await a.state()).length===2&&(await b.state()).length===2,'pair admission');
  async function verifyKits(stage){
   const results=await Promise.all([a,b].map(c=>c.run("CK.massBattle().snapshot().players.filter(p=>!p.bot).map(p=>({name:p.name,appearance:p.appearance,visor:p.visor}))")));
   for(const side of results)for(const p of side){
    if(!baseline){
     assert.equal(p.appearance?.helm,p.name==='Pip'?'crest':'horned');
     assert.equal(p.visor,p.name==='Pip'?'closed':'open');
    }
   }
   console.log('KITS',stage,JSON.stringify(results));
  }
  async function compare(){
   // Stage only after timing assertions. Both players stand in the same
   // camera view long enough to inspect the actual draw on each computer.
   const room=server.rooms.get('pair-'+mode);
   const scene=()=>{
    for(const p of room.state.players){
     if(p.bot){p.x=380;p.y=400;continue}
     p.x=p.name==='Pip'?1680:1520;p.y=900;p.vx=p.vy=0;p.angle=1.2;p.alive=true;
    }
   };
   scene();const timer=setInterval(scene,8);
   try{
    await delay(800);
    const shots=[];
    for(const [c,label] of [[a,'Bran'],[b,'Pip']]){
     const look=await c.run("CK.massBattle().snapshot().players.filter(p=>!p.bot).map(p=>({name:p.name,kit:people[p.team+'-'+Number(p.id.split('-')[1])]||null})).sort((a,b)=>a.name.localeCompare(b.name))");
     shots.push(look);
     await c.snap(mode+'-as-'+label);
    }
    console.log('RENDER',JSON.stringify(shots));
    if(baseline)assert.notDeepEqual(shots[0],shots[1]);
    else {assert.deepEqual(shots[0],shots[1]);assert.equal(shots[0][0].kit.helm,'horned');assert.equal(shots[0][1].kit.helm,'crest');}
    if(saddle){assert.equal(shots[0][0].kit.horse,undefined);assert.equal(shots[0][1].kit.horse,true);}
    fs.writeFileSync(path.join(out,mode+'-looks.json'),JSON.stringify(shots,null,2));
   }finally{clearInterval(timer)}
  }
  if(livery){
   await verifyKits('admission');
   if(baseline){await compare();await a.close();await b.close();break}
  }
  const count=server.rooms.get('pair-'+mode).state.players.length;assert.equal(count,size*2);
  const bran=()=>humans().find(p=>p.name==='Bran'),pip=()=>humans().find(p=>p.name==='Pip');
  console.log(await a.state());const first=bran().x,go=first<1600?'KeyD':'KeyA';
  const checkPip=async pred=>pred((await a.state()).find(p=>p.name==='Pip'));
  await a.key(go,true);await b.key('KeyE',true);
  await wait(async()=>Math.abs(bran().x-first)>20&&await checkPip(p=>p.block)&&(await b.state()).some(p=>p.name==='Bran'&&Math.abs(p.x-first)>15),'movement and block');
  await a.key(go,false);await b.key('KeyE',false);await wait(()=>!pip().guarding,'block release');
  await a.watch();await b.key('Space',true);await wait(()=>a.saw('Pip light'),'light');
  await b.snap(mode+'-swing');let prompt='';
  // The words and the charge are read in one frame, straight after the page has drawn it.
  await wait(async()=>prompt=await b.run("new Promise(done=>requestAnimationFrame(()=>done(!document.querySelector('.ck-battle-bottom').textContent.includes('Release Swing')?'':CK.massBattle().snapshot().players.some(p=>!p.bot&&p.name==='Pip'&&p.charge>0&&!p.attack)?'in step':'early')))"),'charged pose');
  assert.equal(prompt,'in step','release prompt must wait for simulation charge');
  await wait(()=>b.run("document.querySelector('.ck-battle-bottom').textContent.includes('Full reach')"),'full draw');
  await b.key('ShiftLeft',true);await new Promise(resolve=>setTimeout(resolve,90));await b.key('ShiftLeft',false);
  await new Promise(resolve=>setTimeout(resolve,150));
  assert.ok(pip().charge>=.35&&!pip().dashing&&!pip().attack,'dash tap must not cancel the draw');
  const releaseLog=[{ms:0,charge:pip().charge,cd:pip().attackCd}],releaseStart=Date.now();
  const monitor=setInterval(()=>{const p=pip();releaseLog.push({ms:Date.now()-releaseStart,attack:p.attack?.kind,charge:p.charge,cd:p.attackCd,buffer:p.heavyBuffer,stun:p.stun});},20);
  try{
   await a.watch();await b.key('Space',false);
   await wait(()=>a.saw('Pip full heavy'),'remote heavy at full reach');
  }finally{clearInterval(monitor);fs.writeFileSync(path.join(out,mode+'-release.json'),JSON.stringify(releaseLog));}
  await wait(()=>!pip().attack&&pip().attackCd<=0,'heavy cooldown');
  // Space inside the landing buffer must become a thrust, even through the proxy. The buffer is
  // short, so on a busy PC the press can land late, as a person's can. Then dash and try again.
  let tries=0;for(let thrust=false;!thrust;){
   assert.ok(++tries<6,'no landing thrust in five dashes');
   await wait(()=>!pip().attack&&pip().attackCd<=0&&!(pip().dashCooldown>0),'ready to dash');
   await a.watch();await b.key('ShiftLeft',true);await wait(()=>pip().dashCooldown>0,'dash');await b.key('Space',true);await b.key('ShiftLeft',false);
   const end=Date.now()+900;while(!thrust&&Date.now()<end){thrust=await a.saw('Pip stab');await delay(35);}
   await b.key('Space',false);await wait(()=>!pip().attack&&!pip().charge,'sword down');
  }
  console.log('landing thrust on dash',tries);assert.ok(await a.saw('Pip dash'),'the other screen saw the dash');
  await wait(()=>!pip().attack,'thrust recovery');
  await b.key('KeyE',true);await wait(()=>checkPip(p=>p.block),'shield ready');
  await a.watch();await b.key('Space',true);await wait(()=>a.saw('Pip bash'),'shield bash');
  await b.key('Space',false);await b.key('KeyE',false);
  assert.equal(pip().abilityCooldown,0);
  const horse=async(c,name,expected)=>c.run("CK.massBattle().snapshot().players.some(p=>!p.bot&&p.name==='"+name+"'&&!!p.riding==="+expected+")");
  const ride=async(c)=>{await c.key('KeyR',true);await c.key('KeyR',false)};
  if(saddle){
   await ride(a);await wait(()=>horse(b,'Bran',true),'remote mount');
   await ride(a);await wait(()=>horse(b,'Bran',false),'remote dismount');
   await ride(b);await wait(()=>horse(a,'Pip',true),'remote second mount');
  }
  const old=await b.stats();drop=true;
  await wait(async()=>{const s=await b.stats();return !drop&&s.resync>old.resync&&s.full>old.full&&s.delta>old.delta+4},'lost delta resync');
  const after=await b.stats();await a.snap(mode+'-host');
  if(livery)await verifyKits('resync');
  if(saddle)assert.ok(await horse(a,'Pip',true));
  peers.at(-1).terminate();
  await wait(async()=>humans().length===1&&(await a.state()).length===1,'disconnect');
  if(livery)assert.ok(await a.run("CK.massBattle().snapshot().players.filter(p=>p.bot).every(p=>!p.appearance&&!p.riding)"));
  await b.close();await b.join(mode,size);
  await wait(async()=>humans().length===2&&(await a.state()).length===2&&(await b.state()).length===2,'fresh casual join');
  if(saddle)await wait(()=>horse(a,'Pip',true),'ride after rejoin');
  if(livery){await verifyKits('rejoined');await compare()}
  if(saddle){await ride(b);await wait(()=>horse(a,'Pip',false),'remote final dismount')}
  events.push({mode,count,first,actions:['move','block','swing','release heavy','dash','landing thrust','shield bash'],old,after,rejoined:true});console.log('PASS',mode);
  await a.close();await b.close();
 }
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);errors.push(e.message)}).finally(async()=>{
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({events,errors,oneWayDelayMs:jitter?null:45,jitter,local:true,observed,stillFrames,inlineEncoding,captures,inputs:streams.map(ts=>({start:ts[0],samples:ts.length,hz:ts.length>1?(ts.length-1)*1000/(ts.at(-1)-ts[0]):null,gapsMs:ts.slice(1).map((v,i)=>v-ts[i])}))},null,2));
 console.log(errors);clearTimeout(timeout);phase('sockets');
 for(const p of peers)p.terminate();proxy?.close();await server?.close();
 if(drain){
  phase('pause-offscreen');
  for(const w of windows)if(!w.isDestroyed()){
   await w.webContents.executeJavaScript('CK.freeze(true);0').catch(e=>errors.push(['pause',e.message]));
   w.webContents.stopPainting();
  }
  await delay(300);
 }
 if(frames.length)phase('encode');
 for(const {frame,id} of frames){
  try{fs.writeFileSync(path.join(out,id+'.png'),frame.toPNG());}
  catch(e){errors.push(['capture',id,e.message]);}
 }
 frames.length=0;
 phase('blank');
 await Promise.all(windows.filter(w=>!w.isDestroyed()).map(async w=>{
  await w.loadURL('about:blank').catch(()=>{});
  await delay(220);
  if(!w.isDestroyed())w.close();
 }));
 if(traceClose){
  phase('closed');
  await delay(700);
  phase('quit');
  fs.writeFileSync(path.join(out,'lifetime.json'),JSON.stringify({drain,phases,errors},null,2));
 }
 if(errors.length)app.exit(1);else app.quit();
});
