'use strict';
const assert=require('node:assert/strict');
// Isolate the same three knights in both combat engines. The shield is
// earlier in the sweep. Reverse roster order to catch seat-order bias.
function arena(reverse){
 CK.toMenu();CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(true);
 const g=CK.G(),[a,first,next,...others]=g.ents;
 const [b,c]=reverse?[next,first]:[first,next];
 for(const p of others)p.dead=true;
 for(const p of [a,b,c])Object.assign(p,{x:570,y:402,vx:0,vy:0,hp:3,inv:0,protect:0,hitLock:0,blocking:false,face:0});
 Object.assign(b,{x:611,y:369,blocking:true,guard:1.5,blockAge:.4,face:2.46});
 Object.assign(c,{x:614,y:429});
 CK.startSwing(a,'light');CK.doHit(a,.08);
 const out=[b.hp,c.hp,a.swing<=.04];
 CK.toMenu();return out;
}
function field(stage){
 const qa=CK.massBattle().qa;
 qa.startPractice({teamSize:4,mode:'brawl',role:'vanguard'});qa.captureMode(true);
 const s=qa.practiceState(),b=s.players.find(p=>!p.bot),a=s.players.find(p=>p.team!==b.team),c=s.players.find(p=>p!==b&&p.team===b.team);
 for(const p of s.players){
  p.bot=false;p.humanId=p===b?p.humanId:p.id;p.alive=[a,b,c].includes(p);p.protection=0;p.respawn=90;
  p.x=1200;p.y=900;p.vx=p.vy=0;p.angle=0;p.role='vanguard';
 }
 b.x+=41;b.y-=33;b.angle=2.46;
 c.x+=44;c.y+=stage==='late'?46:27;
 const guard={[b.humanId]:{guard:stage!=='open',aimX:-41,aimY:33}};
 if(stage==='parry')guard[b.humanId].guard=false;
 qa.captureStep(.5,guard);
 guard[b.humanId].guard=stage!=='open';
 qa.captureStep(1/60,{...guard,[a.humanId]:{aimX:1,[stage==='heavy'?'heavy':'attack']:true}});
 qa.captureStep(5/60,guard);
 const effect=s.effects.find(e=>e.kind==='block'||e.kind==='parry');
 const contact={stage,shield:b.maxHp-b.hp,ally:c.maxHp-c.hp,phase:a.attack?.phase||'stopped',effect:effect?.kind};
 window.guardFinish=()=>{qa.captureStep(.14,guard);return {...contact,shield:b.maxHp-b.hp,ally:c.maxHp-c.hp}};
 return contact;
}
module.exports=async({run,errors,send,snap,sleep})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 const quick=[];
 for(const reverse of [false,true])quick.push(await run('('+arena+')('+reverse+')'));
 console.log('quick',JSON.stringify(quick));
 await run("document.getElementById('tFactionBattle').click();0");
 const rows=[];
 for(const stage of ['block','late','parry','heavy','open']){
  await run('('+field+')('+JSON.stringify(stage)+')');
  await sleep(230);await run('CK.massBattle().qa.captureStep(0,{});0');
  await snap(stage);
  rows.push(await run('window.guardFinish()'));console.log(JSON.stringify(rows.at(-1)));
 }
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.deepEqual(quick,[[3,3,true],[3,3,true]]);
 for(const row of rows.slice(0,3)){
  assert.equal(row.ally,0);assert.equal(row.shield,0);
  assert.equal(row.effect,row.stage==='parry'?'parry':'block');
  assert.equal(row.phase,row.stage==='parry'?'stopped':'recovery');
 }
 for(const row of rows.slice(3))assert.ok(row.shield>0&&row.ally>0);
};
