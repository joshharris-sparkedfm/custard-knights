/* Match information is derived from the current snapshot, including network and couch games. */
(function(root){
'use strict';
const gold='#ffdb86',paper='#fff1d5',red='#ff8a78',blue='#93daff';
const seconds=t=>Math.max(0,Math.ceil(t||0));
function clock(t){const n=seconds(t);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function orders(g,me){
 const solo=me&&!me.dead,mode=g.mode;
 if(mode==='race'){
  const gate=g.cps?.[me?.cp];
  return !solo||me.finished?['Four laps · Peck to shove']:['Lap '+Math.min(4,me.laps+1)+' / 4   ·   Gate '+(me.cp+1),gate];
 }
 if(mode==='flags'){
  if(!solo)return ['Hold flags · First to 100'];
  const dist=f=>Math.hypot(f.x-me.x,f.y-me.y);
  const flags=(g.flags||[]).filter(f=>f.contested||f.own!==me.team);
  const next=flags.sort((a,b)=>dist(a)-dist(b))[0];
  return next?[(next.contested?'Contest ':'Take ')+next.name+'   ·   First to 100',next]:['Defend all three flags'];
 }
 if(mode==='heist'){
  if(!solo)return ['Steal three pies'];
  const own=g.pies?.find(p=>p.team===me.team),other=g.pies?.find(p=>p.team!==me.team);
  if(!own||!other)return ['Steal three pies'];
  if(me.carry&&own.home)return ['Score at your base',{x:own.hx,y:own.hy}];
  if(!own.home)return [own.carrier?'Stop their carrier':'Recover your pie',own.carrier||own];
  return other.carrier?['Protect your carrier',other.carrier]:['Steal their pie   ·   First to 3',other];
 }
 if(mode==='hotpie'){
  const holder=g.hot?.holder;
  if(!holder)return ['Avoid the lit pie'];
  return [holder===me?'Hit a rival to pass it':holder.name+' has the pie',holder===me?null:holder];
 }
 if(mode==='kotp'){
  const hill=g.hill;
  return [hill?.contested?'Clear the pie':hill?.king&&hill.king===me?'Hold on   ·   First to 60':'Stand alone on the pie',hill];
 }
 if(mode==='lks'){const left=g.ents.filter(p=>!p.chick).length;return [me?.chick?'Peck to disrupt the leaders':left+(left===1?' knight left':' knights left')];}
 if(mode==='teams')return ['Most team knockouts wins'];
 return ['Most knockouts wins'];
}
 // One chased brass frame. The narrow right gutter belongs to the
 // desktop controls at 16:10, even with no spare space beside the canvas.
 function band(c){
  const panel=c.createLinearGradient(0,3,0,75);
  panel.addColorStop(0,'#572e28');panel.addColorStop(.14,'#392125');
  panel.addColorStop(.65,'#21141c');panel.addColorStop(1,'#150f19');
  const edge=c.createLinearGradient(0,3,0,75);
  edge.addColorStop(0,'#ffda85');edge.addColorStop(.4,'#6d442a');edge.addColorStop(1,'#d39355');
  c.beginPath();c.roundRect(9,4,1134,69,8);c.fillStyle=panel;c.fill();
  c.strokeStyle=edge;c.lineWidth=2;c.stroke();
  c.fillStyle='#ffd99338';c.fillRect(19,8,1110,1);
  c.fillStyle='#c797622c';c.fillRect(19,68,1110,1);
  for(const x of [366,874]){
   c.fillStyle=edge;c.fillRect(x,12,1,52);
   c.save();c.translate(x,38);c.rotate(Math.PI/4);c.fillRect(-3,-3,6,6);c.restore();
  }
 }
// Everybody on this PC stays on the list with their true place. Bots make room, but never the leader.
function rows(ranked,mine){
 const people=ranked.filter(mine),size=people.length>2?4:3,list=ranked.slice(0,size);
 if(people.length>3&&!mine(ranked[0]))return [ranked[0],...people];
 for(const p of people)if(!list.includes(p)){
  let i=list.length-1;while(i>=0&&mine(list[i]))i--;
  if(i<0)list.push(p);else list.splice(i,1,p);
 }
 return list.sort((a,b)=>ranked.indexOf(a)-ranked.indexOf(b));
}
// Two or more people on one side still want to know who is carrying whom.
const couchLine=people=>people.length>1?people.slice().sort((a,b)=>a.human-b.human).map(p=>'P'+p.human+' '+p.score).join('  ·  '):'';
// Scores and words change about once a second. Paint the board when they do, and in
// between lay the finished picture down, pixel for pixel, in place of some eighty strokes.
const boards={};
function board(c,name,jobs,plate){
 const put=c=>{plate(c);for(const [write,...a] of jobs)write(c,...a);};
 const at=typeof document==='undefined'||!c.getTransform?null:c.getTransform();
 if(!at||at.b||at.c||!(at.a>0))return put(c);
 const x=Math.floor(at.e),y=Math.floor(at.f),w=Math.ceil(1152*at.a)+2,h=Math.ceil(80*at.d)+2;
 // A font that turns up late counts as a change too.
 let key=at.a+'|'+(at.e-x)+'|'+(at.f-y)+'|'+document.fonts?.status;
 for(const job of jobs)for(let i=1;i<job.length;i++)key+='|'+job[i];
 let b=boards[name];
 if(!b){b=boards[name]={key:'',image:document.createElement('canvas')};b.image.addEventListener('contextrestored',()=>{b.key='';});}
 if(b.key!==key){
  const p=b.image.getContext('2d');if(b.image.width!==w||b.image.height!==h){b.image.width=w;b.image.height=h;}
  p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,w,h);p.setTransform(at.a,0,0,at.d,at.e-x,at.f-y);put(p);b.key=key;
 }
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(b.image,x,y);c.restore();
}
function words(c,str,x,y,px,tint=paper,align='left',max=300,bold=false){
 c.font=bold?'900 '+px+'px Nunito,sans-serif':px+'px "Lilita One",sans-serif';
 c.fillStyle=tint;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,max);
}
const block=(c,x,y,w,h,tint)=>{c.fillStyle=tint;c.fillRect(x,y,w,h);};
function paint(c,g,api){
 const {mine,raceRank,name}=api;
 const players=g.ents.filter(mine),me=players.length===1?players[0]:null;
 const [message,target]=orders(g,me);
 const team=['flags','teams','heist'].includes(g.mode),lives=['lks','hotpie'].includes(g.mode),race=g.mode==='race';
 const hot=g.mode==='hotpie'&&g.hot?.holder&&!g.hot.holder.dead;
 const time=hot?g.hot.t:g.time;
 const jobs=[];
 function badge(c){
  c.save();c.translate(43,38);c.lineJoin='round';c.lineCap='round';
  const silk=c.createLinearGradient(-19,0,19,0);
  const color=team&&me?(me.team==='red'?red:blue):gold;
  silk.addColorStop(0,'#422025');silk.addColorStop(.45,team&&me?.team==='blue'?'#2c5268':'#8c3926');
  silk.addColorStop(1,'#29131e');
  c.beginPath();c.moveTo(-19,-19);c.lineTo(0,-22);c.lineTo(19,-19);c.lineTo(18,2);
  c.quadraticCurveTo(17,15,0,23);c.quadraticCurveTo(-17,15,-18,2);c.closePath();
  c.fillStyle=silk;c.fill();c.strokeStyle=color;c.lineWidth=1.7;c.stroke();
  c.lineWidth=2.1;
  const line=(...xy)=>{c.beginPath();c.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.stroke()};
  const sword=angle=>{c.save();c.rotate(angle);line(0,12,0,5);line(-5,5,5,5);line(-2,4,-2,-8,0,-13,2,-8,2,4);c.restore()};
  switch(g.mode){
   case 'flags': case 'race':
    line(-7,11,-7,-12,10,-10,6,-5,10,0,-7,-2);if(race)line(0,-11,0,-1);break;
   case 'heist': case 'hotpie': case 'kotp':
    line(-11,2,-7,8,7,8,11,2,-11,2);line(-9,1,-5,-3,4,-3,9,1);
    if(hot){line(0,-6,4,-10,3,-13);line(-5,-6,-6,-9)}
    if(g.mode==='kotp')line(-6,-7,-8,-12,-3,-9,0,-13,3,-9,8,-12,6,-7);break;
   case 'teams':sword(.68);sword(-.68);break;
   case 'lks':line(-10,-6,0,-11,10,-6,10,0,0,3,-10,0,-10,-6);line(-9,4,0,10,9,4);break;
   default:sword(.66);
  }
  c.restore();
 }
 const text=(...a)=>jobs.push([words,...a]),box=(...a)=>jobs.push([block,...a]);
 text(name,76,25,25,gold,'left',275);
 text(message,76,51,18,paper,'left',277,true);
 const urgent=hot?time<=3:time<=15;
 text(hot?seconds(time)+'s':clock(time),612,27,34,urgent?red:paper,'center',135);
 const chaos=Math.max(0,Math.min(1,g.chaos||0));
 // The named tier is announced as it changes. Leave the permanent
 // meter below the score, with a single label for its purpose.
 text('CHAOS',399,57,18,gold,'left',65,true);
 for(let j=0;j<3;j++){
  const left=472+123*j;
  box(left,54,117,7,'#67402f');box(left+1,55,115,5,'#26161c');
 }
 if(team){
  for(const side of ['red','blue']){
   const left=side==='red',tint=left?red:blue;
   const score=g.ents.reduce((n,p)=>p.team===side?n+p.score:n,0);
   text(left?'RED  '+score:score+'  BLUE',left?455:763,28,27,tint,'center',130);
  }
  if(g.mode==='flags'&&g.flags){
   g.flags.forEach((flag,i)=>text(flag.name+(flag.contested?' !':''),921+i*87,25,22,flag.own==='red'?red:flag.own==='blue'?blue:paper,'center',68));
   text(me?me.team.toUpperCase()+' TEAM   /   FLAGS':couchLine(players)||'FLAG CONTROL',1009,53,18,me?(me.team==='red'?red:blue):gold,'center',232,true);
  }else{
   text(g.map.name,1009,25,21,paper,'center',240);
   text(me?me.team.toUpperCase()+' TEAM':couchLine(players)||'TEAM MATCH',1009,52,18,me?.team==='red'?red:me?.team==='blue'?blue:gold,'center',238,true);
  }
 }else{
  text(hot?'FUSE':lives?'SURVIVAL':race?'RACE':'TIME',455,27,18,hot?red:gold,'center',135,true);
  text(lives?g.ents.filter(p=>!p.chick).length+' LEFT':race?'4 LAPS':g.mode==='kotp'?'FIRST TO 60':'KNOCKOUTS',763,27,18,gold,'center',143,true);
  const ranked=g.ents.slice().sort(race?raceRank:lives?(a,b)=>Number(a.chick)-Number(b.chick)||b.lives-a.lives||(g.mode==='hotpie'&&a.chick?(b.outAt||0)-(a.outAt||0):0)||b.score-a.score:(a,b)=>b.score-a.score||(a.deaths||0)-(b.deaths||0));
  // Four on one sofa and a bot in front: the leader has the top row and the four share two more.
  const top=rows(ranked,mine),pairs=top.length>4,step=top.length>3&&!pairs?16:21,px=top.length>3&&!pairs?15:18,high=step-2;
  top.forEach((p,i)=>{
   const y=(top.length>3&&!pairs?15:18)+(pairs?Math.ceil(i/2):i)*step,tint=mine(p)?gold:paper;
   if(pairs&&i){
    const x=i%2?884:1011;
    box(x,y-high/2+.5,123,high,'#e8a04026');box(x,y-high/2+.5,3,high,gold);
    text((ranked.indexOf(p)+1)+'. P'+p.human,x+10,y,px,tint,'left',52,true);
    text(lives?(p.chick?'OUT':p.lives+(p.lives===1?' life':' lives')):race?(p.finished?'Done':'Lap '+Math.min(4,p.laps+1)):String(p.score),x+117,y,px,tint,'right',50);
    return;
   }
   if(mine(p)){
    box(884,y-high/2+.5,250,high,'#e8a04026');box(884,y-high/2+.5,3,high,gold);
   }
   const label=mine(p)?(me?'YOU':'P'+p.human)+(p.name==='You'||p.name==='Player '+p.human?'':'   '+p.name):p.name;
   text((ranked.indexOf(p)+1)+'. '+label,894,y,px,tint,'left',166,true);
   text(lives?(p.chick?'OUT':p.lives+(p.lives===1?' life':' lives')):race?(p.finished?'Done':'Lap '+Math.min(4,p.laps+1)):String(p.score),1128,y,px,tint,'right',64);
  });
 }
 c.save();
 // What the badge shows is a choice of three things. The meter creeps all the time, so it stays live.
 board(c,'match',[[()=>{},g.mode,team&&me?.team,!!hot],...jobs],c=>{band(c);badge(c);});
 for(let j=0;j<3;j++)block(c,473+123*j,55,115*Math.max(0,Math.min(1,chaos*3-j)),5,['#efbd68','#ee8653','#eb4857'][j]);
 c.restore();return target;
}
const api={orders,paint,rows,couchLine,clock,band,board,words,block};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.CKMatchRibbon=api;
})(globalThis);
