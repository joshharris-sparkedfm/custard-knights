'use strict';
const assert=require('node:assert/strict');
async function exercise(){
 const next=()=>new Promise(requestAnimationFrame);
 const pad={index:4,id:'Standard pad 4',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const press=(i,on)=>{pad.buttons[i]={pressed:on,value:+on}};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,null,null,null,pad]});
 CK.toMenu();await next();await next();
 Object.assign(CK.cfg,{map:'courtyard',mode:'ffa',players:1,diff:'easy'});
 CK.start();CK.freeze(false);
 await next();await next();
 const report={};
 const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=700;
 const ctx=sheet.getContext('2d');
 ctx.fillStyle='#241621';ctx.fillRect(0,0,sheet.width,sheet.height);
 let col=0;
 press(10,true);await next();press(10,false);await next();
 report.ride=localStorage.getItem('ck-ride')==='yes';
 const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 for(const [what,button,code] of [['dash',1,'ShiftLeft'],['atk',0,'Space'],['block',2,'KeyE']]){
  for(const source of ['keyboard','pad']){
   CK.start();CK.freeze(false);await next();await next();
   const g=CK.G(),me=g.ents.find(e=>e.human===1);
   const set=value=>source==='pad'?press(button,value):key(code,value);
   me.face=1.21;
   g.hitstop=.11;
   const start=g.clock;
   set(true);await next();set(false);await next();
   if(g.clock!==start)throw Error('Fixture missed the parry freeze');
   const queued=!!CK.humanInput(1)[what];
   g.hitstop=0;CK.adv(1);
   const consumed=!CK.humanInput(1)[what];
   const applied=!!(what==='dash'?me.dashT>0:what==='atk'?me.swing>0:me.blocking);
   report[source+'-'+what]={queued,consumed,applied};
   // Use the actor's actual post-input pose on a fixed studio camera.
   if(what!=='block')CK.adv(5);
   CKArmour.prepare([me],.1,true,{mounted:()=>'',winner:()=>false,beat:CK.combatBeat});
   ctx.save();ctx.translate(180+360*col,source==='keyboard'?267:617);
   if(!CKArmour.draw(ctx,me,78))throw Error('Missing pose');
   ctx.restore();
  }
  col++;
 }
 CK.toMenu();
 return {report,pixels:sheet.toDataURL().split(',')[1]};
}
module.exports=async({OUT,run,errors})=>{
 const {report,pixels}=await run('('+exercise.toString()+')()');
 require('node:fs').writeFileSync(require('node:path').join(OUT,'actions.png'),Buffer.from(pixels,'base64'));
 console.log(JSON.stringify(report));
 assert.deepEqual(errors,[]);
 if(process.argv.includes('--record-only'))return;
 assert.equal(report.ride,true);
 for(const what of ['dash','atk','block']){
  assert.deepEqual(report['keyboard-'+what],{queued:true,consumed:true,applied:true});
  assert.deepEqual(report['pad-'+what],report['keyboard-'+what]);
 }
};
