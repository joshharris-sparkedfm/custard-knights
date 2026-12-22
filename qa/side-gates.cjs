'use strict';
const assert=require('node:assert/strict');
function plan(wave){
 CK.toMenu();CK.setSeats(null);CK.cfg.players=3;CK.start(true);CK.freeze(true);
 const g=CK.G(),s=g.horde;
 s.wave=wave;s.seed=wave===10?17352:206681;s.completed=wave-1;s.picks={6:'wood'};
 if(wave===15)s.picks[11]='wood';
 s.time=20;s.show=0;
 g.ents.filter(e=>e.human).forEach((e,i)=>Object.assign(e,{x:420+110*i,y:i===0?440:640}));
 const save=CKWatch.pack(g),check=CKWatch.unpack(save),recorded=[];
 const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText;
 proto.fillText=function(str,...a){if(/scheduled|clear|hens|per bell|per call|boss|gate|reinforce|fast|heavy/i.test(str))recorded.push(str);return paint.call(this,str,...a);};
 try{CK.draw();}finally{proto.fillText=paint;}
 return {wave,recorded,seed:s.seed,save:!!check&&check.state.seed===s.seed&&CKWatch.briefing(s)===check.state.message,
  total:CKHorde.forecast(s).map(x=>x.total),renderer:CKArmour.stats().renderer};
}
function sentry(resume){
 const g=CK.G(),b=g.ents.find(e=>!e.human);
 if(resume)CKWatch.resume(g,CKWatch.unpack(CKWatch.pack(g)));
 const s=g.horde;
 CK.freeze(false);s.time=.001;CK.adv(1);CK.adv(119);CK.freeze(true);CK.draw();
 return {y:Math.round(b.y),pending:s.pending,alive:s.hens.length,seed:s.seed};
}
function battle(wave,trial,end){
 CK.toMenu();CK.setSeats(null);CK.cfg.players=trial==='pair'?2:1;CK.start(true);
 const g=CK.G(),s=g.horde,[a,...bots]=g.ents;
 s.wave=wave;s.time=.001;s.seed=531;
 for(const e of bots)if(!e.human)Object.assign(e,{dead:true,respawn:50});
 CK.freeze(false);CK.adv(1);
 s.pending=0;s.hens=[];s.show=0;
 const b=s.boss;
 Object.assign(b,{x:796,y:440,face:Math.PI,special:0,cd:9});
 Object.assign(a,{x:722,y:440,face:trial==='back'?Math.PI:0,vx:0,vy:0,inv:0,stun:0});
 if(trial==='pair'){
  a.y=413;Object.assign(bots[0],{x:722,y:467,face:0,vx:0,vy:0,inv:0,stun:0});
 }
 CK.adv(1);
 let first=null,contact=false,second=false,braced=0;
 for(let i=0;i<end;i++){
  const press=i===(trial==='late'?70:18);
  CK.keys.KeyF=press&&trial!=='idle';
  CK.keys.KeyH=press&&trial!=='light';
  CK.keys.KeyJ=CK.keys.KeyL=press&&trial==='pair';
  CK.adv(1);
  if(trial==='pair'&&bots[0].hitSet?.includes(b.id))second=true;
  if(a.hitSet?.includes(b.id))contact=true;
  if(i===30&&trial==='defeat')s.boss=null;
  if(s.hens.length&&first===null)first=i+1;
 }
 CK.keys.KeyF=CK.keys.KeyH=CK.keys.KeyJ=CK.keys.KeyL=false;
 CK.freeze(true);
 const proto=CanvasRenderingContext2D.prototype,paint=proto.drawImage;
 proto.drawImage=function(src,...args){
  if(src.src?.endsWith('hatch-brace.webp'))braced++;
  return paint.call(this,src,...args);
 };
 try{CK.draw();}finally{proto.drawImage=paint;}
 return {wave,trial,contact,second,braced,first,held:!!s.brood?.held,delay:s.brood?.delay,hp:b.hp,wood:s.wood,oven:s.oven.hp,
  spawned:s.hens.map(e=>[e.lane,e.type]),seed:s.seed,timer:b.timer,state:b.state,message:s.message};
}
module.exports=async({run,snap,software,errors})=>{
 const record=process.argv.includes('--record-only');
 for(const wave of [10,15]){
  const p=await run('('+plan+')('+wave+')');
  console.log('gate',JSON.stringify(p));await snap('wave'+wave);
  const post=await run('('+sentry+')(false)');
  await run('('+plan+')('+wave+')');
  const loaded=await run('('+sentry+')(true)');
  console.log('guard',post,loaded);
  if(!record){
   assert.equal(p.renderer,software?'fallback':'webgl2');assert(p.save);
   assert.deepEqual(post,loaded);assert(Math.abs(post.y-240)<20);
   assert.deepEqual(p.total,wave===10?[0,11,13]:[0,18,16]);
   assert(p.recorded.includes('0 scheduled')&&!p.recorded.includes('Clear'));
   assert.equal(p.recorded.filter(x=>x===(wave===10?'+2 per bell':'+4 per call')).length,2);
  }
  for(const trial of ['idle','bash','back','light','late','defeat','pair']){
   const row=await run('('+battle+')('+[wave,JSON.stringify(trial),250]+')');
   console.log('call',JSON.stringify(row));
   if(record)continue;
   const delayed=['bash','defeat','pair'].includes(trial);
   assert.equal(row.first,delayed?117:69);
   assert.equal(row.seed,531);assert.equal(row.wood,10);
   if(delayed)assert(row.contact);
   if(trial==='pair')assert(row.second);
   assert.equal(row.hp,(wave===10?23:30)-(trial==='light'?1:0));
   assert.deepEqual(row.spawned,Array.from({length:wave===10?4:8},(_,i)=>[i%2?2:0,i<2?'heavy':'runner']));
  }
  for(const frame of [18,41,52]){
   const r=await run('('+battle+')('+wave+',"bash",'+frame+')');
   console.log('frame',JSON.stringify(r));await snap('call'+wave+'-'+frame);
   if(record)continue;
   assert.equal(r.held,frame>18);
   if(frame===52)assert.equal(r.braced,2);
   if(wave===15){assert.equal(r.state,'tell');assert(Math.abs(r.timer-(1.12-frame/60))<.0001);}
  }
 }
 assert.deepEqual(errors,[]);
};
