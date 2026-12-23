'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {orders,clock,rows,couchLine,paint}=require('../game/match-ribbon.js');
const controls=require('../game/controls.js');
test('heist prioritises recovering a missing pie before scoring',()=>{
 const me={team:'red',carry:'blue'},carrier={x:700,y:120};
 const own={team:'red',home:false,carrier,hx:80,hy:300};
 const g={mode:'heist',pies:[own,{team:'blue',carrier:me}]};
 assert.deepEqual(orders(g,me),['Stop their carrier',carrier]);
 own.home=true;own.carrier=null;
 assert.deepEqual(orders(g,me)[1],{x:80,y:300});
 assert.equal(orders(g,null)[1],undefined);
});
test('flag guidance chooses a nearby contested objective and leaves the snapshot untouched',()=>{
 const flags=[{x:3,y:2,name:'A',own:'red'},{x:35,y:2,name:'B'},{x:10,y:2,name:'C',own:'red',contested:true}];
 const g={flags,mode:'flags'},before=JSON.stringify(g);
 assert.equal(orders(g,{team:'red',x:0,y:0})[1],flags[2]);assert.equal(JSON.stringify(g),before);
});
test('race and hot pie guidance respect possession, finish and couch input',()=>{
 const me={laps:3,cp:2},g={mode:'race',cps:[{},{},{x:4,y:5}]};
 assert.equal(orders(g,me)[1],g.cps[2]);me.finished=1;assert.equal(orders(g,me)[1],undefined);
 const pie={mode:'hotpie',hot:{holder:me}};assert.match(orders(pie,me)[0],/pass/);
 assert.equal(clock(.01),'0:01');assert.equal(clock(-1),'0:00');
});
test('in Hot Pie the list during the match goes by who was out last too',()=>{
 const said=[],c=new Proxy({measureText:t=>({width:String(t).length*7}),fillText:t=>said.push(String(t))},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:()=>true});
 const out=(human,outAt)=>({human,name:'Player '+human,chick:true,lives:0,score:0,deaths:3,outAt,laps:0,cp:0}),bot={human:0,name:'Sir Loin',lives:2,score:0,deaths:1,laps:0,cp:0};
 paint(c,{mode:'hotpie',time:60,hot:{holder:null,t:5,max:12},map:{name:'Rooftop'},ents:[out(1,20),out(2,50),bot]},{mine:e=>!!e.human,raceRank:()=>0,name:'Hot Pie'});
 assert.deepEqual(said.filter(t=>/^\d\. /.test(t)),['1. Sir Loin','2. P2','3. P1']);
});
test('a short press survives until the next sample with remapped and shared keyboards',()=>{
 const profile=controls.fresh(),one=controls.keyboard(profile,'kb1',true),two=controls.keyboard(profile,'kb2',true);
 const taps=new Set(['KeyF','KeyK']);
 assert.ok(controls.keyInput(one,{},taps).atk);assert.ok(controls.keyInput(two,{},taps).dash);
 assert.equal(controls.keyInput(two,{},taps).atk,false);
 taps.clear();assert.equal(controls.keyInput(one,{},taps).atk,false);
 one.atk=['KeyB'];taps.add('KeyB');assert.ok(controls.keyInput(one,{},taps).atk);
});// A pretend canvas that remembers the words.
function words(g,mine){
 const out=[],grad={addColorStop(){}},c=new Proxy({},{get:(t,k)=>k in t?t[k]:k==='fillText'?(s,x,y)=>out.push({s:String(s),x,y,px:+/(\d+)px/.exec(t.font)[1]}):k==='createLinearGradient'?()=>grad:()=>{},set:(t,k,v)=>(t[k]=v,true)});
 paint(c,{time:60,chaos:0,map:{name:'Bog'},...g},{mine,raceRank:(a,b)=>b.laps-a.laps,name:'Brawl'});return out;
}
const field=(scores,people)=>scores.map((score,i)=>({human:people.indexOf(i)+1,name:people.includes(i)?'Player '+(people.indexOf(i)+1):'Bot '+i,score}));
test('everybody on the sofa stays on the score list with their true place',()=>{
 const ranked=field([9,8,7,6,5,4,3,2],[0,0]).map((p,i)=>({...p,human:0,id:i})),mine=ids=>p=>ids.includes(p.id);
 const ids=who=>rows(ranked,mine(who)).map(p=>p.id);
 assert.deepEqual(ids([]),[0,1,2]);assert.deepEqual(ids([6]),[0,1,6],'one player reads as before');assert.deepEqual(ids([1]),[0,1,2]);
 assert.deepEqual(ids([6,7]),[0,6,7]);assert.deepEqual(ids([0,7]),[0,1,7]);assert.deepEqual(ids([1,5,6]),[0,1,5,6]);assert.deepEqual(ids([4,5,6,7]),[0,4,5,6,7],'four behind still see who leads');assert.deepEqual(ids([0,1,2,3]),[0,1,2,3]);
 assert.deepEqual(rows(ranked.slice(0,2),mine([0,1])).map(p=>p.id),[0,1]);
 for(let bits=0;bits<256;bits++){const who=[0,1,2,3,4,5,6,7].filter(i=>bits>>i&1);if(who.length>4)continue;const got=ids(who);assert.ok(got.length<=(who.length===4&&!who.includes(0)?5:4)&&(who.length<4||got[0]===0)&&who.every(i=>got.includes(i))&&got.every((v,i)=>!i||got[i-1]<v),JSON.stringify([who,got]));}
});
test('the painted list keeps four rows inside the frame and never says a seat twice',()=>{
 const ents=field([9,8,7,6,1,2,3,4],[4,5,6,7]),out=words({mode:'ffa',ents},p=>p.human>0),list=out.filter(o=>/^\d\. /.test(o.s));
 assert.deepEqual(list.map(o=>o.s),['1. Bot 0','5. P4','6. P3','7. P2','8. P1']);assert.ok(list.every(o=>o.y-o.px/2>=6&&o.y+o.px/2<=73),JSON.stringify(list));
 assert.equal(new Set(list.map(o=>o.x+' '+o.y)).size,5,'no two share a place');assert.deepEqual(out.slice(out.indexOf(list[0])).filter(o=>/^\d+$/.test(o.s)).map(o=>o.s),['9','4','3','2','1'],'each with their own score');
 ents[0].score=0;assert.deepEqual(words({mode:'ffa',ents},p=>p.human>0).filter(o=>/^\d\. /.test(o.s)).map(o=>o.s)[0],'1. Bot 1');
 ents[4].score=20;ents[4].name='Amy';const ahead=words({mode:'ffa',ents},p=>p.human>0).filter(o=>/^\d\. /.test(o.s));assert.equal(ahead.length,4,'a player in front needs no fifth row');assert.equal(ahead[0].s,'1. P1   Amy');
 const tie=field([4,4],[0,1]);tie[0].deaths=3;tie[1].deaths=1;assert.equal(words({mode:'ffa',ents:tie},p=>p.human>0).find(o=>/^1\. /.test(o.s)).s,'1. P2','a level score is split as the results will split it');
});
test('on one side the ribbon counts for each person, and a person alone still sees their team',()=>{
 const ents=field([3,1,0,2],[0,1]).map((p,i)=>({...p,team:i<2?'red':'blue'}));
 assert.equal(couchLine(ents.filter(p=>p.human)),'P1 3  ·  P2 1');
 for(const mode of ['teams','heist','flags'])assert.ok(words({mode,ents,flags:[]},p=>p.human>0).some(o=>o.s==='P1 3  ·  P2 1'),mode);
 const alone=words({mode:'teams',ents},p=>p.human===1);assert.ok(alone.some(o=>o.s==='RED TEAM'));assert.ok(!alone.some(o=>o.s.includes('P1')));
});
