const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../game/cup.js');
const start=()=>C.create('cup',[1,2,3,4].map(i=>({key:'local-'+i,name:'Knight '+i,seat:i})));
test('Cup score excludes bots and grants equal points for tied performances',()=>{
 const s=start();C.finish(s,'r1',[{key:'bot',score:100},...['local-1','local-2','local-3','local-4'].map((key,i)=>({key,score:i<2?10:5-i,deaths:0}))]);
 a.deepEqual(s.players.map(p=>p.points),[4,4,2,1]);a.equal(C.finish(s,'r1',[]),false);a.equal(s.history.length,1);
});
test('three rounds preserve scores, require all humans ready and declare a shared trophy on a tie',()=>{
 const s=start();for(let round=0;round<3;round++){
  a.equal(C.finish(s,'round-'+round,s.players.map(p=>({key:p.key,score:1,deaths:0,lives:2,chick:false}))),true);
  if(round<2){a.equal(C.advance(s),false);for(const p of s.players)C.ready(s,p.key,1);a.equal(C.advance(s),true);}
 }
 a.equal(s.status,'complete');a.deepEqual(s.players.map(p=>p.points),[12,12,12,12]);a.equal(C.winners(s).length,4);a.equal(C.advance(s),false);
});
test('a departure cannot block ready-up or earn new points through its replacement bot',()=>{
 const s=start();C.finish(s,'r1',s.players.map((p,i)=>({key:p.key,score:4-i})));C.disconnect(s,'local-4');
 for(const p of s.players.slice(0,3))C.ready(s,p.key,0);a.equal(C.advance(s),true);
 C.finish(s,'r2',[{key:'local-4',score:100},{key:'local-1',score:2}]);a.equal(s.players[3].points,1);
});
test('late or unknown players cannot ready, vote or score in the current Cup',()=>{
 const s=start();C.finish(s,'r1',[{key:'late',score:100}]);a.equal(C.ready(s,'late',0),false);a.equal(s.players.length,4);a.deepEqual(s.players.map(p=>p.points),[0,0,0,0]);
});
test('Mischief awards describe recorded events and omit absent achievements',()=>{
 const s=start();C.finish(s,'r1',[{key:'local-1',score:0,parries:2},{key:'local-2',score:0,ringouts:3},{key:'local-3',score:0,pickups:8}]);
 a.deepEqual(s.history[0].awards.map(x=>[x.title,x.keys[0],x.value]),[['Parry artist','local-1',2],['Mind the gap','local-2',3],['Pantry raider','local-3',8]]);
});
test('network Cup state validator accepts complete lifecycle and rejects malformed rendering fields',()=>{
 const s=start();a.equal(C.validState(s),true);const invalid=[{...s,players:[null]},{...s,ready:null},{...s,round:3},{...s,players:[]},{...s,choice:5},{...s,status:'complete'}];for(const v of invalid)a.equal(C.validState(v),false);
 for(let i=0;i<3;i++){C.finish(s,'valid-'+i,s.players.map(p=>({key:p.key,score:2,parries:1})));a.equal(C.validState(s),true);a.equal(C.validState({...s,history:[{...s.history[0],awards:null}]}),false);if(i<2){for(const p of s.players)C.ready(s,p.key,0);a.equal(C.validState(s),true);C.advance(s);a.equal(C.validState(s),true);}}
});

test('Solo Cup awards real placements and preserves the opposing cast without letting bots vote',()=>{
 const s=C.create('solo',[{key:'local:1',name:'Mabel',seat:1}]);s.solo=true;
 const cast=Array.from({length:8},(_,id)=>({id,human:id?0:1,name:'Knight '+id,kit:{helm:'great'},color:'#fb5'}));
 for(let round=0;round<3;round++){
  C.dressRivals(s,cast);
  a.equal(s.players.length,8);a.equal(cast[3].name,'Knight 3');a.equal(cast[3].kit.helm,'great');
  const rows=cast.map(e=>({key:e.id?'rival:'+e.id:'local:1',lives:3,score:e.id}));
  a.ok(C.finish(s,'match-'+round,rows));a.ok(C.validState(s));
  a.equal(s.players[0].points,0);a.equal(s.players[7].points,(round+1)*7);
  if(round<2){
   a.equal(C.ready(s,'rival:2',0),false);a.equal(C.canAdvance(s),false);
   a.ok(C.ready(s,'local:1',1));a.ok(C.advance(s));a.equal(s.choice,1);
   cast[3].name='Wrong name';cast[3].kit.helm='kettle';
  }
 }
 a.deepEqual(C.winners(s),['rival:7']);
});
test('Couch Cup with one occupied seat keeps bots out of the standings',()=>{
 const s=C.create('couch',[{key:'local:1',name:'Mabel',seat:1}]);C.dressRivals(s,[]);
 a.equal(s.players.length,1);
});

test('last place on the sofa earns a point, and eight humans stay inside the saved limits',()=>{
 for(const n of [1,2,8]){const s=C.create('n'+n,Array.from({length:n},(_,i)=>({key:'k'+i,name:'P'+i})));
  C.finish(s,'r',s.players.map((p,i)=>({key:p.key,score:9-i})));
  a.deepEqual(s.players.map(p=>p.points),{1:[1],2:[2,1],8:[7,6,5,4,3,2,1,0]}[n]);a.ok(C.validState(s));}
});

test('a Cup does not wait for the vote of a player whose controller is lost, and still scores their knight',()=>{
 const s=start();C.finish(s,'r1',s.players.map((p,i)=>({key:p.key,score:9-i})));s.players[3].away=true;
 for(const p of s.players.slice(0,3))C.ready(s,p.key,1);
 a.equal(C.ready(s,'local-4',0),false);a.ok(C.validState(s));a.equal(C.advance(s),true);a.equal(s.choice,1);
 C.finish(s,'r2',s.players.map((p,i)=>({key:p.key,score:i})));a.equal(s.players[3].points,5);
 delete s.players[3].away;a.equal(C.canAdvance(s),false,'back in the seat, their vote counts again');
});
