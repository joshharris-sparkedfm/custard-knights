const {test}=require('node:test'),assert=require('node:assert/strict'),F=require('../game/flock-fx.js');
const dice=n=>()=>{n=(n*16807)%2147483647;return n/2147483647};
test('feathers leap, drift down like leaves, lie flat and are swept away',()=>{
 const list=F.shed({x:400,y:300,n:40,dir:0,coat:'rooster',random:dice(7)});
 assert.equal(list.length,40);assert.ok(new Set(list.map(p=>p.shape)).size===4);
 assert.ok(list.every(p=>p.coat==='rooster'&&p.life>=2.7&&p.life<=4.2));
 let top=0;
 for(const p of list){
  let fell=0;for(let i=0;i<150;i++){F.drift(p,1/60);top=Math.max(top,p.z);if(!fell&&p.rest)fell=i;assert.ok(p.z>=0&&[p.x,p.y,p.z,p.rot].every(Number.isFinite))}
  assert.ok(p.rest>0&&fell>25&&fell/60<p.max-.4,'it lands with time to lie there');
  const [x,y]=[p.x,p.y];for(let i=0;i<30;i++)F.drift(p,1/60);assert.ok(Math.hypot(p.x-x,p.y-y)<2,'a feather on the floor stays put');
  assert.ok(Math.hypot(p.x-400,p.y-300)<230,'none cross the kitchen');
 }
 assert.ok(top>40&&top<190);
 assert.equal(F.shed({x:0,y:0,n:1,coat:'turkey',random:dice(3)})[0].coat,'hen');
});
test('a bonked hen posts plain facts, faces the room and flaps all the way',()=>{
 const b={id:9,type:'heavy',chickSkin:'knight',r:24,face:3.1,color:'#ffdb76',hp:0,meleeUntil:[1],shove:{x:1},fx:{a:1}};
 const facts=F.parcel(b);assert.deepEqual(JSON.parse(JSON.stringify(facts)),{type:'heavy',chickSkin:'knight',color:'#ffdb76',r:24,face:3.1});
 const g=F.ghost(facts,70001);assert.ok(g.chick&&g.startled===1&&g.id===70001&&Math.sin(g.face)>.8,'her face is to the camera');
 for(let i=0;i<60;i++){F.flap(g,i/60);assert.ok(g.flutter>=0&&g.flutter<=1&&g.flash>=0)}
 assert.equal(g.flash,0);
});
test('big swings send small hens over the wall, never the mother hen',()=>{
 const hen={type:'hen'},heavy={type:'heavy'},mother={broodBoss:true,broodQueen:true};
 assert.equal(F.throwOf(hen,{power:1,roll:.2}).sky,false);assert.equal(F.throwOf(hen,{power:1.6,roll:.2}).sky,true);
 for(let i=0;i<20;i++)assert.equal(F.throwOf(mother,{power:1.6,roll:i/20}).sky,false);
 assert.ok(F.throwOf(heavy).speed<F.throwOf(hen).speed);
 // Every star carries a real word or none at all, and is gone within half a second.
 for(let w=-1;w<F.WORDS.length;w++){const s=F.star(1,2,40,w);assert.ok(s.life<=.5&&s.life===s.max)}
 assert.ok(F.WORDS.every(w=>/^[A-Z]+!$/.test(w)));
});
test('a calm star holds still while a lively one pops',()=>{
 const draw=(flash,still,age)=>{const calls=[];const c=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>calls.push([k,...a]),set:(o,k,v)=>(o[k]=v,true)});
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:90}):o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})};
  const s=F.star(0,0,40,-1);s.life=s.max-age;F.drawStar(c,s,flash,still);delete globalThis.document;return {size:calls.find(k=>k[0]==='drawImage')[4],lines:calls.filter(k=>k[0]==='lineTo').length}};
 assert.notEqual(draw(true,false,.01).size,draw(true,false,.05).size);
 assert.equal(draw(false,false,.01).size,draw(false,false,.05).size);assert.equal(draw(true,true,.01).size,draw(true,true,.05).size);
 assert.ok(draw(true,false,.05).lines>0);assert.equal(draw(false,false,.05).lines,0);
});
