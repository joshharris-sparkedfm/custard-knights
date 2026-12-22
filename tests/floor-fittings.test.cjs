'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
const slice=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i);a.ok(i>=0&&j>i,'missing '+from);return page.slice(i,j);};
const fn=name=>slice('function '+name+'(','\n}\n')+'\n}\n';
// A canvas that writes down everything it is asked to paint.
function recorder(){
 const log=[],state={},set=(k,v)=>{state[k]=v;log.push([k,v]);};
 const ctx=new Proxy({log,state},{
  get:(t,k)=>k in t?t[k]:k in state?state[k]:(...v)=>{
   log.push([k,...v]);
   if(k==='createRadialGradient'||k==='createLinearGradient'){const stops=[];return {stops,addColorStop:(at,col)=>stops.push([at,col])};}
  },
  set:(t,k,v)=>{set(k,v);return true;}});
 state.globalAlpha=1;return ctx;
}
function paper(){
 const made=[];
 return {made,createElement(){const c={width:0,height:0,ctx:recorder()};c.getContext=()=>c.ctx;made.push(c);return c;}};
}
const run=(code,scope)=>{vm.createContext(scope);vm.runInContext(code,scope);return scope;};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

test('no picture in the game relies on the canvas blur filter, which Safari ignores',()=>{
 for(const file of ['index.html',...fs.readdirSync(path.join(root,'game')).filter(f=>f.endsWith('.js')).map(f=>'game/'+f)])
  a.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'),/\.filter\s*=(?!=)/,file);
});
test('a wall shade is shrunk and smoothed back up, never stamped at full size as a hard box',()=>{
 const document=paper(),s=run(fn('softShade'),{document,Math}),mask={width:1120,height:640},sizes=[];
 const c=recorder();
 // Note each spare canvas size at the moment it is painted, before it is freed.
 const real=document.createElement;document.createElement=()=>{const d=real();const g=d.ctx,own=d.getContext;d.getContext=()=>{sizes.push([d.width,d.height]);return own();};return d;};
 s.softShade(c,mask,15,17,10);
 a.deepEqual(sizes.slice(0,3),[[560,320],[280,160],[140,80]]);
 const drawn=c.log.filter(o=>o[0]==='drawImage');a.equal(drawn.length,1);
 a.notEqual(drawn[0][1],mask);a.deepEqual(drawn[0].slice(2),[15,17,1120,640]);
 a.equal(c.state.imageSmoothingEnabled,true);
 // The first spare holds the smallest one, smoothed up. Nothing sharp survives.
 const up=document.made[0].ctx.log.filter(o=>o[0]==='drawImage');
 a.equal(up.length,2);a.equal(up.at(-1)[1],document.made[1]);
 a.ok(document.made.every(d=>d.width===0&&d.height===0),'spare canvases are freed for phones');
});
test('walls throw one long and one tight shade, and the factory throws them the other way',()=>{
 const seen=[],s=run(fn('wallFall'),{softShade:(c,m,x,y,b)=>seen.push([x,y,b,c.globalAlpha])});
 s.wallFall({},{},true,1);s.wallFall({},{},true,-1);
 a.equal(seen.length,4);a.ok(seen[0][0]>0&&seen[2][0]<0&&seen[0][1]>0);
 for(const [,,blur,alpha] of seen)a.ok(blur>=4&&alpha>=.3&&alpha<=.45);
});
test('crates throw a shade with one shared picture, and a broken crate leaves none behind',()=>{
 const ctx=recorder(),document=paper(),s=run(slice('let crateDusk','\nfunction drawBg('),{ctx,document,T:40,HH:16,OY:80,ROWS:2,COLS:3,grounds:{grass:{naturalWidth:9}},wallFall(){},softShade(){},
  G:{map:{theme:'grass'},grid:[['x','.','x'],['.','#','x']]}});
 const shades=()=>{ctx.log.length=0;vm.runInContext('crateShade()',s);return ctx.log.filter(o=>o[0]==='drawImage');};
 const first=shades();a.equal(first.length,3);const made=document.made.length;
 a.deepEqual(first[0].slice(2),[-6,64,80,88]);
 s.G.grid[0][0]='.';a.equal(shades().length,2);
 a.equal(document.made.length,made,'the picture is baked once');
 const frame=fn('draw');a.match(fn('drawDynamicTiles'),/crateShade\(\)/);
 a.ok(frame.indexOf('drawDynamicTiles()')<frame.indexOf('drawWarnings()')&&frame.indexOf('drawWarnings()')<frame.indexOf('drawKnight(e)'),'shade lies on the floor, under every warning and every boot');
});
// Mix the baked lobes at one point, the way the canvas would.
function darkness(log,x,y){
 let clear=1,m=[90,60,0,1,1],fill;const stack=[];
 for(const [op,...v] of log){
  if(op==='save')stack.push([...m]);if(op==='restore')m=stack.pop();
  if(op==='translate')m=[v[0],v[1],0,1,1];if(op==='rotate')m[2]=v[0];if(op==='scale'){m[3]=v[0];m[4]=v[1];}
  if(op==='fillStyle')fill=v[0];
  if(op!=='fillRect')continue;
  const dx=x-m[0],dy=y-m[1],u=(dx*Math.cos(m[2])+dy*Math.sin(m[2]))/m[3],w=(dy*Math.cos(m[2])-dx*Math.sin(m[2]))/m[4],r=Math.hypot(u,w);
  if(r>=1)continue;const s=fill.stops.map(([at,c])=>[at,+c.match(/,([\d.e-]+)\)$/)[1]]);
  const i=s.findIndex(q=>q[0]>=r),p=s[Math.max(0,i-1)],q=s[i],k=q[0]>p[0]?(r-p[0])/(q[0]-p[0]):0;
  clear*=1-(p[1]+(q[1]-p[1])*k);
 }
 return 1-clear;
}
test('every knight stands on two dark boots with a long soft fall, for one picture each',()=>{
 const ctx=recorder(),document=paper(),s=run(slice('let contactMap,dusk=1,grounded=false;','\nfunction crossingOpponent('),{ctx,document,Math});
 const knight=(...v)=>{ctx.log.length=0;s.castContact(...v);return ctx.log;};vm.runInContext('grounded=true',s);
 for(let i=0;i<30;i++)a.equal(knight(22).filter(o=>o[0]==='drawImage').length,1);
 a.equal(document.made.length,5,'boots, mounts, two floors and the menus, baked once');
 const [boots,,fall]=document.made.map(m=>(x,y)=>darkness(m.ctx.log,90+x,60+y));
 for(const side of [-18,18])a.ok(boots(side,5)>.85,'dark core under the boot at '+side);
 a.ok(boots(95,56)<.05,'the boots go down with the body, so they must not reach the next tile');
 a.ok(fall(95,56)>.3,'the long fall reaches down and to the right');
 a.ok(fall(-85,-30)<.05,'and nothing falls towards the light');
 a.ok(fall(95,56)*.72<boots(18,5)-.3,'on a lit floor the fall is softer than the core');
 const walk=knight(22).find(o=>o[0]==='drawImage'),ride=knight(22,true).find(o=>o[0]==='drawImage');
 a.notEqual(walk[1],ride[1]);
 a.ok(knight(22).find(o=>o[0]==='scale')[1]>0);vm.runInContext('dusk=-1',s);a.ok(knight(22).find(o=>o[0]==='scale')[1]<0);
});
const padCode=slice('function padFill(','function drawPadItem(');
function pads(role=null,SET={flash:true,shake:1}){
 const ctx=recorder();return run(padCode,{ctx,Math,T:40,clamp,SET,NET:{role},G:{clock:10},fittings:{naturalWidth:1152}});
}
test('the plinth ring fills as the next weapon comes and is full when it lands',()=>{
 const s=pads(),p={x:100,y:100,item:null,cd:8},turn=()=>{s.ctx.log.length=0;s.padRing(p);const e=s.ctx.log.filter(o=>o[0]==='ellipse')[p.item?0:1];return e?(e[7]-e[6])/(Math.PI*2):0;}; // The first is the groove.
 a.equal(turn(),0);p.cd=6;a.ok(Math.abs(turn()-.25)<1e-9);p.cd=2;a.ok(Math.abs(turn()-.75)<1e-9);
 p.item='bow';p.cd=0;a.ok(Math.abs(turn()-1)<1e-9);
 p.item=null;p.cd=6;a.equal(turn(),0,'a shorter wait starts from empty again');
});
test('an online guest sees the same ring, and an older guest still sees an empty plinth',()=>{
 const send=page.match(/\n  pa:(G\.pads\.map\(.+\)),\n/)[1],read=page.match(/\n (\(s\.pa\|\|\[\]\)\.forEach\(.+\}\);)\n/)[1];
 const host=pads('host');host.G.pads=[{item:'bow',cd:0},{item:null,cd:3,full:6},{item:null,cd:5}];
 const pa=JSON.parse(JSON.stringify(vm.runInContext(send,host)));a.deepEqual(pa,['bow',.5,0]);
 const guest=pads('client');Object.assign(guest,{WEAPONS:{bow:{}},s:{pa:[...pa,99,'nonsense',null]}});guest.G.pads=Array.from({length:6},()=>({cd:1}));
 vm.runInContext(read,guest);
 a.deepEqual(guest.G.pads.map(p=>p.item),['bow',null,null,null,null,null]);
 a.deepEqual(guest.G.pads.map(p=>guest.padFill(p)),[1,.5,0,1,0,0]);
 for(const v of pa.slice(1))a.equal({bow:{}}[v],undefined,'older guests look the number up as a weapon and find none');
});
test('a weapon arriving pops once, and never with flashes or shake off',()=>{
 const arrive=SET=>{const s=pads(null,SET),p={x:0,y:0,item:null,cd:1};s.padRing(p);p.item='bow';s.padRing(p);
  const rings=t=>{s.G.clock=10+t;s.ctx.log.length=0;s.padRing(p);return JSON.stringify(s.ctx.log);};return [rings(.1),rings(.25),rings(.9),rings(3)];};
 const on=arrive({flash:true,shake:1});a.notEqual(on[0],on[1]);a.equal(on[2],on[3]);
 for(const SET of [{flash:false,shake:1},{flash:true,shake:0},{flash:false,shake:0}]){const off=arrive(SET);a.ok(off.every(v=>v===off[0]));}
});
const hatchCode=slice('const hatches=new WeakMap()','function plaque(');
function floor(SET={flash:true,shake:1}){
 const ctx=recorder(),poses=[],document=paper();
 const s=run(hatchCode,{ctx,document,Math,WeakMap,Map,Set,T:40,OY:80,COLS:28,INK:'#000',clamp,SET,G:{clock:5,holes:[]},lampPool:{coal:'coal'},impactDust:{flour:'flour'},floorFitting:(c,i)=>{poses.push(i);return true;}});
 s.poses=poses;s.made=document.made;
 s.paint=(clock,holes)=>{s.G.clock=clock;s.G.holes=holes;ctx.log.length=poses.length=0;s.drawTrapdoors();return JSON.stringify([ctx.log,poses]);};return s;
}
const hole=(open,t)=>[{c:4,r:4,open,t}];
test('a trapdoor warns from the first frame, rattles, drops its flaps and slams without a trace',()=>{
 const s=floor(),line=()=>s.ctx.log.find(o=>o[0]==='strokeStyle'&&/^rgba\(255,74,48/.test(o[1]))[1];
 s.paint(5,hole(0,1.5));a.deepEqual([...s.poses],[6]);a.ok(+line().match(/,([\d.]+)\)$/)[1]>=.24,'the red outline is there at once');
 const jumps=new Set();for(let i=0;i<30;i++){s.paint(5.1+i/22,hole(0,1.4-i/22));jumps.add(s.poses[0]);}
 a.deepEqual([...jumps].sort(),[6,7],'the flaps lift and drop as it rattles');
 a.notEqual(s.paint(6.3,hole(0,.2)),s.paint(6.33,hole(0,.2)));
 const fall=[];for(let i=0;i<60;i++){s.paint(6.5+i/60,hole(1,0));fall.push(s.poses[0]);}
 a.ok(fall[0]===6&&fall.includes(14)&&fall.at(-1)===12,'closed, past its rest, then still: '+fall);
 s.paint(8,[]);a.ok(s.poses[0]>6);s.paint(8.3,[]);a.equal(s.poses[0],6);
 s.paint(8.5,[]);a.equal(s.poses.length,0);a.deepEqual(JSON.parse(s.paint(8.6,[])),[[],[]]);
 s.paint(9,hole(0,.1));s.paint(9.2,hole(1,0));a.equal(s.poses[0],6);s.paint(9.35,hole(1,0));a.ok(s.poses[0]>8,'a second one on the same square drops too');
});
test('with flashes or shake off the trapdoor holds still and still says where it is',()=>{
 for(const SET of [{flash:false,shake:1},{flash:true,shake:0},{flash:false,shake:0}]){
  const s=floor(SET),views=[];for(const t of [6,6.013,6.03,6.11,6.4])views.push(s.paint(t,hole(0,.2)));
  a.ok(views.every(v=>v===views[0]),'nothing moves between frames');
  const early=s.paint(6.5,hole(0,1.5));a.notEqual(early,views[0],'but the cracks grow as time runs out');
  a.ok(s.made[0].ctx.log.filter(o=>o[0]==='fill').length>=4);
  for(const view of [early,views[0]]){a.match(view,/strokeRect/);a.match(view,/rgba\(255,74,48,1\)/);a.match(view,/coal/);}
  s.paint(7,hole(1,0));a.deepEqual([...s.poses],[12],'open at once, no swinging');
  const shut=s.paint(8,[]);a.deepEqual(JSON.parse(shut),[[],[]]);
 }
});
test('cracks spread as the bolts give, from one picture a hatch that is freed afterwards',()=>{
 const s=floor(),log=()=>s.made[0].ctx.log,reach=()=>Math.max(...log().filter(o=>o[0]==='lineTo').map(o=>Math.hypot(o[1],o[2])));
 s.paint(5,hole(0,1.5));const near=reach(),fills=()=>log().filter(o=>o[0]==='fill').length,work=fills();a.equal(work,2);a.ok(near>18);
 s.paint(5.02,hole(0,1.49));a.equal(fills(),work,'no fresh drawing between steps');
 s.paint(6.4,hole(0,.05));a.ok(reach()>near+10);
 s.paint(6.5,hole(1,0));s.paint(6.6,[]);s.paint(8,[]);a.equal(s.made.length,1);a.equal(s.made[0].width,0);
});
test('the pit you fall in and the pit you see cover the same square',()=>{
 const s=floor({flash:false,shake:0});let box;s.floorFitting=(c,i,x,y,w)=>{box=[i,x,y,w];return true;};
 s.paint(6,hole(1,0));a.deepEqual(box,[12,180,260,48]);
 s.floorFitting=()=>false;s.paint(6.1,hole(1,0));a.ok(s.ctx.log.some(o=>o[0]==='fillRect'&&o[1]===160&&o[2]===240&&o[3]===40),'a plain pit still shows if the picture has not loaded');
});
test('the fittings picture ships at the size the game cuts it up in',()=>{
 const b=fs.readFileSync(path.join(root,'game','fittings.webp'));a.equal(b.toString('latin1',8,12),'WEBP');a.equal(b.toString('latin1',12,16),'VP8X');
 a.ok(b[20]&16,'it keeps its clear background');a.deepEqual([b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1],[1152,576]);
 a.ok(b.length<130000,'and stays small for phones');
 a.match(page,/fittings\.naturalWidth!==1152\|\|fittings\.naturalHeight!==576/);
 const bg=fn('drawBg');a.match(bg,/floorFitting\(c,round\?0:2/);a.match(bg,/floorFitting\(c,1,mx/);
});
