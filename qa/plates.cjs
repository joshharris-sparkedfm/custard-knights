'use strict';
const assert=require('node:assert/strict');
function stage(mode,seats){
 CK.toMenu();CK.setSeats(null);
 CK.begin({mode,map:'courtyard',humans:seats,chaosSpeed:'simple',teamSplit:true});CK.freeze(true);
 const g=CK.G();
 g.clock=7;g.countdown=0;g.banner=null;g.shake=0;
 const players=g.ents.filter(e=>e.human).sort((a,b)=>a.human-b.human);
 if(players.length!==seats)throw Error('missing seats '+players.length);
 if(seats===1)players.push(g.ents[1]);
 for(const e of g.ents)if(!players.includes(e))e.dead=true;
 players.forEach((e,i)=>{
  Object.assign(e,{x:611+36*i,y:426+(i%2)*15,face:i%2?Math.PI:0,vx:0,vy:0,inv:0,protect:0,
   blocking:i===0,guard:i===0?.8:1.5,hp:i%3+1,lives:2,fx:{},kit:{...players[0].kit,plume:i%2?'feather':'brush'}});
 });
 const [a,b]=players;
 if(mode==='ffa'){Object.assign(b,{protect:1.4,fx:{giant:3},y:456,x:622});}
 if(mode==='lks'){a.wpn={kind:'crossbow',lvl:1,ammo:5};b.charge=.2;}
 if(mode==='teams'){a.protect=2;b.fx.shield=1;}
 if(mode==='hotpie'){a.hot=true;g.hot.holder=a;g.hot.t=7;}
 if(mode==='heist')a.carry='blue';
 CK.draw();
 window.platesView=(x,y,delta,crest)=>{
  if(x!==undefined)players.forEach((e,i)=>Object.assign(e,{x:x+delta*i,y:y+(i%2)*21,kit:{...e.kit,plume:crest}}));
  const art=CKTournamentArt,base=art.brawlPlates,mark=art.marker,bar=art.health;
  const markers=[],health=[],issues=[];
  let groups=0,under=0;
  function box(c,x,y,w,h,role){
   const m=c.getTransform(),p=m.transformPoint({x,y});
   return {role,x:p.x,y:p.y,w:m.a*w,h:m.d*h};
  }
  art.marker=function(c,x,y,label,color,below){
   markers.push(box(c,x-19,y-(below?34:26),38,below?30:31,label));
   return mark(...arguments);
  };
  art.health=function(c,x,y,w){
   if(w===42)health.push(box(c,x-w/2-2,y-2,w+4,10,'hp'));
   return bar(...arguments);
  };
  if(base)art.brawlPlates=function(entries,left,right,top,bottom){
   const layout=base(...arguments);
   groups=layout.size;
   for(const s of layout.values()){
    if(s.under)under++;
    if(s.min<top-.1||s.max>bottom+.1||s.x-s.span/2<left-.1||s.x+s.span/2>right+.1)issues.push('bounds');
    if(s.e.wpn&&s.ammo<s.hearts+5)issues.push('ammo');
    if(s.e.blocking&&s.e.wpn&&s.guard<s.ammo+8)issues.push('guard');
   }
   return layout;
  };
  try{CK.draw();}finally{art.marker=mark;art.health=bar;if(base)art.brawlPlates=base;}
  const all=markers.concat(health);
  for(let i=0;i<all.length;i++)for(const u of all.slice(i+1)){
   const v=all[i];
   if(u.x<v.x+v.w&&u.x+u.w>v.x&&u.y<v.y+v.h&&u.y+u.h>v.y)issues.push(u.role+' meets '+v.role);
  }
  return {groups,mode,seats,under,markers:markers.map(m=>m.role),health:health.length,issues};
 };
 return true;
}
module.exports=async({errors,run,snap,sleep,send})=>{
 const record=process.argv.includes('--record-only');
 for(const [mode,seats] of [['ffa',1],['lks',2],['teams',4],['hotpie',2],['heist',2]]){
  await run('('+stage+')("'+mode+'",'+seats+')');await sleep(155);
  const front=await run('platesView()');
  await snap(mode);
  if(mode==='lks'){
   await run(`(()=>{const g=CK.G(),a=g.ents[0];
    g.floaters.push({itemId:a.id,text:'Crossbow',x:a.x,y:a.y,col:'#ffdc91',t:1.2});
    CK.draw();return true;
   })()`);
   await snap('pickup');
   await run('CK.G().floaters.pop();true');
  }
  const side=await run('platesView(96,145,26,"flame")');await snap(mode+'-edge');
  const sweep=await run(`(()=>{
   const rows=[];
   for(const crest of ['brush','feather','flame'])for(const dx of [0,26,48,64,85,143]){
    for(const y of [165,340,617])rows.push(platesView(340,y,dx,crest));
   }
   return rows;
  })()`);
  const rows=[front,side,...sweep];
  const clashes=rows.filter(r=>r.issues.length);
  console.log(JSON.stringify({mode,seats,cases:rows.length,clashes:clashes.length,example:clashes[0],front,side}));
  if(!record){
   assert.equal(clashes.length,0);
   for(const row of rows){
    assert.equal(row.markers.length,seats);
    assert.equal(row.groups,Math.max(seats,2));
    assert.equal(row.health,row.groups);
   }
   assert.equal(side.under,side.groups);
  }
 }
 assert.deepEqual(errors,[]);
};
