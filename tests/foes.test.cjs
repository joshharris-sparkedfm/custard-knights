'use strict';
// The six new hens: who turns up (game/foes.js), what each of them does (game/foe-acts.js) and how she is drawn.
// The first half needs nothing but those files. The second half plays whole waves in the real kitchen, so it waits
// until game/horde.js, oven-watch.js and hen-attacks.js have been told about them.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),near=(x,y,by,m)=>a.ok(Math.abs(x-y)<=by,(m||'')+' '+x+' is not '+y);
const F=require('../game/foes.js'),KINDS=['balloon','thief','piper','egg','overbaked','goose'],DT=1/60,plain=v=>JSON.parse(JSON.stringify(v));
const JOINED=fs.existsSync(path.join(root,'game/kitchens.js'))&&read('game/horde.js').includes('root.CKFoes')&&read('game/oven-watch.js').includes('CKFoeActs');
const joined={skip:JOINED?false:'game/horde.js does not know about them yet'};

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
 for(let seed=1;seed<200;seed++)for(const [spice,share] of [.24,.55,.70].entries()){
  const total=20+seed%30,list=F.fill({seed,wave:9,spice,total,mood:null,kinds:['thief','egg'],debut:'piper',boss:false,plain:()=>'hen'}),at=Object.keys(list).map(Number);
  a.equal(list[at[0]],'piper');a.ok(at[0]<=3);
  a.ok(at.filter(o=>list[o]!=='piper').every(o=>o>total*.5));
  const full=F.fill({seed,wave:9,spice,total,mood:null,kinds:KINDS.filter(k=>F.can(k,spice)),debut:null,boss:false,plain:()=>'hen'}),cost=Object.values(full).reduce((n,k)=>n+F.FOES[k].cost,0);
  a.ok(cost<=total*share,'share '+cost+' of '+total);
  const had={};for(const k of Object.values(full))had[k]=(had[k]||0)+1;for(const k in had)a.ok(had[k]<=F.FOES[k].most,k);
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
 b.x=760;o.hit(b,1,e);a.deepEqual(o.said,['Timber!']);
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
  const o=floor(),y=[240,440,640][lane],pie=site(o,'trap',x,y,8),b=o.hen('egg',1201,y+8,{id,lane});o.run(6);a.equal(b.fo.step,1);a.ok(o.D(b,pie)>=87,'clear of the pie '+o.D(b,pie));near((1201-b.x)/o.D(o.k.gates[lane],o.s.oven),.45,.14);
 }
 const o=floor(),b=o.hen('egg',760,440);o.step();a.ok(!o.odd.over(b));b.fo.step=3;a.ok(o.odd.over(b));b.fo.step=0;a.ok(o.odd.over(b));
});
test('overbaked hen: a poke lights her. 1.5 seconds, 1.25 on Extra hot, and it is the ring you were shown',()=>{
 for(const [heat,t] of [[1,1.5],[2,1.25]]){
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
 const o=floor(),e=o.knight(400,440),b=o.hen('piper',801,440,{stun:9});o.step();a.deepEqual(o.messages,[]);b.x=799;o.step();a.deepEqual(o.messages,['Piper! Her tune makes them quick. Burst the bag.']);a.ok(o.s.fury.teach>=2.4);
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
