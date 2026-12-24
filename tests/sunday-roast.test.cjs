'use strict';
// The Sunday Roast: a guest boss that belly flops on whoever is nearest, its own flock included.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/horde.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx={CKHorde:H,Image:class{}};vm.runInNewContext(read('game/kitchens.js')+read('game/kitchen-tricks.js')+read('game/oven-watch.js'),ctx);
const W=ctx.CKWatch,LEAP=W.LEAP,ID='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
const seeded=(wave,from=0)=>{const s=H.create({x:206,y:440},[],136);for(let k=from;;k++){s.menu={seed:k};if(H.guest(s,wave))return k}};
function court({humans=1,parry=false,wave=5}={}){
 const hits=[],blocks=[],served=[],fed=[],noop=()=>{};
 const g={roundId:ID,grid:[],stats:{parries:0},ents:Array.from({length:4},(_,id)=>({id,human:id<humans?id+1:0,hitSet:[],r:22,guard:1.5,face:0,score:0,inv:0,x:900+id*9,y:680}))};
 W.reset(g,136);const s=g.horde;
 const watch=W.install({alive:e=>!e.dead,sound:noop,music:noop,spark:noop,float:noop,finish:noop,serve:(x,y)=>served.push([x,y]),feed:e=>!e.full&&!!fed.push(e.id),
  angle:(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),blocks:e=>e.blocking,block:(e,x,y,timed)=>blocks.push([e.id,!!timed]),
  parry:e=>parry&&e.human>0&&e.blockAge<.12,damage:(e,n,d,o)=>hits.push([e.id,d,o.src])});
 const advance=n=>{for(let i=0;i<n;i++)watch.step(g,1/60)};
 Object.assign(s,{wave,completed:wave-1,menu:{seed:seeded(wave)},time:.001});advance(1);
 // The opening bell sends helpers to their posts. Park them out of the way.
 for(const e of g.ents)Object.assign(e,{x:900+e.id*9,y:680});
 s.spawnIn=999;s.pending=0;Object.assign(s.boss,{x:800,y:440,special:0});
 return {g,s,watch,hits,blocks,served,fed,advance,b:s.boss};
}
const until=(c,f,n=400)=>{for(let i=0;i<n;i++){if(f(c.b,c.s))return i;c.advance(1)}assert.fail('never happened: '+f)};
const flopped=b=>b.stun>0&&b.flopped;

test('a first watch never meets the Roast. Later ones meet it once, on wave 5 or 10',()=>{
 const first=H.create({x:206,y:440},[],136);for(let n=1;n<=15;n++)assert.equal(H.guest(first,n),false);
 assert.deepEqual([5,10,15].map(n=>H.wave(n).boss.id),['peck','coop','mother']);
 const seen={5:0,10:0};
 for(let seed=0;seed<2000;seed++){
  const s=H.create({x:206,y:440},[],seed*7919);H.menu(s);
  const at=Array.from({length:15},(_,i)=>i+1).filter(n=>H.guest(s,n));
  assert.equal(at.length,1);seen[at[0]]++;s.wave=at[0];
  const boss=H.now(s).boss;assert.equal(boss.id,'roast');assert.equal(boss.hp,at[0]===5?25:38);
  assert.equal(H.forecast(s)[1].boss,'The Sunday Roast');assert.ok(!H.forecast(s)[0].perCall);
 }
 assert.ok(seen[5]>800&&seen[10]>800,JSON.stringify(seen));
});
test('in the Long Night it takes one boss wave in three and leaves Grandma alone',()=>{
 for(let seed=0;seed<400;seed++){
  const s={night:{seed}};
  for(let n=20;n<95;n+=15){
   const at=[n,n+5,n+10].filter(k=>H.guest(s,k));assert.equal(at.length,1);assert.notEqual(at[0],n+10);
   const boss=H.wave(at[0],null,undefined,true).boss;assert.equal(boss.id,'roast');assert.ok(boss.hp>H.wave(at[0]).boss.hp);assert.ok(boss.name.length<26,boss.name);
  }
 }
});
test('a saved break brings the same boss back with nothing new in the save',()=>{
 for(const wave of [5,10]){
  const c=court({wave});Object.assign(c.s,{phase:'build',boss:null,picks:wave>6?{6:'wood'}:{}});
  const back=W.unpack(W.pack(c.g));assert.ok(back);assert.equal(H.now(back.state).boss.id,'roast');assert.ok(!back.state.gravy);
 }
});
test('the landing place is fixed as it squats, and stepping out of the shadow is always safe',()=>{
 const c=court(),e=c.g.ents[0];Object.assign(e,{x:600,y:440});
 until(c,b=>b.state==='tell');const mark={...c.b.mark};assert.equal(Math.round(mark.x),600);
 Object.assign(e,{x:600,y:600});until(c,b=>b.state==='air');assert.deepEqual({...c.b.mark},mark);
 c.advance(20);const hp=c.b.hp;Object.assign(e,{x:c.b.x+20,y:c.b.y,swingKind:'light',hitSet:[]});
 c.watch.swing(c.s,e,60,-3,3,1,0);assert.equal(c.b.hp,hp,'a sword cannot reach it overhead');
 Object.assign(e,{x:600,y:600});until(c,flopped);
 assert.deepEqual(c.hits,[]);assert.equal(Math.round(c.b.x),600);assert.ok(c.b.stun>1.8);assert.equal(c.s.gravy.length,1);
 assert.ok(W.greasy(c.g,{x:600,y:470})&&!W.greasy(c.g,e));
});
test('everyone underneath is flattened. A held shield costs its guard and nothing else',()=>{
 const c=court({humans:3}),[a,shield,spared,helper]=c.g.ents;
 for(const e of c.g.ents)Object.assign(e,{x:600+e.id*6,y:440});
 Object.assign(shield,{blocking:true,blockAge:.6});spared.inv=9;until(c,flopped);
 assert.deepEqual(c.hits,[[a.id,2,'flop'],[helper.id,2,'flop']]);assert.deepEqual(c.blocks,[[shield.id,false]]);assert.ok(shield.guard<.7);
});
test('a timed shield bounces it once, saves everyone and drops it on the biggest crowd of hens',()=>{
 const c=court({humans:2,parry:true}),{g,s,b}=c,[hero,mate]=g.ents;
 Object.assign(hero,{x:600,y:440,blocking:true,blockAge:.05});Object.assign(mate,{x:640,y:440});
 s.hens=[0,1,2].map(i=>({id:60+i,type:'heavy',hp:3,max:3,x:850+i*20,y:300,r:24,speed:0,walk:0,cd:99,stun:0,lane:0,vx:0,vy:0,face:Math.PI}));
 until(c,q=>q.bounced);assert.deepEqual(c.hits,[]);assert.equal(g.stats.parries,1);assert.equal(b.state,'air');
 assert.equal(s.hens.filter(h=>Math.hypot(h.x-b.mark.x,h.y-b.mark.y)<LEAP.radius).length,3,JSON.stringify(b.mark));
 const hp=b.hp;for(const e of [hero,mate])Object.assign(e,{x:b.mark.x,y:b.mark.y});
 until(c,flopped);assert.deepEqual(c.hits,[],'a bounced landing never hurts knights');
 assert.equal(s.hens.length,0);assert.equal(hero.score,3);assert.equal(b.hp,hp-3);assert.ok(b.stun>2.5);assert.equal(b.bounced,false);
});
test('it hurts its own flock and nearby timber, and never lands on the oven',()=>{
 const c=court(),{s,b}=c;for(const e of c.g.ents)e.dead=e.id>0;
 const wall=s.sites.find(p=>p.kind==='wall');wall.hp=wall.max;Object.assign(c.g.ents[0],{x:wall.x+20,y:wall.y});Object.assign(b,{x:wall.x+190,y:wall.y});
 s.hens=[['hen',1],['heavy',3]].map(([type,hp],i)=>({id:70+i,type,hp,max:hp,x:wall.x+40+i*20,y:wall.y+20,r:16,speed:0,walk:0,cd:99,stun:0,lane:0,vx:0,vy:0,face:0}));
 until(c,flopped);assert.equal(wall.hp,wall.max-3);assert.equal(s.kills,1);assert.equal(s.hens[0].hp,1);
 for(let x=150;x<1150;x+=90)for(let y=205;y<690;y+=60){
  const o=court();Object.assign(o.b,{x,y});for(const e of o.g.ents)Object.assign(e,{x:s.oven.x+30,y:s.oven.y+10});
  until(o,q=>q.state==='air');assert.ok(Math.hypot(o.b.mark.x-s.oven.x,o.b.mark.y-s.oven.y)>LEAP.radius+40,JSON.stringify([x,y,o.b.mark]));
 }
});
const chop=(c,e,dmg=2,kind='heavy')=>{const hp=c.b.hp;Object.assign(e,{x:c.b.x+30,y:c.b.y,swingKind:kind,hitSet:[]});c.watch.swing(c.s,e,80,-3.2,3.2,dmg,0);return hp-c.b.hp};
test('nothing gets through the crackling while it is on its feet, and it says so',()=>{
 const c=court({humans:1}),{s,b,g,watch}=c,[you,helper]=g.ents;b.special=99;b.cd=99;const hp=b.hp;assert.match(s.message,/crispy.*flop/i);assert.equal(chop(c,you),0);c.advance(230);
 assert.equal(chop(c,you),0);assert.ok(you.hitLanded,'the sword still meets something');assert.match(s.message,/^Too crispy! Dodge the flop/);assert.equal(chop(c,helper),0);
 // A bun already on its way bounces off. After that nobody wastes shots, pies or steps on it.
 const [gun,trap]=['cannon','trap'].map(k=>s.sites.find(p=>p.kind===k));for(const p of [gun,trap])p.hp=p.max;
 s.shots.push({x:b.x,y:b.y,enemy:b.id,aim:{x:b.x,y:b.y},life:.3});c.advance(12);assert.equal(b.hp,hp);
 Object.assign(b,{x:trap.x,y:trap.y});c.advance(180);assert.deepEqual([b.hp,gun.hp,trap.hp],[hp,gun.max,trap.max]);
 Object.assign(b,{x:700,y:440});Object.assign(helper,{x:560,y:440});assert.ok(!watch.bot(g,helper).atk);
 const hen={id:90,type:'hen',hp:1,max:1,x:640,y:440,r:16,speed:0,walk:0,cd:99,stun:0,lane:1,vx:0,vy:0,face:0};s.hens=[hen];c.advance(120);assert.equal(s.hens.length,0,'hens beside it get no such luck');
 // Flat on its back it is dinner again, for everybody.
 const d=court();for(const p of d.s.sites)p.hp=p.kind==='wall'?0:p.max;until(d,flopped);assert.ok(chop(d,d.g.ents[1])>0);assert.ok(chop(d,d.g.ents[0])>0);
});
test('one splat is one helping: the staff nibble, you carve, and the fight is four to eight flops whoever turns up',()=>{
 // Everybody lands every blow they can, which no real crew does.
 const flops=(o,who)=>{const c=court(o);if(o.max)c.b.hp=c.b.max=o.max;let n=0;
  while(c.s.boss&&n<20){until(c,flopped);n++;const before=c.b.hp;let staff=0;
   for(let i=0;i<9&&c.s.boss;i++)for(const e of who(c.g))if(c.s.boss){const took=chop(c,e);if(!e.human)staff+=took;c.s.time+=.2}
   if(!c.s.boss)break;
   const soft=1+Math.max(0,n-5);assert.ok(before-c.b.hp<=Math.ceil(c.b.max*.29*soft),'no more than one helping');assert.ok(staff<=Math.ceil(c.b.max*.165*soft));
   if(who(c.g).some(e=>e.human)){assert.ok(c.b.stun<=.34,'full up, so it rolls over');assert.ok(c.b.special<=2.6)}
   Object.assign(c.b,{stun:0,special:0});for(const e of c.g.ents)Object.assign(e,{x:c.b.x+200,y:c.b.y});
  }
  return n};
 const people=g=>g.ents.filter(e=>e.human),staff=g=>g.ents.filter(e=>!e.human),all=g=>g.ents;
 for(const wave of [5,10])for(const max of [0,57,120]){ // The two waves of a watch, then the bigger ones of the Long Night.
  for(const humans of [1,2,4])assert.ok([4,5,6].includes(flops({wave,max,humans},all)),[wave,max,humans]+' takes '+flops({wave,max,humans},all));
  assert.ok(flops({wave,max},staff)<=8,'helpers get there on their own in the end');assert.ok(flops({wave,max,humans:4},people)>=flops({wave,max},people));
 }
});
test('a crew that never swings still sees it served, but not before five flops',()=>{
 const c=court({wave:5});let n=0,was=false;for(const p of c.s.sites)p.hp=p.max;
 for(let i=0;i<60*60&&c.s.boss;i++){for(const p of c.s.sites)p.hp=p.max;for(const e of c.g.ents)Object.assign(e,{x:700+e.id*8,y:440});const now=flopped(c.b);if(now&&!was)n++;was=now;c.advance(1)}
 assert.equal(c.s.boss,null);assert.ok(n>=5,n+' flops');
});
test('one splat never ends the whole dinner, and a finished one leaves no gravy behind',()=>{
 const c=court({wave:10}),{s,b,g}=c,e=g.ents[0];until(c,flopped);
 for(let i=0;i<30&&b.stun>.34;i++){chop(c,e);c.advance(11)}
 assert.ok(b.special<2.7);assert.ok(b.hp>b.max*.65,'one helping: '+b.hp+'/'+b.max);assert.equal(chop(c,e),0,'and shut again as it rolls over');
 until(c,q=>q.stun<=0);until(c,flopped);b.hp=1;s.time+=1;e.hitSet=[];Object.assign(e,{x:b.x+30,y:b.y});c.watch.swing(s,e,80,-3.2,3.2,1,0);
 assert.equal(s.boss,null);assert.equal(c.served.length,1);assert.match(s.message,/is served!/);
 // Dinner feeds each hungry knight once. Drawing sees it. The defences never do.
 assert.ok(s.feast&&W.onFloor(s).includes(s.feast)&&!W.waveTargets(s).includes(s.feast));
 g.ents[1].full=true;Object.assign(g.ents[3],{x:300,y:300});for(const o of g.ents.slice(0,3))Object.assign(o,{x:s.feast.x+20,y:s.feast.y});c.advance(40);
 assert.deepEqual(c.fed,[0,2]);c.advance(60);assert.deepEqual(c.fed,[0,2]);
 s.hens=[];c.advance(2);assert.equal(s.phase,'build');assert.ok(!s.gravy);c.advance(60*13);assert.ok(!s.feast);
});
test('a parried peck gives the whole counter window, and a bun already on its way misses it overhead',()=>{
 const c=court({parry:true}),{s,g,b}=c,e=g.ents[0];b.lost=99;b.special=9;b.cd=0;
 Object.assign(e,{x:b.x-52,y:b.y,blocking:true,blockAge:.05});until(c,q=>q.stun>1);
 Object.assign(e,{blocking:false,swingKind:'light',hitSet:[]});const hp=b.hp;c.watch.swing(s,e,80,-3.2,3.2,1,0);
 assert.equal(b.hp,hp-2);assert.ok(b.stun>1.8,'still down after one hit: '+b.stun);
 const d=court();Object.assign(d.g.ents[0],{x:500,y:440});until(d,q=>q.state==='air');const full=d.b.hp;
 d.s.shots.push({x:d.b.x,y:d.b.y,enemy:d.b.id,aim:{x:d.b.x,y:d.b.y},life:.3,hot:true});d.advance(12);assert.equal(d.b.hp,full);
});
test('helpers walk out of the shadow and a hen skids once on the way into gravy',()=>{
 const c=court(),{s,g,b}=c;Object.assign(g.ents[0],{x:640,y:440});until(c,q=>q.state==='air'&&q.timer<.4);
 for(const e of g.ents.slice(1)){Object.assign(e,{x:b.mark.x+40,y:b.mark.y,atkCd:0,swing:0});const move=c.watch.bot(g,e);assert.ok(move.mx>.9&&!move.atk)}
 const d=court();for(const e of d.g.ents)e.dead=true;d.s.boss=null;d.s.pending=1;d.s.gravy=[{x:700,y:440,r:98,life:9,seed:1}];
 const hen={id:70,type:'hen',hp:1,max:1,x:820,y:440,r:16,speed:93,walk:0,cd:9,stun:0,lane:1,vx:0,vy:0,face:Math.PI};d.s.hens=[hen];
 let skids=0,was=null;for(let i=0;i<300;i++){d.advance(1);if(hen.shove&&!was)skids++;was=hen.shove}
 assert.ok(skids>=1&&skids<=2,skids);assert.ok(hen.x<640,hen.x);
});
test('its model ships fifteen joints, eight of them for the face and string, and both renderers know every colour in the kit',()=>{
 const box={window:{}};vm.runInNewContext(read('game/armour-kit.js'),box);const kit=box.window.CKArmourKit;
 const [v,i]=kit.parts.sundayRoast.map(s=>Buffer.from(s,'base64')),joints=new Set(),seen=new Set();let top=0,low=9;
 for(let k=0;k<v.length;k+=12){joints.add(v[k+7]);seen.add(kit.m[v[k+6]]);const z=v.readInt16LE(k+4)/4096;top=Math.max(top,z);low=Math.min(low,z)}
 assert.deepEqual([...joints].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,10,11,12,13,14,17,18]);assert.ok(i.length/6<12000);
 for(const m of ['roast','crisp','spud','herb','sage','twine','linen','gold','eyew','pupil'])assert.ok(seen.has(m),m);
 assert.ok(Math.abs(low)<.01&&top>2.5&&top<3);
 const shader=read('game/armour.js').match(/const vec3 colors\[(\d+)\]=vec3\[(\d+)\]\(([\s\S]*?)\);\r?\n/);
 assert.deepEqual([+shader[1],+shader[2],shader[3].match(/vec3\(/g).length],[kit.m.length,kit.m.length,kit.m.length]);
 assert.equal(read('game/cast-raster.js').match(/const colours=\[(.*?)\]/)[1].split(',').length,kit.m.length);
});
// Pose the real rig with a stand-in for the software renderer.
function rig(){
 const window={},seen=[],sheet={width:1536,height:1440,getContext:()=>({clearRect(){}})};vm.runInNewContext(read('game/armour-kit.js'),{window});
 window.CKCastRaster={create:()=>({sheet,surface:()=>sheet,stats:()=>({}),paint:(e,stack,skin,joints)=>seen.push(Array.from(joints))})};
 vm.runInNewContext(read('game/armour.js'),{window,document:{createElement:()=>({addEventListener(){},getContext:()=>null})},console:{warn(){},info(){}},atob});
 return (boss,t=3,motion=true)=>{
  const e={id:'roast',broodBoss:true,r:50,face:Math.PI,walk:1,state:'walk',timer:0,stun:0,vx:0,vy:0,...boss};
  assert.ok(window.CKArmour.prepare([e],t,false,{motion,world:{width:1280,height:800},mounted:()=>'bird',winner:()=>false}));return seen.pop();
 };
}
const every=n=>Array.from({length:n+1},(_,i)=>i/n);
const looks=j=>{ // How squarely the face meets the camera. 1 is straight at it.
 const y=-Math.cos(.14),z=Math.sin(.14),m=j.slice(96,112),v=[0,1,2].map(k=>m[4+k]*y+m[8+k]*z),n=Math.hypot(...v);
 return (-v[1]*Math.sqrt(1-.42*.42)+v[2]*.42)/n;
};
test('its face is towards the camera at every moment of every move, whichever way it is going',()=>{
 const pose=rig();let worst=1;
 const check=(why,o)=>{const seen=looks(pose(o));worst=Math.min(worst,seen);assert.ok(seen>.55,why+' '+seen.toFixed(2)+' '+JSON.stringify(o))};
 for(let a=0;a<16;a++){
  const face=a/16*Math.PI*2-Math.PI;
  for(const u of every(12)){
   check('walk',{face,walk:u*Math.PI*2});check('squat',{face,state:'tell',timer:LEAP.wind*(1-u)});
   check('leap',{face,state:'air',timer:LEAP.air*(1-u)});check('bounce',{face,state:'air',timer:LEAP.air*(1-u),bounced:true});
   check('landed',{face,stun:LEAP.rest*(1-u)+.001,stunFor:LEAP.rest,flopped:true});check('parried',{face,stun:2*(1-u)+.001,stunFor:2});
   check('peck',{face,peckWind:u});check('strike',{face,peckStrike:u});
  }
  check('served',{face,stun:1,stunFor:2.6,fed:[]});
 }
 assert.ok(worst<1);
});
test('it sees crosses only while it is down, and quiet settings hold the pose still',()=>{
 const pose=rig(),size=(j,k)=>Math.hypot(...j.slice(k*16,k*16+3)),air={state:'air',timer:.4},back={stun:1,stunFor:1.9,flopped:true};
 for(const o of [{},air,{state:'tell',timer:.3}]){const j=pose(o);assert.ok(size(j,5)>0&&size(j,1)===0)}
 const j=pose(back);assert.ok(size(j,1)>0&&size(j,5)===0);assert.ok(size(pose({...back,stun:.2}),5)>0,'and glares again as it gets up');
 for(const o of [{},air,back,{stun:1,stunFor:2.6,fed:[]}])assert.deepEqual(pose(o,3,false),pose(o,7.3,false));
 assert.notDeepEqual(pose(back,3),pose(back,7.3));
});
test('one slow knight beside three idle ones still gets it served, because the crackling softens after five flops',()=>{
 const took=[],waits=[],c=court({humans:4,wave:10}),{b,g}=c,all=b.max;let n=0;
 while(c.s.boss&&n<20){until(c,flopped);n++;const hp=b.hp,rest=b.special;chop(c,g.ents[0]);if(!c.s.boss)break;took.push(hp-b.hp);assert.equal(b.flops,n);if(n===1||n===6)waits.push(rest);Object.assign(b,{stun:0,special:0});for(const e of g.ents)Object.assign(e,{x:b.x+200,y:b.y});c.s.time+=.2}
 assert.equal(new Set(took.slice(0,5)).size,1,'the first five are alike: '+took);assert.ok(took[5]>=took[4]*2,'then softer: '+took);assert.ok(n<=7,`${n} flops for ${all}: ${took}`);assert.ok(waits[1]<waits[0]-1,'and it stops hanging about: '+waits);
});
test('a bigger table gets smaller helpings, and a helper beside a shut Roast saves its strength',()=>{
 const share=humans=>{const c=court({humans});until(c,flopped);return c.b.serves};assert.ok(share(1)>share(2)&&share(2)>share(4));
 const c=court(),{g,s,b,watch}=c,helper=g.ents[1];b.special=99;s.hens=[];for(const e of g.ents)Object.assign(e,{x:300,y:680});
 const ready=()=>{Object.assign(b,{x:700,y:440});Object.assign(helper,{x:b.x-70,y:b.y,face:0,atkCd:0,swing:0,atkWas:false});let swung=false;for(let i=0;i<40;i++){swung||=!!watch.bot(g,helper)?.atk;s.time+=1/60}return swung};
 assert.equal(ready(),false,'nothing to gain by hitting it');b.stun=1.9;b.serves=9;b.lost=b.nibbled=0;assert.equal(ready(),true,'on its back it is worth a swing');
});
test('it says to carve only while there is something to carve',()=>{
 const c=court({humans:4}),{s,b,g}=c;until(c,flopped);assert.match(s.message,/^Legs in the air/);assert.ok(s.show>1);
 for(let i=0;i<20&&b.stun>.34;i++){chop(c,g.ents[i%4]);s.time+=.2}
 assert.ok(b.stun>0&&b.stun<=.34);c.advance(1);assert.ok(s.show<=.12,'the words are on their way out');c.advance(8);assert.equal(s.show,0);
 Object.assign(b,{stun:.3,state:'walk'});s.message=b.name+' is stunned!';s.show=1.5;c.advance(9);assert.equal(s.show,0);
 Object.assign(b,{stun:0,special:0});until(c,q=>q.state==='tell');assert.match(s.message,/^Belly flop/);assert.ok(s.show>1,'the next warning is untouched');
});
