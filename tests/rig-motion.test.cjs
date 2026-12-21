const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const combat=require('../game/mass-battle.js').combat;
const load=name=>fs.readFileSync(path.resolve(__dirname,'../game',name+'.js'),'utf8');
const window={};
vm.runInNewContext(load('armour-kit'),{window});
// Exercise the production pose with its own bind-space contact samples and no GL calls.
const src=load('armour').replace('root.CKArmour={',`
 offline=true;readMesh('pony');readMesh('bird_base');
 root.soles=contact;
 root.sample=(actor,t,mount,win,beat)=>{animate(actor,t,mount,win,beat);return Array.from(joints)};
 root.CKArmour={`);
vm.runInNewContext(src,{window,atob,document:{createElement:()=>({addEventListener(){}})}});
function frame(kind,el,face,mount='',actor={}){
 const spec=combat.swords[kind],d=spec.dur;
 const beat={kind,d,el,phase:el<=.06?'anticipation':el<d-.06?'contact':'recovery',
  edge:spec.a0+combat.sweep(spec,el/d),p:(el-.06)/(d-.12),out:(el-d+.06)/.06};
 const joints=window.sample({face,blade:'steel',fx:{},...actor},el,mount,false,beat);
 return (i,x=0,y=0,z=0)=>[0,1,2].map(k=>{
  const j=i*16+k;return joints[j+12]+joints[j]*x+joints[j+4]*y+joints[j+8]*z;
 });
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('Bashes plant the shield during contact and keep the glove attached across seats',()=>{
 for(const mount of ['','pony','steve'])for(let j=0;j<16;j++){
  const angle=j*Math.PI/8;
  const pos=t=>frame('bash',t,angle,mount);
  for(let i=0;i<18;i++){
   const m=pos(i*.01);
   assert.ok(distance(m(4,.62,-.15,.56),m(5,0,.115,0))<1e-5);
  }
  const forward=t=>{
   const [x,y]=pos(t)(5);return x*Math.cos(angle)-y*Math.sin(angle);
  };
  assert.ok(forward(.035)<forward(0)-.06);
  assert.ok(forward(.09)-forward(.035)>.59);
  assert.ok(Math.abs(forward(.084)-forward(.12))<.04);
  assert.ok(forward(.17)<forward(.12)-.28);
 }
});
test('Steel stays legible and follows the real sweep from the hand on foot and both mounts',()=>{
 for(const kind of ['light','heavy','stab'])for(const mount of ['','steve','pony']){
  const spec=combat.swords[kind];
  for(let i=0;i<32;i++)for(let j=0;j<=6;j++){
   const face=i*Math.PI/16,el=.06+j*(spec.dur-.12)/6;
   const m=frame(kind,el,face,mount),palm=m(3,-.62,-.15,.56);
   assert.ok(distance(palm,m(6))<1e-5);
   const [x,y,z]=m(6,0,0,1.46).map((v,k)=>v-palm[k]);
   const aim=face+(kind==='stab'?0:spec.a0+combat.sweep(spec,el/spec.dur));
   const delta=Math.atan2(-y,x)-aim;
   assert.ok(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.1);
   // At every sample the projected blade should read at more than
   // half length, even when pointing towards the camera.
   for(const tilt of [.225,.30]){
    assert.ok(Math.hypot(x,y*tilt+z*Math.sqrt(1-tilt**2))>.80);
   }
  }
 }
});

function creature(mount,t,extras={}){
 const j=window.sample({fx:{},id:1,face:1.1,blade:'steel',walk:t*6,vx:160,...extras},t,mount,false,null);
 assert.ok(j.every(Number.isFinite));
 return (slot,x,y,z)=>[0,1,2].map(k=>{
  const i=slot*16+k;return j[i+12]+x*j[i]+y*j[i+4]+z*j[i+8];
 });
}
test('peck, rush, stagger and saddle poses keep a foot planted and clear of the ground',()=>{
 for(const mount of ['pony','bird','steve'])for(let i=0;i<120;i++){
  const t=i/60;
  const state=mount!=='bird'?{}:i<30?{state:'tell',timer:1.12*(1-i/30)}:
   i<60?{state:'rush'}:i<90?{vx:0,stun:1}:{vx:0,peckStrike:(120-i)/30};
  const pos=creature(mount,t,state),heights=[];
  for(const foot of window.soles[mount==='pony'?'pony':'bird_base'].entries()){
   const [k,points]=foot;
   if(!points.length)continue;
   let min=Infinity;
   for(let j=0;j<points.length;j+=3)min=Math.min(min,pos(11+k,points[j],points[j+1],points[j+2])[2]);
   assert.ok(min>=-.00001&&min<=.178);heights.push(min);
  }
  assert.equal(heights.length,mount==='pony'?4:2);
  assert.ok(Math.min(...heights)<.00001);
 }
});
test('beak dips into contact and the coronet stays bound to the skull',()=>{
 const poses=[{peckWind:1},{},{peckStrike:1}].map(e=>creature('bird',0,{vx:0,...e}));
 const z=poses.map(f=>f(17,0,-.93,1.2)[2]);
 assert.ok(z[0]-z[1]>.17&&z[1]-z[2]>.38);
 for(const f of poses)assert.ok(Math.abs(distance(f(17,0,-.4,1.24),f(17,0,-.4,1.54))-.3*1.03)<.00001);
});
