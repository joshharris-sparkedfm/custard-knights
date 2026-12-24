'use strict';
// Is there a line in release/RIGHTS-LEDGER.json for everything that goes out with the game?
//   node scripts/rights-check.cjs          every file has an entry and no hash has moved
//   node scripts/rights-check.cjs --store  the same, and no gap is left open
// This file and the ledger are public, so a gap is only a short label here. Josh keeps the full questions.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'..'),LEDGER='release/RIGHTS-LEDGER.json';
// The Windows app takes these folders whole. See createStage in scripts/package.cjs.
// The web page also plays audio/stream, and the program's icon is built in from art/store.
const FOLDERS=['sprites','vendor','game','audio'],KEEP=/\.(js|css|woff2|mp3|ogg|wav|m4a|webp|png|json|txt)$/i;
const SINGLES=['index.html','app.webmanifest','menu-theme.mp3','art/keyart/home.webp','art/store/exports/app.ico','art/store/exports/app.icns'];
const TEXT=/\.(js|cjs|css|json|txt|html|webmanifest)$/i,BLANK='[contact address needed]';
// Code has no hash, so a file this big under a code pattern is really a picture or a model.
const CODE_LIMIT=256*1024;

function shipped(root=ROOT){
 const out=SINGLES.filter(f=>fs.existsSync(path.join(root,f)));
 const list=(folder,keep,deep)=>{
  const at=path.join(root,folder);if(!fs.existsSync(at))return;
  for(const row of fs.readdirSync(at,{withFileTypes:true})){
   const name=folder+'/'+row.name;if(row.name.startsWith('.'))continue;
   if(row.isDirectory()){if(deep)list(name,keep,deep);}else if(keep.test(row.name))out.push(name);
  }
 };
 for(const folder of FOLDERS)list(folder,KEEP,true);
 list('desktop',/\.(cjs|png)$/i,false);list('art/app',/\.png$/i,false);
 return out.sort();
}
// Git gives Windows different line endings, so text is hashed with plain ones.
function hash(file,name=file){
 let bytes=fs.readFileSync(file);
 if(TEXT.test(name))bytes=Buffer.from(bytes.toString('latin1').replaceAll('\r\n','\n'),'latin1');
 return crypto.createHash('sha256').update(bytes).digest('hex');
}
const pattern=glob=>RegExp('^'+glob.replace(/[.+^${}()|[\]\\]/g,'\\$&').replaceAll('*','[^/]*')+'$');
function contact(root=ROOT){
 const file=path.join(root,'game','about.js');
 return fs.existsSync(file)?require(file).CONTACT:BLANK;
}
function check(root=ROOT,{store=false,ledger=JSON.parse(fs.readFileSync(path.join(root,LEDGER),'utf8')),files=shipped(root),address}={}){
 const faults=[],owner=new Map(),globs=[];
 for(const entry of ledger.entries){
  for(const key of ['id','what','maker','made','terms','proof','ai'])if(!entry[key])faults.push(`${entry.id||'An entry'} does not say: ${key}`);
  for(const gap of entry.gaps||[])if(!ledger.gaps[gap])faults.push(`${entry.id} names a gap that has no label: ${gap}`);
  for(const glob of entry.match||[])globs.push(pattern(glob));
  for(const [file,want] of Object.entries(entry.files||{})){
   if(owner.has(file))faults.push(`${file} is in two entries: ${owner.get(file)} and ${entry.id}`);
   owner.set(file,entry.id);
   if(!fs.existsSync(path.join(root,file)))faults.push(`${file} is in the ledger but not in the game`);
   else{const now=hash(path.join(root,file),file);if(now!==want)faults.push(`${file} has changed since ${entry.id} was written. It is now ${now}`);}
  }
 }
 for(const file of files){
  if(owner.has(file))continue;
  if(!globs.some(g=>g.test(file)))faults.push(`${file} has no entry`);
  else if(file!=='index.html'&&fs.statSync(path.join(root,file)).size>CODE_LIMIT)faults.push(`${file} is too big to be only code. Give it its own entry`);
 }
 const gaps=[];
 if(store){
  for(const [id,label] of Object.entries(ledger.gaps)){
   const touched=ledger.entries.filter(e=>e.gaps?.includes(id));
   if(touched.length)gaps.push({id,label,entries:touched.map(e=>e.id)});
  }
  if((address??contact(root)).trim()===BLANK)gaps.push({id:'contact',label:'contact address',entries:['CONTACT in game/about.js']});
 }
 return {files:files.length,faults,gaps,ok:!faults.length&&!gaps.length};
}
if(require.main===module){
 const store=process.argv.includes('--store'),result=check(ROOT,{store});
 console.log(`Rights check: ${result.files} files go out with the game.`);
 for(const fault of result.faults)console.log('FAULT  '+fault);
 if(!result.faults.length)console.log('Every one has an entry and no hash has moved.');
 for(const gap of result.gaps)console.log(`GAP  ${gap.label} (${gap.entries.length>4?gap.entries.length+' entries':gap.entries.join(', ')})`);
 if(store)console.log(result.ok?'Nothing is left open. Somebody qualified still has to read it.':`Not ready for a shop: ${result.gaps.length} gaps open. Josh keeps the full question for each.`);
 process.exitCode=result.ok?0:1;
}
module.exports={shipped,hash,check,contact,BLANK,LEDGER};
