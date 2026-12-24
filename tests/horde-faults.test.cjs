'use strict';
// Faults found by playing hundreds of oven watches, one test each. Every one of these failed on the game as it was.
const {test}=require('node:test'),a=require('node:assert/strict');
const {kitchen,page}=require('./pantry-kit.cjs');
const P=page().world.CKPantry,W=page().world.CKWatch,N=page().world.CKPantryPowers.N,plain=v=>JSON.parse(JSON.stringify(v));
const built=(K,kind,n=0)=>{const p=K.s.sites.filter(p=>p.kind===kind)[n];p.hp=p.max;return p};

test('a dash begun in the break and finished after the bell never stops the game',()=>{
 for(const ids of [['ginger'],['ginger','ginger'],['ginger','ginger','slick','buns','buns'],['slick','slick','slick']])for(const late of [1,4,8]){
  const K=kitchen({ids,build:true}).at(500,440).run(.05);K.me.dashCd=0;K.hand({mx:1,dash:true});K.run(late/60);a.ok(K.me.dashT>0,'still dashing');
  K.ring();a.doesNotThrow(()=>K.run(1.5),ids+' '+late);a.equal(K.s.phase,'attack');
  // The dash is remembered from where it began, so a long one still leaves its second biscuit.
  if(ids.length===2)a.equal(K.s.larder.bait.length,1);
 }
});
test('Sherbet rush starts counting again with every wave',()=>{
 const K=kitchen({ids:['sherb']}).at(500,440).run(.1);K.s.time=30;K.me.score+=N.sherb.need-1;K.run(.1);a.ok(!(K.s.larder.k[K.me.id].fizz>0));
 K.finish();K.run(.5);K.s.picks[K.s.wave]='wood';K.ring();K.run(.1);K.me.score++;K.run(.1);a.ok(!(K.s.larder.k[K.me.id].fizz>0),'one bonk is not four in a hurry');
});
test('a barricade that is still rising when the last hen goes is up for the break, and in the save',()=>{
 for(const ids of [['rise'],['rise','rise']])for(const wait of [.05,.8,1.4]){
  const K=kitchen({ids}).at(900,640),wall=built(K,'wall');K.run(.1);wall.hp=0;K.run(wait);a.equal(wall.hp,0);
  const was=W.remember;let kept=null;W.remember=g=>{kept=JSON.parse(W.pack(g));return true};try{K.finish()}finally{W.remember=was}
  a.equal(K.s.phase,'build');a.equal(wall.hp,Math.round(wall.max*N.rise.share),ids+' '+wait);a.equal(kept.sites[K.s.sites.indexOf(wall)],wall.hp);const hp=wall.hp;K.run(3);a.equal(wall.hp,hp,'and it only rises once');
 }
 // Nothing owed, nothing given.
 const K=kitchen({ids:['rise']}).at(900,640),[one,two]=[built(K,'wall'),built(K,'wall',1)];K.run(.1);one.hp=0;K.run(2);a.ok(one.hp>0);two.hp=0;K.run(.2);K.finish();a.equal(two.hp,0);
});
test('Self-raising flour says how many barricades it raises',()=>{
 const rises=n=>{const K=kitchen({ids:Array(n).fill('rise')}).at(900,640),walls=[built(K,'wall'),built(K,'wall',1)];K.run(.1);let up=0;for(let i=0;i<6;i++){const p=walls[i%2];p.hp=p.max;K.run(.05);p.hp=0;K.run(2);if(p.hp)up++}return up};
 a.equal(rises(1),1);a.match(P.byId.rise.say[0],/^One broken barricade /);a.equal(rises(2),3);a.match(P.byId.rise.say[1],/^Three broken barricades /);
});
test('a giant cherry belongs to whoever earned it',()=>{
 for(const n of [0,1]){
  const K=kitchen({ids:['cherry'],players:2}),who=K.people[n];K.at(500,440).at(500,540,K.people[1]);K.hen(900,440,{hp:1});K.run(.1);who.score+=18;K.s.kills+=18;K.run(.1);
  const c=K.s.larder.air.find(q=>q.kind==='cherry');a.ok(c);a.equal(c.who,who.id);const was=K.people.map(e=>e.score);K.run(1.5);a.deepEqual(plain(K.people.map((e,i)=>e.score-was[i])),n?[0,1]:[1,0]);
 }
});
test('how soon you are back is the same whatever order the dishes came in, and never under a second and a half',()=>{
 const wait=ids=>kitchen({ids}).s.respawn,sum=ids=>Math.max(1.5,4.5+ids.reduce((n,id,i)=>n+({brew:-2,apron:-1,bite:1}[id]??(ids.indexOf(id)<i?-1:0)),0));
 for(const ids of [['brew'],['apron'],['bite'],['oops'],['oops','oops'],['brew','apron'],['bite','brew','apron','oops','oops'],['brew','apron','oops','oops','bite'],['oops','brew','oops','bite','apron'],['apron','oops','oops','brew']])a.equal(wait(ids),sum(ids),ids.join());
});
test('no card is dealt to a crew it cannot help',()=>{
 const s=ids=>kitchen({ids,build:true}).s,can=(ids,id)=>P.allowed(s(ids),P.byId[id]);
 a.equal(can(['brew','oops','oops'],'apron'),false);a.equal(can(['apron','oops','oops'],'brew'),true);a.equal(can(['brew'],'apron'),true);a.equal(can(['brew','apron'],'oops'),true,'the bang still gets bigger');a.equal(can(['bite','brew','oops','oops'],'apron'),true);
 // Any order of any dishes: taking what is on the table always changes something about the wait it talks about.
 for(let seed=1;seed<60;seed++){const K=kitchen({build:true,seed}),t=K.s;t.picks={};t.respawn=4.5;for(let w=2;w<16;w++){t.wave=w;t.offer=null;const ids=P.table(t),id=ids.find(x=>x==='brew'||x==='apron'||x==='oops')||ids[w%ids.length],was=t.respawn;a.ok(P.take(t,id),id);if(id==='brew'||id==='apron')a.ok(t.respawn<was,seed+' '+w+' '+id)}}
});
test('a stoked cannon with a double barrel still fires two',()=>{
 for(const fuel of [0,3]){const K=kitchen({ids:['twin']}).at(900,640),p=built(K,'cannon');K.run(.3);p.fuel=fuel;K.hen(p.x+200,p.y);K.hen(p.x+200,p.y+60);let two=null;K.run(1.2,()=>{if(!two&&K.s.shots.length)two=K.s.shots.map(q=>q.hot)});a.deepEqual(plain(two),[!!fuel,false],'fuel '+fuel)}
});
test('cards saved by a smaller crew are dealt again if a bigger one cannot use them',()=>{
 const back=(saved,now,ids)=>{const K=kitchen({players:saved,helpers:4-saved,build:true}),s=K.s;s.picks={2:'wood',3:'wood',4:'wood',5:'wood'};s.wave=6;s.completed=5;s.helpers=4-saved;s.offer={wave:6,ids};K.G.roundId='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
  const raw=W.pack(K.G);a.ok(raw);const L=kitchen({players:now,helpers:4-now,build:true}),run=W.unpack(raw);a.ok(run);W.resume(L.G,run);const t=L.G.horde;return {t,ids:plain(P.table(t)),L}};
 const ids=['crois','staff','boing'];
 a.deepEqual(back(1,1,ids).ids,ids);a.deepEqual(back(1,3,ids).ids,ids,'three people still have a helper');
 const four=back(1,4,ids);a.equal(four.ids.length,3);a.ok(!four.ids.includes('staff'));for(const id of four.ids)a.ok(P.allowed(four.t,P.byId[id]),id);
 a.deepEqual(back(1,4,['crois','peas','boing']).ids,['crois','peas','boing'],'cards that work are never swapped');
});
test('a card saved by an older copy that nobody can use any more is dealt again for the same crew',()=>{
 // Codex found this one: Spare aprons was still dealt once nobody could be back any sooner, and pressing it did nothing.
 const open=()=>kitchen({players:1,helpers:3,build:true,seed:80}),K=open(),picks=Object.fromEntries(Array.from({length:12},(_,i)=>[i+2,'wood']));Object.assign(picks,{8:'oops',9:'brew',10:'oops'});
 K.G.roundId='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
 for(const [ids,same] of [[['gas','spoon','apron'],false],[['gas','spoon','crois'],true]]){
  Object.assign(K.s,{wave:14,completed:13,helpers:3,picks,offer:{wave:14,ids}});const next=open().G,run=W.unpack(W.pack(K.G));a.ok(run);W.resume(next,run);const s=next.horde,table=plain(P.table(s));
  a.ok(!s.changedCrew);a.equal(table.length,3);for(const id of table)a.ok(P.allowed(s,P.byId[id]),id);if(same)a.deepEqual(table,ids);else a.ok(!table.includes('apron'));a.ok(P.take(s,table[0]));
 }
});
test('a run saved before the update never shows a dish this device has not opened',()=>{
 // The checker found this one: Beta 148 dealt the table without knowing what was still shut. 26 of 220 real saves had a card nobody could take.
 const open=()=>kitchen({players:1,helpers:3,build:true,seed:81}),K=open();K.G.roundId='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
 for(const [ids,shut,same] of [[['boing','gas','kettle'],['sherb','kettle','lucky'],false],[['boing','gas','crois'],['sherb','kettle','lucky'],true],[['boing','gas','kettle'],[],true]]){
  Object.assign(K.s,{wave:4,completed:3,helpers:3,picks:{2:'wood',3:'wood'},offer:{wave:4,ids}});const next=open().G,run=W.unpack(W.pack(K.G));a.ok(run);W.resume(next,run,shut);
  const s=next.horde,table=plain(P.table(s));a.equal(table.length,3);for(const id of table){a.ok(!shut.includes(id),id+' is still shut');a.ok(P.allowed(s,P.byId[id]),id);}
  a.ok(P.take(s,table[0]),'and the first card can be taken');
  if(same)a.deepEqual(table,ids,'a table that works is never swapped');
 }
 // And the page hands the list over before the save is looked at, not three lines later.
 a.match(require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8'),/CKWatch\.resume\(G,checkpoint,CKCookbook\.shut\(\)\)/);
});
test('Buttered heels says what its second level does',()=>{
 const lasts=n=>{const K=kitchen({ids:Array(n).fill('slick')}).at(500,440).run(.05);K.dash(1);const q=K.s.larder.floor.filter(q=>q.kind==='slick');return {n:q.length,r:q[0].r,max:q[0].max}},one=lasts(1),two=lasts(2);
 a.equal(two.n,one.n);a.equal(two.r,one.r);a.ok(two.max>one.max*1.4);a.doesNotMatch(P.byId.slick.say[1],/[Ll]onger slicks/);a.match(P.byId.slick.say[1],/last/);
});
