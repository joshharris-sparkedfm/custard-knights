const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function study(){
 const shots=[];
 class Image{
  set src(key){
   this.file=key;
   if(key.includes('frieze')){this.naturalWidth=1920;this.naturalHeight=1872;}
   else if(/(mill|keep|orchard)/.test(key)){this.naturalWidth=1920;this.naturalHeight=1200;}
   else {this.naturalWidth=1800;this.naturalHeight=960;}
  }
 }
 const window={Image};
 vm.runInNewContext(fs.readFileSync(require.resolve('../game/chapter-art.js'),'utf8'),window);
 const ctx={drawImage:(img,...args)=>shots.push([img,...args]),save(){},restore(){},fillRect(){}};
 return {art:window.CKChapterArt,ctx,shots};
}
test('Chapter frames sample only their own gallery with 18 world units of bleed',()=>{
 const {art,ctx,shots}=study();
 for(const [j,id] of ['opening','biscuit','steve','guard','banquet','bridge','stirling','rind'].entries()){
  shots.length=0;
  assert.equal(art.field(ctx,id),true);
  assert.equal(shots.length,3);
  assert.equal(shots[1][0].file,'game/frieze.webp');
  assert.deepEqual(shots[1].slice(1),[0,27+j*234,1920,180,0,0,1280,120]);
  assert.deepEqual(shots[2].slice(1),[40,120,1200,640]);
  assert.ok(art.stats().resident.length<=3);
 }
});
test('Missing or partial district artwork keeps the original frame and clears stale state',()=>{
 const {art,ctx,shots}=study();
 art.field(ctx,'puddings');
 shots[1][0].naturalHeight=0;
 shots.length=0;
 assert.equal(art.field(ctx,'homecoming'),true);
 assert.deepEqual(shots.map(([img])=>img.file),['game/field-orchard.webp','game/field-bakery.webp']);
 assert.equal(art.framed(),true);
 assert.equal(art.field(ctx,'missing'),false);
 assert.equal(art.framed(),false);
 assert.equal(art.stats().active,null);
});
