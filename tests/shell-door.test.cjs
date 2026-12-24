'use strict';
// The page side, the program side and the save file together, with a stand-in for Electron between them.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {store}=require('../desktop/savefile.cjs'),platform=require('../desktop/platform.cjs').open({resources:__dirname}),bridge=require('../desktop/bridge.cjs'),desk=path.join(__dirname,'..','desktop');
const source=fs.readFileSync(path.join(desk,'preload.cjs'),'utf8'),HOME='custard://game/index.html';
const won=n=>JSON.stringify({matches:n,earned:n*5,wins:0,unlocked:[]});
class Shelf{constructor(o={}){this.m=new Map(Object.entries(o))}get length(){return this.m.size}key(i){return [...this.m.keys()][i]??null}getItem(k){return this.m.get(k)??null}setItem(k,v){if(this.full)throw Error('quota');this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}clear(){this.m.clear()}}
function program(t,{dir=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ck-door-')),'saves'),game='149'}={}){
 t.after(()=>fs.rmSync(path.dirname(dir),{recursive:true,force:true}));
 const on={},handle={},opened=[],mainFrame={url:HOME},flushed=[],sender={mainFrame,session:{flushStorageData(){flushed.push(1)}}},win={webContents:sender,full:false,isDestroyed:()=>false,isFullScreen(){return this.full}};
 const saves=store(dir,{game}),crashes={folder:path.join(dir,'..','crashes'),count:()=>3,log(){}};
 bridge.attach({ipcMain:{on:(k,f)=>on[k]=f,handle:(k,f)=>handle[k]=f},win,shell:{openPath:async f=>{opened.push(f);return ''}},saves,crashes,place:{choose(on){win.full=on;return on},keep(){flushed.push('place')}},platform,version:game});
 const event={sender,senderFrame:mainFrame};
 return {dir,saves,win,flushed,on,handle,event,opened,crashes,row:()=>{try{return JSON.parse(fs.readFileSync(path.join(dir,'progress.json'),'utf8'))}catch{return null}},
  page(shelf,url=HOME){
   const hear={},timers=[],u=new URL(url);let shell;mainFrame.url=url;
   const ipcRenderer={sendSync:(k,a)=>{const e={...event,returnValue:undefined};on[k](e,structuredClone(a));assert.notEqual(e.returnValue,undefined,k+' must always answer');return structuredClone(e.returnValue)},invoke:async(k,a)=>structuredClone(await handle[k](event,structuredClone(a)))};
   vm.runInNewContext(source,{require:n=>{assert.equal(n,'electron');return {contextBridge:{exposeInMainWorld:(n,o)=>{assert.equal(n,'CKShell');shell=o}},ipcRenderer}},localStorage:shelf,location:{protocol:u.protocol,host:u.host},
    addEventListener:(k,f)=>hear[k]=f,document:{addEventListener(){}},setInterval:f=>timers.push(f),Object,JSON,Promise});
   return {shell,shelf,leave:()=>hear.beforeunload(),tick:async()=>{for(const f of timers)await f()},timers};
  }};
}
test('progress is copied out by itself, once for each change, and settings are not',async t=>{
 const p=program(t),a=p.page(new Shelf());await a.tick();assert.equal(p.row(),null,'nothing to keep yet');
 a.shelf.setItem('ck-progress',won(1));a.shelf.setItem('ck-settings','{"music":1}');await a.tick();
 assert.deepEqual(p.row().data,{'ck-progress':won(1)});const first=p.row().savedAt+p.row().seq;
 a.shelf.setItem('ck-settings','{"music":0}');await a.tick();await a.tick();assert.equal(p.row().savedAt+p.row().seq,first);
 a.shelf.setItem('ck-progress',won(2));a.leave();assert.equal(p.row().data['ck-progress'],won(2),'the last moment is saved on the way out');
 assert.equal(Number(a.shelf.getItem('ck.shell.seq')),p.row().seq);
});
test('the browser store is deleted: everything is back before the game looks',async t=>{
 const p=program(t),a=p.page(new Shelf());a.shelf.setItem('ck-progress',won(7));a.shelf.setItem('ck-name','Bln');a.shelf.setItem('ck.front.honours.1','{"xp":80}');a.leave();
 const b=p.page(new Shelf());assert.equal(b.shelf.getItem('ck-progress'),won(7));assert.equal(b.shelf.getItem('ck-name'),'Bln');assert.equal(b.shelf.getItem('ck.front.honours.1'),'{"xp":80}');
 const seq=p.row().seq;await b.tick();assert.equal(p.row().seq,seq,'filling the store is not a change');
});
test('the program dies before the browser store reaches the disk: the file brings it forward',async t=>{
 const p=program(t),a=p.page(new Shelf({'ck-progress':won(3)}));await a.tick();const disk=new Map(a.shelf.m);
 a.shelf.setItem('ck-progress',won(4));a.shelf.setItem('ck-ledger-1','{"rounds":4}');await a.tick();
 const old=new Shelf();old.m=disk;const b=p.page(old);assert.equal(b.shelf.getItem('ck-progress'),won(4));assert.equal(b.shelf.getItem('ck-ledger-1'),'{"rounds":4}');
});
test('the program dies before the file is written: the browser store is newer and is left alone',async t=>{
 const p=program(t),a=p.page(new Shelf({'ck-progress':won(3)}));await a.tick();a.shelf.setItem('ck-progress',won(4));
 const b=p.page(a.shelf);assert.equal(b.shelf.getItem('ck-progress'),won(4));await b.tick();assert.equal(p.row().data['ck-progress'],won(4));
});
test('a store that fills up half way through leaves the file alone for that whole visit',async t=>{
 const p=program(t),a=p.page(new Shelf());a.shelf.setItem('ck-progress',won(9));a.leave();const before=JSON.stringify(p.row());
 const small=new Shelf();let n=0;small.setItem=function(k,v){if(++n>1)throw Error('quota');this.m.set(k,v)};a.shelf.setItem('ck-zz','1');a.leave();const full=JSON.stringify(p.row());assert.notEqual(full,before);
 const b=p.page(small);b.shelf.m.set('ck-name','half');await b.tick();b.leave();assert.equal(JSON.stringify(p.row()),full);
});
test('a save that fails is tried again, slowly, and the page is never held up by it',async t=>{
 const p=program(t);let calls=0,ok=false;const real=p.saves.save;p.saves.save=a=>{calls++;return ok?real(a):{ok:false,why:'ENOSPC'}};
 const a=p.page(new Shelf());a.shelf.setItem('ck-progress',won(1));for(let i=0;i<60;i++)await a.tick();assert.ok(calls>=3&&calls<=6,String(calls));
 ok=true;for(let i=0;i<61;i++)await a.tick();assert.equal(p.row().data['ck-progress'],won(1));
});
test('Wipe the slate: every copy is gone when the call returns, and nothing writes it back',async t=>{
 const p=program(t),a=p.page(new Shelf());for(let n=1;n<5;n++){a.shelf.setItem('ck-progress',won(n));await a.tick();}
 a.shelf.setItem('ck-progress',won(5));assert.equal(a.shell.wipe(),true);assert.deepEqual(fs.readdirSync(p.dir),[]);
 await a.tick();a.leave();assert.deepEqual(fs.readdirSync(p.dir),[],'not even with the store still full');
 a.shelf.clear();a.leave();const b=p.page(a.shelf);await b.tick();assert.equal(b.shelf.length,0);assert.deepEqual(fs.readdirSync(p.dir),[]);
 b.shelf.setItem('ck-progress',won(1));await b.tick();assert.equal(p.row().data['ck-progress'],won(1));
});
test('leaving by any road keeps the window place and pushes the browser store to the disk, even with nothing new to save',t=>{
 const p=program(t),a=p.page(new Shelf());a.leave();assert.deepEqual(p.flushed,['place',1]);
});
test('only the game’s own page is answered, and a refused page neither freezes nor saves',async t=>{
 const p=program(t),a=p.page(new Shelf());a.shelf.setItem('ck-progress',won(2));a.leave();
 for(const event of [{...p.event,sender:{}},{...p.event,senderFrame:{url:HOME}},{...p.event,senderFrame:null}])for(const k of ['ck:begin','ck:save-now','ck:wipe']){const e={...event};p.on[k](e,{});assert.equal(e.returnValue,null,k);}
 for(const url of ['https://example.com/','custard://other/index.html','about:blank']){const s=new Shelf(),b=p.page(s,url);assert.equal(b.timers.length,0,url);assert.equal(b.shell.save(),false);}
 assert.equal(p.row().data['ck-progress'],won(2));
});
test('the page gets six small calls and no way round them',async t=>{
 const p=program(t),{shell}=p.page(new Shelf());assert.deepEqual(Object.keys(shell).sort(),['fullscreen','info','open','save','unlock','wipe']);
 const info=await shell.info();assert.equal(info.version,'149');assert.equal(info.crashes,3);assert.equal(info.save.notice,null);assert.ok(!JSON.stringify(info).includes(p.dir.replaceAll('\\','\\\\')),'no folder names reach the page');
 assert.equal(await shell.fullscreen('yes'),true);assert.equal(await shell.fullscreen(0),false);
 assert.equal(await shell.open('saves'),true);assert.equal(await shell.open('C:\\Windows'),true);assert.deepEqual(p.opened,[p.saves.dir,p.crashes.folder]);
 for(const id of ['FIRST_FEAST','../x',{},'a'.repeat(99)])assert.equal(await shell.unlock(id),false);
 const main=fs.readFileSync(path.join(desk,'main.cjs'),'utf8');assert.match(main,/preload:path\.join\(__dirname,'preload\.cjs'\),contextIsolation:true,nodeIntegration:false,sandbox:true/);
});
test('a slate wiped a bit at a time is never written back half done',async t=>{
 const p=program(t),a=p.page(new Shelf());for(const k of ['ck-progress','ck-ledger-1'])a.shelf.setItem(k,won(9));a.shelf.setItem('ck-name','Bln');await a.tick();
 a.shell.wipe();for(const k of ['ck-ledger-1','ck-name','ck-progress']){a.shelf.removeItem(k);await a.tick();assert.deepEqual(fs.readdirSync(p.dir),[],k);}
 a.leave();const b=p.page(a.shelf);assert.equal(b.shelf.getItem('ck-progress'),null);
 b.shelf.setItem('ck-progress',won(1));await b.tick();assert.equal(p.row().data['ck-progress'],won(1),'and saving carries on afterwards');
});
test('a wipe that never empties the store does not switch saving off for good',async t=>{
 const p=program(t),a=p.page(new Shelf());a.shelf.setItem('ck-progress',won(3));await a.tick();a.shell.wipe();
 for(let i=0;i<20;i++){a.shelf.setItem('ck-progress',won(4+i));await a.tick();}
 assert.ok(p.row(),'later progress is saved again');assert.equal(p.row().data['ck-progress'],won(23));
});
