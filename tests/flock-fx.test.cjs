const {test}=require('node:test'),assert=require('node:assert/strict'),F=require('../game/flock-fx.js');
const dice=n=>()=>{n=(n*16807)%2147483647;return n/2147483647};
const ROOM={left:80,right:1200,top:90,bottom:700};
test('feathers burst out, drift down like leaves and are soon gone',()=>{
 const list=F.shed({x:400,y:300,n:40,dir:0,coat:'rooster',random:dice(7)});
 assert.equal(list.length,40);assert.ok(new Set(list.map(p=>p.shape)).size===4);
 assert.ok(list.every(p=>p.coat==='rooster'&&p.life<=2.9));
 const down=list.filter(p=>p.life<.9);assert.ok(down.length>=16&&down.every(p=>p.life>=.4),'a puff of down goes with every burst');
 let top=0;
 for(const p of list){
  let t=0,fell=0,x=0,y=0;const flown=p.life;
  for(;p.life>0;t+=1/60){p.life-=1/60;F.drift(p,1/60,ROOM);top=Math.max(top,p.z);if(!fell&&p.rest)fell=t;if(p.rest&&p.rest<.4)[x,y]=[p.x,p.y];assert.ok(p.z>=0&&[p.x,p.y,p.z,p.rot].every(Number.isFinite))}
  assert.ok(Math.hypot(p.x-400,p.y-300)<230,'none cross the kitchen');
  if(flown<.9)continue;
  assert.ok(fell>.4&&fell<1.75,'they hang about in the air, not for ever');assert.ok(t-fell>.25&&t-fell<1.15,'then lie a moment and go');
  if(p.rest>.4)assert.ok(Math.hypot(p.x-x,p.y-y)<2,'a feather on the floor stays put');
 }
 assert.ok(top>40&&top<190);
 assert.equal(F.shed({x:0,y:0,n:1,coat:'turkey',random:dice(3)})[0].coat,'hen');
});
test('feathers stay on the floor and off the walls',()=>{
 for(const [x,y,dir] of [[90,96,-2.4],[1190,96,-.7],[640,92,-Math.PI/2],[1190,690,.7]])for(const p of F.shed({x,y,n:30,dir,random:dice(9)})){
  for(let i=0;i<180;i++)F.drift(p,1/60,ROOM);
  assert.ok(p.x>=ROOM.left-2&&p.x<=ROOM.right+2&&p.y>=ROOM.top-2&&p.y<=ROOM.bottom+2,`${p.x|0},${p.y|0}`);
 }
});
test('there are never more feathers than the floor has room for, and fewer on a phone',()=>{
 assert.ok(F.ROOM.small<=F.ROOM.big*.6&&F.ROOM.big<=100);
 for(const room of Object.values(F.ROOM)){
  const parts=[{kind:'spark',life:1}];
  for(let k=0;k<30;k++){
   const n=room>>1;F.sweep(parts,n,room);const fresh=F.shed({x:300,y:300,n,random:dice(k+2)});parts.push(...fresh);
   assert.ok(parts.filter(p=>p.kind==='feather'&&p.life>0).length<=room);assert.ok(fresh.every(p=>p.life>0),'the newest burst always shows');
   if(k%2)for(const p of parts)if(p.kind==='feather')F.drift(p,.5,ROOM);
  }
  assert.equal(parts[0].life,1,'nothing else is swept up');
 }
 // Those on the floor go before those in the air.
 const lying={kind:'feather',life:1,rest:1},up={kind:'feather',life:1,rest:0};F.sweep([up,lying],1,2);assert.ok(!lying.life&&up.life);
});
test('on a small screen each feather is drawn once, without the shadow nobody could see',()=>{
 const up=()=>F.shed({x:300,y:300,n:12,random:dice(4)}).filter(p=>p.shape).map(p=>Object.assign(p,{z:30,life:1}));
 const big=painted(up(),null),small=painted(up(),null,true);
 assert.equal(big.air.length,12);assert.equal(small.air.length,6);assert.equal(small.floor.length,0);
});
test('when several hens go at once, every one of them leaves in a puff',()=>{
 for(const [room,size,least] of [[F.ROOM.big,26,7],[F.ROOM.small,13,3]]){
  const parts=[],bursts=[];
  for(let k=0;k<8;k++){F.sweep(parts,size,room);const fresh=F.shed({x:100+k*90,y:300,n:size,random:dice(k+5)});bursts.push(fresh);parts.push(...fresh);}
  const left=bursts.map(b=>b.filter(p=>p.life>0).length);
  assert.ok(Math.min(...left)>=least,left.join());assert.equal(left.at(-1),size);assert.ok(left.reduce((a,b)=>a+b)<=room);
 }
});
// Where each feather is painted, and in which of the two passes.
function painted(parts,scene,small){
 const zones=F.warnings(scene),put=low=>{const out=[];let at=null;
  const c=new Proxy({globalAlpha:1,getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),setTransform:(...m)=>{at=m},drawImage:(...a)=>out.push({x:at[4],y:at[5],wide:Math.hypot(at[0],at[1])*a[7],alpha:c.globalAlpha})},{});
  F.paint(c,parts,low,zones,small);return out};
 const make=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({getContext:make})};const r={floor:put(true),air:put(false)};delete globalThis.document;return r;
}
const over=(x,y,o={})=>({kind:'feather',x,y,z:3,rest:0,life:1,max:1,size:1,rot:0,sway:0,flip:1,shape:2,tone:0,coat:'hen',...o});
test('no feather is painted over a hen winding up or a boss warning',()=>{
 const hen={x:300,y:300,r:16},boss={x:700,y:400,r:55,id:'roast'};
 const calm=painted([over(300,290)],{hens:[hen]});assert.deepEqual([calm.floor.length,calm.air.length],[0,1],'a calm hen can have one on her head');
 for(const [name,scene,x,y] of [
  ['a peck',{hens:[{...hen,peckWind:.5}]},300,290],['a grudge',{hens:[{...hen,act:{kind:'cross',step:'puff'}}]},300,285],
  ['a leap',{hens:[{...hen,face:0,act:{kind:'cross',step:'wind'}}]},410,305],['a pile on',{hens:[{...hen,act:{kind:'pile',step:'jump',tx:500,ty:500}}]},500,500],
  ['an egg',{hens:[],fury:{eggs:[{x:200,y:200,z:40,tx:240,ty:260}]}},240,262],
  ['a charge',{hens:[boss],boss:{...boss,state:'tell'}},700,350],['a landing',{hens:[boss],boss:{...boss,state:'air',mark:{x:450,y:500}}},500,520]
 ]){const p=painted([over(x,y)],scene);assert.equal(p.air.length,0,name);assert.equal(p.floor.length,1,name+' keeps its feather, underneath');}
 assert.deepEqual(F.warnings(undefined),[]);
});
test('feathers are a quarter smaller than they were, and dimmer than the hen they came off',()=>{
 const [f]=painted([over(300,290,{rest:.5,z:0})],{hens:[]}).floor;assert.ok(f.wide>136*.24&&f.wide<=136*.36*.76,'drawn '+f.wide);
 const light=h=>[1,3,5].reduce((t,i)=>t+parseInt(h.slice(i,i+2),16),0)/3,hen=/hen:\['(#\w+)'/.exec(require('node:fs').readFileSync(require('node:path').join(__dirname,'../game/armour.js'),'utf8'))[1];
 for(const coat of ['hen','queen'])for(const [base,tip] of F.COATS[coat]){assert.ok(light(base)<light(hen)-10,base+' is a shade under '+hen);assert.ok(light(tip)<light(base));}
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
