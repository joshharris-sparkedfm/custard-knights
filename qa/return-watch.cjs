// Pick explicit breaks in the isolated QA save. Use the normal wave-clear event and UI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({run,snap,send,sleep,OUT,errors})=>{
 const rows=[];
 const click=id=>'document.getElementById('+JSON.stringify(id)+').click();';
 const open=click('tQuick')+click('quickHorde');
 const key=async(code)=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:code.slice(3),code})};
 await run('CK.toMenu();'+open+'CK.freeze(true);0');
 for(const wave of [2,6,11,15]){
  const before=await run(`(()=>{
   const g=CK.G(),s=g.horde;
   if(${wave}>6&&!s.picks[6])CKHorde.choose(s,0);
   if(${wave}>11&&!s.picks[11])CKHorde.choose(s,2);
   Object.assign(s,{wave:${wave-1},phase:'attack',hens:[],pending:0,boss:null,wood:14});
   s.oven.hp=16;s.sites[0].hp=7;s.sites[2].hp=4;
   g.ents[0].score=8;g.ents[0].work=3;
   CK.adv(1);
   const snap=CKWatch.read([]);
   if(!snap||snap.id!==g.roundId||s.wave!==${wave})throw Error('No checkpoint');
   const result=[s.wave,s.oven.hp,s.wood,s.sites[0].hp,s.sites[0].max,s.sites[3].max,s.seed,g.roundId,s.picks,CKHorde.forecast(s)];
   s.wood=0;s.oven.hp=1;s.sites[0].hp=0;
   CK.toMenu();return result;
  })()`);
  await run(open+'0');await sleep(290);
  for(const [width,height] of (wave===15?[[1920,1080],[1280,720],[960,540],[640,360],[390,844]]:[[1280,720]])){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await sleep(280);
   const view=await run(`(()=>{
    const q=document.getElementById('ovenReturn'),b=document.getElementById('warmResume');
    return [!q.hidden,document.activeElement===b,q.scrollWidth-q.clientWidth,q.scrollHeight-q.clientHeight,b.getBoundingClientRect().bottom];
   })()`);
   assert.deepEqual(view.slice(0,4),[true,true,0,0]);
   assert.ok(view[4]<=height);
   await snap('wave-'+wave+'-'+width);
   rows.push({wave,width,view,before});
  }
  await run(click('warmNew')+'0');
  assert.equal(await run('CKWatch.read([]).state.wave'),wave);
  await run(click('warmResume')+'CK.freeze(true);0');
  const after=await run(`(()=>{
   const g=CK.G(),s=g.horde;
   if(g.ents[0].score!==8||g.ents[0].work!==3||s.phase!=='build')throw Error('Team not restored');
   return [s.wave,s.oven.hp,s.wood,s.sites[0].hp,s.sites[0].max,s.sites[3].max,s.seed,g.roundId,s.picks,CKHorde.forecast(s)];
  })()`);
  assert.deepEqual(before,after);
  console.log('Restored',wave,before.slice(1,6));
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run('CK.toMenu();'+click('tFriends')+click('friendsHorde')+'0');await sleep(180);
 await key('KeyF');await key('KeyJ');await sleep(160);
 await run(click('partyHorde')+'0');await sleep(230);
 await run('document.querySelector("#ovenReturn [data-back]").click();0');
 assert.equal(await run("!document.getElementById('party').hidden&&CK.partySeats().filter(Boolean).length===2"),true);
 await run(click('partyHorde')+click('warmResume')+'CK.freeze(true);CK.draw();0');
 assert.deepEqual(await run("(()=>{const g=CK.G();return [g.ents.filter(e=>e.human).length,g.horde.wave,g.horde.changedCrew,g.ents[0].score]})()"),[2,15,true,0]);
 await snap('crew-return');
 await run('CK.G().horde.oven.hp=0;CK.adv(1);0');
 assert.equal(await run('CKWatch.read([])'),null);
 await run(click('menuBtn')+open+'CK.freeze(true);Object.assign(CK.G().horde,{phase:"attack",pending:0});CK.adv(1);CK.toMenu();'+open+click('warmNew')+click('warmReplace')+'CK.freeze(true);0');
 assert.deepEqual(await run('[CK.G().horde.wave,CKWatch.read([])]'),[1,null]);
 for(const [wave,attack,cue] of [[1,false,'bakery'],[1,true,'factory'],[5,true,'marshal'],[10,true,'marshal'],[15,true,'marshal']]){
  const result=await run(`(()=>{
   const g=CK.G(),s=g.horde;
   Object.assign(s,{wave:${wave},time:${attack?0:25},phase:'build',hens:[],pending:0,boss:null});
   CK.adv(1);CK.freeze(false);
   document.getElementById('pauseBtn').click();
   if(document.getElementById('pause').hidden)throw Error('Cannot pause');
   document.getElementById('resumeBtn').click();
   CK.freeze(true);
   return CK.scoreCue();
  })()`);
  assert.equal(result,cue);console.log(wave,'restored score',cue);
 }
 assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(OUT,'recovery.json'),JSON.stringify({rows,errors},null,2));
 console.log('Crew, discard confirmation and terminal clean-up passed.');
};
