const {app,BrowserWindow,Menu,crashReporter,dialog,ipcMain,protocol,net,screen,session,shell}=require('electron');
const path=require('node:path'),fs=require('node:fs');
// The build for a shop is packed with this mark and without the self checks.
const shop=require('../package.json').flavour==='store';
// Nobody else on the PC gets a way into the page of a game somebody has bought.
if(shop)for(const name of ['remote-debugging-port','remote-debugging-pipe','remote-allow-origins'])app.commandLine.removeSwitch(name);
const checks=shop?null:require('./checks.cjs').options(process.argv,app.getPath('temp'));
app.setName('Custard Knights');
let userData;
try{userData=checks?checks.userData:require('./save-folder.cjs').choose(process.argv,app.getPath('appData'));}
catch(error){console.error(error.message);dialog.showErrorBox('Custard Knights',error.message);process.exit(64);}
fs.mkdirSync(userData,{recursive:true});app.setPath('userData',userData);
const crashes=require('./crashes.cjs').open({app,crashReporter,folder:path.join(userData,'crashes'),version:app.getVersion()});
// Once the window is up, a fault out here is written down and the match goes on.
let opened=false;
function cannotStart(error){
 console.error(error);
 if(!checks)dialog.showErrorBox('Custard Knights','The game could not start. Your progress is safe. The reason is written down in '+crashes.folder);
 app.exit(1);
}
process.on('uncaughtException',error=>{crashes.log('main program',error);if(!opened)cannotStart(error);});
process.on('unhandledRejection',error=>crashes.log('main program, promise',error));
for(const event of ['child-process-gone','render-process-gone'])app.on(event,()=>setTimeout(crashes.prune,8000).unref());
const useLock=!checks||checks.lock;
const primary=!useLock||app.requestSingleInstanceLock();
if(!primary){checks?.second();app.quit();}
else{crashes.begin();app.on('quit',crashes.end);}
protocol.registerSchemesAsPrivileged([{scheme:'custard',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
let win;
app.on('second-instance',()=>{if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.focus();}});
app.whenReady().then(async()=>{
 if(!primary)return;
 require('./menu.cjs').install(Menu);
 const root=path.resolve(__dirname,'..');
 const serve=require('./assets.cjs').createAssetHandler(root,net,crashes.log);
 protocol.handle('custard',serve);
 session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 session.defaultSession.setPermissionCheckHandler(()=>false);
 if(checks?.offline)session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_details,callback)=>callback({cancel:true}));
 // The shop's own door, shut for now. See platform.cjs.
 const door=require('./platform.cjs'),platform=door.open({resources:app.isPackaged?process.resourcesPath:root,log:crashes.log});
 app.on('quit',()=>platform.close());
 const windows=require('./window-place.cjs'),file=path.join(userData,'window.json'),kept=checks?null:windows.read(file),forced=!checks&&windows.wantsFull(process.env);
 const spot=checks?windows.SIZE:windows.place(kept,screen.getAllDisplays(),screen.getPrimaryDisplay()),{maximized,...size}=spot;
 if(forced)size.fullscreen=true;
 win=new BrowserWindow({title:`Custard Knights ${app.getVersion()}`,...size,minWidth:800,minHeight:600,backgroundColor:'#201b2b',show:!checks,autoHideMenuBar:true,icon:path.join(root,'desktop','icon.png'),
  webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:false}});
 if(maximized&&!size.fullscreen)win.maximize();
 const place=windows.remember({win,file,screen,forced,saved:kept});
 const saves=require('./savefile.cjs').store(path.join(userData,'saves',door.saveFolder(platform)),{game:app.getVersion(),log:crashes.log});
 require('./bridge.cjs').attach({ipcMain,win,shell,saves,crashes,place,platform,version:app.getVersion()});
 const recovery=!checks&&require('./recovery.cjs').attach({win,app,dialog,directory:crashes.folder});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.on('page-title-updated',event=>event.preventDefault());
 win.webContents.on('will-navigate',event=>event.preventDefault());
 win.webContents.on('will-redirect',event=>event.preventDefault());
 win.webContents.on('before-input-event',(event,input)=>{if(input.type==='keyDown'&&input.key==='F11'&&!input.isAutoRepeat){place.choose(!win.isFullScreen());event.preventDefault();}});
 win.on('close',()=>win.webContents.session.flushStorageData());
 win.on('session-end',crashes.end);
 opened=true;
 if(recovery){await recovery.open();return;}
 await win.loadURL('custard://game/index.html?qa=1');
 await checks.run({app,win,BrowserWindow,session,serve});
}).catch(error=>{crashes.log('start',error);cannotStart(error);});
app.on('window-all-closed',()=>app.quit());
