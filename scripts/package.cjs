const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');

// Two flavours of the Windows app. The ordinary one keeps the self checks that
// tests/desktop-acceptance.cjs drives. 'store' is what a shop would be given: the
// same game without those files or switches. node scripts/package.cjs --store
const FILES=['index.html','art/keyart/home.webp','art/app/icon-192.png','art/app/icon-180.png','app.webmanifest',
 'desktop/main.cjs','desktop/menu.cjs','desktop/save-folder.cjs','desktop/crashes.cjs','desktop/preload.cjs','desktop/bridge.cjs','desktop/savefile.cjs','desktop/window-place.cjs','desktop/platform.cjs','desktop/assets.cjs','desktop/recovery.cjs','desktop/icon.png'];
const CHECKS=['desktop/checks.cjs','desktop/acceptance.cjs','desktop/online-smoke.cjs','desktop/faction-smoke.cjs'];
function createStage(project=root,{store=false}={}){
 const build=path.join(project,'build');fs.mkdirSync(build,{recursive:true});
 const stage=fs.mkdtempSync(path.join(build,'stage-'));
 try{
  for(const file of [...FILES,...(store?[]:CHECKS)]){
   const target=path.join(stage,file);fs.mkdirSync(path.dirname(target),{recursive:true});
   fs.copyFileSync(path.join(project,file),target);
  }
  for(const directory of ['sprites','vendor','game','audio'])
   fs.cpSync(path.join(project,directory),path.join(stage,directory),{recursive:true,filter:source=>{
    const stat=fs.lstatSync(source);
    if(stat.isSymbolicLink())throw Error('Release asset is a symlink: '+source);
    if(path.basename(source).startsWith('.'))return false;
    const name=path.relative(project,source).replaceAll('\\','/');
    if(name.startsWith('audio/stream/'))return /\.m4a$/i.test(name);
    // The originals stay here, but never without the copy that plays instead.
    if(/^audio\/[^/]+\.wav$/i.test(name)){
     if(!fs.existsSync(path.join(project,'audio','stream',path.basename(name).replace(/\.wav$/i,'.m4a'))))throw Error('No compressed copy of '+name+'. Run node scripts/stream-audio.cjs');
     return false;
    }
    return stat.isDirectory()||/\.(js|css|woff2|mp3|ogg|wav|webp|png|json|txt)$/i.test(source);
   }});
  const pkg=JSON.parse(fs.readFileSync(path.join(project,'package.json'),'utf8'));
  fs.writeFileSync(path.join(stage,'package.json'),JSON.stringify({name:pkg.name,productName:pkg.productName,
   author:pkg.author,license:pkg.license,version:pkg.version,main:pkg.main,...(store?{flavour:'store'}:{})}));
  return {stage,pkg};
 }catch(error){fs.rmSync(stage,{recursive:true,force:true});throw error;}
}

// The game speaks English. Windows menus and Chromium's own words need only these
// two, and Chromium falls back to en-US on a PC set to any other language.
const LANGUAGES=['en-US.pak','en-GB.pak'];
function trimLanguages(folder){
 const dir=path.join(folder,'locales'),all=fs.readdirSync(dir);
 for(const name of LANGUAGES)if(!all.includes(name))throw Error('Language file absent: '+name);
 const extra=all.filter(name=>name.endsWith('.pak')&&!LANGUAGES.includes(name));
 for(const name of extra)fs.unlinkSync(path.join(dir,name));
 return extra.length;
}

// Newer Electrons bring a helper that catches the hardest crashes. Windows and
// Electron look for it by the name of the program, and the packager leaves it as it was.
function nameCrashHelper(folder,name='Custard Knights'){
 const from=path.join(folder,'electron_wer.dll');if(!fs.existsSync(from))return false;
 fs.renameSync(from,path.join(folder,name+'_wer.dll'));return true;
}

// Four switches inside the program itself, set for good. With them off it cannot be
// borrowed as plain Node, told what to load through NODE_OPTIONS, opened with
// --inspect, or made to run a loose 'app' folder instead of its archive.
async function seal(exe){
 const {flipFuses,getCurrentFuseWire,FuseState,FuseVersion,FuseV1Options:F}=await import('@electron/fuses');
 const want={[F.RunAsNode]:false,[F.EnableNodeOptionsEnvironmentVariable]:false,[F.EnableNodeCliInspectArguments]:false,[F.OnlyLoadAppFromAsar]:true};
 // The tool will write over a switch this Electron no longer listens to, and it
 // would then read back as set. So look before as well as after.
 const before=await getCurrentFuseWire(exe);
 for(const fuse of Object.keys(want))if(![FuseState.ENABLE,FuseState.DISABLE].includes(before[fuse]))throw Error('This Electron no longer has the safety switch '+F[fuse]);
 await flipFuses(exe,{version:FuseVersion.V1,...want});
 const wire=await getCurrentFuseWire(exe);
 for(const [fuse,on] of Object.entries(want))if(wire[fuse]!==(on?FuseState.ENABLE:FuseState.DISABLE))throw Error('A safety switch did not take: '+F[fuse]);
 return Object.keys(want).map(fuse=>F[fuse]);
}

async function packageApp(target,{store=false}={}){
 require('./vendor.cjs');require('./music.cjs').writeCatalog();
 const {stage,pkg}=createStage(root,{store});
 try{
  const {packager}=require('@electron/packager');
  const paths=await packager({dir:stage,out:path.join(root,'dist',...(store?['store']:[])),name:'Custard Knights',
   electronVersion:pkg.devDependencies.electron,overwrite:true,asar:true,prune:true,appVersion:pkg.version,
   appCopyright:'Copyright © 2026 Sparked FM Ltd',...target});
  console.log(paths.join('\n'));return paths;
 }finally{fs.rmSync(stage,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
}
async function packageWindows({store=process.argv.includes('--store')}={}){
 const [folder]=await packageApp({platform:'win32',arch:'x64',icon:path.join(root,'art','store','exports','app.ico'),
 win32metadata:{ProductName:'Custard Knights',FileDescription:'Custard Knights',CompanyName:'Sparked FM Ltd'}},{store});
 console.log('Language files left out: '+trimLanguages(folder));
 console.log(nameCrashHelper(folder)?'Crash helper named after the game':'This Electron has no crash helper to name');
 console.log('Sealed: '+(await seal(path.join(folder,'Custard Knights.exe'))).join(', '));
 return folder;
}
// Apple silicon by default. The bundle is only signed for this Mac: giving it to
// anyone else needs a paid Developer ID certificate and Apple's notarisation.
async function packageMac(arch=process.argv.includes('--intel')?'x64':'arm64'){
 if(process.platform!=='darwin')throw Error('Build the Mac app on a Mac. Its bundle uses links and signing tools that Windows lacks.');
 const [folder]=await packageApp({platform:'darwin',arch,icon:path.join(root,'art','store','exports','app.icns'),
  appBundleId:'com.thesparkedgroup.custardknights',appCategoryType:'public.app-category.action-games',darwinDarkModeSupport:true});
 const app=path.join(folder,'Custard Knights.app');
 require('node:child_process').execFileSync('codesign',['--force','--deep','--sign','-',app],{stdio:'inherit'});
 return app;
}
if(require.main===module)(process.argv.includes('--mac')?packageMac():packageWindows()).catch(error=>{console.error(error);process.exitCode=1;});
module.exports={FILES,CHECKS,createStage,trimLanguages,nameCrashHelper,seal,packageWindows,packageMac};
