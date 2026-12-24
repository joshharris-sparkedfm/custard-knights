'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'game','shell-options.js'),'utf8'),page=fs.readFileSync(path.join(root,'index.html'),'utf8');
// Just enough of a page: elements with ids, classes and children.
class El{
 constructor(tag){this.tag=tag;this.kids=[];this.attrs={};this.hear={};this.hidden=false;this.inert=false;this.style={};this.textContent=''}
 append(...k){for(const x of k){this.kids.push(x);if(x instanceof El)x.parentElement=this}}
 remove(){this.parentElement.kids=this.parentElement.kids.filter(k=>k!==this);}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.hear[k]=f}
 focus(){El.doc.activeElement=this}
 all(){return [this,...this.kids.filter(k=>k instanceof El).flatMap(k=>k.all())]}
 querySelector(q){return this.all().find(e=>q[0]==='.'&&String(e.className).split(' ').includes(q.slice(1)))||null}
 get words(){return this.textContent+this.kids.map(k=>k instanceof El?k.words:k).join('')}
}
function app({info,shell=true}={}){
 const body=new El('body'),add=(id,cls,to=body)=>{const e=new El('div');e.id=id;e.className=cls;to.append(e);return e};
 const settings=add('settings','overlay');settings.hidden=true;const tuning=add('','tuning',settings),menu=add('menu','overlay'),first=add('firstLaunch','overlay');first.hidden=true;
 const doc=El.doc={body,hidden:false,activeElement:null,createElement:t=>new El(t),getElementById:id=>body.all().find(e=>e.id===id)||null,querySelectorAll:()=>body.all().filter(e=>e.attrs['aria-modal']==='true')};
 const calls=[],hear={},timers=[],watch=[],state={version:'149',fullscreen:false,crashes:0,save:{notice:null,savedAt:null},...info};
 const CKShell={info:async()=>structuredClone(state),fullscreen:async on=>{calls.push(['fullscreen',on]);return state.fullscreen=on},open:async w=>{calls.push(['open',w]);return true}};
 const ctx={document:doc,addEventListener:(k,f)=>hear[k]=f,setInterval:f=>timers.push(f),MutationObserver:class{constructor(f){watch.push(f)}observe(){}},Date,Math,String,Set,Object,isNaN};
 ctx.globalThis=ctx;if(shell)ctx.CKShell=CKShell;const before=body.words+body.all().length;vm.runInNewContext(source,ctx);
 return {ctx,doc,body,settings,tuning,menu,first,calls,hear,timers,state,before,id:doc.getElementById,wait:()=>new Promise(r=>setTimeout(r,5)),open(){settings.hidden=false;watch.forEach(f=>f())}};
}
test('the web page gets nothing at all',()=>{
 const a=app({shell:false});assert.equal(a.body.words+a.body.all().length,a.before);assert.deepEqual(Object.keys(a.hear),[]);assert.equal(a.timers.length,0);assert.equal(a.ctx.CKShellOptions,undefined);
});
test('index.html loads it straight after the music file, once',()=>{
 assert.equal(page.split('game/shell-options.js').length,2);assert.match(page,/<script src="audio\/stream\.js"><\/script>\r?\n<script src="game\/shell-options\.js"><\/script>/);
});
test('Settings gains a This PC part whose switch follows the window',async()=>{
 const a=app({info:{fullscreen:true}});assert.equal(a.tuning.kids.length,1);assert.equal(a.id('thisPC').tag,'section');a.open();await a.wait();
 const box=a.id('cFull');assert.equal(box.type,'checkbox');assert.equal(box.checked,true);
 box.checked=false;await box.hear.change();assert.deepEqual(a.calls,[['fullscreen',false]]);
 a.state.fullscreen=true;a.hear.resize();await a.wait();assert.equal(box.checked,true,'F11 is noticed too');
 await a.id('pcCrashes').onclick();await a.id('pcSaves').onclick();assert.deepEqual(a.calls.slice(1),[['open','crashes'],['open','saves']]);
});
test('everything in it is a plain button or tick box, so a pad already knows how to reach it',()=>{
 for(const e of app().id('thisPC').all())assert.ok(['section','h3','label','input','p','div','button'].includes(e.tag),e.tag);
});
for(const [notice,word] of Object.entries({older:/older save/i,damaged:/fresh start/,newer:/newer game/,locked:/busy/,stuck:/not being written/}))
test('a save that is '+notice+' says so on the menu, once, and Carry on puts everything back',async()=>{
 const a=app({info:{save:{notice,savedAt:new Date().toISOString()}}}),was=new El('button');a.doc.activeElement=was;a.hear.load();await a.wait();
 const box=a.id('saveNotice');assert.ok(box);assert.match(box.words,word);assert.doesNotMatch(box.words,/[\u2013\u2014]|undefined|null|NaN/);
 assert.equal(a.menu.inert,true);assert.equal(a.doc.activeElement.id,'saveNoticeDone');assert.equal(a.id('saveNoticeDone').attrs['data-back'],'');assert.equal(box.attrs['aria-modal'],'true');
 a.id('saveNoticeDone').onclick();assert.equal(a.id('saveNotice'),null);assert.equal(a.menu.inert,false);assert.equal(a.doc.activeElement,was);
 for(const f of a.timers)await f();assert.equal(a.id('saveNotice'),null);a.open();await a.wait();assert.match(a.id('pcSaved').textContent,word);
});
test('it waits for the menu: never in a match, never over another box, and it does show on a first launch',async()=>{
 const a=app({info:{save:{notice:'stuck',savedAt:null}}});a.menu.hidden=true;a.hear.load();await a.wait();assert.equal(a.id('saveNotice'),null);
 const other=new El('div');other.attrs['aria-modal']='true';a.body.append(other);a.first.hidden=false;for(const f of a.timers)await f();assert.equal(a.id('saveNotice'),null);
 other.hidden=true;for(const f of a.timers)await f();assert.ok(a.id('saveNotice'));assert.equal(a.first.inert,true);assert.equal(a.menu.inert,false);
});
test('a healthy save keeps quiet, and times read the way people say them',async()=>{
 const a=app({info:{save:{notice:null,savedAt:null}}});a.hear.load();await a.wait();assert.equal(a.id('saveNotice'),null);
 const {when,line}=a.ctx.CKShellOptions,now=new Date(2026,11,24,12);
 assert.equal(when(new Date(2026,11,24,9,5).toISOString(),now),'today at 09:05');assert.equal(when(new Date(2026,11,23,23,59).toISOString(),now),'yesterday at 23:59');
 for(const [d,w] of [[1,'1st'],[2,'2nd'],[3,'3rd'],[11,'11th'],[12,'12th'],[13,'13th'],[21,'21st'],[22,'22nd']])assert.equal(when(new Date(2026,10,d,8).toISOString(),now),w+' November at 08:00');
 assert.equal(when(new Date(2025,10,4,8).toISOString(),now),'4th November 2025 at 08:00');assert.equal(when('rubbish'),'');
 assert.match(line({notice:null,savedAt:null}),/will also be kept/);assert.match(line({notice:null,savedAt:new Date().toISOString()}),/last written today at/);
});
