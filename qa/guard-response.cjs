'use strict';
const assert=require('node:assert/strict');
// The attacker comes from the left. Keep its reach, orientation and the
// defender kit constant so the pose at first contact can be compared.
function arena(kind,side){
 CK.toMenu();CK.setSeats(null);CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});CK.freeze(true);
 const g=CK.G(),[a,b,...bots]=g.ents;
 for(const p of bots){p.dead=true;p.respawn=30;}
 g.clock=4;g.countdown=0;g.banner=null;g.parts=[];
 for(const [i,p] of [a,b].entries()){
  Object.assign(p,{x:550+i*48,y:422,face:i&&side!=='rear'?Math.PI:0,inv:0,protect:0,hitLock:0,flash:0,guardLock:0,hp:3,
   vx:0,vy:0,stun:0,atkCd:0,aiming:true,fx:{},blocking:!!i&&side!=='clean',guard:side==='spent'?.2:1.5,
   blockAge:side==='fresh'?.03:.45,house:i?'rice':'custardia',kit:{helm:i?'riceGuard':'great',plume:'feather',metal:'steel'}});
 }
 CK.startSwing(a,kind);a.swing=a.swingDur*.5;
 const old=CK.NET.role;CK.NET.role='host';CK.NET.fxq=[];
 let frames;
 try{CK.doHit(a,a.swingDur*.5);frames=CK.snapshot();}finally{CK.NET.role=old;}
 const sounds=frames.fx.filter(f=>f[0]==='sfx').map(f=>f[1][0]);
 const contacts=g.parts.filter(e=>e.kind==='shieldContact').map(e=>e.contact);
 const data={kind,side,hp:b.hp,lock:b.guardLock,parried:a.stun>0,contacts,sounds,tag:g.floaters.find(f=>f.itemId===b.id)?.text};
 g.shake=0;g.hitstop=0;
 // Advance the particles and both fighters together just past the stop.
 CK.freeze(false);CK.adv(4);CK.freeze(true);CK.draw();
 return {...data,renderer:CKArmour.stats().renderer,visible:CKArmour.has(b)};
}
function front(kind,side){
 const m=CK.massBattle(),qa=m.qa;
 if(!m.active()){CK.toMenu();document.getElementById('tFactionBattle').click();}
 qa.startPractice({teamSize:50,mode:'siege',role:'vanguard'});qa.captureMode(true);
 const s=qa.practiceState(),b=s.players.find(p=>!p.bot),a=s.players.find(p=>p.team!==b.team);
 for(const p of s.players){
  p.bot=false;p.alive=p===a||p===b;p.respawn=60;p.protection=0;
  if(p!==b)p.humanId=p.id;
 }
 Object.assign(a,{x:1500,y:900,angle:0,role:'vanguard'});Object.assign(b,{x:1551,y:900,angle:Math.PI});
 const defend={[b.humanId]:{guard:true,aimX:-1}};
 qa.captureStep(.45,side==='fresh'?{}:defend);
 qa.captureStep(1/60,{...defend,[a.humanId]:{attack:kind!=='heavy',guard:kind==='bash',heavy:kind==='heavy',aimX:1}});
 qa.captureStep(.12,defend);
 const view=m.snapshot().players.find(p=>p.id===b.id);
 return {kind,side,loss:b.maxHp-b.hp,lock:view.guardLock,parried:a.stun>0,slots:s.players.length,
  contacts:s.effects.map(e=>e.kind),renderer:CKArmour.stats().renderer};
}
module.exports=async({run,snap,errors,software,send})=>{
 if(process.argv.includes('--still-contact'))await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const record=process.argv.includes('--record-only'),visual=!process.argv.includes('--no-stills');
 for(const scene of [arena,front]){
  const cases=[['light','held','block'],['light','fresh','parry'],['bash','held','guardBreak'],['heavy','held','guardBreak']];
  if(scene===arena)cases.push(['light','spent','guardBreak'],['light','clean',null],['heavy','rear',null]);
  for(const [kind,side,contact] of cases){
   const r=await run('('+scene+')("'+kind+'","'+side+'")');console.log(scene.name,JSON.stringify(r));
   if(visual&&['held','fresh'].includes(side))await snap(scene.name+'-'+kind+'-'+side);
   if(record)continue;
   assert.equal(r.renderer,software?'fallback':'webgl2');
   assert.equal(r.parried,side==='fresh');
   assert.equal(r.lock>0,contact==='guardBreak');
   assert.deepEqual(r.contacts,contact?[contact]:[]);
   if(scene===arena){
    assert.equal(r.hp,kind==='heavy'||side==='clean'?2:3);
    assert(r.visible);
    if(contact==='guardBreak')assert.equal(r.tag,side==='spent'?'GUARD DOWN':'GUARD BROKEN');
    else if(contact==='parry')assert.equal(r.tag,'PARRY');
    if(contact)assert.equal(r.sounds.filter(k=>k===({parry:'parry',block:'clang',guardBreak:'guard'})[contact]).length,1);
   }else{assert.equal(r.slots,100);assert.equal(r.loss,kind==='heavy'?36:0);}
  }
 }
 assert.deepEqual(errors,[]);
};
