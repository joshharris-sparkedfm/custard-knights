const test=require('node:test'),assert=require('node:assert/strict');
const {fields,terrain}=require('../game/mass-battle.js');
const {waterDepth,wake}=require('../game/faction-art.js');
test('river surfaces follow the same bridge and bank limits as simulation',()=>{
 for(const [mode,f] of Object.entries(fields)){
  for(let x=0;x<3200;x+=13)for(let y=0;y<1800;y+=11){
   const d=waterDepth(f,x,y);
   assert.ok(d>=0&&d<=1);
   if(d>0)assert.ok(terrain(mode,x,y)<1);
  }
  for(const cx of f.rivers){
   assert.equal(waterDepth(f,cx,600),1);
   assert.equal(waterDepth(f,cx+f.half,600),0);
   assert.equal(waterDepth(f,cx+f.half-18.5,600),.5);
   for(const y of f.lanes)assert.equal(waterDepth(f,cx,y+f.road),0);
  }
 }
});
test('wake respects stationary, dry and still scenery states',()=>{
 const p={vx:135,vy:0,slot:4};let count=0,depth=0;
 const c=new Proxy({save(){depth++},restore(){depth--},fill(){count++}},{get(t,k){return t[k]||(()=>{})}});
 wake(c,p,1,0);wake(c,p,0,1);wake(c,{vx:0,vy:0},1,1);
 assert.equal(count,0);wake(c,p,1,2,true);assert.equal(count,6);assert.equal(depth,0);
});