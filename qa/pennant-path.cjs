// A real packaged hall, native key events and a simulated standard pad.
// The result is staged after movement so it exercises the normal reward path.
const assert=require('node:assert/strict');
module.exports=async({send,run,snap,sleep,errors})=>{
 const baseline=process.argv.includes('--record-only');
 const width=process.argv.includes('--small')?800:1280,height=width===800?600:720;
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const key=(type,code,windowsVirtualKeyCode,autoRepeat=false)=>send('Input.dispatchKeyEvent',{type,code,key:code==='Space'?' ':'d',windowsVirtualKeyCode,autoRepeat});
 const space=(down,repeat=false)=>key(down?'keyDown':'keyUp','Space',32,repeat);
 const waitFor=async expr=>{
  for(let i=0;i<100;i++){if(await run(expr))return;await sleep(32)}
  throw Error(expr);
 };
 await run(`(()=>{
  window.pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  window.press=i=>{for(const down of [true,false]){pad.buttons[i].pressed=down;CK.massBattle().qa.readInput()}};
  CK.toMenu();CK.massBattle().open();
  window.hall=document.querySelector('.ck-battle-setup');
  window.result=document.querySelector('.ck-battle-modal');
  window.pick=(name,id)=>hall.querySelector('[data-pick='+name+'] [data-piece="'+id+'"]').click();
  window.gameState=()=>CK.massBattle().qa.practiceState();
  window.record=()=>JSON.parse(localStorage.getItem('ck.front.honours.1'));
  pick('house','rice');pick('rival','angel');pick('size','4');pick('role','engineer');pick('bots','hard');
 })()`);
 await sleep(270);await snap('hall');
 await run("[...hall.querySelectorAll('button')].find(b=>b.textContent==='Play with bots').click()");
 async function finish(mode){
  assert.deepEqual(await run('[gameState().mode,gameState().difficulty,gameState().teamSize,gameState().players.find(p=>!p.bot).role]'),[mode,'hard',4,'engineer']);
  await key('keyDown','KeyD',68);await sleep(350);await key('keyUp','KeyD',68);
  await run("Object.assign(gameState(),{status:'finished',winner:gameState().players.find(p=>!p.bot).team,finishReason:'score'});0");
  await waitFor("!result.hidden&&!!result.querySelector('.ck-triumph')");
 }
 await finish('ctf');
 await space(true);await space(false);await sleep(80);
 console.log('immediate Space restarted',await run('result.hidden'));
 if(baseline){assert.deepEqual(errors,[]);return}
 assert.equal(await run('result.hidden'),false);
 await run('press(0)');await space(true);await sleep(800);await space(true,true);await space(false);
 assert.equal(await run('result.hidden'),false);
 assert.deepEqual(await run('[record().games,record().wins,record().xp,record().honours.rice]'),[1,1,75,['ctf']]);
 await snap('first-win');
 for(const [code,windowsVirtualKeyCode,expected] of [['ArrowDown',40,'Choose another battle'],['ArrowRight',39,'Back to main menu'],['ArrowUp',38,'Play Faction brawl'],['ArrowLeft',37,'Play again']]){
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key:code,windowsVirtualKeyCode});
  assert.equal(await run('document.activeElement.textContent'),expected);
 }
 await space(true);await space(false);await waitFor('result.hidden');
 await finish('ctf');
 await run('press(0)');await sleep(850);
 assert.deepEqual(await run('[result.hidden,record().games,record().honours.rice]'),[false,2,['ctf']]);
 await snap('repeat');
 for(const mode of ['brawl','siege']){
  await run('press(15)');
  assert.equal(await run('document.activeElement.dataset.nextMode'),mode);
  await run('press(0)');await waitFor('result.hidden');
  await finish(mode);await sleep(840);await snap(mode);
  assert.ok(await run("result.querySelector('.ck-battle-card').getBoundingClientRect().bottom<=innerHeight"));
 }
 assert.deepEqual(await run("[record().wins,record().xp,record().honours.rice.length,!!result.querySelector('[data-next-mode]')]"),[4,275,3,false]);
 await run("[...result.querySelectorAll('button')].find(b=>b.textContent==='Choose another battle').click()");
 await sleep(250);await snap('mastered');
 assert.equal(await run("hall.querySelectorAll('button[data-pennant=won]').length"),3);
 await run("pick('house','custardia');0");
 assert.equal(await run("hall.querySelectorAll('button[data-pennant=won]').length"),0);
 assert.deepEqual(errors,[]);
};
