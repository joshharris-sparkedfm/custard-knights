// Local keyboard halves against normal Oven Watch timings. No state writes
// to waves, enemies, wood, health, builds, rewards or the match clock.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,run,send,errors,snap,sleep})=>{
 const film=process.argv.includes('--bakers-film');
 if(film)await send('Emulation.setDeviceMetricsOverride',{width:1312,height:736,deviceScaleFactor:1,mobile:false});
 const press=async code=>{
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,code,key:code.slice(-1).toLowerCase()});
 };
 await run("CK.toMenu();document.getElementById('tFriends').click();document.getElementById('friendsHorde').click();0");
 await sleep(280);await press('KeyF');await press('KeyJ');await sleep(220);
 assert.deepEqual(await run("CK.partySeats().slice(0,2).map(x=>x.dev)"),['kb1','kb2']);
 await run("document.getElementById('partyHorde').click();CK.freeze(true);0");
 const drive=(ticks=480)=>{
  const g=CK.G(),s=g.horde,players=g.ents.filter(e=>e.human).sort((a,b)=>a.human-b.human);
  const keys=[['KeyA','KeyD','KeyW','KeyS','KeyF'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ']];
  const stations=[[2,0,4,6],[1,3,5,7]],d=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y);
  function player(e,i){
   const [left,right,up,down,attack]=keys[i],build=s.phase==='build';
   let target;
   if(build){
    const spots=stations[i].map(n=>s.sites[n]).filter(Boolean);
    if(i===0&&s.oven.hp<=30)spots.unshift(s.oven);
    const recipe=CKHorde.recipes(s)[i];
    if(recipe&&i===0)spots.unshift(recipe);
    target=spots.find(site=>site===recipe||CKHorde.quote(s,site)?.cost<=s.wood);
   }else{
    const foes=[s.boss,...s.hens].filter(b=>b&&b.hp>0&&b.x<920);
    const risk=b=>Math.hypot(b.x-510,b.y-(i?595:287))+.3*d(e,b);
    target=foes.sort((a,b)=>risk(a)-risk(b))[0];
   }
   const goal=target||{x:492,y:i?599:283},dx=goal.x-e.x,dy=goal.y-e.y,dist=d(e,goal);
   const move=!e.dead&&dist>(build?23:31);
   CK.keys[left]=move&&dx<-10;CK.keys[right]=move&&dx>10;
   CK.keys[up]=move&&dy<-10;CK.keys[down]=move&&dy>10;
   CK.keys[attack]=!!target&&!e.dead&&dist<(build?48:65+(target.r||10))&&e.swing<=0&&e.atkCd<=0&&!e.atkWas;
  }
  let n=0,stage=s.phase,w=s.wave;
  try{
   CK.freeze(false);
   while(n++<ticks&&!g.over&&s.wave===w&&s.phase===stage){
    players.forEach(player);CK.adv(1);
   }
   CK.draw();
  }finally{CK.freeze(true);for(const k of keys.flat())CK.keys[k]=false}
  return {wave:s.wave,phase:s.phase,clock:g.clock,oven:s.oven.hp,wood:s.wood,kills:s.kills,
   builds:s.builds,repairs:s.repairs,work:players.map(e=>e.work||0),boss:s.boss?.name,picks:s.picks,
   won:g.winners?.length,over:g.over,positions:players.map(e=>[Math.round(e.x),Math.round(e.y)])};
 };
 await run('window.bakers=('+drive.toString()+');0');
 const rows=[],seen=new Set();
 const shots=new Map();
 for(let i=0;i<2200;i++){
  const prev=rows.at(-1)||{phase:'build',wave:1};
  const key=prev.phase==='build'?[1,6,11].includes(prev.wave)?'build'+prev.wave:null:
   [5,10,15].includes(prev.wave)?'attack'+prev.wave:null;
  const frame=shots.get(key)||0;
  const capture=film&&key&&frame<(prev.phase==='attack'?210:120);
  let row;
  if(capture){
   const [state,data]=await run("[bakers(2),document.getElementById('game').toDataURL('image/jpeg',.94).split(',')[1]]");
   row=state;shots.set(key,frame+1);
   fs.writeFileSync(path.join(OUT,key+'-'+String(frame).padStart(3,'0')+'.jpg'),Buffer.from(data,'base64'));
  }else row=await run('bakers()');
  rows.push(row);assert.equal(row.work.length,2);
  if(row.boss&&!seen.has(row.wave)){seen.add(row.wave);await snap('boss-'+row.wave)}
  if(!capture||row.over||i%30===0)fs.writeFileSync(path.join(OUT,'party.json'),JSON.stringify({rows,errors},null,2));
  if(row.over)break;
 }
 if(film){console.log([...shots]);await sleep(800)}
 await snap('finish');
 const last=rows.at(-1);console.log(JSON.stringify(last));
 assert.deepEqual(errors,[]);
 assert.ok(last.over&&last.work.every(n=>n>0),'Both players must contribute to the build');
 assert.deepEqual([...seen],[5,10,15]);
 assert.equal(last.phase,'won');
};
