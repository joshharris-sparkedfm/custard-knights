'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),sim=require('./arena-sim.cjs'),arena=sim.open(root);
const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
global.window=global;require('../game/armour-kit.js');
const materials=key=>{const v=Buffer.from(CKArmourKit.parts[key][0],'base64'),s=new Set();for(let i=6;i<v.length;i+=12)s.add(CKArmourKit.m[v[i]]);return [...s];};
const before=JSON.stringify(CKArmourKit.parts.plume_feather),T=require('../game/team-marks.js');
const teams=['teams','flags','heist'],pudding={rice:'#85d3ff',angel:'#ff76a9'};

// Runs the page's own stageCast and notes what each knight is wearing as the
// picture is made, with the feather colour worked out as game/armour.js does.
function worn(ents,mode){
 const at=page.indexOf('function stageCast('),source=page.slice(at,page.indexOf('\n}',at)+2),out=[];
 const c=vm.createContext({sided:()=>teams.includes(mode),dpr:1,scale:1,liveCast:()=>true,G:{mode,ents,map:{}},SET:{},combatBeat:0,isTeams:m=>teams.includes(m),isMine:()=>false,isChicken:()=>false,onHorse:()=>false,CKTeamMarks:T,
  CKArmour:{prepare:l=>{for(const e of l){const part='plume_'+e.kit.plume,m=(CKArmourKit.parts[part]?materials(part):['plume']);out.push({team:e.team,feathers:m.includes('plume')?pudding[e.house]||e.color:e.color,house:e.house,cape:e.cape});}}}});
 vm.runInContext(source+'\nstageCast(G.ents,0);',c);return out;
}
const hue=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),d=M-Math.min(r,g,b);return ((M===r?(g-b)/d:M===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;};
const isRed=h=>hue(h)<25||hue(h)>340,isBlue=h=>hue(h)>195&&hue(h)<245;
function start(mode,seed=3){arena.random(sim.seeded(seed));Object.assign(arena.cfg,{players:1,map:'courtyard',mode,length:180,diff:'medium'});arena.newGame(false);return arena.G.ents;}

test('the big feathers and the cape follow the team, whatever the pudding',()=>{
 for(const mode of teams){
  const seen=worn(start(mode),mode);a.equal(seen.length,8);a.equal(new Set(seen.map(e=>e.house)).size,3,'every pudding is still in the round');
  for(const e of seen){
   a.ok(e.team==='red'?isRed(e.feathers):isBlue(e.feathers),mode+': '+e.team+' '+e.house+' wears '+e.feathers);
   a.equal(e.cape,e.team==='red'?'chevron':'stripes',e.team+' cape in '+mode);
  }
 }
});
test('the outfit a player chose is not changed, saved or sent',()=>{
 const ents=start('teams'),valid=['feather','twin','mohawk','flame','brush'];worn(ents,'teams');
 for(const e of ents){a.ok(valid.includes(e.kit.plume),e.kit.plume);a.ok(e.ownCape);}
 a.equal(JSON.stringify(CKArmourKit.parts.plume_feather),before,'the usual feathers are left alone');
 a.deepEqual(materials('dessert_angel').includes('plume'),true,'the pudding keeps its own colour');
 const own=ents[4].kit;a.throws(()=>T.wear(ents,()=>{throw Error('lost the picture')}));a.equal(ents[4].kit,own);
});
test('free for all, Story and Faction Front keep every knight as they were',()=>{
 const ents=start('ffa');a.ok(ents.every(e=>!e.team&&e.ownCape===undefined));
 worn(ents,'ffa').forEach((e,i)=>a.equal(e.feathers,pudding[e.house]||ents[i].color,e.house));
 const front={team:'red',factionSpriteCache:true,kit:{plume:'feather'}};T.wear([front],()=>a.equal(front.kit.plume,'feather'));
});
test('somebody who joins online sees the same sides',()=>{
 const host=start('flags'),wire=JSON.parse(JSON.stringify({roundId:'r',mapKey:'courtyard',mode:'flags',ents:host.map(e=>({house:e.house,name:e.name,color:e.color,plume:e.plume,team:e.team,kit:e.kit,emblem:e.emblem,cape:'teaTowel',blade:e.blade,human:e.human}))}));
 arena.newGame(false,wire);
 for(const e of worn(arena.G.ents,'flags'))a.ok(e.team==='red'?isRed(e.feathers)&&e.cape==='chevron':isBlue(e.feathers)&&e.cape==='stripes');
});
test('the mark on the floor differs in shape, not only in colour',()=>{
 const draw=team=>{const out=[];T.floor(new Proxy({},{get:(t,k)=>(...n)=>out.push([k,...n]),set:()=>true}),team,0,0,10);return JSON.stringify(out.filter(x=>/To$/.test(x[0])));};
 a.notEqual(draw('red'),draw('blue'));a.ok(draw('red').length>50);a.equal(T.floor(null,null,0,0,1),false);
 const at=page.indexOf('function drawKnight('),body=page.slice(at,page.indexOf('\n}',at));
 a.match(body,/if\(sided\(\)&&!e\.hero&&!markBehindBlock\(e\)\)CKTeamMarks\.floor/);
 a.match(page,/for\(const e of rows\[r-1\]\)if\(markBehindBlock\(e\)\)CKTeamMarks\.floor/);
});
// Under the top wall there is no room overhead, so the YOU label hangs under the boots, where the mark is.
test('by the top wall your label hangs below the mark, never on top of it',()=>{
 const line=l=>page.split('\n').find(x=>x.startsWith(l))||'',part=n=>{const at=page.indexOf('function '+n+'(');return page.slice(at,page.indexOf('\n}\n',at)+3);};
 const art={Image:class{}};art.window=art;vm.runInNewContext(fs.readFileSync(path.join(root,'game/tournament-art.js'),'utf8'),art);
 for(const mode of ['teams','ffa'])for(const team of ['red','blue'])for(const [scale,size] of [[1.135,1],[.9,1],[.8,1],[.4875,1],[.9,1.65]]){
  const me={id:0,x:640,y:150,r:22,hp:3,team:mode==='ffa'?null:team,human:1,fx:{},guard:1.5,charge:0,falling:0,protect:0},drawn=[];
  const c=vm.createContext({underWords:()=>0,G:{ents:[me],mode,clock:9},W:1280,stW:1280*scale,stH:800*scale,offX:0,offY:0,hudY:0,hudS:scale,scale,SET:{names:'near'},LIVES_MODES:new Set(),tagWas:new WeakMap(),CKTournamentArt:{...art.CKTournamentArt,marker:(ctx,x,y,l,k,below)=>drawn.push([y,below])},isTeams:m=>teams.includes(m),isMine:()=>true,showName:()=>false,maxHp:()=>3,sizeMul:()=>size,brawlScale:()=>1.235,headTop:e=>e.y-72*size,ctx:new Proxy({},{get:()=>()=>{},set:()=>true}),youLabel:()=>'YOU',seatInk:()=>'#fff',solid:()=>false});
  vm.runInContext([line('const sided='),line('const markY='),line('const markFoot='),line('const youSize='),part('brawlLabels'),part('drawYou')].join('\n'),c);
  const tag=vm.runInContext('brawlLabels(G.ents)',c).get(me);a.equal(tag.under,true);
  const half=Math.max(22*size*1.235*.62,10/scale),low=mode==='ffa'?me.y+20:me.y+22*size*1.16*1.235+half*.87;
  a.ok(tag.y-13-34>=low-.01,[mode,team,scale,size,'the label starts',tag.y-47,'and the mark ends',low].join(' '));
  a.ok(tag.y-47<low+8,'and stays close to its own knight');
  // A chicken wears no plate, so its label is drawn another way.
  let put=0;c.ctx=new Proxy({},{get:(t,k)=>k==='translate'?(x,y)=>put=y:()=>{},set:()=>true});vm.runInContext('drawYou(G.ents[0])',c);
  a.equal(drawn[0][1],true);if(mode!=='ffa')a.ok(put-34*Math.max(1,11/(15*scale))>=low-.01,'a chicken covers its own mark at '+scale);else a.equal(put,me.y+49);
 }
});
test('a block never hides the mark of the knight behind it',()=>{
 const at=page.indexOf('function markBehindBlock('),code=page.split('\n').find(l=>l.startsWith('const markY='))+'\n'+page.slice(at,page.indexOf('\n',at));
 const c=vm.createContext({sizeMul:()=>1,brawlScale:()=>1.235,trow:y=>Math.floor((y-80)/40),tcol:x=>Math.floor(x/40),solid:(col,row)=>col===13&&row===4});vm.runInContext(code,c);
 const behind=(x,y,falling=0)=>c.markBehindBlock({x,y,r:22,falling});
 for(const [x,y] of [[540,217],[540,206],[561,206],[519,212]])a.equal(behind(x,y),true,'hidden at '+x+','+y);
 a.equal(behind(620,217),false);a.equal(behind(540,150),false);a.equal(behind(540,217,.4),false);
});
test('Horde has one side, so nothing marks a team and the crew keep their own capes',()=>{
 const line=s=>page.split('\n').find(l=>l.startsWith(s)),G={mode:'teams',horde:{}};
 const c=vm.createContext({G,isTeams:m=>teams.includes(m)});vm.runInContext(line('const sided=').replace('const sided','var sided'),c);
 a.equal(c.sided(),false);delete G.horde;a.equal(c.sided(),true);G.mode='ffa';a.equal(c.sided(),false);
 // Hens, cooks and benches have no effects list, so asking how big they are stops the game.
 for(const [i,l] of page.split('\n').entries())if(/CKTeamMarks\.(floor|wear)/.test(l))a.match(l,/sided\(\)/,'line '+(i+1));
 const ents=start('teams'),own=ents.map(e=>e.ownCape);a.ok(ents.some((e,i)=>e.cape!==own[i]));
 arena.world.CKWatch.reset(arena.G,7);const crew=arena.G.ents;a.ok(crew.length>1);for(const e of crew)a.equal(e.cape,own[e.id]);a.ok(ents.every(e=>e.ownCape===undefined));
});
