'use strict';
// The three Horde kitchens: the table, the wind on the roof, the ice in the larder, the records and the chooser.
// The first half needs only the new files. The second half plays whole watches and needs the watch itself to know
// about kitchens (CKWatch.K), so it says it is skipped in a copy where the two have not been joined yet.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r','');
const R=require('../game/watch-records.js'),DT=1/60,plain=v=>JSON.parse(JSON.stringify(v));
const load=(extra={},...files)=>{const c={Math,JSON,console,...extra};vm.createContext(c);for(const f of files)vm.runInContext(read('game/'+f),c);return c};
const page=load({},'kitchens.js','kitchen-tricks.js'),Z=page.CKKitchens,NEW=['hightea','shoulder'],far=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const spot=([x,y])=>({x,y}),turn=v=>Math.abs(Math.atan2(Math.sin(v),Math.cos(v)));

// ---------- the table ----------
const points=k=>{
 const out=[['oven',k.oven],['bell',k.bell],['boss',k.boss],...k.starts.map(p=>['start',p]),...k.respawn.map(p=>['respawn',p]),...k.cooks.map(p=>['cook',p]),...k.sites.map(p=>[p.kind,[p.x,p.y]])];
 for(const g of k.gates){out.push(['gate',[g.x,g.y]],['post',g.post],...g.rest.map(p=>['rest',p]));if(g.board)out.push(['board',g.board]);if(g.sideAt)out.push(['side',g.sideAt])}
 if(k.shelf)out.push(['logs',[k.shelf.logs.x,k.shelf.logs.y]]);if(k.aside)out.push(...k.aside.map(p=>['aside',p]));
 if(k.wind)out.push(['weathercock',k.wind.cock]);if(k.ham)out.push(['ham',k.ham.at]);
 return out;
};
test('every kitchen has three gates, six plots in the same order and four places to stand',()=>{
 a.deepEqual([...Z.IDS],['bakehouse','hightea','shoulder']);
 for(const id of Z.IDS){
  const k=Z.of(id);a.equal(k.id,id);a.ok(k.name&&k.line,id);a.equal(k.gates.length,3,id);
  a.deepEqual(plain(k.sites.map(p=>p.kind)),['wall','wall','cannon','trap','trap','trap'],id);
  a.equal(k.starts.length,4);a.equal(k.respawn.length,4);a.equal(k.cooks.length,3);
  for(const [what,[x,y]] of points(k))a.ok(x>=40&&x<=1240&&y>=120&&y<=760,id+' '+what+' is off the floor at '+[x,y]);
  for(const [i,p] of k.sites.entries())for(const q of k.sites.slice(0,i))a.ok(far(p,q)>=90,id+' plots '+i+' are on top of each other');
  for(const g of k.gates){a.ok(Math.abs(Math.hypot(...g.way)-1)<.002,id+' '+g.name);a.equal(g.rest.length,4);a.equal(g.ward.length,4)}
  for(const p of k.sites)if(p.kind==='wall')a.ok(Math.abs(Math.hypot(...p.face)-1)<.002,id+' wall');
  // The way in from every gate is towards the oven, near enough.
  for(const g of k.gates)a.ok(turn(Math.atan2(g.way[1],g.way[0])-Math.atan2(k.oven[1]-g.y,k.oven[0]-g.x))<.5,id+' '+g.name+' points away from the oven');
 }
});
test('an unknown kitchen is the Bakehouse, and only a real name counts as one',()=>{
 for(const id of [undefined,null,'','nope','toString','__proto__','constructor'])a.equal(Z.of(id).id,'bakehouse',String(id));
 for(const id of Z.IDS)a.equal(Z.has(id),true);for(const id of [undefined,null,7,'','toString','__proto__',['hightea']])a.equal(Z.has(id),false,String(id));
});
test('the Bakehouse table is the Bakehouse people already know, to the pixel',()=>{
 const k=Z.of('bakehouse');
 a.deepEqual(plain([k.oven,k.bell,k.boss]),[[206,440],[272,604],[1154,440]]);
 a.deepEqual(plain(k.sites.map(p=>[p.x,p.y])),[[510,240],[510,640],[401,440],[683,440],[817,240],[817,640]]);
 a.deepEqual(plain(k.gates.map(g=>[g.name,g.x,g.y,g.side])),[['top',1201,240,1158],['middle',1201,440,1158],['bottom',1201,640,1158]]);
 a.deepEqual(plain(k.starts),[[584,360],[742,360],[584,554],[742,554]]);a.deepEqual(plain(k.respawn),[[300,320],[300,395],[300,470],[300,545]]);
 a.deepEqual([k.burst,k.throwAt,k.born,k.stride,k.open],[271,301,111,1,0]);
 for(const key of ['trick','wind','ice','ham','chute','shelf','aside','once','floor','music','pace','dash','keysUp'])a.equal(k[key],undefined,'the Bakehouse has no '+key);
});
test('the menu cards cover nothing anybody needs, and keep clear of both thumbs',()=>{
 for(const id of NEW){
  const k=Z.of(id),q=k.shelf,box=(x,y,r)=>[-1,0,1].some(i=>Math.hypot(Math.max(0,Math.abs(x-q.x-i*q.gap)-q.w/2),Math.max(0,Math.abs(y-q.y)-q.h/2))<r);
  a.ok(q.gap>=q.w+8,id+' cards overlap');a.ok(q.y-q.h/2>=120&&q.y+q.h/2<=770,id);
  a.ok(!box(...k.oven,60),id+' oven');a.ok(!box(...k.bell,40),id+' bell');a.ok(!box(q.logs.x,q.logs.y,50),id+' logs');
  a.ok(!box(40,760,150)&&!box(1240,760,220),id+' thumbs');
  // Helpers wait beside the cards, never on one.
  for(const p of k.aside)a.ok(!box(...p,24),id+' helper at '+p);
  a.ok(far(q.logs,{x:40,y:760})>150&&far(q.logs,{x:1240,y:760})>220,id+' logs under a thumb');
 }
});
test('how far in a hen is, and the way home, follow her own gate',()=>{
 for(const id of Z.IDS){
  const k=Z.of(id);
  for(const [lane,g] of k.gates.entries()){
   const at=d=>({lane,x:g.x+g.way[0]*d,y:g.y+g.way[1]*d});a.ok(Math.abs(Z.gone(k,at(0)))<1e-9);a.ok(Math.abs(Z.gone(k,at(230))-230)<.2);
   const w=Z.back(k,at(230),at(230));a.ok(turn(w-Math.atan2(-g.way[1],-g.way[0]))<1e-6,id+' '+g.name);
  }
 }
 // The Bakehouse numbers are the old x tests written another way.
 const b=Z.of('bakehouse');a.equal(Z.gone(b,{lane:0,x:930,y:240}),b.burst);a.equal(Z.gone(b,{lane:2,x:1090,y:9}),b.born);
});
test('only bloomers and balloons are out of reach of the floor. A hopping hen is not',()=>{
 a.equal(!!Z.aloft({chute:.56}),true);a.equal(!!Z.aloft({chute:.55}),false);a.equal(!!Z.aloft({}),false);
 a.equal(!!Z.aloft({lift:200}),false,'a hop');a.equal(!!Z.aloft({foe:'balloon',lift:21}),true);a.equal(!!Z.aloft({foe:'balloon',lift:20}),false);a.equal(!!Z.aloft({foe:'egg',lift:90}),false);
});
test('a rolling hen house hurts an oven in the middle of the floor once a roll, by running into it',()=>{
 const oven={x:640,y:440},b={x:700,y:440,face:Math.PI,turns:4};
 for(const id of NEW){const k=Z.of(id),q={...b};a.ok(Z.rams(k,q,oven));a.deepEqual([Z.scorch(k,q),Z.scorch(k,q),Z.scorch(k,q)],[true,false,false],id);q.turns=6;a.equal(Z.scorch(k,q),true,'and again next time');a.equal(Z.rams(k,{...b,face:0},oven),false,id+' rolling away')}
 const k=Z.of('bakehouse'),q={...b};a.deepEqual([Z.scorch(k,q),Z.scorch(k,q),Z.scorch(k,q),Z.rams(k,{...b,face:0},oven)],[true,true,true,true],'the Bakehouse is as it was');a.equal(q.bumped,undefined);
});

// ---------- the tricks, on their own ----------
// A floor with nothing on it but what a test puts there. hit() is the watch's own order of events, without the feathers.
function floor(id,{wave=4,seed=136,staged=null}={}){
 const k=Z.of(id),said=[],sounds=[],hits=[],marks=[];
 const s={wave,phase:'attack',time:0,kitchen:id,menu:{seed},oven:{x:k.oven[0],y:k.oven[1],hp:36},sites:k.sites.map((p,i)=>({id:i,kind:p.kind,x:p.x,y:p.y,hp:0})),hens:[],boss:null,kills:0};
 const g={clock:0,horde:s,ents:[]};
 const hit=(s,b,hp,player,credit)=>{b.hp-=hp;hits.push([b.id,hp,credit?.id??null]);const t=T[k.trick];if(b.hp>0)t.popped?.(s,k,b);else{s.kills++;t.felled?.(s,k,b,player);if(b===s.boss)s.boss=null}return true};
 page.CKBossActs=staged;
 const T=page.CKKitchenTricks.make({sound:n=>sounds.push(n),spark(){},float:(x,y,t)=>said.push(t)},{hit,message:(s,t)=>marks.push(t)}),t=T[k.trick];
 let n=1;
 const hen=(x,y,type='hen',more={})=>{const b={id:n++,type,hp:{hen:1,runner:2,heavy:3}[type],r:type==='heavy'?24:16,x,y,vx:0,vy:0,stun:0,lift:0,lane:0,state:'walk',...more};s.hens.push(b);return b};
 const boss=(x,y,more={})=>s.boss={id:'peck',hp:40,r:46,x,y,vx:0,vy:0,stun:0,lift:0,lane:1,state:'walk',...more};
 const knight=(x,y,more={})=>{const e={id:g.ents.length,human:g.ents.length+1,x,y,vx:0,vy:0,r:22,hp:3,face:0,hitSet:[],dashT:0,slip:0,...more};g.ents.push(e);return e};
 // The same order as the watch: the trick, before, the feet, after.
 const run=(seconds,feet)=>{for(let i=0;i<Math.round(seconds*60);i++){g.clock+=DT;s.time+=DT;t.step(g,s,k,DT);t.before?.(s);feet?.();t.after?.(s,k,DT,g);s.hens=s.hens.filter(b=>b.hp>0)}};
 t.begin(s,k);
 const swing=(e,range=46)=>{e.hitSet=[];t.swing(s,k,e,range)};
 return {k,s,g,t,said,sounds,hits,marks,hen,boss,knight,run,swing};
}
const w=Z.of('hightea').wind,c=Z.of('hightea').chute,ice=Z.of('shoulder').ice,ham=Z.of('shoulder').ham;

test('hens come down in 3, 2.4 and 2 seconds and a boss in 3.4, 95 pixels up for each second left',()=>{
 for(const [type,t] of [['hen',3],['runner',2.4],['heavy',2]]){
  const f=floor('hightea',{wave:1}),b=f.hen(600,300,type);f.t.enter(f.s,f.k,b);a.equal(b.chute,t);a.equal(b.lift,t*95);
  f.run(t-.05);a.ok(b.chute>0&&b.lift>0);a.deepEqual([b.x,b.y],[600,300],'straight down when it is calm');f.run(.1);a.equal(b.chute,0);a.equal(b.lift,0);
  a.equal(b.stun>0,type==='heavy','only an armoured hen makes a dent');
 }
 const f=floor('hightea',{wave:1}),b=f.boss(640,215);f.t.enter(f.s,f.k,b,true);a.equal(b.chute,3.4);
 const r=f.boss(640,215,{id:'roast'});f.t.enter(f.s,f.k,r,true);a.equal(r.chute,undefined,'the Roast is too proud for bloomers');
});
test('a sword reaches her only in the last .55 seconds, and drops her flat for 1.1',()=>{
 const f=floor('hightea',{wave:1}),b=f.hen(600,300,'heavy');f.t.enter(f.s,f.k,b);
 a.equal(f.t.spares(f.s,f.k,b),true);f.run(2-.6);a.equal(f.t.spares(f.s,f.k,b),true);f.run(.06);a.equal(f.t.spares(f.s,f.k,b),false);
 b.hp-=1;f.t.popped(f.s,f.k,b);a.equal(b.chute,0);a.equal(b.stun,1.1);a.ok(b.lift>0,'still in the air for a moment');a.equal(b.flop,true);f.run(.2);a.equal(b.lift,0);
 // On the ground it is an ordinary blow.
 b.stun=0;f.t.popped(f.s,f.k,b);a.equal(b.stun,0);
});
test('there is no wind on wave 1. After that it blows at 6 seconds and every 13, for 3.2, with 1.5 seconds of warning',()=>{
 const one=floor('hightea',{wave:1});one.run(60);a.equal(one.s.wind.on,'calm');a.deepEqual(one.marks,[]);
 const f=floor('hightea',{wave:2}),log=[];let was='calm';f.run(45,()=>{if(f.s.wind.on!==was)log.push([was=f.s.wind.on,Math.round(f.s.time*10)/10])});
 a.deepEqual(log.slice(0,6),[['warn',6],['blow',7.5],['calm',10.7],['warn',19],['blow',20.5],['calm',23.7]]);a.equal(f.marks[0],'Hold on to your hats! Wind on the way.');
});
test('the wind moves bloomers 190 a second, knights 120, runners 60, hens 46, armour 18 and a charging boss 110',()=>{
 const f=floor('hightea'),W=f.s.wind,who={float:f.hen(600,300,'hen',{chute:2.9}),runner:f.hen(600,300,'runner'),hen:f.hen(600,300),heavy:f.hen(600,300,'heavy')},b=f.boss(600,300,{state:'rush'});
 Object.assign(W,{on:'blow',t:9,x:1,y:0});a.deepEqual(plain(f.t.push(f.s,f.k)),[120,0]);f.run(1);
 for(const [n,v] of [['float',190],['runner',60],['hen',46],['heavy',18]])a.ok(Math.abs(who[n].x-600-v)<1,n+' '+who[n].x);a.ok(Math.abs(b.x-710)<1);
 b.state='walk';const x=b.x;f.run(.5);a.equal(b.x,x,'a boss with its feet down does not budge');
 W.on='calm';W.t=9;a.equal(f.t.push(f.s,f.k),null);const at=who.hen.x;f.run(.5);a.equal(who.hen.x,at);
});
test('blown off the roof counts as beaten and goes to whoever turned the wind. Low hens and bosses stay',()=>{
 for(const [x,y,way] of [[90,300,[-1,0]],[1190,300,[1,0]],[600,150,[0,-1]],[600,730,[0,1]]]){
  const f=floor('hightea'),b=f.hen(x,y);f.t.enter(f.s,f.k,b);Object.assign(f.s.wind,{on:'blow',t:9,x:way[0],y:way[1],by:3});f.knight(0,0,{id:3});f.run(.4);
  a.equal(f.s.kills,1,way.join());a.equal(f.s.blown,1);a.equal(f.hits[0][2],3);a.ok(['Off to the seaside!','Mind the washing!','Wheeee!'].includes(f.said[0]));
 }
 const f=floor('hightea'),low=f.hen(80,300,'hen',{chute:.5}),b=f.boss(200,300,{chute:3.4});Object.assign(f.s.wind,{on:'blow',t:9,x:-1,y:0});f.run(3);
 a.equal(f.s.kills,0);a.equal(low.chute,0);a.ok(b.x>=185);a.equal(f.s.blown,undefined);
});
test('the wind never carries a boss off the roof, and cannot shift one that is sitting down',()=>{
 for(const [x,y] of [[1,0],[-1,0],[0,-1],[0,1]]){
  const f=floor('hightea'),b=f.boss(782,654,{id:'mother',state:'rush'});Object.assign(f.s.wind,{on:'blow',t:99,x,y});f.run(12);a.ok(b.x>=185&&b.x<=1165&&b.y>=180&&b.y<=700,[x,y,b.x,b.y].join());a.ok(Math.abs(b.x-782)+Math.abs(b.y-654)>40,'a charging one is still shoved about');
  const g=floor('hightea'),sat=g.boss(782,654,{id:'mother',state:'rush',storm:6});Object.assign(g.s.wind,{on:'blow',t:99,x,y});g.run(3.2);a.deepEqual([sat.x,sat.y],[782,654]);
 }
});
test('a hen too low to be blown away lands on the roof, not out in the air',()=>{
 for(const [x,y,way] of [[90,300,[-1,0]],[1190,300,[1,0]],[600,172,[0,-1]],[600,715,[0,1]]]){
  const f=floor('hightea'),b=f.hen(x,y,'hen',{chute:.52});Object.assign(f.s.wind,{on:'blow',t:9,x:way[0],y:way[1]});f.run(.6,()=>a.ok(!b.chute||b.x>=64&&b.x<=1216&&b.y>=151&&b.y<=738,way.join()+' '+b.x+','+b.y));
  a.equal(b.chute,0);a.equal(f.s.kills,0);
 }
});
test('a swing at the weathercock turns the wind the way you face, then it rests for 6 seconds',()=>{
 for(const [face,x,y] of [[0,1,0],[Math.PI,-1,0],[-Math.PI/2,0,-1],[Math.PI/2,0,1],[.6,1,0]]){
  const f=floor('hightea'),e=f.knight(w.cock[0]-50,w.cock[1],{face});f.swing(e);
  a.deepEqual([f.s.wind.on,f.s.wind.x,f.s.wind.y,f.s.wind.t,f.s.wind.cd,f.s.wind.by],['blow',x,y,3.2,6,e.id]);a.equal(f.s.turned,1);
  f.run(3.3);a.equal(f.s.wind.on,'calm');f.swing(e);a.equal(f.s.turned,1,'still resting');f.run(3);f.swing(e);a.equal(f.s.turned,2);
 }
 // Never for a helper, never from across the roof, and never when a hen was the point of the swing.
 const f=floor('hightea'),e=f.knight(w.cock[0]-50,w.cock[1]);f.swing({...e,human:0});f.swing({...e,x:300});const b=f.hen(e.x-100,e.y);f.swing(e);a.equal(f.s.turned,undefined);b.x=e.x-120;f.swing(e);a.equal(f.s.turned,1);
});
test('ringing up the wind on wave 1 does not start the weather off',()=>{
 const f=floor('hightea',{wave:1}),e=f.knight(w.cock[0]-50,w.cock[1]);f.swing(e);a.equal(f.s.wind.on,'blow');f.run(60);a.equal(f.s.wind.on,'calm');a.deepEqual(f.marks,[]);
});
test('a hen on ice takes her time to turn, and one that is busy, skidding or being moved is left alone',()=>{
 const f=floor('shoulder'),go=b=>()=>{b.x+=60*DT},b=f.hen(300,300);f.run(1/ice.grip,go(b));
 a.ok(b.x>300&&b.x-300<60/ice.grip*.6,'slow away: '+b.x);f.run(3,go(b));const x=b.x;f.run(.5,go(b));a.ok(Math.abs(b.x-x-30)<1,'full speed in the end');
 const stop=b.x;f.run(2);a.ok(b.x-stop>60/ice.grip*.8&&b.x-stop<60/ice.grip*1.2,'and slow to stop: '+(b.x-stop));
 for(const more of [{act:{}},{skid:{}},{loose:true},{state:'air'}]){const f=floor('shoulder'),b=f.hen(300,300,'hen',more);f.run(.5,go(b));a.ok(Math.abs(b.x-330)<1e-6,JSON.stringify(more))}
});
test('a beaten hen slides on for 1.2 seconds at 430 and takes 1 from up to three more',()=>{
 const f=floor('shoulder'),e=f.knight(200,300),b=f.hen(240,300);b.hp=0;f.t.felled(f.s,f.k,b,e);const q=f.s.sliders[0];
 a.deepEqual([q.vx,q.vy,q.life,q.left,q.n],[430,0,1.2,3,0]);const row=[290,304,318,332].map(x=>f.hen(x,300,'heavy'));f.run(1.1);
 a.deepEqual(row.map(b=>3-b.hp),[1,1,1,0],'three and no more');a.equal(f.s.slidInto,3);a.ok(f.hits.every(h=>h[2]===e.id),'yours, all of them');f.run(.2);a.equal(f.s.sliders.length,0);
 // Pies and buns do not start anybody off, and nobody floating gets skittled.
 const g=floor('shoulder'),c=g.hen(240,300);c.hp=0;g.t.felled(g.s,g.k,c,null);a.equal(g.s.sliders.length,0);
});
test('a chain of sliding hens stops after four and never holds more than ten',()=>{
 const f=floor('shoulder'),e=f.knight(200,300),b=f.hen(240,300);for(let i=0;i<14;i++)f.hen(285+i*30,300);b.hp=0;f.t.felled(f.s,f.k,b,e);
 let deep=0,most=0;f.run(4,()=>{for(const q of f.s.sliders)deep=Math.max(deep,q.n);most=Math.max(most,f.s.sliders.length)});
 a.equal(deep,ice.links-1);a.ok(f.s.slidInto<=ice.links*ice.knocks);a.ok(f.said.includes('Domino hens!'),'the third link gets a cheer');a.ok(!f.said.includes('Strike!'),'that one belongs to somebody else');
 const g=floor('shoulder'),p=g.knight(600,400);for(let i=0;i<30;i++){const b=g.hen(600+i,420);b.hp=0;g.t.felled(g.s,g.k,b,p)}a.equal(g.s.sliders.length,10);
});
test('a swing sends the ham off at 620, and it bounces off the walls and the oven',()=>{
 const f=floor('shoulder'),e=f.knight(ham.at[0]-50,ham.at[1]);f.swing(e);const h=f.s.ham;a.ok(Math.abs(Math.hypot(h.vx,h.vy)-620)<1e-6);a.equal(h.owner,e.id);a.equal(f.s.whacks,1);
 f.swing(e);a.equal(f.s.whacks,1,'one whack at a time');f.run(1);const v=Math.hypot(h.vx,h.vy);a.ok(Math.abs(v-620*Math.exp(-.55)*(h.vx<0?.85:1))<8,'drag: '+v);
 let near=1e9;f.run(12,()=>{near=Math.min(near,far(h,f.s.oven));a.ok(h.x>=74&&h.x<=1206&&h.y>=160&&h.y<=726)});a.equal(f.s.oven.hp,36);
 Object.assign(h,{x:640,y:620,vx:0,vy:-620});f.run(.3,()=>near=Math.min(near,far(h,f.s.oven)));a.ok(near>=92-1e-6,'never inside the oven: '+near);a.ok(h.vy>0,'and back it comes');a.equal(f.s.oven.hp,36,'without a scratch on it');
 // Facing the other way, or a helper, does nothing.
 const g=floor('shoulder'),p=g.knight(ham.at[0]-50,ham.at[1],{face:Math.PI});g.swing(p);g.swing({...p,face:0,human:0});a.equal(g.s.whacks,undefined);
});
test('a moving ham takes 2 from a hen and 3 from a boss, and a slow one takes nothing',()=>{
 const f=floor('shoulder'),e=f.knight(100,200),slow=f.hen(700,610,'heavy');Object.assign(f.s.ham,{x:640,vx:150,owner:e.id});f.run(.4);a.equal(slow.hp,3);
 Object.assign(f.s.ham,{x:640,vx:250});f.run(.1);a.equal(slow.hp,1);a.deepEqual(f.hits.at(-1),[slow.id,2,e.id]);a.equal(f.s.hams,1);
 const b=f.boss(300,300);Object.assign(f.s.ham,{x:230,y:300,vx:250,vy:0});f.run(.1);a.equal(b.hp,37);a.equal(b.stun,0,'not fast enough to daze it');
 const up=f.hen(900,300,'hen',{state:'air'});Object.assign(f.s.ham,{x:850,y:300,vx:500,vy:0});f.run(.2);a.equal(up.hp,1,'it goes under a hopping hen');
});
test('a fast ham dazes a boss for .8 seconds through its own rules, at most once in four',()=>{
 const asked=[],staged={plays:()=>true,daze:(b,t)=>{asked.push(t);return .45}};
 const f=floor('shoulder',{staged}),b=f.boss(300,300,{state:'tell'}),throwAt=()=>Object.assign(f.s.ham,{x:230,y:300,vx:500,vy:0});throwAt();f.run(.05);
 a.deepEqual(asked,[.8]);a.equal(b.stun,.45,'the boss says how long');a.equal(b.state,'walk');for(const t of [.95,1,1]){b.stun=0;throwAt();f.run(t);a.deepEqual(asked,[.8]);a.equal(b.hp,37)}f.run(1.2);throwAt();f.run(.05);a.deepEqual(asked,[.8,.8]);
 page.CKBossActs=null;const g=floor('shoulder'),r=g.boss(300,300,{id:'roast'});Object.assign(g.s.ham,{x:230,y:300,vx:500,vy:0});g.run(.05);a.equal(r.stun,.8);
});
test('a loose ham bowls knights over and never costs a heart. Not its owner at first, and not a dash',()=>{
 const f=floor('shoulder'),me=f.knight(700,610),you=f.knight(800,610),quick=f.knight(760,640,{dashT:9});Object.assign(f.s.ham,{x:640,vx:600,owner:me.id,at:f.s.time});f.run(.3);
 a.equal(me.vx,0);a.ok(you.vx>300);a.equal(quick.vx,0);a.deepEqual([me.hp,you.hp,quick.hp],[3,3,3]);a.equal(f.s.strung,1);a.ok(f.said.includes('Hamstrung!'));
 f.run(.3);Object.assign(me,{x:f.s.ham.x+40,y:f.s.ham.y});f.run(.05);a.ok(Math.hypot(me.vx,me.vy)>100,'half a second later it is fair game');
 const g=floor('shoulder'),e=g.knight(700,610);Object.assign(g.s.ham,{x:640,vx:210});g.run(.3);a.equal(e.vx,0,'a slow ham only nudges');
});
test('the ham goes home in the break and the wind drops',()=>{
 const f=floor('shoulder');Object.assign(f.s.ham,{x:200,y:200,vx:300,vy:300,owner:1});f.s.sliders.push({});f.s.phase='build';for(let i=0;i<180;i++)f.t.rest(f.s,f.k,DT);
 a.ok(far(f.s.ham,spot(ham.at))<1);a.deepEqual([f.s.ham.vx,f.s.ham.owner,f.s.sliders.length,f.s.tricked],[0,null,0,false]);
 const g=floor('hightea');Object.assign(g.s.wind,{on:'blow',t:2,cd:3});g.t.rest(g.s,g.k,DT);a.equal(g.s.wind.on,'calm');a.equal(g.t.push(g.s,g.k),null);
});
test('after a charge a boss slides on for up to 140, and stops at a barricade, the oven or the edge of its room',()=>{
 const slide=(x,face,set)=>{const f=floor('shoulder'),b=f.boss(x,300,{state:'rush'});set?.(f);f.run(.2,()=>{b.x+=Math.cos(face)*504*DT});b.state='walk';b.stun=1.7;const at=b.x;f.run(2);return Math.abs(b.x-at)};
 const d=slide(300,0);a.ok(d>80&&d<=140.5,'slid '+d);
 a.ok(slide(1060,0)<=20,'held inside the room');const w=slide(300,0,f=>f.s.sites.push({kind:'wall',hp:9,x:540,y:300}));a.ok(w>40&&w<80,'pulled up by a barricade after '+w);
 const f=floor('shoulder'),b=f.boss(480,440,{state:'rush'});f.run(.1,()=>{b.x+=504*DT});b.state='walk';f.run(2);a.ok(far(b,f.s.oven)>b.r+45,'not through the oven');
});
test('no trick ever takes a heart or an oven point, and nothing on the watch is anything but plain numbers',()=>{
 for(const id of NEW){
  const f=floor(id,{wave:9}),e=f.knight(600,500),p=f.knight(700,600);let n=0;
  f.run(60,()=>{if(++n%20===0&&f.s.hens.length<14){const b=f.hen(150+n*37%900,200+n*53%480,['hen','runner','heavy'][n%3]);f.t.enter?.(f.s,f.k,b)}
   for(const b of f.s.hens)if(!b.chute){b.x+=(f.s.oven.x-b.x)*.01;b.y+=(f.s.oven.y-b.y)*.01;if(far(b,f.s.oven)<90)b.hp=0}
   if(n%30===0){const h=f.s.ham||spot(w.cock);Object.assign(e,{x:h.x-40,y:h.y,face:n*.7%6});f.swing(e)}p.x+=p.vx*DT;p.vx*=.95});
  a.deepEqual([e.hp,p.hp,f.s.oven.hp],[3,3,36],id);a.deepEqual(plain(f.s),JSON.parse(JSON.stringify(f.s)));a.ok(f.s.kills>0,id+' '+f.s.kills);
  const deep=v=>{if(v&&typeof v==='object')for(const x of Object.values(v))deep(x);else a.ok(['number','string','boolean','undefined'].includes(typeof v)||v===null,typeof v);if(typeof v==='number')a.ok(Number.isFinite(v))};deep(f.s);
 }
});
test('the same seed gives the same weather, and never touches the order the hens hatch in',()=>{
 const ways=seed=>{const out=[];for(let wave=2;wave<9;wave++){const f=floor('hightea',{wave,seed});let was='calm';f.run(45,()=>{if(f.s.wind.on==='warn'&&was!=='warn')out.push([f.s.wind.x,f.s.wind.y].join());was=f.s.wind.on})}return out};
 a.deepEqual(ways(5),ways(5));a.notDeepEqual(ways(5),ways(6));a.equal(new Set(ways(5)).size,4,'it blows from everywhere');
 const src=read('game/kitchen-tricks.js')+read('game/kitchens.js');a.doesNotMatch(src,/Math\.random/);a.doesNotMatch(src.replace(/\/\/.*/g,''),/s\.seed\b|s\.hatched|s\.pending/);
});

// ---------- the records ----------
const shelf=(start={})=>{const m={...start};return {m,getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v)}}};
const mark=(store,o)=>{const r=R.apply(R.read(store),{players:1,wave:4,foes:50,spice:0,...o});if(r.applied)R.write(store,r.table);return r};
test('each kitchen keeps its own best, under a key of its own that leaves the old one as it was',()=>{
 const st=shelf();mark(st,{id:'a',wave:7});const old=st.m[R.KEY];a.equal(st.m[R.MORE],undefined,'nothing new for the Bakehouse');a.equal(R.KEY,'ck-oven-records-1');a.equal(R.MORE,'ck-oven-records-2');
 mark(st,{id:'b',wave:9,kitchen:'hightea',spice:2,players:3});
 const first=JSON.parse(st.m[R.KEY]),more=JSON.parse(st.m[R.MORE]);a.deepEqual({...first,watches:1,seen:['a']},JSON.parse(old),'only the count of watches moved');
 a.deepEqual(Object.keys(more),['v','hightea','shoulder']);a.equal(more.v,1);a.deepEqual(Object.keys(more.hightea),['best','hot','extra']);a.deepEqual(more.hightea.extra[2],{wave:9,foes:50});a.equal(more.shoulder.best[0].wave,0);
 const t=R.read(st);a.equal(R.rows(t,2,'hightea')[2].wave,9);a.equal(R.rows(t,0)[0].wave,7);a.equal(R.rows(t,0,'bakehouse')[0].wave,7);a.equal(R.rows(t,0,'shoulder')[0].wave,0);a.equal(t.watches,2);
 a.deepEqual(R.rows(t,2,'every').map(r=>r.wave),[0,0,9,0]);a.deepEqual(R.rows(t,0,'every').map(r=>r.wave),[7,0,0,0]);
 // The same watch never counts twice, whichever kitchen it says it was in.
 a.equal(mark(st,{id:'b',wave:12,kitchen:'shoulder'}).applied,false);a.equal(R.rows(R.read(st),0,'shoulder')[0].wave,0);
 // A Bakehouse watch afterwards leaves the second page alone.
 const page2=st.m[R.MORE];mark(st,{id:'c',wave:8});a.equal(st.m[R.MORE],page2);
});
test('a damaged second page is read as an empty one and never spoils the first',()=>{
 for(const bad of ['','{','[]','null','7','{"hightea":{"hot":"x"}}','{"hightea":{"best":[{"wave":-3},{"wave":1e9},null,{"wave":"9"}]}}']){
  const st=shelf();mark(st,{id:'a',wave:7});st.m[R.MORE]=bad;const t=R.read(st);a.equal(R.rows(t,0)[0].wave,7,bad);for(const k of NEW)for(const h of [0,1,2])a.deepEqual(R.rows(t,h,k).map(r=>r.wave),[0,0,0,0],bad);a.equal(R.furthest(t),7);
 }
 // Something called "more" inside the first page is not ours.
 const st=shelf({[R.KEY]:JSON.stringify({v:1,more:{hightea:{best:[{wave:15,foes:1}]}}})});a.equal(R.furthest(R.read(st)),0);
});
test('The Cold Shoulder opens at wave 5 from any kitchen, heat or crew, and says so once',()=>{
 for(const how of [{},{kitchen:'hightea'},{spice:2},{players:4,kitchen:'hightea',spice:1}]){
  const st=shelf();let r=mark(st,{id:'a',wave:4,...how});a.deepEqual([r.from,r.to],[0,4]);r=mark(st,{id:'b',wave:5,...how});a.deepEqual([r.from,r.to],[4,5],JSON.stringify(how));r=mark(st,{id:'c',wave:9});a.deepEqual([r.from,r.to],[5,9]);
 }
 a.deepEqual(plain(Z.IDS.map(id=>Z.of(id).open)),[0,0,5]);
});

// An AI tester beat the wave 5 boss, left from the menu, and found the new kitchen still locked.
const held=(store,o)=>{const r=R.hold(R.read(store),{players:1,wave:4,foes:50,spice:0,...o});if(r.applied)R.write(store,r.table);return r};
test('a wave counts the moment it is held, so leaving after the boss still opens the next kitchen',()=>{
 const st=shelf();for(const wave of [1,2,3,4])held(st,{id:'w',wave,kitchen:'hightea'});a.equal(R.furthest(R.read(st)),4);
 const five=held(st,{id:'w',wave:5,kitchen:'hightea'});a.deepEqual([five.from,five.to],[4,5]);const m=menu(st.m);a.equal(m.M.opened(five),'shoulder');
 m.deal();a.equal(m.card('shoulder').getAttribute('aria-disabled'),'false');a.match(m.card('hightea').querySelector('.kitchenMark').textContent,/wave 5$/);
 a.equal(R.read(st).watches,0,'a watch still going is not a watch finished');a.equal(m.M.opened(held(st,{id:'w',wave:6,kitchen:'hightea'})),undefined,'and it is only news once');
});
test('the results still know what there was to beat when the watch began, even after a break',()=>{
 const st=shelf();mark(st,{id:'old',wave:3});for(const wave of [1,2,3,4])held(st,{id:'w',wave});
 const later=shelf(st.m);for(const wave of [5,6])held(later,{id:'w',wave});const r=mark(later,{id:'w',wave:6,foes:90});
 a.deepEqual([r.before,r.beaten,r.from,r.to],[3,true,3,6]);a.equal(menu().M.opened(r),'shoulder');const t=R.read(later);a.equal(t.run,undefined);a.equal(t.watches,2);a.deepEqual(R.rows(t,0)[0],{wave:6,foes:90});
 const next=mark(later,{id:'x',wave:5});a.deepEqual([next.before,next.beaten],[6,false]);
 // Lost on the very first wave: nothing was ever held.
 const none=mark(shelf(),{id:'n',wave:0});a.deepEqual([none.before,none.beaten],[0,false]);
 a.equal(held(later,{id:'x',wave:9}).applied,false,'a watch already on the page is never raised afterwards');
});
test('the page writes the wave down at the break, before it saves, and says which kitchen opened',()=>{
 const page=read('index.html');a.match(page,/saveBreak:g=>\{othersFirst\(\);findsUI\.held\(g\);watchHeld\(g\);return CKWatch\.remember\(g\);\}/);
 const st=shelf(),{M}=menu(),code=page.slice(page.indexOf('function watchHeld('),page.indexOf('const watchMark=')),run=new Function('localStorage','CKWatchRecords','CKKitchenMenu','CKKitchens',code+'return watchHeld;')(st,R,M,Z);
 const g=n=>({roundId:'w',ents:[{human:1},{human:0}],horde:{completed:n,kills:9,spice:1,kitchen:'hightea'}}),at=n=>{const x=g(n);run(x);return x.horde.news};
 a.equal(at(4),'');a.match(at(5),/^The Cold Shoulder is open!/);a.equal(at(6),'');a.equal(R.rows(R.read(st),1,'hightea')[0].wave,6);
 a.match(read('game/oven-watch.js'),/message\(s,s\.news\|\|/);
});

// ---------- the chooser ----------
class Node{
 constructor(tag){Object.assign(this,{tag,kids:[],attrs:{},dataset:{},listeners:{},text:'',className:'',hidden:false});const set=()=>new Set(this.className.split(' ').filter(Boolean)),put=s=>this.className=[...s].join(' ');
  this.classList={add:k=>put(set().add(k)),remove:k=>{const s=set();s.delete(k);put(s)},toggle:(k,on)=>{const s=set();on?s.add(k):s.delete(k);put(s)},contains:k=>set().has(k)}}
 get textContent(){return this.text+this.kids.map(k=>k.textContent).join('')} set textContent(v){this.text=String(v);this.kids=[]}
 append(...n){this.kids.push(...n)} before(n){this.earlier=n} setAttribute(k,v){this.attrs[k]=String(v)} getAttribute(k){return this.attrs[k]??null} addEventListener(k,f){(this.listeners[k]??=[]).push(f)} click(){for(const f of this.listeners.click||[])f({})}
 all(f){return this.kids.flatMap(k=>[...(f(k)?[k]:[]),...k.all(f)])} querySelector(q){return this.all(k=>q[0]==='.'?k.classList.contains(q.slice(1)):k.tag===q)[0]||null}
}
function menu(store={}){
 const st=shelf(store),c=load({localStorage:st,document:{createElement:t=>new Node(t)},CKWatchRecords:R},'kitchens.js','kitchen-menu.js'),home=new Node('div');
 const el=c.CKKitchenMenu.mount(home),cards=el.all(n=>n.dataset.kitchen),went=[];
 return {M:c.CKKitchenMenu,el,home,cards,st,went,deal:(o={})=>c.CKKitchenMenu.deal({spice:0,people:1,pick:id=>went.push(id),...o}),card:id=>cards.find(b=>b.dataset.kitchen===id)};
}
const won=(wave,o={})=>{const st=shelf();mark(st,{id:'w',wave,...o});return st.m};
test('a newcomer sees three kitchens, each with its name and what is odd about it, and one that is still shut',()=>{
 const m=menu(),first=m.deal();a.equal(m.home.earlier,m.el);a.equal(m.el.id,'kitchens');a.equal(m.el.hidden,true);a.equal(m.cards.length,3);
 a.deepEqual(m.cards.map(b=>b.tag),['button','button','button']);a.equal(first.dataset.kitchen,'bakehouse','the first press is the plain one');
 for(const b of m.cards){const k=Z.of(b.dataset.kitchen);a.ok(b.textContent.includes(k.name)&&b.textContent.includes(k.line),k.id)}
 a.deepEqual(m.cards.map(b=>b.getAttribute('aria-disabled')),['false','false','true']);
 a.match(m.card('shoulder').textContent,/wave 5 in any kitchen/i);
 const back=m.el.all(n=>n.attrs['data-back']!==undefined);a.equal(back.length,1,'and a way back');a.equal(back[0].tag,'button');
});
test('one press starts that kitchen and remembers it. A shut one only shakes its head',()=>{
 const m=menu();m.deal();m.card('shoulder').click();a.deepEqual(m.went,[]);a.ok(m.card('shoulder').classList.contains('stuck'));a.equal(m.M.last(),'bakehouse');
 m.card('hightea').click();a.deepEqual(m.went,['hightea']);a.equal(m.st.m['ck-oven-kitchen'],'hightea');a.equal(m.M.last(),'hightea');a.equal(m.deal().dataset.kitchen,'hightea','and it has the focus next time');
 m.M.remember(undefined);a.equal(m.M.last(),'bakehouse');
 const odd=menu({'ck-oven-kitchen':'moonbase'});a.equal(odd.deal().dataset.kitchen,'bakehouse');
 // Remembered, but the records were wiped: never put the focus on a shut door.
 const shut=menu({'ck-oven-kitchen':'shoulder'});a.equal(shut.deal().dataset.kitchen,'bakehouse');
});
test('The Cold Shoulder card opens at wave 5, and the results say so the once',()=>{
 for(const [wave,open] of [[4,false],[5,true],[12,true]]){const m=menu(won(wave,{kitchen:'hightea',spice:1}));m.deal();a.equal(m.card('shoulder').getAttribute('aria-disabled'),String(!open));m.card('shoulder').click();a.deepEqual(m.went,open?['shoulder']:[])}
 const {M}=menu(),said=(from,to,applied=true)=>M.opened({applied,from,to});a.equal(said(4,5),'shoulder');a.equal(said(0,15),'shoulder');a.equal(said(5,6),undefined);a.equal(said(3,4),undefined);a.equal(said(4,5,false),undefined);a.equal(M.opened(null),undefined);
});
test('each card shows the best for this heat and this many people',()=>{
 const store=shelf();mark(store,{id:'1',wave:6,kitchen:'hightea',spice:2});mark(store,{id:'2',wave:11,kitchen:'hightea',spice:2,players:3});const m=menu(store.m),line=id=>m.card(id).querySelector('.kitchenMark').textContent;
 m.deal({spice:2});a.match(line('hightea'),/wave 6$/);m.deal({spice:2,people:3});a.match(line('hightea'),/three: wave 11$/);m.deal({spice:0});a.equal(line('hightea'),'');a.equal(line('bakehouse'),'');
});
test('the heat can be chosen beside the kitchens, and the marks on the cards follow it',()=>{
 const store=shelf();mark(store,{id:'1',wave:6,kitchen:'hightea',spice:2,players:2});const m=menu(store.m),row=m.el.all(n=>n.dataset.k==='spice'),line=()=>m.card('hightea').querySelector('.kitchenMark').textContent;
 a.equal(row.length,1);a.deepEqual(row[0].kids.map(b=>[b.tag,b.dataset.v,b.textContent]),[['button','0','Mild'],['button','1','Hot'],['button','2','Extra hot']]);a.ok(m.el.querySelector('.heatSays'),'and it says what that means');
 m.deal({spice:0,people:2});a.equal(line(),'');m.M.heat(2);a.match(line(),/two: wave 6$/,'for the same crew');m.card('hightea').click();a.deepEqual(m.went,['hightea'],'and the same door');
 // It has to be on the page before the page wires its choices up.
 const page=read('index.html'),at=page.indexOf("CKKitchenMenu.mount($('ovenReturn'))");a.ok(at>0&&at<page.indexOf("document.querySelectorAll('.seg[data-k]').forEach(seg=>{ seg.addEventListener"));
 a.match(page,/if\(!\$\('kitchens'\)\.hidden\)CKKitchenMenu\.heat\(cfg\.spice\)/);
});
test('the chooser is laid out for a thumb: three across on a wide screen, one below another on a tall phone',()=>{
 const css=read('game/kitchen-menu.css');a.match(css,/\.kitchenRow\{[^}]*repeat\(3,minmax\(0,1fr\)\)/);a.match(css,/\.kitchenCard\{[^}]*min-height:44px/);a.match(css,/orientation:portrait\)\{[^}]*grid-template-columns:1fr/);a.match(css,/prefers-reduced-motion:reduce/);
});

// ---------- the pictures ----------
const webp=f=>{const b=fs.readFileSync(path.join(root,'game',f)),tag=b.toString('latin1',12,16);a.equal(b.toString('latin1',0,4),'RIFF',f);a.ok(b.length>4000&&b.subarray(0,64).some(Boolean)&&b.subarray(-4000).some(Boolean),f+' is blank');
 return {kb:b.length/1024,w:tag==='VP8X'?1+b.readUIntLE(24,3):b.readUInt16LE(26)&16383,h:tag==='VP8X'?1+b.readUIntLE(27,3):b.readUInt16LE(28)&16383}};
test('one sheet of twenty props and one strip of three kitchens, under 350 KB together',()=>{
 const props=webp('kitchens.webp'),cards=webp('kitchen-cards.webp');a.deepEqual([props.w,props.h],[5*320,4*320]);a.equal(cards.w%3,0);a.ok(cards.w/3/cards.h>1.5&&cards.w/3/cards.h<1.7,'three pictures the shape of the cards');a.ok(props.kb+cards.kb<350,Math.round(props.kb)+' + '+Math.round(cards.kb)+' KB');
});
test('the props are not fetched for the Bakehouse, and are fetched once for the others',()=>{
 const asked=[];const c=load({Image:class{set src(v){asked.push(v)}}},'kitchens.js','kitchen-art.js'),A=c.CKKitchenArt;a.deepEqual(asked,[]);A.load(undefined);A.load('bakehouse');a.deepEqual(asked,[]);A.load('hightea');A.load('shoulder');A.load('hightea');a.deepEqual(asked,['game/kitchens.webp']);
});
test('the weathercock and the ham stand at home from the first break, and are put away while the cards are out',()=>{
 let cards=false;const c=load({Image:class{},CKHorde:{logs:()=>cards||null}},'kitchens.js','kitchen-art.js'),A=c.CKKitchenArt;
 for(const [id,kind,at] of [['hightea','cock',w.cock],['shoulder','ham',ham.at]]){
  const g={clock:0,horde:{kitchen:id,phase:'build',wave:1,hens:[]}};cards=false;a.deepEqual(plain(A.props(g).map(p=>[p.kind,p.x,p.y])),[[kind,...at]]);cards=true;a.equal(A.props(g).length,0);
 }
 const g={clock:0,horde:{kitchen:'shoulder',phase:'attack',wave:3,hens:[],ham:{x:300,y:400,vx:0,vy:0,spin:0}}};cards=false;a.deepEqual([A.props(g)[0].x,A.props(g)[0].y],[300,400],'wherever it has got to');
});
test('the painters never change the match, with the sheet or without it, moving or still',()=>{
 const pen=new Proxy({},{get:(t,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>pen,set:()=>true});
 for(const wide of [0,1600]){
  const c=load({Image:class{naturalWidth=wide;set src(v){}},document:{createElement:()=>({getContext:()=>pen})},CKHorde:{logs:()=>null},CKArmour:{has:()=>true,draw(){}},CKFlockFx:{parcel(){}}},'kitchens.js','kitchen-art.js'),A=c.CKKitchenArt;
  for(const id of NEW){
   const f=floor(id),b=f.hen(80,300);f.t.enter?.(f.s,f.k,b);f.hen(500,400,'heavy');f.boss(640,300,{chute:id==='hightea'?2:0});const e=f.knight(600,600);f.swing({...e,x:f.k.ham?.at[0]-50||750,y:f.k.ham?.at[1]||330});
   if(f.s.wind)Object.assign(f.s.wind,{on:'blow',t:2,x:-1,y:0});
   for(let i=0;i<90;i++){f.run(DT);const was=JSON.stringify(f.g);A.cast(f.g);for(const t of [f.g.clock,0]){A.floor(pen,f.g,t);for(const p of A.props(f.g))A.prop(pen,f.g,p,t);for(const h of f.s.hens)A.silk(pen,f.g,h,20,!!t);A.over(pen,f.g,!!t);A.climb(f.g,{x:600,y:400})}
    if(i<2){A.back(pen,f.s);A.surround(pen,844,390,110,0,624,390,f.g,1);A.surround(pen,390,844,0,240,390,244,f.g,1)}a.equal(JSON.stringify(f.g),was,id)}
  }
  // The Bakehouse gets nothing at all.
  const g={clock:1,horde:{hens:[],phase:'attack'}};a.equal(A.props(g).length,0);a.equal(A.cast(g).length,0);a.equal(A.leave(g,{}),false);a.equal(A.climb(g,{x:0,y:0}),0);
 }
});

// ---------- the joined watch ----------
const joined=/CKKitchens/.test(read('game/oven-watch.js')),whole=(name,f)=>test(name,{skip:joined?false:'the watch does not know about kitchens in this copy yet'},f);
let open=null;const world=()=>(open??=require('./arena-sim.cjs').open(root)).world;
// A whole watch with nobody in it but who a test asks for. Everybody the crash landed on is still here: hens that fight back, bosses, upgrades.
function watch(id,{heat=0,wave=1,seed=136,at=[],menu=seed}={}){
 const W=world().CKWatch,H=world().CKHorde,said=[],hurt=[],g={roundId:'8c6c637a-130a-4d73-b79b-fa1cee3df19a',clock:0,grid:[],stats:{parries:0},log:[],ents:Array.from({length:4},(_,i)=>({id:i,human:at[i]?i+1:0,name:'K'+i,hitSet:[],x:0,y:0,vx:0,vy:0,r:22,hp:3,face:0,guard:1.5,stun:0,slip:0,inv:0,protect:0,dashT:0,swing:0,strikeId:0,score:0,dead:!at[i],fx:{}}))};
 const s=(W.reset(g,seed,id),g.horde);s.spice=heat;s.wave=wave;s.completed=wave-1;if(menu!==null)s.menu={seed:menu};at.forEach((p,i)=>{if(p)Object.assign(g.ents[i],{x:p[0],y:p[1]})});
 const api={alive:e=>!e.dead,angle:(p,q)=>Math.atan2(Math.sin(p-q),Math.cos(p-q)),sound(){},spark(){},pluck(){},music(){},block(){},finish(){},riposteTime:1.5,float:(x,y,t)=>said.push(t),blocks:()=>false,parry:()=>false,damage:(e,_,n)=>hurt.push([e.id,n])};
 const play=W.install(api),run=(seconds,each)=>{for(let i=0;i<Math.round(seconds*60);i++){g.clock+=DT;play.step(g,DT);if(each?.()===false)return true}return false};
 // The way the watch opens a wave itself, boss and weather and all.
 const open=()=>{s.phase='build';s.time=.001;run(DT);a.equal(s.phase,'attack')};
 return {W,H,K:Z.of(id),g,s,play,run,open,said,hurt};
}
const nobody={x:-9e3,y:-9e3};
whole('a Bakehouse watch has nothing new on it, and the others say where they are',()=>{
 const b=watch(undefined,{wave:6,heat:2});b.open();b.run(20);for(const k of ['kitchen','shelf','wind','ham','sliders','tricked','blown'])a.equal(b.s[k],undefined,k);for(const h of b.s.hens)for(const k of ['chute','fall','ix','px','hammed'])a.equal(h[k],undefined,k);
 for(const id of NEW){const f=watch(id);a.equal(f.s.kitchen,id);a.deepEqual([f.s.oven.x,f.s.oven.y],plain(f.K.oven));a.deepEqual([f.s.bell.x,f.s.bell.y],plain(f.K.bell));a.equal(f.s.sites.length,6);a.equal(f.s.doors.length,3)}
 a.equal(watch('nonsense').s.kitchen,undefined);
});
whole('left to themselves, hens from every gate find the oven, and nobody is stuck for 40 seconds',()=>{
 for(const id of Z.IDS)for(const seed of [3,136]){
  const f=watch(id,{seed,wave:6,menu:null}),reached=new Set(),near=new Map();f.open();
  f.run(150,()=>{f.s.oven.hp=36;for(const p of f.g.ents)Object.assign(p,nobody);
   for(const b of f.s.hens){const d=far(b,f.s.oven),q=near.get(b.id)||{d:1e9,t:f.s.time};if(d<q.d-4)near.set(b.id,{d,t:f.s.time});else if(d>150)a.ok(f.s.time-q.t<40,id+' hen '+b.id+' is stuck at '+[b.x|0,b.y|0]);if(d<150){reached.add(b.lane);b.hp=0}}
   return f.s.phase==='attack'&&(f.s.pending>0||f.s.hens.length>0)});
  a.deepEqual([...reached].sort(),[0,1,2],id);a.equal(f.s.pending,0);
 }
});
whole('the gate boards tell the truth in every kitchen, wind, ice and all',()=>{
 for(const id of Z.IDS)for(let seed=1;seed<=20;seed++){
  const f=watch(id,{seed:seed*7919,heat:seed%3,wave:2+seed%8===5?6:2+seed%8}),rows=f.H.forecast(f.s),want=rows.map(r=>[r.hen,r.runner,r.heavy].join()),out=[0,1,2].map(()=>({hen:0,runner:0,heavy:0})),met=new Set();
  f.open();f.run(140,()=>{f.s.oven.hp=36;for(const b of f.s.hens){if(!met.has(b.id)){met.add(b.id);out[b.lane][b.type]++}if(far(b,f.s.oven)<240)b.hp=0}if(f.s.boss)f.s.boss.hp=0,f.s.boss=null;return f.s.phase==='attack'&&(f.s.pending>0||f.s.hens.length>0)});
  a.deepEqual(out.map(r=>[r.hen,r.runner,r.heavy].join()),plain(want),id+' seed '+seed+' wave '+f.s.wave);
 }
});
whole('hens come in at their own gate, and a boss at gate 1',()=>{
 for(const id of Z.IDS){
  const f=watch(id,{wave:6,seed:9}),seen=new Set();f.open();
  f.run(60,()=>{for(const b of f.s.hens)if(!seen.has(b.id)){seen.add(b.id);const g=f.K.gates[b.lane];a.ok(Math.abs(b.x-g.x)<=60&&Math.abs(b.y-g.y)<=30,id+' '+[b.x,b.y,b.lane]);a.ok(turn(b.face-Math.atan2(g.way[1],g.way[0]))<.6,id+' '+g.name+' faces '+b.face)}f.s.hens=[]});a.ok(seen.size>8);
  const q=watch(id,{wave:5,menu:null});q.open();a.ok(q.s.boss);a.ok(far(q.s.boss,spot(q.K.boss))<30,id);a.equal((q.s.boss.chute||0)>0,id==='hightea');
 }
});
whole('a barricade stops hens from the side it faces and lets them past from behind',()=>{
 for(const id of Z.IDS)for(const n of [0,1]){
  const f=watch(id,{wave:3}),p=f.s.sites[n],[x,y]=f.K.sites[n].face;f.open();f.s.pending=0;f.s.spawnIn=1e9;p.hp=p.max;
  const hen=side=>({id:50,type:'heavy',hp:9,max:9,speed:60,r:24,x:p.x+x*70*side,y:p.y+y*70*side,vx:0,vy:0,walk:0,face:0,cd:0,stun:0,flash:0,lane:id==='shoulder'?n:n?2:0,fx:{},state:'walk'});
  f.s.hens=[hen(1)];f.run(4,()=>{f.s.pending=1});a.ok(p.hp<p.max,id+' wall '+n+' was walked round');
  p.hp=p.max;f.s.hens=[hen(-1)];f.run(1.5);a.equal(p.hp,p.max,id+' wall '+n+' was attacked from behind');
 }
});
whole('pies, hot pies and honey leave a floating hen alone, and a cannon does not',()=>{
 const f=watch('hightea',{wave:3});f.open();f.s.pending=0;f.s.spawnIn=1e9;const pie=f.s.sites[3],gun=f.s.sites[2];pie.hp=pie.max;
 const b={id:50,type:'heavy',hp:3,max:3,speed:1,r:24,x:pie.x,y:pie.y,vx:0,vy:0,walk:0,face:0,cd:9,stun:0,flash:0,lane:1,fx:{},state:'walk',chute:2.9,lift:275};f.s.hens=[b];
 f.run(2.2);a.equal(b.hp,3);a.equal(pie.hp,pie.max);f.run(1);a.ok(b.hp<3,'she lands on it soon enough');
 const q=watch('hightea',{wave:3});q.open();q.s.pending=0;q.s.spawnIn=1e9;q.s.sites[2].hp=9;const c={...b,hp:3,x:gun.x+150,y:gun.y-60,chute:2.9,lift:275};q.s.hens=[c];q.run(1.6);a.ok(c.hp<3,'a bun goes up to meet her');
});
whole('nobody shoves a floating hen, and only she may go over the edge',()=>{
 const f=watch('hightea',{wave:3});f.open();f.s.pending=0;f.s.spawnIn=1e9;const b=(id,more)=>({id,type:'hen',hp:1,max:1,speed:0,r:16,x:300,y:300,vx:0,vy:0,walk:0,face:0,cd:9,stun:9,flash:0,lane:0,fx:{},state:'walk',...more});
 const up=b(50,{chute:2.9,lift:275,stun:0}),down=b(51);f.s.hens=[up,down];f.run(.3);a.deepEqual([up.x,down.x],[300,300]);
 const low=b(52,{x:20,y:300});f.s.hens=[low];f.run(DT);a.ok(low.x>=64);
});
whole('a sword cannot reach a hen high in her bloomers, and knocks a low one flat',()=>{
 const f=watch('hightea',{wave:3,at:[[600,300]]});f.open();f.s.pending=0;f.s.spawnIn=1e9;const b={id:50,type:'heavy',hp:3,max:3,speed:1,r:24,x:640,y:300,vx:0,vy:0,walk:0,face:0,cd:9,stun:0,flash:0,lane:1,fx:{},state:'walk',chute:2,lift:190};f.s.hens=[b];const e=f.g.ents[0];
 const cut=()=>{e.strikeId++;e.hitSet=[];e.swingKind='light';f.play.swing(f.s,e,46,-1.2,1.2,1,250)};cut();a.equal(b.hp,3);b.chute=.5;b.lift=47;cut();a.equal(b.hp,2);a.equal(b.chute,0);a.ok(b.stun>=1.05);
});
whole('shoves on ice last three times as long, and the floor is only slippery there',()=>{
 const go=id=>{const f=watch(id,{wave:3});f.open();f.s.pending=0;f.s.spawnIn=1e9;const b={id:50,type:'hen',hp:9,max:9,speed:0,r:16,x:640,y:600,vx:0,vy:0,walk:0,face:0,cd:9,stun:9,flash:0,lane:1,fx:{},state:'walk',shove:{x:-400,y:0,age:0,owner:null,bash:false}};f.s.hens=[b];let t=0;f.run(2,()=>{if(b.shove)t+=DT});return {t,d:640-b.x,slick:f.play.slick(f.s)}};
 const [flat,cold]=[go(undefined),go('shoulder')];a.ok(Math.abs(cold.t/flat.t-3)<.2,cold.t+' '+flat.t);a.ok(cold.d>flat.d*2.5);a.deepEqual([flat.slick,go('hightea').slick,cold.slick],[false,false,true]);
});
whole('the page puts a knight back beside the oven of his own kitchen',()=>{
 for(const id of Z.IDS){const f=watch(id);for(const i of [0,1,2,3]){const p=f.W.respawn(f.g,{id:i});a.deepEqual([p.x,p.y],plain(f.K.respawn[i]));a.ok(far(p,f.s.oven)<230)}}
 const page=read('index.html');a.match(page,/const p=G\.horde\?besideDishes\(e,CKWatch\.respawn\(G,e\)\)/);a.match(page,/watchGame\.push\(G\.horde,e\)/);a.match(page,/watchGame\.slick\(G\.horde\)/);
});
whole('a saved break comes back in the same kitchen, old saves are Bakehouse saves, and a strange one is refused',()=>{
 for(const id of Z.IDS){
  const f=watch(id,{wave:9,heat:1,at:[[600,500]]});Object.assign(f.s,{phase:'build',wood:12});const raw=f.W.pack(f.g),data=JSON.parse(raw);a.equal(data.kitchen,id==='bakehouse'?undefined:id);a.ok(raw.length<2048);for(const k of ['wind','ham','sliders'])a.ok(!(k in data));
  const back=f.W.unpack(raw)?.state;a.ok(back,id+' '+raw);a.equal(back.kitchen,f.s.kitchen);a.deepEqual([back.oven.x,back.oven.y,back.sites[3].x],[f.s.oven.x,f.s.oven.y,f.s.sites[3].x]);a.deepEqual(plain(back.shelf||null),plain(f.s.shelf||null));
  for(const bad of ['bakehouse','moonbase','',7,null,'toString'])a.equal(f.W.unpack(JSON.stringify({...data,kitchen:bad})),null,id+' '+bad);
 }
 // Saves written before there were kitchens, in both shapes.
 const f=watch(undefined,{wave:4,menu:null});f.s.phase='build';const now=JSON.parse(f.W.pack(f.g)),{v,picks,offer,...rest}=now;
 a.equal(f.W.unpack(JSON.stringify({v:1,...rest,books:[null,null]}))?.state.kitchen,undefined);a.ok(f.W.unpack(JSON.stringify({v:1,...rest,books:[null,null]})));
 a.ok(f.W.unpack(JSON.stringify({v:1,...rest,books:[null,null],kitchen:'shoulder'}))?.state.kitchen==='shoulder');
});
whole('Steve, Brenda, the cook, the gold hen and the honey keep to the floor in every kitchen',()=>{
 for(const id of Z.IDS){
  const k=Z.of(id),on=([x,y])=>x>=64&&x<=1216&&y>=151&&y<=738;for(const p of [...k.honey,k.pals.slice(0,2),k.pals.slice(3),...k.gold.from,...k.gold.spots])a.ok(on(p),id+' '+p);
  // Steve runs 1400 in a straight line. He is on the floor for most of it and passes close to where hens really walk.
  for(const [i,[x,y,w]] of k.steve.entries()){let n=0;const g=k.gates[i],to=g.legs[0]?spot(g.legs[0].to):spot(k.oven),far0=far(g,to),q={x:g.x+(to.x-g.x)/far0*200,y:g.y+(to.y-g.y)/far0*200};let near=1e9;for(let d=0;d<1400;d+=20){const p={x:x+Math.cos(w)*d,y:y+Math.sin(w)*d};if(on([p.x,p.y]))n++;near=Math.min(near,far(p,q))}a.ok(n>=(id==='hightea'&&i===1?29:40),id+' lane '+i+' '+n);a.ok(near<66,id+' lane '+i+' misses the hens by '+Math.round(near))}
 }
 a.doesNotMatch(read('game/pantry-powers.js'),/lanes\[(?!m\])|b\.x[<>]1\d\d\d/,'and nothing in there still thinks it is in the Bakehouse');
});
whole('a rolling hen house beside the oven does three points, not nine',()=>{
 const roll=id=>{const f=watch(id,{wave:10,heat:2,menu:null,at:[id==='bakehouse'?[80,440]:[500,440]]});f.open();f.s.hens=[];f.s.pending=0;f.s.spawnIn=1e9;const b=f.s.boss,hp=f.s.oven.hp;a.ok(b.r>0);Object.assign(b,{x:f.s.oven.x+b.r+50,y:f.s.oven.y});
  Object.assign(b,{stage:3,move:'roll',leg:0,turns:2,state:'tell',timer:.05,windFor:1,face:Math.PI,len:200,ran:0,rushed:[]});b.hp=Math.min(b.hp,b.max*.3);f.g.ents[0].inv=9;f.run(4,()=>{b.special=9;f.s.pending=0;f.s.hens=[];return b.move==='roll'});return hp-f.s.oven.hp};
 a.equal(roll('shoulder'),3);
});
whole('Bakehouse helpers stand where they stood, and the rest guard their own gates',()=>{
 for(const id of Z.IDS){const f=watch(id,{wave:2});for(let e=0;e<4;e++){const go=f.play.bot(f.g,{...f.g.ents[e],dead:false,human:0,x:f.K.starts[e][0],y:f.K.starts[e][1]});a.ok(Number.isFinite(go.mx)&&Number.isFinite(go.my),id)}}
});
test('every number that makes a kitchen harder is in the one block at the top, and the Bakehouse has none',()=>{
 const src=read('game/kitchens.js'),from=src.indexOf('const KNOBS={'),to=src.indexOf('const LIST={');a.ok(from>0&&to>from);
 const knobs=vm.runInNewContext(src.slice(from,to)+';KNOBS'),rest=src.slice(to);a.deepEqual(Object.keys(knobs),NEW);
 for(const id of NEW)for(const [k,v] of Object.entries(knobs[id]))a.equal(JSON.stringify(Z.of(id)[k]),JSON.stringify(v),id+' '+k);
 // The Bakehouse line keeps its own two. Nothing else may set one of these further down, where nobody would look for it.
 for(const k of ['pace','dash','once','wind','chute','ice','ham'])a.ok(!new RegExp('[{,\\s]'+k+':').test(rest),k+' is only in the block');
 for(const k of ['stride','burst'])a.equal(rest.split(new RegExp('[{,\\s]'+k+':')).length,2,k+' is in the block and the Bakehouse');
});
whole('the first card with the keys on it is one row under the scoreboard in The Cold Shoulder, and stays put everywhere else',()=>{
 const page=read('index.html'),from=page.indexOf('function drawKeyBar('),code=page.slice(from,page.indexOf('\n}',from)+2),me={x:640,y:300,human:1};
 const top=kitchen=>{const G={horde:{kitchen},ents:[me],clock:1},ctx=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:40}):()=>{},set:()=>true}),nil=()=>{};
  vm.runInNewContext(code+';drawKeyBar([me],"",0)',{G,ctx,me,CKKitchens:Z,NET:{},INPUT:'touch',HUD_H:560,hudS:1,hudX:0,hudY:0,offX:0,offY:0,scale:1,NUN:'',CUST:'',CREAM:'',Math,quickKeys:()=>[['A','Move'],['B','Swing']],footTip:()=>({x:640,k:1}),ownBox:e=>({left:e.x-36,right:e.x+36,top:e.y-85,bottom:e.y+28}),isMine:()=>true,clamp:(v,l,h)=>Math.min(h,Math.max(l,v)),lgrad:nil,rr:nil,hudPx:n=>n,enlarge:nil,keysLeft:()=>1});return G.helpY};
 const y=top('shoulder');a.ok(y-23>=78,'clear of the scoreboard');a.ok(y+23<=134,'clear of the price on the cannon, on a phone');
 a.ok(top('hightea')>280);a.equal(top('hightea'),top(undefined));
 a.match(page,/drawKeyBar\(mine,G\.horde\?\.kitchen&&CKKitchens\.of\(G\.horde\.kitchen\)\.keysUp\?'':hint,promptY\)/);
});
whole('the page opens the chooser before a new watch, and carries the kitchen everywhere it has to go',()=>{
 const page=read('index.html'),once=s=>a.equal(page.split(s).length-1,1,s);
 for(const s of ['game/kitchens.js','game/kitchen-tricks.js','game/kitchen-art.js','game/kitchen-menu.js','game/kitchen-menu.css'])once('"'+s+'"');
 const at=f=>page.indexOf('"game/'+f+'.js"');a.ok(at('kitchens')<at('kitchen-tricks')&&at('kitchen-tricks')<at('horde')&&at('horde')<at('oven-watch')&&at('oven-watch')<at('kitchen-art')&&at('kitchen-art')<at('kitchen-menu'),['kitchens','kitchen-tricks','horde','oven-watch','kitchen-art','kitchen-menu'].map(at).join());
 a.match(page,/const SCREENS=\['menu','kitchens',/);a.match(page,/if\(checkpoint\)warmWatch\(couch,checkpoint,from\);else pickKitchen\(couch,from\);/);a.match(page,/CKWatch\.reset\(G,[^\n]*checkpoint\?checkpoint\.state\.kitchen:watchKitchen\);/);a.match(page,/spice:s\.spice,kitchen:s\.kitchen\}/);a.match(page,/'New kitchen: '/);
});
