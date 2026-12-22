'use strict';
// Play whole watches from wave 1 into the Long Night with scripted crews using
// the normal controls, and report where each one falls. Needs a dev harness:
//   node qa/playtester.cjs serve 4710 <out> --dev
//   node qa/long-night.cjs 4710 <out> [seeds] [tactic,tactic]
// Tactics: split (two players build and fight), solo (one player), idle (one
// player who fights but never builds).
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const [port,out,count='4',list='split,solo,idle']=process.argv.slice(2);
const ask=line=>{
 const text=execFileSync(process.execPath,[path.join(__dirname,'playtester.cjs'),port,'js '+line.replace(/\s*\n\s*/g,' ')],{encoding:'utf8',maxBuffer:1e8}).trim();
 try{return JSON.parse(text)}catch{throw Error(text.slice(0,600))}
};
const drive=(tactic,ticks)=>{
 const g=CK.G(),s=g.horde,players=g.ents.filter(e=>e.human).sort((a,b)=>a.human-b.human);
 const keys=[['KeyA','KeyD','KeyW','KeyS','KeyF'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ']];
 const solo=players.length===1,stations=solo?[[2,0,4,6,1,3,5,7]]:[[2,0,4,6],[1,3,5,7]],d=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y);
 function player(e,i){
  const [left,right,up,down,attack]=solo?['KeyA','KeyD','KeyW','KeyS','Space']:keys[i],build=s.phase==='build';
  let target;
  if(build){
   if(tactic!=='idle'){
    const spots=stations[i].map(n=>s.sites[n]).filter(Boolean);
    if(i===0&&s.oven.hp<=s.oven.max-6)spots.unshift(s.oven);
    const recipe=CKHorde.recipes(s)[0];
    if(recipe&&i===0)spots.unshift(recipe);
    target=spots.find(site=>site===recipe||CKHorde.quote(s,site)?.cost<=s.wood);
   }
  }else{
   const foes=[s.boss,...s.hens].filter(b=>b&&b.hp>0&&b.x<920);
   const risk=b=>Math.hypot(b.x-(solo?430:510),b.y-(solo?440:i?595:287))+.3*d(e,b);
   target=foes.sort((a,b)=>risk(a)-risk(b))[0];
  }
  const goal=target||{x:492,y:solo?440:i?599:283},dx=goal.x-e.x,dy=goal.y-e.y,dist=d(e,goal);
  const move=!e.dead&&dist>(build?23:31);
  CK.keys[left]=move&&dx<-10;CK.keys[right]=move&&dx>10;CK.keys[up]=move&&dy<-10;CK.keys[down]=move&&dy>10;
  CK.keys[attack]=!!target&&!e.dead&&dist<(build?48:65+(target.r||10))&&e.swing<=0&&e.atkCd<=0&&!e.atkWas;
 }
 let n=0;const w=s.wave,stage=s.phase;
 try{CK.freeze(false);while(n++<ticks&&!g.over&&s.wave===w&&s.phase===stage){players.forEach(player);CK.adv(1);}}
 finally{CK.freeze(true);for(const k in CK.keys)CK.keys[k]=false;}
 return {wave:s.wave,phase:s.phase,over:g.over,clock:Math.round(g.clock),oven:s.oven.hp,max:s.oven.max,wood:s.wood,kills:s.kills,
  mood:CKHorde.mood(s),boss:s.boss?.name||null,hens:s.hens.length,picks:Object.values(s.picks),up:s.sites.filter(p=>p.hp>0).length};
};
const seeds=[136,334405,97118,81555552,23,1853687,4421,77001].slice(0,+count),results=[];
for(const tactic of list.split(','))for(const seed of seeds){
 const pair=tactic==='split';
 ask(`(()=>{localStorage.removeItem('ck-oven-watch-1');CK.toMenu();return 1})()`);
 if(pair){
  ask(`(()=>{document.getElementById('tFriends').click();document.getElementById('friendsHorde').click();return 1})()`);
  ask(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));for(const code of ['KeyF','KeyJ'])for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,key:code.at(-1).toLowerCase(),bubbles:true}));return CK.partySeats().slice(0,2).map(x=>x?.dev)})()`);
  ask(`(()=>{document.getElementById('partyHorde').click();CK.freeze(true);return 1})()`);
 }else ask(`(()=>{document.getElementById('quickHorde').click();CK.freeze(true);return 1})()`);
 ask(`(()=>{const s=CK.G().horde;if(!s||s.wave!==1||s.phase!=='build')throw Error('Not a fresh watch');s.seed=${seed};window.nightDrive=(${drive.toString().replace(/\/\/.*$/gm,'')});return 1})()`);
 const rows=[];let stayed=false;
 for(let i=0;i<500;i++){
  const row=ask(`nightDrive('${tactic}',6000)`);rows.push(row);
  if(!row.over)continue;
  if(row.phase==='won'&&!stayed){
   stayed=ask(`(()=>{const b=document.getElementById('nightBtn');if(b.hidden)return false;b.click();CK.freeze(true);return CK.G().horde.night?.seed>=0})()`);
   if(stayed)continue;
  }
  break;
 }
 const last=rows.at(-1),mins=Math.round(last.clock/6)/10;
 results.push({tactic,seed,stayed,wave:last.wave,minutes:mins,rows});
 console.log(tactic.padEnd(6),String(seed).padStart(9),stayed?'night':'day  ','fell at wave',last.wave,mins+' min','kills',last.kills,last.picks.join(' '));
 fs.writeFileSync(path.join(out,'long-night.json'),JSON.stringify(results));
}
