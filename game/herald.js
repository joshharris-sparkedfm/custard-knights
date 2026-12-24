// The Herald: a deep voice and a big caption when someone chains knockouts.
// The words and the pie medals are made for this game. The voice is described in release/voice/herald.json.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKHerald=api;})(globalThis,()=>{
 'use strict';
 // ladder: chain = quick knockouts in a row, streak = knockouts without
 // falling yourself, stop = ending somebody's streak, flock = hens.
 // The medal strip follows this order, so add new calls to both.
 const CALLS={
  __proto__:null, // names come over the network, so only our own keys may match
  double:{text:'DOUBLE DOLLOP!',ladder:'chain',tier:1,size:46,hold:1.9},
  triple:{text:'TRIPLE TRIFLE!',ladder:'chain',tier:2,size:52,hold:2.1},
  quadruple:{text:'QUADRUPLE CRUMBLE!',ladder:'chain',tier:3,size:58,hold:2.2},
  custardgeddon:{text:'CUSTARDGEDDON!',ladder:'chain',tier:4,size:68,hold:2.2,loud:true,hot:true},
  pielimanjaro:{text:'PIELIMANJARO!',ladder:'chain',tier:5,size:82,hold:2.6,loud:true,hot:true},
  boil:{text:'ON THE BOIL!',ladder:'streak',tier:1,size:44,hold:1.9},
  boiling:{text:'BOILING OVER!',ladder:'streak',tier:2,size:52,hold:1.9},
  smoke:{text:'SMOKE ALARM!',ladder:'streak',tier:3,size:60,hold:1.9,loud:true,hot:true},
  brigade:{text:'FETCH THE FIRE BRIGADE!',ladder:'streak',tier:4,size:62,hold:2.4,loud:true,hot:true},
  curdled:{text:"THAT'S CURDLED IT!",ladder:'stop',tier:1,size:48,hold:1.7},
  stuffing:{text:'STUFFING KNOCKED OUT!',ladder:'flock',tier:1,size:46,hold:2.2},
  hendemonium:{text:'TOTAL HENDEMONIUM!',ladder:'flock',tier:2,size:62,hold:2.4,loud:true,hot:true}
 };
 // How a match begins, runs down and ends. A notice or a title already shows
 // these, so they have a voice and no caption or medal of their own. A notice
 // stays up for hold seconds, which is at least as long as its words take.
 const MATCH={
  __proto__:null,
  spoons:{text:'KNIGHTS, TO YOUR SPOONS!',loud:true,hold:2.8},
  raise:{text:'RAISE YOUR PUDDINGS!',loud:true,hold:2.2},
  polite:{text:'BONK RESPONSIBLY!',hold:2.6},
  duel:{text:'ONE OF YOU IS TOAST!',loud:true,hold:2.4},
  race:{text:'RELEASE THE CHICKENS!',loud:true,hold:2.2},
  oven:{text:'DEFEND THE OVEN!'},
  roast:{text:'DINNER IS SERVED!',loud:true},
  orders:{text:'LAST ORDERS!',loud:true,hold:1.8},
  two:{text:'TWO PUDDINGS LEFT!',hold:2.2},
  win:{text:'VICTORY IS SERVED!',loud:true},
  lose:{text:'BETTER LUCK NEXT PUDDING!'},
  level:{text:'HALF BAKED!'},
  ovenwon:{text:'THE OVEN STANDS!',loud:true},
  goose:{text:'YOUR GOOSE IS COOKED!',loud:true}
 };
 const OPENINGS=['spoons','raise','polite'];
 // turn: how many matches this sofa has started, so the words change each time.
 const opening=(turn,race,two)=>race?'race':two?'duel':OPENINGS[turn%OPENINGS.length];
 // The match call a notice is showing, if it is showing one.
 const called=title=>Object.keys(MATCH).find(id=>MATCH[id].text===title)||null;
 // News from the big battles. It shares the one caption and the one voice with
 // the chains above. rank says what matters most: a goal cuts a small call
 // short, and nothing cuts a big one. tune is [pitch, seconds, wave, volume, slide to, wait].
 const up=[[523,.13,'square',.07],[659,.13,'square',.07,null,.1],[784,.13,'square',.07,null,.2],[1047,.5,'triangle',.13,1050,.3],[1568,.45,'sine',.06,1575,.36]],
  sad=[[311,.2,'sawtooth',.08,302],[294,.2,'sawtooth',.08,284,.22],[277,.2,'sawtooth',.08,268,.44],[262,.75,'sawtooth',.09,185,.66]],
  dash=[[659,.09,'square',.06],[988,.16,'square',.06,null,.09]],
  siren=[[740,.12,'square',.07,560],[740,.12,'square',.07,560,.17],[740,.16,'square',.07,560,.34]],
  chime=[[784,.14,'triangle',.11],[1175,.3,'triangle',.1,null,.12]],
  droop=[[587,.13,'triangle',.1],[392,.24,'triangle',.1,370,.12]],
  splat=[[150,.3,'sine',.2,45],[523,.1,'square',.05,null,.16],[784,.26,'square',.06,null,.26]],
  thud=[[130,.45,'sine',.22,38],[262,.22,'sawtooth',.07,190,.2]],
  bell=[[1175,.4,'sine',.12],[1175,.4,'sine',.12,null,.28],[1175,.6,'sine',.12,null,.56]],
  cluck=[[760,.08,'square',.07,480],[820,.08,'square',.07,500,.12],[700,.08,'square',.07,460,.24],[980,.3,'square',.08,560,.38]];
 const NEWS={
  __proto__:null,
  gravy:{text:'INTO THE GRAVY!',rank:50,size:58,hold:2,loud:true,tune:bell.slice(0,1)},
  mygoal:{text:'GET IN, YOU BEAUTY!',rank:61,size:62,hold:2.4,loud:true,cheer:true,tune:up},
  scored:{text:'GET IN!',rank:60,size:68,hold:2.3,loud:true,cheer:true,tune:up},
  conceded:{text:'OH, CRUMBS!',rank:59,size:60,hold:2.2,loud:true,tune:sad},
  won:{text:"THAT'S YOUR LOT!",rank:71,size:64,hold:2.4,loud:true,cheer:true,tune:up},
  lost:{text:"WE'RE TOAST!",rank:70,size:60,hold:2.4,loud:true,tune:sad},
  drawn:{text:'HONOURS EVEN!',rank:70,size:58,hold:2.4,loud:true,tune:chime},
  hens:{text:'THE HENS HAVE HAD ENOUGH!',rank:55,size:50,hold:2.6,loud:true,tune:cluck},
  stale:{text:'STALE, MATE!',rank:34,size:50,hold:2.2,tune:cluck.slice(0,2)},
  pied:{text:'PIE IN THE KEEP!',rank:45,size:58,hold:2,loud:true,cheer:true,tune:splat},
  ouch:{text:"WE'VE BEEN PIED!",rank:44,size:54,hold:2,loud:true,tune:thud},
  crumbs:{text:'LAST CRUMBS!',rank:42,size:52,hold:1.9,tune:bell},
  minute:{text:'LAST MINUTE!',rank:41,size:52,hold:2,tune:bell},
  nearly:{text:'NEARLY THERE!',rank:40,size:48,hold:1.9,tune:chime},
  hurry:{text:"THEY'RE NEARLY THERE!",rank:40,size:46,hold:1.9,tune:siren},
  level:{text:'DEAD LEVEL!',rank:39,size:50,hold:1.8,tune:chime},
  ahead:{text:"WE'RE IN FRONT!",rank:38,size:48,hold:1.8,tune:dash},
  behind:{text:"THEY'RE IN FRONT!",rank:38,size:46,hold:1.8,tune:droop},
  groan:{text:"OUR KEEP'S CRUMBLING!",rank:37,size:46,hold:1.8,tune:siren},
  crumble:{text:"THEIR KEEP'S CRUMBLING!",rank:36,size:46,hold:1.8,tune:dash},
  mypinch:{text:"YOU'VE PINCHED THEIR FLAG!",rank:33,size:44,hold:1.7,tune:dash},
  robbed:{text:"THEY'VE PINCHED OUR FLAG!",rank:31,size:42,hold:1.4,tune:siren},
  pinched:{text:"WE'VE PINCHED THEIR FLAG!",rank:30,size:40,hold:1.3,tune:dash},
  home:{text:"OUR FLAG'S HOME!",rank:28,size:42,hold:1.4,tune:chime},
  away:{text:"THEIR FLAG'S GONE HOME!",rank:26,size:38,hold:1.3,tune:droop},
  lostsquare:{text:"THEY'VE GOT THE SQUARE!",rank:25,size:40,hold:1.5,tune:droop},
  square:{text:"THE SQUARE'S OURS!",rank:24,size:42,hold:1.5,tune:dash},
  // One knockout of your own. A second within four seconds grows into a chain.
  bonk:{text:'BONKED!',ladder:'chain',tier:0,rank:5,size:34,hold:1,tune:[[880,.07,'triangle',.09,1320],[1320,.1,'triangle',.07,1760,.07]]}
 };
 // Every line with a recording. The rest of the news is only a few notes.
 const VOICED=['gravy','scored','conceded','won','lost','drawn','minute'],LINES=[...Object.keys(CALLS),...Object.keys(MATCH),...VOICED];
 const SPLATS=['BONKED!','SPLAT!','WALLOPED!','CUSTARDED!','SAT DOWN!','FLATTENED!'];
 const spec=id=>CALLS[id]||NEWS[id];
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
 const weight=id=>{const c=spec(id);return c?c.rank?c.rank:(c.ladder==='chain'||c.ladder==='flock'?20:c.ladder==='streak'?10:0)+c.tier:-1};
 // A full sofa or a huge battle would never stop talking, so the smallest
 // calls are only written up there. Everything bigger is still shouted.
 const spoken=(id,crowd=false)=>!!CALLS[id]&&!(crowd&&CALLS[id].tier===1&&(CALLS[id].ladder==='chain'||CALLS[id].ladder==='streak'));
 // One caption and one voice at a time. A bigger chain from the same knight
 // takes over at once. Anything else waits its turn or is dropped as old news.
 // A big moment is worth waiting for. A small one is old news almost at once.
 const SETTLE=.12,GAP=.12,stale=id=>spec(id).loud?3:1.6;
 // Only a goal, the hens or the whistle may cut in, and only on something small.
 const cuts=(x,o)=>(NEWS[x.call]?.rank||0)>=50&&!spec(o.call).loud&&weight(o.call)<50;
 function stage(speak=()=>{},hush=()=>{}){
  let live=null,wait=[],clock=0;
  function open(x){live={...x,t:0,max:spec(x.call).hold||1.5,said:false};}
  return {
   offer(x){
    if(!spec(x?.call))return false;
    const rises=o=>o.by===x.by&&spec(x.call).ladder&&spec(o.call).ladder===spec(x.call).ladder&&weight(x.call)>weight(o.call);
    if(live&&(rises(live)||cuts(x,live))){if(live.said)hush();open(x);return true;}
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
  if(NEWS[x.call])return x.note||'';
  const ladder=CALLS[x.call].ladder,who=x.who?x.who+'  \u00b7  ':'';
  return who+(ladder==='flock'?plural(x.n,'hen','hens')+' in a row':ladder==='chain'?plural(x.n,'knockout','knockouts')+' in a row':
   ladder==='streak'?plural(x.n,'knockout','knockouts')+' without falling':'A run of '+x.n+' ended');
 }
 const ease=u=>1-(1-u)**3;
 // Where a caption may sit without covering your knight. It likes the space
 // under the score, and drops below him when he fights near the top rail.
 // you: the top and bottom of him on screen, name tag included. others: anyone
 // else worth seeing. at: where it is now, which it keeps for as long as it can.
 function place(o){
  const half=o.half,first=o.top+half,last=Math.max(first,o.bottom-half),you=o.you,others=o.others||[];
  const clear=(y,k)=>!k||y+half<=k.top+.01||y-half>=k.bottom-.01;
  const like=Math.max(first,o.like),spots=[...(o.at===undefined?[]:[o.at]),like];
  for(const k of [you,...others])if(k)spots.push(k.top-half,k.bottom+half);
  const open=spots.filter(y=>y>=first-.01&&(y<=last+.01||y===like)&&clear(y,you)),mid=you&&(you.top+you.bottom)/2;
  // side: -1 above him, 1 below. It crosses over only when that side is full.
  const free=o.side?[...open.filter(y=>y>mid===o.side>0),...open.filter(y=>y>mid!==o.side>0)]:open,best=free.find(y=>others.every(k=>clear(y,k)))??free[0];
  if(best!==undefined||!you)return best??like;
  return Math.max(first,Math.min(last,you.top-o.top>o.bottom-you.bottom?you.top-half:you.bottom+half));
 }
 // Moves a caption to its place. x keeps where it is, how big and on which side.
 // It is pushed along in front of your knight, and when that side runs out it
 // hops over and fades in again. A slide to the other side would cross his face.
 // It hops as well when a notice opens on top of it, and for any long way, so the words never cross.
 // In a crowd his label comes and goes and he runs up and down, so it keeps to its side and
 // gets a little smaller for as long as it can still be read there, longest just after a hop.
 // Says whether it found room. A window too small for both of you shows only him.
 function settle(x,o){
  // The biggest banners want more room than the top lane leaves. All the news starts where it likes to be, a little smaller if it has to, and not down in the fight.
  const at=x.y??(NEWS[x.call]?o.like:undefined),side=!o.you||at===undefined?0:at>(o.you.top+o.you.bottom)/2?1:-1,above=o.you?o.you.top-o.top:0,below=o.you?o.bottom-o.you.bottom:0;
  const full=tall(x,o.scale)*2,here=side>0?below:above,stay=!!side&&here>=full*(x.hop<.8?.42:.6);
  const room=!o.you?o.bottom-o.top:stay?here:Math.max(above,below,1);
  // A phone on its side has little room. The second line goes first, then some size.
  if(x.note&&full*.8>room)x.bare=true;
  const need=tall(x.bare?{...x,note:''}:x,o.scale)*2;
  x.fit=Math.max(.45,Math.min(x.fit||1,room/need));
  const half=x.half=need*x.fit/2,to=place({...o,half,at:x.y,side:stay?side:0});
  const across=k=>{const mid=(k.top+k.bottom)/2;return x.y<mid!==to<mid;};
  if(x.hop!==undefined)x.hop+=o.dt;
  if(x.y===undefined||o.calm)x.y=to;
  else if(x.y-half<o.top-1||Math.abs(to-x.y)>half*1.5||[o.you,...(o.others||[])].some(k=>k&&across(k))){x.y=to;x.hop=0;}
  else{
   x.y+=(to-x.y)*Math.min(1,o.dt*9);
   if(o.you)x.y=to<(o.you.top+o.you.bottom)/2?Math.min(x.y,Math.max(to,o.you.top-half)):Math.max(x.y,Math.min(to,o.you.bottom+half));
  }
  return !o.you||x.y+half<=o.you.top+1||x.y-half>=o.you.bottom-1;
 }
 // A pennant in the colours of whoever it is about, with a picture for anyone
 // who does not stop to read. The picture and the colours come from the battle.
 function headline(c,x,o){
  const call=NEWS[x.call],small=call.rank<10,size=call.size*(o.scale||1),left=x.max-x.t,words=x.text||call.text;
  const enter=o.still?1:Math.min(1,x.t/.18),leave=Math.max(0,Math.min(1,left/.22)),land=ease(enter);
  const note=x.bare?'':detail(x),fine=(small?17:21)*Math.max(.8,o.scale||1);
  c.save();c.globalAlpha=(o.still?Math.min(1,x.t/.12+.01):Math.min(1,.2+enter))*leave*landed(x);c.translate(o.x,o.y);
  c.font=size+'px '+o.big;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const icon=!small&&x.icon&&o.icon?size*1.25:0,wide=c.measureText(words).width;
  c.font='900 '+fine+'px '+o.small;const under=note?c.measureText(note).width:0;
  const full=wide+(icon?icon*2+20:0),fit=Math.min(1,(o.width||900)/(Math.max(full,under)+(small?0:size*1.95)));
  c.scale(fit*(x.fit||1),fit*(x.fit||1));
  if(small)c.scale(1.35-.35*land,1.35-.35*land);
  else{
   const w=Math.max(full,under)/2+size*.45,h=size*.62+(note?fine*.78:0),tail=size*.5,open=.25+.75*land;
   c.save();c.scale(open,1);
   const g=c.createLinearGradient(0,-h,0,h);g.addColorStop(0,x.tint||'#8d4f7d');g.addColorStop(.09,'#4a2c50f2');g.addColorStop(.9,'#2a1836f2');g.addColorStop(1,x.tint||'#8d4f7d');
   c.fillStyle='#150b1a90';c.beginPath();c.moveTo(-w-tail,-h+7);c.lineTo(w+tail,-h+7);c.lineTo(w+tail*.35,7);c.lineTo(w+tail,h+7);c.lineTo(-w-tail,h+7);c.lineTo(-w-tail*.35,7);c.closePath();c.fill();
   c.fillStyle=g;c.strokeStyle='#1b0f1f';c.lineWidth=4;c.beginPath();c.moveTo(-w-tail,-h);c.lineTo(w+tail,-h);c.lineTo(w+tail*.35,0);c.lineTo(w+tail,h);c.lineTo(-w-tail,h);c.lineTo(-w-tail*.35,0);c.closePath();c.fill();c.stroke();
   c.restore();
   if(call.loud&&!o.still){const j=Math.max(0,.4-x.t)*14;c.translate(j*Math.sin(x.t*83),j*.5*Math.cos(x.t*71));c.scale(1.18-.18*land,1.18-.18*land);}
  }
  const y=note?-fine*.62:0;
  if(icon)for(const side of [-1,1])o.icon(c,x.icon,side*(wide/2+icon*.5+10),y,icon,x);
  c.font=size+'px '+o.big;c.lineWidth=size*.2;c.strokeStyle='#1b0f1f';c.strokeText(words,0,y);
  const ink=c.createLinearGradient(0,y-size*.5,0,y+size*.42);ink.addColorStop(0,'#fffdf0');ink.addColorStop(1,x.tint||'#ffd75a');
  c.fillStyle=ink;c.fillText(words,0,y);
  if(note){c.font='900 '+fine+'px '+o.small;c.lineWidth=fine*.3;c.strokeStyle='#1b0f1f';const at=y+size*.5+fine*.62;c.strokeText(note,0,at);c.fillStyle='#fff1d2';c.fillText(note,0,at);}
  c.restore();
 }
 // Half the height a call needs, so the battle can keep it off your knight.
 const tall=(x,scale=1)=>{const n=NEWS[x.call],s=(n?n.size:CALLS[x.call]?.size||54)*scale;return n?.rank<10?s*.6+14:n?s*.62+(x.note?17*Math.max(.8,scale):0)+8:s*.75+8;};
 // How much of it shows just after it hopped over your knight.
 const landed=x=>x.hop===undefined?1:Math.min(1,.1+x.hop/.16);
 // Where a knockout call's picture, letters and second line go, from its own middle.
 function layout(c,x,o){
  const call=CALLS[x.call],size=(call.size||54)*(o.scale||1)*(o.phone?.94:1),small=(o.phone?19:17)*(o.fine||o.scale||1);
  c.font=size+'px '+o.big;
  const art=medal(),box=art?size*1.75:0,wide=c.measureText(call.text).width,full=box+wide+(box?10:0),room=o.width||900,fit=Math.min(1,room/full)*(x.fit||1);
  const start=-full/2,tx=start+box+(box?10:0),note=detail(x);
  c.font='900 '+small+'px '+o.small;
  // A long second line is squeezed at the edge of its room, so it never runs into the knockout news.
  const most=room/2/fit-tx-2,line=Math.min(most,c.measureText(note).width),low=size*.6+Math.max(0,small-(o.phone?19:17)*(o.scale||1))*.4;
  return {call,size,small,art,box,start,tx,note,most,low,fit,reach:Math.max(full/2,tx+2+line)*fit};
 }
 // How far a call reaches to either side, so the page can tell who is standing under it.
 function reach(c,x,o){c.save();const n=layout(c,x,o).reach;c.restore();return n;}
 function paint(c,x,o){
  if(NEWS[x.call])return headline(c,x,o);
  const left=x.max-x.t;
  const enter=Math.min(1,x.t/.16),leave=Math.max(0,Math.min(1,left/.22));
  // Lands with a thump, then breathes. Reduced shake keeps it still.
  const zoom=o.still?1:enter<1?1.55-.55*ease(enter):1+.035*Math.exp(-7*(x.t-.16))*Math.sin(34*(x.t-.16));
  c.save();
  const {call,size,small,art,box,start,tx,note,most,low,fit}=layout(c,x,o);
  c.globalAlpha=Math.min(1,.25+enter)*leave*landed(x);c.translate(o.x,o.y);c.scale(zoom,zoom);
  if(!o.still&&call.loud&&x.t<.5){const j=(.5-x.t)*5;c.translate(j*Math.sin(x.t*91),j*Math.cos(x.t*77));}
  c.font=size+'px '+o.big;c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';
  c.scale(fit,fit);
  if(art){
   const i=Object.keys(CALLS).indexOf(x.call),tilt=o.still?0:-.1+.1*ease(enter);
   c.save();c.translate(start+box/2,0);c.rotate(tilt);c.drawImage(art,i*CELL,0,CELL,CELL,-box/2,-box/2,box,box);c.restore();
  }
  c.lineWidth=size*.26;c.strokeStyle='#1b0f1f';c.strokeText(call.text,tx,-size*.12);
  const g=c.createLinearGradient(0,-size*.62,0,size*.36);for(const [at,col] of call.hot?[[0,'#fff3c4'],[.45,'#ffb13d'],[1,'#e2452c']]:[[0,'#fffbe6'],[.5,'#ffd75a'],[1,'#e0982a']])g.addColorStop(at,col);
  c.fillStyle=g;c.fillText(call.text,tx,-size*.12);
  c.font='900 '+small+'px '+o.small;c.lineWidth=small*.34;c.strokeStyle='#1b0f1f';c.strokeText(note,tx+2,low,most);
  c.fillStyle='#fff1d2';c.fillText(note,tx+2,low,most);
  c.restore();
 }
 return {CALLS,MATCH,NEWS,LINES,opening,called,SPLATS,RULES,ids,tally,stage,spoken,weight,detail,paint,place,settle,tall,reach,medal,CELL};
});
