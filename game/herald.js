// The Herald: a deep voice and a big caption when someone chains knockouts.
// The words, the voice and the pie medals are all made for this game.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKHerald=api;})(globalThis,()=>{
 'use strict';
 // ladder: chain = quick knockouts in a row, streak = knockouts without
 // falling yourself, stop = ending somebody's streak, flock = hens.
 // The medal strip follows this order, so add new calls to both.
 const CALLS={
  __proto__:null, // names come over the network, so only our own keys may match
  double:{text:'DOUBLE DOLLOP!',ladder:'chain',tier:1,size:46,hold:1.3},
  triple:{text:'TRIPLE TRIFLE!',ladder:'chain',tier:2,size:52,hold:1.4},
  quadruple:{text:'QUADRUPLE CRUMBLE!',ladder:'chain',tier:3,size:58,hold:1.7},
  custardgeddon:{text:'CUSTARDGEDDON!',ladder:'chain',tier:4,size:68,hold:1.9,loud:true,hot:true},
  pielimanjaro:{text:'PIELIMANJARO!',ladder:'chain',tier:5,size:82,hold:2.6,loud:true,hot:true},
  boil:{text:'ON THE BOIL!',ladder:'streak',tier:1,size:44,hold:1.3},
  boiling:{text:'BOILING OVER!',ladder:'streak',tier:2,size:52,hold:1.5},
  smoke:{text:'SMOKE ALARM!',ladder:'streak',tier:3,size:60,hold:1.7,loud:true,hot:true},
  brigade:{text:'FETCH THE FIRE BRIGADE!',ladder:'streak',tier:4,size:62,hold:2.4,loud:true,hot:true},
  curdled:{text:"THAT'S CURDLED IT!",ladder:'stop',tier:1,size:48,hold:1.6},
  stuffing:{text:'STUFFING KNOCKED OUT!',ladder:'flock',tier:1,size:46,hold:1.6},
  hendemonium:{text:'TOTAL HENDEMONIUM!',ladder:'flock',tier:2,size:62,hold:2,loud:true,hot:true}
 };
 // window: seconds allowed between one knockout and the next.
 const RULES={
  brawl:{window:3.5,chain:[2,3,4,5,6],streak:[3,6,8,11],stop:6},
  front:{window:3.5,chain:[2,3,4,5,6],streak:[3,6,8,11],stop:0},
  watch:{window:2,flock:[4,8]}
 };
 const ids=ladder=>Object.keys(CALLS).filter(id=>CALLS[id].ladder===ladder).sort((a,b)=>CALLS[a].tier-CALLS[b].tier);
 // Counts for one match. It only listens, so it can never change a score.
 function tally(kind='brawl'){
  const rule=RULES[kind]||RULES.brawl,people=new Map();
  const who=id=>people.get(id)||people.set(id,{chain:0,last:-99,run:0,best:0}).get(id);
  function rung(ladder,steps,n){
   const at=(steps||[]).indexOf(n);
   return at<0?null:{call:ids(ladder)[at],n};
  }
  return {
   // by: whoever earned it, or null for the scenery and own goals.
   fell(by,victim,t){
    const out=[],lost=victim==null?null:who(victim);
    if(by!=null&&by!==victim){
     const p=who(by);
     p.chain=t-p.last<=rule.window&&t>=p.last?p.chain+1:1;p.last=t;p.run++;p.best=Math.max(p.best,p.chain);
     const chain=rung('chain',rule.chain,p.chain)||rung('flock',rule.flock,p.chain),run=rung('streak',rule.streak,p.run);
     if(chain)out.push({...chain,by});
     // A first small streak nearly always lands on a chain, and the chain says it better.
     if(run&&!(chain&&CALLS[run.call]?.tier===1))out.push({...run,by});
     if(rule.stop&&lost&&lost.run>=rule.stop)out.push({call:ids('stop')[0],n:lost.run,by,victim});
    }
    if(lost){lost.chain=0;lost.run=0;lost.last=-99;}
    return out.filter(x=>x.call);
   },
   best:id=>people.get(id)?.best||0,
   run:id=>people.get(id)?.run||0
  };
 }
 const weight=id=>{const c=CALLS[id];return c?(c.ladder==='chain'||c.ladder==='flock'?20:c.ladder==='streak'?10:0)+c.tier:-1};
 // A full sofa or a huge battle would never stop talking, so the smallest
 // calls are only written up there. Everything bigger is still shouted.
 const spoken=(id,crowd=false)=>!!CALLS[id]&&!(crowd&&CALLS[id].tier===1&&(CALLS[id].ladder==='chain'||CALLS[id].ladder==='streak'));
 // One caption and one voice at a time. A bigger chain from the same knight
 // takes over at once. Anything else waits its turn or is dropped as old news.
 // A big moment is worth waiting for. A small one is old news almost at once.
 const SETTLE=.12,GAP=.12,stale=id=>CALLS[id].loud?3:1.6;
 function stage(speak=()=>{},hush=()=>{}){
  let live=null,wait=[],clock=0;
  function open(x){live={...x,t:0,max:CALLS[x.call].hold||1.5,said:false};}
  return {
   offer(x){
    if(!CALLS[x?.call])return false;
    const rises=o=>o.by===x.by&&CALLS[o.call].ladder===CALLS[x.call].ladder&&weight(x.call)>weight(o.call);
    if(live&&rises(live)){if(live.said)hush();open(x);return true;}
    wait=wait.filter(o=>!rises(o));
    if(!live){open(x);return true;}
    wait.push({...x,at:clock});wait.sort((a,b)=>weight(b.call)-weight(a.call));wait.length=Math.min(wait.length,2);
    return wait.some(o=>o.call===x.call&&o.by===x.by);
   },
   tick(dt){
    clock+=dt;
    if(live){
     live.t+=dt;
     // Two knockouts from one bomb land together, so wait a beat for the bigger word.
     if(!live.said&&live.t>=SETTLE){live.said=true;speak(live.call,live);}
     if(live.t>=live.max+GAP)live=null;
    }
    if(!live){wait=wait.filter(o=>clock-o.at<=stale(o.call));if(wait.length)open(wait.shift());}
    return live;
   },
   clear(){medal();if(live?.said)hush();live=null;wait=[];}, // and have the pictures ready before the first call
   // The whistle takes the caption away, but the last word is still heard.
   rest(){if(live&&!live.said)speak(live.call,live);live=null;wait=[];},
   get live(){return live},
   get waiting(){return wait.length}
  };
 }
 // One strip of medals, a square for each call, in the order of CALLS.
 const CELL=256;let sheet=null;
 function medal(){
  if(!sheet&&typeof Image!=='undefined'){sheet=new Image();sheet.src='game/herald-medals.webp';}
  return sheet?.complete&&sheet.naturalWidth?sheet:null;
 }
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 function detail(x){
  const ladder=CALLS[x.call].ladder,who=x.who?x.who+'  \u00b7  ':'';
  return who+(ladder==='flock'?plural(x.n,'hen','hens')+' in a row':ladder==='chain'?plural(x.n,'knockout','knockouts')+' in a row':
   ladder==='streak'?plural(x.n,'knockout','knockouts')+' without falling':'A run of '+x.n+' ended');
 }
 const ease=u=>1-(1-u)**3;
 function paint(c,x,o){
  const call=CALLS[x.call],size=(call.size||54)*(o.scale||1)*(o.phone?.94:1),left=x.max-x.t;
  const enter=Math.min(1,x.t/.16),leave=Math.max(0,Math.min(1,left/.22));
  // Lands with a thump, then breathes. Reduced shake keeps it still.
  const zoom=o.still?1:enter<1?1.55-.55*ease(enter):1+.035*Math.exp(-7*(x.t-.16))*Math.sin(34*(x.t-.16));
  c.save();c.globalAlpha=Math.min(1,.25+enter)*leave;c.translate(o.x,o.y);c.scale(zoom,zoom);
  if(!o.still&&call.loud&&x.t<.5){const j=(.5-x.t)*5;c.translate(j*Math.sin(x.t*91),j*Math.cos(x.t*77));}
  c.font=size+'px '+o.big;c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';
  const art=medal(),box=art?size*1.75:0,wide=c.measureText(call.text).width,full=box+wide+(box?10:0),fit=Math.min(1,(o.width||900)/full);
  c.scale(fit,fit);
  const start=-full/2,tx=start+box+(box?10:0);
  if(art){
   const i=Object.keys(CALLS).indexOf(x.call),tilt=o.still?0:-.1+.1*ease(enter);
   c.save();c.translate(start+box/2,0);c.rotate(tilt);c.drawImage(art,i*CELL,0,CELL,CELL,-box/2,-box/2,box,box);c.restore();
  }
  c.lineWidth=size*.26;c.strokeStyle='#1b0f1f';c.strokeText(call.text,tx,-size*.12);
  const g=c.createLinearGradient(0,-size*.62,0,size*.36);for(const [at,col] of call.hot?[[0,'#fff3c4'],[.45,'#ffb13d'],[1,'#e2452c']]:[[0,'#fffbe6'],[.5,'#ffd75a'],[1,'#e0982a']])g.addColorStop(at,col);
  c.fillStyle=g;c.fillText(call.text,tx,-size*.12);
  const note=detail(x),small=(o.phone?19:17)*(o.scale||1);
  c.font='900 '+small+'px '+o.small;c.lineWidth=small*.34;c.strokeStyle='#1b0f1f';c.strokeText(note,tx+2,size*.6);
  c.fillStyle='#fff1d2';c.fillText(note,tx+2,size*.6);
  c.restore();
 }
 return {CALLS,RULES,ids,tally,stage,spoken,weight,detail,paint,medal,CELL};
});
