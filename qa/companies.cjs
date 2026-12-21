// Compare all six opposing uniforms at identical positions. This is a
// staged shot using the live Faction Front practice renderer, not a match.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,errors,run,snap})=>{
 const rows=[];
 await run("CK.toMenu();tFactionBattle.click();0");
 for(const [mode,a,b] of [['siege','custardia','rice'],['brawl','rice','angel'],['ctf','angel','custardia'],['siege','rice','custardia'],['brawl','angel','rice'],['ctf','custardia','angel']]){
  const result=await run(`(async()=>{
   const selects=document.querySelectorAll('.ck-battle-fields select');
   selects[4].value='${a}';selects[4].onchange();selects[5].value='${b}';
   const qa=CK.massBattle().qa;qa.startPractice({mode:'${mode}',teamSize:50});qa.captureMode(true);
   const s=qa.practiceState(),me=s.players.find(p=>!p.bot);
   const original=CKArmour.prepare;let frame=[];
   CKArmour.prepare=function(actors,...rest){
    if(actors.length>3)frame=actors.map(e=>({house:e.house,human:e.human,id:e.id,kit:e.kit,cape:e.cape,emblem:e.emblem}));
    return original(actors,...rest);
   };
   try{
    me.x=1600;me.y=908;
    qa.captureStep(.8,{});
    for(const p of s.players){
     const left=p.team==='custardia',side=left?-1:1;
     p.x=1600+side*(70+Math.floor(p.slot/10)*97);p.y=941+(p.slot%10-4.5)*53;
     p.angle=left?.55:Math.PI-.55;p.protection=0;p.vx=p.vy=0;
    }
    me.x=1600;me.y=908;
    for(let i=0;i<7;i++){qa.captureStep(0,{});await new Promise(requestAnimationFrame)}
    return {mode:s.mode,actors:frame,renderer:CKArmour.stats()};
   }finally{CKArmour.prepare=original}
  })()`);
  await snap([mode,a,b].join('-'));
  assert.equal(result.mode,mode);assert.equal(result.renderer.renderer,'webgl2');
  assert.equal(result.actors.length,100);
  for(const house of [a,b]){
   const bots=result.actors.filter(x=>x.house===house&&!x.human);
   assert.ok(bots.length>=49);
   if(!process.argv.includes('--baseline-37')){
    assert.deepEqual([...new Set(bots.map(x=>x.emblem))].sort(),['bolt','crown','heart','moon']);
    assert.ok(bots.every(x=>x.kit.metal===({custardia:'gold',rice:'steel',angel:'dark'})[house]));
   }
  }
  rows.push(result);console.log(mode,a,b,result.actors.length);
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(OUT,'companies.json'),JSON.stringify({rows,errors},null,2));
};
