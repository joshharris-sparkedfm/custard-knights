// Two isolated packaged renderers with a delayed JSON channel in this process.
// Uses the actual net setup, host input, snapshot and guest receive paths.
// Does not contact a signalling service or validate NAT traversal.
'use strict';
const {app,protocol,net,BrowserWindow,session}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const archive=path.resolve('dist/Custard Knights-win32-x64/resources/app.asar');
const out=path.resolve(process.argv[2]||'build/voices/pair');fs.mkdirSync(out,{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),errors=[],shots=[],windows=[],jitter={};
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'ck-range-')));
protocol.registerSchemesAsPrivileged([{scheme:'custard',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const deadline=setTimeout(()=>app.exit(1),75000);
async function create(name){
 const store=session.fromPartition('range-'+name);
 store.protocol.handle('custard',require(archive+'/desktop/assets.cjs').createAssetHandler(archive,net));
 store.setPermissionRequestHandler((_a,_b,cb)=>cb(false));
 const win=new BrowserWindow({width:1280,height:720,show:false,webPreferences:{session:store,offscreen:true,backgroundThrottling:false,sandbox:true,nodeIntegration:false,contextIsolation:true}});
 windows.push(win);
 const wc=win.webContents;wc.setFrameRate(30);wc.on('paint',()=>{});
 wc.on('render-process-gone',(_e,d)=>errors.push([name,d.reason]));
 wc.on('console-message',e=>{if(e.level==='error')errors.push([name,e.message.slice(0,175)])});
 const run=s=>wc.executeJavaScript(s);
 await win.loadURL('custard://game/index.html?qa=1');
 await run('CK.toMenu();CK.sprLoadAll()');await run('CK.sprLoadVisors()');
 return run;
}
app.whenReady().then(async()=>{
 const [host,guest]=await Promise.all([create('Bran'),create('Pip')]);
 const setup=await host(`(()=>{
  CK.begin({mode:'ffa',map:'courtyard',humans:1,arenaSize:'roomier'});
  const n=CK.NET,g=CK.G();n.role='host';
  const peer={peer:'pip',send:()=>{},open:true};n.conns.set('pip',peer);
  g.ents[0].name='Bran';const e=g.ents[1];Object.assign(e,{human:2,netId:'pip',name:'Pip',x:390,y:430});
  return CK.netSetup();
 })()`);
 await wait(45);
 const ready=await guest(`(()=>{
  const n=CK.NET;n.role='client';n.peer={id:'pip'};
  CK.clientRecv({t:'start',setup:${JSON.stringify(setup)}});CK.freeze(true);
  return [CK.G().roundId,n.me,CK.G().arenaSize];
 })()`);
 console.log('start',ready);assert.deepEqual(ready,[setup.roundId,1,setup.arenaSize]);
 let a=0;
 for(const kind of ['bow','crossbow','bombs','croissant','cannon','ak47']){
  const seq=++a;
  const input=await guest(`(()=>{
   CK.freeze(false);CK.keys.Space=true;
   const i=CK.humanInput(1,CK.G().ents[1]);CK.keys.Space=false;CK.freeze(true);
   return {t:'in',roundId:CK.G().roundId,i:[0,0,+i.atk,0,0,${seq},0,.55]};
  })()`);
  assert.equal(input.i[2],1);
  await wait(45);
  const wire=await host(`(()=>{
   const c=CK.NET.conns.get('pip'),g=CK.G(),e=g.ents[1];
   Object.assign(e,{wpn:{kind:'${kind}',ammo:1,lvl:1},fireCd:0,stun:0,slip:0,dead:false,face:.55,x:390,y:430});
   CK.hostRecv(c,${JSON.stringify(input)});
   CK.freeze(false);CK.adv(1);CK.freeze(true);CK.draw();return JSON.stringify(CK.netFrame());
  })()`);
  const packet=JSON.parse(wire);
  assert.equal(packet.e[1][38]?.[0],kind);
  await wait(45);
  const result=await guest(`(()=>{
   const g=CK.G(),e=g.ents[1],s=${wire};
   CK.clientRecv(s);CK.draw();
   const t=g.clock-e.firedAt,oldX=e.tx;
   if(e.fired==='bombs'||e.fired==='croissant'){
    const shot=e.fired==='bombs'?g.bombs.at(-1):g.proj.at(-1);
    if(!shot.cast||!Number.isFinite(e.castAngle))throw Error('Missing guest release');
    let parts;CKArmour.prepare([e],g.clock,false,{mounted:()=>'',winner:()=>false,inspect:keys=>parts=keys});
    if(!parts||parts.some(k=>k.startsWith('held_')||k==='forged'))throw Error('Last round still in hand');
   }
   s.roundId+='-stale';s.e[1][0]=888;
   CK.clientRecv(s);
   return {kind:e.fired,t,staleIgnored:e.tx===oldX,empty:!e.wpn,staged:CKArmour.has(e),renderer:CKArmour.stats().renderer};
  })()`);
  shots.push(result);console.log(result);
  assert.equal(result.kind,kind);assert.ok(result.empty&&result.staleIgnored&&result.staged&&Math.abs(result.t)<.001);
  if(kind==='cannon')for(const [i,w] of windows.entries()){
   const image=await w.webContents.capturePage();
   fs.writeFileSync(path.join(out,(i?'guest':'host')+'.png'),image.toPNG());
  }
 }
 // With rounds left, the glove stays empty through cooldown until
 // the new round is raised. A delayed shot must not restart the cast.
 for(const kind of ['bombs','croissant']){
  const seq=await host(`(()=>{
   const g=CK.G(),e=g.ents[1],old={...e},np=g.proj.length,nb=g.bombs.length;
   e.wpn={kind:'${kind}',lvl:1,ammo:3};CK.fire(e);
   const now=CK.netFrame();g.clock+=.3;
   const later=CK.netFrame(),duplicate=CK.netFrame();g.clock-=.3;
   Object.assign(e,old);g.proj.length=np;g.bombs.length=nb;
   return JSON.stringify([now,later,duplicate]);
  })()`);
  await wait(64);
  const grip=await guest(`(()=>{
   const [first,second,third]=${seq},g=CK.G(),e=g.ents[1];
   const peek=()=>{
    let parts;CKArmour.prepare([e],g.clock,false,{mounted:()=>'',winner:()=>false,inspect:keys=>parts=keys});
    return [e.wpn.ammo,Math.round(1000*(g.clock-e.firedAt)),parts.includes('held_'+e.wpn.kind)];
   };
   CK.clientRecv(first);const start=peek();
   CK.clientRecv(second);const mid=peek();
   g.clock+=.12;CK.clientRecv(third);const late=peek();
   g.clock=e.firedAt+e.fireSpan+.01;return [start,mid,late,peek()];
  })()`);
  console.log('guest throw',kind,grip);
  assert.deepEqual(grip,[[2,0,false],[2,300,false],[2,420,false],[2,kind==='bombs'?610:910,true]]);
 }
 // A seated bolt needs a longer animation than the empty weapon's recoil.
 const reload=await host(`(()=>{
  const g=CK.G(),e=g.ents[1];
  const old=e.weaponLevels,proj=g.proj.length;
  e.weaponLevels={};e.wpn={kind:'crossbow',lvl:1,ammo:3};CK.fire(e);
  CK.giveWeapon(e,'crossbow');e.firedAt-=.54;e.fireCd-=.54;
  const frame=CK.netFrame();
  e.firedAt+=.54;
  const fresh=CK.netFrame();
  e.wpn={kind:'cannon',lvl:1,ammo:1};CK.fire(e);CK.giveWeapon(e,'crossbow');e.firedAt-=.35;
  const swap=CK.netFrame();
  e.wpn=null;e.fired=null;e.weaponLevels=old;e.fireCd=0;g.proj.length=proj;
  return JSON.stringify([frame,fresh,swap]);
 })()`);
 const [firstReload,,swapReload]=JSON.parse(reload);
 assert.deepEqual(firstReload.e[1][38].slice(0,3),['crossbow',540,950]);
 assert.deepEqual(swapReload.e[1][38].slice(0,3),['cannon',350,700]);
 await wait(45);
 const midspan=await guest(`(()=>{
  const g=CK.G(),e=g.ents[1];
  const [a,b,c]=${reload};
  const pose=s=>{
   CK.clientRecv(s);CK.draw();
   return [e.fired,e.wpn.lvl,e.wpn.ammo,Math.round((g.clock-e.firedAt)*1000),e.fireSpan,CKArmour.has(e)];
  };
  const one=pose(a);
  // The guest has already animated past a delayed update for the same shot.
  g.clock+=.27;
  const two=pose({...a,seq:b.seq});
  c.seq=b.seq+1;
  return [one,two,pose(c)];
 })()`);
 assert.deepEqual(midspan,[['crossbow',2,6,540,.95,true],['crossbow',2,6,810,.95,true],['cannon',3,4,350,.7,true]]);
 console.log('guest spanning crossbow',midspan);
 // Deliver a held sword followed by its release through both packaged runtimes.
 // The next light swing must not inherit an old charge, even after a stale packet.
 jitter.swords=[];
 for(const charge of [.042,.183,.611]){
  const frames=await host(`(()=>{
   const e=CK.G().ents[1];
   Object.assign(e,{wpn:null,charge:${charge},swing:0,face:0,vx:0,vy:0,atkCd:0});
   const held=CK.netFrame();CK.startSwing(e,'heavy');
   const cut=CK.netFrame();CK.startSwing(e,'light');
   return JSON.stringify([held,cut,CK.netFrame()]);
  })()`);
  await wait(45);
  const result=await guest(`(()=>{
   const e=CK.G().ents[1],[held,cut,light]=${frames};
   CK.clientRecv(held);const before=e.charge;
   CK.clientRecv(cut);CK.draw();
   const release=e.releaseCharge,active=e.swingKind==='heavy'&&e.charge===0&&CKArmour.has(e);
   CK.clientRecv(light);CK.clientRecv(cut);
   return {before,release,active,cleared:e.releaseCharge===0&&e.swingKind==='light'};
  })()`);
  jitter.swords.push(result);
  assert.ok(result.before===charge&&result.release===charge&&result.active&&result.cleared);
 }
 // Prime the light chain on the host. The next strike and its impact
 // travel separately. Reordering both must not restart the lift or sparks.
 const third=await host(`(()=>{
  const g=CK.G(),[b,e]=g.ents;
  Object.assign(e,{combo:2,comboT:g.clock-.4,aiming:true,face:0,wpn:null});
  CK.startSwing(e,'light');e.swing=.164;
  const lift=CK.netFrame(),saved={...b};
  Object.assign(b,{dead:false,falling:0,inv:0,hitLock:0,protect:0,hp:3,fx:{}});
  e.swing=.13;CK.hurt(b,e,1,{src:'sword',kb:420,dx:1,dy:0});
  const hit=CK.netFrame();Object.assign(b,saved);
  CK.startSwing(e,'light');e.aiming=false;
  return JSON.stringify([lift,hit,CK.netFrame()]);
 })()`);
 await wait(62);
 jitter.third=await guest(`(()=>{
  const g=CK.G(),e=g.ents[1],[lift,hit,next]=${third};
  CK.clientRecv(lift);CK.draw();
  const raised=e.cutStep===3&&CKArmour.has(e);
  CK.clientRecv(hit);const count=g.parts.length;
  CK.clientRecv(hit);CK.clientRecv(lift);
  const once=g.parts.length===count&&e.swing===.13;
  CK.clientRecv(next);CK.clientRecv(hit);
  return [raised,hit.fx.filter(f=>f[0]==='sfx'&&f[1][0]==='finish').length,once,e.cutStep===0];
 })()`);
 console.log('guest third cut',jitter.third);
 if(!process.argv.includes('--record-only'))assert.deepEqual(jitter.third,[true,1,true,true]);
 // Delay the second packet until the guest has already presented 150 ms
 // of a heavy. A fresh sequence can still describe an earlier pose.
 const burst=await host(`(()=>{
  const e=CK.G().ents[1];e.charge=.62;CK.startSwing(e,'heavy');
  const first=CK.netFrame();e.swing=.25;
  const late=CK.netFrame();e.swing=.16;
  const recovering=CK.netFrame();e.charge=.62;CK.startSwing(e,'heavy');
  return JSON.stringify([first,late,recovering,CK.netFrame()]);
 })()`);
 jitter.swing=await guest(`(()=>{
  const e=CK.G().ents[1],[first,late,recovering,again]=${burst};
  CK.clientRecv(first);
  for(let i=0;i<3;i++)CK.clientTick(.05);
  const prior=e.swing;
  CK.clientTick(.05,.5);const stopped=e.swing;
  CK.clientRecv(late);const onLate=e.swing;
  CK.clientTick(.05);const settling=e.swing;
  CK.clientRecv(recovering);CK.clientTick(.05);const resumed=e.swing;
  CK.clientRecv(again);
  return {prior,stopped,onLate,settling,resumed,next:e.swing};
 })()`);
 console.log('swing timing',JSON.stringify(jitter.swing));
 if(!process.argv.includes('--record-only')){
  const {prior,stopped,onLate,settling,resumed,next}=jitter.swing;
  assert.ok(prior>.14&&prior<.16&&stopped===prior&&onLate===prior&&settling===prior);
  assert.ok(Math.abs(resumed-.11)<.001&&next===.3);
 }
 // The guest bashes the host's established shield in a staged exchange.
 // The same break reaches the guest twice after a delayed guard frame.
 const clash=await host(`(()=>{
  const g=CK.G(),[b,a]=g.ents,saved=g.ents.map(p=>({...p}));
  for(const p of g.ents)p.dead=true;
  for(const [i,p] of [a,b].entries())Object.assign(p,{dead:false,x:510+46*i,y:400,face:i*Math.PI,
   fx:{},vx:0,vy:0,hp:3,stun:0,inv:0,protect:0,falling:0,hitLock:0,guardLock:0,guard:1.4,
   blocking:!!i,blockAge:.41,wpn:null,dashT:0,aiming:true});
  a.riposte=1.5;CK.startSwing(a,'bash');
  const before=CK.netFrame();a.swing=.09;CK.doHit(a,.09);
  const hit=CK.netFrame();g.ents.forEach((p,i)=>Object.assign(p,saved[i]));
  return JSON.stringify([before,hit]);
 })()`);
 await wait(78);
 jitter.shield=await guest(`(()=>{
  const g=CK.G(),[before,hit]=${clash},b=g.ents[0];
  const count=()=>g.parts.filter(p=>p.contact==='guardBreak').length;
  CK.clientRecv(before);const start=count(),armed=g.ents[1].riposte;
  CK.clientRecv(hit);CK.draw();const lock=b.guardLock;
  CK.clientRecv(before);CK.clientRecv(hit);
  const reply=[count()-start,lock,b.guardLock,b.hp,b.blocking,hit.fx.filter(f=>f[0]==='sfx'&&f[1][0]==='guard').length,armed,g.ents[1].riposte];
  g.ts=1;CK.clientTick(.04);
  return [...reply,Math.round(b.guardLock*100)];
 })()`);
 console.log('guest shield break',jitter.shield);
 if(!process.argv.includes('--record-only'))assert.deepEqual(jitter.shield,[1,.8,.8,3,false,1,1.5,0,76]);
 // A late ground frame must not flatten a rising bomb, and an air frame
 // received after detonation must not bring it back.
 const volley=await host(`(()=>{
  const g=CK.G(),[b,a]=g.ents;
  Object.assign(a,{dead:false,x:300,y:420,face:0,stun:0,slip:0,fx:{},falling:0,dashT:0,vx:0,vy:0,aiming:true});
  b.x=540;b.y=420;g.hitstop=0;g.ts=1;g.countdown=0;
  const shot={x:348,y:420,tx:348,ty:420,z:0,t:.62,fl:.55,fuse:.6,lvl:0,owner:b};
  g.bombs=[shot];CK.startSwing(a,'bash');a.swing=.09;
  const ground=CK.netFrame();CK.doHit(a,.09);CK.adv(5);
  const air=CK.netFrame();CK.adv(30);
  return JSON.stringify([ground,air,CK.netFrame()]);
 })()`);
 await wait(65);
 jitter.volley=await guest(`(()=>{
  const g=CK.G(),[ground,air,spent]=${volley};
  CK.clientRecv(ground);CK.clientRecv(air);CK.draw();
  const count=g.parts.length,z=g.bombs[0].z,x=g.bombs[0].x;
  CK.clientRecv(air);CK.clientRecv(ground);
  const once=count===g.parts.length;
  g.ts=1;CK.clientTick(.04);
  const up=g.bombs[0].z>z&&g.bombs[0].x>x&&g.bombs[0].z<=38;
  CK.clientRecv(spent);CK.clientRecv(air);
  return [air.fx.filter(f=>f[0]==='sfx'&&f[1][0]==='volley').length,once,z>0,up,g.bombs.length];
 })()`);
 console.log('guest returned bomb',jitter.volley);
 if(!process.argv.includes('--record-only'))assert.deepEqual(jitter.volley,[1,true,true,true,0]);
 // Simulate independent delivery jitter and loss. The timeline uses virtual
 // 50ms steps so the assertions don't depend on a busy graphics driver's fps.
 const frames=[],controls=[];
 // Start a new game and reset per-round counters on both peers.
 const next=await host(`(()=>{
  CK.NET.role=null;CK.begin({mode:'ffa',map:'courtyard',humans:1,arenaSize:'roomier'});
  CK.NET.role='host';CK.NET.inputs={};CK.NET.latch={};
  Object.assign(CK.G().ents[1],{netId:'pip',human:2});return CK.netSetup();
 })()`);
 await guest(`CK.clientRecv({t:'start',setup:${JSON.stringify(next)}});CK.freeze(true);0`);
 for(let i=0;i<48;i++){
  const wire=await host(`(()=>{
   const e=CK.G().ents[1];e.score=${i};e.x=390+${i};e.vx=60;
   return JSON.stringify(CK.netFrame());
  })()`);
  const input=await guest(`(()=>{
   let sent;CK.NET.conn={open:true,send:m=>sent=m};CK.freeze(false);
   CK.keys.KeyD=${i%2===0};CK.keys.KeyA=${i%2===1};CK.keys.Space=${i%5===1};
   CK.clientSend(1000+${i*50});CK.NET.conn=null;CK.freeze(true);
   return sent;
  })()`);
  assert.equal(input?.seq,i+1);assert.equal(input.i[0],i%2===0?1:-1);
  frames.push(JSON.parse(wire));controls.push(input);
 }
 const delayed=items=>items.flatMap((m,i)=>i%10===3?[]:i%8===4?[{m,at:i*50+40},{m,at:i*50+190}]:[{m,at:i*50+[175,50,10,40,20,80][i%6]}]).sort((a,b)=>a.at-b.at);
 const down=delayed(frames),up=delayed(controls);
 const inOrder=await guest(`(()=>{
  const g=CK.G(),e=g.ents[1];let at=0,last=0,rejected=0;
  for(const row of ${JSON.stringify(down)}){
   const dt=(row.at-at)/1000;at=row.at;
   CK.clientTick(Math.min(dt,.05),dt);
   const age=g.predictionAge;
   CK.clientRecv(row.m);
   if(row.m.seq<=last){
    rejected++;
    if(g.predictionAge!==age)throw Error('Stale frame extended prediction');
   }
   last=Math.max(last,row.m.seq);
   if(e.score!==last-1||g.wireSeq!==last)throw Error('Snapshot rewind');
  }
  const valid=${JSON.stringify(frames.at(-1))};
  CK.clientRecv({...valid,seq:999,bo:[null]});
  CK.clientRecv({...valid,seq:undefined});
  CK.clientRecv({...valid,seq:NaN});
  if(g.wireSeq!==last)throw Error('Malformed frame accepted');
  CK.clientTick(.05,1);const stopped=e.x;CK.clientTick(.05,.2);
  return {last,rejected,stopped:e.x===stopped};
 })()`);
 const inputOrder=await host(`(()=>{
  const c=CK.NET.conns.get('pip'),e=CK.G().ents[1];let last=0,rejected=0;
  for(const row of ${JSON.stringify(up)}){
   CK.hostRecv(c,row.m);
   if(row.m.seq<=last)rejected++;
   last=Math.max(last,row.m.seq);
   if(CK.humanInput(2,e).mx!==(last%2?1:-1))throw Error('Input rewind');
  }
  const end=${JSON.stringify(controls.at(-1))};
  CK.NET.latch.pip.at=performance.now()-900;
  CK.hostRecv(c,end);
  const stale=CK.humanInput(2,e);
  CK.hostRecv(c,{...end,seq:last+1});
  const resumed=CK.humanInput(2,e);
  return {last,rejected,stopped:!stale.mx&&!stale.atk&&!stale.dash&&!stale.block,resumed:resumed.mx===-1};
 })()`);
 Object.assign(jitter,{virtual:true,frames:48,dropped:5,duplicate:6,down:inOrder,up:inputOrder});
 console.log('jitter',JSON.stringify(jitter));
 for(const r of [inOrder,inputOrder])assert.ok(r.last===48&&r.rejected>6&&r.stopped);
 assert.ok(inputOrder.resumed);
 // Send real guest taps faster than a single host simulation tick.
 const guards=await guest(`(()=>{
  const out=[];CK.freeze(false);CK.NET.conn={open:true,send:m=>out.push(m)};
  CK.keys.Space=CK.keys.KeyA=CK.keys.KeyD=false;
  for(let i=0;i<8;i++){CK.keys.KeyE=i%2===0;CK.clientSend(5000+20*i)}
  CK.freeze(true);CK.NET.conn=null;return out;
 })()`);
 assert.deepEqual(guards.map(m=>m.guardPress),[1,1,2,2,3,3,4,4]);
 jitter.guard=await host(`(()=>{
  const c=CK.NET.conns.get('pip'),e=CK.G().ents[1],read=()=>CK.humanInput(2,e).block;
  const packets=${JSON.stringify(guards)};
  let seq=50;
  const push=(n,extra={})=>CK.hostRecv(c,{...packets[n],seq:seq++,...extra});
  push(0);push(1);const fast=[read(),read()];
  push(3);const dropped=[read(),read()];
  push(2,{seq:51});push(3);const duplicate=read();
  push(4);CK.NET.latch.pip.at=performance.now()-900;const timedOut=read();
  push(5);const stale=read();
  push(6);push(7,{menu:true});const menu=read();
  push(6,{guardPress:-1});const invalid=read();
  push(6,{guardPress:undefined});push(7,{guardPress:undefined});const legacy=[read(),read()];
  return {fast,dropped,duplicate,timedOut,stale,menu,invalid,legacy};
 })()`);
 assert.deepEqual(jitter.guard,{fast:[true,false],dropped:[true,false],duplicate:false,timedOut:false,stale:false,menu:false,invalid:false,legacy:[true,false]});
 // A guest switching windows while holding Swing must cancel, even when
 // rendering stops immediately. Re-deliver the old hold after the cancel.
 const away=await guest(`(()=>{
  const out=[];CK.NET.conn={open:true,send:m=>out.push(m)};CK.freeze(false);
  CK.keys.Space=true;CK.clientSend(performance.now());
  dispatchEvent(new Event('blur'));dispatchEvent(new Event('focus'));
  CK.freeze(true);CK.NET.conn=null;return out;
 })()`);
 assert.deepEqual(away.map(m=>[m.i[2],m.menu]),[[1,false],[0,true]]);
 jitter.away=await host(`(()=>{
  const [held,cancel]=${JSON.stringify(away)},c=CK.NET.conns.get('pip'),e=CK.G().ents[1];
  held.seq=90;cancel.seq=91;
  CK.hostRecv(c,held);
  const pressed=CK.humanInput(2,e).atk;
  Object.assign(e,{atkWas:true,atkBuf:.19,charge:.75,holdT:1.5});
  CK.hostRecv(c,cancel);CK.hostRecv(c,held);
  const after=[CK.humanInput(2,e).atk,e.atkWas,e.atkBuf,e.charge,e.holdT];
  CK.hostRecv(c,{...held,seq:92});e.charge=.75;e.atkWas=true;
  CK.NET.latch.pip.at=performance.now()-900;
  return {pressed,after,silence:[CK.humanInput(2,e).atk,e.charge,e.atkWas]};
 })()`);
 console.log('guest focus',jitter.away);
 assert.deepEqual(jitter.away,{pressed:true,after:[false,false,0,0,0],silence:[false,0,false]});
 const flight=await guest(`(()=>{
  const frame=${JSON.stringify(frames.at(-1))},g=CK.G();
  frame.seq++;frame.bo=[[100,200,0,0,.55,.6,1,0,320,200]];frame.pr=[[10,20,200,0,'bow',4]];
  CK.clientRecv(frame);
  const walk=g.ents[1].walk,b=g.bombs[0],p=g.proj[0];
  for(let step=0;step<3;step++)CK.clientTick(.05);
  const values=()=>[b.x,b.y,b.z,b.t,p.x,g.ents[1].walk];
  const atCap=values();
  CK.clientTick(.05,.5);
  return {atCap,walk,noDrift:JSON.stringify(values())===JSON.stringify(atCap)};
 })()`);
 jitter.flight=flight;
 assert.ok(flight.noDrift&&Math.abs(flight.atCap[0]-160)<.001&&flight.atCap[2]>80&&Math.abs(flight.atCap[4]-40)<.001&&flight.atCap[5]>flight.walk);
 // The guest sees the incoming pastry, then one dash reset and one
 // shower of crumbs. Replaying the old flight cannot bring it back.
 const pastry=await host(`(()=>{
  const g=CK.G(),a=g.ents[1],n=CK.NET;
  CK.freeze(false);g.frameNumber+=20;g.proj=[];g.bombs=[];g.floaters=[];g.hitstop=0;g.countdown=0;
  for(const e of g.ents)if(e!==a)Object.assign(e,{dead:true,respawn:50});
  Object.assign(a,{x:430,y:416,vx:0,vy:0,face:0,dead:false,falling:0,swing:0,dashT:0,dashCd:.61,stun:0,guard:1.5,blocking:false,guardLock:0,slip:0,charge:0,hadBlockInput:false,fx:{},wpn:{kind:'croissant',lvl:1,ammo:1}});
  CK.fire(a);
  const p=g.proj[0];
  Object.assign(p,{x:475,y:416,vx:-700,vy:0,cast:null,returnAge:.72,returnPhaseAge:.72,returning:true});
  const flight=CK.netFrame();
  const packet={t:'in',roundId:g.roundId,seq:190,i:[0,0,0,0,1,0,0,0],guardPress:162};
  delete n.latch.pip;delete n.inputs.pip;
  CK.hostRecv(n.conns.get('pip'),packet);CK.hostRecv(n.conns.get('pip'),packet);
  CK.adv(4);CK.freeze(true);
  return JSON.stringify([flight,CK.netFrame(),a.dashCd]);
 })()`);
 await wait(80);
 jitter.pastry=await guest(`(()=>{
  const g=CK.G(),[back,spent,cd]=${pastry};
  CK.clientRecv(back);CK.draw();
  const live=g.proj[0]?.returning===true&&!g.proj[0].cast;
  CK.clientRecv(spent);CK.clientRecv(back);CK.clientRecv(spent);CK.draw();
  return [live,g.proj.length,cd<=0,g.parts.filter(p=>p.contact==='catch').length,
   g.floaters.filter(f=>f.text==='DASH RESET').length,spent.fx.filter(f=>f[0]==='sfx'&&f[1][0]==='catchCrust').length];
 })()`);
 console.log('guest catch',jitter.pastry);
 assert.deepEqual(jitter.pastry,[true,0,true,1,1,1]);
 // The guest predicts the turn over six ticks. Only the host may send
 // the spray, floor mark and sound, including after a reordered frame.
 const custard=await host(`(()=>{
  const g=CK.G(),a=g.ents[1];
  CK.freeze(false);g.proj=[];g.decals=[];g.hitstop=0;g.ts=1;
  Object.assign(a,{x:402,y:460,face:-Math.PI/4,wpn:{kind:'cannon',lvl:1,ammo:4}});
  CK.fire(a);
  const p=g.proj[0];
  Object.assign(p,{x:569,y:325});
  const approaching=CK.netFrame();
  CK.adv(6);CK.freeze(true);
  return JSON.stringify([approaching,CK.netFrame()]);
 })()`);
 await wait(100);
 jitter.cannon=await guest(`(()=>{
  const [approach,bank]=${custard},g=CK.G();
  CK.clientRecv(approach);
  CK.clientTick(.05,.1);
  const p=g.proj[0],turn=[p?.x,p?.y,p?.banked];
  const predictedFx=g.parts.filter(e=>e.kind==='skipCustard').length;
  CK.clientRecv(bank);CK.clientRecv(approach);CK.clientRecv(bank);CK.draw();
  const q=g.proj[0];
  return {turn,at:[q?.x,q?.y,q?.banked],predictedFx,
   spray:g.parts.filter(p=>p.kind==='skipCustard').length,stains:g.decals.length,
   sound:bank.fx.filter(f=>f[0]==='sfx'&&f[1][0]==='skipCustard').length};
 })()`);
 console.log('guest bank',jitter.cannon);
 const {turn,at,predictedFx,spray,stains,sound}=jitter.cannon;
 assert.deepEqual([turn[2],at[2],predictedFx,spray,stains,sound],[true,true,0,1,1,1]);
 assert.ok(Math.hypot(turn[0]-at[0],turn[1]-at[1])<.15);
 assert.deepEqual(errors,[]);
}).catch(e=>{errors.push(String(e.stack));console.error(e)}).finally(async()=>{
 clearTimeout(deadline);
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({oneWayMs:45,local:true,shots,jitter,errors},null,2));
 await Promise.all(windows.map(w=>w.loadURL('about:blank').catch(()=>{})));app.exit(errors.length?1:0);
});