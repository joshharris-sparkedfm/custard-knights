'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const pack=require('../scripts/package.cjs');
function folder(t,files){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-win-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));for(const f of files){fs.mkdirSync(path.dirname(path.join(dir,f)),{recursive:true});fs.writeFileSync(path.join(dir,f),f);}return dir;}
test('only the English language files are shipped, and a build without them stops',t=>{
 const dir=folder(t,['locales/en-US.pak','locales/en-GB.pak','locales/de.pak','locales/pt-BR.pak','locales/en-US_FEMININE.pak','locales/notes.txt']);
 assert.equal(pack.trimLanguages(dir),3);assert.deepEqual(fs.readdirSync(path.join(dir,'locales')).sort(),['en-GB.pak','en-US.pak','notes.txt']);
 assert.throws(()=>pack.trimLanguages(folder(t,['locales/de.pak','locales/en-GB.pak'])),/en-US\.pak/);
});
test('the crash helper takes the name of the game, and an Electron without one is fine',t=>{
 const dir=folder(t,['Custard Knights.exe','electron_wer.dll']);assert.equal(pack.nameCrashHelper(dir),true);assert.deepEqual(fs.readdirSync(dir).sort(),['Custard Knights.exe','Custard Knights_wer.dll']);assert.equal(pack.nameCrashHelper(dir),false);
});
test('Electron is pinned to one exact stable version, the same in both files',()=>{
 const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',f),'utf8')),pkg=read('package.json'),lock=read('package-lock.json');
 for(const name of ['electron','@electron/fuses']){const v=pkg.devDependencies[name];assert.match(v,/^\d+\.\d+\.\d+$/);assert.equal(lock.packages[''].devDependencies[name],v);assert.equal(lock.packages['node_modules/'+name].version,v);assert.ok(lock.packages['node_modules/'+name].resolved.endsWith(`-${v}.tgz`));}
 assert.equal(pkg.devDependencies.electron,'44.13.3');
});
test('all four safety switches are set in the program, and one that will not take stops the build',async t=>{
 // A stand-in for the program: the marker Electron keeps its switches behind, with every one the easy way round.
 const {getCurrentFuseWire,FuseV1Options:F,FuseState}=await import('@electron/fuses'),dir=folder(t,[]),exe=path.join(dir,'x.exe'),mark='dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX';
 const make=wire=>fs.writeFileSync(exe,Buffer.concat([Buffer.from('MZ....'),Buffer.from(mark),Buffer.from([1,wire.length]),Buffer.from(wire),Buffer.from('....')]));
 make('101100111');assert.deepEqual((await pack.seal(exe)).sort(),['EnableNodeCliInspectArguments','EnableNodeOptionsEnvironmentVariable','OnlyLoadAppFromAsar','RunAsNode']);
 const wire=await getCurrentFuseWire(exe);for(const off of ['RunAsNode','EnableNodeOptionsEnvironmentVariable','EnableNodeCliInspectArguments'])assert.equal(wire[F[off]],FuseState.DISABLE,off);assert.equal(wire[F.OnlyLoadAppFromAsar],FuseState.ENABLE);
 make('rrrrrrrrr');await assert.rejects(pack.seal(exe));
});
