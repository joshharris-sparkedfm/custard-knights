'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {EventEmitter}=require('node:events');
const recovery=require('../desktop/recovery.cjs');
function fixture(t,options={}){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'ck-recovery-'));
 t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
 const win=new EventEmitter(),visits=[],offers=[],errors=[];
 win.webContents=new EventEmitter();win.isDestroyed=()=>false;
 win.close=()=>win.emit('close');win.loadURL=async u=>visits.push(u);
 const dialog={showMessageBox:async(w,q)=>{offers.push(q.buttons);return {response:0}},showErrorBox:(...a)=>errors.push(a)};
 const {open}=recovery.attach({win,app:{getVersion:()=>'24'},dialog,directory,...options});
 const fail=(reason='crashed')=>win.webContents.listeners('render-process-gone')[0](null,{reason,exitCode:-1});
 return {directory,fail,win,dialog,visits,offers,errors,open};
}
test('recovery opens only the local front page and limits repeat crashes',async t=>{
 const f=fixture(t);await f.fail();await f.fail('oom');
 assert.deepEqual(f.visits,['custard://game/index.html']);assert.deepEqual(f.offers.map(a=>a.length),[2,1]);
});
test('clean exits, dismissals and window closure never reopen the game',async t=>{
 const f=fixture(t);await f.fail('clean-exit');assert.equal(f.offers.length,0);
 f.dialog.showMessageBox=async()=>({response:1});await f.fail();await f.fail();
 assert.deepEqual(f.visits,[]);
});
test('recovery suppresses overlapping prompts and handles a failed reload',async t=>{
 const f=fixture(t);f.win.loadURL=async()=>{throw Error('unavailable')};
 await Promise.all([f.fail(),f.fail()]);assert.equal(f.errors.length,1);assert.equal(f.offers.length,1);
});
test('renderer history is bounded and never captures profile or match contents',t=>{
 const f=fixture(t);
 for(let i=0;i<14;i++)recovery.record(f.directory,'24',{reason:'crashed',exitCode:i,player:'private'});
 const lines=fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s));
 assert.equal(lines.length,10);assert.equal(lines[0].exitCode,4);
 assert.deepEqual(Object.keys(lines[9]),['time','version','reason','exitCode']);
});

test('replacement renderer dying mid-load closes once even if navigation never completes',async t=>{
 const f=fixture(t);let closed=0,finish;
 f.win.on('close',()=>closed++);
 f.win.loadURL=()=>new Promise((_,reject)=>{finish=reject;});
 const loading=f.fail();await new Promise(resolve=>setImmediate(resolve));
 await f.fail('oom');assert.equal(closed,1);assert.equal(f.errors.length,1);
 finish(Error('navigation aborted'));await loading;
 assert.equal(f.offers.length,1);assert.equal(closed,1);assert.equal(f.errors.length,1);
 const rows=fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n');
 assert.deepEqual(rows.map(line=>JSON.parse(line).reason),['crashed','oom']);
});

test('a stalled menu recovery terminates once, even with no second renderer event',async t=>{
 const f=fixture(t,{reloadLimit:12});let closed=0;
 f.win.on('close',()=>closed++);
 f.win.loadURL=()=>new Promise(()=>{});
 await f.fail();
 assert.equal(closed,1);assert.equal(f.errors.length,1);
 assert.match(fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8'),/recovery-timeout/);
});
test('GPU exits are scoped to the open game with no profile data or forced reload',t=>{
 const app=new EventEmitter();app.getVersion=()=>36;
 const f=fixture(t,{app});
 for(const [type,reason] of [['GPU','clean-exit'],['Utility','crashed'],['GPU','crashed']])
  app.emit('child-process-gone',null,{type,reason,exitCode:99,name:'private name'});
 f.win.emit('unresponsive');f.win.emit('responsive');f.win.close();
 assert.equal(app.listenerCount('child-process-gone'),0);
 const row=JSON.parse(fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8'));
 assert.equal(row.reason,'gpu-crashed');assert.equal(row.name,undefined);assert.equal(f.visits.length,0);
});
test('only bounded scene information survives a renderer exit',async t=>{
 let time=1000;const f=fixture(t,{now:()=>time});
 const page=f.win.webContents;
 const send=message=>page.emit('console-message',{message});
 send('CK_STATE ["front","siege","ignored player name",100,"webgl2",79,224,"guest name"]');
 send('CK_STATE invalid');send('CK_FAULT hall loop joe@example.com');
 time+=901;await f.fail();time+=65000;await f.fail();
 const rows=fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 assert.equal(rows.length,2);
 assert.deepEqual(rows[0].context,{room:'front',mode:'siege',scene:null,actors:100,renderer:'webgl2',outfits:79,seconds:224,ageMs:901});
 assert.equal(rows[1].context,undefined);
});
test('GPU context cycles stay distinct from renderer exits and never initiate reload',t=>{
 const f=fixture(t),page=f.win.webContents;
 const send=message=>page.emit('console-message',{message});
 send('CK_STATE ["front","siege",null,100,"webgl2",40,5]');
 for(const tag of ['cast lost','scenery lost','cast restored','scenery restored','cast lost private','invalid lost'])send('CK_CONTEXT '+tag);
 const rows=fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 assert.deepEqual(rows.map(x=>x.reason),['webgl-cast-lost','webgl-scenery-lost','webgl-cast-restored','webgl-scenery-restored']);
 assert.equal(rows[0].context.actors,100);
 assert.equal(f.visits.length,0);
 f.win.close();
});
test('paint and interrupted frame faults persist without arbitrary console text',t=>{
 const f=fixture(t);const page=f.win.webContents;
 page.emit('console-message',{message:'CK_FAULT front loop mass-battle-ui.js:219:15'});
 page.emit('console-message',{message:'CK_FAULT hall range'});
 page.emit('console-message',{message:'CK_FAULT front paint private'});
 f.win.close();assert.equal(page.listenerCount('console-message'),0);
 const rows=fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 assert.deepEqual(rows.map(x=>x.reason),['front-loop-mass-battle-ui.js:219:15','hall-range']);
});

test('a kitchen report has its wave and only recognised phase identifiers',async t=>{
 const f=fixture(t),page=f.win.webContents;
 for(const phase of ['attack','raw name']){
  page.emit('console-message',{message:'CK_STATE '+JSON.stringify(['arena','horde','bakehouse',17,'webgl2',40,22,15,phase])});
  page.emit('console-message',{message:'CK_CONTEXT cast lost'});
 }
 const [a,b]=fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 assert.equal(a.context.wave,15);assert.equal(a.context.phase,'attack');
 assert.equal(a.context.scene,'bakehouse');assert.equal(b.context.phase,null);
});

function stalled(t){
 t.mock.timers.enable({apis:['setTimeout']});
 const events=[],questions=[];
 const app={getVersion:()=>'124',relaunch:()=>events.push('restart'),exit:code=>events.push('exit '+code)};
 const f=fixture(t,{app});
 f.win.webContents.session={flushStorageData:()=>events.push('flush')};
 f.dialog.showMessageBox=(_,options)=>new Promise(resolve=>questions.push({options,answer:response=>resolve({response})}));
 const tick=ms=>t.mock.timers.tick(ms);
 const hang=()=>f.win.emit('unresponsive');
 const back=()=>f.win.emit('responsive');
 const reasons=()=>fs.readFileSync(path.join(f.directory,'renderer-faults.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x).reason);
 return {...f,events,questions,tick,hang,back,reasons};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('brief stalls are silent and a sustained hang offers waiting once per minute',async t=>{
 const f=stalled(t);
 f.hang();f.tick(9999);f.back();f.tick(12000);
 assert.equal(f.questions.length,0);assert.equal(fs.existsSync(path.join(f.directory,'renderer-faults.jsonl')),false);
 f.hang();f.hang();f.tick(12000);f.hang();f.tick(120000);
 assert.equal(f.questions.length,1);
 const q=f.questions[0];
 assert.deepEqual(q.options.buttons,['Keep waiting','Restart game']);
 assert.equal(q.options.defaultId,0);assert.equal(q.options.cancelId,0);
 q.answer(0);await settle();f.tick(59999);assert.equal(f.questions.length,1);
 f.tick(1);assert.equal(f.questions.length,2);assert.deepEqual(f.reasons(),['unresponsive']);
 f.back();assert.ok(f.questions[1].options.signal.aborted);
 f.questions[1].answer(1);await settle();f.tick(90000);
 assert.deepEqual(f.events,[]);assert.equal(f.questions.length,2);
});

test('only a current explicit restart flushes saved data and relaunches once',async t=>{
 const f=stalled(t);
 f.hang();f.tick(10000);f.questions[0].answer(1);await settle();
 f.hang();f.tick(60000);await f.fail();
 assert.deepEqual(f.events,['flush','restart','exit 0']);
 assert.deepEqual(f.visits,[]);assert.equal(f.questions.length,1);
});

test('a renderer exit supersedes the wait prompt and cannot trigger two restarts',async t=>{
 const f=stalled(t);f.hang();f.tick(10000);
 const old=f.questions[0],failure=f.fail();
 assert.equal(old.options.signal.aborted,true);
 old.answer(1);await settle();
 assert.equal(f.questions.length,2);
 f.questions[1].answer(0);await failure;f.tick(90000);
 assert.deepEqual(f.visits,['custard://game/index.html']);assert.deepEqual(f.events,[]);
 assert.deepEqual(f.reasons(),['unresponsive','crashed']);
});

test('closing cancels the hang prompt even when the native callback arrives late',async t=>{
 const f=stalled(t);f.hang();f.tick(10000);f.win.close();
 assert.ok(f.questions[0].options.signal.aborted);f.questions[0].answer(1);await settle();
 assert.deepEqual(f.events,[]);assert.deepEqual(f.visits,[]);
});

test('startup navigation failure and renderer loss share one recovery choice in either order',async t=>{
 for(const crashFirst of [true,false]){
  const f=stalled(t);
  let reject;
  const normal=f.win.loadURL;
  f.win.loadURL=()=>new Promise((_,fail)=>{reject=fail});
  const starting=f.open();f.win.loadURL=normal;
  const crash=crashFirst?f.fail():null;
  reject(Error('cannot load'));await settle();
  if(!crash)await f.fail();
  f.hang();f.tick(12000);
  assert.equal(f.questions.length,1);
  assert.equal(f.questions[0].options.buttons[0],'Reopen main menu');
  f.questions[0].answer(0);
  await Promise.all([starting,crash]);
  assert.deepEqual(f.visits,['custard://game/index.html']);
  assert.deepEqual(f.events,[]);
  t.mock.timers.reset();
 }
});

test('a launch closed during startup never opens a recovery prompt',async t=>{
 const f=fixture(t);
 f.win.loadURL=async()=>{f.win.close();throw Error('cancel')};
 await f.open();assert.deepEqual(f.offers,[]);
});

test('a failed save flush never triggers an exit or a restart',async t=>{
 const f=stalled(t);
 f.win.webContents.session.flushStorageData=()=>{throw Error('disk')};
 f.hang();f.tick(10000);f.questions[0].answer(1);await settle();
 assert.deepEqual(f.events,[]);
 assert.deepEqual(f.reasons(),['unresponsive','restart-unavailable']);
 f.tick(60000);assert.equal(f.questions.length,2);f.win.close();
});
