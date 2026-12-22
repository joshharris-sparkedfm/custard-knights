'use strict';
const assert=require('node:assert/strict');
function pitch(mode){
 CK.toMenu();CK.setSeats(null);CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});
 const g=CK.G(),[a,b,...bots]=g.ents;
 for(const bot of bots){bot.dead=true;bot.respawn=30;}
 g.clock=4;g.countdown=0;g.banner=null;g.parts=[];
 for(const [i,p] of [a,b].entries())Object.assign(p,{x:(mode==='wall'?462:705)+i*298,y:422,face:i?Math.PI:0,inv:0,protect:0,hitLock:0,flash:0,guardLock:0,hp:3,
   vx:0,vy:0,stun:0,atkCd:0,aiming:true,fx:{},guard:1.5,house:i?'rice':'custardia',
   kit:{helm:i?'riceGuard':'great',plume:'feather',metal:'steel'}});
 CK.giveWeapon(a,'crossbow');CK.giveWeapon(b,'bombs');CK.fire(b);
 const shot=g.bombs[0];
 CK.freeze(false);CK.adv(mode==='early'?17:mode==='late'?60:36);
 if(mode==='own')shot.owner=a;
 if(mode==='ally'){g.mode='teams';b.team=a.team;}
 if(mode==='cooldown')a.bashCd=.48;
 if(mode==='meteor')shot.meteor=1;
 if(mode==='rear')a.face=Math.PI;
 a.riposte=1.5;
 g.floaters=[];CK.keys.KeyH=true;CK.keys.KeyF=mode!=='guard';CK.adv(1);
 CK.keys.KeyH=CK.keys.KeyF=false;CK.adv(6);CK.freeze(true);CK.draw();
 return {renderer:CKArmour.stats().renderer,kind:a.swingKind,claim:shot.owner===a,returned:!!shot.returned,z:shot.z,x:shot.x,
   ammo:[a.wpn?.ammo,b.wpn?.ammo],armed:a.riposte,time:shot.t,label:g.floaters.find(f=>f.itemId===a.id)?.text};
}
function fly(n){
 const g=CK.G(),[a,b]=g.ents;
 CK.adv(n);CK.draw();
 return {hp:[a.hp,b.hp],count:g.bombs.length,x:g.bombs[0]?.x,z:g.bombs[0]?.z,clock:g.clock};
}
function field(){
 const m=CK.massBattle(),qa=m.qa;
 CK.toMenu();document.getElementById('tFactionBattle').click();
 qa.startPractice({teamSize:50,mode:'siege',role:'vanguard'});qa.captureMode(true);
 const s=qa.practiceState(),a=s.players.find(p=>!p.bot),b=s.players.find(p=>p.team!==a.team);
 for(const p of s.players){p.bot=false;p.alive=p===a||p===b;p.respawn=60;p.protection=0;if(p!==a)p.humanId=p.id;}
 Object.assign(a,{x:1430,y:900,angle:0});Object.assign(b,{x:1650,y:900,angle:Math.PI,role:'engineer'});
 qa.captureStep(.45,{});
 qa.captureStep(1/60,{[b.humanId]:{ability:true,aimX:-1}});
 qa.captureStep(.40,{});
 qa.captureStep(1/60,{[a.humanId]:{guard:true,attack:true,aimX:1}});
 qa.captureStep(.15,{});
 const shot=m.snapshot().projectiles[0];
 return {shot,returned:shot?.team===a.team,events:s.effects.map(e=>e.kind)};
}
function impact(){
 const qa=CK.massBattle().qa,s=qa.practiceState(),a=s.players.find(p=>p.humanId!==p.id),b=s.players.find(p=>p.alive&&p.team!==a.team);
 qa.captureStep(.2,{});
 return [a.maxHp-a.hp,b.maxHp-b.hp,s.projectiles.length];
}
module.exports=async({run,snap,errors,software})=>{
 const record=process.argv.includes('--record-only'),visual=!process.argv.includes('--no-stills');
 const call=(fn,arg)=>run('('+fn+')('+JSON.stringify(arg)+')');
 if(visual){
  await call(pitch,'guard');await snap('wick');
  await run("CK.presentationSettings({flash:false,shake:0});CK.draw();0");await snap('wick-still');
  await run("CK.presentationSettings({flash:true,shake:1});0");
  await call(pitch,'early');await run("Object.assign(CK.G().bombs[0],{meteor:1,fuse:0});CK.draw();0");await snap('pie');
 }
 const p=await call(pitch,'bash');
 if(visual)await snap('contact');
 const air=await call(fly,7);
 if(visual)await snap('air');
 const end=await call(fly,21);
 if(visual)await snap('blast');
 console.log('arena',JSON.stringify({p,air,end}));
 for(const mode of ['early','own','ally','cooldown','meteor','rear','guard','wall','late']){
  const r=await call(pitch,mode),last=await call(fly,5);
  console.log(mode,JSON.stringify({r,last}));
  if(!record){
   assert.equal(r.returned,mode==='late'||mode==='wall',mode);
   if(mode==='wall')assert(last.x<=592);
   if(mode==='late'){assert.equal(last.count,0);assert(last.hp[0]<3);}
  }
 }
 const front=await call(field);
 if(visual)await snap('field');
 const loss=await call(impact);
 console.log('field',JSON.stringify({front,loss}));
 if(!record){
  assert.equal(p.renderer,software?'fallback':'webgl2');assert.equal(p.kind,'bash');assert(p.claim&&p.returned&&p.armed>1);
  assert.deepEqual(p.ammo,[4,2]);assert.equal(p.label,'RETURN');assert(p.z>0&&air.z>p.z&&air.x>p.x);
  assert.equal(end.count,0);assert(end.hp[0]===3&&end.hp[1]<3);
  assert(front.returned&&front.shot.z>0&&front.events.includes('volley'));assert.deepEqual(loss,[0,33,0]);
 }
 assert.deepEqual(errors,[]);
};
