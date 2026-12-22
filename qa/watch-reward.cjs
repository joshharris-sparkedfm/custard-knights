'use strict';
// Inject storage failures inside the isolated review profile only.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
function fixture({resume=false,early=false}){
 const click=id=>document.getElementById(id).click();
 CK.toMenu();click('tQuick');click('quickHorde');
 if(resume)click('warmResume');
 CK.freeze(true);
 const g=CK.G(),s=g.horde;
 if(!resume&&!early){
  for(const wave of [2,6,11,15]){
   if(wave>6&&!s.picks[6])CKHorde.choose(s,0);
   if(wave>11&&!s.picks[11])CKHorde.choose(s,2);
   Object.assign(s,{wave:wave-1,phase:'attack',hens:[],pending:0,boss:null,wood:14,
    kills:12*wave,builds:Math.min(wave,9),repairs:wave});
   for(const p of g.ents){p.score=3*wave;p.work=wave;}
   CK.adv(1);
  }
 }
 if(s.wave!==(early?1:15)||(!early&&CKWatch.read([])?.id!==g.roundId))throw Error('fixture break');
 return g.roundId;
}
function finish({fail,loss}){
 const g=CK.G(),s=g.horde;
 const proto=Storage.prototype,save=proto.setItem,drop=proto.removeItem;
 window.traceWrites=[];
 proto.setItem=function(k,v){
  if(k===fail){window.traceWrites.push('failed '+k);throw new DOMException('Test full','QuotaExceededError');}
  if(['ck-collection','ck-progress'].includes(k))window.traceWrites.push(k);
  return save.call(this,k,v);
 };
 proto.removeItem=function(k){
  if(k==='ck-oven-watch-1'){
   window.traceWrites.push('remove');
   if(fail==='cleanup')throw new DOMException('Test cleanup','SecurityError');
  }
  return drop.call(this,k);
 };
 window.restoreWrites=()=>{proto.setItem=save;proto.removeItem=drop;};
 if(loss)s.oven.hp=0;
 else Object.assign(s,{phase:'attack',pending:0,hens:[],boss:null});
 CK.adv(1);
 if(!g.over)throw Error('unfinished');
 return CKHorde.earnings(s);
}
function inspect(id){
 const p=JSON.parse(localStorage.getItem('ck-progress')||'{}'),c=JSON.parse(localStorage.getItem('ck-collection')||'{}');
 const q=k=>document.getElementById(k);
 return {earned:p.earned||0,played:p.matches||0,paid:p.receipts?.filter(r=>r===id).length||0,
  completed:c.completed||0,count:c.receipts?.filter(r=>r===id).length||0,
  raw:CKWatch.read([])?.state.wave||0,resume:CKWatch.read(p.receipts||[])?.state.wave||0,
  announced:!q('end').hidden&&!q('endReward').hidden,retry:q('againBtn').textContent==='Retry save',
  focus:document.activeElement.id,writes:window.traceWrites||[]};
}
module.exports=async({OUT,run,send,errors,snap,sleep})=>{
 const rows=[],play=(fn,arg)=>run('('+fn+')('+JSON.stringify(arg)+')');
 const click=id=>run('document.getElementById('+JSON.stringify(id)+').click();0');
 const reload=async()=>{await send('Page.reload',{ignoreCache:true});await sleep(1250);};
 const record=process.argv.includes('--record-only');
 for(const test of [{fail:'ck-progress'},{fail:'ck-collection',loss:true},{fail:'ck-progress',reload:true},{fail:'ck-progress',loss:true,menu:true},{fail:'ck-progress',early:true,loss:true},{fail:'cleanup'}]){
  const id=await play(fixture,test),start=await play(inspect,id),coins=await play(finish,test);
  await sleep(250);
  const before=await play(inspect,id),row={test,start,before,coins};rows.push(row);
  console.log('failure',test.fail,JSON.stringify(before));
  if(rows.length===1){await snap('blocked');if(record){await run('restoreWrites();0');break;}}
  if(test.fail!=='cleanup'){
   const message=await run("document.getElementById('watchSaveNotice').textContent");
   assert.ok(message.includes(test.early?'Leaving now loses this result':'Last save is before wave 15'));
   assert.equal(before.paid,0);assert.equal(before.resume,test.early?0:15);
   assert.ok(!before.announced&&before.retry&&before.focus==='againBtn');
   if(rows.length===1)for(const [width,height] of [[640,360],[390,844],[1280,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(200);
    const visible=await run(`(()=>{
     const n=document.getElementById('watchSaveNotice'),b=document.getElementById('againBtn');
     const r=n.getBoundingClientRect(),a=b.getBoundingClientRect();
     return !n.hidden&&n.textContent.includes('wave 15')&&r.bottom<=a.top&&r.top>=0&&a.bottom<=innerHeight&&a.left>=0&&a.right<=innerWidth;
    })()`);
    await snap('retry-'+width);
    assert.ok(visible,'Notice or action clipped at '+width);
   }
   await click('againBtn');assert.equal((await play(inspect,id)).paid,0);
   await run('restoreWrites();0');
   if(test.reload||test.menu){
    if(test.reload)await reload();
    else await click('menuBtn');
    assert.equal(await play(fixture,{resume:true}),id);
    assert.equal(await play(finish,{loss:test.loss}),coins);
    await run('restoreWrites();0');
   }else await click('againBtn');
  }else await run('restoreWrites();0');
  await sleep(250);
  const after=row.after=await play(inspect,id);
  assert.equal(after.raw,test.fail==='cleanup'?15:0);assert.equal(after.resume,0);
  assert.ok(after.announced&&!after.retry);
  if(rows.length===1)await snap('saved');
  await reload();
  const saved=row.saved=await play(inspect,id);
  assert.deepEqual([saved.played,saved.earned,saved.completed,saved.paid,saved.count,saved.resume],
   [start.played+1,start.earned+coins,start.completed+1,1,1,0]);
 }
 fs.writeFileSync(path.join(OUT,'reward.json'),JSON.stringify(rows,null,2));
 assert.deepEqual(errors,[]);
 console.log('results',rows.length,'exceptions',errors.length);
};
