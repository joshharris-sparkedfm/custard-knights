// Assemble local evidence only. Fail on missing, unstable or failing reports.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),pack=path.join(root,'build/Steam-remodel');
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const json=file=>JSON.parse(read(file));
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const reports=['arena-size','story-presentation','bakery-story','story-transitions','homecoming','bowl-diversion','rind-rescue','channel-support','steve-route','pause-controller'];
const manifest=json(path.join(pack,'manifest.json'));
const out={name:manifest.file,sha256:manifest.sha256,fileCount:Object.keys(manifest.files).length,checks:{},automated:true,notes:'Synthetic input and isolated save fixtures. See individual reports for scope.'};
const dir=path.join(pack,'evidence');
fs.mkdirSync(dir,{recursive:true});
const prefixes=process.argv.slice(2);
for(const name of [...reports,'faction-desktop']){
 const suffix=name==='faction-desktop'?'result.json':'report.json';
 const src=prefixes.map(prefix=>path.join(__dirname,'results',prefix+'-'+name,suffix)).find(p=>fs.existsSync(p));
 assert.ok(src,name);
 const r=json(src);
 if(name==='faction-desktop'){
  assert.ok(r.packaged&&r.code===0&&r.stdout.includes('FACTION_DESKTOP_PASS'));
  out.faction='packaged pass';
 }else{
  assert.notEqual(r.stableSources,false,name);
  assert.ok(!r.errors?.length&&r.checks.length&&r.checks.every(c=>c.pass),name);
  out.checks[name]=r.checks.length;
 }
 fs.copyFileSync(src,path.join(dir,name+'.json'));
}
const log=name=>read(path.join(root,'build/remodel',name+'.log'));
assert.match(log('accept'),/DESKTOP_RESTART_PASS/);
assert.match(log('smoke'),/smoke 0/);
out.unit=Number(log('unit').match(/pass (\d+)/)?.[1]);
assert.ok(out.unit&&/fail 0/.test(log('unit')));
for(const key of ['closed','open']){
 out[key]=Number(log(key).match(/PASS (\d+)/)?.[1]);assert.ok(out[key]);
}
for(const name of ['accept','smoke','unit','open','closed','package','trailer','theatre','mass-repeat-1','mass-repeat-2','mass-repeat-3']){
 fs.writeFileSync(path.join(dir,name+'.log'),log(name));
}
for(const [key,val] of Object.entries(manifest.files))assert.equal(hash(path.join(root,'dist',key)),val,key);
const meta=json(path.join(pack,'media/CAPTURE-NOTES.json'));
assert.equal(meta.indexSha256,hash(path.join(root,'index.html')));
for(const [name,value] of Object.entries(meta.spriteSha256))assert.equal(value,hash(path.join(root,'sprites',name+'.js')));
out.total=Object.values(out.checks).reduce((n,v)=>n+v,0);
fs.writeFileSync(path.join(pack,'checks.json'),JSON.stringify(out,null,2));
fs.copyFileSync(path.join(root,'release/remodel-review.html'),path.join(pack,'index.html'));
const plan=read(path.join(root,'release/ART-TO-STEAM.md'))
 .replaceAll('../build/Steam-remodel/','./').replaceAll('../build/remodel/','./Blender/');
fs.writeFileSync(path.join(pack,'ART-TO-STEAM.md'),plan);
console.log(out);
