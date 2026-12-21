// Isolated profile. Matched views across releases plus current-only equip checks.
module.exports=async function({run,snap,send,sleep,errors,OUT}){
 const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
 const current=!process.argv.includes('--baseline-65'),report=[];
 const open=async key=>{await run('CK.toMenu();CK.freeze(false);document.getElementById('+JSON.stringify(key)+').click();0');await sleep(180)};
 const click=async css=>{await run(`(()=>{const b=document.querySelector(${JSON.stringify(css)});b.scrollIntoView({block:'nearest'});b.click()})()`);await sleep(300)};
 const press=async code=>{
  const key=code.slice(-1).toLowerCase();
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key,windowsVirtualKeyCode:key.toUpperCase().charCodeAt(0)});
  await sleep(310);
 };
 for(const [width,height] of [[1280,720],[640,360],[390,844],[1920,1080]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const suffix='-'+width;
  await open('tWardrobe');
  await click('[data-house-picker=wardrobe] [data-house=rice]');
  await click('[data-w=helm] [data-v=horned]');
  if(current)await click('[data-look=front]');
  await run("document.querySelector('#wardrobe .panel').scrollTop=0");
  await snap('horns'+suffix);
  const profile=await run('CK.loadProfile(1)');assert.equal(profile.house,'rice');assert.equal(profile.helm,'horned');
  if(current){
   const caption=await run("document.getElementById('wardFinish').textContent");assert.match(caption,/rice pudding/i);
   await click('[data-w=helm] [data-v=roosterCrown]');
   assert.deepEqual(await run('CK.loadProfile(1)'),profile);
   assert.equal(await run("document.getElementById('wardUndo').hidden"),false);
   await snap('crown'+suffix);
   await click('#wardUndo');
   assert.deepEqual(await run('CK.loadProfile(1)'),profile);
   await click('[data-look=back]');
   assert.equal(await run("document.querySelector('[data-look=back]').getAttribute('aria-pressed')"),'true');
  }
  await click('[data-w=cape] [data-v=plain]');
  await snap('cape'+suffix);
  await click('[data-w=who] [data-v="2"]');await click('[data-house-picker=wardrobe] [data-house=angel]');
  await click('[data-w=who] [data-v="1"]');
  assert.equal(await run('CK.loadProfile(2).house'),'angel');
  await run("document.getElementById('collectionGoals').scrollIntoView({block:'start'})");await sleep(200);await snap('collection'+suffix);
  await open('tFriends');await click('#tParty');
  await press('KeyF');await press('KeyJ');
  const joined=await run("CK.partySeats().filter(Boolean).map(x=>x.dev)");
  assert.deepEqual(joined,['kb1','kb2']);await sleep(280);await snap('pair'+suffix);
  if(current){
   await open('tFriends');await click('#friendsHorde');await press('KeyF');await press('KeyJ');
   const seats=await run("CK.partySeats().filter(Boolean).map(x=>x.dev)");assert.deepEqual(seats,joined);
   await sleep(260);await snap('watch'+suffix);
   await click('#partyHorde');
   const started=await run("({phase:CK.G().horde?.phase,humans:CK.G().ents.filter(p=>p.human).length})");assert.ok(started.phase);assert.equal(started.humans,2);
   await run('CK.toMenu();CK.partyLeave(0);CK.partyLeave(1);0');
  }
  report.push({width,height,joined,profile});console.log(width,joined,profile.helm);
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(OUT,'rooms.json'),JSON.stringify({report,errors},null,2));
};
