// Inspect actors built by the battle screen on a fixed close-up camera.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
module.exports=async({OUT,run,errors,sleep})=>{
 const older=process.argv.includes('--record-only');
 await run(`(()=>{
  CK.toMenu();
  const battle=CK.massBattle();battle.open();
  const api=battle.qa;
  api.startPractice({mode:'brawl',role:'ranger',teamSize:4});
  api.captureMode(true);
  const s=api.practiceState(),p=s.players.find(p=>!p.bot);
  for(const q of s.players)if(q!==p)q.alive=false;
  let staged;
  const original=CKArmour.prepare;
  CKArmour.prepare=function(cast,t,detail,options){
   if(!detail&&cast.some(e=>e.regimentRole&&e.human))staged={actor:cast.find(e=>e.regimentRole&&e.human),options};
   return original.apply(this,arguments);
  };
  window.sample=age=>{
   s.elapsed=3;const people=[];
   for(const role of Object.keys(CKMassBattle.roles)){
    Object.assign(p,{role,angle:1.05,vx:0,vy:0,attack:null,abilityCooldown:Math.max(0,CKMassBattle.roles[role].cooldown-age)});
    staged=null;api.captureStep(0);
    people.push(staged.actor);
   }
   const c=document.createElement('canvas');c.width=1200;c.height=340;
   const pen=c.getContext('2d');pen.fillStyle='#2e1b2d';pen.fillRect(0,0,c.width,c.height);
   original(people,3,true,{...staged.options,world:null,mounted:()=>''});
   people.forEach((e,i)=>{
    pen.setTransform(1,0,0,1,150+300*i,232);
    CKArmour.draw(pen,e,68,false);
    pen.fillStyle='#ffdb95';pen.textAlign='center';pen.font='22px "Lilita One", sans-serif';
    pen.fillText(['Shield bash','Power shot','Bomb','Heal'][i],0,85);
   });
   return {data:c.toDataURL().split(',')[1],pose:people.map(e=>[e.regimentRole,e.swing>0?e.swingKind:e.fired||null,e.storyRaise||0])};
  };
 })()`);
 await sleep(250);
 for(const age of [0,.08,.16,.30,.6]){
  const {data,pose}=await run('sample('+age+')');
  fs.writeFileSync(path.join(OUT,'cast-'+Math.round(age*100)+'.png'),Buffer.from(data,'base64'));
  console.log(age,JSON.stringify(pose));
  if(!older&&age===.08){
   assert.deepEqual(pose.map(w=>w[1]),['bash','bow','bombs',null]);
   assert(pose[3][2]>.2);
  }
  if(age===.6)assert(pose.every(w=>!w[1]&&!w[2]));
 }
 assert.deepEqual(errors,[]);
};
