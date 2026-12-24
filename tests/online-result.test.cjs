'use strict';
// The last bonk, pie or lap of an online match. A host and a guest run the shipped page functions, joined by
// a line that carries only what really travels, and both must finish with the same story.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Progress=require('../game/progression.js'),Recovery=require('../game/online-recovery.js'),Bonk=require('../game/bonk-replay.js'),Awards=require('../game/silly-awards.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),lines=source.split('\n');
const part=(from,to)=>{const a=source.indexOf(from),b=source.indexOf(to,a);assert.ok(a>=0&&b>a,'missing '+from+' to '+to);return source.slice(a,b);};
const fn=name=>{const l=lines.find(l=>l.startsWith('function '+name+'('));assert.ok(l,name);return l;};
function node(){
 const kids=[],lit=new Set();let html='';
 return {hidden:true,textContent:'',children:kids,style:{setProperty(){}},dataset:{},focus(){},querySelector:()=>null,querySelectorAll:()=>[],setAttribute(){},appendChild:k=>kids.push(k),append:(...k)=>kids.push(...k),
  classList:{add:k=>lit.add(k),remove:k=>lit.delete(k),toggle:(k,on)=>on?lit.add(k):lit.delete(k)},
  set innerHTML(v){html=v;kids.length=0;for(const m of v.matchAll(/<span[^>]*>([^<]*)<\/span>/g))kids.push(Object.assign(node(),{textContent:m[1]}));},get innerHTML(){return html;}};
}
// role is host or client. The board, the titles and the replay are read back exactly as a player would see them.
function screen(role,mode,knights){
 const all=new Map(),$=id=>all.get(id)||all.set(id,node()).get(id),none=()=>{},shown=[],sent=[],results=[];
 const G={mode,roundId:'round-1',over:false,demo:false,clock:60,time:90,map:{name:'Castle Courtyard'},mapKey:'courtyard',log:[],deeds:[],bonkTold:null,
  ents:knights.map((k,id)=>({id,human:0,netId:null,name:'Bot '+id,color:'#fff',team:null,x:100+id*70,y:200,vx:0,vy:0,face:0,hp:3,dead:false,falling:0,swing:0,dashT:0,inv:0,flash:0,slip:0,score:0,deaths:0,lives:0,chick:mode==='race',laps:0,cp:0,finished:0,outAt:0,walk:0,fx:{},charge:0,protect:0,stun:0,guard:1.5,guardLock:0,whiffT:0,swingKind:'light',r:22,...k})),
  grid:[[]],crateHp:{},shake:0,ts:1,chaos:0};
 G.small=G.ents.length<8;for(const k of ['pickups','proj','bombs','mines','bees','flock','holes','pads','bananas','decals','feed','floaters','bubbles','parts'])G[k]=[];
 if(mode==='hotpie')G.hot={holder:null,t:0,max:12};
 if(mode==='heist')G.pies=[{team:'red',x:0,y:0,home:true,carrier:null},{team:'blue',x:0,y:0,home:true,carrier:null}];
 const c={findsUI:{round(){}},$,G,shown,results,Date,Map,Set,Math,Number,JSON,NET:{role,me:knights.findIndex(k=>k.netId),fxq:[],conns:new Map(),peer:{id:'guest-1'}},CUP:null,PROG:Progress.normalize(null),SET:{replay:true},SCREENS:[],cfg:{length:180},NAMES:[],T:60,W:1320,H:800,OY:80,COLS:22,
  CKProgress:Progress,CKOnlineRecovery:Recovery,CKBonk:Bonk,CKAwards:Awards,CKPodium:require('../game/podium.js'),CKSofaTally:require('../game/sofa-tally.js'),CKLedger:require('../game/ledger.js'),CKWarnings:require('../game/warnings.js'),CKChaos:require('../game/chaos.js'),CKWeapons:require('../game/weapons.js'),
  WEAPONS:{},SWINGS:{light:{dur:.2},heavy:{dur:.3}},COMBAT:{riposteTime:1},FXF:{},FFA:0,BONK:null,bonkSaid:[],practice:null,sfxMixer:null,location:{search:''},localStorage:{store:{},getItem(k){return this.store[k]??null;},setItem(k,v){this.store[k]=v;}},document:{hidden:false,createElement:()=>node()},performance:{now:()=>1000},
  onlineRecovery:{stopWatch:none},heraldStage:{rest:none},calmCard:none,menuFocus:new Set(),queueMicrotask:none,isTeams:m=>['teams','heist','flags'].includes(m),sizeMul:()=>1,padFill:()=>0,isBoss:()=>false,isChicken:e=>!!e.chick,alive:e=>!e.dead,productEvent:(n,d)=>results.push(d.result),
  broadcast:m=>sent.push(JSON.parse(JSON.stringify(m)))};
 for(const n of ['othersFirst','clearArenaInput','endRareEvent','clearBanner','showTouch','showCollectionReward','focusScreen','prepareHonours','cueMusic','heraldResult','offerNight','watchHost','syncRareMusic','syncWarningAudio','collideTiles','receiveCup','finishCupRound'])c[n]=none;
 c.showBonk=()=>{const clip=c.BONK?.finish(c.G.clock,c.G.finalWord?.bonk);c.BONK=null;if(clip&&clip.verdict.score>=30)shown.push([clip.victimId,clip.byId,clip.verdict.title,clip.verdict.line]);};
 // Only the money and the win count matter here, so the rest of the prize table stays out of the way.
 c.grantMatch=award=>{if(award.applied&&!c.G.rewarded){c.G.rewarded=true;Object.assign(c.PROG,award.progress);}};
 vm.createContext(c);
 vm.runInContext([lines.find(l=>l.startsWith('const LIVES_MODES=')),lines.find(l=>l.startsWith('const raceRank=')),lines.find(l=>l.startsWith('const some=')),lines.find(l=>l.startsWith('const isMine=')),'const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const r1=v=>Math.round(v*10)/10;'].join('\n')+
  fn('sofa')+part('let sofaTally=null;','// Titles are handed out')+part('function writeLedger(','\n// A court portrait')+part('// What the host settled','function grantMatch(')+part('function endMatch(','\n// Wave 15 is a full win')+
  part('function bonkFrame(','function showBonk(')+part('function acceptSequence(','function hostRecv(')+part('// Wire frames are ordered','async function joinOnline(')+part('function clientRecv(','const GUEST_PREDICTION')+part('const GUEST_PREDICTION','function clientTick('),c);
 return {c,G,sent,board:()=>$('board').children.map(li=>[li.children[0].textContent,li.children[2].textContent,li.children[2].children[0]?.children[0]?.textContent,li.children[3].textContent,li.children[4].textContent].join(' ')),title:()=>$('endTitle').textContent,sub:()=>$('endSub').textContent,
  winners:()=>Array.from(c.G.winners,e=>e.name),level:()=>Array.from(c.G.level||[],e=>e.name),shown,results,send:m=>{c.m=JSON.parse(JSON.stringify(m));vm.runInContext('clientRecv(m)',c);},frame:()=>JSON.parse(JSON.stringify(vm.runInContext('netFrame()',c)))};
}
const hugo={human:1,name:'Hugo'},greta={human:2,name:'Greta',netId:'guest-1'};
// A match in full swing: both screens have the same picture, then the host alone sees the deciding moment.
function match(mode,knights,decide,early={}){
 const h=screen('host',mode,knights),g=screen('client',mode,knights),step=()=>{h.G.clock+=1/30;g.G.clock=h.G.clock;for(const s of [h,g])vm.runInContext('bonkFrame()',s.c);};
 for(let i=0;i<(early.steps||60);i++){step();early[i]?.(h);if(i%2)g.send(h.frame());}
 assert.ok(g.G.wireSeq>20,'the guest is counting the numbered pictures');
 decide(h);h.c.endMatch();
 const wire=h.sent.splice(0);assert.deepEqual(wire.map(m=>m.t),['s','end']);return {h,g,wire};
}
const bonked=(s,who,by,o={})=>{const G=s.G,b=G.ents[who],a=G.ents[by];b.dead=true;b.deaths++;a.score++;b.lastKO={how:'got bonked',src:'heavy',by:a.name};if(b.lives){b.lives--;if(!b.lives){b.chick=true;b.outAt=G.clock;}}vm.runInContext('noteBonk',s.c)(b,a,{self:false,src:'heavy',...o});};
function agree({h,g}){
 assert.deepEqual(g.winners(),h.winners(),'winners');assert.deepEqual(g.level(),h.level(),'level');assert.deepEqual(g.board(),h.board(),'board and silly titles');assert.deepEqual(g.shown,h.shown,'Bonk of the Match');
 for(const [i,e] of h.G.ents.entries())for(const k of ['score','deaths','lives','laps','cp'])assert.equal(g.G.ents[i][k],e[k],e.name+' '+k);
}
const duel=()=>[{...hugo,lives:1,score:2,deaths:2},{...greta,lives:1,score:2,deaths:2}];
const heist=()=>[{...hugo,team:'red',score:2},{name:'Loin',team:'red'},{...greta,team:'blue',score:2},{name:'Bap',team:'blue'}];
const deciders={
 'Last Knight Standing, won by the guest':()=>match('lks',[{...hugo,lives:1,score:6,deaths:2},{...greta,lives:1,score:2,deaths:2},{name:'Loin',chick:true,score:9,deaths:3}],h=>bonked(h,0,1)),
 'a level duel, won by the host':()=>match('lks',duel(),h=>bonked(h,1,0)),
 'a level duel, won by the guest':()=>match('lks',duel(),h=>bonked(h,0,1)),
 'Pie Heist at 2 all':()=>match('heist',heist(),h=>{h.G.ents[2].score++;}),
 'a chicken race on the line':()=>match('race',[{...hugo,laps:3,cp:3},{...greta,laps:3,cp:3},{name:'Loin',laps:3,cp:3}],h=>{Object.assign(h.G.ents[2],{laps:4,cp:0,finished:h.G.clock});}),
 'Hot Pie, last one holding it':()=>match('hotpie',[{...hugo,lives:1,score:4},{...greta,lives:1,score:1},{name:'Loin',chick:true,score:7,outAt:20}],h=>bonked(h,0,1,{src:'hotpie'})),
 'a brawl level until the last second':()=>match('ffa',[{...hugo,score:7,deaths:3},{...greta,score:7,deaths:3},{name:'Loin',score:7,deaths:9}],h=>bonked(h,2,1))
};
for(const [name,play] of Object.entries(deciders))test('both screens tell the same story: '+name,()=>{
 const m=play();for(const w of m.wire)m.g.send(w);assert.equal(m.g.G.over,true);agree(m);
});
test('the guest is told they won, not that they came second',()=>{
 const m=deciders['Last Knight Standing, won by the guest']();for(const w of m.wire)m.g.send(w);
 assert.equal(m.g.title(),'You are the last knight standing!');assert.match(m.g.sub(),/^You finished #1 with 3 KOs\./);assert.deepEqual(m.g.results,['win']);
 const pies=deciders['Pie Heist at 2 all']();for(const w of pies.wire)pies.g.send(w);assert.equal(pies.g.title(),'Blue team wins!');assert.match(pies.g.sub(),/^Red 2, Blue 3 pies/);
});
test('the last picture has the next number, so a Beta 147 guest takes it too',()=>{
 const {g,wire}=deciders['a level duel, won by the guest']();assert.equal(wire[0].seq,g.G.wireSeq+1);assert.ok(vm.runInContext('acceptSequence',g.c)(g.G,wire[0].seq));
 assert.ok(JSON.stringify(wire[1]).length<4000,'the result is a small message');
});
test('a Beta 147 host sends no number and no verdict, and the guest still gets it right',()=>{
 for(const play of Object.values(deciders)){
  const m=play(),old=m.wire.map(w=>{const {seq,final,bk,...rest}=w;return rest;});
  assert.equal(old[0].seq,undefined);assert.equal(old[1].final,undefined);
  for(const w of old)m.g.send(w);assert.equal(m.g.G.over,true);assert.deepEqual(m.g.winners(),m.h.winners());assert.deepEqual(m.g.level(),m.h.level());
 }
});
test('an unnumbered picture in the middle of a match changes nothing, and an old one is never kept',()=>{
 const m=deciders['a level duel, won by the guest'](),{seq,...bare}=m.wire[0];m.g.send(bare);
 assert.equal(m.g.G.ents[0].lives,1);assert.equal(m.g.G.over,false);assert.ok(m.g.G.lastPicture);
 m.g.send({...m.h.frame(),cl:bare.cl});assert.equal(m.g.G.lastPicture,null,'a newer numbered picture replaces it');
 m.g.send({...bare,cl:1});assert.equal(m.g.G.lastPicture,null,'a picture from the past is not the last one');
});
test('late, repeated or shuffled last messages never change a result, pay twice or count two wins',()=>{
 for(const [name,play] of Object.entries(deciders))for(const shuffle of [w=>[w[1],w[0]],w=>[w[0],w[1],w[1],w[0]],w=>[w[1],w[1]],w=>[w[0],w[0],w[1],{...w[0],seq:w[0].seq+9,e:w[0].e.map(a=>a.with(14,99).with(27,3))},{...w[1],final:{...w[1].final,winners:[0],level:[]}}]]){
  const m=play();let first=null;
  for(const w of shuffle(m.wire)){m.g.send(w);if(m.g.G.over)first??=JSON.stringify([m.g.title(),m.g.sub(),m.g.board(),m.g.winners(),m.g.c.PROG,m.g.c.localStorage.store]);}
  assert.deepEqual(m.g.winners(),m.h.winners(),name);assert.deepEqual(m.g.board(),m.h.board(),name);
  assert.equal(JSON.stringify([m.g.title(),m.g.sub(),m.g.board(),m.g.winners(),m.g.c.PROG,m.g.c.localStorage.store]),first,name);
  assert.equal(m.g.c.PROG.matches,1);assert.equal(m.g.c.PROG.wins,Number(m.g.winners().includes('Greta')),name);assert.equal(m.g.results.length,1);
 }
});
test('a damaged verdict is ignored and the last picture decides',()=>{
 const spoil=[()=>null,f=>({...f,order:[0,0]}),f=>({...f,winners:[7]}),f=>({...f,rows:f.rows.slice(1)}),f=>({...f,rows:f.rows.map(()=>[NaN])}),()=>'won',f=>({...f,level:null})];
 for(const s of spoil){const m=deciders['a level duel, won by the guest']();m.g.send(m.wire[0]);m.g.send({...m.wire[1],final:s(m.wire[1].final)});assert.equal(m.g.G.finalWord,null);assert.deepEqual(m.g.winners(),['Greta']);assert.equal(m.g.title(),'You are the last knight standing!');}
 const odd=deciders['a level duel, won by the guest']();odd.g.send(odd.wire[0]);odd.g.send({...odd.wire[1],final:{...odd.wire[1].final,titles:[[0,'made-up','x']],bonk:['x']}});assert.deepEqual(odd.g.winners(),['Greta']);assert.ok(odd.g.board()[0].length>10);
});
test('the guest replays the bonk the host chose, with the host’s words',()=>{
 // The host alone knows this one was revenge and went over the horizon. The guest would have picked the later one.
 const m=match('ffa',[{...hugo,score:1},{...greta,score:3},{name:'Loin',score:1},{name:'Bap',score:2}],()=>{},{steps:240,40:h=>bonked(h,2,0,{revenge:true,sky:true}),150:h=>bonked(h,3,1)});
 for(const w of m.wire)m.g.send(w);assert.equal(m.h.shown.length,1);assert.equal(m.h.shown[0][0],2,'the host liked the first one');agree(m);
 const mild=match('ffa',[{...hugo,score:1},{...greta,score:3},{name:'Loin'}],()=>{});for(const w of mild.wire)mild.g.send(w);assert.deepEqual(mild.g.shown,mild.h.shown);assert.equal(mild.wire[1].final.bonk,null);
});
test('the host’s verdict beats anything this screen would work out for itself',()=>{
 // Only the host counts parries, and a newer host may settle a tie by a rule this build has never heard of.
 const m=match('ffa',[{...hugo,score:5,deaths:2},{...greta,score:5,deaths:2}],h=>{h.G.ents[1].parries=4;}),end=structuredClone(m.wire[1]);m.g.send(m.wire[0]);
 assert.deepEqual(m.h.level(),['Hugo','Greta']);assert.match(m.h.board().join(),/Greta Not Today, Thank You/);
 Object.assign(end.final,{order:[1,0],winners:[1],level:[]});m.g.send(end);
 assert.equal(m.g.title(),'You win!');assert.deepEqual(m.g.winners(),['Greta']);assert.match(m.g.board()[0],/Greta Not Today, Thank You/);
});
test('a finished race keeps the winner’s real time on the guest’s screen',()=>{
 const m=match('race',[{...hugo,laps:3,cp:3},{...greta,laps:3,cp:3}],h=>{Object.assign(h.G.ents[1],{laps:4,cp:0,finished:h.G.clock});});for(const w of m.wire)m.g.send(w);
 const mark=JSON.parse(m.g.c.localStorage.store['ck-ledger-1']).best['race:7'].mark;assert.ok(Math.abs(mark-m.h.G.ents[1].finished)<.06,'the ledger wrote '+mark);
 const old=match('race',[{...hugo,laps:3,cp:3},{...greta,laps:3,cp:3}],h=>{Object.assign(h.G.ents[1],{laps:4,cp:0,finished:h.G.clock});}),{seq,...bare}=old.wire[0],{final,...end}=old.wire[1];old.g.send(bare);old.g.send(end);
 assert.ok(JSON.parse(old.g.c.localStorage.store['ck-ledger-1']).best['race:7'].mark>50,'nor does an older host make it one second');
});
