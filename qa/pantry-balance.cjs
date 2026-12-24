'use strict';
// Plays whole Horde watches in Node with a scripted player, to see which dishes from Mabel's pantry are worth having.
// Scripted players only. Nothing here says what a person would do.
//   node qa/pantry-balance.cjs random 30           random picks at every heat
//   node qa/pantry-balance.cjs good 30             the same watches, always taking a special or the strongest card on offer
//   node qa/pantry-balance.cjs none 30             the same watches, taking wood every time
//   node qa/pantry-balance.cjs alone 30 1          each dish on its own at one heat, against nothing at all
//   node qa/pantry-balance.cjs one '{"heat":1,"seed":5,"picks":"random","skill":"steady"}'
// CK_ROOT=<folder> plays another copy of the game, such as the last release. SHUT=golden,kettle,lucky,sherb plays as
// somebody new. KITCHEN=hightea or shoulder plays in that kitchen. FIRST=1 is the very first watch, with its easy menu. NIGHT=1 carries on after wave 15.
// CAST=1 lets the six new hens in, as a new watch in the page does. Without it they never come. SKILLS, PLAYERS and JOBS say who and how many at once.
const path=require('node:path'),os=require('node:os'),{Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {open,seeded}=require('../tests/arena-sim.cjs');
const root=process.env.CK_ROOT||path.join(__dirname,'..');
let arena=null;
function sim(){
 arena??=open(root,code=>code.replace('function humanInput(n,ent){','function humanInput(n,ent){return globalThis.__drive(n,ent);'));
 return arena;
}
const SKILL={novice:{every:30,tap:.6,dash:0,charge:0,block:0,shop:0},steady:{every:11,tap:1,dash:.12,charge:.1,block:.12,shop:1},sharp:{every:5,tap:1,dash:.2,charge:.14,block:.3,shop:1}};
// Strongest first, by a regression over 360 Extra hot watches with random picks.
const GOOD='staff cook brew brenda oops crois onion honey twice cherry gas big pud golden spoon crumbs twin kettle apron mustard cream steve chilli'.split(' ');
// picks: 'none' (always wood), 'random', 'first', an id to hold and nothing else, or a list of ids granted in order.
function watch({heat=1,seed=1,picks='random',skill='steady',players=1,night=false,waves=99,level=1,all=null,look=null,shut=null,first=false}={}){
 const A=sim(),{cfg,world}=A,H=world.CKHorde,W=world.CKWatch,rand=seeded(seed^0x5bd1e995),P={...SKILL[skill]};
 A.random(seeded(seed));Object.assign(cfg,{players,mode:'teams',map:'courtyard',teamSplit:false,arenaSize:'classic',bots:'full',diff:'normal'});
 A.newGame(false);const G=A.G;W.reset(G,seed,process.env.KITCHEN||undefined);const s=G.horde;if(+process.env.CAST)s.cast=1;s.spice=heat;if(!first)H.menu(s);if(shut)s.shut=shut;
 const people=G.ents.filter(e=>e.human),mind=new Map(people.map(e=>[e.id,{mx:0,my:0,atk:0,block:0,dash:false,hold:0}]));
 let f=0;const near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 world.__drive=(n,e)=>{const m=mind.get(e?.id);if(!m||e.dead)return {mx:0,my:0,atk:false,dash:false,block:false,faceTo:null};
  const out={mx:m.mx,my:m.my,atk:m.hold>f||m.atk>f,dash:m.dash,block:m.block>f,faceTo:null};m.dash=false;return out};
 const think=e=>{const m=mind.get(e.id);m.mx=m.my=0;if(e.dead)return;
  const alive=[...(s.boss&&s.boss.hp>0?[s.boss]:[]),...s.hens.filter(b=>b.hp>0)],low=alive.filter(b=>!world.CKKitchens?.aloft(b)),foes=low.length?low:alive;if(!foes.length)return; // Nobody swings at a hen who is still up in the air.
  // Bosses mark the floor before they hurt. A steady player usually walks out of it and a sharp one nearly always.
  const mark=skill==='novice'?null:world.CKBossActs?.danger(s,e.x,e.y);
  if(mark&&rand()<(skill==='sharp'?.85:.55)){m.mx=Math.abs(mark.x)>.38?Math.sign(mark.x):0;m.my=Math.abs(mark.y)>.38?Math.sign(mark.y):0;if(mark.k>.6&&rand()<P.dash*2)m.dash=true;return}
  let b=null,d=1e9;for(const x of foes){const q=near(x,e)-(near(x,s.oven)<190?160:0);if(q<d){d=q;b=x}}d=near(b,e);
  const shadow=b===s.boss&&b.id==='roast'&&(b.state==='tell'||b.state==='air')&&b.mark&&near(b.mark,e)<150&&skill!=='novice';
  const go=shadow?{x:2*e.x-b.mark.x,y:2*e.y-b.mark.y}:b,dx=go.x-e.x,dy=go.y-e.y;
  if(shadow||d>58){if(Math.abs(dx)>20)m.mx=Math.sign(dx);if(Math.abs(dy)>20)m.my=Math.sign(dy)}
  const windup=b.windTarget===e.id||b===s.boss&&(b.state==='tell'&&b.timer<.35||b.state==='rush');
  if(windup&&d<150&&rand()<P.block*2.4){m.block=f+14;return}
  if(d<130&&rand()<P.block*.25){m.block=f+16;return}
  if(d>150&&d<420&&rand()<P.dash)m.dash=true;
  if(m.hold<=f&&d<240&&rand()<P.charge){m.hold=f+46;return}
  if(d<92&&rand()<P.tap)m.atk=f+(skill==='sharp'?2:4)};
 const quote=p=>{const q=H.quote(s,p);return q&&q.cost<=s.wood&&H.build(s,p)};
 const shop=()=>{if(P.shop&&s.oven.hp<=s.oven.max-8)quote(s.oven);
  const order=P.shop?[2,3,4,5,0,1]:[2,3,4,5,0,1].filter(i=>!s.sites[i].hp).slice(0,1);
  for(const i of order){const p=s.sites[i];if(!p.hp||p.hp<=p.max*.35)quote(p)}};
 const offers=[],took=[],rows=[],met={},seen=new Set();let wave=0,row=null,given=0,treat=false;
 const grant=id=>{const D=world.CKPantry;if(D?.grant)return D.grant(s,id)};
 const choose=()=>{const list=H.recipes(s);if(!list.length)return;
  offers.push([s.wave,...list.map(r=>H.RECIPES[r.index].id)]);
  if(picks==='random'){const r=list[Math.floor(rand()*list.length)];took.push(H.RECIPES[r.index].id);H.choose(s,r.index)}
  else if(picks==='good'){
   const r=list.map(r=>[r,(world.CKPantry.promise(s,r.id).makes.length?100:0)-GOOD.indexOf(r.id)-(GOOD.includes(r.id)?0:60)]).sort((a,b)=>b[1]-a[1])[0][0];took.push(r.id);H.choose(s,r.index)}
  else if(picks==='first'){took.push(H.RECIPES[list[0].index].id);H.choose(s,list[0].index)}
  // Wood is always worth three, whoever takes it, or a dish on its own is being compared with a richer crew.
  else {s.picks[s.wave]='wood';if(!treat)s.wood+=3}};
 // Anybody who picks a dash dish dashes. Only for players who dash, charge or block at all.
 const keen=()=>{const own=world.CKPantry;if(!own||skill==='novice')return;const h=id=>own.has(s,id),base=SKILL[skill];
  P.dash=base.dash*(h('slick')||h('buns')||h('ginger')?3:1);P.charge=base.charge*(h('pud')?2.5:1);P.block=base.block*(h('peas')||h('cake')?2:1)};
 if(all)for(const id of all)grant(id);
 let lowest=1,peak=0,cost=0;const t0=process.hrtime.bigint();
 while(f<60*60*40&&!G.over){
  if(s.phase==='build'){if(wave!==s.wave){wave=s.wave;treat=false;
    if(typeof picks==='string'&&!['random','none','first','good'].includes(picks)&&s.wave>=3&&given<level&&(s.wave-3)%2===0){
     // It takes the place of that wave's wood, as it would on the table. Left as an extra pick it would bring a bigger flock.
     grant(picks);const k=Object.keys(s.picks).find(k=>k<0);if(k!==undefined){const id=s.picks[k];delete s.picks[k];s.picks[s.wave]=id}given++;treat=true}
    choose();keen();shop();s.time=Math.min(s.time,2.5)}}
  else if(!row||row.w!==s.wave)row={w:s.wave,f:0,k:s.kills};
  for(const e of people)if((f+e.id*3)%P.every===0)think(e);
  A.update(1/60);f++;
  if(look)look(G,f);
  if(s.cast)for(const b of s.hens)if(b.foe&&!seen.has(b.id)){seen.add(b.id);met[b.foe]=(met[b.foe]||0)+1}
  peak=Math.max(peak,s.hens.length);lowest=Math.min(lowest,s.oven.hp/s.oven.max);
  if(row){if(s.phase==='attack')row.f++;else{rows.push([row.w,+(row.f/60).toFixed(1),s.kills-row.k,s.oven.hp,s.wood]);row=null}}
  if(s.phase==='won'){if(night&&!s.night){G.over=false;H.stay(s,seed);s.time=2.5}else break}
  if(s.phase==='lost'||s.wave>waves)break;
  if(row&&row.f>60*240)return {heat,seed,stuck:s.wave,rows};
 }
 cost=Number(process.hrtime.bigint()-t0)/1e6/f;
 return {heat,seed,skill,players,picks:typeof picks==='string'?picks:'list',won:s.completed>=15,held:s.completed,phase:s.phase,oven:s.oven.hp,max:s.oven.max,wood:s.wood,earned:s.earned,falls:people.reduce((n,e)=>n+e.deaths,0),kills:s.kills,secs:Math.round(f/60),ms:+cost.toFixed(3),lowest:+lowest.toFixed(2),peak,...(s.cast?{met}:null),took,offers,rows};
}
function pool(jobs,size=Math.min(+(process.env.JOBS||6),Math.max(2,os.cpus().length>>2))){
 return new Promise((done,fail)=>{const out=Array(jobs.length);let next=0,left=jobs.length;if(!left)return done(out);
  for(let i=0;i<Math.min(size,jobs.length);i++){const w=new Worker(__filename,{workerData:'pantry'});const feed=()=>{if(next<jobs.length){const k=next++;w.postMessage([k,jobs[k]])}else w.terminate()};
   w.on('message',([k,r,e])=>{if(e)return fail(Error(e));out[k]=r;left--;feed();if(!left)done(out)});w.on('error',fail);feed()}});
}
const mean=l=>l.reduce((n,v)=>n+v,0)/(l.length||1);
const line=(name,l)=>{const ok=l.filter(r=>!r.stuck);return `${name.padEnd(22)} n=${String(l.length).padStart(3)}  won ${String(ok.filter(r=>r.won).length).padStart(3)}  held ${mean(ok.map(r=>r.held)).toFixed(1).padStart(5)}  oven left ${mean(ok.map(r=>r.held>=15?r.oven/r.max:0)).toFixed(2)}  lowest ${mean(ok.map(r=>r.lowest)).toFixed(2)}  falls ${mean(ok.map(r=>r.falls)).toFixed(1).padStart(5)}  secs a wave ${mean(ok.flatMap(r=>r.rows.map(x=>x[1]))).toFixed(1).padStart(5)}${ok.some(r=>r.met)?'  new hens a watch '+mean(ok.map(r=>Object.values(r.met||{}).reduce((a,b)=>a+b,0))).toFixed(1):''}${l.length-ok.length?'  STUCK '+(l.length-ok.length):''}${process.env.NIGHT?'  over '+ok.filter(r=>r.phase==='lost'||r.phase==='won').length+'  minutes '+mean(ok.map(r=>r.secs/60)).toFixed(0)+'  most wood '+Math.max(...ok.flatMap(r=>r.rows.map(x=>x[4]))):''}`};
if(!isMainThread&&workerData==='pantry')parentPort.on('message',([k,job])=>{try{parentPort.postMessage([k,watch(job)])}catch(e){parentPort.postMessage([k,null,e.stack])}});
else if(require.main===module)(async()=>{
 const [verb='random',n='30',h]=process.argv.slice(2),count=+n,heats=h===undefined?[0,1,2]:[+h],skills=(process.env.SKILLS||'novice,steady,sharp').split(',');
 if(verb==='one'){console.log(JSON.stringify(watch(JSON.parse(n)),null,1));return}
 if(['random','none','first','good'].includes(verb)){
  const jobs=heats.flatMap(heat=>skills.flatMap(skill=>Array.from({length:count},(_,i)=>({heat,skill,seed:i*7919+11,picks:verb,players:+(process.env.PLAYERS||1),night:!!process.env.NIGHT,shut:process.env.SHUT?.split(','),first:!!process.env.FIRST}))));
  const got=await pool(jobs);if(process.env.SAVE)require('node:fs').writeFileSync(process.env.SAVE,JSON.stringify(got));
  for(const heat of heats)for(const skill of skills)console.log(line(['Mild','Hot','Extra hot'][heat]+' '+skill+' '+verb,got.filter(r=>r.heat===heat&&r.skill===skill)));
 }
 // Each dish by itself, topped up at waves 3, 5 and 7, with wood taken everywhere else. The last row is wood and nothing else.
 if(verb==='alone'){
  const LIST=require(path.join(root,'game/pantry-upgrades.js')).LIST,want=process.env.ONLY?.split(','),ids=[...LIST.filter(d=>!want||want.includes(d.id)).map(d=>d.id),'none'];
  const jobs=ids.flatMap(id=>heats.flatMap(heat=>skills.flatMap(skill=>Array.from({length:count},(_,i)=>({heat,skill,seed:i*7919+11,picks:id,level:LIST.find(d=>d.id===id)?.max||1,players:+(process.env.PLAYERS||1)})))));
  const got=await pool(jobs);if(process.env.SAVE)require('node:fs').writeFileSync(process.env.SAVE,JSON.stringify(got.map(({rows,offers,...r})=>r)));
  // One number to rank by: waves held, and how much oven was left if all fifteen were.
  const worth=l=>mean(l.map(r=>(r.held||0)+(r.won?r.oven/r.max:0))),base=got.filter(r=>r.picks==='none');
  for(const [id,w] of ids.map(id=>[id,worth(got.filter(r=>r.picks===id))-worth(base)]).sort((a,b)=>b[1]-a[1]))console.log((w<0?'':'+')+w.toFixed(2)+'  '+line(id,got.filter(r=>r.picks===id)));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={watch,pool,line,mean};
