'use strict';
// A small kitchen for testing Mabel's dishes: the page's own rules and knights, one or more people whose hands the
// test moves, and hens put exactly where they are wanted. Helpers only turn up if asked for.
const path=require('node:path'),{open,seeded}=require('./arena-sim.cjs');
let arena=null;
const page=()=>arena??=open(process.env.CK_ROOT||path.join(__dirname,'..'),code=>{
 const from='function humanInput(n,ent){';if(code.split(from).length!==2)throw Error('humanInput has moved');
 return code.replace(from,from+'if(globalThis.__drive)return globalThis.__drive(n,ent);')+'\n;globalThis.__watch=watchGame;';
});
const still=()=>({mx:0,my:0,atk:false,dash:false,block:false,faceTo:null});
function kitchen({ids=[],heat=0,players=1,helpers=0,wave=7,seed=7,build=false}={}){
 const A=page(),{world,cfg}=A,H=world.CKHorde,W=world.CKWatch,P=world.CKPantry;
 A.random(seeded(seed));Object.assign(cfg,{players,mode:'teams',map:'courtyard',teamSplit:false,arenaSize:'classic',bots:'full',diff:'normal'});
 A.newGame(false);const G=A.G;W.reset(G,seed);const s=G.horde;s.spice=heat;H.menu(s,seed);
 const people=G.ents.filter(e=>e.human);G.ents.splice(0,G.ents.length,...people,...G.ents.filter(e=>!e.human).slice(0,helpers));
 const hands=new Map(G.ents.map(e=>[e.id,still()])),me=people[0],all=[];
 world.__drive=(n,e)=>{const h=hands.get(e?.id);if(!h)return still();const out={...h};h.dash=false;return out};
 for(const id of ids)if(!P.grant(s,id))throw Error('cannot grant '+id);
 s.wave=wave;s.picks[wave]='wood';
 const K={A,G,H,W,P,s,me,people,hands,all,world,
  hand:(more,e=me)=>Object.assign(hands.get(e.id),more),
  run(seconds,each){for(let i=0,n=Math.round(seconds*60);i<n;i++){each?.(i);A.update(1/60)}return K},
  // The bell, with an empty gate: nobody turns up unless the test says so, and the wave stays open.
  ring(){if(!H.start(s))throw Error('no bell');s.boss=null;s.pending=1;s.spawnIn=1e9;return K},
  at(x,y,e=me){Object.assign(e,{x,y,vx:0,vy:0,inv:0,protect:0});return K},
  hen(x,y,more={}){const b={x,y,r:16,speed:0,walk:0,face:Math.PI,vx:0,vy:0,id:s.nextId++,hp:99,max:99,cd:0,stun:0,lane:1,type:'hen',fx:{},...more};b.max=b.hp;s.hens.push(b);all.push(b);return b},
  hurt:()=>all.reduce((n,b)=>n+b.max-Math.max(0,b.hp),0),
  dash(mx,my=0,e=me){e.dashCd=0;K.hand({mx,my,dash:true},e);K.run(.3);K.hand({mx:0,my:0},e);return K},
  // A light tap, or a proper charged one.
  swing(e=me,held=0){K.hand({atk:true},e);K.run(held||.05);K.hand({atk:false},e);K.run(.45);return K},
  // One plain sword cut, taken straight to the rules so nothing else is measured with it.
  watchSwing(e=me){K.run(.02);e.strikeId=(e.strikeId||0)+1;e.hitSet=[];e.swingKind='light';world.__watch.swing(s,e,70,e.face-1,e.face+1,1,0);return K},
  gone:e=>{e.hp=0;e.dead=true;e.respawn=s.respawn;e.deaths++},
  finish(){s.hens.length=0;s.pending=0;s.boss=null;A.update(1/60);return K}};
 if(!build)K.ring();
 return K;
}
module.exports={kitchen,page};
