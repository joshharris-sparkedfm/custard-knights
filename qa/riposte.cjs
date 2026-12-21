'use strict';
const assert=require('node:assert/strict');
function arena(){
 CK.toMenu();CK.setSeats(null);CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});CK.freeze(true);
 const g=CK.G(),[a,b,c,...bots]=g.ents;
 for(const p of bots){p.dead=true;p.respawn=30;}
 g.clock=4;g.countdown=0;g.banner=null;g.parts=[];
 for(const [i,p] of [a,b,c].entries())Object.assign(p,{x:550+i*48,y:422,face:i?Math.PI:0,inv:0,protect:0,hitLock:0,flash:0,guardLock:0,hp:3,
   vx:0,vy:0,stun:0,atkCd:0,aiming:true,fx:{},blocking:i===1,guard:1.5,blockAge:.03,house:i?'rice':'custardia',
   kit:{helm:i?'riceGuard':'great',plume:'feather',metal:'steel'}});
 c.x=980;
 CK.startSwing(a,'light');a.swing=.11;CK.doHit(a,.11);
 b.blocking=false;g.hitstop=0;g.shake=0;g.parts=[];g.floaters=[];a.x-=78;
 CK.draw();
 return {armed:b.riposte,renderer:CKArmour.stats().renderer,visible:CKArmour.has(b)};
}
function answer(kind){
 const g=CK.G(),[a,b,c]=g.ents;
 CK.hurt(c,b,1,{src:'arrow',kb:100});const arrow=[b.riposte,c.vx];
 CK.startSwing(b,kind);b.swing=b.swingDur*.5;CK.doHit(b,b.swing);
 const whiff=b.riposte;
 Object.assign(a,{x:b.x-48,vx:0,vy:0,protect:1});
 CK.startSwing(b,kind);b.swing=b.swingDur*.5;CK.doHit(b,b.swing);
 const safe=b.riposte;
 Object.assign(a,{protect:0,fx:{shield:true},shieldN:1});
 CK.startSwing(b,kind);b.swing=b.swingDur*.5;CK.doHit(b,b.swing);
 const bubble=b.riposte;
 Object.assign(a,{hitLock:0,inv:0,vx:0,vy:0,fx:{}});
 CK.startSwing(b,kind);b.swing=b.swingDur*.5;CK.doHit(b,b.swing);CK.draw();
 return {arrow,whiff,safe,bubble,spent:b.riposte,hp:a.hp,push:-a.vx,label:g.floaters.find(f=>f.itemId===b.id)?.text};
}
function peck(){
 CK.toMenu();document.getElementById('quickHorde').click();
 CK.freeze(false);
 const g=CK.G(),s=g.horde,[me,...crew]=g.ents;
 s.wave=4;s.time=.001;CK.adv(2);
 const bird=s.hens[0];s.spawnIn=5;
 Object.assign(me,{x:290,y:440,face:0,vx:0,vy:0,inv:0,protect:0,guardLock:0,atkCd:0});
 crew.forEach((e,i)=>Object.assign(e,{x:966,y:290+i*160,vx:0,vy:0}));
 Object.assign(bird,{x:322,y:440,type:'heavy',hp:4,max:4,lane:1,windTarget:me.id,windLeft:.02});
 CK.keys.KeyE=true;CK.adv(2);CK.keys.KeyE=false;
 const armed=me.riposte,after=bird.hp;
 CK.keys.Space=true;CK.adv(1);CK.keys.Space=false;CK.adv(6);CK.freeze(true);CK.draw();
 return {armed,after,hp:bird.hp,pushed:!!bird.shove,spent:me.riposte,hit:me.hitLanded};
}
function front(){
 const m=CK.massBattle(),qa=m.qa;
 if(!m.active()){CK.toMenu();document.getElementById('tFactionBattle').click();}
 qa.startPractice({teamSize:50,mode:'siege',role:'vanguard'});qa.captureMode(true);
 const s=qa.practiceState(),b=s.players.find(p=>!p.bot),a=s.players.find(p=>p.team!==b.team);
 for(const p of s.players){p.bot=false;p.alive=p===a||p===b;p.respawn=60;p.protection=0;if(p!==b)p.humanId=p.id;}
 Object.assign(a,{x:1500,y:900,angle:0,role:'vanguard'});Object.assign(b,{x:1551,y:900,angle:Math.PI});
 const defend={[b.humanId]:{guard:true,aimX:-1}};
 qa.captureStep(.45,{});
 qa.captureStep(1/60,{...defend,[a.humanId]:{attack:true,aimX:1}});
 qa.captureStep(.12,defend);
 qa.captureStep(.08,{[b.humanId]:{moveX:-1,aimX:-1}});
 return {armed:m.snapshot().players.find(p=>p.id===b.id).riposte,parried:a.stun>0};
}
function chase(){
 const qa=CK.massBattle().qa,s=qa.practiceState(),b=s.players.find(p=>p.humanId!==p.id),a=s.players.find(p=>p.alive&&p.team!==b.team);
 for(let i=0;i<18&&a.hp===a.maxHp;i++)qa.captureStep(1/60,{[b.humanId]:{attack:!i,moveX:-1,aimX:-1}});
 return {spent:b.riposte,loss:a.maxHp-a.hp,vx:a.vx,events:s.effects.map(e=>e.kind)};
}
module.exports=async({run,snap,errors,software})=>{
 const record=process.argv.includes('--record-only'),visual=!process.argv.includes('--no-stills');
 const call=(fn,arg)=>run('('+fn+')('+JSON.stringify(arg)+')');
 for(const [kind,push] of Object.entries({light:630,heavy:1230,stab:900,bash:975})){
  const r=await call(arena);
  if(visual&&kind==='light')await snap('ready');
  const v=await call(answer,kind);
  console.log(kind,JSON.stringify({r,v}));
  if(record)continue;
  assert(r.visible);assert.equal(r.renderer,software?'fallback':'webgl2');
  assert.equal(r.armed,1.5);
  assert.deepEqual(v.arrow,[1.5,100]);
  assert.deepEqual([v.whiff,v.safe,v.bubble],[1.5,1.5,1.5]);
  assert.equal(v.spent,0);assert.equal(v.push,push);assert.equal(v.hp,kind==='bash'?3:2);assert.equal(v.label,'RIPOSTE');
 }
 const bird=await call(peck);console.log('hen',bird);
 if(!record)assert.deepEqual(bird,{armed:1.5,after:3,hp:2,pushed:true,spent:0,hit:true});
 const r=await call(front);
 if(visual)await snap('field');
 const v=await call(chase);
 console.log('field',JSON.stringify({r,v}));
 if(!record){
  assert(r.parried&&r.armed>1);assert.equal(v.loss,20);assert(v.vx<=-620);
  assert.equal(v.spent,0);assert(v.events.includes('riposte'));
 }
 assert.deepEqual(errors,[]);
};
