'use strict';
// Mabel's menu: what gets dealt, what it may cost, what a save holds and what the cookbook remembers.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/horde.js'),P=H.pantry,R=require('../game/watch-records.js'),{kitchen,page}=require('./pantry-kit.cjs');
const ctx={CKHorde:H,Image:class{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/kitchens.js'),'utf8')+fs.readFileSync(path.join(__dirname,'../game/kitchen-tricks.js'),'utf8')+fs.readFileSync(path.join(__dirname,'../game/oven-watch.js'),'utf8'),ctx);const W=ctx.CKWatch;
const ID='8c6c637a-130a-4d73-b79b-fa1cee3df19a',index=id=>P.byId[id].index;
function crew(seed=5,menu=seed){const g={roundId:ID,grid:[],ents:Array.from({length:4},(_,i)=>({id:i,human:i?0:1,score:0,work:0,deaths:0,hitSet:[]}))};W.reset(g,seed);if(menu!==null)H.menu(g.horde,menu);return g}
const at=(s,wave)=>{s.wave=wave;s.completed=wave-1;s.phase='build';return s};
const ids=s=>H.recipes(s).map(r=>r.id);
const rounds=(f,n=250)=>{for(let seed=1;seed<=n;seed++){const s=crew(seed*7919).horde;for(let w=2;w<=15;w++){at(s,w);const list=ids(s);f(s,list,w,seed);H.choose(s,index(list[(seed+w)%list.length]))}}};
test('the book is as big as promised',()=>{
 a.ok(P.LIST.length>=36);a.ok(P.LIST.filter(d=>d.show).length>=20);a.ok(P.COMBOS.length>=8);
 a.equal(new Set(P.LIST.map(d=>d.id)).size,P.LIST.length);a.equal(new Set(P.LIST.map(d=>d.name)).size,P.LIST.length);
 a.deepEqual(P.LIST.slice(0,13).map(d=>d.id),H.HOUSE.map(r=>r.id),'the first thirteen keep their places');
 for(const d of P.LIST){a.match(d.id,/^[a-z]{2,9}$/);if(d.kind==='dare')a.ok(d.bad?.length>5,d.id+' must say what it costs');for(const t of [d.name,...d.say,d.bad||'']){a.ok(t.length<=56,d.id+': '+t);a.doesNotMatch(t,/[\u2013\u2014]/)}}
});
test('three on the table are never three of the same: something to see, one bargain at most and always last, one plain number at most',()=>{
 rounds((s,list,w)=>{
  const d=list.map(id=>P.byId[id]);a.equal(new Set(list).size,3);a.ok(d.some(x=>x.show),'nothing to see before wave '+w);
  a.ok(d.filter(x=>x.kind==='dare').length<2);if(d.some(x=>x.kind==='dare'))a.equal(d[2].kind,'dare');
  a.ok(d.filter(x=>!x.show&&x.kind!=='dare').length<2,list.join());
  a.ok(d.every(x=>P.level(s,x.id)<x.max));
 });
});
test('too big to dash and the dishes for dashing never meet, whichever comes first',()=>{
 const dash=P.LIST.filter(d=>d.dash).map(d=>d.id);a.ok(dash.length>=3);
 for(const [own,never] of [['big',dash],...dash.map(id=>[id,['big']])])for(let seed=0;seed<120;seed++){
  const s=crew(seed*31).horde;P.grant(s,own);for(let w=5;w<9;w++)a.ok(!ids(at(s,w)).some(id=>never.includes(id)));
 }
 // A save that claims to hold both has been written by hand.
 const g=crew(9),s=at(g.horde,6);s.picks={2:'big',3:'peas'};a.ok(W.unpack(W.pack(g)));s.picks={2:'big',3:'slick'};s.offer=null;a.equal(W.unpack(W.pack(g)),null);
});
test('helpers have to be there to be trained, and bargains wait until you know what you are doing',()=>{
 let staff=0;
 for(let seed=0;seed<300;seed++){
  const s=crew(seed*17).horde;s.helpers=0;for(let w=2;w<9;w++)a.ok(!ids(at(s,w)).includes('staff'));
  const t=crew(seed*17).horde;t.helpers=3;for(let w=2;w<9;w++)if(ids(at(t,w)).includes('staff'))staff++;
  const early=crew(seed*17).horde;for(let w=2;w<4;w++)a.ok(!ids(at(early,w)).some(id=>P.byId[id].kind==='dare'));
  const first=crew(seed,null).horde;for(let w=2;w<9;w++)a.ok(!ids(at(first,w)).some(id=>P.byId[id].kind==='dare'),'no bargains on a first watch before wave 9');
 }
 a.ok(staff>5);
});
test('a crew in trouble is dealt what helps a little more often, and rare dishes stay rare',()=>{
 const share=(want,set)=>{let n=0;for(let seed=1;seed<=700;seed++){const s=at(crew(seed*7919).horde,8);set?.(s);n+=ids(s).filter(want).length}return n/700};
 const good=k=>id=>P.byId[id].good===k;
 a.ok(share(good('oven'),s=>{s.oven.hp=8})>1.5*share(good('oven')),'the oven is nearly out');
 a.ok(share(good('life'),s=>{s.sore=5})>1.4*share(good('life')),'everybody keeps falling over');
 a.ok(share(good('wood'),s=>{s.wood=0})>1.2*share(good('wood'),s=>{s.wood=30;for(const p of s.sites)p.hp=p.max}),'everything is broken');
 const each=rare=>share(id=>P.byId[id].rare===rare&&P.byId[id].show)/P.LIST.filter(d=>d.rare===rare&&d.show).length;
 a.ok(each(2)<each(0)*.45&&each(2)>0,each(2)+' '+each(0));a.ok(each(1)<each(0)*.85);
 a.ok(share(id=>P.byId[id].rare>0,s=>P.grant(s,'nose'))>1.3*share(id=>P.byId[id].rare>0),'Chef’s nose');
});
test('what was turned down last time hardly ever comes straight back',()=>{
 let back=0,n=0;rounds((s,list,w)=>{if(w>2){back+=list.filter(id=>s.passed.includes(id)).length;n+=list.length}});
 a.ok(back/n<.05,back/n);
});
test('a card says when it would finish a special, and hints when it would start one',()=>{
 for(const c of P.COMBOS){
  const s=at(crew(3).horde,8),last=c.of.at(-1);
  a.ok(P.promise(s,last).pairs.some(q=>q.id===c.id)&&!P.promise(s,last).makes.length,c.id+' is hinted at');
  for(const id of c.of.slice(0,-1))a.ok(P.grant(s,id));
  a.ok(P.promise(s,last).makes.some(q=>q.id===c.id),c.id+' is promised');a.ok(!P.made(s).some(q=>q.id===c.id));
  s.offer={wave:8,ids:[last]};const got=H.choose(s,index(last));a.equal(got.made?.id,c.id);a.ok(P.combo(s,c.id));
 }
});
test('reading the menu changes nothing, one pick feeds everybody and only people pick',()=>{
 const g=crew(12),s=at(g.horde,8),noop=()=>{},near={x:s.bell.x,y:s.bell.y};
 const picked=[],w=W.install({alive:()=>true,angle:()=>0,sound:noop,spark:noop,float:noop,music:noop,picked:d=>picked.push(d.id)});
 const cards=H.recipes(s),go=(e,p)=>{Object.assign(e,p,{hitSet:[]});w.swing(s,e,48,-.5,.5,1)};s.time=20;
 a.deepEqual(ids(s),cards.map(r=>r.id));
 go(g.ents[1],{x:cards[1].x,y:cards[1].y});a.equal(s.picks[8],undefined,'a helper may look');
 s.time=29.9;go(g.ents[0],{x:cards[1].x,y:cards[1].y});a.equal(s.picks[8],undefined,'still swinging at the last hen');
 s.time=20;go(g.ents[0],{x:cards[1].x,y:cards[1].y+cards[1].h/2+20});a.equal(s.picks[8],cards[1].id,'standing below a card is near enough');
 a.deepEqual(picked,[cards[1].id]);a.equal(H.recipes(s).length,0);a.equal(H.logs(s),null);
 // Standing on a pie trap at full strength, under a card, means the card. A broken one is still worth a swing.
 for(const whole of [true,false]){const q=crew(14),t=at(q.horde,8),pie=t.sites.find(p=>!H.covered(t,p)&&p.kind==='trap'&&p.y===440),list=H.recipes(t);t.time=20;t.wood=30;for(const p of t.sites)p.hp=whole?p.max:0;
  Object.assign(q.ents[0],{x:pie.x,y:pie.y,hitSet:[]});W.install({alive:()=>true,angle:()=>0,sound:noop,spark:noop,float:noop,music:noop}).swing(t,q.ents[0],48,-.5,.5,1);
  a.equal(list.some(r=>r.id===t.picks[8]),whole);a.equal(pie.hp,pie.max)}
 // The pile of wood and the bell are the same choice.
 for(const how of ['logs','bell']){const q=crew(13),t=at(q.horde,8),was=t.wood;t.time=20;const p=how==='logs'?H.logs(t):near;
  Object.assign(q.ents[0],{x:p.x,y:p.y,hitSet:[]});W.install({alive:()=>true,angle:()=>0,sound:noop,spark:noop,float:noop,music:noop}).swing(t,q.ents[0],48,-.5,.5,1);
  a.equal(t.wood,was+3,how);a.equal(t.picks[8],'wood');a.equal(t.phase,how==='bell'?'attack':'build')}
});
test('the cards lie clear of the oven, the bell and the middle row, and whatever is under one waits',()=>{
 const s=at(crew(2).horde,8),cards=H.recipes(s),box=(r,p)=>Math.abs(r.x-p.x)<r.w/2&&Math.abs(r.y-p.y)<r.h/2;
 a.equal(cards.length,3);
 for(const r of cards){a.ok(!box(r,s.oven)&&!box(r,s.bell)&&!box(r,H.logs(s)));a.ok(r.x-r.w/2>s.oven.x+81,'clear of the oven');a.ok(r.x+r.w/2<1010&&r.y+r.h/2<=362,'clear of thumbs and of anybody at y 390');for(const q of cards)if(q!==r)a.ok(Math.abs(q.x-r.x)>=(q.w+r.w)/2)}
 a.ok(s.sites.some(p=>H.covered(s,p)));H.choose(s,cards[0].index);a.ok(!s.sites.some(p=>H.covered(s,p)),'back again after the pick');
});
test('money dishes have a lid on them, and nothing is ever free',()=>{
 const K=kitchen({ids:['tips','bank','crumbs','crumbs','golden','coupon'],build:true}),{s}=K;
 for(const p of [s.oven,...s.sites])for(const hp of [0,1]){if(p===s.oven&&!hp)continue;const was=p.hp;p.hp=hp;a.ok(K.H.quote(s,p).cost>=1);p.hp=was}
 s.wood=50;K.ring().at(500,440).run(.1);a.equal(s.wood,50,'the bell pays nobody');
 for(let i=0;i<12;i++){K.me.score+=6;K.run(.05)}
 a.equal(s.wood,50+6,'six tips a wave');
});
test('the woodshed holds 99: dishes never fill it past that by day, and nothing does by night',()=>{
 const end=(wave,wood,ids=[])=>{const s=at(crew(4,null).horde,wave);if(wave>15)s.night={seed:1};for(const id of ids)P.grant(s,id);s.picks[wave]='wood';s.wood=wood;H.start(s);s.pending=0;s.hens=[];s.boss=null;s.brood=null;a.equal(H.tick(s,1/60),'build');return s.wood};
 const money=['crumbs','crumbs','flock'];
 a.equal(end(9,20),25);a.equal(end(9,20,money),39);
 a.equal(end(9,1,['bank']),6+3,'5 in pay, then 1 for every 2');a.equal(end(9,40,['bank']),45+8,'interest stops at eight');a.equal(end(9,1),6);
 a.equal(end(9,97),102,'the ordinary pay by day is as it always was');a.equal(end(9,90,money),99,'5 in pay, then only 4 of the 14 fit');a.equal(end(9,150,money),155);
 a.equal(end(21,20,money),39);a.equal(end(21,97,money),99);a.equal(end(21,140,money),140,'nobody loses what they walked in with');
 a.equal(H.lean({wave:21,wood:98}),null);a.ok(!(9%H.lean({wave:21,wood:99}).every===0),'nor do feathers pay');
});
test('an appetite: Mild never grows, hotter heats and the night do, and a watch from before the menu stays gentle',()=>{
 const total=(spice,n,wave=9)=>{const s=at(crew(4,null).horde,wave);s.spice=spice;s.picks={};for(let i=0;i<n;i++)s.picks[-1-i]='wood';s.picks[wave]='wood';return H.now(s)};
 for(let n=0;n<14;n++)a.equal(total(0,n).total,H.wave(9).total);
 for(const spice of [1,2]){a.ok(total(spice,8).total>total(spice,2).total);a.equal(total(spice,20).total,total(spice,13).total,'it stops growing');a.equal(total(spice,8).cap,total(spice,0).cap,'never more on the floor at once')}
 const tough=(n,type)=>{const s=at(crew(4,null).horde,20);s.night={seed:1};s.picks={};for(let i=0;i<n;i++)s.picks[-1-i]='slick';s.wave=33;H.start(s);let hp=0;while(s.pending){s.spawnIn=0;const b=H.hatch(s);if(b.type===type)hp=Math.max(hp,b.max);s.hens=[]}return hp};
 for(const type of ['hen','runner','heavy'])a.ok(tough(40,type)>tough(12,type)+2,type);
});
test('the boards at the gates say the same before and after a pick, unless you asked for more hens',()=>{
 for(const spice of [0,1,2])for(let seed=0;seed<40;seed++)for(const wave of [2,7,13,17]){
  const s=crew(seed*977).horde;s.spice=spice;if(wave>15)s.night={seed};at(s,wave);const list=ids(s),before=JSON.stringify(H.forecast(s));if(!list.length)continue;
  const id=list[seed%list.length];H.choose(s,index(id));if(id!=='flock')a.equal(JSON.stringify(H.forecast(s)),before,id);
  const w=H.now(s);a.equal(H.forecast(s).reduce((n,r)=>n+r.total,0),w.total);
 }
});
// Written by Beta 148's own pack(), not by hand.
const OLD={
 taught:{raw:'{"v":1,"id":"8c6c637a-130a-4d73-b79b-fa1cee3df19a","wave":9,"seed":3598180112,"next":105,"oven":36,"wood":31,"earned":45,"kills":72,"builds":6,"repairs":0,"stokes":0,"sites":[18,18,11,6,6,6],"books":["crust",null],"crew":[[1,0,2,1],[0,3,2,1],[0,6,2,1],[0,9,2,1]]}',max:36,respawn:4.5,picks:"crust",sites:"18/18 18/18 11/11 6/6 6/6 6/6"},
 both:{raw:'{"v":1,"menu":1013895259,"spice":1,"id":"8c6c637a-130a-4d73-b79b-fa1cee3df19a","wave":13,"seed":1205207272,"next":262,"oven":48,"wood":56,"earned":70,"kills":108,"builds":6,"repairs":0,"stokes":0,"sites":[12,12,11,6,6,6],"books":["brew","bricks"],"crew":[[1,0,2,1],[0,3,2,1],[0,6,2,1],[0,9,2,1]]}',max:48,respawn:2.5,picks:"brew,bricks",sites:"12/12 12/12 11/11 6/6 6/6 6/6"},
 onoffer:{raw:'{"v":1,"menu":1013904191,"spice":2,"id":"8c6c637a-130a-4d73-b79b-fa1cee3df19a","wave":11,"seed":1498959156,"next":230,"oven":36,"wood":14,"earned":28,"kills":90,"builds":6,"repairs":0,"stokes":0,"sites":[18,18,11,6,6,6],"books":["crust",null],"crew":[[1,0,2,1],[0,3,2,1],[0,6,2,1],[0,9,2,1]]}',max:36,respawn:4.5,picks:"crust",sites:"18/18 18/18 11/11 6/6 6/6 6/6"},
 wood:{raw:'{"v":1,"menu":1013904188,"spice":2,"id":"8c6c637a-130a-4d73-b79b-fa1cee3df19a","wave":12,"seed":3872293989,"next":250,"oven":36,"wood":15,"earned":29,"kills":99,"builds":6,"repairs":0,"stokes":0,"sites":[12,12,11,6,6,6],"books":["wood","wood"],"crew":[[1,0,2,1],[0,3,2,1],[0,6,2,1],[0,9,2,1]]}',max:36,respawn:4.5,picks:"wood,wood",sites:"12/12 12/12 11/11 6/6 6/6 6/6"},
 nightlate:{raw:'{"v":1,"night":[777,[16,"leftovers"],[18,"apron"],[21,"toffee"],[23,"glaze"],[26,"pepper"],[28,"pin"],[31,"bricks"],[33,"mustard"]],"menu":1013903509,"spice":2,"id":"8c6c637a-130a-4d73-b79b-fa1cee3df19a","wave":47,"seed":2417128397,"next":3047,"oven":48,"wood":318,"earned":332,"kills":414,"builds":6,"repairs":0,"stokes":0,"sites":[12,12,11,6,6,6],"books":["brew","crumbs"],"crew":[[1,0,2,1],[0,3,2,1],[0,6,2,1],[0,9,2,1]]}',max:48,respawn:1.5,picks:"brew,crumbs,leftovers,apron,toffee,glaze,pepper,pin,bricks,mustard",sites:"12/12 12/12 11/11 6/6 6/6 6/6"}
};
test('a kitchen saved in Beta 148 opens with its books, its night and its strengths, and carries on',()=>{
 for(const [name,q] of Object.entries(OLD)){
  const back=W.unpack(q.raw);a.ok(back,name);const s=back.state;
  a.equal(s.oven.max,q.max,name);a.equal(s.respawn,q.respawn,name);a.equal(Object.values(s.picks).join(),q.picks,name);
  a.equal(s.sites.map(p=>p.hp+'/'+p.max).join(' '),q.sites,name);a.ok(H.recipes(s).length>=2,name+' is offered a dish straight away');
  const g=crew(1);g.ents[0].y=300;W.resume(g,back);a.equal(g.ents[0].y,H.recipes(g.horde).length?470:300,'not stood on the menu');const again=W.unpack(W.pack(g));a.ok(again,name+' saves in the new way');a.equal(JSON.stringify(again.state.picks),JSON.stringify(s.picks));a.equal(ids(again.state).join(),ids(g.horde).join());
 }
});
test('coupons take two wood off everything and never make it free',()=>{
 const prices=ids=>{const K=kitchen({ids,build:true}),{s}=K;return [...s.sites,s.oven].map(p=>{p.hp=0;if(p===s.oven)p.hp=1;return K.H.quote(s,p)?.cost}).filter(n=>n!==undefined)},was=prices([]),now=prices(['coupon']);
 a.ok(was.length>=6);a.deepEqual(now,was.map(n=>Math.max(1,n-2)));a.ok(now.some(n=>n>1));
});
test('an old save that was tampered with is still turned away',()=>{
 const edit=(name,f)=>{const d=JSON.parse(OLD[name].raw);f(d);return W.unpack(JSON.stringify(d))};
 a.equal(edit('taught',d=>d.books=['jam',null]),null,'a book the first watch never offered');a.equal(edit('taught',d=>d.books=['crust','brew']),null,'a book from a wave not reached');
 a.equal(edit('taught',d=>d.books=['crust']),null);a.equal(edit('taught',d=>delete d.books),null);a.equal(edit('taught',d=>d.books=['slick',null]),null,'Beta 148 had no slick');
 // Worn right down, so no wall or oven gives the lie away: the pick alone has to.
 for(const id of ['jam','slick','nonsense'])a.equal(edit('taught',d=>{d.books=[id,null];d.oven=1;d.sites=d.sites.map(()=>0)}),null,id);
 a.equal(edit('both',d=>d.menu=undefined),null);a.equal(edit('taught',d=>d.oven=37),null);
 a.equal(edit('nightlate',d=>d.night[1][1]='crust'),null);a.equal(edit('nightlate',d=>d.night.push([46,'pin'])),null);a.equal(edit('nightlate',d=>d.night=777),null);a.equal(edit('nightlate',d=>d.night.splice(2,0,[17,'wood'])),null,'turned down a book nobody offered');a.equal(edit('taught',d=>d.v=3),null);
});
test('a new save holds every pick, level and card, and is worked out again on the way in',()=>{
 for(let seed=1;seed<60;seed++){
  const g=crew(seed*7919),s=g.horde;for(let w=2;w<14;w++){at(s,w);const list=ids(s);seed%7===w%7?P.refuse(s):H.choose(s,index(list[(seed*w)%3]))}
  at(s,14);const raw=W.pack(g),back=W.unpack(raw);a.ok(back,raw);const b=back.state;
  a.equal(JSON.stringify(b.picks),JSON.stringify(s.picks));a.equal(ids(b).join(),ids(s).join());a.equal(b.respawn,s.respawn);a.equal(b.oven.max,s.oven.max);a.equal(b.sites.map(p=>p.max).join(),s.sites.map(p=>p.max).join());
  a.deepEqual(P.owned(b).map(o=>o.dish.id+o.level),P.owned(s).map(o=>o.dish.id+o.level));
  const edit=f=>{const d=JSON.parse(raw);f(d);return W.unpack(JSON.stringify(d))},own=Object.values(s.picks).filter(id=>id!=='wood');
  a.equal(edit(d=>d.picks=d.picks.replace(own[0],'nonsense')),null);a.equal(edit(d=>d.picks+=','),null);a.equal(edit(d=>d.picks=Array(12).fill('twin').join()),null,'more levels than there are');
  a.equal(edit(d=>d.picks=d.picks.replace(own[0],'lucky')),null,'Pot luck always turns into something');a.equal(edit(d=>d.offer=['slick','slick']),null);a.equal(edit(d=>d.oven=s.oven.max+1),null);
 }
});
test('the longest save there could ever be still fits with room to spare',()=>{
 const g=crew(4294967295),s=g.horde;let w=2;
 for(const d of [...P.LIST].sort((x,y)=>y.id.length-x.id.length))if(!d.dash&&d.id!=='lucky')for(let i=0;i<d.max;i++){while(w>15&&w%5===0)w++;s.picks[w]=d.id;P.settle(s,d.id);w++}
 for(;w<99;w++)if(w%5)s.picks[w]='wood';
 s.night={seed:4294967295};at(s,99);Object.assign(s,{seed:4294967295,nextId:99999,wood:1000,earned:1000,kills:99999,builds:9999,repairs:9999,stokes:9999});s.menu={seed:4294967295};
 s.offer={wave:99,ids:['leftovers','mustard','crumbs']};for(const e of g.ents)Object.assign(e,{score:99999,work:9999,deaths:9999});
 const raw=W.pack(g);a.ok(raw.length<1500,raw.length+' characters');a.equal(W.unpack(raw),null,'more levels than there are');s.offer=null;s.picks[98]='wood';a.ok(W.unpack(W.pack(g)),'and it opens');
 // A full oven with every brick in it is a fair save. One hit more than it can hold is not.
 const full=crew(5).horde;for(const [w,id] of [[2,'bricks'],[3,'bricks']]){full.picks[w]=id;P.settle(full,id)}a.equal(full.oven.hp,full.oven.max);a.ok(full.oven.max>60);
});
test('four dishes are for people who have been before, earned by playing, and the cookbook only ever fills up',()=>{
 const B=P.book,left=(book,records)=>B.shut(book,records).map(l=>l.id).sort().join();
 a.equal(left(null,null),'golden,kettle,lucky,sherb');
 a.equal(left(null,{watches:2}),'kettle,lucky,sherb');a.equal(left(null,{extra:[{wave:10}]}),'golden,lucky,sherb');a.equal(left(null,{best:[{wave:9}],hot:[{wave:3}]}),'golden,kettle,lucky,sherb');
 let b=null;for(const id of ['slick','pud','peas','crois','cook','tart','twin'])b=B.taste(b,id);a.match(left(b,null),/sherb/);b=B.taste(b,'slick');a.match(left(b,null),/sherb/,'the same one twice is still one');b=B.taste(b,'buns','brulee');
 a.equal(left(b,null),'golden,kettle');a.equal(b.used.slick,2);a.equal(b.made.brulee,1);
 const marks=R.apply(R.apply(null,{id:'a',players:1,wave:4,foes:9,night:false,spice:1}).table,{id:'b',players:2,wave:10,foes:9,night:false,spice:0}).table;a.equal(left(b,marks),'','the real records open the rest');
 for(const bad of [undefined,7,[],{used:[]},{used:{slick:-1,nonsense:4,pud:1.5},made:'x'}])a.deepEqual(B.normalise(bad),{v:1,used:{},made:{}});
 const kept={},store={getItem:k=>kept[k]??null,setItem:(k,v)=>{kept[k]=v}};a.ok(B.keep(store,b));a.deepEqual(B.read(store),b);a.equal(B.keep({setItem(){throw Error('full')}},b),false);
 // Shut means never dealt.
 for(let seed=0;seed<400;seed++){const s=crew(seed*7919).horde;s.shut=['golden','kettle','lucky','sherb'];for(let w=2;w<16;w++)a.ok(!ids(at(s,w)).some(id=>s.shut.includes(id)))}
});
test('nobody burps for losing a heart they never had, on the way back in',()=>{
 const K=kitchen({ids:['chilli','burp']});K.at(500,440).run(2);K.gone(K.me);let burps=0;K.run(6,()=>{burps+=K.s.larder.show.filter(q=>q.kind==='burp').length});
 a.equal(K.me.dead,false);a.equal(K.me.hp,2);a.equal(burps,0);
});
test('the bell to stop clears the floor, and nothing follows a knight into a brawl',()=>{
 const every=P.LIST.filter(d=>d.id!=='lucky'&&!d.dash).flatMap(d=>Array(d.max).fill(d.id));
 const K=kitchen({ids:every,helpers:3,heat:2,wave:9});K.at(500,440);for(let i=0;i<14;i++)K.hen(560+i*20,300+i%5*60,{hp:3,speed:60});
 K.me.face=0;K.run(8,i=>K.hand({atk:i%30<4}));const f=K.s.larder;a.ok(f.crew.length>=4);a.ok(K.me.grown&&K.me.frail);
 f.air.push({kind:'cherry',id:9001,x:900,y:600,t:9,max:9});f.bait.push({kind:'biscuit',id:9002,x:900,y:600,hp:7,max:7,t:9,life:9,r:22});f.proof.push({id:0,t:9});
 K.finish().run(.6);a.equal(K.s.phase,'build');for(const k of ['air','bait','floor','proof'])a.equal(f[k].length,0,k);a.equal(f.steve,null);a.equal(f.gold,null);
 const A=K.A;Object.assign(A.cfg,{players:2,mode:'ffa'});A.newGame(false);for(const e of A.G.ents)a.ok(!e.grown&&!e.frail);a.equal(A.G.horde,undefined);
 const e=A.G.ents.find(e=>e.human);e.grown=e.frail=true;K.world.__drive=(n,q)=>({mx:q===e?1:0,my:0,atk:false,dash:q===e,block:false,faceTo:null});Object.assign(e,{hp:3,inv:9,protect:9});const was=A.G.stats.dashes;for(let i=0;i<8;i++)A.update(1/60);a.equal(e.hp,3);a.ok(A.G.stats.dashes>was,'a leftover mark means nothing outside the Horde');
});
test('everything at once, with four people and every heat, still ends',()=>{
 const every=P.LIST.filter(d=>d.id!=='lucky'&&d.id!=='big').flatMap(d=>Array(d.max).fill(d.id));
 for(const heat of [0,1,2]){
  const K=kitchen({ids:every,players:4,heat,wave:13,build:true});K.H.start(K.s);
  K.people.forEach((e,i)=>K.at(600+i*60,300+i*90,e));let secs=0;
  while(K.s.phase==='attack'&&secs<150){K.run(1,i=>{for(const e of K.people){const b=K.s.hens.find(b=>b.hp>0&&b.id%4===e.id%4)||K.s.hens[0];K.hand({mx:b?Math.sign(b.x-e.x):0,my:b?Math.sign(b.y-e.y):0,atk:i%24<4},e)}});secs++}
  a.equal(K.s.phase,'build','heat '+heat+' after '+secs+'s');for(const k of ['air','floor','show'])a.ok(K.s.larder[k].length<=70,k);
 }
});
test('honey never runs over the menu, the good news sits above a card, and every dish and helper can be drawn',()=>{
 let log=[];
 const pen=name=>new Proxy({name},{get:(o,k)=>k in o?o[k]:k==='getTransform'?()=>({a:1}):k==='measureText'?t=>({width:String(t).length*11}):/Gradient$/.test(String(k))?()=>({addColorStop(){}}):(...v)=>{if(k==='drawImage'&&name==='court')log.push(v[0].pen.name);if(k==='fillText')log.push([v[0],v[2],name])},set:(o,k,v)=>(o[k]=v,true)});
 let made=0;const sheet=()=>{const c={width:0,height:0};c.pen=pen('sheet'+made++);c.getContext=()=>c.pen;return c};
 const world={CKHorde:H,CKPantry:P,Math,document:{createElement:sheet},Image:class{},Path2D:class{},performance:{now:()=>0}};world.globalThis=world;vm.createContext(world);
 for(const f of ['kitchens','kitchen-tricks','oven-watch','pantry-powers','pantry-art'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../game/'+f+'.js'),'utf8'),world);
 const art=world.CKPantryArt,g=crew(3),s=at(g.horde,9);Object.assign(g,{clock:1});for(const e of g.ents)Object.assign(e,{x:480,y:560});P.grant(s,'honey');P.grant(s,'slick');s.larder={floor:[],air:[],show:[],crew:[],bait:[],k:[]};s.offer={wave:9,ids:['buns','cake','cook']};
 art.floor(pen('court'),g,1);g.clock=9;log=[];art.floor(pen('court'),g,1);const drawn=log.filter(x=>typeof x==='string'&&!x.startsWith('icon'));a.equal(drawn.length,6);
 const text=log.filter(x=>Array.isArray(x)),ribbon=text.find(x=>x[0]==='Makes Crème brûlée!');a.ok(ribbon,'the ribbon');
 const names=text.filter(x=>['Hot buns','Pancake day','Auntie Dough'].includes(x[0]));a.equal(names.length,3);a.ok(names.every(x=>ribbon[1]<x[1]-90),'above the picture and the name');
 const papers=new Set(names.map(x=>x[2]));a.deepEqual(drawn.slice(3).map(n=>papers.has(n)),[true,true,true],'cards last');
 for(const d of P.LIST)a.equal(typeof art.ICONS[d.id],'function',d.id+' has a picture');
 // Thirty dishes will not fit along the bottom of a phone: the latest stay up and the rest are counted, never squashed.
 const row=(n,least)=>{const s=at(crew(3).horde,9);for(const d of P.LIST.slice(0,n))s.picks[-1-n+P.LIST.indexOf(d)]=d.id;const own=P.owned(s).length,made=P.made(s).length?1:0,xs=[];log=[];
  const c=pen('court');c.drawImage=(...v)=>xs.push(v[5]);art.strip(c,{...g,clock:0,horde:s},least,0);const more=log.find(x=>/^\+\d+$/.test(x[0]));return {own,made,shown:xs.length-made,more:more?+more[0].slice(1):0,gap:Math.min(...xs.slice(1).map((x,i)=>x-xs[i]))}};
 for(const least of [17,26])for(const n of [3,9,20,40]){const r=row(n,least);a.equal(r.own,n);a.equal(r.shown+r.more,n,n+' dishes at '+least);a.ok(r.gap>=24,'squashed to '+r.gap);if(n<10)a.equal(r.more,0)}
 a.ok(row(40,26).more>20);
 const b={x:600,y:640,r:42,face:0,pal:'steve',wed:true,walk:0};for(const t of [0,1])art.dress(pen('court'),b,{...g,clock:t},true);
});
test('with the rolling pin a bash hurts as well as shoves, an ordinary cut is left alone, and a hungry flock is one ninth bigger',()=>{
 const hurt=(ids,bash)=>{const K=kitchen({ids}),b=K.at(500,440).run(.1).hen(545,440);K.me.face=0;if(!bash){K.watchSwing();return 99-b.hp}
  K.hand({block:true});K.run(.3);K.hand({atk:true});K.run(.1);K.hand({atk:false,block:false});K.run(.6);return 99-b.hp};
 a.equal(hurt([],true),0);a.equal(hurt(['pin'],true),2);a.equal(hurt(['pin'],false),hurt([],false));
 const s=at(crew(4,null).horde,9);s.picks[9]='wood';const was=H.now(s).total;P.grant(s,'flock');a.equal(H.now(s).total,Math.round(was*10/9));
});
test('helpers only learn the first level, the happy couple sweep wider than Steve alone, and nothing trips a boss',()=>{
 const K=kitchen({ids:['staff','crois','crois','crois','onion','chilli'],helpers:1}),k=K.world.CKPantryPowers.look(K.s);a.equal(k.crois,3);a.equal(k.made.size,1);a.equal(k.basic.crois,1);a.equal(k.basic.made.size,0);
 const swept=ids=>{const K=kitchen({ids});K.at(300,640);for(let i=0;i<6;i++)K.hen(860+i*30,440);const wide=K.hen(700,440+108);let came=false,met=false;K.run(6,()=>{const b=K.s.larder?.steve;came||=!!b;met||=!!b?.met.includes(wide.id)});a.ok(came,'Steve turned up');return met};
 a.equal(swept(['steve']),false);a.equal(swept(['steve','brenda']),true);
 for(const ids of [['oops','oops'],['burp']]){
  const K=kitchen({ids}),b=K.hen(560,440,{type:'boss',id:'peck',state:'approach',timer:0,r:40}),hen=K.hen(520,470);K.s.hens.shift();K.s.boss=b;K.at(500,440).run(.05);
  if(ids[0]==='oops')K.gone(K.me);else K.me.hp--;K.run(.05);
  a.ok(b.hp<b.max,'it hurts');a.ok(!b.flop&&!b.shove&&!(b.stun>0),'but the boss stays up');a.ok(hen.flop,'and the hen does not');
 }
});
