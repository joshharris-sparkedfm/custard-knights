// Rebuild the evidence index only after all final candidate runs finish.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const hearth=process.argv.includes('--hearth'),candidate=hearth?'hearth':'lantern';
const root=path.resolve(__dirname,'..'),base=path.join(root,'build',candidate),pack=path.join(root,'build','Steam-'+candidate);
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const json=file=>JSON.parse(read(file));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hash=file=>sha(fs.readFileSync(file));
const log=name=>read(path.join(base,name+'.log'));
const manifest=json(path.join(pack,'manifest.json')),dir=path.join(pack,'evidence');
fs.mkdirSync(dir,{recursive:true});
const out={name:manifest.file,sha256:manifest.sha256,fileCount:Object.keys(manifest.files).length,checks:{},automated:true,notes:'Synthetic input and isolated saves. See individual reports for scope. Previous cosmetic visibility checks sample one orientation per outfit.'};
for(const name of ['home-navigation','arena-size','story-presentation','bakery-story','story-transitions','homecoming','bowl-diversion','rind-rescue','channel-support','steve-route','pause-controller','charge-guidance','soundtrack-packaged','faction-desktop']){
 const src=path.join(__dirname,'results',candidate+'-'+name,name==='faction-desktop'?'result.json':'report.json');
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
for(const name of ['probe','validated'])assert.equal((log(name).match(/^PASS /gm)||[]).length,30,name);
out.cinema={browser:30,packaged:30};
const battles=json(path.join(pack,'simulations.json'));
assert.equal(battles.length,9);
assert.ok(battles.every(s=>s.status==='finished'&&s.valid));
out.fullBattles=battles.length;
assert.equal((log('choice').match(/^PASS /gm)||[]).length,5);
out.bridgeChoice=5;
for(const name of ['rank','honours','ride','ridden']){
 out[name]=(log(name).match(/^PASS /gm)||[]).length;
 assert.equal(out[name],['rank','honours'].includes(name)?5:hearth?9:8,name);
}
const sweep=json(path.join(pack,'balance.json'));
assert.equal(sweep.length,14);
assert.ok(sweep.every(s=>s.cause==='castle'));
for(let i=1;i<=3;i++)assert.deepEqual(json(path.join(base,'pass'+i+'.json')),sweep);
out.stress={identicalRepeats:3,battlesPerSweep:sweep.length,scope:'Local Node process on restricted core set'};
assert.match(log('npm'),/# fail 0/);
out.hold='Investigate the intermittent Windows Node test exit and repeat on a second PC. Simulated players only.';
for(const name of ['npm','rank','honours','ride','ridden','pass1','pass2','pass3','choice','longplay','validated','probe','front','accept','smoke','unit','open','closed','package','trailer','theatre','anim','classic']){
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
for(const name of ['index.html','game/story-scenes.js','game/cinema.js','game/court.png','game/lantern.png',...(hearth?['game/chapter-art.js','game/hearth.png','game/controls.js']:[]),'game/harvest.png','game/palfrey.png','game/company.png','game/inlays.png','game/faction-career.js','game/mass-battle-wire.js','game/mass-battle.js','game/mass-battle-ui.js','game/mass-battle.css','game/faction-art.js','game/channel-support.js','game/tournament-art.js','game/campaign.js','game/campaign-ui.js','game/bakery-opening.js',...['theft','supper','halfway','return'].flatMap(f=>[0,1,2].map(i=>'game/'+f+i+'.webp'))]){
 assert.equal(sha(asar.extractFile(archive,name)),hash(path.join(root,name)),name);
}
for(const folder of ['stable','front']){
 const notes=json(path.join(pack,folder,'CAPTURE-NOTES.json'));
 assert.equal(notes.indexSha256,hash(path.join(root,'index.html')));
 for(const [key,sha] of Object.entries(notes.battleFiles))assert.equal(hash(path.join(root,key)),sha);
}
const perf=json(path.join(pack,'performance.json'));
for(const [key,sha] of Object.entries(perf.source))assert.equal(hash(path.join(root,key)),sha);
out.samples=perf.results;
const meta=json(path.join(pack,'media/CAPTURE-NOTES.json'));
assert.equal(meta.indexSha256,hash(path.join(root,'index.html')));
for(const [name,value] of Object.entries(meta.spriteSha256))assert.equal(value,hash(path.join(root,'sprites',name+'.js')));
out.total=Object.values(out.checks).reduce((n,v)=>n+v,0);
if(hearth){
 const rounds=json(path.join(base,'completion','rounds.json'));
 assert.ok(rounds.packaged&&!rounds.errors.length&&rounds.finished.length===48);
 const combos=new Set();
 for(const r of rounds.finished){
  assert.ok(r.finite&&r.over&&Number.isFinite(r.seconds));
  combos.add(r.mode+'-'+r.map);
 }
 assert.equal(combos.size,48);
 assert.match(log('matrix'),/Runtime errors \[\]/);
 for(const dir of ['storyshots','continuous','chapters']){
  const report=json(path.join(base,dir,'route.json')),last=report.log.at(-1);
  assert.ok(report.packaged===(dir!=='chapters')&&!report.errors.length);
  assert.ok(last.id==='homecoming'&&last.status==='quiet-complete'&&new Set(last.won).size===8);
 }
 out.completedArenas=combos.size;
 out.campaign='Eight scripted wins and homecoming on an isolated save';
 for(const logName of ['completion','matrix','storyshots','chapters','continuous','stable'])fs.writeFileSync(path.join(dir,logName+'.log'),log(logName));
}
fs.writeFileSync(path.join(pack,'checks.json'),JSON.stringify(out,null,2));
fs.copyFileSync(path.join(root,'release/'+candidate+'-review.html'),path.join(pack,'index.html'));
const plan=read(path.join(root,'release/ART-TO-STEAM.md')).replaceAll('../build/Steam-'+candidate+'/','./').replaceAll('../build/remodel/','./Blender/');
fs.writeFileSync(path.join(pack,'ART-TO-STEAM.md'),plan);
console.log(out);
