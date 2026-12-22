'use strict';
// A slow player stood against Steve's cage and swung twenty times for nothing.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=require('../game/mass-battle.js'),C=require('../game/campaign.js');
const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/\r/g,'');
const cut=(from,to)=>{const i=page.indexOf(from),j=page.indexOf(to,i+from.length);assert.ok(i>0&&j>i,from);return page.slice(i,j);};

function scene(){
 const q={c:9,r:8,x:380,y:420},g={campaign:true,clock:5,ents:[],floaters:[],bombs:[],bees:[],grid:Array.from({length:18},()=>Array(32).fill('.')),crateHp:{265:3},stats:{swings:{h:0},heavies:0,stabs:0,bashes:0,swingHits:{h:0}}};
 g.grid[8][9]='x';
 const labels=g.floaters,c={Math,Number,T:40,OY:80,COLS:32,ROWS:18,G:g,COMBAT:M.combat,SWINGS:M.combat.swords,CREAM:'',CUST:'',INK:'',hitsLanded:9,labels,
  ADVENTURE:{campaign:{target:()=>g.grid[8][9]==='x'?q:null}},alive:e=>!e.dead,isAlly:(a,b)=>a.team===b.team,sizeMul:()=>1,reach:()=>46,hb:()=>'h',isMine:()=>true,
  clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),tcol:x=>Math.floor(x/40),trow:y=>Math.floor((y-80)/40),
  sfx(){},hurt(){c.hurts=(c.hurts||0)+1;},swingArc:()=>[-1,1],blockedFrom:()=>false,isBoss:()=>false,
  hitCrate:(col,row)=>{if(g.grid[row]?.[col]!=='x')return false;if(--g.crateHp[row*32+col]<=0)g.grid[row][col]='.';return true;}};
 vm.runInNewContext(cut('function storyTarget','const cannonTile')+cut('function doHit','function hitCrate')+'\nfunction strike(e,dt){\n'+cut('  if(e.swing>0){ e.swing-=dt;','\n')+'\n}\nfunction turn(e,inp,mx,my,len,dt){\n'+cut('  e.aiming=Number.isFinite(inp.faceTo);','\n  const tile=')+'\n}',c);
 const knight=(x,y,face,more)=>{const e={id:g.ents.length,human:1,team:'red',x,y,face,vx:0,vy:0,r:22,swing:0,charge:0,hp:3,fx:{},protect:0,inv:0,hitSet:[],...more};g.ents.push(e);return e;};
 // The mouse can point anywhere while the swing plays.
 const swing=(e,kind='light',mouse=e.face)=>{c.turn(e,{faceTo:mouse},0,0,0,1/60);c.startSwing(e,kind);for(let i=0;i<60&&e.swing>0;i++){c.turn(e,{faceTo:mouse},0,0,0,1/60);c.strike(e,1/60);}};
 return {c,g,q,knight,swing,get labels(){return g.floaters.map(f=>f.text);}};
}
test('a swing beside a cage turns to face it and counts, wherever the knight or the mouse pointed',()=>{
 for(const [x,y] of [[340,420],[418,420],[380,382],[380,458],[348,386]])for(const face of [0,1.6,3.1,-1.6]){
  const s=scene(),e=s.knight(x,y,face);s.swing(e);
  assert.equal(s.g.crateHp[265],2,`from ${x},${y} facing ${face}`);
  assert.deepEqual(s.labels,[]);
 }
 const s=scene(),e=s.knight(425,420,0);for(let i=0;i<3;i++)s.swing(e);
 assert.equal(s.g.grid[8][9],'.','three swings open it');
 s.swing(e);assert.deepEqual(s.labels,[],'an open cage asks for nothing');
});
test('a swing that falls short of the cage says so, once, and a far one stays quiet',()=>{
 const s=scene(),e=s.knight(475,420,0);s.swing(e);
 assert.equal(s.g.crateHp[265],3);assert.deepEqual(s.labels,['STEP CLOSER']);
 assert.ok(s.g.floaters[0].y>e.y+40,'below the knight, clear of the goal panel');
 e.x=475;e.swing=0;s.swing(e);assert.deepEqual(s.labels,['STEP CLOSER'],'a second miss replaces the first');
 const far=scene();far.swing(far.knight(700,420,0));assert.deepEqual(far.labels,[]);
});
test('a rival in reach keeps the ordinary fight: no turn, no sign',()=>{
 const s=scene(),e=s.knight(425,420,0),foe=s.knight(470,420,3,{human:0,team:'blue'});
 s.swing(e);assert.equal(e.face,0);assert.equal(s.c.hurts,1);assert.equal(s.g.crateHp[265],3);assert.deepEqual(s.labels,[]);
 foe.dead=true;s.swing(e);assert.equal(s.g.crateHp[265],2,'and the cage is next once he is down');
});
test('outside Story, and for bots, a swing is left alone',()=>{
 const s=scene();s.g.campaign=false;const e=s.knight(425,420,0);s.swing(e);assert.equal(e.face,0);assert.equal(s.g.crateHp[265],3);
 const b=scene(),bot=b.knight(425,420,0,{human:0});b.swing(bot);assert.equal(bot.face,0);assert.equal(b.g.crateHp[265],3);
});
test('the campaign names each must-hit target while it stands',()=>{
 const save=C.normalize({});for(const n of C.nodes)save.results[n.id]={spoons:[true,false,false],attempts:1,best:100,assisted:false};
 for(const [id,cell] of [['banquet',[18,8]],['steve',[9,8]],['guard',null]]){
  const c=C.create({storage:null});c.restore(save);assert.equal(c.target(),null);
  const g={roundId:'t',ents:[{id:0,human:1,hp:3,fx:{}}],flows:new Map()};c.begin(id,g,{makeKnight:o=>({fx:{},...o}),redraw(){}});
  const q=c.target();assert.deepEqual(q&&[q.c,q.r],cell,id);
  if(q){g.grid[q.r][q.c]='.';assert.equal(c.target(),null,id+' opened');}
 }
 const c=C.create({storage:null});c.restore(save);const g={roundId:'t',ents:[{id:0,human:1,hp:3,fx:{}}],flows:new Map()};
 c.beginFinale(g,{makeKnight:o=>({fx:{},...o}),redraw(){}});assert.deepEqual([c.target().c,c.target().r],[24,10],'the sluice jam');
});
