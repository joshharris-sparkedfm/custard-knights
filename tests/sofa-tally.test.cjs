'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../game/sofa-tally.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),fn=name=>source.split('\n').find(l=>l.startsWith('function '+name+'('));
const part=(from,to)=>{const a=source.indexOf(from);assert.ok(a>=0,'missing '+from);return source.slice(a,source.indexOf(to,a));};
const amy={seat:1,name:'Amy',team:'red'},ben={seat:2,name:'Ben',team:'blue'},cat={seat:3,name:'Cat',team:'red'};
const bonk=(by,who,n)=>Array.from({length:n},()=>({by,who}));
test('wins and bonks add up over the evening',()=>{
 let t=T.record(null,{people:[amy,ben],winners:[2],deeds:[...bonk(1,2,3),...bonk(2,1,1)]});
 assert.equal(T.line(t),'Wins tonight: Ben 1. Amy has bonked Ben 3 times. Still friends, we think.');
 t=T.record(t,{people:[amy,ben],winners:[1],deeds:bonk(1,2,2)});t=T.record(t,{people:[amy,ben],winners:[1]});
 assert.equal(T.line(t),'Wins tonight: Amy 2, Ben 1. Amy has bonked Ben 5 times. Ben is planning something.');
 t=T.record(t,{people:[amy,ben],winners:[],deeds:bonk(2,1,4)});assert.match(T.line(t),/Amy and Ben have bonked each other 5 times each\. Very fair\./);
});
test('a new face, a lost seat or a solo match starts or skips the count',()=>{
 const t=T.record(null,{people:[amy,ben],winners:[1]});
 assert.equal(T.record(t,{people:[amy,ben,cat],winners:[3]}).wins[1],undefined);assert.equal(T.record(t,{people:[amy,cat],winners:[]}).rounds,1);
 assert.equal(T.record(t,{people:[amy],winners:[1]}),t,'playing alone for a bit changes nothing');assert.equal(T.record(null,{people:[amy]}),null);assert.equal(T.line(null),'');
 assert.equal(T.record(t,{people:[ben,amy],winners:[1]}).wins[1],2,'seat order does not matter');
 assert.match(T.line(T.record(t,{people:[{...amy,name:'Queen Amy'},ben],winners:[1]})),/Queen Amy 2/);
});
test('one team shares its wins, and the line stays kind when things go badly',()=>{
 const pair=[amy,cat];let t=T.record(null,{people:pair,teams:true,winners:[]});assert.equal(T.line(t),'The bots are getting smug.');
 t=T.record(t,{people:pair,teams:true,winners:[1,3]});assert.equal(T.line(t),'One win together tonight. What a team.');
 t=T.record(t,{people:pair,teams:true,winners:[1,3]});assert.equal(T.line(t),'2 wins together tonight. What a team.');
 const calm=T.record(null,{people:[amy,ben],winners:[]});assert.equal(T.line(calm),'Nobody has bonked anybody. Suspiciously polite.');assert.doesNotMatch(T.line(calm),/0/);
});
test('the line is one short breath, even with four long names',()=>{
 const people=[1,2,3,4].map(seat=>({seat,name:'Wilhelmina Fox',team:null}));let t=null;
 for(const p of people)t=T.record(t,{people,winners:[p.seat],deeds:bonk(p.seat,p.seat%4+1,12)});
 assert.ok(T.line(t).length<175,T.line(t));assert.ok(!/[\u2013\u2014]/.test(T.line(t)));
});
// The shipped results code, fed a finished match.
function match(ents,winners,deeds=[],extra={}){
 const line={hidden:true,textContent:''},c={CKSofaTally:T,G:{mode:'ffa',ents,winners,deeds,...extra},$:()=>line,isMine:e=>!!e.human&&!e.netId,isTeams:m=>m==='teams'};
 vm.createContext(c);vm.runInContext(fn('sofa')+part('let sofaTally=null;','// Titles are handed out').replace('let ','var '),c);c.line=line;return c;
}
const knights=(...list)=>list.map(([human,name,team,netId],id)=>({id,human,name,team,netId}));
test('the results screen counts only people at this PC, and never the oven watch',()=>{
 const e=knights([1,'Amy'],[0,'Bot'],[2,'Ben'],[3,'Far away','','peer']),c=match(e,[e[2]],[{byId:2,victimId:0},{byId:1,victimId:0},{byId:3,victimId:0},{byId:-1,victimId:0},{byId:0,victimId:0,self:true}]);
 c.tallySofa();assert.equal(c.line.hidden,false);assert.equal(c.line.textContent,'Wins tonight: Ben 1. Ben has bonked Amy once. Probably an accident.');
 for(const away of [{horde:{}},{campaign:{}},{practice:true},{firstFight:true}]){const w=match(e,[e[2]],[],away);w.tallySofa();assert.equal(w.line.hidden,true);assert.equal(w.sofaTally,null);}
 const solo=match(knights([1,'Amy'],[0,'Bot']),[]);solo.tallySofa();assert.equal(solo.line.hidden,true);
});
test('leaving a seat clears the count',()=>{
 const c={PARTY:{seats:[{dev:'kb1'},{dev:'kb2'},null,null]},SEATS:null,CUP:null,partyOpen:()=>true,sofaTally:{rounds:3},renderDeviceRecovery(){},renderParty(){},sfx(){},G:null,cfg:{}};
 vm.createContext(c);vm.runInContext(fn('partyLeave'),c);try{c.partyLeave(1);}catch{}assert.equal(c.sofaTally,null);assert.equal(c.PARTY.seats[1],null);
});
test('with a sofa full, results use names instead of “You”',()=>{
 const e=knights([0,'Bot'],[1,'Amy','red'],[2,'Ben','blue']),c=match(e,[]);
 assert.equal(c.sofaPlace(e),'Best on the sofa: Amy, 2nd.');assert.equal(c.sofaPlace([e[2],e[1],e[0]]),'Ben rules the sofa.');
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
