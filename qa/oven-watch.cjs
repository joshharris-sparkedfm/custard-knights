// Isolated UI and fixed-step rehearsal. Boss close-ups use explicit wave selection.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,errors,send,run,snap,sleep,software})=>{
 const click=id=>"document.getElementById('"+id+"').click();";
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
 const key=async(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code.startsWith('Key')?code.slice(-1).toLowerCase():code==='Space'?' ':code});
 const data={views:[],errors};
 const view=async name=>{
  const snapshot=await run(`(()=>{CK.draw();const g=CK.G(),s=g.horde;return {wave:s.wave,phase:s.phase,oven:s.oven.hp,hens:s.hens.length,wood:s.wood,boss:s.boss?.name,renderer:CKArmour.stats().renderer,errors:CKArmour.stats().fault}})()`);
  data.views.push({name,...snapshot});console.log(name,JSON.stringify(snapshot));
  assert.equal(snapshot.renderer,software?'fallback':'webgl2');
  await snap(name);
 };
 if(process.argv.includes('--end-crew')){
  for(let n=1;n<=4;n++){
   await run("CK.toMenu();"+click('tQuick')+click('quickHorde')+"CK.freeze(true);0");
   // Stage populated rosters solely to study the final composition.
   const code=`(()=>{
    const g=CK.G(),s=g.horde;
    for(let j=0;j<4;j++)Object.assign(g.ents[j],{human:j<${n}?j+1:0,work:4+j,score:51+j*3});
    Object.assign(s,{phase:'attack',wave:15,hens:[],pending:0,boss:null,builds:6,repairs:12,kills:299});
    CK.adv(1);return !document.getElementById('end').hidden;
   })()`;
   assert.equal(await run(code),true);await sleep(2150);
   await view('served-'+n);
   assert.deepEqual(await run("[!!document.querySelector('#displayFailure'),CKArmour.stats().cpuFault||'',document.getElementById('ovenLine').hidden]"),[false,'',false]);
  }
  assert.deepEqual(errors,[]);return;
 }
 await run("CK.toMenu();"+click('tQuick')+"0");
 await sleep(310);await snap('door');
 await run(click('quickHorde')+"CK.freeze(true);CK.adv(5);0");
 await view('build');
 if(process.argv.includes('--hearth')){
  const baseline=process.argv.includes('--record-only');
  const check=await run(`(async()=>{
   const g=CK.G(),s=g.horde,p=s.oven,a=CKWatch.hearth;
   if(a)await a.decode();
   const c=document.createElement('canvas');c.width=1200;c.height=1080;
   const pen=c.getContext('2d');pen.fillStyle='#231928';pen.fillRect(0,0,c.width,c.height);
   const states=[],draw=pen.drawImage.bind(pen);let cell;
   pen.drawImage=(img,x,y,...args)=>{
    if(a&&img===a)cell=[x/384,y/384];
    draw(img,x,y,...args);
   };
   for(const [j,hp] of [36,24,11,0].entries()){
    s.phase=hp?'attack':'lost';p.hp=hp;
    for(let i=0;i<4;i++){
     cell=null;
     s.heat=i===3?.23:0;
     pen.setTransform(1.55,0,0,1.55,150+300*i-p.x*1.55,199+270*j-p.y*1.55);
     const t=i*.13;
     if(CKWatch.props(g).includes(p))CKWatch.paintProp(pen,g,p,t);
     states.push(cell);
    }
   }
   p.hp=11;s.phase='build';s.heat=0;s.wood=10;
   const repair=CKHorde.build(s,p);
   pen.setTransform(1,0,0,1,-1000,-1000);
   CKWatch.paintProp(pen,g,p,0);
   const fixed=[repair,p.hp,s.wood,cell];
   p.hp=36;CKHorde.start(s);s.spawnIn=55;
   return {png:location.protocol==='file:'?null:c.toDataURL().split(',')[1],states,fixed};
  })()`);
  if(check.png)fs.writeFileSync(path.join(OUT,'hearth.png'),Buffer.from(check.png,'base64'));
  if(!baseline){
   assert.deepEqual(check.fixed,[true,19,7,[0,1]]);
   assert.deepEqual(check.states,Array.from({length:16},(_,i)=>[i%4,Math.floor(i/4)]));
  }
  for(const n of [36,24,11]){
   await run('CK.G().horde.oven.hp='+n+';0');
   await view('hearth-'+n);
  }
  assert.deepEqual(errors,[]);return;
 }
 await run("CK.G().horde.wave=15;CK.G().horde.oven.hp=9;CK.draw();0");await view('forecast');
 await run("CK.G().horde.wave=1;CK.G().horde.oven.hp=36;0");
 const first=await run(`(()=>{
  const g=CK.G(),s=g.horde;
  if(!s||g.ents.length!==4||g.ents.filter(e=>e.human).length!==1)throw Error('Wrong party');
  const e=g.ents[0];e.x=474;e.y=240;e.face=0;e.swingKind='light';e.swingDur=.28;e.swing=.27;e.hitSet=[];
  CK.adv(22);return {wood:s.wood,wall:s.sites[0].hp};
 })()`);
 assert.deepEqual(first,{wood:7,wall:12});
 await run("CK.G().horde.time=.03;CK.adv(240);0");await view('wave');
 await run("CK.G().ents[0].x=466;CK.G().ents[0].y=240;CK.draw();0");await view('stoke-hint');
 await run("CK.freeze(false);0");
 await key('KeyE',true);await run("CK.adv(4);0");await key('Space',true);
 const stoked=await run(`(()=>{
  const g=CK.G(),s=g.horde;
  CK.adv(14);CK.freeze(true);
  return {wood:s.wood,fuel:s.sites[0].fuel,stokes:s.stokes};
 })()`);
 await key("Space",false);await key("KeyE",false);
 assert.deepEqual(stoked,{wood:6,fuel:3,stokes:1});data.stoked=stoked;await view('stoke');

 for(const wave of [5,10,15]){
  await run(`CK.G().horde.wave=${wave};Object.assign(CK.G().horde,{time:.02,phase:'build',hens:[],boss:null});CK.adv(228);0`);
  await view('boss-'+wave);
  if(wave===15){
   await run("document.getElementById('cSprites').click();CK.adv(4);CK.draw();0");
   assert.equal(await run("CKArmour.has(CK.G().horde.boss)"),true);
   await view('classic');
   await run("document.getElementById('cSprites').click();CK.draw();0");
  }
 }
 for(const choice of [1,3]){
  const wave=choice===1?6:11;
  await run(`(()=>{
   const g=CK.G(),s=g.horde,e=g.ents[0];
   Object.assign(s,{phase:'build',wave:${wave},completed:${wave-1},time:30,hens:[],pending:0,boss:null,shots:[],show:0});
   Object.assign(e,{x:795,y:548,swing:0,face:0,stun:0,atkCd:0,dashAtkT:0,bashCd:0,atkWas:false,blocking:false});
   CK.adv(3);CK.draw();
  })()`);
  await view('recipe-'+wave);
  await run("CK.G().ents[0].x=868;CK.freeze(false);0");
  await key('Space',true);await run('CK.adv(18);CK.freeze(true);0');await key('Space',false);
  assert.equal(await run("CK.G().horde.picks["+wave+"]"),choice===1?'cream':'brew');
 }
 data.recipes=await run("CK.G().horde.picks");
 await run("Object.assign(CK.G().horde,{phase:'attack',wave:15});CK.G().horde.oven.hp=0;CK.adv(1);0");await view('lost');
 assert.equal(await run("CK.G().winners.length"),0);
 await run(click('againBtn')+"CK.freeze(true);CK.adv(1);0");
 assert.equal(await run("CK.G().horde.wave"),1);
 await run("Object.assign(CK.G().horde,{phase:'attack',wave:15,hens:[],pending:0,boss:null});CK.adv(1);0");await view('won');
 assert.equal(await run("CK.G().winners.length"),4);
 await run(click('menuBtn')+click('tFriends')+click('friendsHorde')+"0");await sleep(260);await snap('party');

 for(const code of ['KeyF','KeyJ']){await key(code,true);await key(code,false)}
 await sleep(220);await snap('joined');
 const seats=await run("CK.partySeats().map(x=>x?.dev||null)");
 console.log('seats',seats);data.seats=seats;
 assert.deepEqual(seats,['kb1','kb2',null,null]);
 await run(click('partyHorde')+'0');await sleep(120);
 const positions=()=>run('CK.G().ents.filter(e=>e.human).map(e=>e.x)');
 const initial=await positions();
 const colours=await run("CK.G().ents.filter(e=>e.human).map(e=>e.color)");
 assert.equal(new Set(colours).size,2);data.colours=colours;
 await key('KeyA',true);await key('ArrowRight',true);await sleep(235);
 const moved=await positions();
 await key('KeyA',false);await key('ArrowRight',false);
 data.travel={initial,moved};console.log(JSON.stringify(data.travel));
 assert.equal(initial.length,2);
 assert.ok(moved[0]<initial[0]-5&&moved[1]>initial[1]+5,'Both players moved');
 await run('CK.freeze(true);CK.G().horde.time=.001;CK.adv(420);0');await view('together');
 await run("CK.toMenu();"+click('tQuick')+click('quickStart')+"CK.freeze(true);CK.adv(60);CK.draw();0");
 assert.equal(await run("!CK.G().horde&&CK.G().ents.length===8"),true);
 fs.writeFileSync(path.join(OUT,'check.json'),JSON.stringify(data,null,2));
 assert.deepEqual(errors,[]);
};
