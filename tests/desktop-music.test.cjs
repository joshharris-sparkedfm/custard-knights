'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createAssetHandler,resolveAsset}=require('../desktop/assets.cjs'),{createStage}=require('../scripts/package.cjs'),{source}=require('../audio/stream.js'),root=path.join(__dirname,'..');
const text=fs.readFileSync(path.join(root,'audio/soundtrack.js'),'utf8'),catalogue=JSON.parse(text.split('window.CK_SOUNDTRACK=')[1].split(';')[0]);
const tunes=[...new Set(Object.values(catalogue).filter(Boolean))].map(f=>source(f,{protocol:'custard:'}));
const ask=(handler,file,range)=>handler({url:'custard://game/'+file,method:'GET',headers:new Headers(range?{range}:{})});
test('the app serves every tune in the catalogue whole, and any part of it',async()=>{
 const said=[],handler=createAssetHandler(root,{fetch(){throw Error('not used for music')}},(...a)=>said.push(a));assert.ok(tunes.length>=22,String(tunes.length));
 for(const file of tunes){
  const bytes=fs.readFileSync(path.join(root,file)),whole=await ask(handler,file);assert.equal(whole.status,200,file);assert.equal(whole.headers.get('accept-ranges'),'bytes');assert.equal(whole.headers.get('content-type'),'audio/mp4');
  assert.ok(Buffer.from(await whole.arrayBuffer()).equals(bytes),file);
 }
 const file=tunes[1],bytes=fs.readFileSync(path.join(root,file)),n=bytes.length;
 for(const [range,a,b] of [['bytes=0-',0,n-1],['bytes=100-199',100,199],['bytes=-50',n-50,n-1],[`bytes=${n-10}-${n+500}`,n-10,n-1]]){
  const part=await ask(handler,file,range);assert.equal(part.status,206,range);assert.equal(part.headers.get('content-range'),`bytes ${a}-${b}/${n}`);assert.equal(part.headers.get('content-length'),String(b-a+1));
  assert.ok(Buffer.from(await part.arrayBuffer()).equals(bytes.subarray(a,b+1)),range);
 }
 assert.equal((await ask(handler,file,`bytes=${n}-`)).status,416);assert.equal((await ask(handler,file,'pies=1-2')).status,200);assert.deepEqual(said,[]);
});
test('a tune that is missing is written down once, and nothing else is let through with it',async()=>{
 const said=[],handler=createAssetHandler(root,{fetch(){}},(...a)=>said.push(a));
 for(let i=0;i<3;i++)assert.equal((await ask(handler,'audio/stream/99-lost.m4a')).status,404);
 assert.deepEqual(said,[['music','Missing from the game: audio/stream/99-lost.m4a']]);
 for(const file of ['audio/stream/../x.m4a','sprites/a.m4a','audio/a.m4a','audio/stream/a.m4a.exe','audio/stream/deep/a.m4a','menu-theme.mp3'])assert.equal(resolveAsset(root,{url:'custard://game/'+file.replace('..','%2e%2e')}).status,403,file);
});
test('a tune without a compressed copy stops the build instead of shipping silence',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ck-stage-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const list=fs.readFileSync(path.join(root,'scripts','package.cjs'),'utf8').match(/for\(const file of \[([^\]]+)\]/)[1].match(/'[^']+'/g).map(s=>s.slice(1,-1));
 for(const file of [...list,'sprites/a.js','vendor/a.js','game/a.js','audio/song.wav']){const to=path.join(dir,file);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,file==='package.json'?'{}':'x');}
 fs.writeFileSync(path.join(dir,'package.json'),'{"name":"x"}');assert.throws(()=>createStage(dir),/No compressed copy of audio\/song\.wav/);assert.deepEqual(fs.readdirSync(path.join(dir,'build')),[]);
 fs.mkdirSync(path.join(dir,'audio','stream'));fs.writeFileSync(path.join(dir,'audio','stream','song.m4a'),'x');const {stage}=createStage(dir);
 assert.ok(fs.existsSync(path.join(stage,'audio/stream/song.m4a')));assert.ok(!fs.existsSync(path.join(stage,'audio/song.wav')));
});
