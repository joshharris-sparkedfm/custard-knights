'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/horde.js'),root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
function load(attacks=true){
 const ctx={CKHorde:H,Image:class{}};
 for(const f of [attacks&&'game/hen-attacks.js','game/kitchens.js','game/kitchen-tricks.js','game/oven-watch.js'])if(f)vm.runInNewContext(read(f),ctx);
 return ctx;
}
const page=load(),F=page.CKHenAttacks,DT=1/60,plain=v=>JSON.parse(JSON.stringify(v));
// A court with nobody in it but the people and hens a test asks for.
function court({heat=1,wave=6,seed=136,at=[[640,440]],humans=1,ctx=page,quiet=true}={}){
 const g={roundId:'8c6c637a-130a-4d73-b79b-fa1cee3df19a',clock:0,grid:[],stats:{parries:0},log:[],ents:at.map(([x,y],id)=>({id,human:id<humans?id+1:0,name:'K'+id,hitSet:[],x,y,vx:0,vy:0,r:22,hp:3,face:0,guard:1.5,stun:0,slip:0,inv:0,protect:0,dashT:0,swing:0,strikeId:0,blocking:false,blockAge:9}))};
 const cast=g.ents;g.ents=Array.from({length:4},(_,i)=>cast[i]||{id:i,hitSet:[]});const spots=cast.map(e=>[e.x,e.y]);ctx.CKWatch.reset(g,seed);g.ents=cast;
 cast.forEach((e,i)=>Object.assign(e,{x:spots[i][0],y:spots[i][1],face:0,protect:0}));
 const s=g.horde,said=[],notes=[],hurt=[];if(heat!==null)s.spice=heat;s.wave=wave;
 const turn=(p,q)=>Math.abs(Math.atan2(Math.sin(p-q),Math.cos(p-q)));
 const watch=ctx.CKWatch.install({alive:e=>!e.dead,angle:(p,q)=>Math.atan2(Math.sin(p-q),Math.cos(p-q)),sound(){},spark(){},pluck(){},music(){},block(){},finish(){},riposteTime:1.5,
  float:(x,y,t)=>said.push(t),note:(k,d)=>notes.push({k,at:g.clock,...d}),
  blocks:(e,x,y)=>e.blocking&&turn(Math.atan2(y-e.y,x-e.x),e.face)<1,parry:e=>e.blocking&&e.blockAge<.12,
  damage(e,_,n,o){if(e.dead||e.inv>0||e.dashT>.06)return;e.hp-=n;e.inv=.3;hurt.push({id:e.id,at:g.clock,...o});if(e.hp<=0)e.dead=true}});
 if(quiet){H.start(s);s.pending=1;s.spawnIn=1e9}
 const hen=(x,y,type='hen',more)=>{const hp={hen:1,runner:2,heavy:3}[type],b={id:s.nextId++,type,hp,max:hp,speed:80,r:type==='heavy'?24:16,x,y,vx:0,vy:0,walk:0,face:Math.PI,cd:.4,stun:0,flash:0,lane:1,fx:{},woke:1,...more};s.hens.push(b);return b};
 const run=(seconds,each)=>{for(let i=0;i<Math.round(seconds*60);i++){g.clock+=DT;for(const e of g.ents)for(const k of ['inv','stun','slip','dashT','swing'])e[k]=Math.max(0,e[k]-DT);watch.step(g,DT);if(each?.()===false)return i*DT}return seconds};
 const swing=(e,dmg=1)=>{e.strikeId++;e.swing=.22;e.hitSet=[];watch.swing(s,e,46,e.face-1.2,e.face+1.2,dmg,250)};
 return {g,s,watch,hen,run,swing,said,notes,hurt,you:g.ents[0],of:k=>notes.filter(n=>n.k===k)};
}
const doing=(b,step)=>b.act?.step===step;

test('Mild never meets any of it: the same watch plays out with and without the attacks',()=>{
 for(const heat of [null,0]){
  const runs=[true,false].map(on=>{
   const t=court({heat,wave:8,at:[[640,440],[700,300],[520,560]],ctx:on?page:load(false),quiet:false});H.start(t.s);
   let n=0;t.run(24,()=>{if(++n%17===0)for(const e of t.g.ents)if(!e.dead)t.swing(e);t.you.vx=n%90<45?230:-230;t.you.x+=t.you.vx*DT;t.you.dashT=n%200<9?.1:0});
   a.equal(t.s.fury,undefined);a.ok(t.s.hens.every(b=>!b.act&&!b.eggs));a.ok(t.s.kills>4);
   return plain({s:t.s,e:t.g.ents,said:t.said,hurt:t.hurt});
  });
  a.deepEqual(runs[0],runs[1]);
 }
 a.equal(H.TRICKS[0],null);a.equal(F.HEAT[0],null);
});
test('Hot gives each attack a wave of its own first, Extra hot hurries them and does more',()=>{
 const on=(spice,wave)=>['cross','eggs','pile'].filter(k=>H.trick({spice,wave},k)).length;
 a.deepEqual([1,2,3,4,5,6,15].map(w=>on(1,w)),[0,1,1,2,2,3,3]);a.deepEqual([1,2,3].map(w=>on(2,w)),[1,2,3]);
 for(let w=1;w<=99;w++){a.equal(on(0,w),0);a.equal(on(undefined,w),0)}
 const [,h,x]=F.HEAT;a.ok(x.crew>h.crew&&x.lull<h.lull&&x.all>h.all&&x.again<h.again);
 for(const p of [h,x]){a.ok(p.puff+p.wind+.1>=1);a.ok(p.wind>=.4&&p.arc>=.9&&p.ready+p.jump>=.95);a.ok(p.hold<=2)}
});
test('the gate boards count every egg thrower that comes out, and Mild boards have not changed',()=>{
 for(const heat of [0,1,2])for(const seed of [3,136,546199])for(let wave=1;wave<=15;wave++){
  const t=court({heat,wave,seed,quiet:false}),rows=H.forecast(t.s),total=rows.map(r=>r.total),out=[0,0,0],hens=[0,0,0];
  H.start(t.s);while(t.s.pending){t.s.spawnIn=0;const b=H.hatch(t.s);t.s.hens=[];hens[b.lane]++;if(b.eggs){out[b.lane]++;a.equal(b.type,'hen')}}
  a.deepEqual(hens,total);a.deepEqual(rows.map(r=>r.throwers||0),out);
  a.equal(out.some(Boolean),H.trick(t.s,'eggs'),heat+'/'+wave);
  if(!heat)a.ok(rows.every(r=>!('throwers' in r)));
 }
});
test('a hen you only half finish turns on you, says so for about a second, then flies',()=>{
 const t=court({wave:2}),b=t.hen(700,440,'heavy');t.run(DT);t.swing(t.you);
 a.equal(b.hp,2);a.ok(doing(b,'puff'));a.equal(b.act.who,t.you.id);a.equal(t.s.message,F.LINES.cross);
 const began=t.g.clock,from=b.x;t.run(.5);a.ok(b.x>from+80,'flounces out of reach first');
 t.run(5,()=>!t.hurt.length);a.equal(t.hurt.length,1);a.equal(t.you.hp,2);a.ok(t.hurt[0].at-began>=1,'warned for '+(t.hurt[0].at-began));
});
test('a clean finish does not make that hen cross, though a friend who saw it may be',()=>{
 const t=court({wave:2}),b=t.hen(700,440,'runner',{id:41});t.run(DT);t.swing(t.you,3);a.ok(b.hp<=0);a.equal(b.act,undefined);a.equal(t.of('hen-cross').length,0);
 const u=court({wave:2}),c=u.hen(700,440,'hen',{id:44}),pal=u.hen(760,400,'hen');u.run(DT);u.swing(u.you);a.equal(c.hp,0);a.equal(pal.act?.kind,'cross');
});
test('barging a hen at a run makes an enemy, walking past does not, and wave one of Hot is still peaceful',()=>{
 for(const [wave,v,cross] of [[2,235,1],[2,120,0],[1,235,0]]){const t=court({wave});t.hen(662,440);t.you.vx=v;t.run(DT*2);a.equal(t.of('hen-cross').length,cross,wave+' '+v)}
});
test('a flying peck always starts with room to see it, however close the hen was and however hard you chase it',()=>{
 let winds=0;
 for(const heat of [1,2])for(const [x,y] of [[640,440],[110,180],[1120,700],[640,175]])for(let i=0;i<8;i++)for(const chase of [0,1])for(const from of [34,122]){
  const hx=x+Math.cos(i*Math.PI/4)*from,hy=y+Math.sin(i*Math.PI/4)*from;if(from>99&&(hx<90||hx>1150||hy<170||hy>720))continue;
  const t=court({heat,wave:2,at:[[x,y]]}),b=t.hen(hx,hy,'heavy',{cd:1e9,act:{kind:'cross',step:'run',t:3,age:0,who:0,n:1,goes:1}});let was='';
  t.run(5,()=>{const e=t.you,d=Math.hypot(b.x-e.x,b.y-e.y);e.hp=3;if(chase&&d>30&&b.act){e.x+=(b.x-e.x)/d*200*DT;e.y+=(b.y-e.y)/d*200*DT}
   const k=b.act?.step||'';if(k==='wind'){if(was!=='wind'){winds++;a.ok(d>=108,'starts '+d.toFixed(0)+' away');if(b.y<e.y&&Math.abs(b.x-e.x)<40)a.ok(e.y-b.y>=145,'clear of your own crest')}else if(b.act.t>.2)a.ok(d>=80,'still '+d.toFixed(0)+' away')}
   was=k;a.ok(b.x>60&&b.x<1220&&b.y>140&&b.y<745);return !!b.act});
 }
 a.ok(winds>120,winds+' wind-ups');
});
test('the red arrow begins at the hen and ends at you',()=>{
 const t=court({wave:2}),b=t.hen(674,440,'heavy',{cd:1e9,act:{kind:'cross',step:'run',t:3,age:0,who:0,n:1,goes:1}});t.run(3,()=>b.act?.step!=='wind');
 const at=[];const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...v)=>{if(k==='translate')at.push(v)},set:(o,k,v)=>{o[k]=v;return true}});F.floor(c,t.g,1);
 a.equal(at.length,1);a.ok(Math.hypot(at[0][0]-b.x,at[0][1]-b.y)<9);a.ok(Math.hypot(at[0][0]-t.you.x,at[0][1]-t.you.y)>100);
});
test('step aside and it skids along on its beak and lies there for a free hit',()=>{
 const t=court({wave:2}),b=t.hen(700,440,'heavy');t.run(DT);t.swing(t.you);t.run(4,()=>!doing(b,'wind'));
 a.ok(doing(b,'wind'));t.run(4,()=>!(b.act.t<=.15));const aim=b.face;t.run(1,()=>{t.you.y+=235*DT;return !b.nose});
 a.equal(t.hurt.length,0);a.equal(t.you.hp,3);a.ok(b.nose);a.ok(b.stun>=.9);a.ok(Math.abs(aim)>3,'it never turned to follow');a.ok(t.said.includes('Whoops!'));
 const x=b.x;t.run(.3);a.ok(Math.abs(b.x-x)>30,'slides');
});
test('a shield stops the flying peck, a sword swats it, and a shield can cover a friend',()=>{
 for(const how of ['block','swing','cover']){
  const t=court({wave:2,at:how==='cover'?[[560,440],[640,440]]:[[640,440]],humans:2}),b=t.hen(740,440,'runner',{act:{kind:'cross',step:'wind',t:.3,age:0,who:0,n:1,goes:1}});
  const e=how==='cover'?t.g.ents[1]:t.you;if(how!=='swing'){e.blocking=true;e.blockAge=.05}
  t.run(1.2,()=>{if(how==='swing'&&doing(b,'leap')&&Math.abs(b.x-e.x)<60&&!e.swing)t.swing(e)});
  a.equal(t.hurt.length,0,how);a.equal(b.act,null);a.ok(b.stun>0||b.nose||b.hp<2,how);
 }
});
test('a crowd has to take turns: a few cross at once, one leap at a time and a breather after every hit',()=>{
 for(const heat of [1,2])for(const star of [false,true]){
  const t=court({heat,wave:2,at:[[640,440]]}),p=star?F.HEAT[heat].solo:F.HEAT[heat];t.you.score=star?500:0;t.you.hp=1e6;for(let i=0;i<14;i++)t.hen(640+Math.cos(i)*62,440+Math.sin(i)*62,'hen',{hp:3,max:3,cd:1e9});
  t.run(DT);let most=0,both=0,n=0;const starts=[];let was=new Set();
  t.run(16,()=>{for(const b of t.s.hens)b.hp=3;if(n++%45===0){t.you.face=n;t.swing(t.you)}const mad=t.s.hens.filter(b=>b.act?.kind==='cross'&&b.act.who===0);most=Math.max(most,mad.length);
   const up=mad.filter(b=>doing(b,'wind')||doing(b,'leap'));both=Math.max(both,up.length);for(const b of up)if(!was.has(b.act.n))starts.push(t.g.clock);was=new Set(up.map(b=>b.act.n));for(const b of t.s.hens)b.cd=1e9});
  a.ok(most>=Math.min(2,p.each)&&most<=p.each,most+' cross');a.equal(both,1);a.ok(starts.length>2);
  for(let i=1;i<starts.length;i++)a.ok(starts[i]-starts[i-1]>=p.wind+p.fly);
  const pecks=t.hurt.map(h=>h.at);for(let i=1;i<pecks.length;i++)a.ok(pecks[i]-pecks[i-1]>=p.rest-.02,'hits '+(pecks[i]-pecks[i-1]));
 }
});
test('whoever is doing well gets the attention, whoever keeps falling over gets a break, and Mild never looks',()=>{
 const pecks=(heat,score,falls=0,human=1)=>{const t=court({heat,wave:1,humans:human}),b=t.hen(600,440,'heavy',{cd:0});t.run(DT);if(t.s.fury)t.s.fury.falls[0]=falls;t.you.score=score;t.run(12,()=>{b.hp=3;t.you.hp=3;t.you.x=b.x+34;t.you.y=b.y;t.you.inv=0;if(b.act)b.act=null;b.calm=9});return t.hurt.length};
 a.ok(pecks(1,30)>pecks(1,30,9)*1.5&&pecks(1,30,9)===pecks(1,0),[pecks(1,30),pecks(1,30,9)]+'');for(const heat of [1,2])a.ok(F.HEAT[heat].star.each>F.HEAT[heat].each&&F.HEAT[heat].star.rest<F.HEAT[heat].rest);
 a.equal(pecks(1,900,0,0),pecks(1,0,0,0),'helpers are never the star');a.equal(pecks(0,30),pecks(0,0));
 const drawn=(heat,score)=>{const t=court({heat,wave:1,at:[[640,520]]}),b=t.hen(760,440,'hen',{cd:9});t.you.score=score;t.run(1.2);return t.you.y-b.y};
 a.ok(drawn(1,30)<drawn(1,0)-10,'they come over for a word');a.equal(drawn(0,30),drawn(0,0));
 const t=court();t.run(DT);t.you.score=30;t.you.hp=0;t.you.dead=true;t.run(1);a.equal(t.s.fury.falls[0],1,'one fall counts once');t.you.dead=false;t.you.hp=3;t.run(1);a.equal(t.s.fury.falls[0],1);
 for(const heat of [1,2])for(const who of ['star','solo'])for(const k of ['puff','wind','fly','leap','arc','ready','jump','hold','wiggle'])a.equal(F.HEAT[heat][who][k],F.HEAT[heat][k],'the warning never gets shorter: '+k);
});
test('a good player alone on Hot has armoured hens that stay and peck. Everybody else has them flounce off first',()=>{
 const cross=(heat,score,humans=1)=>{const t=court({heat,wave:2,at:[[640,440],[300,300]],humans}),b=t.hen(690,440,'heavy',{cd:1e9});t.you.score=score;t.run(DT);t.swing(t.you);a.equal(b.hp,2);return b.act?.kind==='cross'};
 a.equal(cross(1,30),false);a.equal(cross(1,0),true,'a beginner');a.equal(cross(1,30,2),true,'a pair');a.equal(cross(2,30),true,'Extra hot');
 const t=court({heat:1,wave:2}),b=t.hen(690,440,'runner',{cd:1e9});t.you.score=30;t.run(DT);t.swing(t.you);a.equal(b.act?.kind,'cross','the light ones still come flying');
});
test('Extra hot hens crunch through a barricade in two pecks. Every other flock and the Long Night take six',()=>{
 const pecks=(heat,wave)=>{
  const t=court({heat,wave,at:[[60,60]]}),site=t.s.sites.find(q=>q.kind==='wall');t.you.x=-900;site.hp=H.TYPES.wall.max;const hp=[site.hp];
  t.hen(site.x+40,site.y);t.run(24,()=>{if(site.hp!==hp.at(-1))hp.push(site.hp);return site.hp>0});a.equal(site.hp,0);
  a.ok(hp.every(Number.isInteger),'a save only takes whole numbers');a.equal(t.said.includes('Crunch!'),heat===2&&wave<16);return hp.length-1;
 };
 a.deepEqual([0,1,2].map(heat=>pecks(heat,4)),[6,6,2]);a.equal(pecks(2,16),6);const oven=[1,2].map(heat=>{const t=court({heat,wave:4,at:[[60,60]]}),o=t.s.oven,was=o.hp;t.you.x=-900;t.hen(o.x+60,o.y);t.run(4);return was-o.hp});
 a.ok(oven[0]>0);a.equal(oven[1],oven[0],'only barricades taste of biscuit');
 a.deepEqual([0,1,2].map(spice=>H.chew({spice,wave:3})),[1,1,H.SPICES[2].chew]);a.equal(H.chew({spice:2,wave:H.LAST+1}),1);
});
test('it takes more hens to be a star on Hot when you share the kitchen with fewer helpers',()=>{
 const reach=(humans,score)=>{const t=court({heat:1,wave:1,at:[[640,520],[200,200],[200,700],[210,700]],humans}),b=t.hen(760,440,'hen',{cd:9});t.you.score=score;t.run(1.2);return t.you.y-b.y<70};
 a.deepEqual([1,2,3].map(n=>reach(n,10)),[true,false,false]);a.deepEqual([1,2,3].map(n=>reach(n,13)),[true,true,false]);a.equal(reach(4,19),true);
});
test('a watch picked up again remembers how often you fell, whoever comes back to it and whichever version saved it',()=>{
 const W=page.CKWatch,at=[[640,440],[1,1],[2,2],[3,3]],save=(crew,wave=4)=>{const t=court({heat:1,wave,at,quiet:false});t.s.completed=wave-1;
  // Written out by hand, just as Beta 147 leaves it on the shelf.
  return JSON.stringify({...JSON.parse(W.pack(t.g)),crew})};
 const back=(raw,humans)=>{const t=court({heat:1,wave:4,at,humans,quiet:false}),c=W.unpack(raw);a.ok(c);W.resume(t.g,c);const s=t.g.horde;H.start(s);s.boss=null;s.pending=1;s.spawnIn=1e9;
  t.watch.step(t.g,DT);return {t,s,falls:t.g.ents.slice(0,humans).map(e=>s.fury.falls[e.id])}};
 const solo=[[1,30,0,7],[0,40,0,1],[0,40,0,2],[0,40,0,0]];
 const own=back(save(solo),1);a.deepEqual(plain(own.falls),[7]);a.equal(own.t.you.score,30);
 // The same knight, the same hen: how often does an ordinary peck come?
 const pecks=(raw,humans,score)=>{const {t,s}=back(raw,humans);const e=t.you;Object.assign(e,{x:600,y:440});if(score!=null)e.score=score;const b=t.hen(600,440,'heavy',{cd:0});s.hens=[b];
  t.run(12,()=>{b.hp=3;b.act=null;b.calm=9;e.hp=3;e.x=b.x+34;e.y=b.y;e.inv=0});return t.hurt.length};
 const clean=save([[1,30,0,0],...solo.slice(1)]);a.ok(pecks(clean,1)>pecks(save(solo),1)*1.4,'somebody who fell seven times is no star');
 // A friend joins, or one of two goes home. Scores start again, so nobody is a star after one good wave.
 const pair=[[1,60,0,2],[2,20,0,8],[0,20,0,0],[0,20,0,0]];
 a.deepEqual(plain(back(save(solo),2).falls),[7,7]);a.deepEqual(plain(back(save(pair),1).falls),[8]);a.deepEqual(plain(back(save([[1,60,0,0],...solo.slice(1)]),2).falls),[1,1]);
 a.equal(pecks(save(pair),1,12),pecks(save(solo),1),'twelve hens in, still let off lightly');
 const fresh=court();fresh.run(DT);a.equal(fresh.s.fury.falls[0],0,'a new watch owes nothing');
});
test('nobody loses a heart to these while they are spinning, sliding or just getting up',()=>{
 const t=court({wave:2});t.hen(740,440,'runner',{act:{kind:'cross',step:'wind',t:.05,age:0,who:0,n:1,goes:1}});
 t.you.slip=.6;t.run(.9);a.equal(t.hurt.length,0);a.ok(t.g.clock<1);
 const u=court({wave:4});u.run(DT);u.s.fury.eggs.push({id:9,from:1,who:0,sx:800,sy:440,x:800,y:440,z:0,t:.9,fl:1,back:null,tx:640,ty:440});u.you.slip=.3;u.run(.3);a.equal(u.hurt.length,0);a.equal(u.s.fury.yolk.length,1);
});
test('an egg thrower hangs back, wiggles, and boots one at a mark that never moves',()=>{
 const t=court({wave:4}),b=t.hen(890,440,'hen',{eggs:2});t.run(4,()=>!doing(b,'wiggle'));a.ok(doing(b,'wiggle'));a.equal(t.s.message,F.LINES.eggs);
 const began=t.g.clock;t.run(4,()=>!t.s.fury.eggs.length);const q=t.s.fury.eggs[0],mark=[q.tx,q.ty];a.ok(q);a.ok(b.x>860);
 t.run(.4);t.you.x=560;t.run(.3);a.deepEqual([q.tx,q.ty],mark);t.run(.6);a.equal(t.hurt.length,0,'stepped off the mark');a.ok(t.g.clock-began>1.9);
 a.equal(t.s.fury.yolk.length,1);t.run(5,()=>!t.hurt.length);a.equal(t.hurt.length,1,'stood on the next one');a.equal(t.you.hp,2);a.ok(t.s.fury.egged[0]>0);
});
test('out of eggs, bored or cornered, the thrower heads for the oven, so every wave ends',()=>{
 const t=court({wave:4}),b=t.hen(890,440,'hen',{eggs:2});t.run(9,()=>b.eggs>0);a.equal(b.eggs,0);const x=b.x;t.you.x=200;t.run(3);a.ok(b.x<x-60);
 const u=court({wave:4,at:[[200,170]]}),c=u.hen(890,560,'hen',{eggs:2});u.you.dead=true;u.run(F.HEAT[1].bored+3);a.ok(c.x<860);
 for(const heat of [1,2]){const v=court({heat,wave:9,quiet:false});v.you.dead=true;v.s.oven.hp=v.s.oven.max=1e6;H.start(v.s);v.run(60,()=>{for(const b of v.s.hens)if(b.x<560)b.hp=0;return v.s.phase==='attack'});a.equal(v.s.phase,'build')}
});
test('an egg thrower whose turn never comes sits back down. It never throws on top of something else',()=>{
 const how={leap:t=>{t.s.fury.rest[0]=.5},charge:t=>{t.s.boss.state='tell';t.s.boss.timer=9;t.s.boss.x=1100},roast:t=>{t.s.boss.state='air';t.s.boss.timer=9;t.s.boss.x=1100},dizzy:t=>{t.you.stun=.5}};
 for(const heat of [1,2])for(const [k,keep] of Object.entries(how)){
  const t=court({heat,wave:/charge|roast/.test(k)?10:4}),b=t.hen(890,440,'hen',{eggs:3,act:{kind:'egg',step:'wiggle',t:.2,age:0,who:0,n:1}});t.run(DT);t.s.boss&&Object.assign(t.s.boss,{x:1100,y:200,r:45,special:99});let gave=0,was=true;
  t.run(9,()=>{keep(t);if(was&&!b.act)gave++;was=!!b.act;return !t.s.fury.eggs.length});
  a.equal(t.s.fury.eggs.length,0,k+' on '+heat);a.equal(b.eggs,3);a.ok(gave>=1,'gave up waiting');
  if(t.s.boss)t.s.boss.state='walk';t.you.stun=0;b.bored=0;t.run(5,()=>!t.s.fury.eggs.length);a.equal(t.s.fury.eggs.length,1,'and throws when it is her turn');
 }
});
test('the last few throwers get bored in about three seconds and come down to you',()=>{
 for(const heat of [1,2])for(const mates of [0,2,3]){
  const t=court({heat,wave:4,at:[[300,440]]});t.s.pending=0;t.s.spawnIn=1e9;const b=t.hen(890,440,'hen',{eggs:3});for(let i=0;i<mates;i++)t.hen(600,200+i*220,'heavy',{cd:1e9,stun:99});
  const n=t.run(8,()=>b.eggs>0||!!b.act);if(mates<3)a.ok(n<4.6&&b.eggs===0,mates+' '+n);else a.ok(n>4.6);if(mates<3){const x=b.x;t.run(2);a.ok(b.x<x-100,'walks in')}
 }
});
test('when only throwers are left, the helper with that lane goes after her. The others hold their posts',()=>{
 for(const heat of [1,2]){
  const t=court({heat,wave:4,at:[[60,440],[520,200],[520,440],[520,680]]}),b=t.hen(930,680,'hen',{eggs:3,lane:2});t.s.pending=0;t.s.spawnIn=1e9;t.watch.step(t.g,DT);
  const go=e=>t.watch.bot(t.g,e).mx>.9;const early=t.g.ents.slice(1).filter(go).length;t.run(1);const off=t.g.ents.slice(1).filter(go);
  a.equal(early,0,'not straight away');a.equal(off.length,1);a.ok(b.eggs>0||b.act||b.x>800);
  const u=court({heat,wave:4,at:[[60,440],[520,200],[520,440],[520,680]]});u.hen(930,680,'hen',{eggs:3,lane:2});for(const y of [200,440,680])u.hen(1000,y,'heavy',{cd:1e9,stun:99});u.s.pending=0;u.run(1);a.equal(u.g.ents.slice(1).filter(e=>u.watch.bot(u.g,e).mx>.9).length,0,'not while there is a flock to mind');
 }
});
test('a swing at the last moment or a timed shield sends the egg back into the flock',()=>{
 for(const how of ['swing','parry','late','early']){
  const t=court({wave:4}),flock=[t.hen(800,300),t.hen(830,320),t.hen(815,345)];for(const b of flock)b.cd=1e9;t.run(DT);
  t.s.fury.eggs.push({id:9,from:1,who:0,sx:860,sy:440,x:860,y:440,z:0,t:how==='early'?.2:.78,fl:1,back:null,tx:645,ty:440});
  if(how==='swing'||how==='early')t.swing(t.you);if(how==='parry'||how==='late'){t.you.blocking=true;t.you.face=0;t.you.blockAge=how==='late'?2:-.18}
  t.run(.9,()=>{t.you.blockAge+=DT;for(const b of flock)if(b.hp>0){b.x=b.x;b.vx=0}});
  const back=how==='swing'||how==='parry';a.equal(t.of('hen-returned').length,back?1:0,how);
  a.equal(t.hurt.length,how==='early'?1:0,how);if(back){a.ok(t.s.kills>=2,how+' '+t.s.kills);a.equal(t.s.fury.yolk.length,1)}
  if(how==='late')a.ok(t.you.guard<1.5,'a slow shield pays in guard');
 }
});
test('yolk sends knights and hens sliding once each, and never twice running',()=>{
 const t=court({wave:4,at:[[560,440]]});t.run(DT);t.s.fury.yolk.push({id:5,x:640,y:440,r:46,t:5,max:5,seen:[]});
 let slips=0,was=0;t.run(3,()=>{if(t.you.slip>was)slips++;was=t.you.slip;if(!t.you.slip)t.you.vx=235*(t.you.x<680?1:-1);t.you.x+=t.you.vx*DT;t.you.dead=false;t.you.hp=3});
 a.ok(slips>=1&&slips<=2,slips+' slips');a.ok(t.you.slip<=.5);
 const u=court({wave:4,at:[[200,180]]}),b=u.hen(720,440);u.run(DT);u.s.fury.yolk.push({id:5,x:640,y:440,r:46,t:5,max:5,seen:[]});u.run(3,()=>!b.nose);a.ok(b.stun>.5);u.run(1.5);a.equal(u.of('hen-slid').length,1);
 Object.assign(b,{x:700,y:440,stun:0,skid:null});u.run(1.2);a.ok(b.x<640,'it walked straight over');a.equal(u.of('hen-slid').length,1,'the same hen does not fall for it twice');
 const still=court({wave:4});still.run(DT);still.s.fury.yolk.push({id:5,x:640,y:440,r:46,t:5,max:5,seen:[]});still.run(1);a.equal(still.you.slip,0,'standing in it is safe');
});
const pile=(heat,extra={})=>{const t=court({heat,wave:6,...extra});for(const [x,y] of [[740,400],[750,470],[735,520],[730,350]])t.hen(x,y,'hen',{cd:1e9});t.run(DT);t.s.fury.lull=0;for(const b of t.s.hens)b.cd=1e9;return t};
const on=t=>t.s.hens.filter(b=>b.act?.kind==='pile'&&doing(b,'on'));
test('two or three pile on after a clear wind-up; ignored, they slow you, cost one heart and are gone inside two seconds',()=>{
 for(const heat of [1,2]){
  const t=pile(heat);t.run(DT*2);a.equal(t.s.message,F.LINES.pile);const began=t.g.clock;t.run(2,()=>!on(t).length);
  a.equal(on(t).length,F.HEAT[heat].crew);a.ok(t.g.clock-began>=.9);a.ok(on(t).every(b=>Math.hypot(b.x-640,b.y-440)<30));
  const landed=t.g.clock;let slowest=235;t.you.vx=235;t.run(3,()=>{t.you.vx+=(235-t.you.vx)*Math.min(1,14*DT);slowest=Math.min(slowest,t.you.vx);a.equal(t.you.stun,0);a.equal(t.you.slip,0);return on(t).length>0});
  a.ok(t.g.clock-landed<=2);a.ok(slowest>90&&slowest<190,'slowed to '+slowest);a.equal(t.hurt.length,1);
  t.you.dead=false;t.you.hp=3;t.hurt.length=0;const free=t.g.clock;t.run(F.HEAT[heat].lull-3,()=>{for(const b of t.s.hens){b.x=720;b.stun=0;b.calm=0;b.cd=1e9}});a.equal(t.of('hen-pile').length,1,'never chained');a.ok(t.g.clock>free+1.9);
 }
});
test('one dash or one new swing shakes them off without a scratch, after half a second of hat, and holding an old swing does not',()=>{
 for(const how of ['dash','swing']){
  const t=pile(1);t.you.swing=1;t.run(3,()=>{t.you.swing=1;return !on(t).length});t.run(.1,()=>{t.you.swing=1});a.equal(on(t).length,2);
  if(how==='dash')t.you.dashT=.16;else{const hp=on(t).map(b=>b.hp);t.swing(t.you);a.deepEqual(t.s.hens.filter(b=>doing(b,'on')).map(b=>b.hp),hp,'your own sword misses your own hat')}
  const early=t.run(1,()=>on(t).length>0);a.ok(early>.3&&early<.5,'pressed early, remembered, off as soon as they have been seen: '+early);
  a.equal(on(t).length,0);a.equal(t.hurt.length,0);a.ok(t.said.includes('Gerroff!'));a.equal(t.s.hens.filter(b=>b.stun>.9).length,2);
 }
});
test('a friend can bonk them off your head, with a wobble and no harm done',()=>{
 const t=pile(1,{at:[[640,440],[570,440]],humans:2});t.run(3,()=>!on(t).length);const you=t.g.ents[on(t)[0].act.who],pal=t.g.ents[1-you.id],hp=you.hp;pal.x=you.x-60;pal.y=you.y;t.swing(pal);
 a.equal(on(t).length,2,'not before everybody has had a look');t.run(.6);t.swing(pal);
 a.equal(on(t).length,0);a.equal(you.hp,hp);a.ok(t.said.includes('Bonk!'));a.ok(you.vx>0);t.run(1);a.equal(you.hp,hp);
});
test('standing still or dawdling gets you a hat, for at least half a second, whatever you press',()=>{
 for(const heat of [1,2])for(const v of [0,90,-150]){
  const t=pile(heat);t.run(3,()=>{t.you.vx=v;t.you.x+=v*DT;return !on(t).length});a.ok(on(t).length>=2,heat+' at '+v);
  const from=t.g.clock;t.run(2,()=>{t.swing(t.you);t.you.dashT=.1;return on(t).length>0});a.ok(t.g.clock-from>=.5&&t.g.clock-from<.7,'on for '+(t.g.clock-from));a.equal(t.hurt.length,0);
 }
});
test('a knight wearing hens is left alone by the rest of the flock',()=>{
 const t=pile(1);t.run(3,()=>!on(t).length);for(const [x,y] of [[610,440],[640,400],[660,470]])t.hen(x,y,'heavy',{cd:0});let worn=0;
 t.run(1.2,()=>{worn++;return on(t).length>0});a.ok(worn>60);a.equal(t.hurt.length,0);t.you.dashT=.1;t.run(4,()=>!t.hurt.length);a.ok(t.hurt.length>0,'and it is business as usual afterwards');
});
test('hens on a helmet lift the name and the hearts, and nothing else does',()=>{
 for(const heat of [1,2]){const t=pile(heat);a.equal(F.crown(t.g,t.you),0);t.run(3,()=>!on(t).length);t.run(.2);const n=F.crown(t.g,t.you);a.ok(n>=28&&n<=60,n);t.swing(t.you);t.run(1);a.equal(F.crown(t.g,t.you),0)}
 a.equal(F.crown({horde:{}},{id:0}),0);a.match(read('index.html'),/headTop=e=>headBare\(e\)-\(G\?\.horde&&globalThis\.CKHenAttacks\?\.crown\(G,e\)\|\|0\)/);
});
test('helpers leave a crouching crew to it, then lend a sword',()=>{
 const t=pile(1,{at:[[640,440],[700,470]]}),e=t.g.ents[1];t.run(DT*3);const crew=t.s.hens.filter(b=>b.act?.kind==='pile');a.equal(crew.length,2);t.s.hens=crew;for(const b of crew)b.lane=1;e.atkCd=0;t.s.fury.led=0;
 for(const b of crew){e.x=b.x-30;e.y=b.y;a.equal(t.watch.bot(t.g,e).atk,false,'not while they crouch');const act=b.act;b.act=null;a.equal(t.watch.bot(t.g,e).atk,true,'an ordinary hen gets no such manners');b.act=act}
 t.run(3,()=>!on(t).length);e.x=t.you.x-40;e.y=t.you.y;t.run(.3);const near=()=>t.watch.bot(t.g,e).faceTo;const early=near();t.run(.8);a.ok(on(t).length);a.notEqual(near(),early,'looks round for you once you have had your moment');
});
const jumping=t=>t.s.hens.filter(b=>doing(b,'jump'));
test('a swing as a crew comes down on you knocks the lot of them out of the air',()=>{
 for(const heat of [1,2])for(const [left,face] of [[.25,0],[.16,0],[.16,Math.PI],[.1,1.5]]){
  const t=pile(heat),e=t.you;t.run(3,()=>!jumping(t).length);t.run(1,()=>jumping(t)[0].act.t>left);e.face=face;t.swing(e);const crew=jumping(t).map(b=>b.id);
  // The page asks again on every live frame of the same swing.
  t.run(.6,()=>{if(e.swing>0)t.watch.swing(t.s,e,46,e.face-1.2,e.face+1.2,1,250);return !on(t).length});
  a.equal(on(t).length,0,heat+' '+left);a.equal(t.of('hen-hat').length,0);a.equal(t.hurt.length,0);a.ok(t.said.includes('Swatted!'));
  for(const id of crew){const b=t.s.hens.find(b=>b.id===id);a.ok(!b||b.stun>0&&!b.act,'out of the air')}
 }
});
test('too soon, and they sail over your sword, but it is remembered and clears them once everybody has had a look',()=>{
 for(const heat of [1,2]){
  const t=pile(heat);t.run(DT*2);for(const b of t.s.hens)if(b.act){b.x=t.you.x+52;b.y=t.you.y+(b.act.slot-1)*8}t.run(3,()=>!jumping(t).length);t.run(DT*2);for(const f of [0,1.5,3,4.5]){t.you.face=f;t.swing(t.you,3)}
  t.run(1,()=>!on(t).length);a.ok(on(t).length>=2,'nobody was cut down');const wore=t.run(2,()=>on(t).length>0);
  a.ok(wore>=.5&&wore<.75,'off by themselves in '+wore);a.equal(t.hurt.length,0);a.ok(t.said.includes('Gerroff!'));
 }
 for(const who of ['already going','a helper']){ // Neither of these is anybody answering the jump.
  const t=pile(1,{at:[[640,440],[600,440]]}),e=who==='a helper'?t.g.ents[1]:t.you;t.run(3,()=>!jumping(t).length);
  if(e===t.you)t.you.swing=1;else{t.run(1,()=>jumping(t)[0].act.t>.15);const b=jumping(t)[0];e.x=b.x-30;e.y=b.y;t.swing(e,3)}
  t.run(1,()=>{if(e===t.you)t.watch.swing(t.s,e,46,-3,3,3,250);return !on(t).length});a.ok(on(t).length>=2,who);a.ok(t.run(2,()=>on(t).length>0)>1.2,who+' does not shift them');
 }
});
test('there is a limit to the hens out at once, side doors included: twelve on Extra hot, and never more than Hot',()=>{
 for(const heat of [1,2])for(const wave of [3,8,10,14,15]){
  const t=court({heat,wave,quiet:false}),s=t.s,limit=heat===2?Math.min(12,wave+9):wave+7;t.you.dead=true;H.start(s);s.oven.hp=s.oven.max=1e6;if(s.boss)s.boss.hp=s.boss.max=1e6;
  let most=0,called=0;t.run(45,()=>{most=Math.max(most,s.hens.length);called=Math.max(called,s.boss?.batch||0);for(const b of s.hens)b.hp=Math.max(b.hp,1)});
  a.equal(most,Math.min(limit,H.now(s).total),heat+'/'+wave);if(wave>=10&&wave%5===0)a.ok(called>0,'the bell rang and still nobody squeezed in');
 }
});
const aiming=(d,t,more)=>({kind:'cross',step:'wind',t,age:0,who:0,n:1,goes:1,...more});
test('rush a hen while she lines up and she loses her nerve. Walk at her and she keeps her distance',()=>{
 for(const heat of [1,2]){
  const t=court({heat,wave:2}),b=t.hen(780,440,'heavy',{cd:1e9,act:aiming(140,F.HEAT[heat].wind)});t.run(DT*2);a.ok(doing(b,'wind'));t.you.x=b.x-70;t.run(DT);
  a.ok(doing(b,'run'),'put right off');a.ok(b.act.t>=1);t.run(DT);a.equal(t.of('hen-hit').length,0);
  const late=court({heat,wave:2}),c=late.hen(780,440,'heavy',{cd:1e9,act:aiming(140,.18)});late.you.x=c.x-70;late.run(DT);a.ok(doing(c,'wind'),'too late, she has made up her mind');
  const u=court({heat,wave:2}),q=u.hen(753,440,'heavy',{cd:1e9,act:aiming(113,F.HEAT[heat].wind)}),from=q.x;u.run(.2);a.ok(doing(q,'wind'));a.ok(q.x>from+5&&q.x<from+12,'shuffles back '+(q.x-from));a.ok(q.x-u.you.x>=119);
  const far=court({heat,wave:2}),w=far.hen(800,440,'heavy',{cd:1e9,act:aiming(160,F.HEAT[heat].wind)});far.run(.2);a.equal(w.x,800,'far enough already');
 }
});
test('a hen you never give any room gives up after three hops and goes away for a bit',()=>{
 for(const heat of [1,2]){
  const t=court({heat,wave:2}),b=t.hen(690,440,'heavy',{cd:1e9,act:{kind:'cross',step:'run',t:9,age:0,who:0,n:1,goes:1}});let hops=0,was='';
  t.run(6,()=>{const k=b.act?.step||'';if(k==='hop'&&was!=='hop')hops++;was=k;t.you.x=b.x<640?b.x+60:b.x-60;t.you.y=b.y;t.you.hp=3;return !!b.act});
  a.equal(hops,3);a.equal(b.act,null);a.ok(b.calm>2);a.equal(t.of('hen-hit').length,0);
 }
});
test('the Roast lands and whatever the hens beside it were up to is off, and gravy waits for a leaping hen to come down',()=>{
 for(const heat of [1,2]){
  const t=roast(heat,5,3),s=t.s,q=s.boss;for(const e of t.g.ents)e.x=200;s.pending=1;s.spawnIn=1e9;
  const near=[aiming(0,9),{kind:'cross',step:'puff',t:9,age:0,who:0,n:2,goes:1},{kind:'egg',step:'wiggle',t:9,age:0,who:0,n:3}].map((act,i)=>t.hen(800+i*40,470,'heavy',{hp:9,max:9,cd:1e9,act}));near[2].eggs=2;
  const away=t.hen(1000,640,'heavy',{hp:9,max:9,cd:1e9,act:{kind:'cross',step:'puff',t:9,age:0,who:0,n:4,goes:1}});
  Object.assign(q,{x:840,y:440,state:'air',timer:DT*2,from:{x:840,y:440},mark:{x:840,y:440}});t.run(DT*4);a.equal(q.state,'walk');a.ok(s.gravy.length);
  for(const b of near){a.equal(b.act,null,'landed on: '+b.id);a.ok(b.stun>0);a.ok(b.calm>2)}a.ok(away.act,'out of reach of it');
 }
 const t=court({heat:1,wave:5}),s=t.s;s.boss=null;t.you.x=300;const over=t.hen(700,440,'heavy',{cd:1e9,face:Math.PI,act:{kind:'cross',step:'leap',t:.3,age:0,who:0,n:1,goes:1,met:[]}}),on=t.hen(700,480,'heavy',{cd:1e9});t.run(DT*3);a.ok(over.lift>8);
 s.gravy=[{x:640,y:460,r:140,life:9,seed:1}];t.run(DT*4);a.ok(on.greased>0,'the one on foot goes over');a.ok(!over.greased&&doing(over,'leap'),'the one in the air does not');
});
test('only a real person hitting hens settles the helpers. A helper hitting one does not',()=>{
 const t=court({heat:2,wave:6,at:[[640,440],[300,440]]}),[you,mate]=t.g.ents,b=t.hen(330,440,'heavy',{hp:99,max:99,cd:1e9}),c=t.hen(670,440,'heavy',{hp:99,max:99,cd:1e9});t.run(DT);t.s.fury.led=99;b.stun=c.stun=9;
 t.swing(mate);a.equal(b.hp,98);a.equal(t.s.fury.led,99);b.x=330;b.y=440;b.act=null;mate.atkCd=mate.swing=0;a.equal(t.watch.bot(t.g,mate).atk,false,'still after you');
 t.swing(you);a.equal(c.hp,98);a.equal(t.s.fury.led,0);a.equal(t.watch.bot(t.g,mate).atk,true,'now they fancy it');
});
test('step out from under a pile-on and they land in a heap',()=>{
 const t=pile(2);t.run(3,()=>!t.s.hens.some(b=>doing(b,'jump')));t.run(.35,()=>{t.you.x-=235*DT});t.run(.3);
 a.equal(on(t).length,0);a.equal(t.hurt.length,0);a.equal(t.s.hens.filter(b=>b.nose).length,3);
});
test('they leave you alone while a boss is charging, and the break clears the room',()=>{
 const t=court({wave:10});t.hen(740,440,'runner',{act:{kind:'cross',step:'run',t:9,age:0,who:0,n:1,goes:1}});t.s.boss.state='tell';t.s.boss.timer=9;t.s.boss.x=1100;let went=0;const look=()=>{went+=t.s.hens.some(b=>doing(b,'wind')||doing(b,'leap'))};t.run(1,look);
 a.equal(went,0);t.s.boss.state='walk';t.run(1,look);a.ok(went>0,'and it does go once the charge is over');
 const u=court({wave:4});u.run(DT);u.s.fury.eggs.push({id:9,from:1,who:0,sx:860,sy:440,x:860,y:440,z:0,t:.5,fl:1,back:null,tx:645,ty:440});u.s.fury.yolk.push({id:5,x:640,y:440,r:46,t:5,max:5,seen:[]});u.s.phase='build';u.s.time=20;
 u.run(.8);a.deepEqual(plain([u.s.fury.eggs,u.s.fury.yolk]),[[],[]]);a.equal(u.hurt.length,0);
});
test('on Extra hot a cross hen that has had its go runs for the oven; on Hot it does not',()=>{
 for(const heat of [1,2]){const t=court({heat,wave:3});t.s.fury=null;delete t.s.fury;const b=t.hen(740,440,'heavy',{act:{kind:'cross',step:'leap',t:.05,age:0,who:0,n:1,goes:1,met:[0]}});t.run(1.6);a.equal(b.act?.step==='oven',heat===2)}
 const t=court({heat:2,wave:3}),b=t.hen(t.s.oven.x+60,t.s.oven.y,'heavy');t.you.x=b.x+40;t.you.y=b.y;t.run(DT);t.swing(t.you);a.equal(b.act,undefined,'beak in the oven, too busy');
});
test('helpers see most of it coming: off the mark, shield up, and a swing at hens on a head',()=>{
 let ducked=0,stepped=0;for(let id=1;id<=6;id++){
  const t=court({wave:4,at:[[200,200],[640,470]]}),e=t.g.ents[1];e.id=id;t.run(DT);
  t.hen(740,470,'runner',{act:{kind:'cross',step:'wind',t:.1,age:0,who:id,n:1,goes:1}});const m=t.watch.bot(t.g,e);ducked+=!!m.block;if(m.block)a.ok(Math.abs(m.faceTo)<.1);
  t.s.hens=[];t.s.fury.eggs=[{id:3,from:1,who:id,t:.6,fl:1,back:null,tx:630,ty:470,x:0,y:0,z:0}];const w=t.watch.bot(t.g,e);stepped+=w.mx===1&&w.my===0;
 }
 a.equal(ducked,4);a.equal(stepped,4);
});
test('help comes once for each attack and nothing talks over it',()=>{
 const t=court({wave:2}),b=t.hen(700,440,'heavy'),c=t.hen(700,460,'heavy');t.run(DT);t.swing(t.you);a.equal(t.s.message,F.LINES.cross);
 t.s.oven.hp=30;const h=t.hen(t.s.oven.x+40,t.s.oven.y,'hen',{cd:0});t.run(.3);a.ok(t.s.oven.hp<30);a.equal(t.s.message,F.LINES.cross);
 t.s.message='';t.run(3);for(const q of [b,c])q.calm=0;t.run(3);a.notEqual(t.s.message,F.LINES.cross);
 const d=t.hen(700,440,'heavy');t.s.hens=[d];t.s.fury.teach=0;t.s.message='';Object.assign(t.you,{x:640,y:440,stun:0,slip:0,hp:3,dead:false});t.swing(t.you);a.equal(d.act?.kind,'cross');a.notEqual(t.s.message,F.LINES.cross,'once is enough');
 for(const line of Object.values(F.LINES)){a.ok(line.length<58);a.doesNotMatch(line,/[\u2013\u2014]|kill/i)}
});
test('dizzy stars go round the head of a big boss, whichever way it is facing',()=>{
 const seen=[],ctx=load();ctx.CKFlockFx={dizzy:(c,x,y,r)=>seen.push([x,y,r])};ctx.CKArmour={has:()=>true,draw(){}};
 const c=new Proxy({},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}});
 ctx.document={createElement:()=>({getContext:()=>c})};
 for(const wave of [5,15]){
  const t=court({heat:2,wave,ctx}),b=Object.assign(t.s.boss,{x:700,y:440,vx:0,vy:0,r:wave>5?55:45,stun:1});
  for(let i=0;i<8;i++){
   b.face=i*Math.PI/4;seen.length=0;ctx.CKWatch.paintEnemy(c,t.g,b,()=>{});a.equal(seen.length,1);
   const x=(seen[0][0]-b.x)/b.r,y=(seen[0][1]-b.y)/b.r,front=Math.cos(b.face);
   a.ok(y<-.5&&y>-1.6,'level with the head: '+y);a.ok(Math.abs(front)<.1?Math.abs(x)<.1:x*front>.4,'over the head, not the tail: '+x);
  }
 }
 // A small hen is as she was.
 const t=court({heat:2}),b=t.hen(700,440,'heavy',{stun:1});seen.length=0;ctx.CKWatch.paintEnemy(c,t.g,b,()=>{});a.deepEqual(seen,[[700,440-24*2.5,24*.9]]);
});
test('a boss always gets the last word, and a lesson nobody had time to read comes round again',()=>{
 const flop=/Belly flop/,cross=t=>{const b=t.hen(t.you.x+34,440,'heavy',{cd:1e9});t.swing(t.you);return b};
 const calm=t=>{t.run(4,()=>{Object.assign(t.s.boss,{special:99,cd:99});if(t.s.boss.state==='walk')t.s.boss.x=1100});Object.assign(t.you,{x:500,y:440,hp:3,dead:false})};
 for(const heat of [1,2]){
  const t=roast(heat,10,3),s=t.s;s.pending=1;s.spawnIn=1e9;calm(t);
  // Half a second into the lesson the Roast squats. The lesson goes, and is not marked as learned.
  cross(t);a.equal(s.message,F.LINES.cross);t.run(.5);s.boss.special=0;t.run(DT*2);a.match(s.message,flop);a.ok(!s.fury.taught.cross);
  // Nothing about hens for as long as that line is up, or while the Roast is on its way down.
  s.hens=[];cross(t);t.hen(890,300,'hen',{eggs:3});let said='';t.run(1.5,()=>{if(Object.values(F.LINES).includes(s.message))said=s.message});a.equal(said,'');
  s.hens=[];calm(t);cross(t);a.equal(s.message,F.LINES.cross,'now there is time');t.run(1.6);
  s.boss.special=0;t.run(DT*2);a.match(s.message,flop,'the boss still cuts in');a.ok(s.fury.taught.cross,'but that one has been read');
  calm(t);s.hens=[];cross(t);t.run(DT);a.notEqual(s.message,F.LINES.cross);
 }
 // The other three talk over a lesson too.
 for(const [wave,line] of [[5,/lining up a charge/],[10,/bell/],[15,/Dodge/]]){
  const t=court({heat:2,wave,at:[[640,440]]}),s=t.s;Object.assign(s.boss,{x:900,y:440,r:45,special:99,cd:99,stun:0,state:'walk'});t.run(4);t.you.hp=3;t.you.dead=false;s.hens=[];
  cross(t);a.equal(s.message,F.LINES.cross,'wave '+wave);s.boss.special=0;t.run(DT*2);a.match(s.message,line);
 }
});
test('two lessons at once take turns, so both get read',()=>{
 const t=court({heat:1,wave:6});t.run(DT);t.s.show=0;cross(t);a.equal(t.s.message,F.LINES.cross);t.hen(890,300,'hen',{eggs:9});let began=0;
 t.run(9,()=>{if(!began&&t.s.message===F.LINES.eggs)began=t.g.clock;return !began});a.ok(began-DT>=1.3,'the first one had its time: '+began);a.deepEqual(Object.keys(t.s.fury.taught).sort(),['cross','eggs']);
 function cross(t){t.hen(t.you.x+34,440,'heavy',{cd:1e9});t.swing(t.you)}
});
test('a watch picked up again does not repeat a lesson, and a save from Beta 147 teaches each one once',()=>{
 const W=page.CKWatch,at=[[500,440],[1,1],[2,2],[3,3]],ID='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
 const lesson=t=>{t.s.hens=[];Object.assign(t.you,{x:500,y:440,hp:3,dead:false,stun:0,slip:0});t.s.message='';t.s.show=0;t.hen(534,440,'heavy',{cd:1e9});t.swing(t.you);return t.s.message===F.LINES.cross};
 const back=raw=>{const c=W.unpack(raw);a.ok(c,raw);const t=court({heat:1,wave:4,at,quiet:false});W.resume(t.g,c);t.s=t.g.horde;H.start(t.s);t.s.pending=1;t.s.spawnIn=1e9;t.hen=(x,y,type,more)=>{const b={id:t.s.nextId++,type,hp:3,max:3,speed:80,r:24,x,y,vx:0,vy:0,walk:0,face:Math.PI,cd:.4,stun:0,flash:0,lane:1,fx:{},woke:1,...more};t.s.hens.push(b);return b};
  t.swing=e=>{e.strikeId++;e.swing=.22;e.hitSet=[];t.watch.swing(t.s,e,46,e.face-1.2,e.face+1.2,1,250)};t.watch.step(t.g,DT);return t};
 const shelve=t=>{t.s.phase='build';t.s.boss=null;t.s.hens=[];t.s.completed=t.s.wave-1;return W.pack(t.g)};
 // Written by the live version: it has no hens that fight back, so there is everything to learn. Once.
 const t=court({heat:1,wave:4,at,quiet:false});t.s.completed=3;const old=W.pack(t.g);a.doesNotMatch(old,/lessons/);
 const first=back(old);a.ok(lesson(first),'new to them');first.run(1.6);first.s.show=0;a.ok(!lesson(first));
 const again=shelve(first);a.deepEqual(JSON.parse(again).lessons[0],1);a.ok(again.length<700);
 const second=back(again);a.ok(!lesson(second),'they know that one');second.s.hens=[];second.hen(890,440,'hen',{eggs:2});second.run(4,()=>second.s.message!==F.LINES.eggs);a.equal(second.s.message,F.LINES.eggs,'but not this one');
 a.deepEqual(JSON.parse(shelve(back(again))).lessons,JSON.parse(again).lessons,'and nothing is forgotten in between');
 // The ribbon tips keep their count as well.
 const s=back(again).s;a.equal(s.fury.told.cross.n,JSON.parse(again).lessons[4]);
 for(const lessons of [null,7,[9,0,0,0,0],[1,0,0,0],[1,0,0,0,'x'],{}])a.equal(W.unpack(JSON.stringify({...JSON.parse(again),lessons}))?.state.fury,undefined,'nonsense costs you the lessons, never the watch');
 for(const lessons of [null,7,{}])a.ok(W.unpack(JSON.stringify({...JSON.parse(again),lessons})));
});
test('a lesson learned half way through a wave joins the break on the shelf, so leaving mid fight does not repeat it',()=>{
 const shelf={},ctx=load();ctx.localStorage={getItem:k=>shelf[k]??null,setItem:(k,v)=>{shelf[k]=v},removeItem:k=>{delete shelf[k]}};
 const W=ctx.CKWatch,LINES=ctx.CKHenAttacks.LINES,t=court({heat:1,wave:4,at:[[640,440],[1,1],[2,2],[3,3]],ctx,quiet:false});t.s.completed=3;a.ok(W.remember(t.g));const key='ck-oven-watch-1',was=JSON.parse(shelf[key]);
 let jots=0;const watch=W.install({alive:e=>!e.dead,angle:(p,q)=>Math.atan2(Math.sin(p-q),Math.cos(p-q)),sound(){},spark(){},pluck(){},music(){},block(){},finish(){},float(){},note(){},blocks:()=>false,parry:()=>false,damage(){},saveLessons:g=>{jots++;W.jot(g)}});
 H.start(t.s);t.s.pending=1;t.s.spawnIn=1e9;watch.step(t.g,DT);t.s.show=0;t.s.message='';t.hen(676,440,'heavy',{cd:1e9});const e=t.you;Object.assign(e,{strikeId:1,swing:.22,hitSet:[]});watch.swing(t.s,e,46,-1.2,1.2,1,250);a.equal(t.s.message,LINES.cross);
 for(let i=0;i<60;i++)watch.step(t.g,DT);a.equal(jots,0,'not read yet');for(let i=0;i<60;i++)watch.step(t.g,DT);a.equal(jots,1);
 const now=JSON.parse(shelf[key]);a.equal(now.lessons[0],1);delete now.lessons;a.deepEqual(now,was,'and nothing else about the break has moved');
 // Somebody else's watch on the shelf is left alone.
 shelf[key]=JSON.stringify({...was,id:'11111111-1111-4111-8111-111111111111'});const other=shelf[key];W.jot(t.g);a.equal(shelf[key],other);delete shelf[key];W.jot(t.g);a.equal(shelf[key],undefined);
 a.match(read('index.html'),/saveLessons:CKWatch\.jot/);
});
test('the ribbon names the seat it means when more than one person is playing',()=>{
 const t=court({wave:4,at:[[640,440],[300,300]],humans:2});a.equal(F.advice(t.g),null);t.run(DT);
 t.s.fury.eggs.push({id:9,who:1,back:null,t:0,fl:9,tx:300,ty:300,x:0,y:0,z:0,sx:0,sy:0});a.equal(F.advice(t.g)[2],2);
});
test('a saved break from before the attacks still loads, and none of this is ever saved',()=>{
 const t=court({heat:2,wave:1,quiet:false,at:[[640,440],[1,1],[2,2],[3,3]]}),W=page.CKWatch;while(t.s.wave<4){H.start(t.s);while(t.s.pending){t.s.spawnIn=0;H.hatch(t.s);t.s.hens=[]}t.s.boss=null;H.tick(t.s,.01)}
 const before=W.pack(t.g);t.s.fury={serial:4,eggs:[{id:1}],yolk:[]};a.equal(W.pack(t.g),before);
 const back=W.unpack(before);a.equal(back.state.fury,undefined);a.deepEqual(plain(H.forecast(back.state)),plain(H.forecast(t.s)));
 const live=court({heat:2,wave:6});live.hen(740,440,'heavy');live.run(DT);live.swing(live.you);live.run(3);a.deepEqual(plain(live.s.fury).yolk,plain(live.s.fury.yolk));a.equal(live.s.fury.hearts.length,1);a.doesNotMatch(JSON.stringify(live.s),/null,null,null,null,null/);
});
test('asked for less movement, the pictures hold still',()=>{
 const t=court({heat:2,wave:6});const b=t.hen(740,440,'heavy',{act:{kind:'cross',step:'wind',t:.2,age:.5,who:0,n:1,goes:1}}),c=t.hen(800,440,'hen',{eggs:2,act:{kind:'egg',step:'wiggle',t:.2,age:.5,who:0,n:2}}),d=t.hen(700,400,'hen',{act:{kind:'pile',step:'ready',t:.2,age:.4,who:0,n:3,slot:0}});
 t.run(DT);t.s.fury.eggs=[{id:1,who:0,x:600,y:400,z:30,t:.4,fl:1,tx:640,ty:440,back:null}];t.s.fury.yolk=[{id:2,x:600,y:400,r:46,t:3,max:5,seen:[]}];t.s.fury.egged=[1];
 const draw=(clock,motion)=>{const out=[],mem={};const c2=new Proxy(mem,{get:(o,k)=>k in o?o[k]:(...v)=>{out.push([k,...v.map(n=>typeof n==='number'?+n.toFixed(4):typeof n)]);return {addColorStop(){}}},set:(o,k,v)=>{o[k]=v;out.push([k,typeof v==='object'?'paint':v]);return true}});
  t.g.clock=clock;F.floor(c2,t.g,motion?clock:0);for(const q of [b,c,d]){F.before(c2,t.g,q,motion);F.after(c2,t.g,q,motion)}F.air(c2,t.g,motion);return JSON.stringify(out)};
 a.equal(draw(1,false),draw(2.37,false));a.notEqual(draw(1,true),draw(2.37,true));
});
const roast=(heat,wave,seed)=>{const t=court({heat,wave,seed,quiet:false,at:[[640,440],[560,330],[560,550],[720,560]],humans:1}),s=t.s;for(let k=seed;;k++){s.menu={seed:k};if(H.guest(s,wave))break}s.completed=wave-1;s.time=.001;for(const p of s.sites)p.hp=0;t.run(DT*2);a.equal(s.boss.id,'roast');return t};
test('the Sunday Roast and attacking hens share a kitchen: gravy, flops and all three attacks, and nobody goes missing',()=>{
 const seen=new Set();let slid=0,flops=0;
 for(const heat of [1,2])for(const wave of [5,10])for(const seed of [3,700]){
  const t=roast(heat,wave,seed),s=t.s;s.oven.hp=s.oven.max=1e6;let n=0,air=false;
  t.run(26,()=>{for(const e of t.g.ents){e.hp=3;e.dead=false}if(++n%20===0)t.swing(t.you);t.you.face=n*.07;t.you.vx=Math.cos(n*.02)*200;t.you.vy=Math.sin(n*.02)*150;t.you.x+=t.you.vx*DT;t.you.y+=t.you.vy*DT;if(s.boss)s.boss.hp=s.boss.max;
   if(air&&s.boss?.state!=='air')flops++;air=s.boss?.state==='air';
   for(const b of s.hens){a.ok(Number.isFinite(b.x+b.y+b.stun),'hen '+b.id+' is still somewhere');if(b.act)seen.add(b.act.kind);if(b.greased>2.3){slid++;a.ok(!b.act,'too slippery to attack')}}
   return s.phase==='attack'});
 }
 a.ok(flops>12,flops+' flops');a.ok(slid>5,slid+' slid');a.deepEqual([...seen].sort(),['cross','egg','pile']);
});
test('hotter hens put the wind up the helpers until somebody leads. Mild and the Long Night do not',()=>{
 const swings=(heat,led,wave=6,built=[])=>{const t=court({heat,wave,at:[[200,180],[640,440]]}),e=t.g.ents[1],b=t.hen(672,440,'heavy',{cd:1e9});if(wave>15)t.s.night={seed:1};t.run(DT);for(const i of built){const p=t.s.sites[i];p.hp=p.max;p.x=p.y=-900}let n=0;
  t.run(12,()=>{b.hp=3;b.act=null;b.calm=9;b.x=672;b.y=440;b.stun=0;if(t.s.fury)t.s.fury.led=led?0:99;e.atkCd=Math.max(0,(e.atkCd||0)-DT);const m=t.watch.bot(t.g,e);if(m.atk){n++;e.atkCd=.4}});return n};
 const [mild,hot,extra]=[0,1,2].map(h=>swings(h,true)),[hot0,extra0]=[1,2].map(h=>swings(h,false));
 a.ok(mild===hot&&hot===extra,[mild,hot,extra]+'');a.ok(hot>hot0&&hot0>extra0,[hot0,extra0]+'');a.ok(extra0>0,'never quite nothing');const kit=court().s.sites.filter(p=>p.kind!=='wall').map(p=>p.id);
 a.ok(swings(2,false,6,kit.slice(0,1))>extra0);a.equal(swings(2,false,6,kit.slice(0,2)),extra,'a couple of cannons settle anybody');a.equal(swings(2,false,6,[0,1]),extra0,'a wall does not');a.equal(swings(2,false,16),swings(0,true,16));a.equal(H.SPICES[0].nerve,undefined);
});
test('wood comes first on the ribbon, and each attack tip bows out after three goes',()=>{
 const t=court({wave:6});t.run(DT);const cross=n=>{t.s.hens=[];t.hen(760,440,'heavy',{act:{kind:'cross',step:'puff',t:1,age:0,who:0,n,goes:1}});t.run(DT*2)};
 const words=()=>{const out=[];const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(v)=>{if(k==='fillText')out.push(v);return k==='measureText'?{width:9}:{addColorStop(){}}},set:(o,k,v)=>{o[k]=v;return true}});page.CKMatchRibbon=require('../game/match-ribbon.js');page.CKWatch.hud(c,t.g);return out.join('|')};
 for(let n=1;n<=3;n++){cross(n*10);a.match(words(),/Cross hen!/,'go '+n);t.run(.3);a.match(words(),/Cross hen!/)}
 cross(90);a.doesNotMatch(words(),/Cross hen!/);t.s.fury.eggs.push({id:900,who:0,back:null,t:0,fl:9,tx:300,ty:300,x:0,y:0,z:0,sx:0,sy:0});t.run(DT);a.match(words(),/Swing at the egg/,'other lessons are still to come');
 const p=t.s.sites[2];p.hp=p.max;t.s.wood=5;t.s.hens=[];Object.assign(t.you,{x:p.x+40,y:p.y});a.match(words(),/Block \+ Swing\|Stoke for 1 wood/);
 t.you.x=900;t.hen(700,440,'runner',{bundle:true,lane:1});a.match(words(),/Hit the wood runner\|Middle gate/);t.s.hens=[];t.s.kindling='dry';a.match(words(),/Dry wood ready/);
});
test('a lesson about wood is never talked over by a lesson about hens',()=>{
 const t=court({wave:2}),p=t.s.sites[2];t.s.message='Block + Swing by a defence to stoke it for 1 wood';t.s.show=1;t.hen(676,440,'heavy',{cd:1e9});t.run(DT);t.swing(t.you);t.run(.2);a.match(t.s.message,/stoke/);
 t.run(1);t.s.hens=[];t.hen(676,440,'heavy',{cd:1e9});t.swing(t.you);a.match(t.s.message,/cross/,'its turn comes later');
 p.hp=p.max;t.s.wood=5;Object.assign(t.you,{x:p.x+40,y:p.y,swingKind:'bash'});t.swing(t.you);a.equal(t.s.wood,4);a.match(t.s.message,/hot shots|sticky pies|Hot iron/,'and what the wood bought always gets through');
});
test('the menu says that hotter hens fight back',()=>{
 const lines=read('index.html').match(/const HEAT_LINES=\[(.*?)\];/)[1].split("','");a.equal(lines.length,3);
 a.doesNotMatch(lines[0],/fight/);for(const i of [1,2]){a.match(lines[i],/fight (back|dirty)/);a.ok(lines[i].length<=34,'one line on the menu');a.ok(lines[i].includes(Math.round((H.SPICES[i].pay-1)*100)+'% more coins'))}
});
test('a phone on its side says it too, beside the three heats and always for the heat you are on',()=>{
 const html=read('index.html').replaceAll('\r',''),css=read('game/great-hall.css').replaceAll('\r',''),spots=[0,1].map(()=>({kids:[],set textContent(v){this.what=v;this.kids=[]},append(n){this.kids.push(n)}}));
 const c={cfg:{},HEAT_LINES:html.match(/const HEAT_LINES=\[(.*?)\];/)[1].slice(1,-1).split("','"),document:{querySelectorAll:q=>q==='.heatSays'?spots:[],createElement:tag=>({tag})}};
 vm.runInNewContext(html.match(/^function sayHeat\(\)\{[\s\S]*?^\}/m)[0],c);
 const says=spice=>{c.cfg.spice=spice;c.sayHeat();return spots.map(q=>[q.what,...q.kids.map(k=>k.textContent)].join('|'))};
 a.deepEqual(says(1),Array(2).fill('Hens fight back|25% more coins'));a.deepEqual(says(2),Array(2).fill('Hens fight dirty|50% more coins'));a.deepEqual(says(0),Array(2).fill('A gentle flock'));
 a.equal(html.match(/<div class="heat">(<span class="heatName">Horde heat<\/span>)?<span class="heatSays"><\/span><div class="seg" data-k="spice"/g).length,2,'both places a watch starts');
 for(const fn of ['refreshQuick','renderParty']){const at=html.indexOf('\nfunction '+fn+'(');a.ok(html.slice(at,html.indexOf('\nfunction ',at+9)).includes('sayHeat()'),fn)}
 const side=css.slice(css.indexOf('@media(max-height:500px) and (orientation:landscape){\n #quickRoute .route-panel{grid-template-columns:repeat(6'));
 a.match(css,/^\.heat \.heatSays\{display:none\}/m);a.match(side.slice(0,side.indexOf('\n}')),/\.heat \.heatSays,#quickRoute \.heat \.heatSays\{display:block/);
 // With that row in, the last three choices share one, or the bottom of the screen is cut off.
 a.match(side.slice(0,side.indexOf('\n}')),/:is\(#tCustom,#tCup,details:not\(\[open\]\)\)\{grid-column:span 2\}/);
});
test('the page loads the attacks before the watch that uses them',()=>{
 const html=read('index.html');const [h,f,w]=['horde','hen-attacks','oven-watch'].map(n=>html.indexOf('<script src="game/'+n+'.js"></script>'));a.ok(h>0&&f>h&&w>f);
 a.match(html,/note:logEv/);
});
test('how to fight the Roast is still explained when a lesson about hens was up at your first blow, and its other news beats a lesson too',()=>{
 const t=roast(2,10,3),s=t.s,b=s.boss;s.pending=1;s.spawnIn=1e9;t.run(4,()=>{Object.assign(b,{special:99,cd:99});if(b.state==='walk')b.x=1100});Object.assign(t.you,{x:500,y:440,hp:3,dead:false});s.hens=[];
 const strike=()=>{Object.assign(b,{x:t.you.x+40,y:t.you.y,state:'walk',special:99,cd:99});t.swing(t.you)};
 t.hen(534,440,'heavy',{cd:1e9});t.swing(t.you);a.equal(s.message,F.LINES.cross);s.hens=[];
 strike();a.equal(s.message,F.LINES.cross,'the lesson is still being read');a.ok(!b.told,'so it has not been said yet');
 b.x=1100;t.run(3,()=>{Object.assign(b,{x:1100,special:99,cd:99})});s.show=0;Object.assign(t.you,{x:500,y:440,hp:3,dead:false});s.hens=[];strike();a.match(s.message,/^Too crispy! Dodge the flop/);a.ok(b.told);
});
