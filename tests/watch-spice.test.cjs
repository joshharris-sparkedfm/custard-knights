'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const H=require('../game/horde.js'),R=require('../game/watch-records.js'),P=require('../game/preferences.js'),root=path.resolve(__dirname,'..');
const ctx={CKHorde:H,Image:class{}};vm.runInNewContext(fs.readFileSync(path.join(root,'game/oven-watch.js'),'utf8'),ctx);const W=ctx.CKWatch;
const ID='8c6c637a-130a-4d73-b79b-fa1cee3df19a';
function game(spice,seed=136){const g={roundId:ID,grid:[],ents:Array.from({length:4},(_,i)=>({id:i,human:i?0:1,hitSet:[]}))};W.reset(g,seed);if(spice!==undefined)g.horde.spice=spice;return g}
function clear(s){const out=[],n=s.wave;H.start(s);while(s.pending){s.spawnIn=0;out.push(H.hatch(s));s.hens=[]}s.boss=null;H.tick(s,.01);a.equal(s.completed,n);return out}
test('Mild is the watch as it always was, down to the bird',()=>{
 for(const spice of [undefined,0])for(let n=1;n<=15;n++){
  const s=game(spice).horde;s.wave=n;const w=H.now(s);
  a.equal(w.total,4+n*2);a.equal(w.cap,5+n);a.ok(Math.abs(w.interval-Math.max(.34,1.36-n*.073)*(n%5?1:1.34))<1e-9);
 }
});
test('hotter means more hens sooner, never tougher ones, and the lessons stay on their own waves',()=>{
 for(let n=1;n<=15;n++){
  const [m,h,x]=[0,1,2].map(k=>H.wave(n,null,H.SPICES[k]));
  a.ok(m.total<h.total&&h.total<x.total,'wave '+n);a.ok(m.interval>=h.interval&&h.interval>=x.interval);
  a.deepEqual([h.boss,x.boss],[m.boss,m.boss]);a.deepEqual([h.warning,x.warning],[m.warning,m.warning]);
 }
 for(let n=16;n<=99;n++)a.deepEqual(H.wave(n,null,H.SPICES[2]),H.wave(n));
 for(const spice of [0,1,2])for(const seed of [3,136,546199,2718281]){
  const s=game(spice,seed).horde;for(let n=1;n<=5;n++){
   const boards=H.forecast(s),birds=clear(s),of=t=>birds.filter(b=>b.type===t);
   a.equal(of('runner').length>0,n>=3);a.equal(of('heavy').length>0,n>=4);a.equal(birds.some(b=>b.bundle),n===4);
   a.ok(birds.every(b=>b.max===({hen:1,runner:2,heavy:3})[b.type]));
   a.equal(boards.reduce((t,r)=>t+r.total,0),birds.length);
  }
 }
});
test('a saved break keeps its heat, and one from before the choice comes back Mild',()=>{
 for(const spice of [0,1,2]){
  const g=game(spice),s=g.horde;while(s.wave<4)clear(s);
  const raw=W.pack(g),back=W.unpack(raw);a.ok(back);a.equal(back.state.spice,spice);a.deepEqual(H.forecast(back.state),H.forecast(s));
  a.equal(H.now(back.state).total,H.now(s).total);a.equal('spice' in JSON.parse(raw),spice>0);
  for(const bad of [3,-1,1.5,'1',null])a.equal(W.unpack(JSON.stringify({...JSON.parse(raw),spice:bad})),null);
 }
 const old={v:1,id:ID,wave:4,seed:99,next:20,oven:36,wood:6,earned:15,kills:24,builds:2,repairs:0,stokes:0,sites:[0,0,11,6,0,0],books:[null,null],crew:[[1,9,2,0],[0,5,0,0],[0,5,0,0],[0,5,0,0]]};
 const back=W.unpack(JSON.stringify(old));a.equal(back.state.spice,0);a.equal(H.now(back.state).total,12);
});
test('each heat keeps its own marks and old marks stay with Mild',()=>{
 const old=R.normalize({v:1,best:[{wave:15,foes:300},{wave:9,foes:80}],watches:4,nights:0,seen:['z']});
 a.equal(old.best[0].wave,15);a.equal(old.hot[0].wave,0);
 const hot=R.apply(old,{id:'a',players:1,wave:7,foes:90,night:false,spice:1});
 a.deepEqual([hot.before,hot.beaten],[0,true]);a.deepEqual([0,1,2].map(k=>R.rows(hot.table,k)[0].wave),[15,7,0]);
 const mild=R.apply(hot.table,{id:'b',players:1,wave:12,foes:90,night:false});a.deepEqual([mild.before,mild.beaten],[15,false]);
 a.deepEqual(R.normalize(JSON.parse(JSON.stringify(mild.table))),mild.table);
});
test('a hotter oven pays more, and never less than Mild at any point',()=>{
 for(let n=0;n<=15;n++){const pay=[0,1,2].map(k=>H.earnings({spice:k,completed:n,phase:n===15?'won':'lost'}));a.ok(pay[0]<=pay[1]&&pay[1]<=pay[2]);if(n===15)a.deepEqual(pay,[30,38,45])}
 a.deepEqual([0,1,2].map(k=>H.earnings({spice:k,completed:20,night:{}})),[16,16,16]);
});
test('the choice is remembered, and damage falls back to Hot',()=>{
 for(const n of [0,1,2])a.equal(P.config({spice:n},[],[]).spice,n);for(const bad of [undefined,3,'0',null,NaN])a.equal(P.config({spice:bad},[],[]).spice,1);
});
test('the bell comes early only when nobody can buy anything',()=>{
 const s=game(0).horde;a.ok(H.build(s,s.sites[2]));a.equal(s.time,25);a.ok(H.build(s,s.sites[3]));a.equal(s.wood,0);a.equal(s.time,8);
 const saving=game(0).horde;H.build(saving,saving.sites[2]);H.tick(saving,3);a.equal(saving.time,22);
 const late=game(0).horde;late.time=5;H.build(late,late.sites[2]);H.build(late,late.sites[3]);a.equal(late.time,5);
 const pick=game(0).horde;pick.wave=6;pick.time=30;pick.wood=3;H.build(pick,pick.sites[0]);a.equal(pick.time,30);
});
test('hot hens bolt from the hatch and some fall over. Mild hens walk',()=>{
 const noop=()=>{},run=spice=>{const g=game(spice),s=g.horde,seen=[],fell=new Set();for(const e of g.ents)e.x=-900;
  const watch=W.install({alive:()=>false,angle:()=>0,sound:noop,spark:noop,music:noop,float:(x,y,t)=>seen.push(t)});
  H.start(s);let first;for(let f=1;f<600;f++){watch.step(g,1/60);for(const b of s.hens){if(b.stun>0)fell.add(b.id);if(!first&&b.x<930)first=f}}
  return {first,fell:[...fell],whoops:seen.filter(t=>t==='Whoops!').length};};
 const mild=run(0),hot=run(1);a.deepEqual(mild.fell,[]);a.equal(mild.whoops,0);a.ok(hot.first<mild.first*.65,hot.first+' v '+mild.first);
 a.ok(hot.fell.length>=1&&hot.fell.every(id=>id%4===2));a.equal(hot.whoops,hot.fell.length);
});
test('the page offers the choice where a watch starts and passes it all the way through',()=>{
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const id of ['quickRoute','party'])a.match(page.slice(page.indexOf('<div id="'+id+'"'),page.indexOf('<div id="'+id+'"')+9000),/data-k="spice"/);
 a.match(page,/replaceId=null,spice=cfg\.spice\)/);a.match(page,/G\.horde\.spice=spice/);a.match(page,/night:!!s\.night,spice:s\.spice/);a.match(page,/start\(!!G\?\.horde,null,null,G\?\.horde\?\.spice\)/);a.doesNotMatch(page,/cfg\.spice=checkpoint/);
});
test('arrow keys and a pad treat the heat row as one step, on a wide screen and on a phone',()=>{
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
 const at=page.indexOf('function menuNav('),code=page.slice(at,page.indexOf('\nfunction menuActivate',at));
 const walk=(boxes,from,keys)=>{
  const doc={activeElement:null},row={rect:boxes.row},els=[];
  row.getBoundingClientRect=()=>row.rect;
  const make=(name,rect,o={})=>{const el={name,tagName:'BUTTON',parentElement:null,getBoundingClientRect:()=>rect,focus:()=>{doc.activeElement=el},scrollIntoView(){},
   matches:q=>q==='summary'&&!!o.summary,closest:q=>q==='#quickRoute .heat'?o.heat?row:null:q==='details:not([open])'&&(o.hidden||o.summary)?{}:null};els.push(el);return el};
  for(const [name,rect,o] of boxes.items)make(name,rect,o);
  const heat=els.filter(e=>e.closest('#quickRoute .heat'));row.querySelectorAll=()=>heat;row.querySelector=()=>heat[1];
  const c={document:doc,visibleScreen:()=>({id:'quickRoute'}),menuControls:()=>els,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};
  require('node:vm').createContext(c);require('node:vm').runInContext(code,c);doc.activeElement=els.find(e=>e.name===from);
  return keys.map(k=>{c.menuNav(...{D:[0,1],U:[0,-1],L:[-1,0],R:[1,0]}[k]);return doc.activeElement.name}).join(' ');};
 const box=(left,top,width,height=40)=>({left,top,width,height,right:left+width,bottom:top+height});
 const wide={row:box(71,420,520),items:[['start',box(71,290,520,58)],['horde',box(71,358,520,58)],['mild',box(170,420,130),{heat:1}],['hot',box(306,420,130),{heat:1}],['extra',box(442,420,149),{heat:1}],['custom',box(71,470,520,58)],['cup',box(71,538,520,58)],['modes',box(71,610,520,30),{summary:1}],['chip',box(71,650,120),{hidden:1}]]};
 a.equal(walk(wide,'start',[...'DDRRLLDDDUUUUU']),'horde hot extra extra hot mild custom cup modes cup custom hot horde start');
 const phone={row:box(160,245,534),items:[['start',box(160,202,264)],['horde',box(431,202,264)],['mild',box(250,245,133),{heat:1}],['hot',box(389,245,130),{heat:1}],['extra',box(525,245,170),{heat:1}],['custom',box(160,292,264)],['cup',box(431,292,264)],['modes',box(160,346,534,30),{summary:1}],['chip',box(160,390,120),{hidden:1}]]};
 a.equal(walk(phone,'start',[...'RDDLRDUU']),'horde hot custom custom cup modes hot start');
});
