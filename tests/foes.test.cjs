'use strict';
// The six new hens: who turns up (game/foes.js), what each of them does (game/foe-acts.js) and how she is drawn.
// The first half needs nothing but those files. The second half plays whole waves in the real kitchen.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),near=(x,y,by,m)=>a.ok(Math.abs(x-y)<=by,(m||'')+' '+x+' is not '+y);
const F=require('../game/foes.js'),KINDS=['balloon','thief','piper','egg','overbaked','goose'],DT=1/60,plain=v=>JSON.parse(JSON.stringify(v));

/* ---------- who turns up ---------- */
test('six hens, in the order everybody agreed, with a name, a tip and their numbers',()=>{
 a.deepEqual(F.KINDS,KINDS);
 const facts=k=>{const f=F.FOES[k];return [f.base,f.hp,f.speed,f.r,f.cost,f.mind,f.most,!!f.gentle]};
 a.deepEqual(facts('balloon'),['hen',1,58,16,2,1,4,true]);a.deepEqual(facts('thief'),['runner',2,176,16,2,1,3,true]);
 a.deepEqual(facts('piper'),['hen',2,64,17,3,2,2,true]);a.deepEqual(facts('egg'),['heavy',4,150,21,2,2,3,true]);
 a.deepEqual(facts('overbaked'),['hen',1,88,18,3,2,4,false]);a.deepEqual(facts('goose'),['heavy',4,56,25,4,3,2,false]);
 for(const k of KINDS){const f=F.FOES[k],say=f.name+'! '+f.tip;a.ok(say.length<=56,say);a.doesNotMatch(say,/[\u2013\u2014]/);a.ok(f.article.endsWith(f.name.toLowerCase()))}
});
test('Mild stays gentle, and nobody floats over the roof',()=>{
 a.ok(!F.can('overbaked',0)&&!F.can('goose',0)&&F.can('overbaked',1)&&F.can('goose',2));
 a.ok(!F.can('balloon',2,'hightea')&&F.can('balloon',0,'bakehouse')&&F.can('balloon',1,'shoulder')&&F.can('balloon',1));
 for(let seed=0;seed<400;seed++)for(const where of [undefined,'hightea']){
  a.ok(Object.values(F.newcomers(seed,0,()=>false,[],where)).every(k=>F.FOES[k].gentle));
  if(where)a.ok(!Object.values(F.newcomers(seed,2,()=>false,[],where)).includes('balloon'));
 }
});
test('first meetings: from the agreed waves on, never on a boss, a theme or a lesson, and nobody is met twice',()=>{
 const from=[[4,8,12],[3,7,9,12],[2,4,7,9,12]];
 for(let seed=1;seed<300;seed++)for(const heat of [0,1,2]){
  const quiet=F.newcomers(seed*7919,heat,()=>false),busy=n=>n===seed%13+2||n===7,met=F.newcomers(seed*7919,heat,busy);
  a.deepEqual(Object.keys(quiet).map(Number),from[heat]);a.equal(new Set(Object.values(quiet)).size,from[heat].length);
  for(const n of Object.keys(met).map(Number))a.ok(n%5&&!busy(n)&&n<15,heat+' '+n);
  a.equal(new Set(Object.values(met)).size,Object.keys(met).length);
  a.deepEqual(F.newcomers(seed*7919,heat,busy),met);
 }
});
test('a first ever watch meets nobody on Mild, and only the egg and the thief above it',()=>{
 a.deepEqual(plain(F.newcomers(null,0,()=>false)),{});
 for(const heat of [1,2])a.deepEqual(plain(F.newcomers(null,heat,()=>true)),{8:'egg',12:'thief'});
});
test('she arrives on her own, near the front, and no wave is made of new hens',()=>{
 for(let seed=1;seed<200;seed++)for(const [spice,share] of [.24,.42,.70].entries()){
  const total=20+seed%30,list=F.fill({seed,wave:9,spice,total,mood:null,kinds:['thief','egg'],debut:'piper',boss:false,plain:()=>'hen'}),at=Object.keys(list).map(Number);
  a.equal(list[at[0]],'piper');a.ok(at[0]<=3);
  a.ok(at.filter(o=>list[o]!=='piper').every(o=>o>total*.5));
  const full=F.fill({seed,wave:9,spice,total,mood:null,kinds:KINDS.filter(k=>F.can(k,spice)),debut:null,boss:false,plain:()=>'hen'}),cost=Object.values(full).reduce((n,k)=>n+F.FOES[k].cost,0);
  a.ok(cost<=total*share,'share '+cost+' of '+total);
  const had={};for(const k of Object.values(full))had[k]=(had[k]||0)+1;for(const k in had)a.ok(had[k]<=F.FOES[k].most,k);
 }
});
test('how many sorts turn up at once: one on Mild, two on Hot, three on Extra hot, and one more late on. A new face brings one friend, but not on Mild',()=>{
 for(const [spice,most,friends] of [[0,1,1],[1,2,2],[2,3,2]]){const kinds=KINDS.filter(k=>F.can(k,spice)),sorts=wave=>Math.max(...Array.from({length:60},(_,seed)=>new Set(Object.values(F.fill({seed,wave,spice,total:80,mood:null,kinds,debut:null,boss:false,plain:()=>'hen'}))).size));
  a.equal(sorts(9),most);a.equal(sorts(12),Math.min(3,most+1));
  for(let seed=0;seed<40;seed++)a.equal(Object.values(F.fill({seed,wave:9,spice,total:40,mood:null,kinds:['thief'],debut:'egg',boss:false,plain:()=>'hen'})).filter(k=>k==='egg').length,friends);
 }
});
test('Skittles: every sixth hen is a big egg, and nobody takes the place of the wood runner',()=>{
 const list=F.fill({seed:3,wave:9,spice:1,total:40,mood:'skittles',kinds:[],plain:o=>o===7?'bundle':'hen'});
 a.deepEqual(plain(list),{1:'egg',13:'egg',19:'egg',25:'egg',31:'egg',37:'egg'});
 const other=F.fill({seed:3,wave:9,spice:2,total:40,mood:null,kinds:KINDS,plain:o=>o%2?'runner':'hen'});
 a.ok(Object.keys(other).length>4&&Object.keys(other).every(o=>o%2===0));
});

/* ---------- what each of them does, on a bare floor ---------- */
// A stand-in kitchen: one gate on the right, the oven on the left, nothing in between.
const FLOOR={oven:[206,440],gates:[240,440,640].map(y=>({x:1201,y,way:[-1,0]})),look:762};
function floor({heat=1,wave=6,kitchen={},alone=false}={}){
 const c=vm.createContext({console,Math,JSON}),k={...FLOOR,...kitchen},gone=(k,b)=>{const g=k.gates[b.lane??1];return (b.x-g.x)*g.way[0]+(b.y-g.y)*g.way[1]};
 c.CKKitchens={of:()=>k,gone,within:()=>true};c.CKHorde={WOOD_LIMIT:60,breed:s=>({type:'heavy',hp:3+(s.fed||0),max:3+(s.fed||0),speed:66+s.wave*2.6})};
 for(const f of ['foes','foe-acts'])vm.runInContext(read('game/'+f+'.js').replace(/typeof module/g,'typeof nope'),c,{filename:f});
 const said=[],heardOf=[],hurt=[],blocks=[],struck=[],messages=[],s={phase:'attack',time:0,wave,spice:heat,hens:[],sites:[],oven:{id:'oven',x:206,y:440,hp:36,max:36},wood:10,doors:[{},{},{}],boss:null,pending:alone?0:9,kills:0,nextId:1,show:0,loud:0,fury:{rest:[]}};
 const g={horde:s,clock:0,ents:[],stats:{parries:0}},turn=x=>Math.atan2(Math.sin(x),Math.cos(x)),D=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);let odd;
 const api={alive:e=>!e.dead,riposteTime:1.5,sound:n=>heardOf.push(n),float:(x,y,t)=>said.push(t),parry:e=>e.blocking&&e.blockAge<.12,
  blocks:(e,x,y)=>e.blocking&&Math.abs(turn(Math.atan2(y-e.y,x-e.x)-e.face))<1,block:(e,x,y,timed)=>blocks.push([e.id,timed]),
  damage(e,_,n,o){if(o.src==='bash')e.stun=Math.max(e.stun,o.stunT);e.hp-=n;hurt.push({id:e.id,n,...o})}};
 function hit(s,b,hp,player,credit=player){if(b.hp<=0)return false;if(b.foe){const n=odd.touch(s,b,hp,player,credit);if(n!==undefined)hp=n}b.hp-=hp;b.stun=Math.max(b.stun||0,.19);if(b.hp<=0)s.kills++;return true}
 const strike=(g,b,p,n)=>{struck.push([p.kind||'oven',n]);p.hp=Math.max(0,p.hp-n)};
 odd=c.CKFoeActs.install({api,hit,strike,exposed:()=>true,message:(s,t)=>{messages.push(t);s.show=4;return true},tumble(){}});
 const hen=(foe,x,y,more)=>{const f=c.CKFoes.FOES[foe],b={id:s.nextId++,lane:1,type:f?f.base:foe||'hen',hp:f?f.hp:1,max:f?f.hp:1,speed:f?f.speed:80,r:f?f.r:16,x,y,vx:0,vy:0,walk:0,face:Math.PI,cd:0,stun:0,flash:0,...(f?{foe}:null),...more};s.hens.push(b);return b};
 const knight=(x,y,more)=>{const e={id:g.ents.length,human:g.ents.length+1,x,y,vx:0,vy:0,r:22,hp:3,face:0,stun:0,slip:0,guard:1.5,blocking:false,blockAge:9,...more};g.ents.push(e);return e};
 // The same order as oven-watch.js: them first, then everybody walks.
 const step=()=>{s.time+=DT;g.clock+=DT;s.show=Math.max(0,s.show-DT);for(const e of g.ents)e.stun=Math.max(0,e.stun-DT);odd.step(g,DT);
  for(const b of s.hens){b.stun=Math.max(0,b.stun-DT);b.sticky=Math.max(0,(b.sticky||0)-DT);if(b.shove){b.shove.age+=DT;if(b.shove.age>.4)b.shove=null}if(b.hp<=0)continue;if(b.stun>0){b.vx=b.vy=0;continue}b.flop=false;if(b.foe&&odd.walk(g,b,DT)||b.still||b.loose)continue;
   const d=D(b,s.oven),v=b.speed*odd.quick(s,b);if(d>b.r+45){b.face=Math.atan2(s.oven.y-b.y,s.oven.x-b.x);b.x+=Math.cos(b.face)*v*DT;b.y+=Math.sin(b.face)*v*DT}}
  s.hens=s.hens.filter(b=>b.hp>0)};
 const run=(secs,see)=>{for(let i=0;i<Math.round(secs*60);i++){step();if(see?.(i)===false)return (i+1)*DT}return secs};
 return {c,g,s,k,odd,api,hen,knight,step,run,hit:(b,n=1,e=null)=>hit(s,b,n,e),said,sounds:heardOf,hurt,blocks,struck,messages,W:c.CKFoeActs.WAYS,X:c.CKFoeActs,D};
}
const site=(o,kind,x,y,hp,more)=>{const p={id:o.s.sites.length,kind,x,y,hp,max:hp,...more};o.s.sites.push(p);return p};
const swing=(o,b,e,kind)=>o.odd.booted(o.s,b,{...e,swingKind:kind});

test('balloon hen: up at 44, over walls, and down by herself at the oven',()=>{
 const o=floor(),b=o.hen('balloon',1000,440);site(o,'wall',700,440,12);let low=99;
 const secs=o.run(40,()=>{if(b.fo.step===0)low=Math.min(low,b.lift);return b.fo.step===0});
 a.equal(low,44);a.equal(b.fo.n,2,'let go');near(o.D(b,o.s.oven),b.r+47,2);near(secs,(794-63)/58,1.5);a.equal(b.hp,1);
 o.run(.3);a.equal(b.lift,0);
});
test('balloon hen: a pop drops her on her friends. It costs her no health, and only near ones fall over',()=>{
 const o=floor(),e=o.knight(700,440),b=o.hen('balloon',760,440),pals=[-60,99,101,170].map(x=>o.hen('hen',760+x,440,{still:1})),up=o.hen('balloon',800,440);o.step();
 o.hit(b,1,e);
 a.equal(b.hp,1);a.equal(b.fo.n,1);a.ok(b.flop);near(b.stun,1,.001);
 a.deepEqual(pals.map(h=>+h.stun.toFixed(2)),[.6,.6,0,0]);a.equal(up.stun,0);
 a.deepEqual(o.said,['Pop!']);o.hit(b,1,e);a.equal(b.hp,0);a.equal(o.s.kills,1);
});
test('balloon hen: three underneath is a timber, and a shield only sends her 160 back',()=>{
 const o=floor(),e=o.knight(700,440),b=o.hen('balloon',760,440);for(const x of [10,30,50])o.hen('hen',760+x,440,{still:1});o.step();
 const x=b.x;a.ok(swing(o,b,e,'bash'));a.ok(!swing(o,b,e,'light'));o.run(.55);near(b.x-x,160,1);a.equal(b.fo.step,0);near(b.lift,44,0);
 b.x=760;o.hit(b,1,e);a.deepEqual(o.said,['Timber!']);o.run(.1);near(b.lift,22,1.5);o.run(.1);near(b.lift,0,.01,'down in a fifth of a second');
 a.ok(!swing(o,b,e,'bash'),'on the ground she is an ordinary hen');
});
test('pie thief: straight to the fullest pie, .7 seconds, three helpings and never the last one',()=>{
 for(const [full,left] of [[8,5],[4,1],[3,1],[2,1]]){
  const o=floor(),b=o.hen('thief',1100,440),thin=site(o,'trap',900,440,1),pie=site(o,'trap',683,440,full);o.run(8,()=>b.fo?.step!==1);
  const wait=o.run(4,()=>b.fo.step===1);near(wait,.7,.035);a.equal(pie.hp,left);a.equal(thin.hp,1);a.equal(b.fo.n,full-left);a.deepEqual(o.said,['Ta very much!']);
 }
});
test('pie thief: no pies, so she has two of the wood. No wood either, and she is just a hen',()=>{
 for(const [wood,left] of [[10,8],[1,0]]){const o=floor(),b=o.hen('thief',600,440);o.s.wood=wood;o.run(8,()=>b.fo?.step!==2);a.equal(o.s.wood,left);a.equal(b.fo.n,3+wood-left)}
 const o=floor(),b=o.hen('thief',600,440);o.s.wood=0;o.run(6);a.equal(b.fo.step,0);near(o.D(b,o.s.oven),b.r+45,4);
});
test('pie thief: loaded she does 150, and any hit gives the lot back with a log on top',()=>{
 for(const pies of [true,false]){
  const o=floor(),e=o.knight(100,100),b=o.hen('thief',700,440),pie=pies?site(o,'trap',683,440,8):null;o.run(9,()=>b.fo?.step!==2);
  const x=b.x;o.run(.5);near(b.x-x,75,3,'speed');a.equal(pies?pie.hp:o.s.wood,pies?5:8);
  o.hit(b,1,e);a.equal(b.hp,1);a.equal(pies?pie.hp:o.s.wood,pies?8:11);if(pies)a.equal(o.s.wood,11);
  a.equal(b.fo.step,0);a.equal(o.said.at(-1),'Give that back! +1 wood');
 }
});
test('pie thief: a poke while her head is in the pie makes her start again',()=>{
 const o=floor(),b=o.hen('thief',700,440),pie=site(o,'trap',683,440,8);o.run(2,()=>b.fo?.step!==1);o.run(.4);o.hit(b,1);a.equal(b.fo.step,0);a.equal(pie.hp,8);
 near(o.run(4,()=>b.fo.step!==2),.19+.7,.08);
});
test('pie thief: out of the gate is gone. No kill, no wood, no pie',()=>{
 const o=floor(),b=o.hen('thief',700,440),pie=site(o,'trap',683,440,8);const secs=o.run(12,()=>o.s.hens.length>0);
 a.ok(secs<8);a.equal(o.s.kills,0);a.equal(o.s.wood,10);a.equal(pie.hp,5);a.equal(o.said.at(-1),'Got away!');a.ok(b.x>1160);
});
test('piper: 150 behind the leaders of her own lane, and everybody within 210 goes 1.35 times as fast',()=>{
 const o=floor(),b=o.hen('piper',1150,440),h=o.hen('hen',900,440,{still:1}),w=o.hen('hen',640,440,{still:1,lane:0});o.run(6);
 near(b.x-h.x,150,50);const x=b.x;o.run(2);a.equal(b.x,x,'and there she stands');
 a.equal(o.odd.quick(o.s,h),1.35);a.equal(o.odd.quick(o.s,w),1);a.equal(o.odd.quick(o.s,b),1);
 o.sounds.length=0;o.run(16);near(o.sounds.filter(n=>n==='norr').length,10,1,'a skirl every 1.6 seconds');
 o.hen('piper',b.x,470);a.equal(o.odd.quick(o.s,h),1.35,'two are no quicker');
 h.x=b.x-209;a.equal(o.odd.quick(o.s,h),1.35);h.x=b.x-211;a.equal(o.odd.quick(o.s,h),1);
});
test('piper: burst the bag and the whole band falls over for .7 seconds. The tune is finished',()=>{
 const o=floor(),e=o.knight(800,440),b=o.hen('piper',900,440),pals=[100,205,215].map(x=>o.hen('hen',900-x,440,{still:1}));o.step();
 o.hit(b,1,e);a.equal(b.hp,1);a.deepEqual(pals.map(h=>+h.stun.toFixed(2)),[.7,.7,0]);a.ok(pals[0].flop&&b.flop&&!pals[2].flop);a.deepEqual(o.said,['Parp!']);
 a.equal(o.odd.quick(o.s,pals[0]),1);o.run(2);a.ok(b.x<890,'and then she walks in like anybody else');
});
test('big egg: rolls 45 in a hundred of the way in, and sits down',()=>{
 const o=floor(),b=o.hen('egg',1201,440,{id:7}),secs=o.run(9,()=>b.fo?.step!==1);near((1201-b.x)/995,.45,.005);near(secs,.45*995/150,.1);
 const x=b.x;o.run(1);a.equal(b.x,x);
});
test('big egg: 10, 8 or 6.5 seconds to hatch, and the last one is a wobble',()=>{
 for(const [heat,t] of [[0,10],[1,8],[2,6.5]]){
  const o=floor({heat}),b=o.hen('egg',760,440);o.run(1,()=>b.fo?.step!==1);near(o.run(12,()=>b.fo.step===1),t-1,.05);near(o.run(3,()=>!!b.foe),1,.05);
  a.deepEqual([b.type,b.chickSkin,b.hp,b.r,b.foe,b.fo],['heavy','knight',3,24,undefined,undefined]);a.equal(o.said.at(-1),'Ta-dah!');near(b.speed,66+6*2.6,.001);
 }
});
test('big egg: a sword takes one off, however good the sword. Everything else does what it does',()=>{
 const o=floor(),e=o.knight(700,440),b=o.hen('egg',760,440);o.hit(b,3,e);a.equal(b.hp,3);o.hit(b,2,null);a.equal(b.hp,1);
});
test('big egg: a shield rolls it 330 in .6 seconds, 528 on ice, and every hen on the way takes one and lies down for .7',()=>{
 for(const [ice,far] of [[undefined,330],[{},528]]){
  const o=floor({kitchen:{ice}}),e=o.knight(560,440),b=o.hen('egg',600,440);o.step();a.ok(swing(o,b,e,'bash'));near(o.run(2,()=>b.fo.step===3),.6,.04);near(b.x-600,far,3);a.equal(b.fo.step,1,'sits back up');
 }
 const o=floor(),e=o.knight(560,440),b=o.hen('egg',600,440),pals=[700,780].map(x=>o.hen('hen',x,440,{still:1})),big=o.hen('heavy',860,440,{still:1,hp:3});o.step();const t=b.fo.t;swing(o,b,e,'heavy');let lay=0;
 o.run(.65,()=>{lay=Math.max(lay,big.stun)});a.ok(pals.every(h=>h.hp<=0));a.equal(big.hp,2);near(lay,.7,.02);a.equal(b.hp,1,'one off the shell for each of them');a.equal(o.said.at(-1),'Full house!');near(b.fo.t,t,.06,'the clock waits while it rolls');
});
test('big egg: the last of the shell goes on the last hen, and a kick at an egg starts that one rolling too',()=>{
 const o=floor(),e=o.knight(560,440),b=o.hen('egg',600,440,{hp:1}),p=o.hen('hen',690,440,{still:1});o.step();swing(o,b,e,'bash');o.run(.6);a.ok(b.hp<=0&&p.hp<=0);a.equal(o.s.kills,2);
 const q=floor(),k=q.knight(560,440),one=q.hen('egg',600,440),two=q.hen('egg',720,440);q.run(.1);one.x=600;two.x=720;swing(q,one,k,'bash');let went=0;q.run(1,()=>{went=Math.max(went,two.x)});a.ok(went>850);a.equal(two.hp,3);
});
test('big egg: never sits down in a pie, and nothing eats one that is rolling',()=>{
 for(const [x,lane] of [[817,0],[683,1],[760,1],[753,2]])for(let id=5;id<10;id++){
  const o=floor(),y=[240,440,640][lane],pie=site(o,'trap',x,y,8),b=o.hen('egg',1201,y+8,{id,lane});o.run(6);a.equal(b.fo.step,1);a.ok(o.D(b,pie)>=87,'clear of the pie '+o.D(b,pie));if(x===760)near(o.D(b,pie),90,3,'and no further off than it must be');near((1201-b.x)/o.D(o.k.gates[lane],o.s.oven),.45,.14);
 }
 const o=floor(),b=o.hen('egg',760,440);o.step();a.ok(!o.odd.over(b));b.fo.step=3;a.ok(o.odd.over(b));b.fo.step=0;a.ok(o.odd.over(b));
});
test('overbaked hen: a poke lights her. 1.5 seconds, 1.25 on Extra hot, and it is the ring you were shown',()=>{
 for(const [heat,t] of [[0,1.5],[1,1.5],[2,1.25]]){ // Mild never sends her, but if it ever does she plays fair.
  const o=floor({heat}),e=o.knight(730,440),b=o.hen('overbaked',800,440),far=o.knight(800-117,300,{x:800,y:440+117}),out=o.knight(800,440-119);o.step();b.x=800;o.hit(b,5,e);a.equal(b.hp,1,'clang');a.equal(b.fo.step,1);
  a.deepEqual(plain(o.X.warns(b)),[[800,440,118,118]]);near(o.run(3,()=>b.hp>0),t,.04);
  a.deepEqual(o.hurt.map(h=>[h.id,h.n]),[[0,1],[1,1]],'one heart, inside the ring only');a.equal(out.hp,3);a.deepEqual(o.said,['Uh oh.']);
 }
});
test('overbaked hen: four off a wall, a pie and the oven, three off her friends, and the cannon is spared',()=>{
 const o=floor(),e=o.knight(100,700),b=o.hen('overbaked',270,440),big=o.hen('heavy',330,470,{hp:4,still:1}),h=o.hen('hen',300,520,{still:1}),wide=o.hen('hen',270,560,{still:1});
 const wall=site(o,'wall',270,380,12),pie=site(o,'trap',300,400,8),gun=site(o,'cannon',240,400,9);o.hit(b,1,e);o.run(2,()=>b.hp>0);
 a.deepEqual([wall.hp,pie.hp,gun.hp,o.s.oven.hp],[8,4,9,32]);a.equal(big.hp,1);a.ok(h.hp<=0);a.equal(wide.hp,1);a.equal(o.s.kills,2);a.equal(o.hurt.length,0);
});
test('overbaked hen: lights herself at a wall, at the oven and at a knight',()=>{
 for(const what of ['wall','oven','knight']){
  const o=floor(),b=o.hen('overbaked',what==='oven'?300:700,440);if(what==='wall')site(o,'wall',600,440,12);if(what==='knight')o.knight(600,440);
  const secs=o.run(4,()=>!b.fo?.step);a.ok(secs<2,what);a.equal(b.fo.step,1);const x=b.x;o.run(.5);a.equal(b.x,x,'and stops there');
 }
});
test('overbaked hen: one sets off the next, a quarter of a second later',()=>{
 const o=floor(),b=o.hen('overbaked',700,440),c=o.hen('overbaked',800,440),d=o.hen('overbaked',900,440);o.step();b.x=700;c.x=800;d.x=900;c.stun=d.stun=9;o.hit(b,1,null);const at=[];o.run(3,()=>{for(const [i,h] of [b,c,d].entries())if(h.hp<=0)at[i]??=o.s.time;return o.s.hens.length>0});
 near(at[1]-at[0],.25,.03);near(at[2]-at[1],.25,.03);a.equal(o.s.kills,3);
});
test('overbaked hen: 300 off a shield, 380 off a big swing, 200 off a perfect block, and a bang within .7',()=>{
 for(const [kind,far] of [['bash',300],['heavy',380]]){const o=floor(),e=o.knight(560,440),b=o.hen('overbaked',600,440);o.step();b.x=600;a.ok(swing(o,b,e,kind));let x=0;near(o.run(3,()=>{x=b.x;return b.hp>0}),.7,.04);near(x-600,far,2,kind);a.equal(e.hp,3)}
 const o=floor(),e=o.knight(560,440,{blocking:true,blockAge:.05}),b=o.hen('overbaked',604,440);o.step();a.deepEqual(o.blocks,[[0,true]]);a.equal(e.riposte,1.5);a.equal(o.g.stats.parries,1);let x=0;o.run(2,()=>{x=b.x;return b.hp>0});near(x-604,200,3);
});
test('overbaked hen: a kick at the last moment still leaves .45 to get clear, and she goes 90 before anybody can stop her',()=>{
 const o=floor(),e=o.knight(560,440),b=o.hen('overbaked',600,440);o.step();b.x=600;o.hit(b,1,e);b.fo.t=.05;swing(o,b,e,'bash');near(o.run(2,()=>b.hp>0),.45,.03);
 const q=floor(),k=q.knight(560,440),c=q.hen('overbaked',600,440);q.hen('heavy',680,440,{still:1,hp:9});q.step();c.x=600;swing(q,c,k,'bash');let x=0;q.run(2,()=>{x=c.x;return c.hp>0});a.ok(x-600>=90&&x-600<108,'went '+(x-600));
});
test('overbaked hen: booted into the crowd she goes off as she lands on them',()=>{
 const o=floor(),e=o.knight(560,440),b=o.hen('overbaked',600,440),pals=[760,790,820].map((x,i)=>o.hen('hen',x,430+i*10,{still:1}));o.step();swing(o,b,e,'bash');const secs=o.run(2,()=>b.hp>0);
 a.ok(secs<.45,'did not wait '+secs);a.ok(pals.every(h=>h.hp<=0));a.equal(e.hp,3);a.equal(o.said.at(-1),'Well done!');
});
test('overbaked hen: a shield in the way costs half a guard and no heart',()=>{
 const o=floor(),b=o.hen('overbaked',700,440,{still:1}),e=o.knight(640,440,{blocking:true}),t=o.knight(640,470,{blocking:true,blockAge:.05});t.face=Math.atan2(-30,60);b.fo={step:1,t:.02,n:0};o.run(.1);a.equal(e.guard,1);a.equal(t.guard,1.5);a.deepEqual([e.hp,t.hp],[3,3]);
});
test('goose: a breath of .75, then every knight inside 200 and 32 degrees is stunned for .8. It never costs a heart',()=>{
 const o=floor(),e=o.knight(701,440),b=o.hen('goose',900,440),side=o.knight(900-150*Math.cos(.5),440+150*Math.sin(.5)),safe=o.knight(900-150*Math.cos(.62),440-150*Math.sin(.62));o.g.ents.reverse();side.stun=safe.stun=9;o.step();a.equal(b.fo.step,1);side.stun=safe.stun=0;
 near(o.run(2,()=>b.fo.step===1),.75,.04);a.deepEqual(o.said,['HONK!']);near(e.stun,.8,.02);near(side.stun,.8,.02);a.equal(safe.stun,0);a.deepEqual(o.g.ents.map(e=>e.hp),[3,3,3]);a.ok(o.hurt.every(h=>h.n===0));
 near(b.fo.t,.35,.03);o.run(.4);a.equal(b.fo.step,0);near(b.fo.t,4.2,.06);
});
test('goose: the aim is settled as she breathes in, so there is time to step out of it',()=>{
 const o=floor(),e=o.knight(750,440),b=o.hen('goose',900,440);o.step();const face=b.face;e.x=880;e.y=300;o.run(.8);a.equal(b.face,face);a.equal(e.stun,0);
 const q=floor();q.knight(690,440);const c=q.hen('goose',900,440,{still:1});q.run(1);a.ok(!c.fo.step,'201 away is too far');
});
test('goose: hit her with a chestful and she chokes for .9. No honk',()=>{
 const o=floor(),e=o.knight(820,440),b=o.hen('goose',900,440);o.step();o.run(.4);o.hit(b,1,e);near(b.stun,.9,.001);a.deepEqual(o.said,['Hurk!']);const secs=o.run(3,()=>b.stun>0);near(secs,.9,.03);o.run(.3);a.equal(e.stun,0);a.equal(b.fo.step,0);near(b.fo.t,4.2-.3,.06);
});
test('goose: a shield loses a quarter of a guard. A perfect one sends it straight back for 1.2 seconds',()=>{
 const o=floor(),e=o.knight(780,440,{blocking:true}),b=o.hen('goose',900,440);o.run(.8);a.equal(e.guard,1.25);a.equal(e.stun,0);a.equal(b.fo.step,2);
 const q=floor(),k=q.knight(780,440,{blocking:true,blockAge:.05}),c=q.hen('goose',900,440);q.run(2,()=>!(c.stun>0));near(c.stun,1.2,.001);a.equal(k.riposte,1.5);a.equal(k.guard,1.5);a.equal(q.said.at(-1),'Honk yourself!');
});
test('two left and nobody else coming: the piper and the goose walk in, and an egg hurries up',()=>{
 for(const alone of [false,true]){
  const o=floor({alone}),p=o.hen('piper',900,440),h=o.hen('hen',860,440,{still:1});o.run(3);a.equal(p.x<880,alone);
  const q=floor({alone}),b=q.hen('egg',760,440);q.run(1,()=>b.fo?.step!==1);near(q.run(12,()=>!!b.foe),alone?4:8,.1);
 }
 const o=floor({alone:true}),p=o.hen('piper',900,440);for(let i=0;i<3;i++)o.hen('hen',800,400+i*40,{still:1});o.run(3);a.ok(p.x>880,'three left is still a band');
});
test('each of them is introduced once in a run, when a person is within 400',()=>{
 const o=floor(),e=o.knight(400,440),b=o.hen('piper',801,440,{stun:9});o.step();a.deepEqual(o.messages,[]);b.x=799;o.step();a.deepEqual(o.messages,['Piper! Her tune makes them quick. Bonk the bag.']);a.ok(o.s.fury.teach>=2.4);
 o.s.show=0;o.hen('piper',700,440);o.step();a.equal(o.messages.length,1);o.hen('goose',700,440);o.s.loud=2;o.step();a.equal(o.messages.length,1,'not over a boss');o.s.loud=0;o.step();a.equal(o.messages.length,2);
 const q=floor();q.knight(400,440,{human:0});q.hen('goose',700,440);q.step();a.equal(q.messages.length,0,'helpers do not need telling');
});
test('helpers: one of them goes for a loaded thief, they leave a lit hen and a loose egg alone, and get out of the ring',()=>{
 const o=floor(),e=o.knight(600,440,{human:0}),far=o.knight(300,440,{human:0}),b=o.hen('thief',800,440,{fo:{step:2,t:0,n:3,from:null}});
 a.ok(o.odd.helper(o.g,e).mx>.9);a.equal(o.odd.helper(o.g,far),null);
 const lit=o.hen('overbaked',560,440,{fo:{step:1,t:1,n:0}});a.ok(o.odd.leave(lit));a.ok(o.odd.helper(o.g,e).mx>.9,'away from the bang');e.x=520;a.ok(o.odd.helper(o.g,e).mx<-.9);
 const q=floor();for(const [step,no] of [[0,true],[1,false],[2,false],[3,true]])a.equal(q.odd.leave(q.hen('egg',600,440,{fo:{step,t:5,n:0}})),no);
});
test('any of it can be saved half way: the whole of her is plain JSON',()=>{
 for(const foe of KINDS){const o=floor(),e=o.knight(620,440);site(o,'trap',683,440,8);const b=o.hen(foe,foe==='thief'?700:660,440);for(let i=0;i<90;i++){o.step();if(i===30&&foe==='egg')swing(o,b,e,'bash');a.deepEqual(plain(o.s.hens),JSON.parse(JSON.stringify(o.s.hens)));for(const v of [b.x,b.y,b.fo?.t??0])a.ok(Number.isFinite(v),foe)}}
});

/* ---------- how she is drawn ---------- */
const kitOf=()=>{const w={};vm.runInNewContext(read('game/armour-kit.js'),{window:w});return w.CKArmourKit};
test('every one of them has her own parts, and they hang on a bird',()=>{
 const kit=kitOf(),code=read('game/armour.js').replaceAll('\r',''),table=code.match(/^const FOE_KIT=(.*);$/m),coats=code.match(/^const FOE_COATS=(.*);$/m);a.ok(table&&coats);
 const own=vm.runInNewContext('('+table[1]+')'),coat=vm.runInNewContext('('+coats[1]+')');a.deepEqual(Object.keys(own).sort(),[...KINDS].sort());a.deepEqual(Object.keys(coat).sort(),[...KINDS].sort());
 for(const k of [...Object.values(own).flatMap(o=>[...(o.on||[]),...(o.whole||[])]),'lite_sack']){
  const part=kit.parts[k];a.ok(part,k);const v=Buffer.from(part[0],'base64');for(let j=0;j<v.length;j+=12)a.ok([10,11,12,13,14,17,18].includes(v[j+7])&&v[j+6]<kit.m.length,k);
 }
 const face=Buffer.from(kit.parts.lite_goose_face[0],'base64');for(let j=0;j<face.length;j+=12)a.equal(face[j+7],17,'the goose keeps her face on');
});
test('feathers that fly off a new hen are still hers, and they know where a bang or a honk will land',()=>{
 const fx=read('game/flock-fx.js'),fields=vm.runInNewContext(fx.match(/^const FIELDS=(.*);/m)[1]);a.ok(fields.includes('foe'));a.match(fx,/CKFoeActs\?\.warns\(b\)/);
 const o=floor(),X=o.X;a.equal(X.warns({foe:'overbaked',fo:{step:0},x:1,y:2}).length,0);a.equal(X.warns({foe:'goose',fo:{step:1},x:900,y:440,face:Math.PI}).length,2);a.equal(X.warns({foe:'goose',fo:{step:2},x:900,y:440,face:Math.PI}).length,0);
});
// A pen that keeps count of what it was asked for.
const pen=()=>{const n={},c=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='createRadialGradient'?()=>({addColorStop(){}}):(...v)=>{n[k]=(n[k]||0)+1;(n[k+'s']??=[]).push(v)},set:(t,k,v)=>(t[k]=v,true)});return {c,n}};
test('the ring and the cone are drawn at the size they hit, and every kind can be drawn at every step',()=>{
 const o=floor(),g=o.g;g.clock=3.3;
 for(const [foe,steps] of [['balloon',2],['thief',3],['piper',2],['egg',4],['overbaked',3],['goose',4]])for(let step=0;step<steps;step++)for(const motion of [true,false])for(const n of [1,2]){
  const b=o.hen(foe,600,440,{lift:44,fo:{step,t:foe==='balloon'?.1:.4,n,go:null}});o.s.hens=[b];const {c,n:made}=pen();o.X.floor(c,g,motion?g.clock:0);
  const wide=(made.arcs||[]).map(v=>v[2]);if(foe==='piper'&&!step)a.ok(wide.includes(210));else if(foe==='overbaked'&&step)a.ok(wide.includes(118));else if(foe==='goose'&&step===1)a.ok(wide.includes(200));else a.equal(wide.length,0,foe+step);
  o.X.dress(c,g,b,30,false,motion,false);o.X.dress(c,g,b,30,true,motion,false);o.X.above(c,g,motion);a.equal(made.save||0,made.restore||0,foe+step);
 }
});
test('the boards count each kind, and the news names whoever is new',()=>{
 const o=floor(),{c,n}=pen();a.equal(o.X.board(c,0,0,{}),0);a.equal(o.X.board(c,0,0,{egg:1}),42);a.equal(o.X.board(c,0,0,{egg:3,goose:1}),100);a.deepEqual(n.fillTexts.map(v=>v[0]),['x3']);
 a.equal(o.X.news({4:'egg'},4),'New tonight: a big egg. Block + Swing boots it back down the lane.');a.equal(o.X.news({4:'egg'},5),null);a.equal(o.X.news(undefined,5),null);
});

/* ---------- who comes, by the rules the game really uses ---------- */
const H=require('../game/horde.js'),crypto=require('node:crypto');
const WHERE=[undefined,'hightea','shoulder'],MENUS=[0,77,2718281];
function room({seed=136,heat=1,menu=0,cast=0,kitchen}={}){
 const s=H.create({x:206,y:440},[{x:510,y:240,kind:'wall'}],seed);s.spice=heat;if(cast)s.cast=1;if(kitchen)s.kitchen=kitchen;if(menu)H.menu(s,menu);return s;
}
// Everybody who comes out in one wave. The hens are thrown away as they appear.
function empty(s){
 H.start(s);const out=[];if(s.boss)s.boss.stage=0;
 for(let i=0;s.pending&&i<999;i++){s.spawnIn=0;const b=H.hatch(s);if(b)out.push(b);s.hens=[]}
 a.equal(s.pending,0);s.boss=null;s.brood=null;H.tick(s,.01);return out;
}
test('a watch without them is the watch it always was: thirty waves, three heats, three seeds, with a menu and without',()=>{
 const sum=crypto.createHash('md5');
 for(const heat of [0,1,2])for(const seed of [3,136,546199])for(const menu of MENUS){
  const s=room({seed,heat,menu});
  for(let n=1;n<=30;n++){const rows=H.forecast(s);a.ok(rows.every(r=>!r.foes));const out=empty(s);a.ok(out.every(b=>!('foe' in b)));sum.update(JSON.stringify([rows,out]));if(n===15)H.stay(s,9)}
 }
 // Taken from Beta 149 the day before they moved in (8150ef4). If it changes, an old watch has changed.
 a.equal(sum.digest('hex'),'909263469f882ddcc14c2e76a169a21a');
 for(const kitchen of WHERE){const s=room({menu:77,kitchen});a.equal(H.lineup(s),null);a.deepEqual(H.newcomers(s),{})}
});
test('the boards count exactly who comes, in every kitchen, whatever is on the table, and after a save',()=>{
 let met=0;
 for(const kitchen of WHERE)for(const heat of [0,1,2])for(const [i,menu] of MENUS.entries()){
  const s=room({seed:i*7919+5,heat,menu,cast:1,kitchen});
  for(let n=1;n<=30;n++){
   const rows=H.forecast(s),list=plain(H.lineup(s));
   a.deepEqual(plain(H.forecast(plain(s))),plain(rows),'after a save');
   a.deepEqual(plain(H.lineup({...plain(s),picks:{1:'glaze',2:'pud',3:'wood'},seed:99,helpers:0})),list,'dishes, dice and helpers never change who comes');
   const out=empty(s);met+=out.filter(b=>b.foe).length;
   for(const [lane,row] of rows.entries()){
    const mine=out.filter(b=>b.lane===lane),got={};a.equal(mine.length,row.total);for(const b of mine)if(b.foe)got[b.foe]=(got[b.foe]||0)+1;
    a.deepEqual(got,plain(row.foes||{}));for(const t of ['hen','runner','heavy'])a.equal(mine.filter(b=>b.type===t&&!b.foe).length,row[t]);
   }
   if(kitchen==='hightea')a.ok(!out.some(b=>b.foe==='balloon'));if(!heat)a.ok(!out.some(b=>b.foe&&!F.FOES[b.foe].gentle));
   if(n%5===4)a.equal(out.filter(b=>b.bundle).length,H.mood({...s,wave:n,phase:'build'})==='feathers'?0:1,'the wood runner still comes');
   if(n===15)H.stay(s,i*31+9);
  }
 }
 a.ok(met>2000,met+' of them came');
});
test('nobody turns up before the wave that introduces her, on a boss or in the middle of a lesson',()=>{
 for(const kitchen of [undefined,'hightea'])for(const heat of [0,1,2])for(let k=1;k<=60;k++){
  const s=room({seed:k,heat,menu:k*15485863%4294967296,cast:1,kitchen}),first=H.newcomers(s),T=H.TRICKS[heat];
  for(const n of Object.keys(first).map(Number)){a.ok(n%5);if(T&&!H.mood({...s,wave:n}))a.ok(![T.cross,T.eggs,T.pile].includes(n))}
  for(let n=1;n<=15;n++){for(const foe of H.forecast(s).flatMap(r=>Object.keys(r.foes||{})))a.ok(Object.entries(first).some(([w,x])=>x===foe&&+w<=n),foe+' early on '+n);empty(s)}
 }
});
test('the first of her kind gets 1.2 seconds of floor to herself',()=>{
 const gap=cast=>{const s=room({menu:77,cast}),n=+Object.keys(H.newcomers(room({menu:77,cast:1}))).find(n=>n>5);s.wave=n;H.start(s);const at=+Object.keys(H.lineup({...s,cast:1}))[0];for(let i=0;i<=at;i++){s.spawnIn=0;H.hatch(s);s.hens=[]}return s.spawnIn};
 near(gap(1)-gap(0),1.2,1e-9);
});
test('they get 1.2 quicker each wave, about half as much as the others, and none of them outruns her own sort',()=>{
 for(const wave of [6,14]){const s=room({heat:2,menu:77,cast:1});s.wave=wave;for(const b of empty(s))if(b.foe){near(b.speed,F.FOES[b.foe].speed+wave*1.2,1e-9);if(b.foe!=='egg'&&b.foe!=='overbaked')a.ok(b.speed<H.breed({...s,wave},b.type).speed)}}
});
test('menus feed them as they feed the bird underneath, and nobody is padded in the first five waves',()=>{
 const table={};for(let i=1;i<=14;i++)table[i]='wood';
 const hp=(foe,heat,wave,picks=table,night)=>{const s=room({heat,cast:1,menu:77});s.wave=wave;s.picks={...picks};if(night)s.night={seed:5};
  for(let k=0;k<4000;k++){s.phase='attack';s.pending=9;s.spawnIn=0;s.hens=[];s.hatched=0;s.menu={seed:k};s.night&&(s.night={seed:k});for(const [o,f] of Object.entries(H.lineup(s)||{}))if(f===foe){s.hatched=+o;const b=H.hatch(s);a.equal(b.foe,foe);a.equal(b.max,b.hp);return b.hp}}
  return null};
 for(const foe of KINDS){const plainly=F.FOES[foe].hp;
  for(const wave of [2,3,4,5]){const n=hp(foe,2,wave);if(n!==null)a.equal(n,plainly,foe+' on wave '+wave)}
  a.equal(hp(foe,1,12)??plainly,plainly,'Hot feeds nobody');
 }
 // Fourteen menus at Extra hot: seven more for armour, two for a runner, one for a hen. A shell and a one hit joke stay as they are.
 a.deepEqual(KINDS.map(k=>hp(k,2,12)),[1,2+2,2+1,4,1,4+7]);
 const s=room({heat:2,cast:1});s.wave=12;s.picks=table;a.equal(H.breed(s,'heavy').hp,3+7);s.wave=5;a.equal(H.breed(s,'heavy').hp,3);
 a.ok(hp('egg',2,31,{},true)>4,'the Long Night toughens a shell as it toughens everybody');
});
test('they are only ever let in by a new watch, and never into the very first Mild one',()=>{
 const page=read('index.html').replaceAll('\r','');a.equal(page.split('G.horde.cast=1').length,2,'one door');a.match(page,/else\{G\.horde\.cast=1;G\.horde\.spice=spice;/);
 const s=room({heat:0,cast:1});for(let n=1;n<=15;n++)a.ok(empty(s).every(b=>!b.foe));
});

/* ---------- in the real kitchen, with the real knights ---------- */
const sim=require('./arena-sim.cjs');let arena=null;
const seat='inp=e.human&&!seatAway(e)?humanInput(e.human,e)';
const real=()=>arena??=sim.open(root,code=>{a.equal(code.split(seat).length,2);return code.replace(seat,'inp=e.human&&e.brainIn?e.brainIn:e.human&&!seatAway(e)?humanInput(e.human,e)')});
const idle=()=>({mx:0,my:0,atk:false,dash:false,block:false,faceTo:null});
function kitchen({heat=1,wave=6,seed=7,where,crew=false,sites=false,oven}={}){
 const A=real(),W=A.world;A.random(sim.seeded(seed));Object.assign(A.cfg,{players:1,map:'courtyard',mode:'teams',arenaSize:'classic',teamSplit:false,length:180});A.newGame(false);
 const g=A.G;W.CKWatch.reset(g,seed*7919>>>0,where);const s=g.horde;s.spice=heat;s.cast=1;s.wave=wave;s.completed=wave-1;W.CKHorde.start(s);A.update(DT);
 s.boss=null;s.hens=[];s.show=0;s.pending=1;s.spawnIn=1e9; // One that never comes, so nobody thinks she is the last.
 for(const p of s.sites)p.hp=sites?p.max:0;if(oven)s.oven.hp=s.oven.max=oven;
 const me=g.ents.find(e=>e.human);me.brainIn=idle();for(const e of g.ents){e.protect=e.inv=0;if(e!==me&&!crew){e.dead=true;e.respawn=1e9}}
 const o={A,W,g,s,me,K:W.CKKitchens.of(s.kitchen),off(){me.dead=true;me.respawn=1e9},
  hen(foe,x,y,more){const f=F.FOES[foe],type=f?.base||foe,hp=f?.hp||{hen:1,runner:2,heavy:3}[type],b={id:s.nextId++,lane:1,type,hp,max:hp,speed:f?.speed||{hen:90,runner:215,heavy:80}[type],x,y,r:f?.r||(type==='heavy'?24:16),walk:0,face:Math.PI,flash:0,color:'#ffdb76',chick:true,chickSkin:type==='heavy'?'knight':type==='runner'?'rooster':'hen',fx:{},stun:0,cd:.4,vx:0,vy:0,...(f?{foe}:null),...more};s.hens.push(b);return b},
  put(x,y,face=0){Object.assign(me,{x,y,face,vx:0,vy:0})},
  run(secs,each){for(let i=0;i<Math.round(secs*60);i++){me.brainIn=idle();if(each?.(me.brainIn,i)===false)return i/60;A.update(DT)}return secs}};
 return o;
}
const towards=(i,p,q)=>{i.faceTo=Math.atan2(q.y-p.y,q.x-p.x)};
test('every wave of every kind ends, with four helpers in the kitchen and with nobody at all',()=>{
 for(const foe of KINDS)for(let k=0;k<20;k++){
  const alone=k%2===1,o=kitchen({seed:k*31+3,crew:!alone,sites:k%4<2,oven:alone?undefined:9999,heat:F.FOES[foe].gentle?k%3:1+k%2}),{s,K}=o;o.off();s.pending=0;
  for(let i=0;i<7;i++){const lane=(i+k)%3,g=K.gates[lane];o.hen(i<5?foe:i<6?'hen':'heavy',g.x-6*i,g.y+(i%3-1)*8,{lane})}
  const took=o.run(150,()=>s.phase==='attack');
  a.ok(took<150,foe+' '+(alone?'with nobody there':'with helpers')+' was still going: '+s.hens.map(b=>[b.foe||b.type,b.fo?.step,b.x|0,b.y|0,b.hp].join(' ')).join(', '));
  if(!alone)a.equal(s.phase,'build');
 }
});
test('a thief who gets away gives nobody a kill or any wood, and a sword gets it all back with one on top',()=>{
 let o=kitchen(),{s}=o;o.off();const p=s.sites.find(p=>p.kind==='trap');p.hp=p.max;const was=p.hp,wood=s.wood,b=o.hen('thief',p.x+60,p.y);o.run(12,()=>s.hens.includes(b));
 a.deepEqual([p.hp,s.wood,s.kills,s.hens.length],[was-3,wood,0,0]);
 o=kitchen();s=o.s;const q=s.sites.find(p=>p.kind==='trap');q.hp=q.max;const again=s.wood,c=o.hen('thief',q.x+34,q.y);o.put(q.x+110,q.y,Math.PI);
 o.run(5,(i,n)=>{towards(i,o.me,c);if(c.fo?.step===2&&Math.hypot(c.x-o.me.x,c.y-o.me.y)<74)i.atk=n%12<4;return c.fo?.step!==0||q.hp<q.max||n<50});
 a.equal(q.hp,q.max);a.equal(s.wood,again+1);
});
test('Block and Swing, a big swing on its own button and a held Swing each boot an egg, and a plain swing never does',()=>{
 const kick=how=>{const o=kitchen(),b=o.hen('egg',700,440,{fo:{step:1,t:9,n:0}});o.put(645,440);let far=0,step=1;
  o.run(1.9,(i,n)=>{towards(i,o.me,{x:b.x,y:440});i.faceTo=0;if(how==='bash'){i.block=n<14;i.atk=n>4&&n<8}else if(how==='button')i.heavy=n<3;else if(how==='held')i.atk=n<70;else i.atk=n<3;far=Math.max(far,b.x-700);if(b.fo?.step===3)step=3});return [step,Math.round(far),b.hp]};
 for(const how of ['bash','button','held']){const [step,far]=kick(how);a.equal(step,3,how);near(far,330,2,how)}
 const [step,far,hp]=kick('tap');a.equal(step,1);a.ok(far<80,far);a.equal(hp,3);
});
test('a booted egg goes through a row of hens, and a booted overbaked one lands among her friends',()=>{
 let o=kitchen(),b=o.hen('egg',700,440,{fo:{step:1,t:9,n:0}});for(let i=0;i<3;i++)o.hen('hen',790+i*60,440,{speed:0});o.put(645,440);
 o.run(1.2,(i,n)=>{i.faceTo=0;i.block=n<14;i.atk=n>4&&n<8});a.equal(o.s.kills,3);a.equal(b.hp,1);
 o=kitchen();b=o.hen('overbaked',700,440,{speed:0});for(let i=0;i<3;i++)o.hen('hen',900+i*24,420+i*20,{speed:0});o.put(642,440);const hearts=o.me.hp;
 o.run(1.6,(i,n)=>{i.faceTo=0;i.block=n<14;i.atk=n>4&&n<8});a.equal(o.s.kills,4);a.equal(o.me.hp,hearts);
});
test('standing by a bang costs one heart, and a shield in the way costs none',()=>{
 for(const [block,want] of [[false,-1],[true,0]]){const o=kitchen(),b=o.hen('overbaked',690,440,{fo:{step:1,t:.4,n:0},speed:0});o.put(620,440);const hearts=o.me.hp;o.run(.8,i=>{i.faceTo=0;i.block=block});a.equal(b.hp,0);a.equal(o.me.hp-hearts,want)}
});
test('a honk stuns a knight for .8 seconds and never costs a heart, a shield stops it, and a perfect one sends it back',()=>{
 const honk=when=>{const o=kitchen(),b=o.hen('goose',760,440,{speed:0,cd:9});o.put(620,440);const hearts=o.me.hp;let most=0,choke=0;
  o.run(2,(i,n)=>{i.faceTo=0;const t=b.fo?.step===1?b.fo.t:b.fo?.step===2?0:9;i.block=t<when;most=Math.max(most,o.me.stun);if(b.fo?.step===3)choke=Math.max(choke,b.stun)});return {most,choke,cost:o.me.hp-hearts}};
 const open=honk(-1);near(open.most,.8,.05);a.equal(open.cost,0);
 const held=honk(.6);a.ok(held.most<.3,held.most);a.equal(held.cost,0);a.equal(held.choke,0);
 const timed=honk(.07);near(timed.choke,1.2,.05);a.equal(timed.cost,0);
});
test('a popped balloon hen drops on her friends in the real kitchen too',()=>{
 const o=kitchen(),b=o.hen('balloon',690,440),pals=[0,1,2].map(i=>o.hen('heavy',690+i*30,420+i*20,{speed:0}));o.run(.2);a.equal(b.lift,44);o.put(640,440);
 let down=0;o.run(.9,(i,n)=>{i.faceTo=0;i.atk=n<3;down=Math.max(down,pals.filter(p=>p.stun>.3).length)});a.equal(down,3);a.ok(!(b.lift>0));a.equal(b.hp,1);
});
test('what a boss throws about, the ham and the wind all land on every one of them',()=>{
 const state=b=>JSON.stringify([b.hp,b.fo?.step,b.stun>.25,!!b.shove]);
 const boss=(o,id,more)=>{const wave={peck:5,coop:10,mother:15}[id],x=room({heat:1});x.wave=wave;H.start(x);return o.s.boss=Object.assign(plain(x.boss),{r:42,walk:0,vx:0,vy:0,face:0,stun:0,flash:0,fx:{},stage:2,age:1,wary:0,reel:0,staffed:0,turns:3,seen:0,rushed:[],ran:0,special:9,cd:9},more)};
 const ways={
  spoon:(o,at)=>boss(o,'coop',{x:at.x-110,y:at.y,move:'spoon',state:'rush',timer:.95,windFor:1,at:0}),
  roll:(o,at)=>boss(o,'coop',{x:at.x-110,y:at.y,move:'roll',state:'rush',timer:1,windFor:1,len:300,leg:2}),
  eggs:(o,at)=>boss(o,'mother',{x:300,y:680,rollers:[{id:1,x:at.x-90,y:at.y,a:0,left:300,r:24,v:275,back:null,t:0}]}),
  brood:(o,at)=>boss(o,'mother',{x:at.x,y:at.y,move:'brood',state:'air',timer:.05,windFor:1,from:{x:at.x,y:at.y},mark:{x:at.x-40,y:at.y}}),
  ham:(o,at)=>Object.assign(o.s.ham,{x:at.x-90,y:at.y,vx:600,vy:0,owner:o.me.id})
 };
 for(const [way,go] of Object.entries(ways))for(const foe of KINDS){
  const play=on=>{const o=kitchen({where:way==='ham'?'shoulder':undefined,wave:way==='ham'?6:10});o.me.x=1100;o.me.y=700;const b=o.hen(foe,...(way==='ham'?[900,620]:[640,400]),{speed:0,cd:9,fo:{step:foe==='egg'?1:0,t:9,n:0}});o.run(DT);const at={x:b.x,y:b.y},seen=new Set();if(on)go(o,at);let moved=0;o.run(1,()=>{seen.add(state(b));moved=Math.max(moved,Math.hypot(b.x-at.x,b.y-at.y))});return {seen:[...seen],moved,b}};
  const off=play(false),on=play(true);
  if(foe==='balloon'&&(way==='ham'||way==='eggs'))a.deepEqual(on.seen,off.seen,'what rolls along the floor goes under a balloon');
  else a.ok(on.seen.some(x=>!off.seen.includes(x)),way+' did nothing to a '+foe+': '+on.seen);
  for(const v of [on.b.x,on.b.y,on.b.hp,on.b.stun])a.ok(Number.isFinite(v));
 }
 for(const foe of KINDS.filter(k=>k!=='balloon')){
  const drift=blow=>{const o=kitchen({where:'hightea'});o.me.x=1000;o.me.y=700;const b=o.hen(foe,640,560,{speed:0,cd:9,chute:0,fo:{step:foe==='egg'?1:0,t:9,n:0}});Object.assign(o.s.wind,{on:blow?'blow':'calm',t:9,cd:9,x:0,y:-1});o.run(.6);return b.y};
  a.ok(drift(false)-drift(true)>4,foe+' is not moved by the wind');
 }
});
test('they never turn cross, never bundle a knight and never take offence at being run into. The old hens still do',()=>{
 const tricks=(foe,how)=>{const o=kitchen({heat:2,wave:12,seed:5}),{s,me,g}=o,did=new Set();let n=0;
  const top=()=>{while(s.hens.filter(b=>b.hp>0).length<9){const a=n++*2.1;o.hen(foe,how==='born'?1190:me.x+Math.cos(a)*75,how==='born'?440+n%3*20-20:me.y+Math.sin(a)*75,{fo:F.FOES[foe]?{step:0,t:9,n:0}:undefined,stun:0})}};
  o.put(how==='born'?300:700,440);top();
  o.run(9,(i,k)=>{top();if(how==='barge'){me.vx=k%120<60?330:-330;me.stun=0}me.hp=3;me.inv=0;for(const b of s.hens)if(b.act)did.add(b.act.kind)});return [...did]};
 for(const how of ['pile','barge','born']){a.ok(tricks('hen',how).length,'the old hens: '+how);for(const foe of ['piper','thief','overbaked','goose'])a.deepEqual(tricks(foe,how),[],foe+' '+how)}
});
test('on Extra hot a hen can get up cross, and one fresh out of a big egg has not used up her turn',()=>{
 const cross=foe=>{const o=kitchen({heat:2,wave:12,seed:5}),{s,me}=o;s.menu=null;o.put(500,440);s.nextId+=(4-s.nextId%3)%3;const b=o.hen(foe,900,440,{lane:1,speed:0,cd:9,...(foe==='egg'?{fo:{step:1,t:.6,n:0}}:null)});a.equal(b.id%3,1);let got=0;
  o.run(3,()=>{me.hp=3;if(foe==='egg'&&b.foe)a.ok(!b.woke,'still in her shell');got||=!b.foe&&b.act?.kind==='cross'});return got};
 a.ok(cross('hen'));a.ok(cross('egg'));
});
test('a hurt goose, egg or piper wears her life bar clear of the neck, the shell and the pipes',()=>{
 const o=kitchen(),{W,g}=o,bar=foe=>{const b=o.hen(foe,600,440,{hp:1,max:4,lift:0,fo:F.FOES[foe]?{step:foe==='piper'?1:0,t:9,n:0}:undefined}),ys=[],{c}=pen(),spy=new Proxy(c,{get:(t,k)=>k==='fillRect'||k==='roundRect'||k==='strokeRect'?(x,y,w)=>{if(w>=36&&w<=48)ys.push(y)}:t[k],set:(t,k,v)=>(t[k]=v,true)});g.clock=3.3;W.CKArmour={has:()=>false};W.CKWatch.paintEnemy(spy,g,b,()=>{},true);a.ok(ys.length,foe+' has a bar');return Math.min(...ys)};
 const hen=bar('hen');for(const [foe,up] of [['goose',34],['egg',14],['piper',12],['thief',0]])near(hen-bar(foe),up,.01,foe);
});
test('barge into a crowd with a new hen at the front and the old hen behind her still takes offence',()=>{
 const o=kitchen({heat:1,wave:12,seed:5}),{me}=o;o.put(700,440);const p=o.hen('piper',716,440,{speed:0,cd:9}),h=o.hen('hen',716,446,{speed:0,cd:9});let oi=0;
 o.run(.3,()=>{me.vx=330;me.stun=0;oi||=h.act?.kind==='cross'});a.ok(oi,'Oi!');a.ok(!p.act);
});
test('an egg hangs still under her bloomers, and a landing cloth never covers the faces on a gate board',()=>{
 const o=floor(),turns=more=>{const b=o.hen('egg',600,440,{walk:7,face:Math.PI,fo:{step:0,t:9,n:0},...more}),{c,n}=pen();o.g.clock=3.3;o.X.dress(c,o.g,b,30,false,true,false);return n.rotates[0][0]};
 a.equal(turns({chute:1.2}),0);a.ok(Math.abs(turns({}))>1,'she rolls once she is down');
 for(const where of ['bakehouse','hightea','shoulder']){
  const {W,g,s}=kitchen({heat:2,where}),K=W.CKKitchens.of(s.kitchen),at=[];let throwers=0;W.CKFoeActs={...W.CKFoeActs,board:(c,x,y)=>at.push([x,y])};
  for(let n=6;n<=14;n++){s.phase='build';s.wave=n;s.picks={};s.menu={seed:n*977};throwers+=W.CKHorde.forecast(s).filter(r=>r.foes&&r.throwers).length;W.CKWatch.light(pen().c,g,2)}
  a.ok(at.length>8&&throwers>2,where+at.length);
  for(const [x,y] of at)for(const q of K.gates)if(K.chute)a.ok(Math.abs(x-q.x)>75||y+19<q.y-70||y-19>q.y+45,where+' '+[x|0,y|0]+' is under the cloth at '+[q.x,q.y]);
  for(const [x,y] of at)a.ok(y-19>84&&y<720,'clear of the bar at the top');
 }
});
test('helpers go after a loaded thief, get out of a cone, and leave a lit hen, a rolling egg and one by a wall alone',()=>{
 const o=kitchen({crew:true}),{s,g,W}=o;o.off();const watch=W.CKWatch.install({alive:e=>!e.dead,sound(){},float(){},blocks:()=>false,parry:()=>false}),e=g.ents.find(e=>!e.human);for(const q of g.ents)if(q!==e)q.dead=true;
 const want=(foe,x,y,fo,more=[])=>{s.hens=[];Object.assign(e,{x:600,y:440,atkCd:0,swing:0,stun:0});const b=o.hen(foe,x,y,{fo,lane:e.id%3});for(const [k,x,y] of more)o.hen(k,x,y,{lane:(e.id+2)%3});watch.step(g,0);const m=watch.bot(g,e);return {m,b,at:Math.cos(Math.atan2(b.y-e.y,b.x-e.x)-m.faceTo)}};
 const other=[['hen',700,440]];
 a.ok(want('thief',760,240,{step:2,t:0,n:3,from:3},other).at>.98,'after her');a.ok(want('thief',760,240,{step:0,t:0,n:0},other).at<.9,'not before she has anything');a.ok(want('piper',760,240,{step:0,t:1,n:0},other).at>.98,'and the piper');
 const cone=want('goose',760,440,{step:1,t:.6,n:0});cone.b.face=Math.PI;const m=watch.bot(g,e);a.ok(m.block||Math.abs(m.my)>.9,'block it or step aside');a.equal(m.atk,false);
 a.ok(want('overbaked',690,440,{step:1,t:1,n:0}).at<-.9,'out of the ring');
 const wall=s.sites.find(p=>p.kind==='wall');wall.hp=wall.max;
 const goes=(foe,x,y,fo)=>{const r=want(foe,x,y,fo);return r.at>.97&&(Math.abs(r.m.mx)+Math.abs(r.m.my)>.5)};
 for(const step of [3,0])a.ok(!goes('egg',980,520,{step,t:5,n:0}),'a rolling egg is not worth chasing');a.ok(goes('egg',690,520,{step:1,t:5,n:0}),'one that has sat down is fair game');
 a.ok(goes('overbaked',470,400,{step:0,t:0,n:0}));a.ok(!goes('overbaked',440,320,{step:0,t:0,n:0}),'not where she would take the wall with her');
});
test('the boards weigh the new hens too, when they say which gate wants watching',()=>{
 const {W}=kitchen(),names=W.CKKitchens.of().gates.map(g=>g.name);let told=0,turned=0,news=0;const plainly=r=>r.total+r.runner+2*r.heavy,mind=r=>plainly(r)+Object.entries(r.foes||{}).reduce((n,[k,m])=>n+m*F.FOES[k].mind,0),best=(rows,f)=>rows.reduce((b,r,i)=>f(r)>f(rows[b])?i:b,0);
 for(let k=1;k<=60;k++){const s=room({seed:k,heat:2,menu:k*7717,cast:1});for(let n=1;n<=14;n++){
  const rows=H.forecast(s),say=W.CKWatch.briefing(s),i=names.findIndex(n=>say.startsWith('Hold the '+n)||say.includes(' at the '+n)||say.includes(' the '+n+' trap'));if(i>=0&&!/wood runner/.test(say)){told++;a.equal(i,best(rows,mind),say);if(best(rows,mind)!==best(rows,plainly))turned++}if(/^New tonight/.test(say)){news++;a.ok(H.newcomers(s)[n])}empty(s)}}
 a.ok(told>50&&turned>3&&news>100,[told,turned,news].join(' '));
});
test('out of the real gate she is her own size, and a tune really does hurry a hen along',()=>{
 const o=kitchen(),{s}=o;o.off();s.hens=[];s.menu={seed:77};s.spice=2;s.wave=14;s.phase='build';s.pending=0;o.W.CKHorde.start(s);s.oven.hp=s.oven.max=9999;const seen={};o.run(30,()=>{for(const b of s.hens)if(b.foe)seen[b.foe]=b.r});
 a.ok(Object.keys(seen).length>1);for(const [k,r] of Object.entries(seen))a.equal(r,F.FOES[k].r,k);
 const walk=tune=>{const o=kitchen();o.off();const h=o.hen('hen',900,440);if(tune)o.hen('piper',1000,440);const x=h.x;o.run(1);return x-h.x};near(walk(true)/walk(false),1.35,.02);
});
test('a hen knocked along the floor goes under a balloon, and a cannon looks up when there is nothing nearer to shoot',()=>{
 let o=kitchen();o.me.x=300;const b=o.hen('balloon',760,440),h=o.hen('heavy',700,440,{speed:0});o.run(.05);h.stun=.3;h.shove={x:900,y:0,age:0,owner:o.me.id,bash:true};o.run(.4);a.ok(h.x>760);a.equal(b.fo.step,0,'still up there');a.equal(h.hp,3);
 o=kitchen();o.off();const gun=o.s.sites.find(p=>p.kind==='cannon');gun.hp=gun.max;const up=o.hen('balloon',gun.x+300,440,{speed:0}),low=o.hen('heavy',gun.x+120,440,{speed:0});let popped=0,high=0;o.run(6,()=>{for(const q of o.s.shots)if(q.enemy===up.id&&!up.fo.step)high=up.y-q.aim.y;popped||=up.fo?.step;return !popped});near(high,44,.01,'the bun goes to where she is, not to her shadow');a.ok(popped,'she was shot down first');a.equal(low.hp,3);
});
test('the news of the night waits for the menu, then has its turn, once',()=>{
 const o=kitchen({seed:11}),{s,A}=o;const n=+Object.keys(H.newcomers(room({cast:1,menu:11})))[0];s.phase='build';s.wave=n;s.completed=n-1;s.hens=[];s.pending=0;s.picks={};s.menu={seed:11};s.time=30;s.show=0;const said=[];
  const listen=secs=>o.run(secs,()=>{if(s.show>0&&s.message!==said.at(-1))said.push(s.message);else if(!(s.show>0)&&said.at(-1))said.push('')});
 listen(3);a.ok(o.W.CKHorde.recipes(s).length);a.ok(!said.some(t=>/New tonight/.test(t)));o.W.CKHorde.choose(s,o.W.CKHorde.recipes(s)[0].index);listen(12);
 a.equal(said.filter(t=>/^New tonight: an? /.test(t)).length,1,said.join(' | '));
});
test('a pie never goes off for a thief or a rolling egg, and neither toffee nor a hot one catches them as they pass',()=>{
 const spring=(foe,fo,how)=>{const o=kitchen(),{s}=o;o.off();const p=s.sites.find(p=>p.kind==='trap'&&p.y===440);p.hp=p.max;if(how==='hot')p.fuel=3;if(how==='toffee')o.W.CKPantry.grant(s,'toffee');
  if(how!=='alone')o.hen('heavy',p.x+20,p.y,{speed:0});const b=o.hen(foe,p.x+(how==='alone'?10:95),p.y+(how==='alone'?0:20),{fo,speed:0,cd:9});let stuck=0;o.run(.12,()=>{stuck=Math.max(stuck,b.sticky||0)});return {stuck,left:p.max-p.hp,hp:b.hp}};
 for(const how of ['alone','hot','toffee']){
  const plain0=spring('hen',undefined,how);a.equal(plain0.left,1);if(how!=='alone')a.ok(plain0.stuck>2,how);
  for(const [foe,fo] of [['thief',{step:2,t:0,n:3,from:3}],['egg',{step:3,t:5,n:0,go:{x:1,y:0,far:1,t:0,max:9,who:null,met:[]}}]]){const r=spring(foe,fo,how);a.equal(r.stuck,0,foe+' '+how);a.equal(r.hp,F.FOES[foe].hp);a.equal(r.left,how==='alone'?0:1)}
 }
});
test('a save made half way through a run keeps them, an old one never gains them, and nonsense is refused',()=>{
 const W=real().world.CKWatch,o=kitchen(),{g,s}=o;s.phase='build';s.hens=[];s.pending=0;s.boss=null;g.roundId='8c6c637a-130a-4d73-b79b-fa1cee3df19a';W.CKHorde;
 const save=W.pack(g);a.ok(save);a.equal(JSON.parse(save).cast,1);
 const back=W.unpack(save);a.ok(back);a.equal(back.state.cast,1);a.deepEqual(plain(H.forecast(plain(back.state))),plain(H.forecast(plain(s))));
 delete s.cast;const old=W.pack(g);a.ok(!('cast' in JSON.parse(old)));const was=W.unpack(old);a.ok(was);a.ok(!('cast' in was.state));
 for(let wave=6;wave<=15;wave++){was.state.wave=wave;a.equal(H.lineup(was.state),null);a.ok(H.forecast(was.state).every(r=>!r.foes))}
 for(const cast of [0,2,true,'1',null,{}])a.equal(W.unpack(JSON.stringify({...JSON.parse(save),cast})),null,'cast '+cast);
});
test('an old save keeps the four themes it was made with, and a new watch can also be dealt Skittles',()=>{
 const seen=cast=>{const got=new Set();for(let k=1;k<=400;k++){const s=room({menu:k*7717,cast});for(let n=6;n<15;n++){const m=H.mood({...s,wave:n});if(m)got.add(m)}}return [...got].sort()};
 a.deepEqual(seen(0),['feathers','iron','march','stampede']);a.deepEqual(seen(1),['feathers','iron','march','skittles','stampede']);
});
