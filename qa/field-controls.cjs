'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
// Compare the same held trigger, one-frame dash and shield changes at 60 Hz.
// Isolate one seat for command timing, then play with a full field in the UI.
function exercise(){
 function quick(bow){
  CK.toMenu();CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(false);
  const g=CK.G(),[me,...bots]=g.ents;
  for(const b of bots)Object.assign(b,{dead:true,respawn:99});
  Object.assign(me,{x:450,y:430,face:0,wpn:bow?{kind:'bow',lvl:1,ammo:30}:null});
  const step=(press,guard,dash,n)=>{
   CK.keys.Space=press;CK.keys.KeyE=guard;CK.keys.ShiftLeft=dash;CK.adv(n);
  };
  if(bow){
   step(true,false,false,48);
   const ammo=me.wpn.ammo;
   step(true,true,false,21);
   const held=me.blocking&&me.swing<=0;
   step(true,false,false,32);
   const quiet=me.wpn.ammo===ammo;
   step(false,false,false,1);
   step(true,false,false,1);
   const fresh=me.wpn.ammo===ammo-1;
   step(false,false,false,1);return {held,quiet,fresh};
  }
  step(true,false,false,60);step(true,false,true,1);step(true,false,false,14);
  step(false,false,false,1);
  return {heavy:me.swingKind==='heavy'&&me.swing>0,long:me.heavyReach===true,still:me.dashCd<=0};
 }
 const reference=[quick(false),quick(true)];CK.freeze(true);CK.toMenu();
 const rows=[];
 for(const size of [4,20,50])for(const mode of ['brawl','ctf','siege'])for(const role of ['vanguard','ranger','support','engineer']){
  const s=CKMassBattle.create({teamSize:size,mode,seed:23}),me=s.players[0],blade=CKControls.swordInput();
  for(const p of s.players)Object.assign(p,{bot:false,humanId:p.id,alive:false,respawn:99});
  Object.assign(me,{role,alive:true,protection:0,x:1000,y:900,angle:0});
  let arrows=0,bashes=0;
  const step=(attack,guard,dash,n)=>{
   while(n-->0){
    const last=me.attack,cmd=blade.sample({attack,guard,dash,aimX:1},s.elapsed,me);
    CKMassBattle.step(s,1/60,{[me.id]:cmd});
    if(me.attack&&me.attack!==last){
     arrows+=+(me.attack.kind==='arrow');bashes+=+(me.attack.kind==='bash');
    }
   }
  };
  let checks;
  if(role==='ranger'){
   step(true,false,false,48);const before=arrows;
   step(true,true,false,21);const held=me.guarding&&!me.attack&&!bashes;
   step(true,false,false,32);const quiet=arrows===before;
   step(false,false,false,1);step(true,false,false,1);
   checks={held,quiet,fresh:arrows===before+1};
  }else{
   step(true,false,false,60);step(true,false,true,1);step(true,false,false,14);
   step(false,false,false,1);
   checks={heavy:me.attack?.kind==='heavy',long:me.attack?.releaseCharge>=.35,still:me.dashCooldown<=0};
  }
  rows.push({role,mode,size,checks});
 }
 return {reference,rows};
}
function poses(mount){
 const c=document.createElement('canvas');c.width=8*320;c.height=3*268;
 const pen=c.getContext('2d',{willReadFrequently:true}),rows=[];
 for(const [j,charge] of [0,.18,.6].entries()){
  const actors=Array.from({length:8},(_,i)=>CK.mkKnight({id:i+1,face:i*Math.PI/4,charge,
   house:['custardia','rice','angel'][i%3],blade:'steel',color:'#d25335'}));
  if(!CKArmour.prepare(actors,1,true,{mounted:()=>mount,winner:()=>false,beat:CK.combatBeat}))throw Error('draw');
  for(const [i,e] of actors.entries()){
   const x=i*320,y=j*268;
   pen.setTransform(1,0,0,1,x+160,y+208);
   if(!CKArmour.draw(pen,e,mount?39:47,false))throw Error('sword');
   const {data}=pen.getImageData(x,y,320,268);
   let edge=0,area=0;
   for(let k=0;k<320*268;k++)if(data[k*4+3]>20){
    if(k<320||k>=320*267||k%320===0||k%320===319)edge++;
    area++;
   }
   rows.push({j,i,area,edge});
  }
 }
 pen.resetTransform();pen.globalCompositeOperation='destination-over';pen.fillStyle='#35212c';pen.fillRect(0,0,c.width,c.height);
 return {img:c.toDataURL().split(',')[1],bad:rows.filter(r=>r.area<1000||r.edge)};
}
module.exports=async({OUT,run,errors,send,snap,sleep})=>{
 const report=await run('('+exercise+')()');
 fs.writeFileSync(path.join(OUT,'controls.json'),JSON.stringify(report,null,2));
 const failures=report.rows.filter(r=>!Object.values(r.checks).every(Boolean));
 console.log('Quick Brawl',JSON.stringify(report.reference),'Field',report.rows.length,'failed',failures.length);
 console.log('samples',JSON.stringify(report.rows.slice(0,2)));
 const bad=[];
 for(const mount of ['','pony','steve']){
  const row=await run('('+poses+')('+JSON.stringify(mount)+')');
  fs.writeFileSync(path.join(OUT,(mount||'foot')+'.png'),Buffer.from(row.img,'base64'));
  bad.push(...row.bad);console.log(mount||'foot',row.bad.length);
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await run("document.getElementById('tFactionBattle').click();CK.massBattle().qa.startPractice({mode:'siege',teamSize:50,role:'vanguard'});0");
 await sleep(400);
 const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':'Shift'});
 await key('Space',true);
 const read=()=>run("(()=>{const s=CK.massBattle().snapshot(),p=s.players.find(b=>!b.bot);return [s.players.length,p.charge,p.dashing,p.attack?.kind,document.querySelector('.ck-battle-bottom').textContent]})()");
 let ready;
 for(let i=0;i<60;i++){await sleep(65);ready=await read();if(ready[1]>.48)break}
 await snap('charged');await key('ShiftLeft',true);await sleep(86);await key('ShiftLeft',false);await sleep(54);
 const after=await read();await snap('dash');await key('Space',false);
 console.log('live',ready.slice(0,4),after.slice(0,4));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.ok(report.reference.every(checks=>Object.values(checks).every(Boolean)));
 assert.deepEqual(bad,[]);assert.deepEqual(failures,[]);assert.equal(ready[0],100);
 assert.ok(ready[1]>.35&&after[1]>=ready[1]&&!after[2]&&after[4].includes('Full reach'));
};
