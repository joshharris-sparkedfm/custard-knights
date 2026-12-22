const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../game/story-scenes.js');
const C=require('../game/campaign.js');

function canvas(width=1000,height=560){
 const calls=[],poses=[];let depth=0;
 const ctx=new Proxy({}, {get(target,key){
  if(key in target)return target[key];
  return (...args)=>{
   for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value),`${String(key)} received ${value}`);
   if(key==='save')depth++;if(key==='restore')assert.ok(--depth>=0,'balanced drawing state');
   if(key==='ellipse')assert.ok(args[2]>=0&&args[3]>=0,'ellipse radii must be nonnegative');
   calls.push([key,...args]);
   if(key==='createLinearGradient'||key==='createRadialGradient')return {addColorStop(){}};
  };
 }});
 return {width,height,getContext:()=>ctx,calls,poses,depth:()=>depth,drawKnight(_ctx,pose){for(const k of ['x','y','scale','face','walk'])assert.ok(Number.isFinite(pose[k]),`${k} pose must be finite`);poses.push(pose);}};
}

test('the sword touches the floor before the recruit reaches for Pip',()=>{
 const at=t=>{
  const c=canvas();S.render(c,t,{id:'banquet',phase:'outro',drawKnight:c.drawKnight});
  return c.poses.find(p=>p.role==='recruit').rescue;
 };
 assert.deepEqual(at(.5),{lay:0,reach:0});
 assert.deepEqual(at(3),{lay:1,reach:0});
 assert.deepEqual(at(7),{lay:1,reach:1});
 assert.deepEqual(at(14),at(7));
 assert.match(S.captions('banquet','outro',9).text,/sleeve/);
});

test('each campaign encounter has a complete, nonoverlapping intro and outro subtitle track',()=>{
 assert.deepEqual(Object.keys(S.scenes),C.nodes.map(n=>n.id));
 for(const id of Object.keys(S.scenes))for(const phase of Object.keys(S.scenes[id])){
  const b=S.scenes[id][phase];assert.ok(b.duration>=6&&b.duration<=(phase==='homecoming'?35:24));
  let end=0;for(const cue of b.cues){assert.equal(cue.start,end);assert.ok(cue.end>cue.start);assert.ok(cue.speaker&&cue.text);assert.equal(S.captions(id,phase,cue.start),cue);end=cue.end;}
  assert.equal(end,S.duration(id,phase));assert.equal(S.captions(id,phase,end),null);
 }
 assert.equal(S.duration('unknown'),0);assert.equal(S.captions('unknown'),null);
});

test('all scenes render finite operations, valid knight poses and balanced context state at every half second',()=>{
 for(const id of Object.keys(S.scenes))for(const phase of Object.keys(S.scenes[id]))for(let t=0;t<=S.duration(id,phase);t+=.5){
  const c=canvas();assert.equal(S.render(c,t,{id,phase,drawKnight:c.drawKnight}),true,`${id}/${phase}/${t}`);
  assert.ok(c.poses.length,`${id} must show the actual game knights`);assert.equal(c.depth(),0);
  assert.ok(!c.calls.some(x=>['fillText','strokeText'].includes(x[0])),'no stage text competes with subtitles');
 }
});

test('time is deterministic, reduced motion holds the same tableau within a subtitle beat',()=>{
 const a=canvas(),b=canvas();S.render(a,13,{id:'banquet'});S.render(b,13,{id:'banquet'});assert.deepEqual(a.calls,b.calls);
 const c=canvas(),d=canvas();S.render(c,12,{id:'banquet',reducedMotion:true});S.render(d,14,{id:'banquet',reducedMotion:true});assert.deepEqual(c.calls,d.calls);
 const before=canvas(),after=canvas();S.render(before,6,{id:'banquet'});S.render(after,17,{id:'banquet'});assert.notDeepEqual(before.calls,after.calls,'the theft changes the stage');
});

test('portrait, wide and invalid canvas inputs do not produce invalid drawing coordinates',()=>{
 for(const size of [[390,250],[390,600],[2000,400]])for(const id of Object.keys(S.scenes)){
  const c=canvas(...size);assert.equal(S.render(c,8,{id}),true);assert.equal(c.depth(),0);
 }
 assert.equal(S.render(null),false);assert.equal(S.render(canvas(0,0)),false);
 assert.equal(S.render(canvas(),NaN,{id:'missing'}),true);
});
test('Rind consequence theatre recognizes the crossing guard and shows the earned bowl diversion',()=>{
 const crossing=canvas(),rescue=canvas();S.render(crossing,8,{id:'guard',phase:'outro',drawKnight:crossing.drawKnight});S.render(rescue,8,{id:'rind',phase:'outro',drawKnight:rescue.drawKnight});
 assert.ok(crossing.poses.some(p=>p.guardName===C.crossingGuard.name));assert.ok(rescue.poses.some(p=>p.guardName===C.crossingGuard.name));assert.ok(rescue.poses.some(p=>p.role==='marshal'&&!p.attack&&!p.block));
 assert.ok(S.scenes.rind.outro.cues.some(c=>c.speaker===C.crossingGuard.name));const text=S.scenes.rind.outro.cues.map(c=>c.text).join(' ');assert.match(text,/cooling channel is open.*catch basin.*clear of our ovens.*winch side.*go home/i);assert.doesNotMatch(text,/chapter ends|still aimed at our ovens/i);
});

test('saved bakery omits the decorative golden Spoon flag while earlier bakery scenes retain it',()=>{
 const saved=canvas(),earlier=canvas();S.render(saved,1,{id:'rind',phase:'homecoming'});S.render(earlier,1,{id:'puddings',phase:'intro'});const spoonFlag=c=>c.calls.some(call=>call[0]==='translate'&&call[1]===326&&call[2]===222);assert.equal(spoonFlag(saved),false);assert.equal(spoonFlag(earlier),true);assert.equal(saved.depth(),0);assert.equal(earlier.depth(),0);assert.match(S.scenes.rind.homecoming.cues[0].text,/Open it/);
});

test('the winch reunion brings two lunches through the turn and frees both hands for rescue',()=>{
 const rig=globalThis.CKArmour,art=globalThis.CKTournamentArt;
 try{
  globalThis.CKArmour={stage:()=>true};
  globalThis.CKTournamentArt={locks:{naturalWidth:1600},crossing:{naturalWidth:1600},nightShift:{naturalWidth:1280},cook:()=>true,prop:()=>true};
  const view=(phase,t,vow,reducedMotion=false)=>{
   const c=canvas();
   S.render(c,t,{id:'rind',phase,vow,reducedMotion,drawKnight:c.drawKnight});
   assert.equal(c.depth(),0);
   return c.poses;
  };
  for(const reduced of [true,false]){
   for(const [phase,time] of [['intro',8],['finale',4.4],['outro',11.7]]){
    const dad=view(phase,time,null,reduced).find(p=>p.guardName==='Bran'&&!p.boy);
    assert.equal(dad.tray,false);
   }
   for(const t of [9.34,10.7,11.7,13.8,15.8,17.5]){
    const cast=view('outro',t,null,reduced);
    assert.equal(cast.filter(p=>p.rolls).length,1);
    const child=cast.find(p=>p.boy);
    assert.equal(child.rolls,2);
    assert.equal(child.serve,1);
   }
   assert.equal(view('homecoming',18,null,reduced).find(p=>p.guardName==='Bran').rolls,3);
   assert.equal(view('homecoming',21,'bridge',reduced).find(p=>p.boy).rolls,2);
  }
  const son=t=>view('outro',t).find(p=>p.boy);
  assert.ok(son(11.7).face>2&&son(17.5).face<.2);
  assert.ok(son(17.5).x>son(11.7).x+100&&son(17.5).offer>.95);
  assert.ok(view('outro',17.5).find(p=>p.role==='marshal').kneel>.8);
  assert.equal(S.captions('rind','outro',14.1).speaker,'Bran’s son');
 }finally{globalThis.CKArmour=rig;globalThis.CKTournamentArt=art;}
});

test('one set of keys passes between two aligned gloves, also on seeks and quiet frames',()=>{
 for(const reducedMotion of [false,true])for(const t of [14.9,5.29,5.3,5.31,4.4,3.1,7.7,.1]){
  const c=canvas();S.render(c,t,{id:'rind',phase:'keys',drawKnight:c.drawKnight,reducedMotion});
  const owners=c.poses.filter(e=>e.storeKeys);
  assert.equal(owners.length,1);
  if(!reducedMotion){
   assert.equal(owners[0].role,t<5.3?'marshal':'recruit');
   if(Math.abs(t-5.3)<.02)assert.deepEqual(c.poses[0].keyGrip,c.poses[1].keyGrip);
  }
 }
});

test('a single failed frame retries the same scene from a clean drawing stack',()=>{
 const state={depth:0},c={reset(){state.depth=0;}};
 const target={getContext:()=>c,dataset:{},style:{}};
 const picture=S.createPicture(target,'banquet');
 const entries=[];
 assert(picture.present(()=>{
  entries.push(state.depth);
  if(entries.length===1){state.depth=4;throw Error('Frame lost');}
  return true;
 }));
 assert.deepEqual(entries,[0,0]);
 assert.equal(target.dataset.picture,'live');
 assert.equal(target.dataset.pictureFaults,'1');
});

test('unavailable frames hold one illustration until an explicit recovery',()=>{
 const target={getContext:()=>null,width:960,dataset:{},style:{}};
 const picture=S.createPicture(target,'bridge');
 let calls=0;
 for(let i=0;i<1000;i++)assert.equal(picture.present(()=>{calls++;return false;}),false);
 assert.equal(calls,2);
 assert.match(target.style.backgroundImage,/chapter-bridge/);
 assert.equal(target.dataset.picture,'still');
 picture.lost();
 picture.restart('banquet');
 assert.match(target.style.backgroundImage,/chapter-banquet/);
 assert.equal(picture.present(()=>{calls++;}),false);
 assert.equal(calls,2);
 picture.restored();
 assert(picture.present(()=>{calls++;return true;}));
 assert.equal(target.style.backgroundImage,'');
 assert.equal(calls,3);
});

test('a failed reset or absent film cannot trap the playhead in a paint loop',()=>{
 let clears=0;
 const target={dataset:{},style:{},getContext(){throw Error('Unavailable context');},
  set width(v){clears++;throw Error('Unusable bitmap');}};
 const picture=S.createPicture(target,'guard');
 picture.fallback();
 let calls=0;
 picture.present(()=>{calls++;});
 assert.equal(calls,0);
 picture.restart();
 for(let i=0;i<20;i++)picture.present(()=>{calls++;throw Error('Broken');});
 assert.equal(calls,2);assert.equal(clears,3);
 assert.equal(target.dataset.picture,'still');
});
