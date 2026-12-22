// Authoritative rules for the cooperative oven defence. JSON state also travels in room snapshots.
(function(root){
'use strict';
const LAST=15;
const BOSSES=Object.freeze({
 5:{id:'peck',name:'Sergeant Peck',hp:15,warning:'Dodge his rush. Make him hit a barricade.'},
 10:{id:'coop',name:'The Siege Coop',hp:23,warning:'Parry the ram. Its bell calls hens through both side gates.'},
 15:{id:'mother',name:'Motherclukka',hp:30,warning:'Guard the oven. Parry her peck to stun her.'}
});
const TYPES=Object.freeze({
 wall:{name:'Barricade',cost:3,max:12},
 trap:{name:'Pie trap',cost:4,max:6},
 cannon:{name:'Custard cannon',cost:6,max:11}
});
const RECIPES=Object.freeze([
 {id:'crust',name:'Iron crust',bonus:'+6 wall strength',kind:'wall',extra:6},
 {id:'cream',name:'Double cream',bonus:'+5 cannon shots',kind:'cannon',extra:5},
 {id:'jam',name:'Bramble pie',bonus:'+3 uses per trap',kind:'trap',extra:3},
 {id:'brew',name:'Quick brew',bonus:'Return 2s sooner'}
]);
function recipes(s){
 if(s.phase!=='build'||(s.wave!==6&&s.wave!==11)||s.picks[s.wave])return [];
 const start=s.wave===6?0:2;
 return [0,1].map(i=>({kind:'recipe',index:start+i,x:904,y:348+200*i}));
}
function choose(s,index){
 if(!recipes(s).some(p=>p.index===index))return null;
 const r=RECIPES[index];
 s.picks[s.wave]=r.id;
 if(r.id==='brew')s.respawn=2.5;
 else for(const p of s.sites)if(p.kind===r.kind){
  p.max+=r.extra;
  if(p.hp>0)p.hp+=r.extra;
 }
 return r;
}
// A builder and a duellist share the same take. Avoid paying for
// individual last hits when a trap or a bot can land the killing blow.
function earnings(s){
 return Math.min(LAST,s.completed)+Math.floor(s.completed/5)*3+(s.phase==='won'?6:0);
}
function wave(number){
 if(!Number.isInteger(number)||number<1||number>LAST)throw RangeError('Unknown wave');
 const boss=BOSSES[number]||null;
 return {number,boss,total:4+number*2,interval:Math.max(.34,1.36-number*.073)*(boss?1.34:1),cap:5+number,
  warning:boss?boss.warning:number<3?'Stop the hens reaching the oven.':number===3?'Runners take two hits. Bash one into another hen!':number===4?'Block + Swing knocks hens into each other.':'Armoured hens take three hits.'};
}
function create(oven,sockets,seed=136){
 return {seed:seed>>>0,phase:'build',wave:1,completed:0,time:25,wood:10,earned:0,respawn:4.5,picks:{},
  oven:{x:oven.x,y:oven.y,hp:36,max:36,kind:'oven'},
  sites:sockets.map(({kind,x,y},id)=>({id,x,y,kind,hp:0,max:TYPES[kind].max,cd:0})),
  nextId:1,pending:0,spawnIn:0,hens:[],boss:null,shots:[],kills:0,builds:0,repairs:0};
}
function quote(s,site){
 if(s.phase!=='build'||!site||site.hp>=site.max)return null;
 if(site===s.oven)return {verb:'Repair',name:'Oven',cost:3,amount:8};
 if(!s.sites.includes(site))return null;
 const type=TYPES[site.kind];
 return {verb:site.hp?'Repair':'Build',name:type.name,cost:site.hp?2:type.cost,amount:site.max};
}
function build(s,site){
 const q=quote(s,site);
 if(!q||s.wood<q.cost)return false;
 s.wood-=q.cost;
 if(site.hp)s.repairs++;else s.builds++;
 site.hp=Math.min(site.max,site.hp+q.amount);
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
function pay(s,n){
 s.wood=Math.min(WOOD_LIMIT,s.wood+n);
 s.earned=Math.min(WOOD_LIMIT,s.earned+n);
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
function start(s){
 if(s.phase!=='build')return false;
 const w=wave(s.wave);
 if(recipes(s).length){
  s.picks[s.wave]='wood';pay(s,3);
 }
 s.phase='attack';s.kindling=null;s.time=0;s.spawnIn=0;s.pending=w.total;s.hatched=0;
 for(const p of s.sites)p.fuel=0;
 if(w.boss)s.boss={...w.boss,max:w.boss.hp,cd:2,state:'approach',timer:0};
 return true;
}
// The seeded stream matches the gate forecast. Boss reinforcements use
// the side doors independently so they never steal a forecast hatch.
function peek(s,order=s.hatched||0,seed=s.seed,lanes=3){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const lane=(order+(seed>>>19))%lanes;
 const type=s.wave>=4&&order%5===4?'heavy':s.wave>=3&&order%3===2?'runner':'hen';
 return {lane,type,seed,bundle:s.wave%5===4&&order===5&&type==='runner'};
}
// The boss calls from both side doors independently of the wave seed.
const calls=Object.freeze({
 coop:Object.freeze({perGate:2,limit:4}),
 mother:Object.freeze({perGate:4,limit:5})
});
const callHold=.8;
function forecast(s){
 const build=s.phase==='build',w=wave(s.wave);
 const rows=Array.from({length:3},(_,i)=>({total:0,hen:0,heavy:0,runner:0,boss:i===1&&build?w.boss?.name||null:null}));
 const call=calls[(build?w.boss:s.boss)?.id];
 if(call)rows[0].perCall=rows[2].perCall=call.perGate;
 const count=build?w.total:s.pending;
 let seed=s.seed;
 for(let j=0;j<count;j++){
  const next=peek(s,(build?0:s.hatched||0)+j,seed);
  seed=next.seed;
  if(next.bundle)rows[next.lane].bundle=true;
  rows[next.lane].total++;rows[next.lane][next.type]++;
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
 if(!q||s.phase!=='attack'||q.delay>0||s.hens.length>=wave(s.wave).cap)return null;
 // Pairs emerge a fraction apart and arrive together on opposite lanes.
 const lane=q.left%2?2:0,type=q.left>(q.queen?6:2)?'heavy':'runner';
 q.left--;
 if(q.left)q.delay=q.left%2?.08:.52;else s.brood=null;
 return bird(s,lane,type);
}
function hatch(s,lanes=3){
 if(s.phase!=='attack'||s.spawnIn>0||!s.pending||s.hens.length>=wave(s.wave).cap)return null;
 const w=wave(s.wave),order=s.hatched||0;
 const {seed,lane,type,bundle}=peek(s,order,s.seed,lanes);
 s.seed=seed;s.hatched=order+1;
 s.pending--;s.spawnIn=s.wave>=4&&order%3!==2?.21:w.interval*(s.wave>=4&&s.wave<10?1.55:s.wave>=10?1.92:1);
 const b=bird(s,lane,type);
 if(bundle)b.bundle=true;
 return b;
}
function bird(s,lane,type){
 const hp=type==='heavy'?3:type==='runner'?2:1;
 return {id:s.nextId++,lane,type,hp,max:hp,speed:(type==='heavy'?66:type==='runner'?202:80)+s.wave*2.6};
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
 if(s.pending||s.hens.length||s.boss||s.brood)return;
 s.completed=s.wave;s.shots.length=0;
 for(const p of s.sites)p.fuel=0;
 if(s.wave===LAST){s.phase='won';return 'won'}
 const payout=s.wave%5===0?10:5;
 pay(s,payout-(s.kindling?1:0));s.kindling=null;s.wave++;
 s.phase='build';s.time=recipes(s).length?30:20;
 return 'build';
}
const api={LAST,WOOD_LIMIT,intercept,BOSSES,TYPES,RECIPES,recipes,choose,earnings,wave,create,quote,build,stokeTarget,stoke,start,peek,forecast,hatch,rally,firstPair,holdCall,callHold,sideHatch,tick};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CKHorde=api;
})(globalThis);
