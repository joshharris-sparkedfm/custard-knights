const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
module.exports=async({OUT,run,errors,send,sleep,snap})=>{
 const old=process.argv.includes('--record-only');
 await run("CK.toMenu();CK.freeze(false)");
 const checks=[];
 for(const [width,height] of [[1280,720],[1920,1080],[1024,768],[900,600],[800,500],[390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  for(const [button,id] of [['tQuick','quickRoute'],['tFriends','friendsRoute']]){
   await run("document.getElementById('"+button+"').click();0");
   await sleep(380);
   await snap(id+width);
   const state=await run(`(()=>{
    const el=document.getElementById('${id}'),panel=el.querySelector('.route-panel'),title=panel.querySelector('h2');
    const buttons=[...panel.querySelectorAll('.mbtn')];
    return {
     font:getComputedStyle(title).fontFamily,overflow:panel.scrollWidth-panel.clientWidth,
     bottom:Math.round(buttons.at(-1).getBoundingClientRect().bottom),
     icons:buttons.filter(b=>getComputedStyle(b,'::before').backgroundImage!=='none').length,
     labels:buttons.filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.id),
     active:el.contains(document.activeElement)
    };
   })()`);
   console.log(width,id,JSON.stringify(state));checks.push({width,id,...state});
   if(!old){
    assert(state.font.includes('Lilita'));
    assert(state.overflow<3);assert.deepEqual(state.labels,[]);
    if(width>=860&&height>=600)assert.equal(state.icons,4);
    if(width>=1024)assert(state.bottom<=height);
   }
   await run("document.querySelector('#"+id+" [data-back]').click();0");
  }
 }
 fs.writeFileSync(path.join(OUT,'routes.json'),JSON.stringify(checks,null,1));
 assert.deepEqual(errors,[]);
};
