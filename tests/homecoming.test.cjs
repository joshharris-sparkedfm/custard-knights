const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../game/campaign.js'),B=require('../game/bakery-opening.js');
const save=(complete=true)=>C.normalize({results:Object.fromEntries(C.nodes.filter(n=>complete||n.id!=='rind').map(n=>[n.id,{spoons:[true,false,false],attempts:2,best:40,assisted:false}])),receipts:['old'],checkpoint:complete?null:{id:'rind',phase:3}});
const api={makeKnight:o=>({r:22,dead:false,falling:0,fx:{},vx:0,vy:0,...o}),redraw(){}};
const arena=id=>({roundId:id,ents:[api.makeKnight({id:0,human:1})],flows:new Map()});
const storage=raw=>({data:JSON.stringify(raw),writes:0,getItem(){return this.data;},setItem(k,v){this.data=v;this.writes++;}});
function integration(raw=save(false),films=false){
 let handoff,diversion;
 let hooks,current,hook,unlocks=['original-unlock'],boots=0;const trace=[],presented=[],maps=[],s=storage(raw);
 const root={CKCampaign:C,CKCampaignUI:{mount(o){hooks=o;return {...(films?{handoff:done=>handoff=done,diversion:done=>diversion=done}:{}),close(){},refresh(){},brief(){},disruption(){},homecomingHook(done,hasResult,vow,invited){hook={done,hasResult,vow,invited};},ended(r,rewards){presented.push({r,rewards});},open(id){hooks.onOpen();maps.push(id);}};}}};
 const engine={...api,boot(){current=arena('round-'+(++boots));trace.push(['boot',current.roundId]);unlocks=[];return current;},play(){},sceneStarted(){current.over=true;},finished(r){trace.push(['finished',r.roundId,current.roundId]);unlocks=['original-unlock'];return unlocks;}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../game/campaign-integration.js'),'utf8'),{globalThis:root});
 const a=root.CKCampaignIntegration.connect(engine,{storage:s,onReward:r=>trace.push(['reward',r.roundId,current.roundId]),onProductEvent:(name,fields)=>trace.push([name,fields.roundId,current.roundId])});
 return {a,get handoff(){return handoff;},get diversion(){return diversion;},trace,presented,maps,s,get hooks(){return hooks;},get hook(){return hook;},get current(){return current;},get unlocks(){return unlocks;}};
}
function win(h){
 const g=h.a.launch('rind',true),c=h.a.campaign,f=c.run.finale;g.grid[f.jam.r][f.jam.c]='.';c.event('crate',{c:f.jam.c,r:f.jam.r,destroyed:true});g.ents.slice(1).forEach(e=>e.dead=true);h.a.tick(.01);Object.assign(c.run.player,f.winch);h.a.playerInput({atk:false});h.a.playerInput({atk:true});h.a.tick(4);assert.equal(f.diverting,true);h.a.tick(2);return g;
}
function talk(h){Object.assign(h.a.campaign.run.player,{x:455,y:424});h.a.playerInput({atk:false});h.a.playerInput({atk:true});h.a.tick(.016);}
test('homecoming is guarded, safe, released-press only and changes no durable progress or combat callbacks',()=>{
 let returned=0,finished=0,rewards=0;const s=storage(save(false)),c=C.create({storage:s,onHomecoming:()=>returned++,onFinish:()=>finished++,onReward:()=>rewards++}),g=arena('visit');assert.throws(()=>c.beginHomecoming(g,api),/Complete/);c.restore(save());const before=JSON.stringify(c.save),writes=s.writes;c.beginHomecoming(g,api);
 assert.equal(c.run.quietKind,'homecoming');assert.deepEqual(c.run.staff.map(s=>s.name),['Mabel','Alf','Pip']);assert.equal(c.run.homecoming.bran.name,C.crossingGuard.name);assert.equal(g.ents.length,1);assert.equal(g.time,0);assert.equal(c.finish(true),null);assert.equal(c.finish(false),null);
 Object.assign(c.run.player,{x:455,y:424});c.playerInput({atk:true});c.tick(100);assert.equal(returned,0);c.playerInput({atk:false});c.playerInput({atk:true});c.tick(.01);assert.equal(returned,1);c.tick(5);c.playerInput({atk:false});c.playerInput({atk:true});c.tick(.01);assert.equal(returned,1);assert.equal(finished,0);assert.equal(rewards,0);assert.equal(JSON.stringify(c.save),before);assert.equal(s.writes,writes);
});
test('natural Rind win settles the original round before quiet boot and retains copied result/unlocks until one presentation',()=>{
 const h=integration(),old=win(h);assert.equal(old.over,true);assert.equal(h.current.roundId,'round-2');assert.equal(h.a.campaign.run.quietKind,'homecoming');assert.equal(h.a.campaign.save.results.rind.spoons[0],true);assert.equal(h.a.campaign.save.checkpoint,null);
 const finishIndex=h.trace.findIndex(e=>e[0]==='finished'),bootIndex=h.trace.findIndex(e=>e[0]==='boot'&&e[1]==='round-2');assert.ok(finishIndex<bootIndex);assert.deepEqual(h.trace[finishIndex],['finished','round-1','round-1']);assert.ok(h.trace.some(e=>e[0]==='reward'&&e[1]==='round-1'&&e[2]==='round-1'));assert.equal(h.trace.filter(e=>e[0]==='round_started').length,1);assert.equal(h.trace.filter(e=>e[0]==='round_completed').length,1);assert.equal(h.presented.length,0);
 const pending=h.a.pendingResult;assert.equal(pending.result.roundId,'round-1');assert.ok(Object.isFrozen(pending.result));assert.ok(Object.isFrozen(pending.result.spoons));assert.deepEqual([...pending.unlocks],['original-unlock']);h.unlocks.push('later-change');assert.deepEqual([...pending.unlocks],['original-unlock']);
 const durable=h.s.data;h.a.replayHomecoming();assert.equal(h.a.pendingResult,pending);assert.equal(h.s.data,durable);talk(h);assert.equal(h.a.campaign.run,null);assert.equal(h.hook.hasResult,true);assert.equal(h.presented.length,0);const done=h.hook.done;done();done();assert.equal(h.presented.length,1);assert.equal(h.presented[0].r.roundId,'round-1');assert.deepEqual([...h.presented[0].rewards],['original-unlock']);assert.equal(h.a.pendingResult,null);assert.equal(h.s.data,durable);
});
test('homecoming skip, Back, quit, reload and old-completed Visit cannot revive or award a stale result',()=>{
 for(const route of ['back','quit']){const h=integration();win(h);const durable=h.s.data;h.hooks.skipQuiet();const stale=h.hook.done;if(route==='back')h.hooks.onOpen();else h.a.stop();stale();assert.equal(h.presented.length,0);assert.equal(h.a.pendingResult,null);assert.equal(h.s.data,durable);const loaded=integration(JSON.parse(durable));loaded.a.homecoming();assert.equal(loaded.a.campaign.run.quietKind,'homecoming');assert.equal(loaded.a.pendingResult,null);loaded.hooks.skipQuiet();assert.equal(loaded.hook.hasResult,false);loaded.hook.done();loaded.hook.done();assert.deepEqual(loaded.maps,['rind']);assert.equal(loaded.trace.filter(e=>e[0]==='round_started'||e[0]==='round_completed'||e[0]==='reward'||e[0]==='finished').length,0);assert.equal(loaded.s.data,durable);}
 const denied=integration(save(false));assert.equal(denied.a.homecoming(),null);assert.equal(denied.trace.length,0);
});
test('finish returns its completed result even when save/reward/finish callbacks replace the mutable run',()=>{
 let c,armed=false;const seen=[],s=storage(save(false));const next=()=>c.beginHomecoming(arena('quiet-reentrant'),api);
 c=C.create({storage:s,onSave:()=>{if(armed)next();},onReward:r=>{seen.push(['reward',r.id,r.roundId]);next();},onFinish:r=>{seen.push(['finish',r.id,r.roundId]);next();}});c.begin('rind',arena('original'),api,true);c.run.finale.bowlProgress=1;armed=true;const result=c.finish(true);assert.equal(result.id,'rind');assert.equal(result.roundId,'original');assert.equal(result.won,true);assert.equal(c.run.quietKind,'homecoming');assert.equal(c.run.g.roundId,'quiet-reentrant');assert.deepEqual(seen,[['reward','rind','original'],['finish','rind','original']]);assert.equal(c.save.results.rind.spoons[0],true);assert.notEqual(result.outro,C.byId.rind.outro);
});
test('homecoming render uses the existing bakery with restored jobs, recurring cast and scraps without changing its footprints',()=>{
 const c=C.create({storage:storage(save())}),g=arena('render');c.beginHomecoming(g,api);const labels=[],calls=[];let depth=0;const ctx=new Proxy({}, {get(t,k){if(k in t)return t[k];return (...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));if(k==='save')depth++;if(k==='restore')assert.ok(--depth>=0);if(k==='fillText')labels.push(args[0]);calls.push([k,...args]);};}});const before=JSON.stringify(g.grid);B.scenery(ctx,c.run);B.draw(ctx,c.run);B.foreground(ctx,c.run);assert.equal(depth,0);assert.equal(JSON.stringify(g.grid),before);for(const label of ['MABEL’S BAKERY','OVENS OPEN','COOLING WATER FLOWING','Mabel','Alf','Pip','Bran · striped shield','Sir Stirling','Steve · eating scraps'])assert.ok(labels.includes(label),label);assert.ok(!labels.includes('SIEGE BOWL'));assert.equal(g.grid[3][27],'.');
});
test('campaign reward attachment has no deferred lookup and only accepts its exact visible result panel and receipt',()=>{
 const source=fs.readFileSync(require.resolve('../index.html'),'utf8'),start=source.indexOf(' finished:r=>'),end=source.indexOf(' mapOpened:',start),events=[],panel={dataset:{resultReceipt:'receipt-1'}},overlay={hidden:false,querySelector:()=>panel};
 const context={findsUI:{story(){},storyCard(){}},collectionUnlocks:['original-unlock'],calmCard(){},clearBanner(){},sfxMixer:{stopWarnings(){}},campaignCollectionReward:r=>events.push(['reward',r.roundId]),ADVENTURE:{campaign:{save:{}}},paused:false,$:id=>id==='campaignResult'?overlay:{hidden:false},showTouch(){},cueMusic(){},showCollectionReward:(p,u)=>events.push(['present',p,[...u]]),queueMicrotask(){throw Error('No campaign deferred reward work');}};
 const engine=vm.runInNewContext('({'+source.slice(start,end)+'})',context),r={id:'rind',won:true,receipt:'receipt-1',roundId:'original'};const unlocks=engine.finished(r);context.collectionUnlocks=[];assert.deepEqual([...unlocks],['original-unlock']);engine.resultPresented(r,panel,unlocks);assert.equal(events.filter(e=>e[0]==='present').length,1);overlay.hidden=true;engine.resultPresented(r,panel,unlocks);overlay.hidden=false;engine.resultPresented(r,{dataset:{resultReceipt:'receipt-1'}},unlocks);panel.dataset.resultReceipt='other';engine.resultPresented(r,panel,unlocks);assert.equal(events.filter(e=>e[0]==='present').length,1);
});
test('the last witness changes the closing dedication without awarding again',()=>{
 const story=require('../game/story-scenes.js');
 for(const [name,vow,line] of [['spoon','spoon',/beside you|first watch/],['bran','bridge',/burnt bits/],['stirling','tray',/Knight of the Seventh Tray/],[null,undefined,/Knight of the Seventh Tray/]]){
  const h=integration();win(h);
  const r=h.a.campaign.run,writes=h.s.writes;
  if(name){
   const {x,y}=r.homecoming[name];Object.assign(r.player,{x,y});
   h.a.playerInput({atk:false});h.a.playerInput({atk:true});h.a.tick(.016);
   assert.equal(r.homecoming.vow,vow);
   assert.equal(h.hook,undefined);
  }
  talk(h);
  assert.equal(h.hook.vow,vow);
  for(const bun of [true,false]){
   assert.match(story.captions('rind','homecoming',23,bun,h.hook.vow).text,line);
   assert.equal(story.captions('rind','homecoming',4,bun,h.hook.vow).text.includes('half your bun'),bun);
  }
  h.hook.done();assert.equal(h.presented.length,1);assert.equal(h.s.writes,writes);
 }
});

test('the diversion retains the settled win and rejects duplicate and stale completions',()=>{
 for(const leave of [true,false]){
  const h=integration(save(false),true),g=win(h),done=h.diversion;
  assert.equal(h.current,g);assert.equal(h.a.pendingResult.result.roundId,g.roundId);
  assert.equal(h.a.campaign.save.results.rind.spoons[0],true);
  const writes=h.s.writes;
  if(leave)h.a.open('rind');
  done();done();
  assert.equal(h.trace.filter(x=>x[0]==='finished').length,1);
  assert.equal(h.trace.filter(x=>x[0]==='boot').length,leave?1:2);
  assert.equal(h.s.writes,writes);
  if(!leave)assert.equal(h.a.campaign.run.quietKind,'homecoming');
 }
});
test('a handoff pauses the rescued party until one valid return',()=>{
 for(const leave of [true,false]){
  const h=integration({...save(false),checkpoint:{id:'rind',phase:2}},true);
  const g=h.a.launch('rind',true),r=h.a.campaign.run;
  g.grid[8][22]='.';h.a.event('crate',{c:22,r:8,destroyed:true});
  for(let i=0;i<4;i++)h.a.tick(1);
  assert.equal(r.phase,3);assert.equal(g.campaignInterlude,true);assert.equal(g.over,true);
  const done=h.handoff,elapsed=r.elapsed;
  h.a.tick(180);assert.equal(r.elapsed,elapsed);
  if(leave)h.a.stop();
  done();done();
  assert.equal(g.over,leave);
  if(!leave){assert.equal(h.a.campaign.run,r);assert.equal(g.campaignInterlude,false);}
 }
});
test('the saved supper records the actual protected stand, independent of a later supply choice',()=>{
 const scenes=require('../game/story-scenes.js');
 for(const promise of ['alf','pip'])for(const hp of [0,1,4]){
  const c=C.create({storage:storage({...save(),promise})});
  c.begin('puddings',arena('stand'),api);
  const i=promise==='pip'?2:1;
  assert.ok(c.run.stands[i].barricade);
  c.run.stands[i].hp=hp;
  c.finish(true);
  const key=promise+(hp?'-kept':'-lost');
  assert.equal(c.save.ovenMemory,key);
  const other=promise==='pip'?'alf':'pip';
  c.restore({...c.save,promise:other});
  assert.equal(C.merge(save(),c.save).ovenMemory,key);
  c.begin('puddings',arena('failed'),api);c.finish(false);
  assert.equal(c.save.ovenMemory,key);
  const meal=C.supper(c.save);
  for(const vow of [undefined,'spoon','bridge','tray'])for(const shared of [false,true]){
   assert.equal(scenes.captions('rind','homecoming',1,shared,vow,meal).speaker.toLowerCase(),promise);
   for(const t of [3,5.5,8,11,14,17,19.5,22,24.5,26.8])assert.deepEqual(scenes.captions('rind','homecoming',t,shared,vow,meal),scenes.captions('rind','homecoming',t,shared,vow));
  }
 }
 assert.equal(C.supper(C.normalize({ovenMemory:'alf-kept'})),null);
 assert.equal(C.supper(C.normalize({...save(),ovenMemory:'toString'})),null);
 assert.equal(C.supper(C.normalize({...save(),promise:'alf'})),null);
});
test('talking to either cook does not reset the parcel or write a save',()=>{
 const s=storage({...save(),ovenMemory:'pip-lost'}),c=C.create({storage:s});
 c.beginHomecoming(arena('serve'),api);
 const talkAt=(x,y)=>{Object.assign(c.run.player,{x,y});c.playerInput({atk:false});c.playerInput({atk:true});c.tick(.016);};
 talkAt(610,510);
 const writes=s.writes;
 for(const [x,y,name] of [[605,410,'Alf'],[750,440,'Pip'],[610,451,'Alf']]){
  talkAt(x,y);assert.equal(c.objective(),'Talk to '+name);
  assert.equal(c.run.speech,name+': '+C.supper(c.save)[name]);
  assert.equal(c.run.homecoming.vow,'spoon');
 }
 assert.equal(s.writes,writes);
});

test('the optional flour keys invitation keeps the dedication, reachable cast and save intact',()=>{
 for(const bran of [undefined,'staged','hurt'])for(const sharedBun of [true,false]){
  let finished=0;
  const s=storage({...save(),bran,sharedBun}),c=C.create({storage:s,onHomecoming:()=>finished++});
  c.beginHomecoming(arena('keys'),api);
  const r=c.run,h=r.homecoming,m=h.rind,before=s.data,writes=s.writes;
  const talk=q=>{
   Object.assign(r.player,{x:q.x,y:q.y});c.playerInput({atk:false});c.tick(.016);
   c.playerInput({atk:true});c.tick(.016);
  };
  talk(h.bran);assert.equal(h.vow,'bridge');
  talk(m);assert.ok(m.asked&&!m.invited);
  assert.match(r.speech,bran==='staged'?/sentries/:bran==='hurt'?/shoulder/:/flour keys/);
  c.playerInput({atk:true});c.tick(.016);
  assert.equal(m.invited,false);
  talk(m);assert.equal(m.invited,true);
  assert.match(r.speech,sharedBun?/half a bun/:/his roll/);
  for(let k=0;k<210;k++)c.tick(1/60);
  assert.equal(m.x,800);assert.equal(m.y,648);assert.equal(m.walk,0);
  assert.equal(h.vow,'bridge');
  talk(r.mabel);assert.equal(finished,1);
  assert.equal(s.data,before);assert.equal(s.writes,writes);
 }
});

test('the optional scene hands the same earned result back exactly once and resets on a later visit',()=>{
 const h=integration();win(h);
 const r=h.a.campaign.run,durable=h.s.data;
 for(const q of [r.homecoming.spoon,r.homecoming.rind,r.homecoming.rind]){
  Object.assign(r.player,{x:q.x,y:q.y});h.a.playerInput({atk:false});h.a.playerInput({atk:true});h.a.tick(.016);
 }
 talk(h);
 assert.equal(h.hook.invited,true);assert.equal(h.hook.vow,'spoon');
 h.hook.done();h.hook.done();
 assert.equal(h.presented.length,1);assert.equal(h.s.data,durable);
 h.a.homecoming();talk(h);
 assert.equal(h.hook.invited,false);assert.equal(h.hook.vow,undefined);
});
