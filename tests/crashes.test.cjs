'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {open,dumps,prune,KEEP}=require('../desktop/crashes.cjs'),{choose}=require('../desktop/save-folder.cjs');
const main=fs.readFileSync(path.join(__dirname,'..','desktop','main.cjs'),'utf8');
function place(t){const d=fs.mkdtempSync(path.join(os.tmpdir(),'ck-crashes-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return path.join(d,'crashes');}
function kit(t,extra={}){
 const folder=place(t),started=[],paths={};
 const app={setPath:(k,v)=>{paths[k]=v}},crashReporter={start:o=>started.push(o),...extra};
 return {folder,started,paths,open:(version='1')=>open({app,crashReporter,folder,version})};
}
const rows=folder=>fs.readFileSync(path.join(folder,'app-errors.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s));
const drop=(folder,name,minutes)=>{const at=path.join(folder,'reports');fs.mkdirSync(at,{recursive:true});const f=path.join(at,name+'.dmp');fs.writeFileSync(f,'dump');const when=new Date(Date.now()-minutes*60000);fs.utimesSync(f,when,when);return f;};

test('crash files are kept on this PC and never sent',t=>{
 const k=kit(t);k.open('149');
 assert.equal(k.paths.crashDumps,k.folder);assert.equal(k.started.length,1);
 assert.equal(k.started[0].uploadToServer,false);assert.ok(!('submitURL' in k.started[0]));
 assert.deepEqual(k.started[0].globalExtra,{version:'149'});
 const note=fs.readFileSync(path.join(k.folder,'READ ME.txt'),'utf8');assert.match(note,/None of this is sent to anyone/);assert.doesNotMatch(note,/[\u2013\u2014]/);
});
test('the newest ten crash files stay and the rest go',t=>{
 const k=kit(t);fs.mkdirSync(k.folder,{recursive:true});
 for(let i=1;i<=14;i++)drop(k.folder,'d'+String(i).padStart(2,'0'),i);
 fs.writeFileSync(path.join(k.folder,'reports','settings.dat'),'keep');
 const c=k.open();assert.equal(KEEP,10);assert.equal(c.count(),10);
 assert.deepEqual(dumps(k.folder).map(d=>path.basename(d.file,'.dmp')),['d01','d02','d03','d04','d05','d06','d07','d08','d09','d10']);
 assert.ok(fs.existsSync(path.join(k.folder,'reports','settings.dat')));
 assert.equal(prune(path.join(k.folder,'nowhere')),0);
});
test('faults in the main program are written down, and the list cannot grow for ever',t=>{
 const k=kit(t),c=k.open('149');c.log('uncaught',Error('custard in the works'));
 const [row]=rows(k.folder);assert.equal(row.version,'149');assert.equal(row.where,'uncaught');assert.match(row.error,/custard in the works[\s\S]*crashes\.test/);assert.ok(Date.parse(row.time));
 for(let i=0;i<120;i++)c.log('again','x'.repeat(9000)+i);
 const all=rows(k.folder);assert.equal(all.length,50);assert.ok(all.every(r=>r.error.length<=2000));
 for(let i=0;i<500;i++)c.log('flood',i);
 assert.ok(rows(k.folder).at(-1).error<200,'a fault that repeats every frame stops writing');
});
test('a run that never closed properly is noted next time, with its crash file if it left one',t=>{
 const k=kit(t),first=k.open('148');assert.equal(first.begin(),false);first.end();
 assert.equal(k.open('148').begin(),false,'a tidy close leaves nothing behind');
 const next=k.open('149');assert.equal(next.begin(),true);assert.match(rows(k.folder).at(-1).error,/\(148\) never closed properly\. It left no crash file/);
 drop(k.folder,'boom',-1);assert.equal(k.open('149').begin(),true);assert.match(rows(k.folder).at(-1).error,/Its crash file is boom\.dmp/);
});
test('a crash reporter that will not start is noted and does not stop the game',t=>{
 const k=kit(t,{start(){throw Error('no reporter')}});assert.doesNotThrow(()=>k.open());assert.match(rows(k.folder)[0].error,/no reporter/);
});
test('the main program starts the crash record before anything else can go wrong, and records its own faults',()=>{
 const at=text=>{const i=main.indexOf(text);assert.ok(i>0,text);return i;};
 assert.ok(at("require('./crashes.cjs').open(")<at('requestSingleInstanceLock'));
 assert.ok(at("app.setPath('userData'")<at("require('./crashes.cjs').open("),'the dumps follow the save folder');
 assert.match(main,/process\.on\('uncaughtException'/);assert.match(main,/process\.on\('unhandledRejection'/);
 assert.match(main,/directory:crashes\.folder/,'window faults go in the same folder');
});
test('--save-folder moves everything, and a slip in it never falls back to the real saves',()=>{
 const own=path.join('C:\\Users\\me\\AppData\\Roaming','Custard Knights');
 assert.equal(choose(['game.exe'],'C:\\Users\\me\\AppData\\Roaming'),own);
 assert.equal(choose(['game.exe','--save-folder=D:\\Games\\My Custard'],'C:\\x'),path.resolve('D:\\Games\\My Custard'));
 for(const bad of ['--save-folder','--save-folder=','--save-folder=here','--save-folder=..\\x','--save-folder=D:\\','--save-folders=D:\\x'])assert.throws(()=>choose(['game.exe',bad],'C:\\x'),/whole path/,bad);
});
