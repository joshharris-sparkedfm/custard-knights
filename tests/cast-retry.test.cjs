'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
function harness(){
 const listeners={},state={clock:100,draws:0,programs:0,checks:0,deleted:0,paint:0};
 const gl=new Proxy({
  NO_ERROR:0,isContextLost:()=>!!state.lost,
  createProgram(){state.programs++;return {};},
  getShaderParameter:()=>!state.shaderError,getProgramParameter:()=>true,
  getShaderInfoLog:()=>'compilation failed',
  createBuffer:()=>state.deny?null:{},deleteBuffer(){state.deleted++;},
  drawElements(){state.draws++;},
  getError(){state.checks++;return state.failAt===state.checks?0x505:0;}
 },{get:(o,name)=>o[name]??(()=>{})});
 const surface={addEventListener(name,f){listeners[name]=f;},getContext:()=>gl};
 const part=['AAAAAAAAAAAAAAAA','AAAAAAAA'];
 const window={CKArmourKit:{parts:{visitor:part,body:part,blade_spoon:part}},
  CKCastRaster:{create:()=>({sheet:{width:1536,height:1440,getContext:()=>({clearRect(){}})},stats:()=>({}),paint(){state.paint++;}})}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../game/armour.js'),'utf8'),{
  window,document:{createElement:()=>surface},atob,Date:{now:()=>state.clock},console:{warn(){}}
 });
 const rig=window.CKArmour;
 const draw=(load='')=>{
  assert.ok(rig.visitor({drawImage(){}},120,330,220,{t:1,load}));
  return rig.stats().renderer;
 };
 return {state,rig,listeners,draw};
}
test('a refused index allocation discards old outfits and the next batch can recover',()=>{
 const {state,rig,draw}=harness();
 assert.equal(draw(),'webgl2');assert.equal(state.checks,3);
 assert.equal(draw(),'webgl2');assert.equal(state.checks,3);
 state.deny=true;
 assert.equal(draw('spoon'),'fallback');assert.equal(state.deleted,1);
 assert.equal(rig.stats().outfits,0);
 state.deny=false;state.clock+=999;
 assert.equal(draw(),'fallback');assert.equal(state.draws,2);
 state.clock++;
 assert.equal(draw('spoon'),'webgl2');assert.equal(rig.stats().fault,'');
 assert.equal(state.checks,5);assert.equal(state.programs,1);assert.equal(state.paint,2);
});
test('an actual loss supersedes a pending probe and checks the first restored draw',()=>{
 const {state,listeners,draw,rig}=harness();
 draw();state.failAt=state.checks+1;assert.equal(draw('spoon'),'fallback');
 state.lost=true;listeners.webglcontextlost({preventDefault(){}});
 state.clock+=60000;
 assert.equal(draw(),'fallback');assert.equal(state.draws,2);
 assert.equal(rig.stats().fault,'context lost');
 state.lost=false;listeners.webglcontextrestored();state.failAt=state.checks+3;
 assert.equal(draw(),'fallback');assert.equal(state.programs,2);
 state.clock+=1000;
 assert.equal(draw(),'webgl2');assert.equal(state.checks,state.failAt+2);
});
test('a shader failure does not retry a partially linked program',()=>{
 const {state,draw}=harness();
 state.shaderError=true;assert.equal(draw(),'fallback');
 state.clock+=60000;
 assert.equal(draw(),'fallback');assert.equal(state.programs,1);assert.equal(state.draws,0);
});

test('a failed vertex upload releases its partial resources and starts a fresh program',()=>{
 for(const check of [1,2]){
  const {state,draw,rig}=harness();
  state.failAt=check;
  assert.equal(draw(),'fallback');
  assert.equal(state.draws,0);assert.equal(state.deleted,1);
  assert.equal(rig.stats().fault,'Mesh upload failed');
  state.clock+=1000;
  assert.equal(draw(),'webgl2');assert.equal(state.programs,2);assert.equal(state.draws,1);
 }
});

function checkGrid(rig,count,seats,mount='',boss=false){
 const actors=Array.from({length:count},(_,id)=>({id,human:1,visitor:true,x:id,y:0,color:'#efac23',
  face:0,turn:0,reach:0,crouch:0,walk:0,look:0,broodBoss:boss&&id===0}));
 const options={world:{width:1280,height:720},mounted:()=>mount,winner:()=>false,local:e=>e.id>=count-seats};
 assert.ok(rig.prepare(actors,1,false,options),rig.stats().cpuFault||rig.stats().fault);
 const boxes=[];
 const probe={drawImage(sheet,x,y,w,h,dx,dy,dw,dh){
  assert.ok(x>=0&&y>=0&&x+w<=1536&&y+h<=1440);
  assert.equal(w,h);
  for(const q of boxes)assert.ok(x+w<=q.x||x>=q.x+q.w||y+h<=q.y||y>=q.y+q.w);
  boxes.push({x,y,w,dx,dy,dw,dh});
 }};
 for(const a of actors)assert.ok(rig.draw(probe,a,22,false));
 assert.equal(boxes.length,count);
 return boxes;
}
test('the local player owns the spare pixels without changing their scale or foot anchor',()=>{
 const {rig}=harness();
 const [remote,local]=checkGrid(rig,2,1);
 assert.equal(remote.w,240);
 assert.equal(local.w,320);
 for(const k of ['dx','dy','dw','dh'])assert.equal(local[k],remote[k]);
 const row=checkGrid(rig,8,5);
 assert.equal(row.filter(q=>q.w===320).length,4);
});
test('a mounted crowd and a full army keep every slot when the atlas has no spare rows',()=>{
 const {rig}=harness();
 for(const [count,mount,side] of [[56,'pony',182],[100,'',144],[100,'pony',144]]){
  const row=checkGrid(rig,count,4,mount);
  assert.ok(row.every(p=>p.w===side));
 }
});
test('local couch seats stay clear of a software boss during device loss and recover on restoration',()=>{
 const {rig,state,listeners}=harness();
 const live=checkGrid(rig,19,4,'',true);
 assert.equal(live[0].w,240);assert.equal(live.at(-1).w,320);
 state.lost=true;listeners.webglcontextlost({preventDefault(){}});
 const fallback=checkGrid(rig,100,4,'',true);
 assert.equal(fallback[0].w,256);
 assert.equal(fallback[1].w,100);
 assert.deepEqual(fallback.slice(-4).map(q=>q.w),[176,176,176,176]);
 state.lost=false;listeners.webglcontextrestored();
 assert.deepEqual(checkGrid(rig,19,4,'',true),live);
});
