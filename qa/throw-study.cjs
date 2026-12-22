'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function study(){
 CK.toMenu();CK.setSeats(null);CK.begin({mode:'ffa',map:'courtyard',humans:1,chaosSpeed:'simple'});CK.freeze(true);
 const canvas=document.createElement('canvas');canvas.width=6*208;canvas.height=4*198;
 const c=canvas.getContext('2d'),frames=[];
 const options={mounted:e=>e.ride,winner:()=>false,beat:CK.combatBeat};
 for(const [j,[kind,ride,ammo]] of [['bombs','',3],['croissant','',1],['bombs','pony',1],['croissant','steve',3]].entries()){
  const span=kind==='bombs'?.6:.9;
  const actor=CK.mkKnight({human:1,id:2,face:.54,kit:{helm:'great',visor:'closed',metal:'steel',plume:'feather'},house:j%2?'rice':'custardia',ride});
  for(const [i,age] of [-.01,0,.055,.15,.24,span].entries()){
   Object.assign(actor,{wpn:age<0||ammo>1?{kind,lvl:1,ammo:age<0?ammo:ammo-1}:null,fired:age<0?null:kind,firedAt:5,fireSpan:span});
   let fit=null;
   CKArmour.prepare([actor],5+age,true,{...options,inspect:parts=>fit=parts.slice()});
   c.save();c.translate(i*208,j*198);c.fillStyle=(i+j)%2?'#312130':'#271d29';c.fillRect(0,0,208,198);
   c.translate(104,149);
   if(!CKArmour.draw(c,actor,ride?26:35,false))throw Error('Unstaged '+kind);
   c.restore();
   frames.push({kind,ride,age,ammo,fit:fit?.filter(k=>/^(held_|forged|blade_|pony|rooster_saddle)/.test(k))});
  }
 }
 return {image:canvas.toDataURL().split(',')[1],frames,renderer:CKArmour.stats().renderer};
}
function trial([kind,age]){
 const g=CK.G(),[a,...bots]=g.ents;
 for(const bot of bots){bot.dead=true;bot.respawn=90;}
 g.clock=5;g.countdown=0;g.proj=[];g.bombs=[];g.parts=[];g.tips=[];g.banner=null;
 Object.assign(a,{x:403,y:426,inv:0,protect:0,face:.18,stun:0,fireCd:0,vx:0,vy:0,blocking:false,wpn:{kind,lvl:1,ammo:3}});
 CK.fire(a);CK.adv(age);CK.draw();
 return [g.proj.length+g.bombs.length,a.wpn.ammo,a.fireCd];
}
module.exports=async({run,snap,errors,software,OUT})=>{
 const record=process.argv.includes('--record-only');
 const data=await run('('+study+')()');
 fs.writeFileSync(path.join(OUT,'poses.png'),Buffer.from(data.image,'base64'));
 console.log(data.renderer,JSON.stringify(data.frames.slice(0,6)));
 for(const kind of ['bombs','croissant'])for(const age of [0,4,10]){
  const result=await run('('+trial+')('+JSON.stringify([kind,age])+')');
  await snap(kind+(age===4?'':'-'+age));
  assert.deepEqual(result.slice(0,2),[1,2]);
  assert(Math.abs(result[2]-(kind==='bombs'?.6:.9)+age/60)<1e-5);
 }
 if(record)return;
 assert.equal(data.renderer,software?'fallback':'webgl2');
 for(const {kind,ammo,fit,age} of data.frames){
  assert.equal(fit.includes('held_'+kind),age<0||ammo>1&&age> .5,kind+' '+age);
  assert.equal(fit.some(k=>k==='forged'||k.startsWith('blade_')),ammo===1&&age>=.22,kind+' '+age);
 }
 assert.deepEqual(errors,[]);
};
