'use strict';
// What a sofa full of people is told, and where it is put: one card for everybody, off their heads and off the holes.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html');
const block=head=>{const at=page.indexOf('\n'+head)+1;assert.ok(at>0,'missing '+head);return page.slice(at,page.indexOf('\n}',at)+2)+'\n';},line=head=>{const at=page.indexOf('\n'+head)+1;assert.ok(at>0,'missing '+head);return page.slice(at,page.indexOf('\n',at)+1);};
const Controls=require('../game/controls.js'),Seats=require('../game/seats.js'),nil=()=>{};
const COLS=['#FF5A4E','#2EC4B6','#FFD23F','#9B7BFF'];
// The page's own card on a 1280 by 720 window, on a sheet that keeps every word and where it went.
function sofa(devices,at,o={}){
 const said=[],G={ents:at.map(([x,y],i)=>({id:i,human:i+1,x,y,color:COLS[i]})),clock:1,mode:'ffa',grid:o.grid||[],...o.G};let alpha=1;
 const ctx=new Proxy({},{get:(_,k)=>k==='measureText'?s=>({width:String(s).length*8}):k==='fillText'?(s,x,y)=>said.push({s:String(s),x,y}):k==='globalAlpha'?alpha:nil,set:(_,k,v)=>{if(k==='globalAlpha')alpha=v;return true}});
 const c={G,ctx,NET:{},INPUT:devices[0]==='touch'?'touch':devices[0].startsWith('pad')?'pad':'kbm',SEATS:devices.map((d,i)=>d.startsWith('pad')?{dev:'pad',idx:i}:{dev:d}),classicDevices:new Map(),CONTROLS:o.controls||Controls.fresh(),CKControls:Controls,CKSeats:Seats,CKKitchens:{of:()=>({})},
  HUD_H:800,HUD_W:1280,hudS:.9,hudX:64,hudY:0,offX:64,offY:0,scale:.9,stW:1280,stH:720,T:64,OY:80,NUN:'',CUST:'c',CREAM:'w',Math,isMine:e=>!!e.human,isChicken:e=>!!e.chick,sided:()=>false,touchSeat:()=>1,
  clamp:(v,l,h)=>Math.min(h,Math.max(l,v)),lgrad:nil,rr:nil,hudPx:n=>n,enlarge:nil,keysLeft:()=>5,SET:{},BIG_TEXT:1.2,ownBox:e=>({left:e.x-36,right:e.x+36,top:e.y-120,bottom:e.y<200?e.y+75:e.y+28}),seatInk:null};
 vm.createContext(c);vm.runInContext(['function footTip(','function drawKeyBar(','function quickKeys('].map(block).join('')+line('function keyboardProfile(')+line('function sofa(')+line('function seatInk('),c);
 return {G,c,draw(tip=''){said.length=0;alpha=1;c.tip=tip;vm.runInContext('drawKeyBar(G.ents,tip,0)',c);return said;},get alpha(){return alpha;},get place(){return [Math.round(G.helpX),Math.round(G.helpY)];}};
}
const rowsOf=said=>{const by=new Map();for(const {s,y} of said)by.set(Math.round(y/4),[...(by.get(Math.round(y/4))||[]),s]);return [...by.values()].filter(r=>/^P\d/.test(r[0])).map(r=>r.filter(s=>/^P\d$/.test(s)).join(' '));};
const CORNERS=[[60,140],[1220,140],[60,740],[1220,740]];

test('four controllers read one line, with everybody on it',()=>{
 const said=sofa(['pad0','pad1','pad2','pad3'],CORNERS).draw();assert.deepEqual(rowsOf(said),['P1 P2 P3 P4']);
 assert.equal(said.filter(x=>x.s==='Big swing').length,1);
});
test('people with different buttons get a line each, and nobody is left off',()=>{
 assert.deepEqual(rowsOf(sofa(['kb1','kb2','pad2','pad3'],CORNERS).draw()),['P1','P2','P3 P4']);
 assert.deepEqual(rowsOf(sofa(['kb1','kb2'],CORNERS.slice(0,2)).draw()),['P1','P2']);
 const mine=Controls.fresh();mine.pads[2].atk=[10];assert.deepEqual(rowsOf(sofa(['pad0','pad1','pad2','pad3'],CORNERS,{controls:mine}).draw()),['P1 P2 P4','P3'],'somebody who chose their own');
 assert.deepEqual(rowsOf(sofa(['pad0'],[[640,300]]).draw()),[],'somebody alone needs no name');
});
test('picking up a bow does not split the card in two',()=>{
 const s=sofa(['pad0','pad1','pad2','pad3'],CORNERS);s.G.ents[1].wpn={kind:'bow'};const said=s.draw();
 assert.deepEqual(rowsOf(said),['P1 P2 P3 P4']);assert.ok(said.some(x=>x.s==='Swing'));assert.ok(!said.some(x=>x.s==='Fire'));
 const one=sofa(['pad0'],[[640,300]]);one.G.ents[0].wpn={kind:'bow'};assert.ok(one.draw().some(x=>x.s==='Fire'),'alone it says what the button does now');
});
test('the tags on the card are the colours of the rings on the floor',()=>{
 const s=sofa(['pad0','pad1','pad2','pad3'],CORNERS),inks=[];Object.defineProperty(s.c,'seatInk',{value:e=>{inks.push([e.human,Seats.ink(e.human,e.color,false)]);return 'x';},writable:true});
 s.draw();assert.deepEqual(inks,COLS.map((c,i)=>[i+1,c]));
});
const clear=(s,wide=770)=>{const [x]=s.place,[top,foot]=s.G.helpBar;return !s.G.ents.some(e=>{const o=s.c.ownBox(e);return o.right>x-wide/2&&o.left<x+wide/2&&o.bottom>top&&o.top<foot;});};
test('two friends, one at each end, and the card sits on neither of them, tag included',()=>{
 for(const at of [[[383,138],[380,740]],[[640,200],[200,740]],[[1000,140],[1000,700]],[[640,140],[1100,740]],[[640,140],[640,740]]]){
  const s=sofa(['kb1','kb2'],at);s.draw('A tip');assert.ok(clear(s,680),JSON.stringify(at)+' card at '+s.place);assert.equal(s.alpha,1);
 }
});
test('it stays where it is until somebody walks under it, and then it goes somewhere free',()=>{
 const s=sofa(['pad0','pad1','pad2','pad3'],CORNERS);s.draw();const was=s.place;
 for(const [i,x,y] of [[0,200,300],[1,900,400],[2,500,400]]){Object.assign(s.G.ents[i],{x,y});s.draw();assert.deepEqual(s.place,was,'nobody is under it');}
 Object.assign(s.G.ents[3],{x:was[0],y:was[1]+20});s.draw();assert.notDeepEqual(s.place,was);assert.ok(clear(s),'card at '+s.place+' over '+JSON.stringify(s.G.ents.map(e=>[e.x,e.y])));
});
test('with nowhere left to go you can see your knight through it',()=>{
 const at=[[250,170],[1030,170],[250,420],[1030,420]],s=sofa(['pad0','pad1','pad2','pad3'],at);Object.assign(s.c,{ownBox:e=>({left:0,right:1280,top:0,bottom:800})});s.draw();assert.ok(s.alpha>.3&&s.alpha<.6,'see-through '+s.alpha);
});
test('it does not hide the holes it is warning about when there is floor to sit on',()=>{
 const grid=Array.from({length:11},(_,r)=>(r===9||r===10?'....oooooooo....':'................')+'....');
 const s=sofa(['kb1'],[[640,400]],{grid});s.draw('The dark holes are a long drop. Dash to hop over them.');
 const [,y]=s.place;assert.ok(y<80+9*64-20,'it is above the holes: '+y);
 assert.ok(sofa(['kb1'],[[640,400]]).draw('x')&&true);const plain=sofa(['kb1'],[[640,400]]);plain.draw('x');assert.ok(plain.place[1]>700,'with no holes it stays along the bottom');
});
test('news about who bonked whom sits on top of the card, however many lines the card has',()=>{
 const at=page.indexOf(' if(!G.campaign&&G.feed.length){'),code=page.slice(at,page.indexOf('\n drawCards();',at));
 for(const lines of [1,2,3]){
  const tall=lines*36+30,G={helpY:800-17-tall/2,helpBar:[800-17-tall,800-17,20],feed:[{text:'Player 4: press A when this ends and you are in.',t:3,mine:true}],ents:[{x:300,y:300}],clock:20,tipT:0},rows=[];
  vm.runInNewContext(line('const bottomBars=')+code,{keysShown:()=>true,G,W:1280,H:800,HUD_H:800,hudX:0,hudY:0,hudS:.9,scale:.9,offX:0,offY:0,INPUT:'pad',NUN:'',CUST:'',CREAM:'',SET:{},isMine:()=>true,hudPx:n=>n,ctx:{save(){},restore(){},fill(){},measureText:t=>({width:t.length*8}),fillText:(t,x,y)=>rows.push(y)},rr(){}});
  assert.ok(rows[0]+12<=G.helpBar[0],lines+' lines: news at '+rows[0]+', card from '+G.helpBar[0]);assert.ok(rows[0]>G.helpBar[0]-40,'and right above it');
 }
});
test('the card waits for all four, not for the first two',()=>{
 const c={G:{clock:3,ents:[1,2,3,4].map(human=>({human,keysAt:human<4?1:undefined}))},isMine:e=>!!e.human,KEYS_UP:15,Math};vm.createContext(c);vm.runInContext(block('function keysLeft('),c);
 assert.ok(c.keysLeft()>11);c.G.ents[3].keysAt=2.5;assert.ok(c.keysLeft()<.3);
});
test('the big swing tip names everybody’s button',()=>{
 const seats=[{dev:'kb1'},{dev:'kb2'},{dev:'pad',idx:0},{dev:'pad',idx:1}],tip=(n,role=null,who=1)=>{
  const c={NET:{role},G:{ents:Array.from({length:n},(_,i)=>({human:i+1}))},INPUT:'kbm',SEATS:n>1?seats.slice(0,n):null,classicDevices:new Map(),CONTROLS:Controls.fresh(),CKControls:Controls,touchSeat:()=>9};
  vm.createContext(c);vm.runInContext(block('function bigKey(')+line('function keyboardProfile(')+line('function bigTip('),c);return c.bigTip({human:who});};
 assert.match(tip(1),/^Press Q for a big swing\./);assert.match(tip(2),/^Press Q or U for a big swing\./);assert.match(tip(4),/^Press Q, U or RB for a big swing\./);assert.ok(tip(4).length<70);
 assert.match(tip(2,'client'),/^Press Q for/,'a guest is told their own');
});
test('the knockout card leaves the corner to whoever is standing in it',()=>{
 const show=(at,touch=false,multi=true)=>{
  let where=null;const G={ents:[{human:1,x:640,y:300,dead:true,respawn:1},...at.map(([x,y],i)=>({human:i+2,x,y}))],ev:null},c={G,NET:{},INPUT:touch?'touch':'pad',HUD_H:800,HUD_W:1280,hudS:.9,hudX:64,hudY:0,offX:64,offY:0,scale:.9,stW:1280,SET:{},BIG_TEXT:1.2,CKHorde:{upgrades:()=>null},isMine:e=>!!e.human,enlarge:nil,hudPx:n=>n,Math,ctx:{save(){},restore(){}},CKTournamentArt:{knockout:(_,x)=>{where=x;}}};
  vm.createContext(c);vm.runInContext(line('const bottomBars=')+block('function footTip(')+block('function knockoutRibbon('),c);const go=()=>{vm.runInContext('knockoutRibbon(G.ents[0],"a","b",'+multi+')',c);return where;};go();return {G,go,get where(){return where;}};};
 assert.equal(show([[900,300]]).where,24,'nobody there: the corner, as ever');
 const s=show([[150,740]]);assert.equal(s.where,416,'somebody is there, so it steps to the middle');
 s.G.ents[1].x=1100;assert.equal(s.go(),416,'and does not hop back while they walk off');s.G.ents[1].x=640;assert.equal(s.go(),24,'until it is wanted again');
 assert.equal(show([[150,740],[640,740]]).where,24,'both taken: the corner');assert.equal(show([],false,false).where,24,'alone nothing changes');
});
test('the first costume says whose it is when there are several of you',()=>{
 const make=()=>{const n={children:[],textContent:'',append(...k){n.children.push(...k);},replaceChildren(...k){n.children=[...k];}};return n;},c={document:{createElement:make}};c.CKCollection=require('../game/collection.js');c.globalThis=c;vm.runInNewContext(read('game/collection-ui.js'),c);
 const head=(seat,state)=>{const box=make();c.CKCollectionUI.reward(box,{seat,getState:()=>state,getProfile:()=>({})},state.owned||[]);return box.children[0].textContent;};
 assert.equal(head('',{completed:1}),'Choose your first costume');assert.equal(head('Player 1',{completed:1}),'Player 1, choose your first costume');
 const later={completed:5,choice:c.CKCollection.items[0].id,owned:[c.CKCollection.items[3].id]};assert.equal(head('Player 1',later),'New costume for Player 1');assert.equal(head('',later),'New costume earned');
 assert.match(page,/seat:sofa\(\)\?'Player 1':''/);
});
test('a second saved kitchen is named, not hidden behind New watch',()=>{
 const els={},$=id=>els[id]??={hidden:true,textContent:'',childNodes:[],focus(){}},K=s=>({bakehouse:{name:'The Bakehouse'},hightea:{name:'High Tea'},shoulder:{name:'The Cold Shoulder'}})[s.kitchen||'bakehouse'],kitchens=new Map(),same=s=>{const id=s.kitchen||'bakehouse';if(!kitchens.has(id))kitchens.set(id,K(s));return kitchens.get(id);};
 const run=(kitchen,wave)=>({id:kitchen||'b',state:{kitchen,wave,spice:0,oven:{hp:9,max:36},wood:4,sites:[]}});let all=[];
 const c={$,NET:{},PROG:{receipts:[]},cfg:{spice:0},CKWatch:{K:same,briefing:()=>'',saved:()=>Object.fromEntries(all.map(r=>[r.state.kitchen||'bakehouse',r]))},CKHorde:{SPICES:[{name:'Mild'}],recipes:()=>[]},CKCookbook:{row(){}},cueMusic(){},menuFocus:new Map(),screenReturn:new Map(),showScreen(){},pickKitchen(){},launchWatch(){},cancelReplacement:()=>false};
 vm.createContext(c);vm.runInContext(['function watchChoice(','function warmWatch('].map(block).join(''),c);
 all=[run(undefined,3)];c.warmWatch(true,all[0],'party');assert.equal($('warmNew').textContent,'New watch');assert.equal($('warmWarning').textContent,'Each kitchen keeps its own save.');
 all=[run(undefined,9),run('hightea',3)];c.warmWatch(true,all[1],'party');assert.equal($('warmNew').textContent,'Other kitchens');assert.equal($('warmWarning').textContent,'Also saved: The Bakehouse, wave 9.');
 all.push(run('shoulder',2));c.warmWatch(true,all[1],'party');assert.equal($('warmWarning').textContent,'Also saved: The Bakehouse, wave 9 and The Cold Shoulder, wave 2.');
 c.warmWatch(true,all[1],'kitchens');assert.equal($('warmNew').textContent,'Start again','from a kitchen it is about that one');
});
test('in Horde everybody keeps the colour of their seat, and the helpers are staff in cream',()=>{
 const start=page.slice(page.indexOf('\nfunction start('),page.indexOf('\n}',page.indexOf('\nfunction start('))),look=start.split('\n').find(l=>l.includes('seatLook(e.human-1)')&&l.includes('for(const e of G.ents)'));assert.ok(look);
 const G={ents:[1,2,3,4].map(human=>({human,color:'red',plume:'red'}))},looks=COLS.map(color=>({color,tuft:'match'}));vm.runInNewContext(look,{G,isMine:e=>!!e.human,seatLook:i=>looks[i],CUST:'#FFD23F',PINK:'pink'});
 assert.deepEqual(G.ents.map(e=>e.color),COLS);assert.deepEqual(G.ents.map(e=>e.plume),['#FFD23F','#FFD23F','pink','#FFD23F']);
 const kit=require('./pantry-kit.cjs').page();Object.assign(kit.cfg,{players:2,mode:'teams',map:'courtyard',teamSplit:false,arenaSize:'classic',bots:'full',diff:'normal'});kit.newGame(false);
 for(const e of kit.G.ents)if(e.human)e.color=COLS[e.human-1];kit.world.CKWatch.reset(kit.G,5);const helpers=kit.G.ents.filter(e=>!e.human);
 assert.deepEqual([...kit.G.ents.filter(e=>e.human).map(e=>e.color)],COLS.slice(0,2),'the kitchen repaints nobody');assert.equal(helpers.length,2);
 for(const e of helpers)for(const c of [...COLS,'#FF8FB1','#9BE564','#FF9F43','#4DA8FF'])assert.ok(Seats.apart(e.color,c)>80,e.color+' near '+c);
});
