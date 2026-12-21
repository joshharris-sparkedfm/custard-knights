const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
function boot(){
 const window={},tiles=[],events={},clock={now:()=>100},fault={fail:false};
 const context=vm.createContext({window,atob,Date:clock,document:{createElement:()=>({
   addEventListener:(name,fn)=>events[name]=fn,
   getContext:type=>type==='2d'?{
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:({data})=>{
     if(fault.fail)throw Error('simulated surface fault');
     tiles.push({ink:data.filter((v,i)=>i%4===3&&v===255).length,hash:crypto.createHash('sha256').update(data).digest('hex')});
    }
   }:null
 })}});
 for(const src of ['armour-kit','cast-raster','armour']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../game/'+src+'.js'),'utf8'),context);
 }
 return {rig:window.CKArmour,tiles,events,fault,clock};
}
test('missing WebGL uses live kit geometry and does not carry the previous rider into a prop',()=>{
 const {rig,tiles}=boot();
 const opts={mounted:e=>e.ride||'',winner:()=>false};
 function frame(actor){
  assert.ok(rig.prepare([actor],1,true,opts),rig.stats().cpuFault);
  assert.ok(rig.has(actor));assert.ok(tiles.at(-1).ink>140);return tiles.at(-1).hash;
 }
 const arrow=frame({scenery:'bow_shaft',angle:1.3});
 const e={id:1,face:.32,color:'#efb734',house:'custardia',kit:{helm:'great'},walk:1,vx:0,vy:0};
 const base=frame(e),helm=frame({...e,kit:{helm:'horned'}}),bow=frame({...e,campaignRole:'archer',nock:.8});
 const lifted=frame({...e,campaignRole:'archer',nock:.03});
 assert.equal(new Set([base,helm,bow,lifted,frame({...e,ride:'pony'}),frame({...e,ride:'steve'})]).size,6);
 assert.equal(frame({scenery:'bow_shaft',angle:1.3}),arrow);
 assert.equal(frame(e),base);
 assert.equal(rig.stats().cpuFault,'');assert.equal(rig.stats().draws,0);
});
test('temporary software surface failure is retried, and restoration discards fallback poses',()=>{
 const {rig,events,fault,clock}=boot();
 const e={scenery:'coopFront'},opts={mounted:()=>'',winner:()=>false};
 fault.fail=true;
 assert.equal(rig.prepare([e],1,true,opts),false);
 assert.equal(rig.liveRig(),false);
 fault.fail=false;clock.now=()=>3300;
 assert.ok(rig.liveRig());assert.ok(rig.prepare([e],1,true,opts));assert.ok(rig.has(e));
 events.webglcontextrestored();assert.equal(rig.has(e),false);assert.equal(rig.stats().renderer,'cold');
});
test('water clips submerged soles and reflected light follows the arena',()=>{
 const {rig,tiles}=boot(),actor={id:2,house:'rice',color:'#3cd2c0',face:.6,walk:.4,x:313,y:215};
 const shot=(scene,waterDepth,meleeLight=0)=>{
  assert.ok(rig.prepare([{...actor,waterDepth,meleeLight}],3,false,{scene,world:{width:960,height:540},mounted:()=>'',winner:()=>false}));
  return tiles.at(-1);
 };
 const dry=shot('bog',0),wet=shot('bog',1);
 assert.ok(wet.ink<dry.ink&&wet.ink>.5*dry.ink);
 assert.equal(new Set([dry.hash,wet.hash,shot('bog',1,.8).hash,shot('dungeon',0).hash]).size,4);
 assert.deepEqual(shot('bog',0),dry);
});
test('reused crowd poses never hide a player or a new splash',()=>{
 const {rig,tiles}=boot(),opts={scene:'bog',world:{width:800,height:500},mounted:()=>'',winner:()=>false};
 const crowd=Array.from({length:18},(_,i)=>({id:i,house:'rice',face:1,color:'#57a4db',x:i*41,y:153}));
 assert.ok(rig.prepare(crowd,1,false,opts));
 crowd[1].netId='guest';crowd[3].waterDepth=.93;crowd[5].meleeLight=.67;
 assert.ok(rig.prepare(crowd,1.01,false,opts));
 assert.equal(rig.stats().reuses,6);
 assert.equal(tiles.length,30);
});

test('the stage accepts the thrown spoon and pins the same mesh after impact',()=>{
 const {rig,tiles}=boot(),c={drawImage(){}};
 for(const angle of [1.12,-.26,-.26]){
  assert.equal(rig.stage(c,[{scenery:'lodged',x:342,y:407,scale:53,angle}]),true);
  assert.ok(tiles.at(-1).ink>90);
 }
 assert.notEqual(tiles[0].hash,tiles[1].hash);
 assert.equal(tiles[1].hash,tiles[2].hash);
});
