const test=require('node:test');
const assert=require('node:assert/strict');
const battle=require('../game/mass-battle.js');
const art=require('../game/faction-art.js');
for(const mode of ['brawl','siege','ctf'])for(const teamSize of [4,20,50]){
 test(mode+' '+teamSize+'-a-side ranks clear keeps, stands and other knights',()=>{
  for(const seed of [1,123,789,2735263819]){
   const s=battle.create({mode,teamSize,seed});
   function check(){
    for(const [i,p] of s.players.entries()){
     assert.ok(p.x>=30&&p.x<=3170&&p.y>=30&&p.y<=1770);
     for(const c of s.castles)assert.ok(Math.abs(p.x-c.x)>190||Math.abs(p.y-c.y)>210);
     if(mode==='ctf')for(const f of s.flags)assert.ok(Math.hypot(f.x-p.x,f.y-p.y)>74);
     for(const b of battle.fields[mode].props)assert.ok(Math.hypot(b.x-p.x,b.y-p.y)>b.r+14);
     for(let j=0;j<i;j++)assert.ok(Math.hypot(s.players[j].x-p.x,s.players[j].y-p.y)>52);
    }
   }
   check();
   for(let i=0;i<2*teamSize;i++)assert.ok(battle.join(s,{id:'visitor-'+i}).ok);
   check();
  }
 });
}
function actor(index,x,opts={}){
 return {index,x,top:80,y:140,p:{bot:true,hp:70,maxHp:100},...opts};
}
test('local knight, carried flag and critical health retain priority in a crowd',()=>{
 const me=actor(9,100,{local:true}),rival=actor(3,104,{carrier:true}),
 hurt=actor(2,275,{p:{bot:true,hp:10,maxHp:100}}),crowd=[actor(1,280),rival,me,hurt,actor(0,95)];
 const snapshot=JSON.stringify(crowd);
 const marks=art.labels(crowd,false);
 assert.equal(JSON.stringify(crowd),snapshot);
 assert.deepEqual(marks.map(v=>v.actor.index),[9,3,2]);
 assert.ok(marks[0].bar&&marks[1].flag&&marks[1].flagBelow&&marks[2].bar);
 assert.deepEqual(marks,art.labels(crowd.reverse(),false));
});
test('fresh armies keep the protection badge while smaller games retain all health bars',()=>{
 const fresh=actor(0,50,{p:{bot:true,hp:100,maxHp:100,protection:2}});
 assert.ok(art.labels([fresh],false)[0].badge);
 assert.ok(art.labels([fresh],true)[0].bar);
 fresh.p.protection=0;
 assert.deepEqual(art.labels([fresh],false),[]);
});
test('human labels are suppressed before overlapping a nearby name',()=>{
 const p={bot:false,hp:20,maxHp:100};
 const labels=art.labels([actor(0,30,{p}),actor(1,110,{p}),actor(2,230,{p})],false);
 assert.deepEqual(labels.map(row=>row.name),[true,false,true]);
});
for(const teamSize of [4,20,50])test('siege squads on opposite sides choose matching lanes at '+teamSize+' a side',()=>{
 const s=battle.create({mode:'siege',teamSize,seed:333});
 for(const p of s.players){
  p.x=p.team==='rice'?2920:280;
  p.y=900;
 }
 battle.step(s,1/60);
 const runners=s.players.slice(0,teamSize).filter(p=>teamSize===4?p.slot===3:p.slot%2===1);
 assert.ok(runners.length);
 for(const a of runners){
  const b=s.players[teamSize+a.slot];
  assert.equal(a._intent,b._intent);
  assert.equal(a._ai.moveX,-b._ai.moveX);
  assert.equal(a._ai.moveY,b._ai.moveY);
  if(a._intent==='assault')assert.equal(Math.sign(a._ai.moveY),a.slot%4===1?-1:1);
 }
});
test('a bot cannot react early to a player who moves before it in the roster',()=>{
 for(const mode of ['siege','ctf','brawl']){
  for(const reverse of [true,false]){
   const s=battle.create({mode,teamSize:4,seed:33});
   const [human,bot]=[s.players[0],s.players[4]];
   for(const p of s.players)Object.assign(p,{alive:false,bot:false,respawn:50,humanId:p.id});
   Object.assign(human,{alive:true,protection:0,x:1300.7,y:900}); // One accelerating frame crosses 1301.
   Object.assign(bot,{alive:true,protection:0,x:1631,y:900,bot:true,humanId:null});
   if(reverse)s.players.reverse();
   battle.step(s,1/60,{[human.id]:{moveX:1}});
   assert.equal(bot._aiTarget,null);
   assert.ok(human.x>1301);
   bot.aiTimer=0;
   battle.step(s,1/60);
   assert.equal(bot._aiTarget,human.id);
  }
 }
});

test('distant scratches stay out of a siege while nearby and critical wounds remain visible',()=>{
 const a=actor(0,10,{local:true}),b=actor(2,180),c=actor(3,450),d=actor(4,780,{p:{bot:true,hp:15,maxHp:100}});
 const marks=art.labels([d,c,b,a],false);
 assert.deepEqual(marks.filter(m=>m.bar).map(m=>m.actor.index),[0,4,2]);
 assert.equal(art.labels([a,b,c,d],true).length,4);
});
test('do not cover a nearer helmet with another bot health meter',()=>{
 const a=actor(0,15,{local:true}),b=actor(2,200),c=actor(3,200,{top:127,y:190});
 assert.deepEqual(art.labels([a,b,c],false).filter(m=>m.bar).map(m=>m.actor.index),[0,2]);
});

test('another player’s meter moves below their boots when it would cover the local helmet',()=>{
 const me=actor(0,100,{local:true}),other=actor(1,102,{top:145,y:205,p:{bot:false,hp:70,maxHp:100}});
 for(const small of [true,false]){
  const mark=art.labels([other,me],small).find(m=>m.actor===other);
  assert.ok(mark.bar&&mark.barY>other.y&&!mark.name);
 }
});
