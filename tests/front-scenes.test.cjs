const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const game=path.resolve(__dirname,'../game');
function fixture(){
 const images=[];
 class Image {constructor(){images.push(this);this.naturalWidth=this.naturalHeight=0;}}
 const ctx={Image};
 vm.runInNewContext(fs.readFileSync(path.join(game,'faction-art.js'),'utf8'),ctx);
 return {art:ctx.CKFactionArt,images};
}
test('only active fronts acquire a large set and late loads cannot replace a new arena',()=>{
 const {art,images}=fixture(),full=()=>images.filter(i=>/front-(ctf|siege|brawl)\.webp$/.test(i.src));
 assert.equal(full().length,0);assert.equal(art.landscape('bogus'),null);assert.equal(full().length,0);
 assert.equal(art.landscape('brawl'),null);assert.equal(art.landscape('brawl'),null);assert.equal(full().length,1);
 assert.equal(art.landscape('siege'),null);const [old,live]=full();
 Object.assign(old,{naturalWidth:3200,naturalHeight:1800});old.onload();assert.equal(art.landscape('siege'),null);
 Object.assign(live,{naturalWidth:3200,naturalHeight:1799});assert.equal(art.landscape('siege'),null);
 live.naturalHeight=1800;assert.equal(art.landscape('siege'),null);live.onload();assert.equal(art.landscape('siege'),live);
 art.leave();assert.equal(art.landscape('siege'),null);assert.equal(full().length,3);
});
test('all field previews match their game aspect and the build includes the sail rig',()=>{
 const {art}=fixture();
 for(const m of ['brawl','ctf','siege']){
  assert.equal(art.previews[m].src,'game/front-'+m+'-small.webp');
  for(const [suffix,w,h]of [['',3200,1800],['-small',800,450]]){
   const bytes=fs.readFileSync(path.join(game,'front-'+m+suffix+'.webp'));
   assert.equal(bytes.toString('ascii',8,16),'WEBPVP8 ');
   assert.equal(bytes.readUInt16LE(26)&16383,w);assert.equal(bytes.readUInt16LE(28)&16383,h);
  }
 }
 const sails=fs.readFileSync(path.join(game,'ford-sails.png'));
 assert.equal(sails.readUInt32BE(16),512);assert.equal(sails.readUInt32BE(20),512);
});