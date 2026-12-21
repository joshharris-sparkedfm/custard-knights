'use strict';
const assert=require('node:assert/strict');
// Use the same staged encounter in an older ASAR with --record-only.
// Only this QA probe reads pixels. The game composites directly from the atlas.
async function setup(mode){
 CK.toMenu();CK.setSeats(null);
 if(mode==='watch'){
  document.getElementById('tFriends').click();document.getElementById('friendsHorde').click();
  CK.partyJoin({dev:'kb1'});CK.partyJoin({dev:'kb2'});
  document.getElementById('partyHorde').click();CK.freeze(true);
  const s=CK.G().horde;s.wave=15;s.time=.001;CK.adv(1);s.show=0;
 }else if(mode==='story'){
  const a=CK.adventure;
  for(const k of CKCampaign.nodes)a.campaign.save.results[k.id]={spoons:[true,false,false],attempts:1};
  a.launch('rind',false);CK.freeze(true);await CKChapterArt.ready('rind');
 }else{
  CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(true);
 }
 const g=CK.G(),r=mode==='story'?CK.adventure.campaign.run:null;
 const a=r?.player||g.ents[0],b=r?.boss||g.horde?.boss||g.ents[1];
 const partner=mode==='watch'?g.ents[1]:null;
 for(const e of g.ents)if(![a,b,partner].includes(e))e.dead=true;
 g.clock=4;g.countdown=0;g.banner=null;g.shake=0;
 Object.assign(a,{x:654,y:407,face:0,vx:0,vy:0,inv:0,protect:0,blocking:true});
 Object.assign(b,{x:667,y:451,face:Math.PI,vx:0,vy:0,blocking:false,stun:0,charge:0,swing:0});
 if(r){Object.assign(b,{phase:0,step:'stalk'});CK.adventure.ui.refresh();}
 else if(partner)Object.assign(partner,{x:704,y:414,face:Math.PI,inv:0,protect:0});
 else {b.fx={giant:3};b.kit={...a.kit,helm:'riceGuard',plume:'feather'};}
 CK.draw();
 window.takeDepth=()=>{
  const start=CKArmour.stats().reveals||0;
  CK.draw();
  return {mode,renderer:CKArmour.stats().renderer,passes:(CKArmour.stats().reveals||0)-start};
 };
 window.timeDepth=()=>{
  const rig=CKArmour,original=rig.endFight;
  const calls=[];
  rig.endFight=function(){
   const t=performance.now();original();calls.push(performance.now()-t);
  };
  try{for(let i=0;i<28;i++)CK.draw();}finally{rig.endFight=original;}
  const ms=calls.slice(4).sort((a,b)=>a-b);
  return {mode,samples:ms.length,medianSubmitMs:ms[12],maxSubmitMs:ms.at(-1)};
 };
 window.probeDepth=()=>{
  const rig=CKArmour,canvas=document.createElement('canvas');
  canvas.width=canvas.height=240;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  function draw(e,x,y){
   c.save();c.translate(x,y);c.rotate(.05);c.scale(1.1,1.1);
   if(!rig.draw(c,e,23,false))throw Error('missing pose');
   c.restore();
  }
  function rgb(){return c.getImageData(0,0,240,240).data}
  function sample(hidden,ghost=false){
   c.clearRect(0,0,240,240);b.fx.ghost=ghost;
   rig.beginFight(c,[a]);
   if(hidden)draw(a,114,145);
   draw(b,121,167);
   if(!hidden)draw(a,114,145);
   const before=rgb();rig.endFight();const after=rgb();
   let changed=0,outside=0;
   for(let i=0;i<before.length;i+=4){
    const diff=Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]);
    if(diff>12){changed++;if(!before[i+3])outside++;}
   }
   return {changed,outside};
  }
  const back=sample(true),front=sample(false),ghost=sample(true,true);
  delete b.fx.ghost;
  b.x+=350;const far=takeDepth();
  return {back,front,ghost,far};
 };
 return true;
}
module.exports=async({errors,run,snap,sleep})=>{
 const record=process.argv.includes('--record-only');
 for(const mode of ['brawl','story','watch']){
  await run('('+setup+')("'+mode+'")');await sleep(300);
  const result=await run('takeDepth()');console.log(JSON.stringify(result));
  await snap(mode);
  if(record)continue;
  assert.equal(result.passes,mode==='watch'?2:1);
  console.log(JSON.stringify(await run('timeDepth()')));
  if(mode==='brawl'){
   const p=await run('probeDepth()');console.log(JSON.stringify(p));
   assert.ok(p.back.changed>200);
   assert.equal(p.back.outside+p.front.changed+p.ghost.changed+p.far.passes,0);
  }
 }
 assert.deepEqual(errors,[]);
};
