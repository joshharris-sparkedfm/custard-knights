const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {resolveAsset,createAssetHandler}=require('../desktop/assets.cjs');
const {options}=require('../desktop/acceptance.cjs');
const {createStage}=require('../scripts/package.cjs');
const {generateSteamConfig}=require('../scripts/steam-config.cjs');
function fixture(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'custard-unit-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));return root;}
function write(root,name,value='fixture'){const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value);}

test('custom protocol serves bundled assets but denies shell internals, foreign origins and Windows paths',t=>{
 const root=fixture(t);write(root,'index.html');write(root,'game/campaign.js');write(root,'desktop/main.cjs');
 assert.equal(resolveAsset(root,{url:'custard://game/index.html?qa=1'}).file,path.join(root,'index.html'));
 assert.equal(resolveAsset(root,{url:'custard://game/game/campaign.js'}).file,path.join(root,'game/campaign.js'));
 for(const url of ['custard://other/index.html','file:///index.html','custard://user@game/index.html',
  'custard://game/desktop/main.cjs','custard://game/package.json','custard://game/%2e%2e%5csecret',
  'custard://game/index.html%3astream','custard://game/game/%00foo.js'])assert.equal(resolveAsset(root,{url}).status,403,url);
 assert.equal(resolveAsset(root,{url:'custard://game/%zz'}).status,400);
 assert.equal(resolveAsset(root,{url:'custard://game/index.html',method:'POST'}).status,405);
 assert.equal(resolveAsset(root,{url:'custard://game/game/missing.js'}).status,404);
});
test('missing assets and failed native fetches return controlled errors',async t=>{
 const root=fixture(t);write(root,'index.html');
 const handler=createAssetHandler(root,{fetch:async()=>{throw Error('native file failure');}});
 assert.equal((await handler({url:'custard://game/index.html'})).status,404);
 assert.equal((await handler({url:'custard://game/game/absent.js'})).status,404);
});
test('acceptance profile flags cannot redirect checks into the normal save folder',t=>{
 const root=fixture(t);
 assert.equal(options([],os.tmpdir()),null);
 for(const profile of [root,path.join(os.tmpdir(),'Custard Knights'),path.join(root,'user-data')])
  assert.throws(()=>options(['--acceptance-phase=write',`--acceptance-profile=${profile}`],os.tmpdir()),/marked temporary profile/);
});
test('release staging includes future game modules and licenses, excludes scratch/developer files',t=>{
 const root=fixture(t);
 for(const name of ['index.html','menu-theme.mp3','art/keyart/home.webp','art/app/icon-192.png','art/app/icon-180.png','app.webmanifest','audio/stream/new-song.m4a','audio/stream/new-song.wav','desktop/main.cjs','desktop/menu.cjs','desktop/save-folder.cjs','desktop/crashes.cjs','desktop/preload.cjs','desktop/bridge.cjs','desktop/savefile.cjs','desktop/window-place.cjs','desktop/platform.cjs','desktop/assets.cjs',
  'desktop/recovery.cjs','desktop/checks.cjs','desktop/acceptance.cjs','desktop/online-smoke.cjs','desktop/faction-smoke.cjs','desktop/icon.png','sprites/hero.js','vendor/peerjs-LICENSE.txt','game/campaign.js',
  'game/cups.js','audio/new-song.mp3','audio/new-song.wav','audio/.secret.json','audio/draft.psd','desktop/developer-tool.cjs'])write(root,name);
 write(root,'package.json',JSON.stringify({name:'test',productName:'Custard Knights',version:'0.2.0',main:'desktop/main.cjs',devDependencies:{electron:'44.7.0'}}));
 const {stage}=createStage(root);
 for(const file of ['game/campaign.js','game/cups.js','audio/new-song.mp3','audio/stream/new-song.m4a','vendor/peerjs-LICENSE.txt','desktop/faction-smoke.cjs'])assert.ok(fs.existsSync(path.join(stage,file)),file);
 for(const file of ['audio/.secret.json','audio/draft.psd','audio/new-song.wav','audio/stream/new-song.wav','menu-theme.mp3','desktop/developer-tool.cjs'])assert.ok(!fs.existsSync(path.join(stage,file)),file);
 assert.equal(JSON.parse(fs.readFileSync(path.join(stage,'package.json'))).devDependencies,undefined);
 const shop=createStage(root,{store:true}).stage,has=(at,f)=>fs.existsSync(path.join(at,'desktop',f)),mark=at=>JSON.parse(fs.readFileSync(path.join(at,'package.json'))).flavour;
 for(const f of ['checks.cjs','acceptance.cjs','online-smoke.cjs','faction-smoke.cjs']){assert.ok(has(stage,f),f);assert.ok(!has(shop,f),f);}
 assert.equal(mark(stage),undefined);assert.equal(mark(shop),'store');assert.ok(has(shop,'main.cjs')&&has(shop,'recovery.cjs'));
});
test('the shop build knows nothing of the self checks or their switches',()=>{
 const desk=path.join(__dirname,'..','desktop'),checks=['checks.cjs','acceptance.cjs','online-smoke.cjs','faction-smoke.cjs'];
 for(const name of fs.readdirSync(desk).filter(f=>f.endsWith('.cjs')&&!checks.includes(f)))assert.doesNotMatch(fs.readFileSync(path.join(desk,name),'utf8'),/smoke|acceptance/i,name);
 const main=fs.readFileSync(path.join(desk,'main.cjs'),'utf8');
 assert.match(main,/const checks=shop\?null:require\('\.\/checks\.cjs'\)/);assert.equal(main.split('checks.cjs').length,2,'no other way in');
 for(const door of ['remote-debugging-port','remote-debugging-pipe'])assert.ok(main.indexOf(door)>0&&main.indexOf(door)<main.indexOf('whenReady'),door);
});
test('every file the main program needs is on the list that gets packed',()=>{
 const stage=fs.readFileSync(path.join(__dirname,'..','scripts','package.cjs'),'utf8'),desk=path.join(__dirname,'..','desktop'),seen=new Set(),todo=['main.cjs'];
 while(todo.length){
  const name=todo.pop();if(seen.has(name))continue;seen.add(name);
  for(const [,next] of fs.readFileSync(path.join(desk,name),'utf8').matchAll(/['"]\.?\/?([a-z-]+\.cjs)['"]/g))if(fs.existsSync(path.join(desk,next)))todo.push(next);
 }
 for(const name of seen)assert.ok(stage.includes(`'desktop/${name}'`),name+' is needed but not packed');
 assert.ok(seen.has('checks.cjs')&&seen.has('faction-smoke.cjs'));
 assert.ok(seen.size>=7);
});
test('failed staging removes its partial build instead of retaining release input',t=>{
 const root=fixture(t);assert.throws(()=>createStage(root));
 assert.deepEqual(fs.readdirSync(path.join(root,'build')),[]);
});
test('Steam configuration rejects invalid IDs and incomplete EXE-only packages',t=>{
 const root=fixture(t);
 for(const id of ['0','-1','123.4','"SetLive"','4294967296','9007199254740992'])assert.throws(()=>generateSteamConfig(id,'123',root),/Usage/);
 write(root,'dist/Custard Knights-win32-x64/Custard Knights.exe');
 assert.throws(()=>generateSteamConfig('123','124',root),/complete packaged folder/);
 assert.ok(!fs.existsSync(path.join(root,'build')));
});
test('Steam VDF uses current version, maps the complete folder, and defaults to preview without publishing',t=>{
 const root=fixture(t);write(root,'dist/Custard Knights-win32-x64/Custard Knights.exe');
 write(root,'dist/Custard Knights-win32-x64/resources/app.asar');write(root,'package.json','{"version":"0.2.1"}');
 const result=generateSteamConfig('123','124',root),app=fs.readFileSync(result.app,'utf8'),depot=fs.readFileSync(result.depot,'utf8');
 assert.match(app,/Custard Knights 0\.2\.1 candidate/);assert.match(app,/"Preview" "1"/);assert.match(app,/"SetLive" ""/);
 assert.match(app,/"124" "depot_build_124\.vdf"/);assert.match(depot,/"Recursive" "1"/);
 assert.ok(app.includes(path.join(root,'dist','Custard Knights-win32-x64').replaceAll('\\','/')));
});
test('a slip onto Ctrl cannot close, reload or minimise the game',()=>{
 const {template,install}=require('../desktop/menu.cjs');
 for(const platform of ['win32','linux']){
  const calls=[];install({setApplicationMenu:m=>calls.push(m),buildFromTemplate:()=>assert.fail('no menu expected')},platform);
  assert.deepEqual(calls,[null],platform);
 }
 const roles=template('darwin').flatMap(m=>m.submenu.map(i=>i.role).filter(Boolean));
 for(const role of ['quit','hide','copy','paste','togglefullscreen'])assert.ok(roles.includes(role),role);
 for(const role of ['close','reload','forceReload','toggleDevTools','zoomIn','zoomOut','resetZoom'])assert.ok(!roles.includes(role),role);
 const main=fs.readFileSync(path.join(__dirname,'..','desktop','main.cjs'),'utf8');
 assert.ok(main.indexOf("require('./menu.cjs').install(Menu)")<main.indexOf('new BrowserWindow('),'before the first window');
});
