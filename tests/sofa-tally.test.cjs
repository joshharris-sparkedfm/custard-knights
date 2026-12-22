'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../game/sofa-tally.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),fn=name=>source.split('\n').find(l=>l.startsWith('function '+name+'('));
const part=(from,to)=>{const a=source.indexOf(from);assert.ok(a>=0,'missing '+from);return source.slice(a,source.indexOf(to,a));};
const amy={seat:1,name:'Amy',team:'red'},ben={seat:2,name:'Ben',team:'blue'},cat={seat:3,name:'Cat',team:'red'};
const bonk=(by,who,n)=>Array.from({length:n},()=>({by,who}));
test('wins and bonks add up over the evening',()=>{
 let t=T.record(null,{people:[amy,ben],winners:[2],deeds:[...bonk(1,2,3),...bonk(2,1,1)]});
 assert.equal(T.line(t),'Wins tonight: one for Ben. Amy has bonked Ben three times. Still friends, we think.');
 t=T.record(t,{people:[amy,ben],winners:[1],deeds:bonk(1,2,2)});t=T.record(t,{people:[amy,ben],winners:[1]});
 assert.equal(T.line(t),'Wins tonight: two for Amy, one for Ben. Amy has bonked Ben five times. Ben is planning something.');
 t=T.record(t,{people:[amy,ben],winners:[],deeds:bonk(2,1,4)});assert.match(T.line(t),/Amy and Ben have bonked each other five times each\. Very fair\./);
});
test('the line reads properly with the names most people have',()=>{
 const one={seat:1,name:'Player 1'},two={seat:2,name:'Player 2'};
 let t=T.record(null,{people:[one,two],winners:[1]});assert.equal(T.line(t),'Wins tonight: one for Player 1. Nobody has bonked anybody. Suspiciously polite.');
 for(let i=0;i<11;i++)t=T.record(t,{people:[one,two],winners:[1+i%2],deeds:bonk(1,2,1)});
 assert.equal(T.line(t),'Wins tonight: seven for Player 1, five for Player 2. Player 1 has bonked Player 2 eleven times. Player 2 is keeping a list.');
 assert.doesNotMatch(T.line(t),/\d \d|\d[.,] \d/,'a name never runs into a count');
 assert.deepEqual([0,1,2,13,20,21,40,99,100,101].map(T.words),['no','one','two','thirteen','twenty','twenty-one','forty','ninety-nine','a hundred','over a hundred']);
});
test('level pegging is said once, not name by name',()=>{
 let t=T.record(null,{people:[amy,ben],winners:[1]});t=T.record(t,{people:[amy,ben],winners:[2]});assert.match(T.line(t),/^Level tonight, one win each\. /);
 t=T.record(t,{people:[amy,ben],drawn:true});assert.match(T.line(t),/^Level tonight, one win each and one draw\. /);
 t=T.record(t,{people:[amy,ben,cat],winners:[]});assert.equal(t.rounds,1);
 t=T.record(T.record(null,{people:[amy,ben,cat],winners:[1]}),{people:[amy,ben,cat],winners:[2]});assert.match(T.line(t),/^Wins tonight: one for Amy, one for Ben\. /,'Cat has none, so it is not level');
});
test('a draw is counted as a draw and never as a win for anybody',()=>{
 let t=T.record(null,{people:[amy,ben],drawn:true,winners:[]});
 assert.equal(T.line(t),'One draw tonight and nobody ahead. Nobody has bonked anybody. Suspiciously polite.');assert.deepEqual(t.wins,{});
 t=T.record(t,{people:[amy,ben],drawn:true,winners:[]});assert.match(T.line(t),/^Two draws tonight and nobody ahead\./);
 t=T.record(t,{people:[amy,ben],winners:[1]});assert.match(T.line(t),/^Wins tonight: one for Amy, two draws\./);
 t=T.record(t,{people:[amy,ben],winners:[]});assert.equal(t.draws,2,'a bot winning is not a draw');
});
test('a new person in the same seat starts from nothing',()=>{
 let t=T.record(null,{people:[amy,ben],winners:[1],deeds:bonk(1,2,3)});t=T.record(t,{people:[amy,ben],winners:[1]});
 const eve={...amy,name:'Eve'},after=T.record(t,{people:[eve,ben],winners:[2]});
 assert.equal(after.wins.Eve,undefined);assert.equal(after.wins.Ben,1);
 assert.equal(T.line(after),'Wins tonight: two for Amy, one for Ben.','somebody who has gone home is not teased, and nobody is called polite');
 assert.match(T.line(T.record(after,{people:[amy,ben],winners:[1]})),/^Wins tonight: three for Amy, one for Ben\. Amy has bonked Ben three times/,'coming back picks up where they left off');
 const crew=T.record(T.record(null,{people:[amy,cat],teams:true,winners:[1,3]}),{people:[eve,cat],teams:true,winners:[]});assert.equal(crew.together,0,'a shared win belongs to the pair who won it');
});
test('two people with one name are told apart',()=>{
 const t=T.record(null,{people:[{seat:1,name:'Sam'},{seat:2,name:'Sam'}],winners:[2]});
 assert.match(T.line(t),/^Wins tonight: one for Sam \(P2\)\./);
});
test('a new face, a lost seat or a solo match starts or skips the count',()=>{
 const t=T.record(null,{people:[amy,ben],winners:[1]});
 assert.equal(T.record(t,{people:[amy,ben,cat],winners:[3]}).wins.Amy,undefined);assert.equal(T.record(t,{people:[amy,cat],winners:[]}).rounds,1);
 assert.equal(T.record(t,{people:[amy],winners:[1]}),t,'playing alone for a bit changes nothing');assert.equal(T.record(null,{people:[amy]}),null);assert.equal(T.line(null),'');
 assert.equal(T.record(t,{people:[ben,amy],winners:[1]}).wins.Amy,2,'seat order does not matter');
});
test('one team shares its wins, and the line stays kind when things go badly',()=>{
 const pair=[amy,cat];let t=T.record(null,{people:pair,teams:true,winners:[]});assert.equal(T.line(t),'The bots are getting smug.');
 t=T.record(t,{people:pair,teams:true,winners:[1,3]});assert.equal(T.line(t),'One win together tonight. What a team.');
 t=T.record(t,{people:pair,teams:true,winners:[1,3]});assert.equal(T.line(t),'Two wins together tonight. What a team.');
 const calm=T.record(null,{people:[amy,ben],winners:[]});assert.equal(T.line(calm),'Nobody has bonked anybody. Suspiciously polite.');assert.doesNotMatch(T.line(calm),/0/);
});
test('the line is one short breath, even with four long names',()=>{
 for(const names of [['Wilhelmina Fox','Wilhelmina Cox','Wilhelmina Box','Wilhelmina Dox'],Array(4).fill('Wilhelmina Fox')]){
  const people=names.map((name,i)=>({seat:i+1,name,team:null}));let t=null;
  for(const p of people)t=T.record(t,{people,winners:[p.seat],deeds:bonk(p.seat,p.seat%4+1,12)});
  assert.match(T.line(t),/^Level tonight, one win each\. /);assert.ok(T.line(t).length<140,T.line(t));
  t=T.record(t,{people,winners:[2],drawn:false});assert.ok(T.line(t).length<215,T.line(t));assert.match(T.line(t),/ twelve times\.$/,'long names leave no room for the joke');
  assert.ok(!/[\u2013\u2014]/.test(T.line(t)));
 }
});
// The shipped results code, fed a finished match.
function match(ents,winners,deeds=[],extra={}){
 const line={hidden:true,textContent:''},c={CKSofaTally:T,G:{mode:'ffa',ents,winners,deeds,...extra},$:()=>line,isMine:e=>!!e.human&&!e.netId,isTeams:m=>m==='teams',LIVES_MODES:new Set(['lks','hotpie'])};
 vm.createContext(c);vm.runInContext(source.split('\n').filter(l=>/^const (some|raceRank)=/.test(l)).join('\n')+fn('sofa')+part('let sofaTally=null;','// Titles are handed out').replace('let ','var '),c);c.line=line;return c;
}
const knights=(...list)=>list.map(([human,name,team,netId],id)=>({id,human,name,team,netId}));
test('the results screen counts only people at this PC, and never the oven watch',()=>{
 const e=knights([1,'Amy'],[0,'Bot'],[2,'Ben'],[3,'Far away','','peer']),c=match(e,[e[2]],[{byId:2,victimId:0},{byId:1,victimId:0},{byId:3,victimId:0},{byId:-1,victimId:0},{byId:0,victimId:0,self:true}]);
 c.tallySofa();assert.equal(c.line.hidden,false);assert.equal(c.line.textContent,'Wins tonight: one for Ben. Ben has bonked Amy once. Probably an accident.');
 for(const away of [{horde:{}},{campaign:{}},{practice:true},{firstFight:true}]){const w=match(e,[e[2]],[],away);w.tallySofa();assert.equal(w.line.hidden,true);assert.equal(w.sofaTally,null);}
 const solo=match(knights([1,'Amy'],[0,'Bot']),[]);solo.tallySofa();assert.equal(solo.line.hidden,true);
});
test('leaving a seat clears the count',()=>{
 const c={PARTY:{seats:[{dev:'kb1'},{dev:'kb2'},null,null]},SEATS:null,CUP:null,partyOpen:()=>true,sofaTally:{rounds:3},renderDeviceRecovery(){},renderParty(){},sfx(){},G:null,cfg:{}};
 vm.createContext(c);vm.runInContext(fn('partyLeave'),c);try{c.partyLeave(1);}catch{}assert.equal(c.sofaTally,null);assert.equal(c.PARTY.seats[1],null);
});
test('with a sofa full, results use names instead of “You”',()=>{
 const e=knights([0,'Bot'],[1,'Amy','red'],[2,'Ben','blue']).map((k,i)=>({...k,score:9-i,deaths:0})),c=match(e,[]);
 assert.equal(c.sofaPlace(e),'Best on the sofa: Amy in 2nd.');assert.equal(c.sofaPlace([{...e[2],score:10},e[1],e[0]]),'Ben rules the sofa.');
 assert.equal(c.sofaSides('blue'),' Ben takes the pie.');assert.equal(c.sofaSides('green'),null);
 const end=part('function endMatch(','\nfunction offerNight');assert.match(end,/you=e=>isMine\(e\)&&!sofa\(\)/);assert.doesNotMatch(end,/title=isMine\(w\)/);assert.match(end,/sub=sofa\(\)\?sofaPlace\(sorted\):me\?/);
});
test('two or more on the stage each get a name plate, and one alone does not',()=>{
 const draw=(names,centres)=>{const out=[],c={font:'',save(){},restore(){},strokeText(){},measureText:s=>({width:s.length*parseInt(/(\d+)px/.exec(c.font)[1])*.52}),fillText:(s,x,y,room)=>out.push({s,x,y,room,px:parseInt(c.font)})};
  const v={clamp:(n,a,b)=>Math.max(a,Math.min(b,n))};vm.createContext(v);vm.runInContext(part('function stageNames(','\nfunction drawHonours'),v);v.stageNames(c,names.map(plate=>({plate})),centres,506);return out;};
 assert.deepEqual(draw(['Amy'],[400]),[]);assert.deepEqual(draw(['Amy','Ben'],[274,526]).map(o=>o.s),['Amy','Ben']);
 const four=draw(['Amy','Wilhelmina Fox','Cat','Wilhelmina Fox'],[319,481,205,595]);assert.equal(four.length,4);
 assert.ok(four[2].y<300&&four[3].y<300&&four[0].y>500,'the back row wears names overhead');
 for(const o of four){assert.ok(o.px>=18);assert.ok(o.x-o.room/2>=0&&o.x+o.room/2<=800);}
 assert.match(source,/plate:p\.name/);assert.match(source,/plate:e\.name/);
});
