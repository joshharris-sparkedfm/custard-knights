// Mabel's pantry: every dish a crew can pick between waves, what goes with what, and which three turn up.
// Data and rules only. What a dish does lives in pantry-powers.js, what it looks like in pantry-art.js.
// A dish is known by its short id for ever: it goes into saves and the cookbook. Never rename or reuse one.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKPantry=api;})(globalThis,()=>{
'use strict';
// kind: knight, oven, help, luck or dare. rare: 0 common, 1 now and then, 2 rare. show: changes what you do or see.
// good: when the deal leans towards it. shy: ids it never turns up beside. A dish with more than one line has levels.
const dish=(id,name,kind,say,o={})=>Object.freeze({id,name,kind,say:Object.freeze([].concat(say)),max:[].concat(say).length,bonus:[].concat(say)[0],rare:0,good:'',...o});
const LIST=Object.freeze([
 // The first thirteen keep their places. Saves and pictures from before Beta 149 count on the order.
 dish('crust','Iron crust','oven',['Barricades take 6 more pecks.','Barricades take another 6 pecks.','And another 6. They are mostly iron now.'],{part:'wall',extra:6,good:'wood'}),
 dish('cream','Double cream','oven',['Cannons hold 5 more buns.','Cannons hold another 5 buns.'],{part:'cannon',extra:5,good:'crowd'}),
 dish('jam','Bramble pie','oven',['Pie traps go off 3 more times.','Pie traps go off another 3 times.'],{part:'trap',extra:3,good:'crowd'}),
 dish('brew','Quick brew','luck','Knocked out? You are back 2s sooner.',{good:'life'}),
 dish('bricks','Baked bricks','oven',['The oven takes 16 more pecks.','The oven takes another 16 pecks.'],{good:'oven'}),
 dish('toffee','Sticky toffee','oven','Every pie trap leaves hens slow and sticky.'),
 dish('pepper','Cracked pepper','oven',['Cannons fire faster and hold 4 more.','Cannons fire faster still and hold 4 more.'],{part:'cannon',extra:4,good:'crowd'}),
 dish('apron','Spare aprons','luck','Knocked out? You are back 1s sooner.',{good:'life'}),
 dish('pin','Rolling pin','knight','Block, then Swing, bops hard and sends hens flying.'),
 dish('crumbs','Crumb trail','luck',['3 more wood after every wave.','Another 3 wood after every wave.'],{good:'wood'}),
 dish('glaze','Hot glaze','oven','Barricades burn any hen that pecks them.'),
 dish('leftovers','Leftovers','oven',['The oven mends by 4 after every wave.','It mends by another 4.'],{good:'oven'}),
 dish('mustard','Hot mustard','knight',['You hit bosses harder.','You hit bosses harder still.'],{good:'boss'}),
 // Knights.
 dish('slick','Buttered heels','knight',['Dash to leave a custard slick. Hens skid.','Your slicks last a lot longer.','Skidding hens take a bonk.'],{show:true,dash:true,good:'crowd'}),
 dish('spoon','The big spoon','knight',['Every third swing throws a giant spoon.','The spoon flies further and hits harder.','The spoon comes back.'],{show:true,good:'crowd'}),
 dish('pud','Rolling pudding','knight',['Hold Swing to bowl a pudding at hens.','A much bigger pudding.','Two puddings.'],{show:true,good:'crowd'}),
 dish('peas','Pea shield','knight',['Block to spit peas at hens.','You spit twice the peas.'],{show:true}),
 dish('crois','Loyal croissant','knight',['A croissant circles you and bonks hens.','Two croissants circle you.','Three croissants. You are a café now.'],{show:true}),
 dish('oops','Jam surprise','knight',['Knocked-out knights go off like doughnuts.','A bigger bang, and you are back 1s sooner.'],{show:true,good:'life'}),
 dish('buns','Hot buns','knight',['Dash through hens to set their tails alight.','The fire spreads to their friends.'],{show:true,dash:true,good:'crowd'}),
 dish('cake','Pancake day','knight',['Block just in time to flatten hens near you.','Pancakes for the whole street.'],{show:true,good:'boss'}),
 dish('ginger','Biscuit double','knight',['Dash to leave a biscuit you. Hens peck that.','Two biscuits, and they last longer.'],{show:true,dash:true,good:'life'}),
 dish('onion','Onion breath','knight',['Hens near you well up and slow down.','They smell it from further off.'],{show:true,good:'life'}),
 dish('burp','Pardon me','knight',['Getting hurt makes you burp. Hens go flying.','A clumsy block makes you burp too.'],{show:true,good:'life'}),
 dish('cherry','Cherry on top','knight',['Every 18 bonks, a giant cherry drops on hens.','A cherry drops every 12 bonks instead.'],{show:true,good:'boss'}),
 dish('twice','Twice baked','knight','Knocked out? Pop straight up, once a wave.',{show:true,rare:2,good:'life'}),
 dish('sherb','Sherbet rush','knight',['Bonk 4 in a hurry to fizz: fast feet, harder hits.','You fizz for much longer.'],{show:true,lock:'dishes'}),
 // The kitchen.
 dish('twin','Double barrel','oven','Cannons fire two buns at once.',{show:true,rare:1,good:'crowd'}),
 dish('corn','Popcorn shells','oven',['Cannon buns burst into popcorn.','Twice the popcorn.'],{show:true,good:'crowd'}),
 dish('gas','Oven trouble','oven',['The oven burps fire at hens on its doorstep.','The oven burps further, and more often.'],{show:true,good:'oven'}),
 dish('boing','Springy pies','oven','Traps boing nearby hens back to the gate.',{show:true,good:'oven'}),
 dish('rise','Self-raising flour','oven',['One broken barricade rises again each wave.','Three broken barricades rise again each wave.'],{show:true,good:'wood'}),
 dish('honey','Honey floor','oven',['A sticky patch in every lane slows hens.','Bigger, stickier patches.'],{show:true,good:'oven'}),
 dish('kettle','Angry kettle','oven',['The kettle shrieks every 15s. Hens freeze.','The kettle shrieks every 10s instead.'],{show:true,rare:1,good:'oven',lock:'ten'}),
 // Helpers.
 dish('cook','Auntie Dough','help',['An extra cook. Mends walls, whacks hens.','Auntie works a lot faster.'],{show:true,rare:1,good:'wood'}),
 dish('brenda','Brenda','help',['A trained hen. She pecks for our side now.','Brenda brings her sister.','The whole book club.'],{show:true}),
 dish('steve','Steve’s shift','help',['Once a wave, Steve flattens the busiest lane.','Steve comes through twice a wave.'],{show:true,rare:2,good:'oven'}),
 dish('staff','Staff training','help','Your helpers can do all your tricks too.',{show:true,rare:2,needs:'helpers'}),
 // Luck and money.
 dish('coupon','Coupons','luck','Everything costs 2 less wood. Never less than 1.',{good:'wood'}),
 dish('golden','Golden hen','luck','One gold hen a wave. Bonk her for 4 wood.',{show:true,good:'wood',lock:'two'}),
 dish('tart','Jam tarts','luck',['Bonked hens may drop a tart. Eat it for a heart.','Bonked hens drop a lot more tarts.'],{show:true,good:'life'}),
 dish('tips','Tip jar','luck','6 bonks without a scratch earns 1 wood. Up to 6 a wave.',{good:'wood'}),
 dish('nose','Chef’s nose','luck','Rare dishes turn up more often.',{rare:1}),
 dish('bank','Savings bun','luck','After a wave, every 2 wood earns 1 more. Up to 8.',{good:'wood'}),
 // Bargains. The bad half is always written on the card.
 dish('chilli','Ghost chilli','dare','Swings hit three times as hard.',{bad:'You have one heart less.',good:'boss'}),
 dish('flock','All you can eat','dare','8 more wood a wave.',{bad:'1 hen in 9 brings a friend.'}),
 dish('big','Third helpings','dare','You grow huge and hit hard.',{bad:'Too big to dash.',show:true,rare:1,good:'boss'}),
 dish('cheap','Cheap bricks','dare','20 wood, right now.',{bad:'The oven takes 6 fewer pecks.'}),
 dish('lucky','Pot luck','dare','A surprise rare dish.',{bad:'Costs the oven 8 pecks.',lock:'special'}),
 dish('bite','Big appetite','dare','Every 4 bonks mends a heart.',{bad:'Knocked out? Back 1s later.',good:'life'})
]);
const byId=Object.freeze(Object.fromEntries(LIST.map((d,i)=>[d.id,Object.freeze({...d,index:i})])));
// Two or three dishes that make something of their own. The cards say so before you commit.
const COMBOS=Object.freeze([
 {id:'brulee',name:'Crème brûlée',of:['slick','buns'],say:'Your slicks catch fire.'},
 {id:'drawer',name:'Cutlery drawer',of:['spoon','crois'],say:'The spoon brings a knife and fork.'},
 {id:'sticky',name:'Sticky toffee pudding',of:['pud','toffee'],say:'The pudding rolls hens up and takes them with it.'},
 {id:'mushy',name:'Mushy peas',of:['peas','honey'],say:'Peas stick. Enough of them and a hen gives up.'},
 {id:'filled',name:'Jam-filled biscuit',of:['ginger','oops'],say:'Your biscuit double goes off as well.'},
 {id:'bakery',name:'Brenda’s bakery',of:['brenda','cook'],say:'Brenda lays hot pies as she goes.'},
 {id:'wedding',name:'The wedding breakfast',of:['steve','brenda'],say:'Steve and Brenda charge together. A heart for everybody.'},
 {id:'salute',name:'Twenty-one bun salute',of:['twin','corn','pepper'],say:'Every wave starts with 21 free buns.'},
 {id:'dragon',name:'Dragon oven',of:['gas','mustard'],say:'The burp goes right across the kitchen.'},
 {id:'starter',name:'Sourdough starter',of:['rise','crust'],say:'Barricades rise at full strength, with a shove.'},
 {id:'tummy',name:'Thunder tummy',of:['big','burp'],say:'Your burp empties the whole kitchen.'},
 {id:'sundae',name:'Cherry sundae',of:['cherry','cream'],say:'The cherry lands in cream. Everybody sticks.'},
 {id:'breath',name:'Dragon breath',of:['onion','chilli'],say:'Hens near you do not just cry. They smoke.'}
].map(c=>Object.freeze({...c,of:Object.freeze(c.of)})));
// A handful of dishes are for people who have been before. They are as strong as anything else and no stronger.
const LOCKS=Object.freeze({
 two:{say:'Finish 2 watches',at:c=>[c.watches,2]},
 ten:{say:'Hold wave 10',at:c=>[c.wave,10]},
 dishes:{say:'Try 8 different dishes',at:c=>[Object.keys(c.used).length,8]},
 special:{say:'Make a special',at:c=>[Object.keys(c.made).length,1]}
});
const count=(s,id)=>{let n=0;for(const w in s.picks)if(s.picks[w]===id)n++;return n};
const level=(s,id)=>{if(!s?.picks)return 0;const n=count(s,id);return n?Math.min(n,byId[id]?.max||1):0};
const has=(s,id)=>{if(s?.picks)for(const w in s.picks)if(s.picks[w]===id)return true;return false};
const combo=(s,id)=>{const c=COMBOS.find(c=>c.id===id);return !!c&&c.of.every(d=>has(s,d))};
const made=s=>COMBOS.filter(c=>c.of.every(d=>has(s,d)));
const owned=s=>{const out=[];for(const w of Object.keys(s.picks).map(Number).sort((a,b)=>a-b)){const d=byId[s.picks[w]];if(d&&!out.includes(d))out.push(d)}return out.map(d=>({dish:d,level:level(s,d.id)}))};
const dishes=s=>{let n=0;for(const w in s.picks)if(byId[s.picks[w]])n++;return n};
// What a card would do for you: finish something, start something, or level up.
function promise(s,id){
 const makes=COMBOS.filter(c=>c.of.includes(id)&&!c.of.every(d=>has(s,d))&&c.of.every(d=>d===id||has(s,d)));
 const pairs=COMBOS.filter(c=>c.of.includes(id)&&!makes.includes(c)&&!c.of.every(d=>has(s,d)));
 return {level:level(s,id)+1,makes,pairs};
}
const mix=(seed,n)=>{let x=(seed^Math.imul(n+1,0x9e3779b1))>>>0;x=Math.imul(x^x>>>16,0x45d9f3b)>>>0;return (x^x>>>15)>>>0};
// How many dishes come out before a wave. The first watch learns to build first and gets easy pairs.
const LAST=15;
function plates(s,n=s.wave){
 if(n<2)return 0;
 if(n>LAST)return s.night&&n%5?3:0;
 if(s.menu)return 3;
 return n<3||n===4?0:n<6?2:3;
}
const EASY=Object.freeze(['slick','spoon','pud','crois','crust','crumbs','tart','brenda']);
// How long before a knocked-out knight is back. Worked out from the whole menu, so the order the dishes came in never matters.
const SOON=1.5,wait=s=>Math.max(SOON,4.5-2*level(s,'brew')-level(s,'apron')-(level(s,'oops')>1)+level(s,'bite'));
function allowed(s,d){
 if(level(s,d.id)>=d.max)return false;
 if((d.id==='brew'||d.id==='apron')&&wait(s)<=SOON)return false; // Nobody can be back any sooner.
 if(s.shut?.includes(d.id))return false;
 if(d.needs==='helpers'&&s.helpers===0)return false;
 // Too big to dash means exactly that, so the two never meet.
 if(d.id==='big'&&LIST.some(x=>x.dash&&has(s,x.id)))return false;
 if(d.dash&&has(s,'big'))return false;
 if(d.kind==='dare'){
  if(s.wave<4||!s.menu&&s.wave<9)return false;
  if((d.id==='cheap'||d.id==='lucky')&&(s.oven.hp<=14||s.oven.max<=26))return false;
  if(d.id==='lucky'&&!surprise(s))return false;
 }
 return true;
}
// Behind on something? The dish that helps is a little easier to find. The cards never mention it.
function lean(s,d){
 const fire=s.oven.hp/s.oven.max,broken=s.sites.filter(p=>!p.hp).length;let k=1;
 if(d.good==='oven')k*=fire<.45?3.2:fire<.75?1.8:1;
 if(d.good==='life')k*=(s.sore||0)>=4?2.6:(s.sore||0)>=2?1.6:1;
 if(d.good==='wood')k*=broken>=3&&s.wood<10?2.4:broken&&s.wood<6?1.6:1;
 if(d.good==='crowd')k*=fire<.75?1.4:1;
 if(d.good==='boss')k*=s.wave%5>=3||s.wave%5===0?1.5:1;
 return k;
}
function weight(s,d){
 const lucky=has(s,'nose');
 let k=[10,6,2.4][d.rare]*(lucky?[1,1.4,2.6][d.rare]:1);
 if(has(s,d.id))k*=1.5;
 const p=promise(s,d.id);
 if(p.makes.length)k*=2.6;else if(p.pairs.some(c=>c.of.some(x=>x!==d.id&&has(s,x))))k*=1.5;
 if(d.kind==='dare')k*=.55;
 if(!d.show)k*=.6;
 if(s.passed?.includes(d.id))k*=.2; // Turned down last time. Something else, then.
 return k*lean(s,d);
}
// Three that are not three of the same: something you can see, never more than one bargain, never more than one plain number.
function deal(s){
 const n=plates(s),out=[];if(!n)return out;
 const seed=mix((s.night||s.menu)?.seed??0,s.wave*131)^s.seed,easy=!s.menu&&!s.night&&s.wave<6;
 let pool=LIST.filter(d=>allowed(s,d)&&(!easy||EASY.includes(d.id)));
 for(let i=0;i<n&&pool.length;i++){
  const fit=d=>!(i===0&&!d.show)&&!(d.kind==='dare'&&out.some(x=>x.kind==='dare'))&&!(!d.show&&d.kind!=='dare'&&out.some(x=>!x.show&&x.kind!=='dare'));
  const list=pool.filter(fit),from=list.length?list:pool;
  const rows=from.map(d=>[d,weight(s,d)*(out.some(x=>x.kind===d.kind)?.4:1)]),sum=rows.reduce((t,r)=>t+r[1],0);
  let at=mix(seed,i+7)/4294967296*sum,got=rows.at(-1)[0];
  for(const [d,k] of rows){at-=k;if(at<0){got=d;break}}
  out.push(got);pool=pool.filter(d=>d!==got);
 }
 // The bargain goes last, so the safe choices are read first.
 return out.sort((a,b)=>(a.kind==='dare')-(b.kind==='dare')).map(d=>d.id);
}
// What is on the table now. Dealt once a break and kept, so mending the oven never changes the menu.
function table(s){
 if(s.phase!=='build'||s.picks[s.wave]||!plates(s))return [];
 if(s.offer?.wave!==s.wave)s.offer={wave:s.wave,ids:deal(s)};
 return s.offer.ids;
}
// Pot luck: the first rare dish the crew has no more than started, from the run's own shuffle.
function surprise(s){
 const seed=mix((s.night||s.menu)?.seed??s.seed,s.wave*977);
 return LIST.filter(d=>d.rare&&d.id!=='lucky'&&d.kind!=='dare'&&allowed({...s,wave:0},d)).sort((a,b)=>mix(seed,a.max*31+byId[a.id].index)-mix(seed,b.max*31+byId[b.id].index))[0]||null;
}
// The part of a pick that changes the kitchen there and then. The rest is asked for with level() when it matters.
function settle(s,id){
 const d=byId[id];
 if(id==='brew'||id==='apron'||id==='bite'||id==='oops')s.respawn=wait(s);
 else if(id==='bricks'){s.oven.max+=16;s.oven.hp+=16}
 else if(id==='cheap'){s.oven.max-=6;s.oven.hp=Math.min(s.oven.hp,s.oven.max)}
 else if(d?.part)for(const p of s.sites)if(p.kind===d.part){p.max+=d.extra;if(p.hp>0)p.hp+=d.extra}
}
// Take a dish. Returns what the crew ends up with, which for Pot luck is something else.
function take(s,id,free=false){
 if(!free&&!table(s).includes(id))return null;
 let got=byId[id];if(!got||!allowed(s,got)&&!free)return null;
 if(id==='lucky'){const d=surprise(s);if(!d)return null;s.oven.hp=Math.max(1,s.oven.hp-8);got=byId[d.id]}
 const before=made(s).length;
 if(s.offer?.wave===s.wave)s.passed=s.offer.ids.filter(x=>x!==id);
 s.picks[s.wave]=got.id;settle(s,got.id);
 if(id==='cheap')s.wood=Math.min(1000,s.wood+20);
 return {...got,took:id,level:level(s,got.id),made:made(s).length>before?made(s).filter(c=>c.of.includes(got.id)).at(-1):null};
}
// Nothing taken. A crew that has finished every dish there is still has the break written down.
function refuse(s){
 if(!plates(s)||s.picks[s.wave])return false;
 s.passed=table(s).slice();s.picks[s.wave]='wood';return true;
}
// For tests and the balance runs: hand a crew a dish without a break to do it in.
function grant(s,id){
 if(!byId[id]||level(s,id)>=byId[id].max)return false;
 let w=-1;while(s.picks[w])w--;s.picks[w]=id;settle(s,id);if(id==='cheap')s.wood+=20;return true;
}
// Every pick from wave 2 up to the break being saved, in order: slick,,wood,crois. An empty place is a break with nothing taken.
const write=s=>Array.from({length:s.wave-2},(_,i)=>s.picks[i+2]||'').join();
// Reads them back one by one into a fresh kitchen, so strengths are worked out again and never trusted. False if anything is wrong.
function replay(s,text,wave){
 if(typeof text!=='string'||!/^[a-z,]*$/.test(text))return false;
 const ids=wave>2?text.split(','):[];if(wave>2?ids.length!==wave-2:text!=='')return false;
 for(const [i,id] of ids.entries()){
  s.wave=i+2;if(!id)continue;
  if(!plates(s))return false;
  if(id==='wood'){s.picks[s.wave]=id;continue}
  const d=byId[id];
  // The oven's strength at the time is not in the save, so only the rules that cannot depend on it are checked.
  if(!d||id==='lucky'||level(s,id)>=d.max||d.id==='big'&&LIST.some(x=>x.dash&&has(s,x.id))||d.dash&&has(s,'big'))return false;
  s.picks[s.wave]=id;settle(s,id);
 }
 return true;
}
function restock(s,ids){
 if(ids===undefined)return true;
 if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||!plates(s)||s.picks[s.wave])return false;
 if(!ids.every(id=>typeof id==='string'&&byId[id]&&level(s,id)<byId[id].max))return false;
 s.offer={wave:s.wave,ids:ids.slice()};return true;
}
/* The cookbook. What this device has tried, and which specials it has made. It only ever fills up. */
const KEY='ck-cookbook-1',whole=v=>Number.isInteger(v)&&v>0?Math.min(v,1e6):0;
function normalise(raw){
 const pick=(from,known)=>{const out={};if(from&&typeof from==='object'&&!Array.isArray(from))for(const k of known){const n=whole(from[k]);if(n)out[k]=n}return out};
 return {v:1,used:pick(raw?.used,LIST.map(d=>d.id)),made:pick(raw?.made,COMBOS.map(c=>c.id))};
}
const read=storage=>{try{return normalise(JSON.parse(storage.getItem(KEY)))}catch{return normalise(null)}};
const keep=(storage,book)=>{try{storage.setItem(KEY,JSON.stringify(normalise(book)));return true}catch{return false}};
function taste(book,id,combo){const b=normalise(book);if(byId[id])b.used[id]=whole(b.used[id])+1;if(combo&&COMBOS.some(c=>c.id===combo))b.made[combo]=whole(b.made[combo])+1;return b}
// records: the oven watch marks, from whichever kitchen. Somebody with a long night behind them has already earned the lot.
function shut(book,records){
 const b=normalise(book),wave=Math.max(0,...[records,...Object.values(records?.more||{})].flatMap(page=>['best','hot','extra'].flatMap(k=>(page?.[k]||[]).map(r=>r?.wave||0)))),c={...b,watches:records?.watches||0,wave};
 return LIST.filter(d=>d.lock).map(d=>{const [now,need]=LOCKS[d.lock].at(c);return {id:d.id,say:LOCKS[d.lock].say,now:Math.min(now,need),need}}).filter(l=>l.now<l.need);
}
return {LIST,byId,COMBOS,LOCKS,EASY,SHED:99,has,level,combo,made,owned,dishes,promise,plates,allowed,weight,deal,table,surprise,settle,take,refuse,grant,write,replay,restock,
 book:{KEY,read,keep,taste,shut,normalise}};
});
