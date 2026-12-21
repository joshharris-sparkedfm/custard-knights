const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async({OUT,errors,run})=>{
 const mill=process.argv.includes('--receipt-film');
 const feast=process.argv.includes('--supper-film');
 const coop=process.argv.includes('--coop-film');
 const yard=process.argv.includes('--biscuit-film');
 const bridge=process.argv.includes('--channel-scene');
 await run(`(async()=>{
  CK.toMenu();CK.freeze(true);
  const art=CKTournamentArt;
  const stage=document.createElement('canvas');stage.width=1280;stage.height=720;
  window.threshold=(t,scene,reduced=false,video=false)=>{
   const mill=['bowl','pip','alf','dry','spill','ledger'].includes(scene);
   const supper=mill&&scene!=='bowl'?{speaker:['pip','spill'].includes(scene)?'Pip':'Alf',dish:scene==='pip'?'custardDish':scene==='alf'?'orders':'soupDish'}:null;
   const coop=['tools','knock','pen','ride'].includes(scene);
   const yard=['range','target','road'].includes(scene);
   const bridge=['north','gift','alone'].includes(scene),ending=!mill&&scene!=='feast'&&!coop&&!yard&&!bridge&&scene!=='rescue';
   const args={supper,id:mill?'puddings':coop?(['tools','knock'].includes(scene)?'stirling':'steve'):yard?'biscuit':bridge?'bridge':ending?'rind':'banquet',phase:mill?(scene==='bowl'?'intro':scene==='ledger'?'outro':'consequence'):scene==='feast'?'intro':coop?(['tools','pen'].includes(scene)?'intro':'outro'):yard?({range:'intro',target:'outro',road:'consequence'})[scene]:bridge?(scene==='north'?'intro':'outro'):ending?'homecoming':'outro',vow:ending?'spoon':undefined,
    sharedBun:scene==='gift'||scene==='chair',drawKnight:art.drawKnight,drawSteve:art.drawSteve,reducedMotion:reduced};
   CKStoryScenes.render(stage,t,args);
   const line=CKStoryScenes.captions(args.id,args.phase,t,args.sharedBun,args.vow,supper);
   if(video){
    const ctx=stage.getContext('2d');
    const g=ctx.createLinearGradient(0,613,0,720);
    g.addColorStop(0,'#160f1a00');g.addColorStop(1,'#160f1aee');
    ctx.fillStyle=g;ctx.fillRect(0,613,1280,107);
    ctx.textAlign='center';ctx.fillStyle='#fff1d4';ctx.font='28px "Lilita One",sans-serif';
    ctx.shadowBlur=6;ctx.shadowColor='#150a16';ctx.fillText(line.speaker+'   /   '+line.text,640,680,1170);
    ctx.shadowBlur=0;
   }
   return {line,image:stage.toDataURL(video?'image/jpeg':'image/png',.95).split(',')[1],stats:CKArmour.stats()};
  };
  for(let i=0;i<60;i++){
   if(art.roostReserve?.naturalWidth===1536&&art.shed?.naturalWidth===1600&&art.yard?.naturalWidth===1600&&art.causeway?.naturalWidth===1600&&art.crossing?.naturalWidth&&art.pantry?.naturalWidth&&art.bakehouse?.naturalWidth)return true;
   await new Promise(requestAnimationFrame);
  }
  throw Error('Stage plates unavailable');
 })()`);
 // Within a single subtitle cue every held pose must remain stable.
 const reduced=await run(`(()=>{
  const same=(a,b,scene)=>threshold(a,scene,true).image===threshold(b,scene,true).image;
  return ${mill}?[same(.1,3.87,'bowl'),same(.11,2.99,'pip'),same(3.01,6.98,'alf')]:${feast}?[same(.1,3.87,'feast'),same(4.1,6.98,'feast'),same(7.1,10.95,'feast')]:${coop}?[same(.1,3.87,'tools'),same(5.1,7.98,'knock'),same(9.1,11.95,'pen')]:${yard}?[same(.1,2.98,'range'),same(7.52,9.97,'range'),same(9.1,11.93,'target')]:${bridge}?[same(.1,3.96,'north'),same(5.2,8.9,'gift'),same(9.1,11.9,'alone')]:[same(.14,2.96,'rescue'),same(5.51,7.99,'rescue'),same(9.1,11.45,'chair')];
 })()`);
 assert.deepEqual(reduced,[true,true,true]);
 const rows=[];
 const video=process.argv.includes('--threshold-movie');
 if(video){
  for(let i=0;i<(mill?528:feast?576:coop?648:yard?576:bridge?288:384);i++){
   const {image}=await run('threshold('+((mill||coop)&&i>=288?i-288:yard?i%288:i)+'/24,"'+(mill?(i<288?'bowl':'pip'):feast?'feast':coop?(i<288?'knock':'pen'):yard?(i<288?'range':'target'):bridge?'gift':'rescue')+'",false,true)');
   fs.writeFileSync(path.join(OUT,String(i).padStart(3,'0')+'.jpg'),Buffer.from(image,'base64'));
  }
 }else for(const [scene,times] of Object.entries(mill?{bowl:[.1,1.7,3.55,4.1,5.7,7.5,8.3,9.4,11.4],pip:[.1,1.5,2.6,3,3.5,4.8,6.7,7.5,9.67],alf:[.1,1.5,2.6],dry:[1.2],spill:[2.2],ledger:[4.1,8,11.5]}:feast?{feast:[.5,2,3.8,4.1,5.5,6.1,6.35,6.6,6.88,7.4,7.8,8.23,8.47,9.4,10.5,11.2,12.9,13.9,15.1,17,19.3,21,23.3]}:coop?{tools:[.5,1.8,3.8,5.5,7.5,9,11.6],knock:[.1,1.22,2.38,4.6,5.51,6.18,8.5,10.4],pen:[.1,2.71,4.05,5.6,7.7,9.4,11.9,13.6],ride:[.1,4.2,8.6,11.61]}:yard?{range:[.5,3,5.5,7.7,8.24,8.25,8.3,8.6,8.97,9.02,9.03,9.09,9.16,9.23,9.6,9.73,10.2,11.7],target:[.1,2.2,4.5,6.7,7.8,9.9,11.6],road:[1.6,4.52]}:bridge?{north:[.5,2.4,4.8,6.9,8.1,9.5,10.7,11.7],gift:[1,2.9,4,4.6,4.7,5.1,5.9,7,8.5,10],alone:[.5,4,8,11]}:{rescue:[.5,2,3,4,5,6,7.5,9,11,14.7],chair:[8.6,9.1,10,10.6,11.4,13],watch:[10.6,11.5,14.7]})){
  for(const t of times){
   const {image,line,stats}=await run('threshold('+t+',"'+scene+'")');
   fs.writeFileSync(path.join(OUT,scene+'-'+t+'.png'),Buffer.from(image,'base64'));
   console.log(scene,t,line.text);
   const soft=process.argv.includes('--software');assert.equal(stats.renderer,soft?'fallback':'webgl2');assert.equal(stats.fault,soft?'WebGL 2 unavailable':'');
   rows.push({scene,t,line});
  }
 }
 fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({rows,errors,reduced},null,2));
 assert.deepEqual(errors,[]);
};
