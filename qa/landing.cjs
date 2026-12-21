'use strict';
const assert=require('node:assert/strict');
function approach(device,kind,trial,steps){
 CK.toMenu();CK.setSeats(null);
 const pad={index:0,id:'test',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const playingPad=device==='pad'||device==='customPad';
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>playingPad?[pad]:[]});
 CK.pollPads();CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});
 CK.setSeats([playingPad?{dev:'pad',idx:0}:{dev:'kb1'},{dev:'kb2'}]);CK.freeze(false);
 const g=CK.G(),[a,b,...rest]=g.ents,net=CK.NET;
 g.clock=3;g.pickups=[];g.hitstop=0;g.banner=null;
 for(const p of rest)Object.assign(p,{dead:true,respawn:50});
 for(const p of [a,b])Object.assign(p,{x:260,y:426,face:0,vx:0,vy:0,hitLock:0,inv:0,protect:0,stun:0,atkCd:0,wpn:null,fx:{},hp:3});
 b.x=458;b.face=Math.PI;b.kit={...a.kit,helm:'riceGuard',plume:'feather'};
 if(kind!=='sword')a.wpn={kind,lvl:1,ammo:4};
 if(trial==='reload')Object.assign(a,{fireCd:.63,fireSpan:.95,fired:kind,firedAt:g.clock-.32});
 if(trial==='held')a.fireCd=.1;
 if(trial==='spikes'){a.x=438;b.x=636;}
 if(trial==='mounted')a.fx.steve=4;
 const peer={peer:'runner',open:true,send:()=>{}},remote=device==='guest';
 if(remote){net.role='host';net.conns.set(peer.peer,peer);a.netId=peer.peer;delete net.latch[peer.peer];}
 const cuts=[],shots=[];
 let seq=0,ds=0,last=0,seen=0,down=false;
 for(let tick=0;tick<steps+(remote?6:0);tick++){
  const t=remote?tick-6:tick;
  const dash=t===3,guard=trial==='bash'&&t>=16&&t<21||trial==='cancel'&&t>=9&&t<21;
  const pressed=t>=0&&(trial==='held'?t<20:trial==='late'?t===28:trial==='bash'||trial==='land'?t===16:trial==='hold'||trial==='spikes'?t>=6&&t<48:trial==='again'?t===6||t===46:t===6);
  if(trial==='stun'&&t===9)a.stun=.2;
  if(trial==='focus'&&t===9){dispatchEvent(new Event('blur'));dispatchEvent(new Event('focus'));}
  if(remote){
   if(dash)ds++;
   if(pressed&&!down)seq++;
   down=pressed;
   if(t>=0){
    const cmd={t:'in',roundId:g.roundId,seq:tick+1,i:[0,0,+pressed,+dash,+guard,seq,ds,0]};
    CK.hostRecv(peer,cmd);CK.hostRecv(peer,cmd);
   }
  }else if(playingPad){
   [pressed,dash,guard].forEach((p,i)=>Object.assign(pad.buttons[device==='customPad'?[3,5,1][i]:i],{pressed:p,value:+p}));
   CK.pollPads();
  }else{
   if(device==='customKeys'){CK.keys.KeyR=dash;CK.keys.KeyQ=pressed;}
   else{CK.keys.KeyG=dash;CK.keys.KeyH=guard;CK.keys.KeyF=pressed;}
  }
  if(g.hitstop>0)g.hitstop-=1/60;
  else CK.adv(1);
  if(a.strikeId&&a.strikeId!==last){last=a.strikeId;cuts.push([t,a.swingKind]);}
  if(g.stats.shots.h>seen){seen=g.stats.shots.h;shots.push(t);}
 }
 if(remote){net.conns.delete(peer.peer);net.role=null;delete net.inputs[peer.peer];delete net.latch[peer.peer];a.netId=null;}
 CK.keys.KeyF=CK.keys.KeyG=CK.keys.KeyH=CK.keys.KeyQ=CK.keys.KeyR=false;
 CK.freeze(true);CK.draw();
 return {device,kind,trial,cuts,shots,hp:b.hp,ammo:a.wpn?.ammo,fireCd:a.fireCd,dashes:g.stats.dashes,x:Math.round(a.x),pose:a.swing>0?a.swingKind:'ready'};
}
function ranger(held){
 CK.toMenu();CK.setSeats(null);document.getElementById('tFactionBattle').click();
 const qa=CK.massBattle().qa;
 qa.startPractice({teamSize:50,mode:'siege',role:'ranger'});qa.captureMode(true);
 const s=qa.practiceState(),a=s.players.find(p=>!p.bot),b=s.players.find(p=>p.team!==a.team);
 for(const p of s.players){
  p.bot=false;p.alive=p===a||p===b;p.respawn=50;p.protection=0;
  if(p!==a)p.humanId=p.id;
 }
 Object.assign(a,{x:1000,y:900,angle:0});Object.assign(b,{x:1192,y:900,angle:Math.PI,hp:130,maxHp:130});
 const actions=[];
 for(let t=0;t<(held?86:52);t++){
  const old=a.attack;
  qa.captureStep(1/60,{[a.humanId]:{aimX:1,attack:held?t<72:t>=6,dash:t===(held?44:3)},[b.humanId]:{aimX:-1}});
  if(a.attack&&old!==a.attack)actions.push(a.attack.kind);
 }

 return {held,actions,hp:b.hp,slots:s.players.length};
}
module.exports=async({run,snap,errors,sleep,send})=>{
 const record=process.argv.includes('--record-only');
 const fight=(d,k,t,n=52)=>run('('+approach+')('+JSON.stringify(d)+','+JSON.stringify(k)+','+JSON.stringify(t)+','+n+')');
 const rows=[];
 for(const kind of ['bow','crossbow','cannon','bombs','croissant','ak47','sword']){
  for(const device of ['keys','pad','guest'])rows.push(await fight(device,kind,'tap'));
 }
 for(const trial of ['held','spikes','cancel','stun','focus','bash','hold','land','late','again','mounted','reload'])
  rows.push(await fight('keys','crossbow',trial,trial==='reload'?21:62));
 for(const row of rows)console.log(JSON.stringify(row));
 for(const [label,t] of [['dash',11],['blade',18],['back',37]]){
  await fight('keys','crossbow','tap',t);await sleep(150);await run('CK.draw();0');await snap(label);
 }
 const fields=[];
 for(const held of [false,true]){
  const r=await run('('+ranger+')('+held+')');fields.push(r);
  console.log(JSON.stringify(r));
 }
 if(!record){
  await run(`(()=>{
   const c=CK.controls();
   for(const k of ['kb1','solo']){c.keyboard[k].atk=['KeyQ'];c.keyboard[k].dash=['KeyR'];}
   c.pads[0]={atk:[3],dash:[5],block:[1],shout:[0]};
   localStorage.setItem(CKControls.KEY,JSON.stringify(c));return true;
  })()`);
  await send('Page.reload',{ignoreCache:true});await sleep(1200);
  for(const d of ['customKeys','customPad']){
   const row=await fight(d,'crossbow','tap');console.log(JSON.stringify(row));rows.push(row);
  }
 }
 assert.deepEqual(errors,[]);
 if(record)return;
 for(const r of rows){
  const msg=JSON.stringify(r),skip=['held','spikes','stun','cancel','late','focus'].includes(r.trial);
  assert.equal(r.dashes,1,msg);
  assert.deepEqual(r.cuts.map(c=>c[1]),skip?[]:[r.trial==='bash'?'bash':'stab'],msg);
  const shot=['held','late','again'].includes(r.trial);
  assert.equal(r.shots.length,shot?1:0,msg);
  if(shot)assert.ok(r.shots[0]>=13,msg);
  if(r.kind!=='sword')assert.equal(r.ammo,shot?3:4,msg);
  if(r.trial==='tap'){assert.equal(r.hp,2,msg);assert.equal(r.cuts[0][0],13,msg);}
  if(r.trial==='reload')assert.ok(r.fireCd>.2&&r.fireCd<.4,msg);
 }
 assert.deepEqual(fields[0].actions,['stab']);assert.ok(fields[0].hp<130);
 assert.deepEqual(fields[1].actions,['arrow','arrow']);
};
