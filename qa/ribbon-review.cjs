// Arrange the same handful of standing positions in isolated archives.
// Record what the game paints, including screen coordinates, before taking a screenshot.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({OUT,errors,send,run,snap,sleep})=>{
 const baseline=process.argv.includes('--baseline-65')||process.argv.includes('--firelight');
 const report={baseline,errors,shots:[]};
 await run(`(()=>{
  CK.presentationSettings({whole:true,shake:0});
  window.labels=()=>{
   const c=document.getElementById('game').getContext('2d'),old=c.fillText,data=[];
   c.fillText=function(str,x,y,...args){
    const p=c.getTransform().transformPoint({x,y});
    data.push({str:String(str),x:Math.round(p.x),y:Math.round(p.y)});
    return old.call(this,str,x,y,...args);
   };
   try{CK.draw();return data}finally{c.fillText=old}
  };
 })()`);
 async function take(name){
  await sleep(80);
  const labels=await run('window.labels()');
  report.shots.push({name,labels});
  fs.writeFileSync(path.join(OUT,'ribbon.json'),JSON.stringify(report,null,2));
  console.log(name,labels.map(a=>a.str).join(' / '));
  await snap(name);
  return labels;
 }
 for(const width of [1280,960]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:width*9/16,deviceScaleFactor:1,mobile:false});
  await sleep(120);
  await run(`(()=>{
   const g=CK.begin({map:'courtyard',mode:'ffa',humans:1,arenaSize:'classic'});
   CK.freeze(true);
   Object.assign(g.ents[0],{x:637,y:444,face:.7});
   Object.assign(g.ents[1],{x:513,y:436,face:.2});
   Object.assign(g.ents[2],{x:753,y:441,face:2.85});
   g.ents.slice(3).forEach((p,i)=>Object.assign(p,{x:178+i*217,y:232}));
   g.helpY=undefined;g.banner=null;
  })()`);
  await take('solo-'+width);
  if(width===1280){
   await run(`(()=>{
    const g=CK.G();g.clock=6;g.tipGap=0;g.tips=[];
    CK.giveWeapon(g.ents[0],'cannon');CK.adv(4);
    g.bubbles=[{e:g.ents[1],t:1,max:2,text:'Not the face!'}];
    g.feed=[{text:'A fresh pie',t:2},{text:'Crumbs',t:2},{text:'Your point',t:2,mine:true}];
   })()`);
   const pickup=await take('first-cannon');
   if(!baseline){
    assert(!pickup.some(o=>/LV1|Not the face|Crumbs/.test(o.str)));
    assert(pickup.some(o=>/cannon/i.test(o.str))&&pickup.some(o=>o.str==='Your point'));
   }
   await run("CK.giveWeapon(CK.G().ents[0],'cannon');CK.adv(6);0");
   const upgrade=await take('second-cannon');
   if(!baseline){
    const tag=upgrade.find(o=>/Cannon.*II/.test(o.str)),you=upgrade.find(o=>o.str==='YOU');
    assert(tag&&you&&Math.abs(tag.y-you.y)>18,'Upgrade covers player identity');
   }
   await run('CK.G().ents[0].y=149;CK.draw();0');
   const edge=await take('high-cannon');
   if(!baseline){
    const tag=edge.find(o=>/Cannon.*II/.test(o.str)),you=edge.find(o=>o.str==='YOU');
    assert(tag&&you&&tag.y>you.y+17,'Upgrade missing near the ribbon');
   }
  }
  await run("CK.G().clock=6;CK.G().ents[0].lastSrc='sword';CK.ko(CK.G().ents[0],CK.G().ents[1],'bonked');0");
  const out=await take('recovery-'+width);
  if(!baseline){
   assert(out.some(o=>/Parry with E just/.test(o.str)));
   assert(!out.some(o=>/Cannon.*II/.test(o.str)));
  }
  await run(`(()=>{
   const g=CK.begin({map:'frost',mode:'teams',humans:2,arenaSize:'classic'});
   g.ents.filter(e=>e.human).forEach((p,i)=>Object.assign(p,{x:i?1080:200,y:323}));
   g.helpY=undefined;g.banner=null;CK.freeze(true);
  })()`);
  const pair=await take('couch-'+width);
  if(!baseline)assert(pair.some(o=>o.str==='WASD'&&o.y>width*.43));
 }
 assert.deepEqual(errors,[]);
};
