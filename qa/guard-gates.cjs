'use strict';
const assert=require('node:assert/strict');
// Place humans at the line and let the normal input loop move each bot.
// No edits to bot positions, hatch timing, defences or attack decisions.
function play(humanLanes,ring){
 CK.toMenu();CK.setSeats(null);CK.cfg.players=humanLanes.length;CK.start(true);CK.freeze(true);
 const g=CK.G(),s=g.horde,humans=g.ents.filter(e=>e.human),bots=g.ents.filter(e=>!e.human);
 if(humans.length!==humanLanes.length)throw Error('Missing seats');
 // Hold wardrobe choices fixed for the archive comparison.
 for(const p of bots)Object.assign(p,{blade:'steel',house:'custardia',cape:'plain',emblem:'star',
  kit:{metal:'steel',plume:'feather',helm:'great',visor:'closed'}});
 CK.freeze(false);CK.adv(125);
 const lane=e=>Math.round((e.y-240)/200);
 const start=bots.map(lane);
 humans.forEach((p,i)=>Object.assign(p,{
  x:ring&&!i?s.bell.x:610+102*i,y:ring&&!i?s.bell.y:240+200*humanLanes[i],face:0,vx:0,vy:0}));
 if(ring){
  CK.keys.KeyF=true;CK.adv(1);CK.keys.KeyF=false;
  for(let n=0;n<20&&s.phase==='build';n++)CK.adv(1);
 }else{s.time=.001;CK.adv(1);}
 if(s.phase!=='attack')throw Error('Watch did not start '+JSON.stringify([s.phase,s.time,humans[0].x,humans[0].y,humans[0].swing,humans[0].hitSet]));
 const travel=[];
 for(let i=0;i<130;i++){
  const pos=bots.map(p=>[p.x,p.y]);CK.adv(1);
  bots.forEach((p,j)=>travel.push(Math.hypot(p.x-pos[j][0],p.y-pos[j][1])));
 }
 CK.freeze(true);CK.draw();
 return {start,posts:bots.map(lane),raised:bots.filter(p=>p.watchRaise>.5).length,maxStep:Math.max(...travel),heights:bots.map(e=>Math.round(e.y)),
  visible:g.ents.every(e=>CKArmour.has(e)),birds:s.hens.map(e=>e.lane),wood:s.wood,renderer:CKArmour.stats().renderer};
}
module.exports=async({run,snap,software,errors})=>{
 const record=process.argv.includes('--record-only');
 for(const [name,positions,expected,ring=false] of [
  ['pair',[2,2],[0,1]],['three',[1,2,2],[0]],['split',[0,2],[0,1]],['mirror',[0,0],[1,2]],
  ['bell',[2,0],[1,2],true],['solo',[2],[0,1,2]],['full',[0,0,1,2],[]]
 ]){
  const row=await run('('+play+')('+JSON.stringify(positions)+','+ring+')');
  console.log(name,JSON.stringify(row));
  if(['pair','three','bell'].includes(name)&&!process.argv.includes('--no-stills'))await snap(name);
  if(record)continue;
  assert.equal(row.renderer,software?'fallback':'webgl2');
  assert.equal(row.visible,true);
  assert.deepEqual(row.posts,expected);
  assert.equal(row.wood,10);
  assert.equal(row.raised,positions.length===1?0:expected.length);
  if(row.posts.length)assert.ok(row.maxStep<5);
  assert.ok(row.birds.length);
 }
 assert.deepEqual(errors,[]);
};
