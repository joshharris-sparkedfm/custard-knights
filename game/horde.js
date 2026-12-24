// Authoritative rules for the cooperative oven defence. JSON state also travels in room snapshots.
(function(root){
'use strict';
const LAST=15;
const foes=root.CKFoes||(typeof require==='function'?require('./foes.js'):null);
// Mabel's pantry: what can be picked between waves, and which three turn up. Without it the watch plays the way
// Beta 148 did, with the thirteen recipes below.
const pantry=typeof module!=='undefined'&&module.exports?require('./pantry-upgrades.js'):root.CKPantry||null;
const BOSSES=Object.freeze({
 5:{id:'peck',name:'Sergeant Peck',hp:15,warning:'Dodge his rush. Make him hit a barricade.'},
 10:{id:'coop',name:'The Siege Coop',hp:23,warning:'Parry the ram. Its bell calls hens through both side gates.'},
 15:{id:'mother',name:'Motherclukka',hp:30,warning:'Guard the oven. Parry her peck to stun her.'}
});
// A guest at the table. It borrows the strength of the boss whose wave it
// takes, and needs more of it: it spends half the fight lying on its back.
const HEARTY=1.65;
const ROAST=Object.freeze({id:'roast',name:'The Sunday Roast',warning:'Too crispy to cut! Dodge its flop, then carve it on its back.'});
// How big a boss is when it walks in. BOSSES keeps the plain number, and what the crew brings to the fight is weighed
// here and nowhere else: how hot they asked for it, how many people came and how many recipes they hold.
// The Long Night is one heat for everybody. The Roast is served in helpings, so its own numbers already fit any crew.
const SIZE=Object.freeze({peck:3.6,coop:2.9,mother:4.1,heat:Object.freeze([1,1.08,1.16]),night:.6,friend:.7,recipe:.03,most:14});
const upgrades=s=>Object.values(s.picks||{}).filter(id=>id&&id!=='wood').length;
function heft(s,boss){
 if(!SIZE[boss.id])return boss.hp;
 const heat=s.wave>LAST?SIZE.night:SIZE.heat[s.spice]||1,friends=Math.max(1,s.people||1)-1,plain=BOSSES[(s.wave-1)%LAST+1]?.hp||boss.hp;
 // In the Long Night each of them comes back bigger, but not so much bigger that a fight becomes a shift.
 return Math.round(Math.sqrt(plain*boss.hp)*SIZE[boss.id]*heat*(1+SIZE.friend*friends)*(1+SIZE.recipe*Math.min(SIZE.most,upgrades(s))));
}
const TYPES=Object.freeze({
 wall:{name:'Barricade',cost:3,max:12},
 trap:{name:'Pie trap',cost:4,max:6},
 cannon:{name:'Custard cannon',cost:6,max:11}
});
const HOUSE=Object.freeze([
 {id:'crust',name:'Iron crust',bonus:'+6 wall strength',kind:'wall',extra:6},
 {id:'cream',name:'Double cream',bonus:'+5 cannon shots',kind:'cannon',extra:5},
 {id:'jam',name:'Bramble pie',bonus:'+3 uses per trap',kind:'trap',extra:3},
 {id:'brew',name:'Quick brew',bonus:'Return 2s sooner'},
 // Served in the Long Night, with one early taste on a varied watch. Two are dealt at a time from a shuffled
 // deck, so two nights rarely build the same kitchen.
 {id:'bricks',name:'Baked bricks',bonus:'+12 oven strength',night:true},
 {id:'toffee',name:'Sticky toffee',bonus:'Every pie slows hens',night:true},
 {id:'pepper',name:'Cracked pepper',bonus:'Cannons fire faster',night:true},
 {id:'apron',name:'Spare aprons',bonus:'Return 1s sooner',night:true},
 {id:'pin',name:'Rolling pin',bonus:'Bashes send hens far',night:true},
 {id:'crumbs',name:'Crumb trail',bonus:'+3 wood every wave',night:true},
 {id:'glaze',name:'Hot glaze',bonus:'Walls burn attackers',night:true},
 {id:'leftovers',name:'Leftovers',bonus:'Oven mends 4 a wave',night:true},
 {id:'mustard',name:'Hot mustard',bonus:'Hit bosses harder',night:true}
]);
const RECIPES=pantry?pantry.LIST:HOUSE;
const has=(s,id)=>Object.values(s.picks).includes(id);
const level=(s,id)=>pantry?pantry.level(s,id):has(s,id)?1:0;
// How hot the crew asked for it. Mild is the watch everybody played before there was a choice, so older
// saves and records keep their meaning. Hotter sends more hens sooner. Nobody hits harder or lives longer.
// Extra hot never has more than twelve out at once: every one of them is trouble, and small phones have to keep up.
const SPICES=Object.freeze([
 {name:'Mild',birds:0,pace:1,crowd:0,pay:1},
 {name:'Hot',birds:5,pace:.8,crowd:2,pay:1.25,nerve:.25},
 {name:'Extra hot',birds:7,pace:.6,crowd:4,most:12,pay:1.5,lean:Object.freeze({every:50,break:1}),nerve:.55,chew:3}
]);
const spice=s=>SPICES[s.spice]||SPICES[0];
// Extra hot runs a leaner kitchen, or a bigger flock simply pays for a bigger wall. Only until the Long Night.
const lean=s=>s.wave<=LAST?spice(s).lean:s.wood>=SHED?STACKED:null,STACKED=Object.freeze({every:Infinity,break:5});
// Extra hot hens have a taste for barricades, so two cheap walls cannot hold a flock that only comes twelve at a time.
const chew=s=>s.wave<=LAST?spice(s).chew||1:1;
// Seconds a helper dithers before each swing when nobody is leading. Hens that fight back put the wind up the
// kitchen staff, so the hotter it gets the more a watch needs you in it. A cannon or two behind them settles
// anybody. Not in the Long Night.
const nerve=s=>s.wave<=LAST?(spice(s).nerve||0)*Math.max(0,1-s.sites.filter(p=>p.kind!=='wall'&&p.hp>0).length/2):0;
// Hotter flocks fight back. Hot gives each trick a wave to itself before the next one turns up.
// Extra hot hurries them. Mild has none, ever, so it stays the watch everybody already knows.
// The seeded hatch decides who carries eggs, so the gate boards can count them.
const TRICKS=Object.freeze([
 null,
 Object.freeze({cross:2,eggs:4,pile:6,shells:2,every:6}),
 Object.freeze({cross:1,eggs:2,pile:3,shells:3,every:5})
]);
const trick=(s,k)=>{const t=TRICKS[s.spice];return !!t&&s.wave>=t[k]};
// The Long Night. Wave 15 is a complete win and always pays first. A crew that
// stays keeps its kitchen and faces waves without end, so every night is lost
// eventually and the score is how long the oven stayed lit.
const NIGHT_LAST=99;
const MOODS=Object.freeze({
 stampede:{name:'Stampede',warning:'A stampede! Half of them are runners.'},
 iron:{name:'Iron night',warning:'Iron night. Twice as many armoured hens.'},
 feathers:{name:'Feather storm',warning:'A feather storm! A bigger flock, hardly any armour.'},
 march:{name:'One gate',warning:'They have picked one gate. Read the boards.'},
 skittles:{name:'Skittles',foes:true,warning:'Skittles! Boot the big eggs back down the lanes.'}
});
// Skittles is made of new hens, so a watch that began before them never deals it.
const moods=s=>Object.keys(MOODS).filter(k=>s.cast||!MOODS[k].foes);
const deal=(seed,n)=>{let x=(seed^Math.imul(n+1,0x9e3779b1))>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;return (x^x>>>15)>>>0};
// Fixed for the whole run by its own seed, never by the moving hatch stream.
function mood(s,n=s.wave){
 if(n%5===0)return null;
 if(n<=LAST)return special(s,n);
 if(!s.night)return null;
 const keys=moods(s),turn=n-LAST-1,round=Math.floor(turn/5);
 // Four nights between bosses, four moods: shuffle each set, so none repeats.
 const order=keys.map((k,i)=>[deal(s.night.seed+round*31,i),k]).sort((a,b)=>a[0]-b[0]);
 return order[turn%5][1];
}
// After the first watch, each run plans its own menu: two themed waves and
// shuffled recipes. The first five waves always teach the same lesson.
function special(s,n){
 if(!s.menu||n<6)return null;
 const seed=s.menu.seed,early=6+deal(seed,1)%4,late=11+deal(seed,2)%4;
 if(n!==early&&n!==late)return null;
 const keys=moods(s),first=deal(seed,3)%keys.length;
 return keys[n===early?first:(first+1+deal(seed,4)%(keys.length-1))%keys.length];
}
// The Sunday Roast never comes to a first watch. After that it takes wave 5 or
// 10, fixed by the run's own seed. In the Long Night it takes one of every
// three boss waves, and never Motherclukka's.
function guest(s,n=s.wave){
 if(n%5)return false;
 if(n<=LAST)return !!s.menu&&n===(deal(s.menu.seed,7)%2?5:10);
 if(!s.night)return false;
 const k=(n-LAST)/5-1,round=Math.floor(k/3);
 return k%3===deal(s.night.seed+round*17,9)%2;
}
function menu(s,seed=s.seed){
 if(s.wave===1&&s.phase==='build'&&!s.menu)s.menu={seed:(seed^0x3c6ef372)>>>0};
 return s.menu;
}
// Two of the four house recipes first, then one that is left and one guest.
function specials(s,n){
 const order=list=>list.map(i=>[deal(s.menu.seed^0x51ed270b,i),i]).sort((a,b)=>a[0]-b[0]).map(r=>r[1]);
 const house=order([0,1,2,3]);
 if(n===6)return house.slice(0,2);
 return [house.slice(2).find(i=>!has(s,HOUSE[i].id)),order(HOUSE.map((r,i)=>r.night&&r.id!=='apron'?i:-1).filter(i=>i>=0))[0]];
}
const nightPick=n=>n>LAST&&[0,2].includes((n-LAST-1)%5);
// How recipes were dealt up to Beta 148. Saves from then are still checked against it.
function oldRecipes(s){
 if(s.phase!=='build'||s.picks[s.wave])return [];
 let offer=s.wave===6?[0,1]:s.wave===11?[2,3]:[];
 if(s.menu&&offer.length)offer=specials(s,s.wave);
 if(s.night&&nightPick(s.wave)){
  offer=HOUSE.map((r,i)=>[deal(s.night.seed^0x5ca1ab1e,i),i,r]).filter(([,,r])=>r.night&&!has(s,r.id))
   .sort((a,b)=>a[0]-b[0]).slice(0,2).map(r=>r[1]);
 }
 return offer.map((index,i)=>({kind:'recipe',index,x:904,y:348+200*i}));
}
// Where Mabel puts the cards down: the back of the court, clear of the oven, the bell and every thumb on a small
// phone. A kitchen laid out another way can say where its own shelf is with s.shelf.
const SHELF=Object.freeze({x:652,y:244,gap:234,w:222,h:236,logs:Object.freeze({x:206,y:226})});
function recipes(s){
 if(!pantry)return oldRecipes(s);
 const ids=pantry.table(s),at=s.shelf||SHELF;
 return ids.map((id,i)=>({kind:'recipe',id,index:pantry.byId[id].index,x:at.x+(i-(ids.length-1)/2)*at.gap,y:at.y,w:at.w,h:at.h}));
}
// The wood you can have instead. It goes away with the cards.
const logs=s=>pantry&&recipes(s).length?{kind:'logs',...(s.shelf||SHELF).logs}:null;
// Anything under a card waits until the card has gone.
const covered=(s,p)=>recipes(s).some(r=>r.w&&Math.abs(r.x-p.x)<r.w/2+26&&Math.abs(r.y-p.y)<r.h/2+26);
function choose(s,index){
 if(!pantry)return oldChoose(s,index);
 const got=pantry.take(s,RECIPES[index]?.id);
 if(got)lastOrders(s);
 return got;
}
function refuse(s){
 const had=recipes(s).length>0;
 if(pantry)pantry.refuse(s);else if(had)s.picks[s.wave]='wood';
 if(had)pay(s,3);return had;
}
// A pick out of an older save, taken only if that version really offered it.
function oldChoose(s,index){
 if(!oldRecipes(s).some(p=>p.index===index))return null;
 const r=HOUSE[index];
 s.picks[s.wave]=r.id;
 if(r.id==='brew')s.respawn=2.5;
 else if(r.id==='apron')s.respawn=Math.max(1.5,s.respawn-1);
 else if(r.id==='bricks'){s.oven.max+=12;s.oven.hp+=12;}
 else for(const p of s.sites)if(p.kind===r.kind){
  p.max+=r.extra;
  if(p.hp>0)p.hp+=r.extra;
 }
 return r;
}
// A builder and a duellist share the same take. Avoid paying for
// individual last hits when a trap or a bot can land the killing blow.
function earnings(s){
 // Waves 1 to 15 were already paid when the crew won them.
 if(s.night){const held=Math.max(0,s.completed-LAST);return held*2+Math.floor(held/5)*6;}
 return Math.round((Math.min(LAST,s.completed)+Math.floor(s.completed/5)*3+(s.phase==='won'?6:0))*spice(s).pay);
}
const RANKS=['Sergeant','Captain','Major','Colonel','General','Field Marshal'];
const SERVINGS=['','The Bank Holiday Roast','The Christmas Dinner','The Second Helping','The Third Helping'];
function nightBoss(n,visit=false){
 const base=BOSSES[(n-1)%LAST+1],round=Math.floor((n-1)/LAST);
 if(!base)return null;
 if(visit)return {...ROAST,name:SERVINGS[round]||'Endless Leftovers',hp:Math.round(base.hp*HEARTY*(1+.5*round))};
 const name=base.id==='peck'?(RANKS[round]||RANKS.at(-1))+' Peck':
  base.id==='coop'?'Siege Coop Mark '+(['','','II','III','IV','V','VI'][round+1]||'VII'):
  (round>1?'Great-':'')+'Grandmotherclukka';
 return {...base,name,hp:Math.round(base.hp*(1+.5*round)),
  warning:base.warning.replace('Parry her peck',"Parry Grandma's peck")};
}
function nightWave(n,kind,visit){
 const boss=nightBoss(n,visit),k=n-LAST;
 return {number:n,boss,total:Math.round(boss?22+k*1.6:(36+k*3.4)*(kind==='feathers'?1.4:kind==='iron'?.8:1)),
  interval:Math.max(.17,.33-k*.008)*(boss?1.34:1),cap:Math.min(34,20+k),
  warning:boss?boss.warning:MOODS[kind]?.warning||'The Long Night goes on.'};
}
// The Long Night is the same for every crew, whatever heat got them there.
function wave(number,kind=null,hot=SPICES[0],visit=false){
 if(Number.isInteger(number)&&number>LAST&&number<=NIGHT_LAST)return nightWave(number,kind,visit);
 if(!Number.isInteger(number)||number<1||number>LAST)throw RangeError('Unknown wave');
 const usual=BOSSES[number]||null,boss=usual&&visit?{...ROAST,hp:Math.round(usual.hp*HEARTY)}:usual;
 return {number,boss,total:Math.round((4+number*2+hot.birds)*(kind==='feathers'?1.35:kind==='iron'?.85:1)),interval:Math.max(.34,1.36-number*.073)*(boss?1.34:1)*hot.pace,cap:Math.min(5+number+hot.crowd,hot.most||99),
  warning:boss?boss.warning:MOODS[kind]?MOODS[kind].warning:number<3?'Stop the hens reaching the oven.':number===3?'Runners take two hits. Bash one into another hen!':number===4?'Block + Swing knocks hens into each other.':'Armoured hens take three hits.'};
}
function create(oven,sockets,seed=136){
 return {seed:seed>>>0,phase:'build',wave:1,completed:0,time:25,wood:10,earned:0,respawn:4.5,picks:{},
  oven:{x:oven.x,y:oven.y,hp:36,max:36,kind:'oven'},
  sites:sockets.map(({kind,x,y},id)=>({id,x,y,kind,hp:0,max:TYPES[kind].max,cd:0})),
  nextId:1,pending:0,spawnIn:0,hens:[],boss:null,shots:[],kills:0,builds:0,repairs:0};
}
function quote(s,site){
 if(s.phase!=='build'||!site||site.hp>=site.max)return null;
 const less=n=>Math.max(1,n-2*level(s,'coupon'));
 if(site===s.oven)return {verb:'Repair',name:'Oven',cost:less(3),amount:8};
 if(!s.sites.includes(site))return null;
 const type=TYPES[site.kind];
 return {verb:site.hp?'Repair':'Build',name:type.name,cost:less(site.hp?2:type.cost),amount:site.max};
}
const LAST_ORDERS=8;
// Nothing left that anybody can buy: ring in eight seconds. A crew that saves its wood keeps the whole break.
function lastOrders(s){
 const can=p=>{const n=quote(s,p);return n&&n.cost<=s.wood};
 if(s.time>LAST_ORDERS&&!recipes(s).length&&![s.oven,...s.sites].some(can))s.time=LAST_ORDERS;
}
function build(s,site){
 const q=quote(s,site);
 if(!q||s.wood<q.cost)return false;
 s.wood-=q.cost;
 if(site.hp)s.repairs++;else s.builds++;
 site.hp=Math.min(site.max,site.hp+q.amount);
 lastOrders(s);
 return true;
}
// Each site can take one deliberate shield bash per wave. Nearby enemies
// always take precedence so fighting beside a wall cannot spend supplies.
function stokeTarget(s,e){
 if(s.phase!=='attack'||!e.human||e.dead||s.wood<1)return null;
 const near=b=>Math.hypot(b.x-e.x,b.y-e.y);
 if((s.boss&&near(s.boss)<155)||s.hens.some(b=>near(b)<121))return null;
 return s.sites.find(p=>p.hp>0&&p.stoked!==s.wave&&near(p)<68)||null;
}
// Keep resources within the range accepted by the break checkpoint.
const WOOD_LIMIT=1000;
// The woodshed holds 99. By night nothing goes in once it is full, and by day no dish may fill it past that: a long
// night with every money dish used to end with eight hundred wood and nothing to spend it on.
const SHED=pantry?.SHED||99;
function pay(s,n,dish=false){
 n=Math.min(n,Math.max(0,(dish||s.wave>LAST?Math.max(s.wood,SHED):WOOD_LIMIT)-s.wood));
 s.wood+=n;s.earned=Math.min(WOOD_LIMIT,s.earned+n);return n;
}
// The second runner carries part of the ordinary wave payment. One
// melee interception supplies dry wood for the next stoke in this wave.
function intercept(s,b,e){
 if(s.phase!=='attack'||s.wave%5!==4||s.kindling||!b.bundle||!e.human||e.dead||s.wood>=WOOD_LIMIT)return false;
 b.bundle=false;s.kindling='dry';pay(s,1);
 return true;
}
function stoke(s,e){
 if(e.swingKind!=='bash'||e.hitSet.length)return null;
 const p=stokeTarget(s,e);
 if(!p)return null;
 e.hitSet.push('stoke');
 p.stoked=s.wave;p.fuel=p.kind==='wall'?3:2;p.cd=0;
 if(s.kindling==='dry'){p.fuel++;s.kindling='spent'}
 if(p.kind==='wall')p.hp=Math.min(p.max,p.hp+4);
 else p.hp=Math.max(p.hp,p.fuel); // One wood buys two usable shots even at one remaining.
 s.wood--;s.stokes=(s.stokes||0)+1;
 return p;
}
// Leave the results and carry on with the same crew, kitchen and wood.
function stay(s,seed=s.seed){
 if(s.phase!=='won'||s.night)return false;
 s.night={seed:seed>>>0};s.phase='build';s.wave=LAST+1;s.time=30;s.near=0;
 s.hens=[];s.shots=[];s.boss=null;s.brood=null;s.gravy=null;s.pending=0;s.kindling=null;
 pay(s,10);
 return true;
}
// Word gets round. Every time Mabel puts the menu out, a few more hens hear about it: a bigger flock over the same
// time, never more on the floor at once, so nobody's phone has more to draw. Mild never grows: it stays the watch
// everybody already knows. It counts menus, not dishes, so eating is always better than not
// eating, and a kitchen saved in Beta 148 with its two books stays as gentle as it was. The boards at the gates count
// them all, so nobody is surprised.
const GREED=Object.freeze([0,.08,.13]),NIGHT_GREED=.035,FULL=14;
// The menu on the table counts from the moment it comes out, or the boards would change their minds when you picked.
const served=s=>pantry?Object.keys(s.picks).length+(!s.picks[s.wave]&&pantry.plates(s)?1:0):0,menus=s=>Math.min(FULL,served(s));
const appetite=s=>1+(s.wave>LAST?NIGHT_GREED:GREED[s.spice]||0)*menus(s);
// At Extra hot they have also been eating well. One more hit for every so many menus, for the ones in armour and the ones that run.
const HEARTS=Object.freeze([null,null,Object.freeze({heavy:2,runner:6,hen:11})]);
// By night they all do, whatever the heat, or a crew with forty dishes would still be there at breakfast.
const FEAST=Object.freeze({heavy:2,runner:3,hen:5}),SUPPER=13;
const hearty=(s,type)=>{
 if(s.wave>LAST){const k=Math.max(0,served(s)-SUPPER);return Math.floor(k/FEAST[type]*(1+k/20))}
 if(s.wave<6)return 0; // The first five waves teach. Nobody meets their first armoured hen with extra padding.
 const every=HEARTS[s.spice]?.[type];return every?Math.floor(menus(s)/every):0;
};
function now(s){
 const w=wave(s.wave,mood(s),spice(s),guest(s)),k=appetite(s),flock=has(s,'flock')?10/9:1;if(k===1&&flock===1)return w;
 return {...w,total:Math.round(w.total*k*flock),interval:w.interval/k};
}
function start(s){
 if(s.phase!=='build')return false;
 const w=now(s);
 refuse(s);
 s.phase='attack';s.kindling=null;s.time=0;s.spawnIn=0;s.pending=w.total;s.hatched=0;
 for(const p of s.sites)p.fuel=0;
 if(w.boss){const hp=heft(s,w.boss);s.boss={...w.boss,hp,max:hp,cd:2,state:'approach',timer:0};}
 return true;
}
// Which new hens turn up, and at which places in the queue. Saved facts only (menu, night, heat, kitchen, wave), so the
// gate boards, a picked up save and the hatch always agree. Never look at the moving seed, the dishes or the crew in here.
const lesson=(s,n)=>!!mood(s,n)||Object.values(TRICKS[s.spice]||{}).some((v,i)=>i<3&&v===n);
function newcomers(s){
 if(!s.cast||!foes)return {};
 const own={};if(s.menu)for(let n=6;n<LAST;n++){const who=foes.THEME[mood(s,n)];if(who)own[n]=who}
 return {...foes.newcomers(s.menu?.seed??null,s.spice||0,n=>lesson(s,n),Object.values(own),s.kitchen),...own};
}
let line={key:''};
function lineup(s){
 if(!s.cast||!foes)return null;
 const n=s.wave,kind=mood(s),night=n>LAST,key=[n,s.spice||0,kind,s.menu?.seed,s.night?.seed,s.kitchen].join();
 if(line.key===key)return line.list;
 // The plain size of the wave. A greedy menu brings more hens, and the extra ones are ordinary.
 const total=wave(n,kind,spice(s),guest(s)).total,met=newcomers(s);
 const kinds=night?foes.KINDS.filter(k=>foes.can(k,s.spice||0,s.kitchen)):[...new Set(Object.entries(met).filter(([w])=>+w<n).map(([,k])=>k))];
 line={key,list:foes.fill({seed:(s.night||s.menu)?.seed??148,wave:n,spice:s.spice||0,total,mood:kind,kinds,debut:night?null:met[n],boss:n%5===0,plain:o=>slot(s,o,kind)})};
 return line.list;
}
const kindAt=(s,order,kind)=>kind==='stampede'?(order%5===4?'heavy':order%2?'runner':'hen'):
  kind==='iron'?(order%5===4||order%5===1?'heavy':order%3===2?'runner':'hen'):
  kind==='feathers'?(order%12===11?'heavy':order%4===2?'runner':'hen'):
  s.wave>=4&&order%5===4?'heavy':s.wave>=3&&order%3===2?'runner':'hen';
const slot=(s,order,kind)=>{const type=kindAt(s,order,kind);return s.wave%5===4&&order===5&&type==='runner'?'bundle':type==='hen'&&trick(s,'eggs')&&order%TRICKS[s.spice].every===1?'eggs':type};
// The seeded stream matches the gate forecast. Boss reinforcements use
// the side doors independently so they never steal a forecast hatch.
function peek(s,order=s.hatched||0,seed=s.seed,lanes=3){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const kind=mood(s);
 let lane=(order+(seed>>>19))%lanes;
 // Three in every four take the chosen gate. The boards still show it.
 if(kind==='march'&&order%4)lane=deal((s.night||s.menu).seed,s.wave)%lanes;
 const foe=lineup(s)?.[order];
 if(foe)return {lane,type:foes.FOES[foe].base,seed,bundle:false,foe};
 const type=kindAt(s,order,kind);
 const row={lane,type,seed,bundle:s.wave%5===4&&order===5&&type==='runner'};
 if(type==='hen'&&trick(s,'eggs')&&order%TRICKS[s.spice].every===1)row.eggs=TRICKS[s.spice].shells;
 return row;
}
// The boss calls from both side doors independently of the wave seed.
const calls=Object.freeze({
 coop:Object.freeze({perGate:2,limit:4}),
 mother:Object.freeze({perGate:4,limit:5})
});
const callHold=.8;
function forecast(s){
 const build=s.phase==='build',w=now(s);
 const rows=Array.from({length:3},(_,i)=>({total:0,hen:0,heavy:0,runner:0,boss:i===1&&build?w.boss?.name||null:null}));
 const call=calls[(build?w.boss:s.boss)?.id];
 if(call)rows[0].perCall=rows[2].perCall=call.perGate;
 const count=build?w.total:s.pending;
 let seed=s.seed;
 for(let j=0;j<count;j++){
  const next=peek(s,(build?0:s.hatched||0)+j,seed);
  seed=next.seed;
  if(next.bundle)rows[next.lane].bundle=true;
  if(next.eggs)rows[next.lane].throwers=(rows[next.lane].throwers||0)+1;
  rows[next.lane].total++;
  if(next.foe){const f=rows[next.lane].foes??={};f[next.foe]=(f[next.foe]||0)+1}else rows[next.lane][next.type]++;
 }
 return rows;
}
function rally(s){
 const boss=s.boss,call=calls[boss?.id];
 if(s.phase!=='attack'||!call||s.brood)return false;
 const batch=boss.batch||0;
 if(batch>=call.limit)return false;
 boss.batch=batch+1;
 s.brood={left:call.perGate*2,delay:1.15,queen:boss.id==='mother'};
 return true;
}
function firstPair(q){
 return q&&q.left===calls[q.queen?'mother':'coop'].perGate*2;
}
function holdCall(s,boss){
 // Only the first live contact inside the warning can buy time. Once
 // the hatch is ready, even a crowded court cannot reopen this window.
 const q=s.brood;
 if(s.phase!=='attack'||!boss||boss!==s.boss||!(boss.hp>0)||
    !firstPair(q)||q.held||!(q.delay>0))return false;
 q.delay+=callHold;q.held=true;
 return true;
}
function sideHatch(s){
 const q=s.brood;
 if(!q||s.phase!=='attack'||q.delay>0||s.hens.length>=now(s).cap)return null;
 // Pairs emerge a fraction apart and arrive together on opposite lanes.
 const lane=q.left%2?2:0,type=q.left>(q.queen?6:2)?'heavy':'runner';
 q.left--;
 if(q.left)q.delay=q.left%2?.08:.52;else s.brood=null;
 return bird(s,lane,type);
}
// Half the flock waits for the second round and a fifth for the last, so a boss never fights in an empty kitchen.
// A Long Night flock is so big that most of it waits to see who wins.
const RESERVE=Object.freeze([0,.5,.22,0]),RESERVE_NIGHT=Object.freeze([0,.82,.74,.66]);
const held=s=>!!s.boss?.stage&&s.pending<=Math.floor(now(s).total*((s.wave>LAST?RESERVE_NIGHT:RESERVE)[s.boss.stage]||0));
function hatch(s,lanes=3){
 if(s.phase!=='attack'||s.spawnIn>0||!s.pending||held(s)||s.hens.length>=now(s).cap)return null;
 const w=now(s),order=s.hatched||0;
 const {seed,lane,type,bundle,eggs,foe}=peek(s,order,s.seed,lanes);
 s.seed=seed;s.hatched=order+1;
 // Mild waits until wave 4 before the hens arrive in threes. Hotter watches do it from the first bell.
 const bunch=s.wave>=4||s.spice>0;
 s.pending--;s.spawnIn=bunch&&order%3!==2?.21:w.interval*(s.wave>=10?1.92:bunch?1.55:1);
 // Somebody new gets a clear lane behind her, so she can be looked at.
 if(foe&&newcomers(s)[s.wave]===foe&&+Object.keys(lineup(s))[0]===order)s.spawnIn+=1.2;
 const b=bird(s,lane,type,foe);
 if(bundle)b.bundle=true;
 if(eggs)b.eggs=eggs;
 return b;
}
// How many more hits than its plain self a bird of this sort can take just now: the Long Night, then the menus.
function padding(s,type){
 // After 15 the flock gets tougher every five waves, but only a little faster.
 const late=Math.max(0,s.wave-LAST),tough=Math.floor((late-1)/5);
 return (late?type==='heavy'?1+tough:type==='runner'?Math.ceil(tough/2):Math.floor(tough/2):0)+hearty(s,type);
}
const PLAIN=Object.freeze({hen:1,runner:2,heavy:3});
// What an ordinary bird of this sort is made of just now. A big egg asks when it hatches one.
function breed(s,type){
 const late=Math.max(0,s.wave-LAST),hp=PLAIN[type]+padding(s,type);
 return {type,hp,max:hp,speed:(type==='heavy'?66:type==='runner'?202:80)+Math.min(s.wave,LAST)*2.6+late*1.1};
}
function bird(s,lane,type,foe){
 if(!foe)return {id:s.nextId++,lane,...breed(s,type)};
 // One of the new hens. She is padded exactly as her base bird is, so nobody is any tougher in the first five waves either.
 // The ones with a single hit keep it: one pop, or one bang, is the whole joke. And a shell never gets any dinner, so menus
 // do not thicken an egg. Whatever hatches out of it has been eating like the rest.
 const f=foes.FOES[foe],hp=f.hp+(f.hp>1?padding(s,f.base)-(f.shell?hearty(s,f.base):0):0);
 return {id:s.nextId++,lane,type,foe,hp,max:hp,speed:f.speed+Math.min(s.wave,LAST)*1.2+Math.max(0,s.wave-LAST)*.6};
}
function tick(s,dt){
 if(s.phase==='lost'||s.phase==='won')return;
 if(s.oven.hp<=0){s.oven.hp=0;s.kindling=null;s.phase='lost';return 'lost'}
 if(s.phase==='build'){
  s.time=Math.max(0,s.time-dt);
  if(!s.time){start(s);return 'start'}
  return;
 }
 s.time+=dt;s.spawnIn=Math.max(0,s.spawnIn-dt);
 if(s.brood){
  // Do not leave a fractional remainder that costs a whole extra tick.
  const next=s.brood.delay-dt;
  s.brood.delay=next<1e-9?0:next;
 }
 if(s.pending||s.hens.length||s.boss||s.brood||s.fallen)return; // A beaten boss gets its cheer before the washing up.
 s.completed=s.wave;s.shots.length=0;if(s.oven.hp<=5)s.near=1; // A close shave, seen before anything mends the oven.
 for(const p of s.sites)p.fuel=0;
 if(s.wave===(s.night?NIGHT_LAST:LAST)){s.phase='won';return 'won'}
 pay(s,(s.wave%5===0?10:lean(s)?lean(s).break:5)-(s.kindling?1:0));pay(s,3*level(s,'crumbs')+8*level(s,'flock')+(has(s,'bank')?Math.min(8,Math.floor(s.wood/2)):0),true);s.kindling=null;s.wave++;
 if(has(s,'leftovers'))s.oven.hp=Math.min(s.oven.max,s.oven.hp+4*level(s,'leftovers'));
 s.phase='build';s.time=recipes(s).length?30:20;
 return 'build';
}
const api={newcomers,lineup,breed,SPICES,spice,lean,chew,nerve,TRICKS,trick,SIZE,upgrades,heft,held,LAST,NIGHT_LAST,MOODS,ROAST,guest,mood,menu,stay,now,appetite,has,level,pantry,logs,covered,refuse,oldChoose,oldRecipes,HOUSE,LAST_ORDERS,WOOD_LIMIT,intercept,BOSSES,TYPES,RECIPES,recipes,choose,earnings,wave,create,quote,build,stokeTarget,stoke,start,peek,forecast,hatch,rally,firstPair,holdCall,callHold,sideHatch,tick};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CKHorde=api;
})(globalThis);
