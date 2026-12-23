'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../game/roster.js'),P=require('../game/preferences.js'),Controls=require('../game/controls.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
const fn=name=>source.split('\n').find(l=>l.startsWith('function '+name+'('));
const part=(from,to)=>{const a=source.indexOf(from);assert.ok(a>=0,from);return source.slice(a,source.indexOf(to,a));};
const TEAMS=['teams','heist','flags'];

test('a full house is dealt exactly as it always was',()=>{
 for(let h=1;h<=8;h++)for(const teams of [false,true])for(const split of [false,true]){
  const p=R.plan({humans:h,teams,split});
  assert.deepEqual(p.slots,[0,1,2,3,4,5,6,7]);assert.equal(p.small,false);
  const was=Array.from({length:h},(_,n)=>teams&&split?(n%2?4+(n-1)/2:n/2):n);
  assert.deepEqual(p.seats,was);assert.equal(R.line(p),'');
 }
 assert.deepEqual(R.larder(R.plan({humans:2})),{gap:1,most:4});
 assert.equal(R.plan({humans:0,bots:'none'}).knights,8);assert.equal(R.plan({humans:2,bots:'loads'}).small,false);
});
test('just us means no bots, unless a side would be short',()=>{
 for(let h=2;h<=8;h++){const p=R.plan({humans:h,bots:'none'});assert.equal(p.bots,0);assert.equal(p.knights,h);}
 for(let h=1;h<=8;h++)for(const split of [false,true]){
  const p=R.plan({humans:h,bots:'none',teams:true,split,mode:'teams'});
  assert.equal(p.bots,h%2);assert.equal(p.slots.filter(s=>s<4).length,p.slots.filter(s=>s>3).length);
  if(h>1)assert.ok(p.seats.some(s=>s<4)&&p.seats.some(s=>s>3),'people face each other');
 }
 assert.equal(R.plan({humans:1,bots:'none'}).knights,2);
 const heist=R.plan({humans:2,bots:'none',teams:true,mode:'heist'});
 assert.equal(heist.knights,4);assert.match(R.line(heist),/two a side/);
 assert.equal(R.line(R.plan({humans:2,bots:'none'})),'Just the two of you.');
 assert.equal(R.line(R.plan({humans:1,bots:'none'})),'You against one bot.');
});
test('a few always leaves at least one bot and even sides',()=>{
 for(let h=1;h<8;h++){const p=R.plan({humans:h,bots:'few'});assert.ok(p.bots>=1&&p.knights<=8,h+' people');}
 for(let h=1;h<=4;h++)for(const split of [false,true]){
  const p=R.plan({humans:h,bots:'few',teams:true,split});
  assert.ok(p.bots>=1);assert.equal(p.slots.filter(s=>s<4).length,p.knights/2);
  for(const s of p.seats)assert.ok(p.slots.includes(s));
 }
});
test('the choice is remembered and nonsense falls back to a full house',()=>{
 const read=v=>P.config(v,['ffa'],['bog']).bots;
 assert.equal(read({}),'full');assert.equal(read({bots:'none'}),'none');assert.equal(read({bots:'few'}),'few');
 for(const bad of ['lots',0,null,true,['none']])assert.equal(read({bots:bad}),'full');
});

// The shipped arenas and the shipped match builder, with drawing left out.
function page(cfg,NET={role:null,players:[]},seats=null){
 const c={CKTeamMarks:require('../game/team-marks.js'),CKRoster:R,CKPreferences:P,CKControls:Controls,cfg:{players:1,mode:'ffa',map:'courtyard',diff:'medium',length:180,chaosSpeed:'normal',arenaSize:'classic',teamSplit:false,bots:'full',...cfg},
  NET,SEATS:seats,CUP:null,G:null,practice:null,firstFight:null,firstFightLaunching:false,BONK:null,sfxMixer:null,arenaTaps:new Set(),warningCueKeys:null,CUST:'#FFD23F',PINK:'#FF8FB1',crypto:{randomUUID:()=>'id'},
  HUD_W:1280,COLS:32,ROWS:18,OY:80,W:1280,H:800,T:40,SOLID:new Set(['#','h','w','x']),DIFFS:{medium:{react:1}},NAMES:Array.from({length:12},(_,i)=>'Bot '+i),
  heraldStage:{clear(){}},heraldHush(){},stopBonk(){},clearBanner(){},endRareEvent(){},drawBg(){},applyKit(){},setArenaGeometry(s){c.size=s;},arenaSize:v=>v==='roomier'?'roomier':'classic',cupAllowsPeer:()=>true,loadProfile:()=>({}),seatLook:()=>({}),localName:()=>'',myName:()=>'Host',
  rand:(a,b)=>a+Math.random()*(b-a),pick:a=>a[Math.floor(Math.random()*a.length)],shuffle:a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])};
 vm.createContext(c);
 const consts=[part('const MAPS={','const THEMES={'),part('const THEMES={','const FFA_COLS='),part('const FFA_COLS=','const NAMES='),part('const MODES={','const isTeams='),part('const isTeams=','const raceRank='),part('const KITS=','const MAYHEM='),part('const CAPES=','const EXTRA_COLS=')];
 vm.runInContext(consts.join('\n').replace(/^const /gm,'var ')+'\n'+part('function buildGrid(','function solid('),c);
 for(const name of ['oldRoomGuest','localSeatNumbers','solid','los','openSpot','nearestFloor','validNetSetupShape'])vm.runInContext(fn(name),c);
 vm.runInContext(source.slice(source.indexOf('function flagSpots('),source.indexOf('\n}\n',source.indexOf('function flagSpots('))+3)+part('const RACE_MARKS={','\n};').replace('const ','var ')+'\n};\n'+part('function placeFew(','function nearestFloor(')+part('function newGame(','/* ---------- helpers ---------- */'),c);
 c.CKCup={validState:()=>true};return c;
}
const deal=(cfg,NET,seats)=>{const c=page(cfg,NET,seats);c.newGame(false);return c;};
// Eight chickens leaving on the same tick reach the first squeeze in the same order every time, so one mark wins it every time.
test('racing chickens leave the start a moment apart, and never late',()=>{
 for(const map of Object.keys(page({}).MAPS)){
  const off=deal({map,mode:'race',players:1,bots:'full'}).G.ents.map(e=>e.ai.off);
  assert.equal(off.length,8);assert.ok(off.every(t=>t>=0&&t<=.35),map+' '+off);assert.ok(new Set(off).size>1,map+' all left together');
 }
 const from=source.indexOf(" if(ai.goal==='race'"),step=source.slice(from,source.indexOf('mx=v.x; my=v.y;',from)+15)+'}';
 const go=clock=>vm.runInNewContext('let mx=0,my=0;'+step+';[mx,my].join()',{ai:{goal:'race',off:.2},e:{cp:0},G:{clock,mapKey:'bog',cps:[{x:9,y:9}]},walk:()=>({x:1,y:0}),raceSteer:()=>({x:1,y:0})});
 assert.equal(go(.1),'0,0');assert.equal(go(.25),'1,0');
});
test('every mode and arena starts a small match on open floor, evenly and face to face',()=>{
 const maps=Object.keys(page({}).MAPS),modes=Object.keys(page({}).MODES);assert.equal(maps.length*modes.length,48);
 for(const map of maps)for(const mode of modes)for(const [players,bots] of [[1,'none'],[2,'none'],[3,'none'],[4,'none'],[1,'few'],[2,'few'],[4,'few']]){
  const c=deal({map,mode,players,bots,teamSplit:true}),e=c.G.ents,tag=[map,mode,players,bots].join(' ');
  assert.equal(e.length,R.plan({humans:players,mode,teams:TEAMS.includes(mode),split:true,bots}).knights,tag);
  e.forEach((k,i)=>{assert.equal(k.id,i,tag);assert.ok(!c.solid(Math.floor(k.x/40),Math.floor((k.y-80)/40))&&!['o','L','^'].includes(c.tileAt(k.x,k.y)),tag+' stands on '+c.tileAt(k.x,k.y));});
  for(const a of e)for(const b of e)if(a.id<b.id)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=40,tag+' apart');
  if(TEAMS.includes(mode)){const red=e.filter(k=>k.team==='red');assert.equal(red.length*2,e.length,tag);assert.ok(red.every(k=>k.x<640)&&e.every(k=>k.team==='red'||k.x>640),tag);}
  if(mode==='race')assert.equal(new Set(e.map(k=>c.G.marks.findIndex(m=>m.x===k.x&&m.y===k.y))).size,e.length,tag+' each on a starting mark');
  if(mode==='race')assert.ok(e.every(k=>c.G.marks.some(m=>m.x===k.x&&m.y===k.y)),tag);
  else if(e.length===2&&mode!=='flags'){
   assert.equal(e[0].y,e[1].y,tag);assert.ok(Math.abs(e[0].x+e[1].x-1280)<1,tag);
   const gap=Math.abs(e[0].x-e[1].x);assert.ok(gap>=260&&gap<=660,tag+' gap '+gap);assert.equal(Math.cos(e[0].face)>0,e[0].x<640);
  }
  assert.equal(c.G.small,true);assert.ok(c.G.larder.gap>1&&c.G.larder.most<=4);
 }
});
test('a full house still has eight knights, and only it may use the roomier floor',()=>{
 for(const mode of ['ffa','teams','heist','race']){const c=deal({mode,players:2,arenaSize:'roomier'});assert.equal(c.G.ents.length,8);assert.equal(c.G.small,false);assert.equal(c.size,'roomier');}
 assert.equal(deal({players:2,bots:'none',arenaSize:'roomier'}).size,'classic');
});
test('two people who sit in the odd seats still get opposite teams',()=>{
 for(const bots of ['full','few','none']){
  const c=deal({mode:'teams',players:2,bots,teamSplit:true},undefined,[{dev:'kb1'},null,{dev:'kb2'},null]);
  const people=c.G.ents.filter(e=>e.human);assert.deepEqual(Array.from(people.map(e=>e.human)).sort(),[1,3]);assert.notEqual(people[0].team,people[1].team,bots);
 }
});
test('a room can be just friends, and a friend on an old version keeps it full',()=>{
 const room=v=>({role:'host',players:[{id:'host'},{id:'pal',name:'Pal',rosterVersion:v}]});
 const c=deal({players:1,bots:'none'},room(1));assert.equal(c.G.ents.length,2);assert.equal(c.G.ents.filter(e=>e.netId==='pal').length,1);
 assert.equal(deal({players:1,bots:'none'},room(0)).G.ents.length,8);assert.equal(deal({players:1},room(1)).G.ents.length,8);
});
test('a guest builds the same knights the host sent, from two up to eight',()=>{
 for(const n of [2,3,4,6,8]){
  const ents=Array.from({length:n},(_,i)=>({human:i<2?i+1:0,name:'K'+i,team:null,kit:{},color:'#fff',netId:i?null:'me'}));
  const setup={roundId:'r',mapKey:'bog',mode:'ffa',arenaSize:'classic',ents},c=page({bots:'none',players:3});
  c.cleanKit=k=>k;assert.equal(c.validNetSetupShape(setup),true);c.newGame(false,setup);
  assert.deepEqual(Array.from(c.G.ents.map(e=>e.name)),ents.map(e=>e.name));assert.deepEqual(Array.from(c.G.ents.map(e=>e.id)),ents.map((_,i)=>i));
 }
 const c=page({}),bad=n=>({roundId:'r',mapKey:'bog',mode:'ffa',ents:Array.from({length:n},()=>({human:0}))});
 for(const n of [0,1,9])assert.ok(!c.validNetSetupShape(bad(n)));
});
