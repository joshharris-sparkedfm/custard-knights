// Private, deterministic-timestep footage. Run against the two real archives.
// The same inputs and seeds define the scenarios. AI and art vary with the build.
const path=require('node:path'),fs=require('node:fs');
module.exports=async({run,send,OUT,errors,sleep})=>{
 const old=process.argv.includes('--baseline-65'),fps=30;
 const shots=[],count=old?93:180,dry=process.argv.includes('--rehearse');
 const take=process.argv.find(a=>a.startsWith('--take='))?.slice(7);
 const enabled=name=>!take||take.split(',').includes(name);
 const record=(shot,i,data)=>{
  if(errors.length)throw Error(errors.join('\n'));
  const jpg=Buffer.from(data,'base64');
  if(jpg[0]!==255||jpg[1]!==216||jpg[jpg.length-1]!==217)throw Error('Incomplete frame');
  fs.writeFileSync(path.join(OUT,shot+'-'+String(i).padStart(3,'0')+'.jpg'),jpg);
 };
 const screen=async(shot,i)=>record(shot,i,(await send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true})).data);
 const complete=(key,frames,detail={})=>{
  const row={key,frames,...detail};
  console.log(key,frames,JSON.stringify(detail));
  shots.push(row);fs.writeFileSync(path.join(OUT,'shots'+(take?'-'+take:'')+'.json'),JSON.stringify({old,fps,shots,errors},null,2));
 };
 await run('CK.toMenu();CK.freeze(true);document.fonts.ready.then(()=>true)');
 await sleep(400);
 if(enabled('hall')&&!dry){
  for(let i=0;i<count;i++){
   await run('CK.G().clock='+i/fps+';CK.portraitFrame('+i/fps+');0');
   await screen('hall',i);
  }
  complete('hall',count);
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1312,height:736,deviceScaleFactor:1,mobile:false});
 await sleep(200);
 const start=fs.readFileSync(path.join(__dirname,'firelight-tour.body.js'),'utf8');
 await run('window.roll=('+start+')();0');
 for(const [map,mode,seed] of [['courtyard','ffa',1480],['roof','heist',1160],['dungeon','hotpie',373],['frost','teams',555],['bog','race',686],['factory','kotp',378]]){
  if(!enabled(map))continue;
  const opts={map,mode,humans:1,arenaSize:'classic'};
  if(dry){
   const scores=await run('roll.rehearse('+JSON.stringify(opts)+','+JSON.stringify(Array.from({length:10},(_,j)=>seed+101*j))+')');
   fs.writeFileSync(path.join(OUT,map+'.json'),JSON.stringify(scores,null,2));console.log(map,scores[0]);continue;
  }
  await run("roll.start("+JSON.stringify(opts)+","+seed+");0");
  await sleep(180);
  for(let i=0;i<count;i++)record(map,i,await run('roll.frame()'));
  complete(map,count,await run('roll.stats()'));
 }
 if(dry)return;
 if(!old)for(const wave of [5,10,15]){
  const name='watch'+wave;
  if(!enabled(name))continue;
  await run('roll.watch('+wave+');0');await sleep(170);
  for(let i=0;i<120;i++)record(name,i,await run('roll.frame(true)'));
  complete(name,120,await run('roll.stats()'));
 }
 if(enabled('siege')){
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await run("CK.toMenu();document.getElementById('tFactionBattle').click();0");await sleep(460);
  await run("CK.massBattle().qa.startPractice({mode:'siege',teamSize:50,role:'vanguard'});CK.massBattle().qa.captureMode(true);0");
  await sleep(480);
  const info=await run(`(()=>{
   const qa=CK.massBattle().qa,p=qa.practiceState().players.find(e=>!e.bot);
   window.drive={[p.humanId]:{moveX:1,moveY:.03,aimX:1,aimY:0,attack:true}};
   for(let i=0;i<15;i++)qa.captureStep(.5,drive);
   return {side:qa.practiceState().players.length/2};
  })()`);
  for(let i=0;i<count;i++){
   await run('CK.massBattle().qa.captureStep(1/30,drive);0');
   await screen('siege',i);
  }
  complete('siege',count,info);
 }
};
