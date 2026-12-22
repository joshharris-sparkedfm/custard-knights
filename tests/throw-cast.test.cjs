'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
// Use the same fit list and joint matrices as the software renderer, before
// projection. No changes to the game actors or GPU readbacks are needed.
function rig(){
 const window={},document={createElement:()=>({addEventListener(){}})};
 const c=vm.createContext({window,document,atob});
 vm.runInContext(fs.readFileSync(require.resolve('../game/armour-kit.js'),'utf8'),c);
 const source=fs.readFileSync(require.resolve('../game/armour.js'),'utf8');
 vm.runInContext(source.replace('root.CKArmour={',`
  offline=true;
  for(const k of ['pony','bird_base'])soles(k,readMesh(k).v);
  root.sample=(e,t,m)=>{
   const fit=poseActor(e,t,m,{winner:()=>false,beat:e=>({kind:e.swingKind,phase:'contact',p:.4,el:.09,edge:0})});
   return {fit,m:Array.from(joints)};
  };
  root.CKArmour={`),c);
 return window;
}
const w=rig();
const actor=kind=>({id:1,face:0,walk:0,vx:0,vy:0,kit:{helm:'great'},wpn:{kind,ammo:2},fired:kind,firedAt:5,fireSpan:kind==='croissant'?.9:.6});
const palm=({m})=>[0,1,2].map(i=>m[60+i]-.62*m[48+i]-.15*m[52+i]+.56*m[56+i]);
test('thrown props leave on the fire tick and come back from the belt for the next round',()=>{
 for(const kind of ['bombs','croissant'])for(const mount of ['','pony','steve'])for(let yaw=0;yaw<8;yaw++){
  const e=Object.freeze({...actor(kind),face:yaw*Math.PI/4});
  for(const age of [-.01,0,.055,.15,.22,.24,e.fireSpan-.151,e.fireSpan-.08,e.fireSpan]){
   const {fit,m}=w.sample(e,5+age,mount);
   assert(m.every(Number.isFinite),kind+' '+age);
   assert.equal(fit.includes('held_'+kind),age<0||age>e.fireSpan-.15);
   assert(!fit.includes('forged'));
  }
  const last={...e,wpn:null};
  for(const age of [0,.055,.15,.24,.4]){
   const {fit}=w.sample(last,5+age,mount);
   assert(!fit.includes('held_'+kind));assert.equal(fit.includes('forged'),age>=.22);
  }
 }
});
test('the launch point meets the throwing palm within saddle motion across headings',()=>{
 for(const kind of ['bombs','croissant'])for(const mount of ['','pony','steve'])for(let yaw=0;yaw<12;yaw++)for(const speed of [0,77,220]){
  const e={...actor(kind),face:yaw*Math.PI/6,vx:speed,walk:yaw*.712},r=26;
  const [x,y,z]=palm(w.sample(e,5,mount));
  const p=w.CKArmour.castOrigin(kind==='croissant',e.face,r,mount,5,e);
  const d=Math.hypot(p.x-x*r*1.28,p.y-r*.72+r*1.28*(.42*y+Math.sqrt(1-.42*.42)*z));
  assert(d<.12,kind+' '+mount+' '+d);
 }
});
test('blocking, landed thrusts and new gear take priority over the release',()=>{
 for(const kind of ['bombs','croissant']){
  const e=actor(kind);
  const guard=w.sample({...e,blocking:true,castAngle:2},5.04,'');
  assert(!guard.fit.includes('held_'+kind));
  assert.deepEqual(palm(guard),palm(w.sample({...e,blocking:true,fired:null},5.04,'')));
  const thrust=w.sample({...e,swing:.09,swingKind:'stab'},5.04,'');
  assert(thrust.fit.includes('forged')&&!thrust.fit.includes('held_'+kind));
  assert(w.sample({...e,wpn:{kind:'cannon'}},5.04,'').fit.includes('held_cannon'));
 }
 const engineer={...actor('bombs'),regimentRole:'engineer',wpn:null};
 assert(!w.sample(engineer,5.05,'').fit.includes('held_bombs'));
 assert(w.sample(engineer,5.24,'').fit.includes('forged'));
});
