'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
// Drive real local input at 60 Hz with no human progress or online connection.
function exercise(){
 CK.toMenu();CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(false);
 const g=CK.G(),me=g.ents[0],other=g.ents[1],rows=[];
 for(const e of g.ents.slice(1)){e.stun=100;e.inv=100;e.x=760;e.y=440;}
 g.pickups=[];g.pads=[];g.hitstop=0;
 function ready(kind){
  Object.assign(me,{x:390,y:430,vx:0,vy:0,face:0,guard:1.5,guardLock:0,atkWas:false,atkBuf:0,fireCd:0,
   wpn:kind?{kind,lvl:1,ammo:3}:null,inv:0,protect:0,slip:0,stun:0,swing:0,atkCd:0,bashCd:0,charge:0,holdT:0,
   blocking:false,blockAge:99,waitForTrigger:false,hp:3});
  g.bombs=[];g.proj=[];g.hitstop=0;
 }
 function step(swing,guard,n=1){CK.keys.Space=swing;CK.keys.KeyE=guard;CK.adv(n);}
 for(const kind of ['bow','crossbow','croissant','bombs','cannon','ak47']){
  ready(kind);step(true,true);
  const bash=me.swing>0&&me.swingKind==='bash'&&!me.blocking&&me.wpn?.ammo===3;
  step(true,false,20);const noLeak=me.wpn?.ammo===3;
  step(false,false,4);step(true,false);const next=me.wpn?.ammo===2;
  ready(kind);me.fireCd=.1;step(true,false);step(false,false,10);
  const buffered=me.wpn?.ammo===2;
  ready(kind);me.fireCd=.34;step(true,false);step(false,false,22);
  const expired=me.wpn?.ammo===3;
  ready(kind);me.fireCd=.1;step(true,false);step(false,true,8);step(false,false,5);
  const cancel=me.wpn?.ammo===3;
  ready(kind);me.bashCd=1;step(true,true);step(false,false,5);
  const cooling=me.wpn?.ammo===3&&me.swing<=0;
  rows.push({kind,bash,noLeak,next,buffered,expired,cancel,cooling});
 }
 const turns=[];
 for(const k of ['arrow','bolt','croissant','blob','bullet']){
  for(const age of [0,.24]){
   ready(null);me.face=.52;me.blocking=age>0;me.blockAge=age;
   const p={k,x:me.x+30,y:me.y,vx:-600,vy:0,r:6,life:1,owner:other,lvl:1,hit:[]};
   g.proj=[p];step(false,true);
   turns.push({k,age,owner:p.owner===me,speed:Math.hypot(p.vx,p.vy),angle:Math.atan2(p.vy,p.vx),face:me.face});
  }
 }
 step(false,false);CK.freeze(true);
 return {rows,turns};
}
// Stage a three-way exchange on the real arena. The game decides where
// the bolt goes and which rival takes the hit. Only the camera is zoomed.
function volley(){
 CK.toMenu();CK.begin({mode:'ffa',map:'courtyard',humans:2,chaosSpeed:'simple'});CK.freeze(false);
 const g=CK.G(),[shield,archer,third]=g.ents;
 for(const [i,e] of g.ents.entries())Object.assign(e,{x:800+i*35,y:380,stun:1,inv:0,protect:0,spot:0,vx:0,vy:0});
 Object.assign(shield,{name:'Pip',x:218,y:450,face:-.65,stun:0,house:'custardia',color:'#ce4137'});
 Object.assign(archer,{name:'Bran',x:455,y:450,face:Math.PI,stun:0,house:'rice',color:'#329da1',wpn:{kind:'crossbow',lvl:1,ammo:4}});
 Object.assign(third,{name:'Alf',x:352,y:365,face:2.55,house:'angel',color:'#c44178',stun:0});
 third.human=3;
 g.pads=[];g.pickups=[];g.proj=[];g.bombs=[];g.tips=[];
 CK.zoom(2.4,335,369);
 CK.fire(archer);
 CK.adv(8);CK.keys.KeyH=true;
 CK.adv(6);CK.draw();
 const bolt=g.proj[0];
 const shot={returned:bolt?.owner===shield,angle:bolt&&Math.atan2(bolt.vy,bolt.vx)};
 shot.view=document.getElementById('game').toDataURL().split(',')[1];
 CK.adv(9);CK.keys.KeyH=false;CK.freeze(true);
 shot.hp=[shield.hp,archer.hp,third.hp];
 return shot;
}
module.exports=async({run,OUT,errors})=>{
 const report=await run('('+exercise+')()');
 fs.writeFileSync(path.join(OUT,'shield.json'),JSON.stringify(report,null,2));
 console.log(report.rows.map(({kind,...checks})=>[kind,Object.values(checks).filter(Boolean).length]));
 console.log(report.turns.map(t=>[t.k,t.age,t.owner,t.angle]));
 const {view,...shot}=await run('('+volley+')()');
 fs.writeFileSync(path.join(OUT,'return.png'),Buffer.from(view,'base64'));
 console.log('volley',shot);
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.ok(shot.returned&&Math.abs(shot.angle+.65)<.001,JSON.stringify(shot));
 assert.deepEqual(shot.hp,[3,3,2]);
 for(const {kind,...checks} of report.rows)for(const [name,ok] of Object.entries(checks))assert.ok(ok,kind+' '+name);
 for(const t of report.turns){
  assert.ok(t.owner&&Math.abs(t.speed-600)<.001,JSON.stringify(t));
  assert.ok(Math.abs(t.angle-(t.age||t.k==='bullet'?0:.52))<.001,JSON.stringify(t));
 }
};
