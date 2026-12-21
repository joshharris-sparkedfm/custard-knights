const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function run(script,context){vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game',script),'utf8'),context);}
test('the moving shadow projects an image surface in both facings and reuses its mask',()=>{
 const frame={width:256},copies=[],seen=[];
 const mask={canvas:{},clearRect(){},drawImage(source){assert.equal(source,frame)},fillRect(){}};
 let allocations=0;
 const context={window:{},document:{createElement(tag){allocations++;assert.equal(tag,'canvas');return Object.assign(mask.canvas,{getContext(){return mask}})}}};
 run('guild-light.js',context);
 const target={globalAlpha:1,save(){},restore(){},transform(a){seen.push(Math.sign(a))},drawImage(image,...rect){assert.equal(image,mask.canvas);copies.push(rect)}};
 for(const flip of [false,true])context.window.CKGuildLight.cast(target,frame,192,.25,flip);
 assert.equal(allocations,1);assert.deepEqual(seen,[1,-1]);
 assert.deepEqual(copies,[[-32,-48,64,64],[-32,-48,64,64]]);
});
test('all Blender modules contain packed triangles with legal material and coordinate ranges',()=>{
 const context={window:{}};
 run('gilded-models.js',context);
 const kit=context.window.CKGuildKit;
 for(const key of ['wall','pier','spire','standard','hedge','pine','crystal','kiln','belfry','guild']){
  const b=Buffer.from(kit[key],'base64');assert.ok(b.length>0);assert.equal(b.length%36,0);
  for(let i=0;i<b.length;i+=12){
   const material=b.readInt16LE(i+6);
   assert.ok(material>=0&&material<12,key);
   assert.ok(Math.abs(b.readInt16LE(i))<1.5*4096,key);
   const projected=(b.readInt16LE(i+2)*.78+b.readInt16LE(i+4)*.985)/4096;
   assert.ok(projected<2.98&&projected>-1.02,key);
  }
 }
});
test('loss of WebGL still produces depth-shaded artwork and cached storage stays bounded',()=>{
 const outputs=[];
 const pen={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){outputs.push(img.data.some(v=>v!==0))},drawImage(){},fillRect(){}};
 const context={window:{},atob,document:{createElement(){return {getContext(k){return k==='webgl2'?null:pen}}}}};
 run('gilded-models.js',context);run('gilded.js',context);
 const engine=context.window.CKGilded;
 for(const key of ['ice','ice','bog','grass','dungeon'])engine.model(pen,key,'guild',0,0,40);
 assert.equal(engine.stats().renderer,'software');assert.equal(engine.stats().atlases,3);
 assert.equal(engine.stats().bakes,4);assert.equal(outputs.length,40);assert.ok(outputs.every(Boolean));
});

test('restored software scenery is rebaked once and stale notifications cannot evict the replacement',()=>{
 let lost=false,changes=0;
 const pen={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){},drawImage(){},fillRect(){}};
 const context={window:{},atob,document:{createElement(){
  const ctx={...pen,isContextLost:()=>lost};
  return {getContext(k){return k==='webgl2'?null:ctx}};
 }}};
 run('gilded-models.js',context);run('gilded.js',context);
 const art=context.window.CKGilded;
 art.onTerrainChange(()=>changes++);
 let src;
 const draw=()=>{art.model({drawImage(image){src=image}},'ice','guild',0,0,50);return src;};
 const old=draw();
 old.oncontextlost();assert.equal(changes,1);
 const next=draw();assert.notEqual(next,old);
 old.oncontextrestored();assert.equal(changes,1);
 assert.equal(draw(),next);
 next.oncontextrestored();assert.equal(changes,2);
 const fresh=draw();assert.notEqual(fresh,next);
 lost=true;
 assert.notEqual(draw(),fresh);
 assert.equal(art.stats().bakes,4);
});
