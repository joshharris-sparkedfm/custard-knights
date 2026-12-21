const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async({run,snap,send,sleep,errors,OUT})=>{
 const rows=[];
 const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const click=async selector=>{await run(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.disabled||!b.getClientRects().length)throw Error("Unavailable "+${JSON.stringify(selector)});b.click();})()`);await sleep(160)};
 const key=async(code,n)=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:code,code,windowsVirtualKeyCode:n});await sleep(130)};
 const inspect=async selector=>run(`(()=>{
  const panel=document.querySelector('${selector}'),buttons=Array.from(panel.querySelectorAll('button')).filter(b=>b.getClientRects().length);
  const rect=b=>b.getBoundingClientRect();
  const outside=buttons.filter(b=>rect(b).left<-.5||rect(b).right>innerWidth+.5).map(b=>b.textContent);
  const actions=buttons.filter(b=>b.closest('.podiumActions')&&(rect(b).bottom>innerHeight+.5||rect(b).top<-.5));
  return {focus:document.activeElement.id,players:CK.G().ents.filter(e=>e.human).length,buttons:buttons.length,outside,cut:actions.length};
 })()`);
 async function openSoloLoss(){
  await run('CK.toMenu();CK.freeze(false);0');await click('#tQuick');await click('#tCup');
  for(let i=0;i<3;i++){
   await run('CK.freeze(true);CK.G().ents.forEach(p=>p.score=p.id);CK.endMatch();0');await sleep(230);
   if(i<2){await click('[data-cup-focus="local:1-ready"]');await click('[data-cup-focus="next"]')}
  }
  assert.deepEqual(await run("CKCup.winners(CK.cup())"),['rival:7']);
  await snap('challenger');await click('[data-cup-focus="next"]');
  assert.ok(await run("CK.cup().solo&&CK.cup().players.length===8&&CK.cup().round===0"));
  await run('CK.toMenu();0');
 }
 async function openCouch(){
  await click('#tFriends');await click('#tParty');
  await click('[data-join=kb1]');await click('[data-join=kb2]');await click('#partyCup');
  for(let i=0;i<3;i++){
   await run('CK.freeze(true);CK.G().ents.forEach(p=>p.score=p.human||10);CK.endMatch();0');await sleep(260);
   assert.equal(await run("CK.cup().players.length"),2);await snap('co-op-'+i);
   if(i<2){
    for(const seat of [1,2])await click('[data-cup-focus="local:'+seat+'-ready"]');
    await click('[data-cup-focus="next"]');
   }
  }
  assert.deepEqual(await run("CKCup.winners(CK.cup())"),['local:2']);
  await click('#cupResults [data-back]');
 }
 if(process.argv.includes('--cup-study')){
  for(const [w,h] of [[1280,720],[640,360],[390,844]]){
   await size(w,h);
   await run("CK.toMenu();CK.freeze(false);0");
   await click('#tQuick');await click('#tCup');
   const solo=!process.argv.includes('--baseline-65');
   let opponents=null;
   for(let i=1;i<=3;i++){
    if(solo){
     const field=await run("CK.G().ents.filter(p=>!p.human).map(p=>[p.id,p.name,p.house,p.kit,p.cape,p.blade])");
     assert.equal(field.length,7);
     if(opponents)assert.deepEqual(field,opponents);else opponents=field;
    }
    await run("CK.freeze(true);CK.adv(45);CK.G().ents.find(e=>e.human).score=9;CK.endMatch();0");
    if(solo){
     const state=await run("CK.cup()");
     assert.equal(state.players.length,8);assert.equal(state.players[0].points,i*7);
     if(i>1)assert.equal(state.history.at(-1).map,i===2?'bog':'dungeon');
     if(i===3)assert.deepEqual(await run("CKCup.winners(CK.cup())"),['local:1']);
    }
    await sleep(310);
    const info=await inspect('#cupResults');
    assert.ok(info.buttons);rows.push({w,h,i,...info});await snap('round-'+i+'-'+w);
    if(i!==3){
     await click('[data-cup-focus="local:1-vote-1"]');
     await click('[data-cup-focus="local:1-ready"]');
     await click('[data-cup-focus="next"]');
    }else await click('#cupResults [data-back]');
   }
   console.log(w,rows.length);
  }
  if(!process.argv.includes('--baseline-65')){
   await size(1280,720);await openSoloLoss();await openCouch();
  }
 }else{
  for(const [w,h,n] of [[1280,720,1],[640,360,2],[390,844,3],[1280,720,4]]){
   await size(w,h);
   await run(`CK.toMenu();['custardia','rice','angel','custardia'].forEach((house,j)=>CK.saveProfile(j+1,{...CK.loadProfile(j+1),house}));CK.begin({map:'courtyard',mode:'ffa',humans:${n}});CK.freeze(true);CK.adv(48);CK.G().ents.find(e=>e.human).score=13;CK.endMatch();0`);
   await sleep(500);
   const info=await inspect('#end');
   assert.equal(info.focus,'againBtn');assert.equal(info.players,n);assert.deepEqual(info.outside,[]);assert.equal(info.cut,0);
   await snap('award-'+n);
   const alpha=await run(`(()=>{const d=document.getElementById('endCast').getContext('2d').getImageData(0,0,800,600).data;let area=0,top=600;for(let i=3;i<d.length;i+=4)if(d[i]>200){area++;top=Math.min(top,Math.floor(i/3200))}return {area,top}})()`);
   assert.ok(alpha.area>22000&&alpha.top>1,JSON.stringify(alpha));
   await click('#showPlaces');
   assert.equal(await run("document.querySelectorAll('#board li').length===Array.from(document.querySelectorAll('#board li')).filter(b=>b.offsetWidth).length"),true);
   await key('Escape',27);
   assert.equal(await run("!document.getElementById('end').hidden&&document.getElementById('showPlaces').getAttribute('aria-expanded')==='false'"),true);
   if(n===1){
    await click('#end .collectionReward button');
    assert.equal(await run('CK.loadProfile(1).cape'),'teaTowel');await snap('prize');
   }
   await click('#againBtn');assert.equal(await run('CK.G().ents.filter(e=>e.human).length'),n);
   rows.push({w,h,n,info,alpha});console.log(w,n,alpha);
  }
  await size(1280,720);await run('CK.toMenu();CK.freeze(false);0');await click('#tQuick');await click('#quickHorde');
  await run("CK.G().horde.phase='lost';CK.G().horde.completed=4;CK.G().horde.wave=5;CK.endMatch();0");await sleep(300);
  await snap('watch-loss');await click('#setupBtn');assert.ok(await run("!document.querySelector('#party.watch').hidden"));
 }
 fs.writeFileSync(path.join(OUT,'curtain.json'),JSON.stringify({rows,errors},null,2));assert.deepEqual(errors,[]);
};
