'use strict';
// The first five minutes, for somebody who has never seen the game. Whole matches are played here with a knight nobody is holding.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('./arena-sim.cjs'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html');
const block=start=>{const a=page.indexOf(start);assert.ok(a>=0,'missing '+start);return page.slice(a,page.indexOf('\n}',a)+2);};
const line=start=>{const l=page.split('\n').find(l=>l.startsWith(start));assert.ok(l,'missing '+start);return l;};
const hold={},arena=S.open(undefined,code=>code.replace('function humanInput(n,ent){','function humanInput(n,ent){return globalThis.__press(n);')+'\n;globalThis.__left=()=>keysLeft();');
arena.world.__press=n=>({mx:0,my:0,atk:false,dash:false,block:false,heavy:false,faceTo:null,...hold[n]});
const left=()=>arena.world.__left(),press=(what,seconds=.1,n=1)=>{hold[n]=what;run(seconds);delete hold[n];};
function match(seed,{mode='ffa',players=1,map=S.maps[seed%6],diff='easy',size='classic'}={}){
 arena.random(S.seeded(seed));Object.assign(arena.cfg,{players,map,mode,diff,length:180,chaosSpeed:'normal',teamSplit:false,arenaSize:size,bots:'full'});
 arena.newGame(false);arena.initArenaChaos();return arena.G;
}
const run=(seconds,each)=>{for(let f=0;f<seconds*60;f++){arena.update(1/60);each?.();}};

/* ---------- 1. nobody is knocked out while they read the keys ---------- */
test('until somebody presses something nobody aims at them and nothing hurts them, for twelve seconds',()=>{
 for(const mode of ['ffa','teams','hotpie'])for(let seed=1;seed<=6;seed++){
  const G=match(seed,{mode}),me=G.ents.find(e=>e.human);
  run(11.9,()=>{assert.equal(me.hp,3,mode+' '+seed);assert.ok(!me.dead&&!me.falling&&!me.hot);assert.ok(!G.ents.some(e=>!e.human&&e.ai.target===me),mode+' '+seed+' at '+G.clock.toFixed(1));});
 }
});
test('the hot pie never starts in the hands of somebody still reading',()=>{
 for(let seed=1;seed<=30;seed++){const G=match(seed,{mode:'hotpie'}),me=G.ents.find(e=>e.human);run(6);assert.ok(G.hot.round||G.hot.holder,'it is out');assert.ok(!me.hot,'seed '+seed);}
});
test('it is over at twelve seconds, or at the first press if that is sooner',()=>{
 let late=0;for(let seed=1;seed<=12;seed++){const G=match(seed),me=G.ents.find(e=>e.human);run(20);if(G.ents.some(e=>!e.human&&e.ai.target===me)||me.hp<3||me.deaths)late++;}
 assert.ok(late>=6,'after twelve seconds they are fair game: '+late+' of 12');
 for(const what of [{my:-1},{atk:true},{block:true},{dash:true},{heavy:true}]){const key=Object.keys(what)[0];
  const G=match(3,{diff:'medium'}),me=G.ents.find(e=>e.human);run(5);press(what);
  assert.ok(me.protect<=0,key+' ends it');let aimed=false;run(2,()=>{aimed||=G.ents.some(e=>!e.human&&e.ai.target===me);});assert.ok(aimed,key+' and they are in the fight');
 }
});
test('pressing at once leaves the two seconds everybody gets',()=>{
 const G=match(5),me=G.ents.find(e=>e.human);press({mx:1},1);assert.ok(me.protect>.9&&me.protect<1.1);
});
test('on a sofa each person is left alone until they press something of their own',()=>{
 let one=0;for(let seed=1;seed<=8;seed++){
  const G=match(seed,{players:2}),[a,b]=G.ents.filter(e=>e.human);run(1);press({mx:1},.2);
  run(10,()=>{if(G.ents.some(e=>!e.human&&e.ai.target===a))one++;assert.ok(!G.ents.some(e=>!e.human&&e.ai.target===b));});assert.equal(b.hp,3);
 }
 assert.ok(one>600,'the one who is playing has company');
});
test('never online, never after a knockout, and never in Horde, Story or practice',()=>{
 const rule=vm.runInNewContext('var NET={role:null},G={clock:3};'+line('const READING=')+line('const reading=').replace('const ','var ')+'({reading,G,NET})');
 const e={human:1,deaths:0};assert.equal(rule.reading(e),true);
 rule.NET.role='host';assert.equal(rule.reading(e),false,'a host never favours their own sofa');rule.NET.role=null;
 assert.equal(rule.reading({...e,deaths:1}),false);assert.equal(rule.reading({human:0,deaths:0}),false);
 for(const k of ['horde','campaign','practice','demo']){rule.G[k]=true;assert.equal(rule.reading(e),false,k);rule.G[k]=false;}
 rule.G.clock=12;assert.equal(rule.reading(e),false);
});
test('somebody on their own starts in the emptiest corner, whoever else is where',()=>{
 for(const map of S.maps)for(const size of ['classic','roomier'])for(let seed=1;seed<=8;seed++){
  const G=match(seed,{map,size}),me=G.ents.find(e=>e.human),room=p=>G.spawns.map(q=>Math.hypot(q.x-p.x,q.y-p.y)).sort((a,b)=>a-b)[2];
  assert.ok(room(me)>=Math.max(...G.spawns.map(room))-1,map+' '+seed);
  assert.equal(new Set(G.ents.map(e=>e.x+','+e.y)).size,8,'and nobody shares a mark');
 }
 const corners=new Set();for(let seed=1;seed<=24;seed++){const e=match(seed,{map:'courtyard'}).ents.find(e=>e.human);corners.add(e.x+','+e.y);}assert.equal(corners.size,4,'any of the four');
});
test('the key card waits until they have moved and swung, or fifteen seconds',()=>{
 let G=match(4,{map:'courtyard'});run(14.5);assert.ok(left()>0,'still up for somebody reading');run(.6);assert.ok(left()<=0);
 G=match(4,{map:'courtyard'});const me=G.ents.find(e=>e.human);press({mx:1},1);run(1);assert.ok(!me.dead);assert.ok(left()>0,'moved, but not swung');
 press({atk:true});assert.ok(left()>.4&&left()<.8,'now it can go');run(.8);assert.ok(left()<=0);
 // Two on a sofa share one card, so it waits for both.
 G=match(4,{players:2,map:'courtyard'});press({mx:1,atk:true},.5);run(1);assert.ok(left()>5);press({mx:1,atk:true},.5,2);run(1);assert.ok(left()<=0);
});
test('the key card moves out from over the person it is for, and stays put for everybody else',()=>{
 const G={clock:0,ents:[]},me={x:640,y:300,human:1},pal={x:640,y:300,human:0},nil=()=>{},ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):t[k]??nil,set:()=>true});
 const c={G,ctx,NET:{},INPUT:'keys',HUD_H:720,hudS:1,hudX:0,hudY:0,offX:0,offY:0,scale:1,NUN:'',CUST:'',CREAM:'',Math,quickKeys:()=>[['A','Move'],['B','Swing']],footTip:()=>({x:640,k:1}),headTop:e=>e.y-60,isMine:e=>!!e.human,clamp:(v,l,h)=>Math.min(h,Math.max(l,v)),lgrad:nil,rr:nil,hudPx:n=>n,enlarge:nil,keysLeft:()=>5,me,pal};
 vm.createContext(c);vm.runInContext(block('function drawKeyBar('),c);const draw=who=>{vm.runInContext('drawKeyBar(['+who+'],"",0)',c);return G.helpY;};
 const low=draw('me');assert.ok(low>600,'along the bottom');me.y=200;assert.equal(draw('me'),low,'it does not wander');
 me.y=low+20;const up=draw('me');assert.ok(Math.abs(up-me.y)>90,'out from over them');me.y=300;pal.y=up;assert.equal(draw('pal'),up,'a passing bot moves nothing');
});
