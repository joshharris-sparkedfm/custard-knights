// Staged match endings with real input and the shipped renderer. Never opens a socket.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
module.exports=async({send,run,snap,sleep,OUT,errors,software})=>{
 const old=process.argv.includes('--record-only'),small=process.argv.includes('--small');
 await send('Emulation.setDeviceMetricsOverride',{width:small?800:1280,height:small?600:720,deviceScaleFactor:1,mobile:false});
 await run(`(()=>{
  CK.toMenu();CK.massBattle().open();
  window.hall=document.querySelector('.ck-battle-setup');
  window.modal=document.querySelector('.ck-battle-modal');
  window.pick=(k,id)=>hall.querySelector('[data-pick='+k+'] [data-piece="'+id+'"]').click();
  window.clickText=(box,t)=>[...box.querySelectorAll('button')].find(n=>n.textContent===t).click();
  window.poses=[];window.skipCast=false;
  const prepare=CKArmour.prepare;
  CKArmour.prepare=function(actors,t,detail,opt){
   if(detail&&modal.querySelector('.ck-triumph')&&!modal.hidden){
    if(skipCast)return false;
    poses.push(actors.map(e=>({house:e.house,local:e.human===1,win:opt.winner(e),bow:e.bowRespect||0,casting:!!(e.storyRaise||e.fired||e.swing)})));
   }
   return prepare.apply(this,arguments);
  };
  pick('size','4');pick('role','ranger');
 })()`);
 const rows=[];
 for(const [name,mode,house,rival,outcome,reason,a,b,match] of [
  ['loss','brawl','custardia','rice','lost','score',32,40,'32'],
  ['truce','ctf','rice','angel','draw','time',2,2,'2'],
  ['keep','siege','angel','custardia','lost','time',24,25,'24'],
  ['salute','siege','rice','custardia','won','castle',287,0,'287'],
  ['points','siege','angel','rice','lost','time',124,124,'17'],
  ['still','brawl','rice','custardia','draw','time',18,18,'18'],
  ['fallback','ctf','custardia','angel','lost','flags',1,3,'3']
 ]){
  await run("CK.presentationSettings({flash:"+(name!=='still')+"});poses.length=0;skipCast="+(name==='fallback')+";pick('house','"+house+"');pick('rival','"+rival+"');pick('mode','"+mode+"');clickText(hall,'Play with bots')");
  await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
  await sleep(225);await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
  await run(`(()=>{
   const s=CK.massBattle().qa.practiceState(),team=s.players.find(p=>!p.bot).team,rival=team==='rice'?'custardia':'rice';
   s.scores[team]=s.mode==='siege'?12:${a};s.scores[rival]=s.mode==='siege'?17:${b};
   if(s.mode==='siege')for(const k of s.castles)k.hp=k.team===team?${a}:${b};
   if('${reason}'==='time')s.time=0;
   // A skill right before the whistle should not reach the podium.
   if('${name}'==='loss')for(const p of s.players){p.role='vanguard';p.abilityCooldown=CKMassBattle.roles.vanguard.cooldown-.08;}
   s.status='finished';s.finishReason='${reason}';s.winner='${outcome}'==='draw'?'draw':'${outcome}'==='won'?team:rival;
  })()`);
  await sleep(1160);
  await snap(name);
  const row=await run(`(()=>{
   const c=modal.querySelector('.ck-triumph canvas'),card=modal.querySelector('.ck-battle-card');
   const r=card.getBoundingClientRect();
   return {live:!!c?.offsetWidth,pose:poses.at(-1),frames:poses.length,bow:Math.max(0,...poses.flat().map(q=>q.bow)),
    score:card.querySelector('.ck-verdict')?.textContent,house:card.dataset.result,top:r.top,bottom:r.bottom,
    fits:r.top>=0&&r.bottom<=innerHeight&&card.scrollWidth<=card.clientWidth+1,renderer:CKArmour.stats().renderer};
  })()`);
  rows.push({name,...row});console.log(name,row.live,row.frames,row.bow,row.score,row.fits);
  if(!old){
   assert.ok(row.fits,JSON.stringify(row));
   assert.ok(row.score.includes(match));
   assert.equal(row.live,name!=='fallback');
   assert.equal(row.house,outcome==='draw'?'draw':outcome==='won'?house:rival);
   if(row.live){
    assert.equal(row.renderer,software?'fallback':'webgl2');
    assert.equal(row.pose.find(p=>p.local).house,house);
    assert(!row.pose.some(e=>e.casting));
    assert.deepEqual(row.pose.filter(p=>p.win).map(p=>p.house),outcome==='draw'?[]:[row.house]);
    if(outcome!=='won'){assert.equal(row.pose.length,2);assert.ok(row.bow>.6)}
    if(name==='still')assert.equal(row.frames,1);
   }
  }
  await run("clickText(modal,'Choose another battle')");
 }
 fs.writeFileSync(path.join(OUT,'cards.json'),JSON.stringify(rows,null,2));
 assert.deepEqual(errors,[]);
};
