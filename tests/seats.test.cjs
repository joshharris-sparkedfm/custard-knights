'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../game/seats.js');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r',''),fn=name=>source.split('\n').find(l=>l.startsWith('function '+name+'('));
const part=(from,to)=>{const a=source.indexOf(from);assert.ok(a>=0,'missing '+from);return source.slice(a,source.indexOf(to,a));};
// The shipped wardrobe rules, with a pretend save folder.
function wardrobe(saves={},seats=null){
 const c={CKSeats:S,localStorage:{getItem:k=>saves[k]===undefined?null:JSON.stringify(saves[k])},owned:()=>true,SEATS:seats};vm.createContext(c);
 vm.runInContext([part('const HELMS=','\n'),part('const FFA_COLS=','\n'),part('const CAPES=','\n'),part('const EXTRA_COLS=','\n'),part('const METALS=','\n'),part('const EMBLEMS=','\n'),part('const DEFAULT_PROFILE=','\n'),part('function cleanKit(','\nconst PROFILES'),part('const PROFILES=','\n'),fn('loadProfile'),fn('seatLook')].join('\n').replace(/^const /gm,'var '),c);
 return c;
}
test('four people who never touched the wardrobe all look different',()=>{
 const c=wardrobe(),looks=[1,2,3,4].map(n=>c.loadProfile(n));
 assert.deepEqual([looks[0].house,looks[0].helm,looks[0].color],['custardia','great','#FF5A4E'],'player one is as before');
 for(const key of ['helm','plume','emblem','color'])assert.equal(new Set(looks.map(l=>l[key])).size,4,key);
 assert.equal(new Set(looks.slice(0,3).map(l=>l.house)).size,3,'three puddings before one repeats');
 for(const a of looks)for(const b of looks)if(a!==b)assert.ok(S.apart(a.color,b.color)>110,a.color+' '+b.color);
});
test('whatever player one wears, the others keep clear of it',()=>{
 const c=wardrobe();
 for(const house of ['custardia','rice','angel'])for(const color of c.PLAYER_COLS)for(const helm of c.HELMS){
  const w=wardrobe({'ck-profile':{house,color,helm}}),looks=[1,2,3,4].map(n=>w.loadProfile(n)),tag=[house,color,helm].join(' ');
  assert.notEqual(looks[1].house,house,tag);assert.equal(new Set(looks.map(l=>l.helm)).size,4,tag);
  assert.ok(S.apart(looks[1].color,color)>110,tag+' '+looks[1].color);assert.equal(new Set(looks.map(l=>l.color)).size,4,tag);
 }
});
test('a chosen look is always kept, and changing player one moves only the unchosen seats',()=>{
 const mine={house:'custardia',helm:'great',color:'#FF7F66'.replace('#FF7F66','#FF9F43'),emblem:'pie'},c=wardrobe({'ck-profile2':mine});
 assert.equal(c.loadProfile(2).house,'custardia');assert.equal(c.loadProfile(2).helm,'great');assert.equal(c.loadProfile(2).color,'#FF9F43');
 assert.notEqual(c.loadProfile(3).house,'custardia');
 const live=wardrobe();assert.equal(live.loadProfile(2).house,'angel');live.PROFILES[1]={...live.loadProfile(1),house:'angel',color:'#2EC4B6'};
 assert.notEqual(live.loadProfile(2).house,'angel');assert.notEqual(live.seatLook(1).color,'#2EC4B6');
});
test('every way of seating people uses the seat looks',()=>{
 assert.match(source,/applyKit\(e,seatLook\(e\.human-1\),ents,mode\)/);
});
// A pretend canvas that remembers each stroke.
function strokes(seat,color='#FF5A4E'){
 const out=[],c={dash:[],save(){},restore(){},beginPath(){},ellipse(...a){this.oval=a;},setLineDash(d){this.dash=d;},stroke(){out.push({dash:[...this.dash],color:this.strokeStyle,width:this.lineWidth,rx:this.oval[2]});}};
 S.paint(c,seat,0,0,40,20,color);return out;
}
test('each seat has its own ring pattern, so colour is never the only clue',()=>{
 assert.deepEqual([1,2,3,4].map(S.ring),['solid','dashes','double','dots']);
 const shape=seat=>JSON.stringify(strokes(seat,'#000').map(({color,...s})=>s));
 assert.equal(new Set([1,2,3,4].map(shape)).size,4);
 assert.ok(strokes(1).every(s=>!s.dash.length));assert.equal(new Set(strokes(3).map(s=>s.rx)).size,2);
 for(const seat of [2,4])for(const s of strokes(seat)){assert.equal(s.dash.length,2);assert.ok(s.dash[1]>s.width*.3,'gaps stay open');}
});
test('on one team the ring colours differ too, and none of them is the other team',()=>{
 for(const team of ['#FF5A4E','#4DA8FF']){
  const inks=[1,2,3,4].map(n=>S.ink(n,team,true));assert.equal(inks[0],team);
  for(const a of inks)for(const b of inks)if(a!==b)assert.ok(S.apart(a,b)>90,a+' '+b);
  for(const ink of inks.slice(1))for(const side of ['#FF5A4E','#FF7F66','#E8434F','#4DA8FF','#6C7CFF','#2EC4B6'])assert.ok(S.apart(ink,side)>90,ink+' near '+side);
 }
 assert.equal(S.ink(3,'#123456',false),'#123456');
 // Nobody is handed the colour another seat was just shown.
 const seats=[2,3,4].reduce((all,n)=>[...all,S.look(n,all)],[{color:'#FF5A4E'}]).map(l=>l.color);
 for(const n of [2,3,4])for(const m of [2,3,4])if(m!==n)assert.ok(S.apart(S.ink(n,'#FF5A4E',true),seats[m-1])>100,'seat '+n+' looks like seat '+m);
});
test('one person alone keeps the plain ring and their own colour',()=>{
 const c={G:{mode:'teams'},CKSeats:S,CUST:'#fff',isMine:e=>!!e.human,isTeams:()=>true};vm.createContext(c);vm.runInContext(fn('sofa')+fn('seatInk')+/^const sided=.*$/m.exec(source)[0],c);
 const p2={human:2,color:'#FF7F66'};
 c.G.ents=[p2,{human:0}];assert.equal(c.sofa(),false);assert.equal(c.seatInk(p2),'#FF7F66');
 c.G.ents.push({human:1,color:'#FF5A4E'});assert.equal(c.sofa(),true);assert.equal(c.seatInk(p2),'#9BE564');
 // The Horde crew are one team, so there each ring keeps the colour of the knight on it.
 c.G.horde={};assert.equal(c.seatInk(p2),'#FF7F66');delete c.G.horde;
 assert.match(part('function footRing(','\n}'),/CKSeats\.paint\(ctx,sofa\(\)\?e\.human:1/);assert.equal(source.split('youLabel(e),seatInk(e)').length-1,3);
});
