'use strict';
// Every dish and every special, played in a small kitchen on the page's own rules. Each one is measured with and
// without, so a dish that quietly stops doing anything fails here by name. The measure should always go up.
const {test}=require('node:test'),a=require('node:assert/strict');
const {kitchen,page}=require('./pantry-kit.cjs');
const P=page().world.CKPantry,N=page().world.CKPantryPowers.N;
const times=(id,n)=>Array(n).fill(id),range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const site=(K,kind)=>K.s.sites.find(p=>p.kind===kind);
const built=(K,kind)=>{const p=site(K,kind);p.hp=p.max;return p};
const stood=(ids,more)=>kitchen({ids,...more}).at(500,440).run(.05);
const ringOf=(K,n,r,hp=99)=>range(n,i=>K.hen(K.me.x+Math.cos(i/n*6.28)*r,K.me.y+Math.sin(i/n*6.28)*r,{hp}));
// One number a level. A list has one measure a level, for dishes whose later levels do something else as well.
const wood=ids=>{const K=stood(ids),was=K.s.wood;K.finish();return K.s.wood-was};
const life=(ids,kind,f)=>{let best=0;const K=f(ids);K.run(.05,()=>{for(const q of [...K.s.larder.floor,...K.s.larder.bait])if(q.kind===kind)best=Math.max(best,q.max||q.life)});return best};
const SCENES={
 crust:ids=>built(kitchen({ids}),'wall').max,
 cream:ids=>built(kitchen({ids}),'cannon').max,
 jam:ids=>built(kitchen({ids}),'trap').max,
 brew:ids=>-kitchen({ids}).s.respawn,
 apron:ids=>-kitchen({ids}).s.respawn,
 bricks:ids=>kitchen({ids}).s.oven.max,
 toffee:ids=>{const K=stood(ids),p=built(K,'trap');K.hen(p.x,p.y);const far=K.hen(p.x+108,p.y);K.run(.1);return far.sticky||0},
 pepper:[ids=>{const K=stood(ids),p=built(K,'cannon');p.max=p.hp=99;K.hen(p.x+160,p.y);K.run(9);return 99-p.hp}],
 pin:ids=>{const K=stood(ids),b=K.hen(545,440);K.me.face=0;K.hand({block:true});K.run(.3);K.hand({atk:true});K.run(.1);K.hand({atk:false,block:false});K.run(.6);return b.x},
 crumbs:wood,
 glaze:ids=>{const K=stood(ids),p=built(K,'wall'),b=K.hen(p.x+24,p.y);K.at(900,640);K.run(3);return 99-b.hp},
 leftovers:ids=>{const K=stood(ids);K.s.oven.hp=10;K.finish();return K.s.oven.hp},
 mustard:ids=>{const K=stood(ids);const b=K.s.boss={id:'peck',name:'x',hp:99,max:99,x:545,y:440,r:30,face:3,state:'walk',stun:0,cd:9,timer:0,special:99,speed:0,vx:0,vy:0,fx:{},walk:0};K.me.face=0;K.watchSwing();return 99-b.hp},
 slick:[ids=>{const K=stood(ids);K.dash(1);const b=K.hen(600,446,{hp:1});K.run(.1);return b.stun},
  ids=>life(ids,'slick',i=>stood(i).dash(1)),
  ids=>{const K=stood(ids);K.dash(1);K.hen(600,446);K.run(.2);return K.hurt()}],
 spoon:[ids=>{const K=stood(ids);K.me.face=0;K.hen(760,440);for(let i=0;i<3;i++)K.swing();K.run(1);return K.hurt()},
  ids=>{const K=stood(ids);K.me.face=0;K.hen(900,440);for(let i=0;i<3;i++)K.swing();K.run(1);return K.hurt()},
  ids=>{const K=stood(ids);K.me.face=0;K.hen(760,440);for(let i=0;i<3;i++)K.swing();K.run(2);return K.hurt()}],
 pud:[ids=>{const K=stood(ids);K.me.face=0;K.hen(760,440);K.swing(K.me,.8);K.run(2);return K.hurt()},
  ids=>{const K=stood(ids);K.me.face=0;K.hen(720,494);K.swing(K.me,.8);K.run(.9);return K.hurt()},
  ids=>{const K=stood(ids);K.me.face=0;K.hen(745,440-82);K.hen(745,440+82);K.swing(K.me,.8);K.run(1);return K.hurt()}],
 peas:ids=>{const K=stood(ids);K.me.face=0;K.hen(680,440);K.hand({block:true});K.run(1.2);return K.hurt()},
 crois:ids=>{const K=stood(ids),b=K.hen(576,440);K.run(8,()=>Object.assign(b,{x:576,y:440,shove:null}));return K.hurt()},
 oops:ids=>{const K=stood(ids);ringOf(K,6,ids.length>1?170:120);K.gone(K.me);K.run(.1);return K.hurt()},
 buns:[ids=>{const K=stood(ids);K.hen(560,440);K.dash(1);K.run(3);return K.hurt()},
  ids=>{const K=stood(ids);K.hen(560,440);const friend=K.hen(560,520);K.dash(1);K.run(3);return 99-friend.hp}],
 cake:[ids=>{const K=stood(ids);ringOf(K,5,130);K.run(.1);K.me.riposte=1;K.run(.1);return K.hurt()},
  ids=>{const K=stood(ids);ringOf(K,5,250);K.run(.1);K.me.riposte=1;K.run(.1);return K.hurt()}],
 ginger:[ids=>{const K=stood(ids),b=K.hen(420,440,{speed:80});K.dash(1);K.run(.2);return K.s.larder.bait.length&&b.vx>0?1:0},
  ids=>{const K=stood(ids);K.dash(1);K.run(.2);return K.s.larder.bait.length*10+(K.s.larder.bait[0]?.life||0)}],
 onion:[ids=>{const K=stood(ids),b=K.hen(600,440);K.run(.1);return b.sticky||0},ids=>{const K=stood(ids),b=K.hen(665,440);K.run(.1);return b.sticky||0}],
 burp:[ids=>{const K=stood(ids),b=K.hen(600,440);K.run(.1);K.me.hp--;K.run(.3);return b.x},
  ids=>{const K=stood(ids),b=K.hen(600,440);K.run(.1);K.me.guard-=.5;K.run(.3);return b.x}],
 cherry:[ids=>{const K=stood(ids);K.hen(900,440,{hp:99});K.run(.1);K.s.kills+=18;K.run(1.2);return K.hurt()},
  ids=>{const K=stood(ids);K.hen(900,440,{hp:99});K.run(.1);K.s.kills+=12;K.run(1.2);return K.hurt()}],
 twice:ids=>{const K=stood(ids);K.run(.1);K.gone(K.me);let n=0;K.run(3,()=>{if(!K.me.dead)n++});return n},
 sherb:[ids=>{const K=stood(ids);K.run(.1);K.me.score+=4;K.run(.1);K.me.face=0;const b=K.hen(545,440);K.watchSwing();return 99-b.hp},
  ids=>{const K=stood(ids);K.run(.1);K.me.score+=4;let n=0;K.run(12,()=>{if(K.s.larder.k[K.me.id].fizz>0)n++});return n}],
 twin:ids=>{const K=stood(ids),p=built(K,'cannon');K.at(900,640);K.hen(p.x+160,p.y);K.hen(p.x+160,p.y+60);K.run(1);return K.hurt()},
 corn:ids=>{const K=stood(ids),p=built(K,'cannon');K.at(900,640);for(let i=0;i<8;i++)K.hen(p.x+150+i%4*18,p.y+(i<4?0:20));K.run(1);return K.hurt()},
 gas:[ids=>{const K=stood(ids);K.at(900,640);K.hen(K.s.oven.x+150,440);K.run(3);return K.hurt()},
  ids=>{const K=stood(ids);K.at(900,640);K.hen(K.s.oven.x+235,440);K.run(20);return K.hurt()}],
 boing:ids=>{const K=stood(ids),p=built(K,'trap'),b=K.hen(p.x+90,p.y);K.hen(p.x,p.y);K.run(.5);return b.x},
 rise:ids=>{const K=stood(ids),walls=K.s.sites.filter(p=>p.kind==='wall');for(const p of walls)p.hp=4;K.run(.1);for(const p of walls)p.hp=0;K.run(3);return walls.filter(p=>p.hp>0).length},
 honey:ids=>{const K=stood(ids);K.at(900,640);const list=range(8,i=>K.hen(N.honey.x-90+i*12,440));K.run(.1);return list.filter(b=>b.sticky>0).length},
 kettle:ids=>{const K=stood(ids);K.at(900,240);const list=range(4,i=>K.hen(700+i*40,640));let n=0;K.run(40,()=>{if(list[0].stun>1.3)n++});return n},
 cook:ids=>{const K=stood(ids),p=built(K,'wall');K.at(900,640);p.hp=1;K.run(9);return p.hp},
 brenda:ids=>{const K=stood(ids);K.at(1000,240);for(let i=0;i<6;i++)K.hen(600+i*30,440);K.run(8);return K.hurt()},
 steve:ids=>{const K=stood(ids);K.at(900,640);for(let i=0;i<8;i++)K.hen(600+i*40,440);K.run(16);return K.hurt()},
 staff:ids=>{const K=kitchen({ids:['crois',...ids],helpers:1});K.at(1000,240);const pal=K.G.ents.find(e=>!e.human);const b=K.hen(0,0);K.run(3,()=>{b.x=pal.x+N.crois.r;b.y=pal.y;pal.hp=3});return b.crumbed||0},
 coupon:ids=>{const K=kitchen({ids,build:true});return -K.H.quote(K.s,site(K,'wall')).cost},
 golden:ids=>{const K=stood(ids),was=K.s.wood;K.at(1000,240);K.run(15,i=>{const h=K.s.larder?.gold;if(h){K.at(h.x-40,h.y);K.me.face=0}K.hand({atk:i%30<4})});return K.s.wood-was},
 tart:ids=>{const K=stood(ids);K.at(400,640);K.run(.1);K.me.hp=1;for(let i=0;i<12;i++)K.hen(520+i%4*30,400+i*12,{hp:1});let most=0;K.me.face=0;K.run(6,i=>{const b=K.s.hens.find(b=>b.hp>0);if(b){K.at(b.x-40,b.y);K.me.face=0;K.hand({atk:i%30<4})}else{const q=K.s.larder.floor.find(q=>q.kind==='tart');if(q)K.at(q.x,q.y)}most=Math.max(most,K.s.larder.floor.filter(q=>q.kind==='tart').length+K.me.hp)});return most},
 tips:ids=>{const K=stood(ids);K.run(.1);const was=K.s.wood;K.me.score+=N.tips.every;K.run(.1);return K.s.wood-was},
 nose:ids=>{const s=kitchen({ids,build:true}).s;return P.weight(s,P.byId.steve)/P.weight(s,P.byId.peas)},
 bank:ids=>{const K=kitchen({ids,build:true});K.s.wood=20;K.ring().run(.1);return K.s.wood},
 chilli:ids=>{const K=stood(ids),b=K.hen(545,440);K.me.face=0;K.watchSwing();return 99-b.hp},
 flock:wood,
 big:ids=>{const K=stood(ids),b=K.hen(545,440);K.me.face=0;K.run(.1);K.watchSwing();return 99-b.hp},
 cheap:ids=>kitchen({ids,build:true}).s.wood,
 lucky:ids=>{const s=kitchen({build:true}).s;s.picks={};if(!ids.length)return 0;s.offer={wave:s.wave,ids:['lucky']};const got=P.take(s,'lucky');return P.byId[got.id].rare&&got.id!=='lucky'?1:0},
 bite:ids=>{const K=stood(ids);K.run(.1);K.me.hp=1;K.run(.1);K.me.score+=N.bite.every;K.run(.1);return K.me.hp}
};
const cook=(f,id,n)=>f(times(id,n));
test('every dish on the menu is measured here',()=>a.equal([...P.LIST].map(d=>d.id).filter(id=>!SCENES[id]).join(),''));
for(const d of P.LIST)test(d.name+(d.max>1?', all '+d.max+' levels':'')+', does what the card says',()=>{
 const f=SCENES[d.id];
 for(let l=1;l<=d.max;l++){
  const g=Array.isArray(f)?f[Math.min(l,f.length)-1]:f,less=cook(g,d.id,l-1),more=cook(g,d.id,l);
  a.ok(more>less,d.id+' level '+l+': '+less+' before, '+more+' after');
 }
});
// Specials: every part of the recipe matters. Leave any one out and it does not happen.
const SPECIALS={
 brulee:ids=>{const K=stood(ids);K.dash(1);const b=K.hen(600,446);K.run(1.2);return b.lit||b.burnt?1:0}, // Never touched by the dash, only by the floor.
 drawer:ids=>{const K=stood(ids);K.me.face=0;for(let i=0;i<3;i++)K.swing();return new Set((K.s.larder?.air||[]).map(q=>q.kind)).size},
 sticky:ids=>{const K=stood(ids);K.me.face=0;const b=K.hen(640,440);K.swing(K.me,.8);let n=0;K.run(1.2,()=>{n=Math.max(n,...K.s.larder.air.map(q=>q.took?.length||0))});return n},
 mushy:ids=>{const K=stood(ids);K.me.face=0;const b=K.hen(690,280);K.at(500,280);K.hand({block:true});K.run(3);return b.hp<=0?1:0},
 filled:ids=>{const K=stood(ids);K.dash(1);const b=K.hen(420,440,{speed:0});K.run(7);return 99-b.hp>=N.ginger.burst?1:0},
 bakery:ids=>{const K=stood(ids);K.at(1000,240);K.hen(700,440);let n=0;K.run(7,()=>{n=Math.max(n,K.s.larder?.floor.filter(q=>q.kind==='pie').length||0)});return n},
 wedding:ids=>{const K=stood(ids);K.at(900,640);K.run(.1);K.me.hp=1;for(let i=0;i<8;i++)K.hen(600+i*30,440);K.run(5);return K.me.hp},
 salute:ids=>{const K=stood(ids);K.at(900,640);K.hen(500,440);let free=0;const seen=new Set();K.run(4,()=>{for(const q of K.s.shots)if(q.free&&!seen.has(q)){seen.add(q);free++}});return free},
 dragon:ids=>{const K=stood(ids);K.at(900,640);const b=K.hen(850,440);K.hen(K.s.oven.x+170,440);K.run(4);return 99-b.hp},
 starter:ids=>{const K=stood(ids),p=built(K,'wall');K.at(900,640);K.run(.05);p.hp=0;K.run(3);return p.hp},
 tummy:ids=>{const K=stood(ids),b=K.hen(950,640);K.run(.1);K.me.hp--;K.run(.5);return b.x},
 sundae:ids=>{const K=stood(ids),b=K.hen(900,440);K.run(.1);K.s.kills+=18;K.run(2);return b.sticky||0},
 breath:ids=>{const K=stood(ids),b=K.hen(600,440);K.run(2);return 99-b.hp}
};
test('every special is measured here',()=>a.equal([...P.COMBOS].map(c=>c.id).filter(id=>!SPECIALS[id]).join(),''));
for(const c of P.COMBOS)test(c.name+' needs '+c.of.map(id=>P.byId[id].name).join(' and '),()=>{
 const all=SPECIALS[c.id]([...c.of]);
 for(const id of c.of){const less=SPECIALS[c.id]([...c.of].filter(x=>x!==id));a.ok(all>less,c.id+' without '+id+': '+less+', with it '+all)}
});
