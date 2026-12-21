// Rebuild the evidence index only after all final candidate runs finish.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),base=path.join(root,'build','court'),pack=path.join(root,'build','Steam-court');
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const json=file=>JSON.parse(read(file));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hash=file=>sha(fs.readFileSync(file));
const log=name=>read(path.join(base,name+'.log'));
const manifest=json(path.join(pack,'manifest.json')),dir=path.join(pack,'evidence');
fs.mkdirSync(dir,{recursive:true});
const out={name:manifest.file,sha256:manifest.sha256,fileCount:Object.keys(manifest.files).length,checks:{},automated:true,notes:'Synthetic input and isolated saves. See individual reports for scope. Previous cosmetic visibility checks sample one orientation per outfit.'};
for(const name of ['home-navigation','arena-size','story-presentation','bakery-story','story-transitions','homecoming','bowl-diversion','rind-rescue','channel-support','steve-route','pause-controller','charge-guidance','soundtrack-packaged','faction-desktop']){
 const src=path.join(__dirname,'results','court-'+name,name==='faction-desktop'?'result.json':'report.json');
 const r=json(src);
 if(name==='faction-desktop'){
  assert.ok(r.packaged&&r.code===0&&r.stdout.includes('FACTION_DESKTOP_PASS'));
  out.faction='packaged pass';
 }else{
  assert.notEqual(r.stableSources,false,name);
  assert.ok(!r.consoleErrors?.length&&!r.errors?.length&&r.checks.length&&r.checks.every(c=>c.pass),name);
  for(const [key,val] of Object.entries(r.sourceHashes||{})){
   if(fs.existsSync(path.join(root,key)))assert.equal(hash(path.join(root,key)),val,name+' '+key);
  }
  out.checks[name]=r.checks.length;
 }
 fs.copyFileSync(src,path.join(dir,name+'.json'));
}
assert.match(log('accept'),/DESKTOP_RESTART_PASS/);
assert.match(log('smoke'),/smoke 0/);
out.unit=Number(log('unit').match(/pass (\d+)/)?.[1]);
assert.ok(out.unit&&/fail 0/.test(log('unit')));
for(const key of ['closed','open']){
 out[key]=Number(log(key).match(/PASS (\d+)/)?.[1]);assert.ok(out[key]>3000);
}
for(const name of ['probe','validated'])assert.equal((log(name).match(/^PASS /gm)||[]).length,28,name);
out.cinema={browser:28,packaged:28};
for(const name of ['validated','probe','front','accept','smoke','unit','open','closed','package','trailer','theatre','anim','classic']){
 fs.writeFileSync(path.join(dir,name+'.log'),log(name));
}
out.wardrobe=json(path.join(pack,'summary.json'));
assert.equal(out.wardrobe.issues.length,0);
out.theatre=json(path.join(pack,'theatre.json')).length;
assert.equal(out.theatre,22);
for(const [key,val] of Object.entries(manifest.files))assert.equal(hash(path.join(root,'dist',key)),val,key);
assert.equal(hash(path.join(pack,manifest.file)),manifest.sha256);
const archive=path.join(root,'dist','Custard Knights-win32-x64','resources','app.asar');
const asar=require('@electron/asar');
for(const name of ['index.html','game/story-scenes.js','game/cinema.js','game/court.png','game/mass-battle.js','game/mass-battle-ui.js','game/mass-battle.css','game/faction-art.js','game/channel-support.js','game/tournament-art.js','game/campaign.js','game/campaign-ui.js','game/bakery-opening.js',...['theft','supper'].flatMap(f=>[0,1,2].map(i=>'game/'+f+i+'.webp'))]){
 assert.equal(sha(asar.extractFile(archive,name)),hash(path.join(root,name)),name);
}
const meta=json(path.join(pack,'media/CAPTURE-NOTES.json'));
assert.equal(meta.indexSha256,hash(path.join(root,'index.html')));
for(const [name,value] of Object.entries(meta.spriteSha256))assert.equal(value,hash(path.join(root,'sprites',name+'.js')));
out.total=Object.values(out.checks).reduce((n,v)=>n+v,0);
fs.writeFileSync(path.join(pack,'checks.json'),JSON.stringify(out,null,2));
fs.copyFileSync(path.join(root,'release/court-review.html'),path.join(pack,'index.html'));
const plan=read(path.join(root,'release/ART-TO-STEAM.md')).replaceAll('../build/Steam-court/','./').replaceAll('../build/remodel/','./Blender/');
fs.writeFileSync(path.join(pack,'ART-TO-STEAM.md'),plan);
console.log(out);
