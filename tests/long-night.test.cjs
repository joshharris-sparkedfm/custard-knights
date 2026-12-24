'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/horde.js'),R=require('../game/watch-records.js'),root=path.resolve(__dirname,'..');
const store=new Map(),ctx={CKHorde:H,Image:class{},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}};
vm.runInNewContext(fs.readFileSync(path.join(root,'game/kitchens.js'),'utf8')+fs.readFileSync(path.join(root,'game/kitchen-tricks.js'),'utf8')+fs.readFileSync(path.join(root,'game/oven-watch.js'),'utf8'),ctx);
const W=ctx.CKWatch,ID='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
function game(seed=136){
 const g={roundId:ID,grid:[],ents:Array.from({length:4},(_,i)=>({human:i?0:1}))};
 W.reset(g,seed);return g;
}
// Play the rules without a crew: every bird is removed as it hatches.
function clear(s){
 const seen=[],w=s.wave;H.start(s);
 while(s.pending){const b=H.hatch(s);if(b)seen.push(b);s.hens=[];if(s.pending)H.tick(s,s.spawnIn||.1)}
 s.boss=null;H.tick(s,.01);assert.equal(s.completed,w);return seen;
}
function night(seed=136){
 const g=game(seed),s=g.horde;
 while(s.phase!=='won'){if(H.recipes(s).length)H.choose(s,H.recipes(s)[0].index);clear(s)}
 assert.ok(H.stay(s));return g;
}
test('the night can only be entered once, from a finished watch, with the kitchen intact',()=>{
 const g=game(),s=g.horde;assert.equal(H.stay(s),false);
 const n=night().horde;assert.equal(n.wave,16);assert.equal(n.phase,'build');assert.equal(n.completed,15);
 assert.deepEqual(Object.keys(n.picks),['3','5','6','7','8','9','10','11','12','13','14','15']);assert.equal(H.stay(n),false);
});
test('waves 1 to 15 keep their numbers and the plain rules still refuse a wave past the end of the night',()=>{
 assert.deepEqual([1,4,5,10,15].map(n=>[H.wave(n).total,H.wave(n).boss?.hp||0]),[[6,0],[12,0],[14,H.BOSSES[5].hp],[24,23],[34,H.BOSSES[15].hp]]);
 for(const n of [0,100,1.5])assert.throws(()=>H.wave(n),RangeError);
 for(let n=1;n<=15;n++)assert.equal(H.mood({night:{seed:1},wave:n}),null);
});
test('bosses come back promoted and tougher, and boss nights bring a smaller flock',()=>{
 assert.deepEqual([20,25,30,35,40,45].map(n=>H.wave(n).boss.name),
  ['Captain Peck','Siege Coop Mark II','Grandmotherclukka','Major Peck','Siege Coop Mark III','Great-Grandmotherclukka']);
 for(let n=20;n<=95;n+=5){
  assert.ok(H.wave(n).boss.hp>(H.wave(n-15).boss?.hp||0));assert.ok(H.wave(n).total<H.wave(n-1).total);
 }
 for(let n=16;n<99;n++)if(n%5&&(n+1)%5)assert.ok(H.wave(n+1).total>H.wave(n).total);
});
test('each run between bosses uses all four moods once, fixed by the seed',()=>{
 const orders=new Set();
 for(let seed=0;seed<60;seed++){
  const s={night:{seed}};
  for(let n=16;n<96;n+=5){
   const set=[0,1,2,3].map(i=>H.mood(s,n+i));assert.equal(new Set(set).size,4);orders.add(set.join());
   assert.equal(H.mood(s,n+4),null);assert.deepEqual(set,[0,1,2,3].map(i=>H.mood(s,n+i)));
  }
 }
 assert.ok(orders.size>=20);
});
test('the gate boards stay truthful in every mood, and each mood changes what turns up',()=>{
 const mix={};
 for(const seed of [3,136,546199]){
  const s=night(seed).horde;
  while(s.wave<41){
   const kind=H.mood(s),boards=H.forecast(s),before=JSON.stringify(s);H.forecast(s);assert.equal(JSON.stringify(s),before);
   if(H.recipes(s).length)H.choose(s,H.recipes(s)[0].index);
   const w=s.wave,birds=clear(s);
   for(const [lane,row] of boards.entries())for(const type of ['hen','runner','heavy'])
    assert.equal(birds.filter(b=>b.lane===lane&&b.type===type).length,row[type]||0,w+' '+kind+' '+type);
   if(kind){const m=mix[kind]??={n:0,runner:0,heavy:0,top:0,runs:0};m.n+=birds.length;m.runs++;
    for(const b of birds)if(m[b.type]!==undefined)m[b.type]++;
    m.top+=Math.max(...[0,1,2].map(l=>birds.filter(b=>b.lane===l).length))}
  }
 }
 assert.ok(mix.stampede.runner/mix.stampede.n>.38);assert.ok(mix.iron.heavy/mix.iron.n>.35);
 assert.ok(mix.feathers.heavy/mix.feathers.n<.12);assert.ok(mix.march.top/mix.march.n>.65);
});
test('the night serves three different dishes on every break without a boss, and varies from run to run',()=>{
 const offers=new Set();
 for(let seed=1;seed<40;seed++){
  const s=night(seed*7919).horde;
  while(s.wave<45){
   const row=H.recipes(s);assert.equal(row.length,s.wave%5?3:0,'wave '+s.wave);
   if(row.length){
    const ids=row.map(r=>r.id);assert.equal(new Set(ids).size,3);
    for(const id of ids)assert.ok(H.level(s,id)<H.RECIPES.find(r=>r.id===id).max,id+' is already finished');
    if(s.wave===16)offers.add(ids.join());
    assert.ok(H.choose(s,row[0].index));assert.equal(H.recipes(s).length,0);
   }
   clear(s);
  }
 }
 assert.ok(offers.size>12);
});
test('the night pays only for waves past 15',()=>{
 const s=night().horde;assert.equal(H.earnings(s),0);
 s.completed=16;assert.equal(H.earnings(s),2);s.completed=20;assert.equal(H.earnings(s),16);s.completed=27;assert.equal(H.earnings(s),36);
});
test('a night resumes exactly from its save and refuses an edited one',()=>{
 const g=night(4421),s=g.horde;
 while(s.wave<24){if(H.recipes(s).length)H.choose(s,H.recipes(s)[1]?.index??H.recipes(s)[0].index);clear(s)}
 const raw=W.pack(g),back=W.unpack(raw);assert.ok(back);
 for(const k of ['wave','seed','nextId','wood','completed'])assert.equal(back.state[k],s[k],k);
 assert.deepEqual({...back.state.picks},{...s.picks});assert.equal(back.state.night.seed,s.night.seed);
 assert.equal(back.state.oven.max,s.oven.max);assert.equal(back.state.respawn,s.respawn);
 assert.equal(H.mood(back.state),H.mood(s));assert.deepEqual(H.forecast(back.state),H.forecast(s));
 const edit=f=>{const d=JSON.parse(raw);f(d);return W.unpack(JSON.stringify(d))};
 assert.equal(edit(d=>delete d.night),null);assert.equal(edit(d=>d.wave=100),null);assert.equal(edit(d=>d.oven=s.oven.max+1),null);
 assert.equal(edit(d=>d.picks=d.picks.replace(/,[a-z]+$/,',nonsense')),null);assert.equal(edit(d=>d.picks+=',pin'),null);assert.equal(edit(d=>d.night=undefined),null);assert.equal(edit(d=>d.wave=12),null);
 assert.equal(edit(d=>d.night='x'),null);
});
test('only so many beaks fit round the oven at night',()=>{
 for(const late of [false,true]){
  const g=late?night():game(),s=g.horde,noop=()=>{};
  for(const e of g.ents)Object.assign(e,{x:900,y:200,hitSet:[]});
  const watch=W.install({alive:()=>false,angle:()=>0,sound:noop,spark:noop,float:noop,music:noop});
  H.start(s);s.boss=null;s.pending=1;s.spawnIn=60;s.oven.max=s.oven.hp=400;for(const p of s.sites)p.hp=0;
  s.hens=Array.from({length:24},(_,i)=>({x:s.oven.x+44,y:s.oven.y-20+i*2,r:16,speed:80,walk:0,id:900+i,hp:9,max:9,cd:0,lane:1,type:'hen'}));
  for(let i=0;i<300;i++)watch.step(g,1/60);
  const lost=400-s.oven.hp;if(late)assert.ok(lost>8&&lost<=19,'night '+lost);else assert.ok(lost>40,'day '+lost);
 }
});
test('records only rise, count each run once and survive damaged storage',()=>{
 let t=R.normalize(null);const run=(id,wave,foes=1,players=1)=>{const r=R.apply(t,{id,players,wave,foes,night:wave>15});t=r.table;return r};
 assert.deepEqual([run('a',9).beaten,run('a',30).applied,run('b',22).before,run('c',12).beaten],[true,false,9,false]);
 assert.equal(t.best[0].wave,22);assert.equal(t.best[1].wave,0);run('d',18,5,4);assert.equal(t.best[3].wave,18);
 for(const bad of ['{','null','{"best":[{"wave":-4},{"wave":"9"}]}','{"best":7,"seen":{}}'])
  assert.deepEqual(R.read({getItem:()=>bad}).best.map(b=>b.wave),[0,0,0,0]);
 assert.equal(R.write({setItem(){throw Error('full')}},t),false);
});
test('the page offers the night after the win is paid, and never to a guest',()=>{
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(page,/id="nightBtn"[^>]*hidden/);
 // endMatch hides the button first; paying the win then brings it back.
 const end=page.slice(page.indexOf('function endMatch('));
 assert.ok(end.indexOf('offerNight(false);')>0&&end.indexOf('offerNight(false);')<end.indexOf('grantMatch('));
 assert.match(page,/G\.rewarded=true;offerNight\(/);
 assert.match(page,/offerNight\(G\.horde\?\.phase==='won'&&!G\.horde\.night&&!NET\.role\)/);
 assert.match(page,/watch-records\.js/);assert.ok(fs.statSync(path.join(root,'game/night-recipes.webp')).size>40000);
});
