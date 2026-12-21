// Exercise the shipped renderer in a temporary Electron profile.
module.exports=async function({run,snap,errors,OUT}){
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
 const check=async expression=>assert.ok(await run(expression),expression);
 const save=async (name,expr)=>{
  const data=await run(expr);fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(data,'base64'));
 };
 await run('CK.toMenu();CK.freeze(true);tQuick.click();0');await snap('choose');
 const houses=['custardia','rice','angel'];
 for(const h of houses){
  await run("document.querySelector('[data-house-picker=quick] [data-house="+h+"]').click();CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);CK.draw();0");
  await check("CK.G().ents.find(e=>e.human===1).house==='"+h+"'");
  await run("CK.toMenu();tQuick.click();0");
 }
 await run("CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.freeze(true);0");
 const fallback=process.argv.includes('--software');
 await check(fallback?"CKArmour.stats().renderer==='fallback'":"CKArmour.stats().renderer==='webgl2'");
 if(process.argv.includes('--seats')){
  const rows=[];
  for(const mode of ['ffa','teams','lks','kotp','heist','race','flags','hotpie'])for(let k=0;k<3;k++){
   const expected=houses.slice(k).concat(houses.slice(0,k));
   const data=await run(`(()=>{
    const profiles=${JSON.stringify(expected)};
    profiles.forEach((house,i)=>CK.saveProfile(i+1,{...CK.loadProfile(i+1),house}));
    CK.begin({map:'courtyard',mode:'${mode}',humans:3});CK.freeze(true);CK.adv(35);
    const before=CKArmour.stats();CK.draw();const after=CKArmour.stats();
    const g=CK.G(),seats=g.ents.filter(p=>p.human).sort((a,b)=>a.human-b.human).map(p=>p.house);
    return {mode:g.mode,seats,renderer:after.renderer,cpuFault:after.cpuFault,
     casts:after.renderer==='fallback'?(after.cpu?.casts||0)-(before.cpu?.casts||0):after.draws-before.draws};
   })()`);
   assert.equal(data.mode,mode);assert.deepEqual(data.seats,expected);
   assert.equal(data.renderer,fallback?'fallback':'webgl2');
   assert.ok(!data.cpuFault&&data.casts>=3,JSON.stringify(data));rows.push(data);
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(OUT,'seats.json'),JSON.stringify({rows,errors},null,2));
  console.log('seat checks',rows.length);return;
 }
 if(process.argv.includes('--gallery-icons')){
  const body=fs.readFileSync(path.join(__dirname,'gallery-icon.body.js'),'utf8');
  const {pixels,variants}=await run('('+body+')()');
  fs.writeFileSync(path.join(OUT,'icons.png'),Buffer.from(pixels,'base64'));
  fs.writeFileSync(path.join(OUT,'icons.json'),JSON.stringify(variants));
  console.log(variants);assert.deepEqual(errors,[]);return;
 }
 if(process.argv.includes('--outfits')){
  await require('./outfit-matrix.cjs')({run,OUT,errors,houses});
  return;
 }
 if(process.argv.includes('--grid')){
  const body=fs.readFileSync(path.join(__dirname,'wardrobe-grid.body.js'),'utf8'),data=[];
  const mount=process.argv.includes('--pony')?'pony':process.argv.includes('--steve')?'steve':null;
  for(const house of houses)for(const view of (mount?[0,1,2,3]:[0,1])){
   const {pixels,crop,...r}=await run('('+body+')('+JSON.stringify({house,view,mount})+')');
   fs.writeFileSync(path.join(OUT,house+'-'+view+'-edge.png'),Buffer.from(crop,'base64'));
   fs.writeFileSync(path.join(OUT,house+'-'+view+'.jpg'),Buffer.from(pixels,'base64'));data.push(r);
   console.log(house,view,r.count,r.min,r.max,r.issues.length);
  }
  fs.writeFileSync(path.join(OUT,'grid.json'),JSON.stringify(data,null,2));
  assert.deepEqual(errors,[]);
  for(const row of data){
   assert.deepEqual(row.issues,[]);
   assert.equal(row.edgeMax,0,`${row.house} ${row.mount||'foot'} view ${row.view} has ${row.fringe} faint boundary pixels`);
  }
  return;
 }
 const draw=(rowCount,cols,size,make)=>`(()=>{
  const sheet=document.createElement('canvas'),s=sheet.getContext('2d');sheet.width=${cols}*${size};sheet.height=${rowCount}*${size};
  const g=CK.G(),prev=g.clock;
  const houses=['custardia','rice','angel'],colours=['#dc483b','#70c3ef','#f5709c'];
  const grid=CK.cosmeticGrid();
  for(let j=0;j<${rowCount};j++)for(let i=0;i<${cols};i++){
   g.clock=2+i*.21;
   const e=CK.mkKnight({id:i+1,hero:1,face:Math.PI/2,house:houses[j%3],color:colours[j%3]});
   ${make}
   const px=${size};s.save();s.translate(i*px,j*px);s.fillStyle=(i+j)%2?'#493148':'#35223a';s.fillRect(0,0,px,px);
   s.translate(px*.50,px*.705);s.scale(px/128,px/128);
   // The endpoint of a thrust now extends beyond this study's old crop.
   if(e.swingKind==='stab'&&e.swing>0&&!e.fx.steve)s.scale(.79,.79);
   if(e.fx.steve){s.translate(0,10);s.scale(.71,.71);}
   CK.withCtx(s,()=>CK.drawKnight(e));s.restore();
  }
  g.clock=prev;g.over=false;g.winners=[];return sheet.toDataURL().split(',')[1];
 })()`;
 if(process.argv.includes('--flock')){
  for(const [name,face] of [['brood',.21],['charge',2.26]]){
   await save(name,`(()=>{
    const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),w=224;
    sheet.width=8*w;sheet.height=6*w;
    for(let r=0;r<6;r++)for(let i=0;i<8;i++){
     const t=i/7,mount=r===5?'pony':r===4?'steve':'bird';
     const e=CK.mkKnight({id:2,hero:1,face:${face},color:'#ca4337',house:'custardia'});
     Object.assign(e,{face:${face},walk:t*4.4,vx:r<3?0:156,chick:r<4,chickSkin:r===1?'knight':'hen',
      broodQueen:r===2,flutter:r===2?.95:0,stun:r===1?1.1*(1-t):0,peck:r===0&&i>=4?.24*(7-i)/3:0,
      peckWind:r===0&&i<4?i/3:0,peckStrike:r===0&&i>=4?(7-i)/3:0,
      state:r===2?'tell':'walk',timer:1.12*(1-t)});
     if(!CKArmour.prepare([e],t,true,{mounted:()=>mount,winner:()=>false}))throw Error('missing actor');
     c.save();c.translate(i*w,r*w);c.fillStyle=(i+r)%2?'#493148':'#35223a';c.fillRect(0,0,w,w);
     c.beginPath();c.rect(0,0,w,w);c.clip();c.translate(w/2,w*.77);
     if(!CKArmour.draw(c,e,r<4?62:38,false))throw Error('bad rig');
     c.restore();
    }
    return sheet.toDataURL().split(',')[1];
   })()`);
  }
  const info=await run('CKArmour.stats()');
  assert.equal(info.renderer,fallback?'fallback':'webgl2');assert.ok(!info.cpuFault);assert.deepEqual(errors,[]);
  console.log('96 bird and riding poses',info.renderer);return;
 }
 if(process.argv.includes('--combat-study')){
  for(const kind of ['bash','light','heavy','stab']){
   await save(kind,draw(8,12,185,`
    e.id=1;e.face=[.05,Math.PI-.05,1.1,1.83,3.97,5.27,.29,2.49][j];
    if(j===6)e.kit.helm='horned';
    if(j===7){e.fx.steve=1;e.kit.helm='crest';}
    const spec=CKMassBattle.combat.swords['${kind}'];
    e.swingKind='${kind}';e.swingDur=spec.dur;
    e.swing=spec.dur*(1-i/11*.9999);g.clock=2+i*spec.dur/11;
   `));
  }
  await save('honour',draw(6,8,192,`
   e.id=1;e.face+=i*Math.PI/4;e.blade=j<3?'spoon':'steel';e.kit.helm='horned';g.over=true;g.winners=[e];
  `));
  const info=await run('CKArmour.stats()');
  assert.ok(fallback?info.cpu?.casts>0:info.draws>0);
  assert.ok(!info.cpuFault&&(fallback?info.fault==='WebGL 2 unavailable':!info.fault),JSON.stringify(info));
  fs.writeFileSync(path.join(OUT,'forms.json'),JSON.stringify({info,errors}));assert.equal(errors.length,0);return;
 }
 await save('companions',draw(6,6,198,`
 e.chickSkin=grid.chick[j];e.face=[1.18,.2,3.3,4.22,1.18,4.22][i];
 if(i<4)e.chick=true;else {e.fx.steve=1;e.kit.helm='horned';e.blade='spoon'}
 `));
 await save('salutes',draw(6,8,184,`
 e.id=1;e.face=i%2?4.22:1.18;e.walk=.65;e.vx=i%2?105:0;
 e.kit.helm='horned';e.blade='spoon';e.pose=j>=3?'steveStrut':'plain';
 g.over=i>=2;g.winners=g.over?[e]:[];
 `));
 await save('strikes',draw(8,10,190,`
  const kind=['light','heavy','stab','bash'][j%4],spec=CKMassBattle.combat.swords[kind];
  e.face=j<4?.06:Math.PI*.65;e.id=1;e.swingKind=kind;e.swingDur=spec.dur;
  e.swing=spec.dur*(1-i/9*.999);g.clock=1+i*spec.dur/9;
 `));
 if(process.argv.includes('--weapons')){
  const report=await run(`(()=>{
   const c=document.createElement('canvas').getContext('2d'),proto=WebGL2RenderingContext.prototype,old=proto.uniformMatrix4fv;
   let transform,checks=0,maxArcError=0,maxStabError=0,maxArmGap=0;
   const samples=[];
   proto.uniformMatrix4fv=function(slot,transpose,data){
    if(data.length===19*16||data.length===15*16)transform=Array.from(data);
    return old.call(this,slot,transpose,data);
   };
   try{
    const combat=CKMassBattle.combat;
    for(const kind of ['light','heavy','stab','bash']){
     const spec=combat.swords[kind];
     for(let i=0;i<8;i++)for(let pulse=1;pulse<=5;pulse++){
      const el=.06+(spec.dur-.12)*pulse/6;
      const e=CK.mkKnight({id:1,hero:1,face:i*Math.PI/4,swingKind:kind,swingDur:spec.dur,swing:spec.dur-el});
      for(const blade of CK.cosmeticGrid().blade){
       transform=null;
       CK.withCtx(c,()=>CK.drawKnight({...e,blade}));
       if(!transform)throw Error('no rig');
       const a=transform.slice(48,64),w=transform.slice(96,112);
       // The spoon has its bowl at local zero, with the handle along +Z.
       // Recover the held axis and grip in metres from the rendered prop.
       if(blade==='spoon'){
        for(let k=0;k<3;k++){
         w[12+k]+=w[8+k]*(1.23/1.18);
         w[8+k]*=-1;
        }
       }
       const angle=Math.atan2(-w[9],w[8]);
       const target=e.face+(kind==='stab'?0:spec.a0+combat.sweep(spec,el/spec.dur));
       const delta=angle-target;
       const error=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
       const gap=Math.hypot(...[0,1,2].map(k=>w[12+k]-a[12+k]+.62*a[k]+.15*a[4+k]-.56*a[8+k]));
       maxArmGap=Math.max(maxArmGap,gap);
       if(kind==='stab')maxStabError=Math.max(error,maxStabError);
       if(kind==='light'||kind==='heavy')maxArcError=Math.max(error,maxArcError);
       if(blade==='steel'&&!i)samples.push({kind,pulse,angle,error,gap});
       checks++;
      }
     }
    }
   }finally{proto.uniformMatrix4fv=old}
   return {checks,maxArmGap,maxArcError,maxStabError,samples};
  })()`);
  fs.writeFileSync(path.join(OUT,'weapon-matrices.json'),JSON.stringify(report,null,2));
  console.log(report.checks,report.maxArmGap,report.maxArcError,report.maxStabError);
  assert.equal(report.checks,1120);
  assert.ok(report.maxArmGap<.00001&&report.maxArcError<.10&&report.maxStabError<.10);
 }
 await save('turn',draw(3,8,216,'e.face+=i*Math.PI/4;'));
 await save('gear',draw(8,6,174,`
 e.kit.helm=grid.helm[j];e.kit.visor=i>2?'open':'closed';e.kit.metal=grid.metal[i%3];e.kit.plume=grid.plume[(j+i)%5];
 e.emblem=grid.emblem[(j+i)%grid.emblem.length];e.blade=grid.blade[(j*6+i)%grid.blade.length];e.cape=grid.cape[j];e.face+=i%3===2?Math.PI:.24;
 `));
 await save('motion',draw(10,8,176,`
 const u=i/7;e.id=2;e.face=j===5?0:Math.PI*.45;
 if(j===0){e.walk=u*Math.PI*2;e.vx=181}
 if(j===1||j===2||j===3){e.swingKind=['','light','heavy','bash'][j];e.swingDur=j===2?.4:.22;e.swing=(1-u*.999)*e.swingDur;}
 if(j===4)e.blocking=true;
 if(j===5){e.dashT=.18;e.vx=500;e.walk=u*6.28;}
 if(j===6)e.stun=.32*(1-u);
 if(j===7)e.charge=u*.5;
 if(j===8){g.over=true;g.winners=[e];}
 if(j===9){g.over=false;e.wpn={kind:['bow','crossbow','cannon','croissant','bombs','bow','crossbow','cannon'][i],lvl:1,ammo:3};}
 `));
 await save('story',`(()=>{const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=560;CKStoryScenes.render(canvas,6,{id:'guard',phase:'intro',drawKnight:CKTournamentArt.drawKnight,drawSteve:CKTournamentArt.drawSteve});return canvas.toDataURL().split(',')[1]})()`);
 await run("CK.toMenu();tFactionBattle.click();0");await snap('setup');
 const matchups=[];
 for(const a of houses)for(const b of houses){
  if(a===b)continue;
  const score=await run(`(()=>{
   const inputs=document.querySelectorAll('.ck-battle-fields select'),one=inputs[4],two=inputs[5];
   one.value='${a}';one.onchange();two.value='${b}';
   const qa=CK.massBattle().qa;qa.startPractice({mode:'brawl',teamSize:4});qa.captureMode(true);qa.captureStep(.5,{});
   const me=qa.practiceState().players.find(p=>!p.bot);
   return {team:me.team,label:document.querySelector('.ck-battle-score').textContent};
  })()`);
  assert.equal(score.team,'custardia');
  const names={custardia:'Custard',rice:'Rice',angel:'Angel'};
  assert.ok(score.label.includes(names[a])&&score.label.includes(names[b])&&score.label.indexOf(names[a])<score.label.indexOf(names[b]),score.label);
  matchups.push([a,b]);await snap(a+'-'+b);
 }
 const stats=await run('CKArmour.stats()');assert.equal(stats.fault,'');assert.ok(stats.draws>120);assert.deepEqual(errors,[]);
 const report={stats,matchups,errors};fs.writeFileSync(path.join(OUT,'mesh.json'),JSON.stringify(report,null,2));console.log(report);
};
