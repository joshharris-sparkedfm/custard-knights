'use strict';
// The self checks behind --smoke-test, --online-smoke, --faction-smoke and
// --acceptance-phase. The shop build is packed without this file and without
// the files it uses, so none of those switches mean anything there.
const fs=require('node:fs'),path=require('node:path');
function options(argv,temp){
 const acceptance=require('./acceptance.cjs').options(argv,temp),online=argv.includes('--online-smoke'),faction=argv.includes('--faction-smoke');
 if(!acceptance&&!online&&!faction&&!argv.includes('--smoke-test'))return null;
 return {
  userData:acceptance?acceptance.profile:fs.mkdtempSync(path.join(temp,'custard-smoke-')),
  lock:!!acceptance&&['launcher','duplicate','recovery'].includes(acceptance.phase),
  offline:!online&&!faction,
  second(){if(acceptance)console.log('DESKTOP_DUPLICATE_EXIT');},
  async run(tools){
   const {app,win}=tools;
   if(acceptance)return require('./acceptance.cjs').run({app,win,options:acceptance});
   if(faction)return require('./faction-smoke.cjs')({app,win});
   if(online)return require('./online-smoke.cjs')({app,BrowserWindow:tools.BrowserWindow,session:tools.session,serve:tools.serve,host:win});
   return smoke({app,win});
  }
 };
}
async function smoke({app,win}){
 const watchdog=setTimeout(()=>{console.error('Desktop smoke timed out');app.exit(1);},45000);
 try{
  const result=await win.webContents.executeJavaScript(`(async()=>{
   await document.fonts.ready;await CK.sprLoadAll();
   if(!CK.spritesReady())throw Error('Sprite base failed to load');
   if(typeof require!=='undefined'||typeof process!=='undefined')throw Error('Node exposed to renderer');
   const r=await fetch('vendor/peerjs.min.js');if(!r.ok)throw Error('Missing online library');
   localStorage.setItem('desktop-smoke','ok');if(localStorage.getItem('desktop-smoke')!=='ok')throw Error('Save failed');
   CK.begin({map:'courtyard',mode:'ffa',humans:1});CK.G().time=1;CK.adv(120);
   if(!CK.G().over)throw Error('Match did not finish');
   return {origin:location.origin,sprites:CK.spritesReady(),fonts:document.fonts.check('16px "Lilita One"'),matchEnded:CK.G().over};
  })()`);
  await win.loadURL('custard://game/index.html?qa=1');
  const persisted=await win.webContents.executeJavaScript("localStorage.getItem('desktop-smoke')==='ok'&&CK.PROG.matches===1");
  if(!persisted)throw Error('Progress did not survive reload');
  console.log('DESKTOP_SMOKE_PASS '+JSON.stringify({...result,persisted,externalNetworkBlocked:true}));clearTimeout(watchdog);app.exit(0);
 }catch(e){console.error(e);clearTimeout(watchdog);app.exit(1);}
}
module.exports={options};
