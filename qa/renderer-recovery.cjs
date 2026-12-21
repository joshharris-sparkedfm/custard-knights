'use strict';
// Electron only. End only this hidden test window's renderer in a disposable profile.
const {app,BrowserWindow,protocol,session,net}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const archive=path.resolve(__dirname,'../dist/Custard Knights-win32-x64/resources/app.asar');
const kitchen=process.argv.includes('--bakehouse');
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'ck-recovery-profile-'));
app.setPath('userData',directory);
protocol.registerSchemesAsPrivileged([{scheme:'custard',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const watchdog=setTimeout(()=>{console.error('Recovery timed out');app.exit(1)},45000);
app.whenReady().then(async()=>{
 protocol.handle('custard',require(archive+'/desktop/assets.cjs').createAssetHandler(archive,net));
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_,next)=>next({cancel:true}));
 const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 const page=win.webContents;
 const chosen=[];
 require(archive+'/desktop/recovery.cjs').attach({app:{getVersion:()=>require(archive+'/package.json').version},directory,win,
  dialog:{showMessageBox:async(w,q)=>{chosen.push(q.buttons[0]);return {response:0}},showErrorBox:()=>app.exit(1)}});
 await win.loadURL('custard://game/index.html?qa=1');
 assert.equal(await page.executeJavaScript("CK.saveProfile(1,{...CK.loadProfile(1),visor:'open'});CK.begin({map:'courtyard',humans:1});CK.adv(15);CK.loadProfile(1).visor"),'open');
 if(kitchen){
  const saved=await page.executeJavaScript(`(()=>{
   CK.toMenu();document.getElementById('tQuick').click();document.getElementById('quickHorde').click();CK.freeze(true);
   const s=CK.G().horde;
   Object.assign(s,{wave:5,completed:4,phase:'attack',pending:0,boss:null,hens:[],wood:8});
   s.oven.hp=24;s.sites[0].hp=7;
   CK.adv(1);CK.draw();
   return CKWatch.read([])?.state.wave;
  })()`);
  assert.equal(saved,6);
 }
 await session.defaultSession.flushStorageData();
 // Wait for a real frame sample from the packaged page, not just a successful navigation.
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('No live arena sample')),7500);
  page.on('console-message',e=>{if(e.message?.startsWith(kitchen?'CK_STATE ["arena","horde"':'CK_STATE ["arena"')){clearTimeout(timer);resolve();}});
 });
 const first=page.getOSProcessId();
 const loaded=new Promise(resolve=>page.once('did-finish-load',resolve));
 page.forcefullyCrashRenderer();
 await loaded;
 assert.notEqual(page.getOSProcessId(),first);
 assert.deepEqual(chosen,['Reopen main menu']);
 assert.equal(page.getURL(),'custard://game/index.html');
 assert.equal(await page.executeJavaScript("JSON.parse(localStorage.getItem('ck-profile')).visor"),'open');
 assert.equal(await page.executeJavaScript("!!document.getElementById('menu') && !document.getElementById('menu').hidden"),true);
 const report=JSON.parse(fs.readFileSync(path.join(directory,'renderer-faults.jsonl'),'utf8').trim());
 assert.equal(report.context?.room,'arena');
 assert.equal(report.context.scene,kitchen?'bakehouse':'courtyard');
 if(kitchen){
  assert.equal(report.context.wave,6);
  const resumed=await page.executeJavaScript(`(()=>{
   const press=id=>document.getElementById(id).click();
   press('tQuick');press('quickHorde');
   if(document.getElementById('ovenReturn').hidden)return null;
   const s=CKWatch.read([]).state;
   press('warmResume');
   return [s.wave,s.wood,s.oven.hp,s.sites[0].hp,document.getElementById('ovenReturn').hidden,document.getElementById('pauseBtn').hidden];
  })()`);
  assert.deepEqual(resumed,[6,18,28,7,true,false]);
  console.log('RECOVERED_OVEN',resumed);
 }
 assert.ok(report.context.actors>0);
 console.log('RENDERER_RECOVERED',JSON.stringify({report,newProcess:true,profilePreserved:true,simulatedResponse:chosen[0]}));
 clearTimeout(watchdog);app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
