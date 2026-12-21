'use strict';
const assert=require('node:assert/strict');
// Use the normal input readers and fixed steps. Count real-time ticks
// during impact freezes too, when a short tap can otherwise disappear.
function chase(device,caseName,steps){
 CK.toMenu();CK.setSeats(null);
 const pad={index:0,id:'test',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const playingPad=device==='pad';
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>playingPad?[pad]:[]});
 CK.pollPads();CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});
 CK.setSeats([playingPad?{dev:'pad',idx:0}:{dev:'kb1'},{dev:'kb2'}]);CK.freeze(false);
 const g=CK.G(),[a,b,...rest]=g.ents,net=CK.NET;
 g.clock=3;g.pickups=[];g.hitstop=0;
 for(const p of rest)Object.assign(p,{dead:true,respawn:50});
 for(const p of [a,b])Object.assign(p,{x:270,y:430,face:0,vx:0,vy:0,hitLock:0,inv:0,protect:0,stun:0,atkCd:0,wpn:null,fx:{},hp:3});
 b.x+=caseName==='miss'?155:56;b.face=Math.PI;
 const peer={peer:'traveller',open:true,send:()=>{}},remote=device==='guest';
 if(remote){net.role='host';net.conns.set(peer.peer,peer);a.netId=peer.peer;delete net.latch[peer.peer];}
 const keys=(code,down)=>canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const canvas=document.getElementById('game'),rect=canvas.getBoundingClientRect();
 const mouse=(down,button=0)=>canvas.dispatchEvent(new MouseEvent(down?'mousedown':'mouseup',{button,bubbles:true,
  clientX:rect.left+rect.width*.89,clientY:rect.top+rect.height*.52}));
 const charged=caseName==='away'||caseName==='heavy';
 const cuts=[],hp=[],presses=charged?[0]:caseName==='cancel'||caseName==='miss'?[0,11]:caseName==='single'?[0]:caseName==='freeze'?[0,6,38]:[0,11,42];
 let number=0,last=0,prev=b.hp;
 for(let t=0;t<steps;t++){
  const frame=remote?t-6:t;
  const press=presses.includes(frame),move=frame>=0&&caseName!=='miss'&&b.x-a.x>48;
  const holding=charged&&frame>=0&&frame<52;
  if(frame===52&&caseName==='away'&&!remote){dispatchEvent(new Event('blur'));dispatchEvent(new Event('focus'));}
  const guard=caseName==='cancel'&&frame>=19&&frame<23;
  if(remote){
   if(press)number++;
   if(frame>=0){
    const cmd={t:'in',roundId:g.roundId,seq:t+1,menu:frame>=52&&caseName==='away',i:[+move,0,+(press||holding),0,+guard,number,0,0]};
    CK.hostRecv(peer,cmd);CK.hostRecv(peer,cmd);
   }
  }else if(playingPad){
   pad.axes[0]=+move;Object.assign(pad.buttons[0],{pressed:press,value:+press});CK.pollPads();
  }else{
   CK.keys.KeyD=move;CK.keys.KeyH=guard;CK.keys.KeyF=holding;
   if(press&&!charged){
    if(device==='mouse'){mouse(true);mouse(false);}
    else{keys('KeyF',true);keys('KeyF',false);}
   }
  }
  if(g.hitstop>0)g.hitstop-=1/60;
  else CK.adv(1);
  if(a.strikeId&&last!==a.strikeId){cuts.push([t,a.swingKind,a.cutStep]);last=a.strikeId;}
  if(b.hp!==prev){hp.push([t,b.hp]);prev=b.hp;}
 }
 if(remote){net.conns.delete(peer.peer);net.role=null;delete net.inputs[peer.peer];delete net.latch[peer.peer];a.netId=null;}
 CK.keys.KeyD=CK.keys.KeyH=false;CK.freeze(true);CK.draw();
 return {device,caseName,cuts,hp,x:Math.round(a.x),target:Math.round(b.x),score:a.score};
}
function front(){
 CK.toMenu();CK.setSeats(null);document.getElementById('tFactionBattle').click();
 const qa=CK.massBattle().qa;
 qa.startPractice({teamSize:50,mode:'siege',role:'vanguard'});qa.captureMode(true);
 const s=qa.practiceState(),a=s.players.find(p=>!p.bot),b=s.players.find(p=>p.team!==a.team);
 for(const p of s.players){
  p.bot=false;p.alive=p===a||p===b;p.respawn=50;p.protection=0;
  if(p!==a)p.humanId=p.id;
 }
 const step=attack=>qa.captureStep(1/60,{[a.humanId]:{aimX:1,attack,moveX:1},[b.humanId]:{aimX:-1,moveX:.46}});
 Object.assign(a,{x:1000,y:900,angle:0});Object.assign(b,{x:1050,y:900,angle:Math.PI,hp:130,maxHp:130});
 const starts=[],hits=[];
 for(let t=0;t<58;t++){
  const prior=a.attack,hp=b.hp;
  step([0,6,31].includes(t));
  if(a.attack&&a.attack!==prior)starts.push(t);
  if(b.hp<hp)hits.push(t);
 }
 Object.assign(a,{buffer:.3,heavyBuffer:.19,charge:.45,dashBuffer:.1});
 dispatchEvent(new Event('blur'));
 const cleared=[a.buffer,a.heavyBuffer,a.charge,a.dashBuffer];
 dispatchEvent(new Event('focus'));
 return {starts,hits,cleared,slots:s.players.length};
}
module.exports=async({run,send,sleep,snap,errors})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 const runFight=async(d,c,n=88)=>run('('+chase+')('+JSON.stringify(d)+','+JSON.stringify(c)+','+n+')');
 const rows=[];
 for(const [device,kind] of [['keys','next'],['pad','next'],['mouse','next'],['guest','next'],['keys','cancel'],['keys','miss'],['keys','single'],['keys','freeze'],['mouse','freeze'],['keys','away'],['guest','away'],['keys','heavy'],['guest','heavy']]){
  const r=await runFight(device,kind);rows.push(r);console.log(JSON.stringify(r));
 }
 await runFight('keys','next',74);await sleep(350);await run('CK.draw();0');await snap('duel');
 const siege=await run('('+front+')()');console.log('siege',JSON.stringify(siege));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.deepEqual(siege,{starts:[0,25,50],hits:[3,28,53],cleared:[0,0,0,0],slots:100});
 for(const row of rows){
  if(row.caseName==='heavy'){assert.deepEqual(row.cuts.map(c=>c[1]),['light','heavy']);continue;}
  const chain=['next','freeze'].includes(row.caseName);
  assert.deepEqual(row.cuts.map(c=>c[2]),chain?[1,2,3]:[1],row.device+' '+row.caseName);
  if(chain){assert.deepEqual(row.cuts.map(c=>c[0]),row.device==='guest'?[6,36,66]:[0,30,60]);assert.equal(row.score,1);assert.ok(row.target>350);}
 }
};
