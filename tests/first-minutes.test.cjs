'use strict';
// The first five minutes, for somebody who has never seen the game. Whole matches are played here with a knight nobody is holding.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('./arena-sim.cjs'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replaceAll('\r',''),page=read('index.html');
const block=start=>{const a=page.indexOf(start);assert.ok(a>=0,'missing '+start);return page.slice(a,page.indexOf('\n}',a)+2);};
const line=start=>{const l=page.split('\n').find(l=>l.startsWith(start));assert.ok(l,'missing '+start);return l;};
const hold={},arena=S.open(undefined,code=>code.replace('function humanInput(n,ent){','function humanInput(n,ent){return globalThis.__press(n);')+'\n;globalThis.__left=()=>keysLeft();');
arena.world.__press=n=>({mx:0,my:0,atk:false,dash:false,block:false,heavy:false,faceTo:null,...hold[n]});
const left=()=>arena.world.__left(),press=(what,seconds=.1,n=1)=>{hold[n]=what;run(seconds);delete hold[n];};
function match(seed,{mode='ffa',players=1,map=S.maps[seed%6],diff='easy',size='classic'}={}){
 arena.random(S.seeded(seed));Object.assign(arena.cfg,{players,map,mode,diff,length:180,chaosSpeed:'normal',teamSplit:false,arenaSize:size,bots:'full'});
 arena.newGame(false);arena.initArenaChaos();return arena.G;
}
const run=(seconds,each)=>{for(let f=0;f<seconds*60;f++){arena.update(1/60);each?.();}};

/* ---------- 1. nobody is knocked out while they read the keys ---------- */
test('until somebody presses something nobody aims at them and nothing hurts them, for twelve seconds',()=>{
 for(const mode of ['ffa','teams','hotpie'])for(let seed=1;seed<=6;seed++){
  const G=match(seed,{mode}),me=G.ents.find(e=>e.human);
  run(11.9,()=>{assert.equal(me.hp,3,mode+' '+seed);assert.ok(!me.dead&&!me.falling&&!me.hot);assert.ok(!G.ents.some(e=>!e.human&&e.ai.target===me),mode+' '+seed+' at '+G.clock.toFixed(1));});
 }
});
test('the hot pie never starts in the hands of somebody still reading',()=>{
 for(let seed=1;seed<=30;seed++){const G=match(seed,{mode:'hotpie'}),me=G.ents.find(e=>e.human);run(6);assert.ok(G.hot.round||G.hot.holder,'it is out');assert.ok(!me.hot,'seed '+seed);}
});
test('it is over at twelve seconds, or at the first press if that is sooner',()=>{
 let late=0;for(let seed=1;seed<=12;seed++){const G=match(seed),me=G.ents.find(e=>e.human);run(20);if(G.ents.some(e=>!e.human&&e.ai.target===me)||me.hp<3||me.deaths)late++;}
 assert.ok(late>=6,'after twelve seconds they are fair game: '+late+' of 12');
 for(const what of [{my:-1},{atk:true},{block:true},{dash:true},{heavy:true}]){const key=Object.keys(what)[0];
  const G=match(3,{diff:'medium'}),me=G.ents.find(e=>e.human);run(5);press(what);
  assert.ok(me.protect<=0,key+' ends it');let aimed=false;run(2,()=>{aimed||=G.ents.some(e=>!e.human&&e.ai.target===me);});assert.ok(aimed,key+' and they are in the fight');
 }
});
test('pressing at once leaves the two seconds everybody gets',()=>{
 const G=match(5),me=G.ents.find(e=>e.human);press({mx:1},1);assert.ok(me.protect>.9&&me.protect<1.1);
});
test('on a sofa each person is left alone until they press something of their own',()=>{
 let one=0;for(let seed=1;seed<=8;seed++){
  const G=match(seed,{players:2}),[a,b]=G.ents.filter(e=>e.human);run(1);press({mx:1},.2);
  run(10,()=>{if(G.ents.some(e=>!e.human&&e.ai.target===a))one++;assert.ok(!G.ents.some(e=>!e.human&&e.ai.target===b));});assert.equal(b.hp,3);
 }
 assert.ok(one>600,'the one who is playing has company');
});
test('never online, never after a knockout, and never in Horde, Story or practice',()=>{
 const rule=vm.runInNewContext('var NET={role:null},G={clock:3};'+line('const READING=')+line('const reading=').replace('const ','var ')+'({reading,G,NET})');
 const e={human:1,deaths:0};assert.equal(rule.reading(e),true);
 rule.NET.role='host';assert.equal(rule.reading(e),false,'a host never favours their own sofa');rule.NET.role=null;
 assert.equal(rule.reading({...e,deaths:1}),false);assert.equal(rule.reading({human:0,deaths:0}),false);
 for(const k of ['horde','campaign','practice','demo']){rule.G[k]=true;assert.equal(rule.reading(e),false,k);rule.G[k]=false;}
 rule.G.clock=12;assert.equal(rule.reading(e),false);
});
test('somebody on their own starts in the emptiest corner, whoever else is where',()=>{
 for(const map of S.maps)for(const size of ['classic','roomier'])for(let seed=1;seed<=8;seed++){
  const G=match(seed,{map,size}),me=G.ents.find(e=>e.human),room=p=>G.spawns.map(q=>Math.hypot(q.x-p.x,q.y-p.y)).sort((a,b)=>a-b)[2];
  assert.ok(room(me)>=Math.max(...G.spawns.map(room))-1,map+' '+seed);
  assert.equal(new Set(G.ents.map(e=>e.x+','+e.y)).size,8,'and nobody shares a mark');
 }
 const corners=new Set();for(let seed=1;seed<=24;seed++){const e=match(seed,{map:'courtyard'}).ents.find(e=>e.human);corners.add(e.x+','+e.y);}assert.equal(corners.size,4,'any of the four');
});
test('the key card waits until they have moved and swung, or fifteen seconds',()=>{
 let G=match(4,{map:'courtyard'});run(14.5);assert.ok(left()>0,'still up for somebody reading');run(.6);assert.ok(left()<=0);
 G=match(4,{map:'courtyard'});const me=G.ents.find(e=>e.human);press({mx:1},1);run(1);assert.ok(!me.dead);assert.ok(left()>0,'moved, but not swung');
 press({atk:true});assert.ok(left()>.4&&left()<.8,'now it can go');run(.8);assert.ok(left()<=0);
 // Two on a sofa share one card, so it waits for both.
 G=match(4,{players:2,map:'courtyard'});press({mx:1,atk:true},.5);run(1);assert.ok(left()>5);press({mx:1,atk:true},.5,2);run(1);assert.ok(left()<=0);
});
test('the key card moves out from over the person it is for, and stays put for everybody else',()=>{
 const G={clock:0,ents:[]},me={x:640,y:300,human:1},pal={x:640,y:300,human:0},nil=()=>{},ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):t[k]??nil,set:()=>true});
 const c={G,ctx,NET:{},INPUT:'keys',HUD_H:720,hudS:1,hudX:0,hudY:0,offX:0,offY:0,scale:1,NUN:'',CUST:'',CREAM:'',Math,quickKeys:()=>[['A','Move'],['B','Swing']],footTip:()=>({x:640,k:1}),headTop:e=>e.y-60,isMine:e=>!!e.human,clamp:(v,l,h)=>Math.min(h,Math.max(l,v)),lgrad:nil,rr:nil,hudPx:n=>n,enlarge:nil,keysLeft:()=>5,me,pal};
 vm.createContext(c);vm.runInContext(block('function drawKeyBar('),c);const draw=who=>{vm.runInContext('drawKeyBar(['+who+'],"",0)',c);return G.helpY;};
 const low=draw('me');assert.ok(low>600,'along the bottom');me.y=200;assert.equal(draw('me'),low,'it does not wander');
 me.y=low+20;const up=draw('me');assert.ok(Math.abs(up-me.y)>90,'out from over them');me.y=300;pal.y=up;assert.equal(draw('pal'),up,'a passing bot moves nothing');
});

/* ---------- 2. nobody stands on the dish cards ---------- */
const kit=require('./pantry-kit.cjs'),KITCHENS=['bakehouse','hightea','shoulder'];
// The moment before a break: one last hen, and everybody where the test wants them. Nobody presses anything.
function lastHen(id,players,spots,seed=3){
 const A=kit.page(),{world,cfg}=A,hands={};A.random(S.seeded(seed));Object.assign(cfg,{players,mode:'teams',map:'courtyard',teamSplit:false,arenaSize:'classic',bots:'full',diff:'normal'});
 A.newGame(false);const G=A.G,H=world.CKHorde;world.CKWatch.reset(G,seed,id);const s=G.horde;H.menu(s,seed);s.wave=4;s.picks[4]='wood';assert.ok(H.start(s));s.hens.length=0;s.boss=null;s.pending=0;
 world.__drive=n=>({mx:0,my:0,atk:false,dash:false,block:false,faceTo:null,...hands[n]});
 G.ents.forEach((e,i)=>Object.assign(e,{x:spots[i][0],y:spots[i][1],vx:0,vy:0}));
 const step=n=>{for(let i=0;i<n;i++)A.update(1/60);};
 return {A,G,H,s,hands,step,cards:()=>H.recipes(s),out(){for(let i=0;i<200&&!H.recipes(s).length;i++)A.update(1/60);assert.ok(H.recipes(s).length>1,'the menu is out');}};
}
// From plume to boots, against the card.
const under=(e,cards)=>cards.some(r=>Math.abs(r.x-e.x)<r.w/2+24&&e.y+10>r.y-r.h/2&&e.y-80<r.y+r.h/2);
const shelves=(()=>{const K=kit.page().world.CKKitchens;return Object.fromEntries(KITCHENS.map(id=>[id,K.of(id).shelf||{x:652,y:244,gap:234,w:222,h:236}]));})();
test('when the dishes come out nobody is left standing on one, in any kitchen, with one to four people',()=>{
 for(const id of KITCHENS)for(let players=1;players<=4;players++)for(let seed=1;seed<=5;seed++){
  const r=S.seeded(seed*31+players),at=shelves[id],K=lastHen(id,players,[0,1,2,3].map(()=>[at.x+(r()-.5)*(at.gap*2+at.w),at.y+(r()-.5)*at.h]),seed);
  K.out();K.step(13);const all=K.G.ents,why=id+' '+players+' '+seed;
  for(const e of all){assert.ok(!e.hop,why);if(e.human)assert.ok(!under(e,K.cards()),why+' at '+Math.round(e.x)+','+Math.round(e.y));}
  const people=all.filter(e=>e.human);
  for(const a of people)for(const b of all)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>36,why+' two in one place');
  for(const e of people)for(const p of [K.s.oven,K.s.bell,K.H.logs(K.s),...K.s.sites])assert.ok(Math.abs(e.x-p.x)>60||Math.abs(e.y-p.y)>45,why+' on the '+(p.kind||'oven'));
 }
});
test('somebody already clear of the cards stays where they are, and nobody hops once the menu is down',()=>{
 for(const id of KITCHENS){
  const at=shelves[id],far=id==='shoulder'?[1000,250]:[640,id==='hightea'?520:560],K=lastHen(id,1,[far,far,far,far]);K.G.ents.length=1;K.out();K.step(20);const me=K.G.ents[0];
  assert.deepEqual([me.x,me.y],far,id);
  Object.assign(me,{x:K.cards()[0].x,y:K.cards()[0].y});K.step(20);assert.ok(under(me,K.cards()),'walking onto one is up to them');
 }
});
test('coming back to life while the menu is down is never on a card',()=>{
 for(const id of KITCHENS)for(let players=1;players<=4;players++){
  const K=lastHen(id,players,[[300,400],[340,400],[380,400],[420,400]]),all=K.G.ents;all.forEach((e,i)=>{Object.assign(e,{dead:true,hp:0,deaths:1,respawn:.6+i*.1})});K.out();K.step(75);
  for(const e of all.filter(e=>e.human)){assert.ok(!e.dead,id);assert.ok(!under(e,K.cards()),id+' '+players+' at '+e.x+','+e.y);for(const o of all)if(o!==e)assert.ok(Math.hypot(o.x-e.x,o.y-e.y)>36,id+' '+players);}
 }
});
test('a dish is still one short walk and one swing away',()=>{
 for(const id of KITCHENS){
  const at=shelves[id],K=lastHen(id,1,[[at.x,at.y],[300,400],[340,400],[380,400]]);K.out();K.step(60);const me=K.G.ents.find(e=>e.human),card=K.cards()[0];
  const gap=()=>[card.x-me.x,card.y-me.y];let t=0;for(;t<180&&(Math.abs(gap()[0])>90||Math.abs(gap()[1])>100);t++){const [x,y]=gap();K.hands[1]={mx:Math.abs(x)>60?Math.sign(x):0,my:Math.abs(y)>90?Math.sign(y):0};K.step(1);}
  assert.ok(t<90,id+' took '+t);K.hands[1]={atk:true};K.step(3);K.hands[1]={};K.step(30);assert.ok(K.s.picks[K.s.wave],id);assert.equal(K.cards().length,0);
 }
});

test('under a card your label and your life bar go below your boots, so the last line can be read',()=>{
 const card={x:640,y:240,w:222,h:236},c={G:{horde:{show:0}},CKWatch:{words:0},dishes:()=>c.cards,cards:[card],headTop:e=>e.y-70,isMine:()=>true,OY:0,offX:0,offY:0,scale:1,hudX:0,hudY:0,hudS:1};
 vm.createContext(c);vm.runInContext(line('const youSize=')+'\n'+block('function underWords('),c);const low=358,at=(x,y)=>c.underWords({x,y});
 assert.equal(at(640,low+90),low+139,'where the hop leaves you');assert.equal(at(740,low+90),low+139);assert.equal(at(640,low+130),0,'far enough down to read over');assert.equal(at(800,low+90),0,'off to the side');
 c.cards=[];assert.equal(at(640,low+90),0,'the cards have gone');delete c.G.horde;assert.equal(at(640,low+90),0);
});

/* ---------- 3. Horde on the front page ---------- */
const menuHtml=page.slice(page.indexOf('<div id="menu"'),page.indexOf('<div class="home-right"')),row=cls=>[...menuHtml.slice(menuHtml.indexOf('<nav class="'+cls)).split('</nav>')[0].matchAll(/<button class="(\w+)[^>]*id="(\w+)"/g)].map(m=>[m[2],m[1]]);
test('Horde has a row of its own under Quick Brawl, and Films is a small button',()=>{
 assert.deepEqual(row('home-routes').map(b=>b[0]),['tAdventure','tQuick','tHorde','tFriends','tFactionBattle'],'so keys, pads and Tab go down them in this order');
 assert.deepEqual(row('home-utilities'),[['tWardrobe','btn'],['tSettings','btn'],['tLedger','btn'],['tHowto','btn'],['tCinema','btn'],['tQuit','btn']]);
 // One line of small buttons, however many there are.
 const css=read('game/ledger.css');assert.match(css,/#menu\.home-ov \.home-utilities\{grid-template-columns:repeat\(6,/);assert.match(css,/:has\(#tQuit\[hidden\]\)\{grid-template-columns:repeat\(5,/);
 assert.doesNotMatch(read('game/great-hall.css'),/#tQuit:not/,'nothing puts Quit on a line of its own');
});
test('it says there is a watch to go back to, on a phone too',()=>{
 const cells={},$=id=>cells[id]??={textContent:'',on:new Set(),classList:{toggle:(k,v)=>v?cells[id].on.add(k):cells[id].on.delete(k)},querySelector:()=>({})},c={$,PROG:{},checkpoint:null,CKWatch:{read:()=>c.checkpoint},sayHeat(){},watchBest:()=>'',refreshHouses(){},quickRules:()=>({mode:'ffa',diff:'easy'}),cfg:{map:'random',length:180,chaosSpeed:'normal'},MAPS:{},MODES:{ffa:{name:''}},arenaSize:v=>v};
 vm.createContext(c);vm.runInContext(block('function refreshQuick('),c);c.refreshQuick();assert.equal(cells.homeHorde.textContent,'Keep hens off the oven');assert.ok(!cells.tHorde.on.has('saved'));
 c.checkpoint={state:{wave:6}};c.refreshQuick();assert.equal(cells.homeHorde.textContent,'Continue \u00b7 Wave 6');assert.ok(cells.tHorde.on.has('saved'));
 assert.match(read('game/great-hall.css'),/\(max-height:540px\) and \(orientation:landscape\) \{[^@]*#tHorde\.saved small \{display:block\}/);
});
test('it opens the same doors as the Horde button in Quick Brawl, and Back goes to the page you came from',()=>{
 const click=page.match(/^\$\('quickHorde'\)\.onclick=.*$/m)[0];assert.equal(click,"$('quickHorde').onclick=$('tHorde').onclick=()=>chooseWatch(false);");
 const back=new Map(),shown=[],c={screenReturn:back,menuFocus:new Map(),cfg:{spice:1},CKKitchenMenu:{deal:()=>null},launchWatch(){},cueMusic(){},showScreen:id=>shown.push(id),watchKitchen:undefined,PARTY:{seats:[]}};
 vm.createContext(c);vm.runInContext(block('function pickKitchen('),c);
 back.set('ovenReturn','menu');c.pickKitchen(false,'old');assert.equal(back.get('kitchens'),'menu','a new watch over a saved one');back.set('ovenReturn','quickRoute');c.pickKitchen(false,'old');assert.equal(back.get('kitchens'),'quickRoute');
 c.pickKitchen(true,'old');assert.equal(back.get('kitchens'),'party');assert.equal(shown.at(-1),'kitchens');
 // Coming straight from the front page, showScreen itself remembers it.
 assert.match(line('function showScreen('),/\['menu','quickRoute','friendsRoute','lobby'\]\.includes\(from\.id\)&&id!=='menu'\)screenReturn\.set\(id,from\.id\)/);
});

/* ---------- 6. the first watch anybody ever has ---------- */
test('a first watch shows the keys and the aim, even to somebody who knows a brawl, and the next one does not',()=>{
 const said=[],c={G:{},NET:{},HUD_H:800,T:64,OY:80,hitsLanded:9,TAUGHT:new Set(['pit']),KEYS_UP:15,ADVENTURE:null,CKKitchens:{of:()=>({})},isMine:e=>!!e.human,controlLine:()=>'',drawKeyBar:(mine,hint)=>said.push(hint)};
 vm.createContext(c);vm.runInContext(block('function keysLeft(')+line('const keysShown=')+'\n'+block('function drawCards('),c);
 const card=(over,...people)=>{said.length=0;c.G={mode:'teams',horde:{},clock:1,ents:people,grid:[],...over};c.drawCards();return said[0]??null;},you={human:1,x:300,y:300,wpn:null},pal={...you,human:2};
 assert.equal(card({firstWatch:true},you),'Keep the hens off the oven.');assert.equal(card({firstWatch:true},you,pal),'Keep the hens off the oven.');assert.equal(card({firstWatch:true,clock:14.9},you),'Keep the hens off the oven.');assert.equal(card({firstWatch:true,clock:15.1},you),null);
 assert.equal(card({},you),null,'a second watch is left alone');c.hitsLanded=0;assert.match(card({},you),/^Share wood/);c.hitsLanded=9;
 // Off and swinging in a second? There is still time to read what it is all for.
 const quick={...you,keysAt:1};assert.ok(card({firstWatch:true,clock:4.8},quick));assert.equal(card({firstWatch:true,clock:5.1},quick),null);
 // What counts as a first: no finished watch on this device, and not one picked up from a save.
 const rule=page.split('\n').find(l=>l.includes('G.firstWatch=true')).trim();
 for(const watches of [0,1]){const G={horde:{}},dealt=[];vm.runInNewContext('if(0);'+rule,{G,spice:1,localStorage:null,CKWatchRecords:{read:()=>({watches})},CKHorde:{menu:()=>dealt.push(1)}});assert.equal(!!G.firstWatch,!watches);assert.equal(dealt.length,watches);}
 assert.match(page,/if\(checkpoint\)\{CKWatch\.resume\(G,checkpoint\);G\.horde\.saved=true;\}\n[^\n]*\n  else\{G\.horde\.spice=spice;/);
});

/* ---------- 7. a swing beside a plot ---------- */
test('in a break every swing beside a plot either does the job or says why not, whichever way you face',()=>{
 for(const id of KITCHENS){
  const K=lastHen(id,1,[[300,400],[300,440],[300,480],[300,520]]);K.G.ents.length=1;K.out();K.H.refuse(K.s);K.step(60);const {G,s}=K,me=G.ents[0];let far=0,did=0,said=0;
  const swing=(x,y,face)=>{Object.assign(me,{x,y,vx:0,vy:0,atkCd:0,swing:0,charge:0,stun:0,face});s.time=20;s.wood=60;s.message='';G.floaters.length=0;K.hands[1]={atk:true,faceTo:face};K.step(2);K.hands[1]={faceTo:face};K.step(22);return Array.from(G.floaters,f=>f.text);};
  for(const p of s.sites)for(let k=0;k<8;k++)for(const d of [50,75,90,100,230]){
   const a=k*Math.PI/4,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;for(const q of s.sites)q.hp=0;
   if(x<150||y<170||x>1130||y>720||[s.bell,s.oven,...s.sites].some(q=>q!==p&&Math.hypot(q.x-x,q.y-y)<Math.max(d,230)&&(d>100||Math.hypot(q.x-x,q.y-y)<130)))continue;
   for(const face of [a,a+Math.PI]){if(id==='shoulder'&&face===a&&d===100)continue;/* On the ice that swing carries you off. */const words=swing(x,y,face),why=[id,p.kind,d,k].join(' ');
    assert.ok(p.hp||d>50,why+' is right there');if(p.hp){did++;assert.ok(d<=100&&!words.includes('STEP CLOSER'),why);}else if(d<=100){said++;assert.ok(words.includes('STEP CLOSER'),why);}else{far++;assert.ok(!words.includes('STEP CLOSER'),why+' is only having a swing');}}
  }
  assert.ok(did>20&&said>20,id+' '+did+' '+said+' '+far);
  // Short of wood is a different answer, and a plot at full strength asks for nothing.
  const p=s.sites.find(p=>Math.hypot(s.bell.x-p.x,s.bell.y-p.y-95)>200);for(const q of s.sites)q.hp=q.max;s.oven.hp=s.oven.max;assert.deepEqual(swing(p.x,p.y+95,0),[],id);
  p.hp=0;assert.deepEqual(swing(p.x,p.y+95,0),['STEP CLOSER'],id);assert.ok(K.H.start(s));for(const q of [p,s.bell])assert.ok(!swing(q.x,q.y+95,0).includes('STEP CLOSER'),'not in a fight');
  // Mabel's cards are the same, once they have landed.
  const M=lastHen(id,1,[[300,400],[300,440],[300,480],[300,520]]);M.G.ents.length=1;M.out();M.step(15);const you=M.G.ents[0],others=[M.s.bell,M.s.oven,M.H.logs(M.s),...M.s.sites],[x,y]=M.cards().flatMap(c=>[-1,0,1].flatMap(i=>[[c.x+i*c.w/2,c.y+c.h/2+88],[c.x-c.w/2-88,c.y+i*90],[c.x+c.w/2+88,c.y+i*90]])).find(([x,y])=>x>150&&x<1130&&y>170&&y<710&&others.every(o=>Math.hypot(o.x-x,o.y-y)>120)&&M.cards().every(c=>Math.abs(x-c.x)>c.w/2+86||Math.abs(y-c.y)>c.h/2+86));
  const at=t=>{Object.assign(you,{x,y,vx:0,vy:0,atkCd:0,swing:0});M.s.time=t;M.G.floaters.length=0;const along=M.cards().some(c=>Math.abs(x-c.x)<=c.w/2)?0:Math.PI/2;M.hands[1]={atk:true,faceTo:along};M.step(2);M.hands[1]={faceTo:along};M.step(16);return Array.from(M.G.floaters,f=>f.text).join();};
  assert.equal(at(29.9),'',id+' still swinging at the last hen');assert.equal(at(20),'STEP CLOSER',id);
 }
});

/* ---------- 8. nobody says "!" ---------- */
test('nobody in a brawl says a lone exclamation mark',()=>{
 let said=0;
 for(const diff of ['easy','medium','hard'])for(let seed=1;seed<=4;seed++){const G=match(seed,{diff});run(20,()=>{for(const b of G.bubbles){said++;assert.match(b.text,/[A-Za-z]/,b.e.name+' said '+b.text);}});}
 assert.ok(said>200,'and they do talk: '+said);
});
