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
  CKCastRaster:{create:()=>({sheet:{},stats:()=>({}),paint(){state.paint++;}})}};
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
