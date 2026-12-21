// Assemble a self-contained, local visual index. Never add the generated
// sheets, test profiles or raw logs to the repository or release package.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [out,...folders]=process.argv.slice(2);
assert(out&&[3,6].includes(folders.length),'Usage: node qa/outfit-book.cjs OUTPUT FOOT PONY STEVE [REAR_FOOT REAR_PONY REAR_STEVE]');
const runs=folders.map(f=>JSON.parse(fs.readFileSync(path.join(f,'outfits.json'),'utf8')));
const axes=runs[0].axes,perHouse=Object.values(axes).reduce((n,a)=>n*a.length,1);
const houses=['custardia','rice','angel'];
const mounts=['foot','pony','steve'];
const stride=960,images=[];
for(const [i,r] of runs.entries()){
 assert.equal(r.mount||'foot',mounts[i%3]);
 assert.equal(r.face,i<3?1.24:4.38);
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.axes,axes);
 assert.equal(r.checked,perHouse*houses.length);
 for(let start=0;start<perHouse;start+=stride)for(const h of houses){
  const file=h+'-'+String(start).padStart(6,'0')+'.jpg';
  const page=r.pages.find(p=>p.file===file);
  assert(page&&page.renderer==='webgl2'&&!page.fringe&&!page.issues.length);
  assert.equal(page.house,h);assert.equal(page.start,start);
  assert.equal(page.count,Math.min(perHouse-start,stride));
  const src=path.join(folders[i],file);
  assert(fs.statSync(src).size>5000);
  images.push({src,file:(i>=3?'rear-':'')+mounts[i%3]+'-'+file});
 }
}
fs.mkdirSync(out);
const dir=path.join(out,'sheets');fs.mkdirSync(dir);
for(const {src,file} of images)fs.copyFileSync(src,path.join(dir,file),fs.constants.COPYFILE_EXCL);
const html=fs.readFileSync(path.join(__dirname,'outfit-book.html'),'utf8');
for(const f of ['lilita-one-latin-400-normal.woff2','lilita-one-LICENSE.txt','nunito-latin-800-normal.woff2','nunito-LICENSE.txt'])
 fs.copyFileSync(path.join(__dirname,'../vendor',f),path.join(out,f));
fs.copyFileSync(path.join(__dirname,'../game/great-hall.webp'),path.join(out,'hall.webp'));
const config={axes,houses,mounts,perHouse,stride,reverse:runs.length===6};
fs.writeFileSync(path.join(out,'index.html'),html.replace('/* catalog */null',JSON.stringify(config).replace(/</g,'\\u003c')));
console.log(images.length,'sheets',perHouse*houses.length*runs.length,'renders');
