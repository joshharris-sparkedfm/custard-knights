// Fault only the optional 240px loadout cards, never a battle or its controls.
const assert=require('node:assert/strict');
module.exports=async({run,errors,sleep,snap})=>{
 const old=process.argv.includes('--record-only');
 await run(`(()=>{
  CK.toMenu();window.trouble='one';window.tries=0;
  const overview=CKFactionArt.overview;
  window.mapErrors=0;
  CKFactionArt.overview=function(){
   if(trouble==='stuck'){mapErrors++;throw new Error('Synthetic chart failure');}
   return overview.apply(this,arguments);
  };
  const draw=CKArmour.draw;
  CKArmour.draw=function(c,e,r){
   if(e.regimentRole&&r===59&&trouble==='one'){
    tries++;trouble='';throw new DOMException('Synthetic missed card','InvalidStateError');
   }
   return draw.apply(this,arguments);
  };
  const encode=HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL=function(){
   if(this.width===240&&this.height===240&&trouble==='stuck'){
    tries++;throw new DOMException('Synthetic export failure','SecurityError');
   }
   return encode.apply(this,arguments);
  };
  window.pressButton=name=>[...document.querySelectorAll('.ck-battle button')].find(b=>b.offsetWidth&&b.textContent===name).click();
  CK.massBattle().open();
 })()`);
 const status=async label=>{
  await sleep(850);
  await snap(label);
  const result=await run(`({
   dialog:!!document.querySelector('#displayFailure'),halted:!!sessionStorage.getItem('ck-loop-fault'),
   art:document.querySelectorAll('[data-pick=role] img:not([hidden])').length,tries
  })`);
  console.log(label,result);
  return result;
 };
 const one=await status('one');
 if(old){assert(one.dialog&&one.halted);return;}
 assert.deepEqual(one,{dialog:false,halted:false,art:4,tries:1});
 const enter=async()=>{
  await run("pressButton('Play with bots')");
  await sleep(560);
  const start=await run("CK.massBattle().qa.practiceState().elapsed");
  await sleep(550);
  assert(await run("CK.massBattle().qa.practiceState().elapsed")>start);
  await run("pressButton('Menu')");
 };
 await enter();
 await run("trouble='stuck';tries=0;pressButton('Choose another battle')");
 assert.deepEqual(await status('stuck'),{dialog:false,halted:false,art:0,tries:3});
 await run("document.querySelector('[data-pick=house] [data-piece=rice]').click()");
 await sleep(360);
 assert.equal(await run("tries"),3);
 assert.equal(await run("mapErrors"),3);
 assert(await run("!document.querySelector('.ck-front-map canvas')&&getComputedStyle(document.querySelector('.ck-front-map')).backgroundImage.includes('front-ctf-small')"));
 await enter();
 await run("trouble='';pressButton('Choose another battle')");
 assert.deepEqual(await status('return'),{dialog:false,halted:false,art:4,tries:3});
 assert(await run("!!document.querySelector('.ck-front-map canvas')"));
 // A persistent trophy failure should leave both result buttons usable.
 await run(`(()=>{
  const draw=CKArmour.draw;
  window.salutes=0;
  CKArmour.draw=function(c){
   if(c.canvas.closest('.ck-triumph')){salutes++;throw Error('Synthetic broken trophy');}
   return draw.apply(this,arguments);
  };
  pressButton('Play with bots');
  const s=CK.massBattle().qa.practiceState();
  s.status='finished';s.winner='custardia';s.finishReason='flags';
 })()`);
 await sleep(1100);await snap('trophy');
 assert.deepEqual(await run("[salutes,!!document.querySelector('#displayFailure'),!!document.querySelector('.ck-triumph .present')]"),[3,false,false]);
 await run("pressButton('Choose another battle')");
 await enter();
 assert.deepEqual(errors,[]);
};
