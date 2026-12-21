// Use the live practice simulation. Accelerate offline play in short bursts
// without editing the clock, factions, inventory, damage, XP or outcomes.
const assert=require('node:assert/strict');
function play(){
 const qa=CK.massBattle().qa,s=qa.practiceState(),me=s.players.find(p=>!p.bot);
 const distance=p=>Math.hypot(p.x-me.x,p.y-me.y);
 qa.captureMode(true);
 for(let i=0;i<900&&s.status==='playing';i++){
  const foe=s.players.filter(p=>p.team!==me.team&&p.alive).sort((a,b)=>distance(a)-distance(b))[0];
  const d=foe?distance(foe):Infinity,flag=s.flags.find(f=>f.team!==me.team),home=s.flags.find(f=>f.team===me.team);
  const carrier=flag.carrier===me.id;
  const stand={x:home.homeX,y:home.homeY};
  let dest=s.control;
  if(s.mode==='ctf'){
   dest=carrier?stand:home.dropped||home.carrier?home:flag;
   if(Math.abs(me.x-dest.x)>620&&d<360&&!home.carrier&&!home.dropped)dest={x:dest.x,y:dest.y+(carrier?170:-170)};
  }else if(foe&&Math.hypot(foe.x-s.control.x,foe.y-s.control.y)<155)dest=foe;
  const dir=p=>{const n=Math.max(1,distance(p));return [(p.x-me.x)/n,(p.y-me.y)/n]};
  const [moveX,moveY]=distance(dest)>24?dir(dest):[0,0],[aimX,aimY]=dir(foe||dest);
  const cmd={moveX,moveY,aimX,aimY,attack:d<105,ability:d<85&&me.abilityCooldown<=0,dash:distance(dest)>140&&me.dashCooldown<=0};
  CKMassBattle.step(s,1/60,{[me.humanId]:cmd});
 }
 qa.captureStep(0,{});
 if(s.status!=='playing')qa.captureMode(false);
 return {elapsed:s.elapsed,mode:s.mode,team:me.team,winner:s.winner,reason:s.finishReason,scores:s.scores,kills:me.kills,deaths:me.deaths,points:me.score};
}
module.exports=async({run,send,sleep,snap,errors})=>{
 const house=process.argv.includes('--rice-guard')?'rice':process.argv.includes('--custard-guard')?'custardia':'angel';
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run(`(()=>{
  CK.toMenu();CK.massBattle().open();
  window.tourStep=${play.toString()};
  window.hall=document.querySelector('.ck-battle-setup');
  window.trophy=document.querySelector('.ck-battle-modal');
  window.pick=(k,id)=>hall.querySelector('[data-pick='+k+'] [data-piece="'+id+'"]').click();
  pick('house','${house}');pick('size','4');pick('bots','easy');pick('role','vanguard');
 })()`);
 const wins=[];
 for(const mode of ['ctf','brawl','siege']){
  await run("pick('mode','"+mode+"');[...hall.querySelectorAll('button')].find(b=>b.textContent==='Play with bots').click()");
  await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
  await sleep(300);
  await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyD',key:'d',windowsVirtualKeyCode:68});
  let row;
  for(let i=0;i<42;i++){
   row=await run('tourStep()');
   if(row.winner)break;
   if(i===1)await snap(mode+'-live');
  }
  assert.equal(row.mode,mode);assert.ok(row.winner);
  if(row.winner===row.team)wins.push(mode);
  await sleep(1000);await snap(mode+'-result');
  const award=await run("JSON.parse(localStorage.getItem('ck.front.honours.1'))");
  console.log(row.mode,row.elapsed.toFixed(2),row.winner===row.team?'won':row.winner==='draw'?'draw':'lost',row.scores,row.kills,row.deaths,row.points,award.xp);
  assert.deepEqual(award.honours[house].slice().sort(),wins.slice().sort());
  await run("[...trophy.querySelectorAll('button')].find(b=>b.textContent==='Choose another battle').click()");
 }
 await sleep(300);await snap('hall');
 assert.deepEqual(errors,[]);
};
