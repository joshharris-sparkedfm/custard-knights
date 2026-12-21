// A fixed-step local review reel. No account, network match, or player save.
module.exports=async function reel({run,send,OUT,errors}){
 const fs=require('node:fs'),path=require('node:path');
 const rate=15,tour=process.argv.includes('--tour');
 let frame=0;
 async function capture(action){
  await run(action+';0');
  const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:92,fromSurface:true});
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(OUT,String(frame++).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));
 }
 await run('CK.toMenu();CK.freeze(true);document.fonts.ready.then(()=>true)');
 await new Promise(r=>setTimeout(r,380));
 for(let i=0;i<rate*2;i++)await capture('CK.portraitFrame('+i/rate+')');
 if(process.argv.includes('--menu-only')){
  const label=await run("document.getElementById('menuHint').textContent");
  const version=require('../package.json').version.split('-beta.')[1];
  if(!label.endsWith('Beta '+version))throw Error('Unexpected menu label '+label);
  console.log(label);return;
 }
 if(tour){
  await run("tQuick.click();0");
  for(const house of ['custardia','rice','angel']){
   await run("document.querySelector('#quickRoute [data-house='+JSON.stringify('"+house+"')+']').click();0");
   for(let i=0;i<rate*2;i++)await capture('CK.G().clock+=1/15');
  }
  await run("document.querySelector('#quickRoute [data-back]').click();0");
 }
 if(process.argv.includes('--cast')){
  await run("("+fs.readFileSync(path.join(__dirname,'cast-reel.body.js'),'utf8')+")().then(f=>{window.paintCast=f;return true})");
  for(let i=0;i<90;i++){
   const data=await run('paintCast('+i+')');
   fs.writeFileSync(path.join(OUT,String(frame++).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));
  }
 }
 const step='(()=>{CK.freeze(false);try{for(let i=0;i<4;i++){const p=CK.G().ents.find(e=>e.human===1);if(p&&!p.dead){const a=CK.botInput(p,1/60);Object.assign(CK.keys,{KeyW:a.my<-.28,KeyS:a.my>.28,KeyA:a.mx<-.28,KeyD:a.mx>.28,Space:a.atk,KeyE:a.block,ShiftLeft:a.dash})}CK.adv(1)}}finally{CK.freeze(true)}CK.draw()})()';
 const venues=[['courtyard','ffa'],['factory','heist'],['frost','flags'],['roof','teams'],['bog','race'],['dungeon','kotp']];
 if(tour)venues.push(['courtyard','lks'],['factory','hotpie']);
 for(const [map,mode] of venues){
  await run('CK.begin('+JSON.stringify({mode,map,humans:1})+');CK.freeze(true);CK.adv(235);0');
  for(let i=0;i<rate*(tour?3:2);i++)await capture(step);
  console.log(map,frame);
 }
 await run("CK.toMenu();tFactionBattle.click();0");
 for(const mode of ['brawl','ctf','siege']){
  const teamSize=tour?{brawl:4,ctf:20,siege:50}[mode]:50;
  await run("CK.massBattle().qa.startPractice({mode:'"+mode+"',teamSize:"+teamSize+",role:'vanguard'});CK.massBattle().qa.captureMode(true);0");
  const action="CK.massBattle().qa.captureStep(1/15,{local:{moveX:1,moveY:0,aimX:1,aimY:0}})";
  if(tour){
   const moved=await run(`(async()=>{
    const qa=CK.massBattle().qa;
    for(let k=0;k<100&&!CKFactionArt.landscape('${mode}');k++)await new Promise(resolve=>setTimeout(resolve,40));
    const hero=qa.practiceState().players.find(p=>!p.bot),start=hero.x;
    window.tourInput={[hero.humanId]:{moveX:1,moveY:.03,aimX:1,aimY:0,attack:true}};
    for(let i=0;i<12;i++)qa.captureStep(.5,tourInput);
    return Math.abs(hero.x-start);
   })()`);
   if(!(moved>10))throw Error('No local fighter movement in '+mode);
  }
  for(let i=0;i<rate*(tour?3:2);i++)await capture(tour?"CK.massBattle().qa.captureStep(1/15,tourInput)":action);
  console.log(mode,frame);
 }
 console.log(await run('CKGilded.stats()'));
};
