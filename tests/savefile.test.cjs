'use strict';
// Every way we could think of to lose a save, and proof that it does not.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn,spawnSync,execFileSync}=require('node:child_process');
const {store,pick,worth,COPIES}=require('../desktop/savefile.cjs');
const progress=(n,extra={})=>({'ck-progress':JSON.stringify({version:1,earned:n*5,matches:n,wins:0,unlocked:[],receipts:[]}),'ck-name':'Bln',...extra});
const matches=data=>data?JSON.parse(data['ck-progress']||'{"matches":0}').matches:0;
function folder(t){const d=fs.mkdtempSync(path.join(os.tmpdir(),'ck-save-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true,maxRetries:20,retryDelay:100}));return path.join(d,'saves','local');}
const open=(dir,o={})=>store(dir,{game:'149',tries:3,...o});
const look=dir=>Object.fromEntries(fs.readdirSync(dir).sort().map(f=>[f,fs.readFileSync(path.join(dir,f)).toString('latin1')]));
const refill=(dir,o)=>open(dir,o).begin({seen:0,data:{}});
// A page that has been playing: each save grows from the one before it.
function play(dir,from,to,o={}){let at=from-1,time=o.start||Date.UTC(2026,11,24,9);const s=open(dir,{...o,now:()=>time});for(let n=from;n<=to;n++){const r=s.save({seen:at,seq:at+1,data:progress(n)});assert.equal(r.ok,true,r.why);at=r.seq;time+=o.every??120000;}return {s,seen:at};}

test('one readable file holds the progress, and nothing that belongs to this PC alone',t=>{
 const dir=folder(t),all={...progress(3),'ck.front.honours.1':'{"xp":90}','ck-campaign-v1':'{"results":{}}','ck-cookbook-1':'{"pages":[1]}','ck-settings':'{}','ck-cfg':'{}','ck-controls-v1':'{}',
  'ck.product-events.v1':'[]','ck.product-events.v1.consent':'yes','ck.shell.seq':'4','desktop-smoke':'ok'};
 assert.equal(open(dir).save({seen:0,seq:1,data:all}).ok,true);
 assert.deepEqual(fs.readdirSync(dir),['progress.json']);
 const row=JSON.parse(fs.readFileSync(path.join(dir,'progress.json'),'utf8'));
 assert.deepEqual(Object.keys(row.data),['ck-campaign-v1','ck-cookbook-1','ck-name','ck-progress','ck.front.honours.1']);
 assert.equal(row.game,'149');assert.equal(row.format,1);assert.match(row.sum,/^[0-9a-f]{64}$/);
});
test('nothing is written when nothing has changed',t=>{
 const dir=folder(t),{s,seen}=play(dir,1,1),file=path.join(dir,'progress.json'),before=fs.statSync(file).mtimeMs;
 let wrote=0;const spy=new Proxy(fs,{get:(f,k)=>['openSync','renameSync','writeFileSync'].includes(k)?(...a)=>{wrote++;return f[k](...a)}:f[k]});
 const r=open(dir,{fs:spy}).save({seen,seq:seen+1,data:progress(1)});assert.equal(r.same,true);assert.equal(wrote,0);assert.equal(fs.statSync(file).mtimeMs,before);
 assert.equal(s.save({seen,seq:seen+1,data:progress(1,{'ck-settings':'{"music":0}'})}).same,true,'a volume change is not progress');
});
test('an empty browser store is filled from the file, and a full one is left alone',t=>{
 const dir=folder(t),{seen}=play(dir,1,4),r=refill(dir);assert.equal(matches(r.restore),4);assert.equal(r.restore['ck-name'],'Bln');assert.equal(r.seq,seen);
 assert.equal(open(dir).begin({seen,data:progress(4)}).restore,null);
 assert.equal(open(dir).begin({seen,data:progress(9)}).restore,null,'progress not yet copied out is newer than the file');
 assert.equal(open(dir).begin({seen:0,data:progress(9)}).restore,null,'a store with more in it wins even when its number has gone missing');
});
test('a store that only holds a name or a tip still counts as empty, and is put aside before it is filled',t=>{
 const dir=folder(t);play(dir,1,4);const s=open(dir),r=s.begin({seen:0,data:{'ck-name':'Imposter','ck-taught':'[]'}});
 assert.equal(matches(r.restore),4);const kept=fs.readdirSync(dir).filter(f=>f.startsWith('progress.store-'));assert.equal(kept.length,1);assert.match(fs.readFileSync(path.join(dir,kept[0]),'utf8'),/Imposter/);
});
test('a browser store that went back in time is brought forward again, and its old self is kept',t=>{
 const dir=folder(t),{seen}=play(dir,1,6),r=open(dir).begin({seen:seen-2,data:progress(4)});
 assert.equal(matches(r.restore),6);assert.equal(r.seq,seen);assert.equal(fs.readdirSync(dir).filter(f=>f.startsWith('progress.store-')).length,1);
});
for(const [name,spoil] of [['cut short',b=>b.subarray(0,b.length>>1)],['blank, as after a power cut',b=>Buffer.alloc(b.length)],['empty',()=>Buffer.alloc(0)],['one letter wrong',b=>Buffer.from(b.toString().replace('"earned\\":','"earmed\\":'))],['someone else’s file',()=>Buffer.from('{"hello":1}')]])
test('newest save '+name+': an older copy is used, the player is told, and the damaged file is kept',t=>{
 const dir=folder(t),{seen}=play(dir,1,6),file=path.join(dir,'progress.json'),bad=spoil(fs.readFileSync(file));fs.writeFileSync(file,bad);
 const s=open(dir),r=s.begin({seen:0,data:{}});assert.equal(matches(r.restore),5);assert.equal(s.status().notice,'older');assert.equal(s.status().from,'progress.json.1');
 assert.equal(s.save({seen:r.seq,seq:r.seq+1,data:progress(7)}).ok,true);assert.equal(matches(refill(dir).restore),7);
 const kept=fs.readdirSync(dir).filter(f=>f.startsWith('progress.damaged-'));assert.equal(kept.length,1);assert.deepEqual(fs.readFileSync(path.join(dir,kept[0])),bad);assert.ok(seen);
});
test('the damaged file is no trouble while the browser store is healthy',t=>{
 const dir=folder(t),{seen}=play(dir,1,3);fs.writeFileSync(path.join(dir,'progress.json'),'xx');
 const s=open(dir);assert.equal(s.begin({seen,data:progress(3)}).restore,null);assert.equal(s.status().notice,null);
 assert.equal(s.save({seen,seq:seen+1,data:progress(3)}).ok,true);assert.equal(matches(refill(dir).restore),3);
});
test('every copy damaged: a fresh start with a clear reason, and not one damaged file is thrown away',t=>{
 const dir=folder(t);play(dir,1,20,{every:86400000*3});const names=['progress.json',...Array.from({length:COPIES},(_,i)=>'progress.json.'+(i+1))];
 assert.deepEqual(fs.readdirSync(dir).sort(),[...names].sort());names.forEach((f,i)=>fs.writeFileSync(path.join(dir,f),'broken '+i));
 const s=open(dir),r=s.begin({seen:0,data:{}});assert.equal(r.restore,null);assert.equal(s.status().notice,'damaged');
 let seen=0;for(let n=1;n<=4;n++)seen=s.save({seen,seq:seen+1,data:progress(n)}).seq;
 assert.equal(matches(refill(dir).restore),4);const now=look(dir);for(let i=0;i<names.length;i++)assert.ok(Object.values(now).includes('broken '+i),names[i]);
});
test('an empty store can never replace a save with progress',t=>{
 const dir=folder(t),{seen}=play(dir,1,5),before=look(dir);
 for(const data of [{},{'ck-name':'x'},progress(0)])for(const at of [0,seen,seen+50]){const r=open(dir).save({seen:at,seq:at+1,data});assert.equal(r.ok,false);assert.equal(r.why,'empty');}
 assert.deepEqual(look(dir),before);
});
test('a smaller save is allowed, but the bigger one is put aside first and outlives the rest',t=>{
 const dir=folder(t),{s,seen}=play(dir,1,8);let at=s.save({seen,seq:seen+1,data:progress(2)}).seq;
 const best=()=>Math.max(0,...fs.readdirSync(dir).filter(f=>f.startsWith('progress.kept-')).map(f=>matches(JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')).data)));
 assert.equal(best(),8);let time=Date.UTC(2027,0,1);const later=open(dir,{now:()=>time+=1000});
 for(let i=0;i<12;i++)at=later.save({seen:at,seq:at+1,data:progress(i%2?1:2)}).seq;
 assert.equal(best(),8);assert.ok(fs.readdirSync(dir).filter(f=>f.startsWith('progress.kept-')).length<=6);
});
test('a second copy of the game that never saw the newest save cannot bury it',t=>{
 const dir=folder(t),{seen}=play(dir,1,3),late=open(dir),r=play(dir,4,9);
 assert.ok(r.seen>seen);const got=late.save({seen,seq:seen+1,data:progress(4)});assert.equal(got.ok,true);assert.ok(got.seq>r.seen);
 // Even when it has gone further on its own.
 const far=late.save({seen,seq:seen+1,data:progress(20)});assert.equal(far.ok,true);
 const all=Object.entries(look(dir)).map(([f,v])=>[f,matches(JSON.parse(v).data)]);assert.ok(all.some(([f,n])=>n===4&&f.startsWith('progress.kept-')),JSON.stringify(all));assert.ok(all.some(([f,n])=>n===9&&f.startsWith('progress.kept-')),JSON.stringify(all));
});
test('an older version leaves a newer kind of save exactly as it found it',t=>{
 const dir=folder(t);fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'progress.json');play(dir,1,2);fs.writeFileSync(file,JSON.stringify({format:2,shiny:true,seq:40,data:{new:'shape'}}));const before=look(dir);
 const s=open(dir);assert.equal(s.begin({seen:0,data:{}}).restore,null);assert.equal(s.status().notice,'newer');
 for(const data of [{},progress(1),progress(50)]){assert.equal(s.save({seen:0,seq:1,data}).why,'newer');assert.equal(open(dir).save({seen:90,seq:91,data}).why,'newer');}
 assert.deepEqual(look(dir),before);
});
test('changing version, up or down, keeps the last save of the other one',t=>{
 const dir=folder(t),{seen}=play(dir,1,5,{game:'150'}),r=open(dir,{game:'149'}).save({seen,seq:seen+1,data:progress(6)});assert.equal(r.ok,true);
 const kept=fs.readdirSync(dir).filter(f=>f.startsWith('progress.kept-'));assert.equal(kept.length,1);const row=JSON.parse(fs.readFileSync(path.join(dir,kept[0]),'utf8'));assert.equal(row.game,'150');assert.equal(matches(row.data),5);
});
test('a flurry of saves cannot push out every copy from earlier',t=>{
 const dir=folder(t),day=play(dir,1,40,{every:6*3600000,start:Date.UTC(2026,11,1)});
 play(dir,41,90,{every:1000,start:Date.UTC(2026,11,11)});assert.ok(day.seen);
 const n=i=>matches(JSON.parse(fs.readFileSync(path.join(dir,'progress.json.'+i),'utf8')).data);
 assert.equal(n(1),89,'the save just before the newest is always there');assert.ok(n(4)<=40&&n(5)<=40,[1,2,3,4,5].map(n).join(' '));
 for(let i=2;i<=5;i++)assert.ok(n(i)<n(i-1));
});

// Stand-in disks. Each mutating call can fail, or be the last thing the program ever does.
function disk(plan){
 let step=0,dead=false;const does=new Set(['openSync','writeFileSync','fsyncSync','closeSync','renameSync','unlinkSync','mkdirSync']);
 return new Proxy(fs,{get(f,k){
  if(!does.has(k))return typeof f[k]==='function'?(...a)=>{if(dead)throw Object.assign(Error('killed'),{code:'KILLED'});return f[k](...a)}:f[k];
  return (...a)=>{
   if(dead){if(k==='closeSync')return f.closeSync(...a);throw Object.assign(Error('killed'),{code:'KILLED'});}
   const act=plan(++step,k,a);
   if(act==='die'){dead=true;if(k==='writeFileSync')f.writeFileSync(a[0],String(a[1]).slice(0,40));if(k==='closeSync')f.closeSync(...a);throw Object.assign(Error('killed'),{code:'KILLED'});}
   if(act==='die after'){const r=f[k](...a);dead=true;throw Object.assign(Error('killed'),{code:'KILLED'});}
   if(act){if(k==='writeFileSync')f.writeFileSync(a[0],String(a[1]).slice(0,40));throw Object.assign(Error(act),{code:act});}
   return f[k](...a);
  };
 }});
}
test('killed at every single step of a save: the old one or the new one is always there, never less',t=>{
 let points=0,newer=0;
 for(const how of ['die','die after'])for(const broken of [false,true])for(let at=1;at<60;at++){
  const dir=folder(t),{seen}=play(dir,1,9,{every:86400000*2});if(broken)fs.writeFileSync(path.join(dir,'progress.json'),'xx');
  let reached=false;const s=open(dir,{fs:disk(n=>n===at?(reached=true,how):null),now:()=>Date.UTC(2027,1,1)}),r=s.save({seen,seq:seen+1,data:progress(10)});
  if(!reached)break;points++;
  const back=matches(refill(dir).restore);assert.ok(back===10||back===(broken?8:9),`${how} at step ${at}: ${back}`);if(r.ok)assert.equal(back,10);if(back===10)newer++;
  const next=open(dir).save({seen:seen+1,seq:seen+2,data:progress(11)});assert.equal(next.ok,true,next.why);assert.equal(matches(refill(dir).restore),11);
 }
 assert.ok(points>40&&newer>10,points+' '+newer);
});
test('a full disk loses nothing, says so, and catches up when there is room',t=>{
 const dir=folder(t),{seen}=play(dir,1,7),before=look(dir),said=[];
 const s=open(dir,{fs:disk((n,k)=>k==='writeFileSync'?'ENOSPC':null),log:(w,e)=>said.push(String(e))});
 for(let i=0;i<20;i++){const r=s.save({seen,seq:seen+1,data:progress(8)});assert.equal(r.ok,false);assert.equal(r.why,'ENOSPC');}
 assert.equal(s.status().notice,'stuck');assert.equal(said.length,1,'said once, not twenty times');assert.deepEqual(look(dir),before);
 assert.equal(open(dir).save({seen,seq:seen+1,data:progress(8)}).ok,true);assert.equal(matches(refill(dir).restore),8);
});
test('room for the new save but not for the copy: the new save still goes in',t=>{
 const dir=folder(t),{seen}=play(dir,1,7);let writes=0;
 const s=open(dir,{fs:disk((n,k)=>k==='writeFileSync'&&++writes>1?'ENOSPC':null)});assert.equal(s.save({seen,seq:seen+1,data:progress(8)}).ok,true);
 assert.equal(matches(refill(dir).restore),8);assert.equal(matches(JSON.parse(fs.readFileSync(path.join(dir,'progress.json.1'),'utf8')).data),6);
});
test('a disk that says yes and keeps rubbish is caught before the good save is touched',t=>{
 const dir=folder(t),{seen}=play(dir,1,7),liar=new Proxy(fs,{get:(f,k)=>k==='writeFileSync'?(fd,text)=>f.writeFileSync(fd,Buffer.alloc(text.length)):f[k]});
 assert.equal(open(dir,{fs:liar}).save({seen,seq:seen+1,data:progress(8)}).ok,false);assert.equal(matches(refill(dir).restore),7);
});
test('a file that is held open for a moment is waited for, and one held for good is reported',t=>{
 const dir=folder(t),{seen}=play(dir,1,7);let n=0;
 assert.equal(open(dir,{tries:8,fs:disk((_,k,a)=>k==='renameSync'&&a[1].endsWith('progress.json')&&++n<5?'EPERM':null)}).save({seen,seq:seen+1,data:progress(8)}).ok,true);assert.equal(n,5);
 const s=open(dir,{fs:disk((_,k,a)=>k==='renameSync'&&a[1].endsWith('progress.json')?'EPERM':null)}),before=look(dir)['progress.json'];
 for(let i=0;i<8;i++)assert.equal(s.save({seen:seen+1,seq:seen+2,data:progress(9)}).ok,false);
 assert.equal(look(dir)['progress.json'],before);assert.equal(s.status().notice,'stuck');assert.equal(matches(refill(dir).restore),9,'the finished new file is used next time');
});
// Slow process startup is not a save attempt. Require a positive signal from
// the real child before testing its lock or interrupting a write.
function firstLine(child){
 return new Promise((resolve,reject)=>{
  let data='';
  const done=error=>{
   clearTimeout(timer);child.stdout.off('data',read);child.off('close',closed);child.off('error',done);
   if(error)reject(error);else resolve(data.split('\n')[0].trim());
  };
  const read=chunk=>{data+=chunk;if(data.includes('\n'))done();};
  const closed=code=>done(Error('Helper stopped before confirming readiness, exit '+code));
  const timer=setTimeout(()=>done(Error('No ready signal from the test helper after 90 seconds')),90000);
  child.stdout.on('data',read);child.once('close',closed);child.once('error',done);
 });
}
test('a real folder nobody may write to, and a real file locked by another program',{skip:process.platform!=='win32'},async t=>{
 const dir=folder(t),{seen}=play(dir,1,7),who=os.userInfo().username,acl=(...a)=>execFileSync('icacls',[dir,...a],{stdio:'ignore'});
 acl('/deny',who+':(OI)(CI)(WD,AD,DE,DC)');
 try{const s=open(dir),before=look(dir);assert.equal(s.begin({seen,data:progress(7)}).restore,null);const r=s.save({seen,seq:seen+1,data:progress(8)});assert.equal(r.ok,false);assert.equal(s.status().notice,'stuck');assert.deepEqual(look(dir),before);assert.equal(matches(refill(dir).restore),7,'it can still be read');}
 finally{acl('/remove:d',who);}
 const file=path.join(dir,'progress.json'),held=spawn('powershell',['-NoProfile','-NonInteractive','-Command',
  '$ErrorActionPreference="Stop";$f=[IO.File]::Open($env:CK_LOCK_FILE,"Open","Read","None");try{[Console]::WriteLine("locked");Start-Sleep -Seconds 60}finally{$f.Dispose()}'],
  {env:{...process.env,CK_LOCK_FILE:file},stdio:['ignore','pipe','ignore'],windowsHide:true});
 const gone=new Promise(resolve=>held.once('close',resolve));
 try{
  assert.equal(await firstLine(held),'locked');
  const s=open(dir),r=s.save({seen,seq:seen+1,data:progress(8)});assert.equal(r.ok,false);assert.equal(s.status().notice,'stuck');
  const lost=open(dir),b=lost.begin({seen:0,data:{}});assert.equal(matches(b.restore),6);assert.equal(lost.status().notice,'older');
 }finally{held.kill();await gone;}
 for(let i=0;i<100;i++)try{fs.closeSync(fs.openSync(file,'r+'));break;}catch{Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,100);}
 // It was only locked. The save that could not be seen is still not buried.
 assert.equal(open(dir).save({seen:seen-1,seq:seen,data:progress(6,{'ck-name':'New'})}).ok,true);
 assert.ok(Object.values(look(dir)).some(v=>matches(JSON.parse(v).data)===7));
});
test('a save marked read-only by hand is still replaced, or reported, and never lost',{skip:process.platform!=='win32'},t=>{
 const dir=folder(t),{seen}=play(dir,1,7),file=path.join(dir,'progress.json');fs.chmodSync(file,0o444);
 const s=open(dir),r=s.save({seen,seq:seen+1,data:progress(8)});if(!r.ok)assert.equal(s.status().notice,'stuck');
 assert.equal(matches(refill(dir).restore),8,'finished .new or the real thing');for(const f of fs.readdirSync(dir))fs.chmodSync(path.join(dir,f),0o666);
});
test('a clean slate leaves nothing, and nothing comes back',t=>{
 const dir=folder(t),{seen}=play(dir,1,20,{every:86400000});open(dir).save({seen,seq:seen+1,data:progress(2)});fs.writeFileSync(path.join(dir,'progress.json.2'),'xx');fs.writeFileSync(path.join(dir,'progress.json.new'),'yy');
 const s=open(dir);assert.equal(s.wipe(),true);assert.deepEqual(fs.readdirSync(dir),[]);assert.deepEqual(s.begin({seen:0,data:{}}),{restore:null,seq:0});assert.equal(s.status().notice,null);
 assert.equal(s.save({seen:0,seq:1,data:{}}).same,true);assert.deepEqual(fs.readdirSync(dir),[]);assert.equal(s.save({seen:0,seq:1,data:progress(1)}).ok,true);assert.equal(matches(refill(dir).restore),1);
});
test('how far the player has come only counts things that go up',()=>{
 assert.equal(worth({}),0);assert.equal(worth({'ck-name':'x','ck-progress':'not json'}),0);
 const more=(k,v)=>assert.ok(worth({...progress(3),[k]:JSON.stringify(v)})>worth(progress(3)),k);
 more('ck-finds-1',{v:1,got:{'went-floor':{n:1,by:''}}});more('ck-finds-1',{v:1,got:{},hens:12});more('ck-oven-records-2',{v:1,hightea:{best:[{wave:0},{wave:4}]}});more('ck-cookbook-1',{v:1,used:{slick:1},made:{}});more('ck-cookbook-1',{v:1,used:{},made:{brulee:1}});
 more('ck-collection',{completed:2,owned:['a']});more('ck-campaign-v1',{results:{banquet:{spoons:[true,false,false]}}});more('ck-ledger-1',{rounds:4});more('ck.front.honours.1',{xp:75,games:1});more('ck-oven-records-1',{watches:1});more('ck-oven-records-1',{hot:[{wave:0},{wave:6}]});more('ck-played',3);
 assert.deepEqual(pick({'ck-a':5,'other':'x','ck-b':'y'}),{'ck-b':'y'});
});
// A real process, saving as fast as it can, ended by Windows without warning.
test('a real program killed in the middle of saving, again and again, never loses what it had saved',async t=>{
 const dir=folder(t);fs.mkdirSync(dir,{recursive:true});
 const code=`const {store}=require(${JSON.stringify(path.join(__dirname,'..','desktop','savefile.cjs'))}),fs=require('fs');const s=store(process.argv[1],{game:'149'});
  const b=s.begin({seen:0,data:{}});let seen=b.seq,n=b.restore?JSON.parse(b.restore['ck-progress']).matches:0;
  for(;;){n++;const r=s.save({seen,seq:seen+1,data:{'ck-name':'x'.repeat(n%7*4000),'ck-progress':JSON.stringify({matches:n,earned:n*5,wins:0,unlocked:[]})}});if(!r.ok)throw Error(r.why);seen=r.seq;fs.writeSync(1,n+'\\n');}`;
 let said=0,kills=0,mid=0;
 for(let i=0;i<40;i++){
  const child=spawn(process.execPath,['-e',code,dir],{stdio:['ignore','pipe','pipe'],windowsHide:true});let out='',bad='';child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>bad+=d);
  const gone=new Promise(r=>child.once('close',r));
  try{
   const confirmed=Number(await firstLine(child));
   assert.ok(Number.isSafeInteger(confirmed)&&confirmed>said,'expected a confirmed new save before interrupting');
   await new Promise(r=>setTimeout(r,Math.random()*60));
  }finally{child.kill('SIGKILL');await gone;}
  kills++;assert.equal(bad,'');
  const rows=out.split('\n').filter(Boolean).map(Number);said=Math.max(said,rows.at(-1)||0);
  if(fs.existsSync(path.join(dir,'progress.json.new'))||fs.existsSync(path.join(dir,'progress.json.spare')))mid++;
  const back=matches(refill(dir).restore);assert.ok(back>=said,`kill ${i}: said ${said}, found ${back}`);assert.ok(back<=said+1);said=back;
 }
 t.diagnostic(`${kills} kills, ${said} saves, ${mid} of the kills left a half-finished step behind`);assert.ok(mid>0,'no kill landed inside a save, so this run proves nothing');
});
test('somebody who only ever plays Horde is looked after like everybody else',t=>{
 const dir=folder(t),horde=w=>({'ck-oven-records-1':JSON.stringify({v:1,best:[{wave:w,foes:9}],watches:1,nights:0})});
 assert.equal(open(dir).save({seen:0,seq:1,data:horde(7)}).ok,true);assert.equal(open(dir).save({seen:1,seq:2,data:{'ck-name':'x'}}).why,'empty');assert.deepEqual(refill(dir).restore,horde(7));
 assert.deepEqual(open(dir).begin({seen:0,data:{'ck-name':'x'}}).restore,horde(7));
});
