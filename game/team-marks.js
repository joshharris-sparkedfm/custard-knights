/* Whose side is that knight on? The feathers, the cape and a mark on the floor
   all say so. The marks are the ones already woven into the rugs under the
   flags: a chevron for red, two bars for blue. Puddings and faces stay yours. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.CKTeamMarks=api;})(typeof window==='undefined'?globalThis:window,root=>{
'use strict';
const marks={
 red:{cape:'chevron',cloth:'#b3263c'},
 blue:{cape:'stripes',cloth:'#1f5c9c'}
};
const INK='#1b1022',CREAM='#fff3d6';

// The live knights take their feather colour from the pudding, so a rice knight
// had big blue feathers on either side. The same feathers, dyed with the cloth
// colour instead, are added to the set of parts that a knight can wear.
const PLUME=8,CLOTH=0,dyed=new Set();
function dye(kit=root.CKArmourKit){
 for(const key of Object.keys(kit?.parts||{})){
  const name=/^plume_(?!team_)(.+)/.exec(key)?.[1];if(!name)continue;
  const [points,...rest]=kit.parts[key],v=Uint8Array.from(atob(points),x=>x.charCodeAt(0));
  for(let i=6;i<v.length;i+=12)if(v[i]===PLUME)v[i]=CLOTH;
  let s='';for(const b of v)s+=String.fromCharCode(b);
  kit.parts['plume_team_'+name]=[btoa(s),...rest];dyed.add(name);
 }
}
const spare=new WeakMap();
function teamKit(kit){
 const name=kit.plume||'feather';if(!dyed.has(name))return kit;
 let k=spare.get(kit);if(!k||k.plume!=='team_'+name){k={...kit,plume:'team_'+name};spare.set(kit,k);}
 return k;
}
// Only while the picture is made. The saved, sent and shown outfit is untouched.
function wear(actors,paint){
 const own=[];
 for(const e of actors)if(marks[e.team]&&e.kit&&!e.factionSpriteCache){own.push(e,e.kit);e.kit=teamKit(e.kit);}
 try{return paint();}finally{for(let i=0;i<own.length;i+=2)own[i].kit=own[i+1];}
}
function dress(ents){
 for(const e of ents)if(marks[e.team]){e.ownCape??=e.cape;e.cape=marks[e.team].cape;}
}
// A little mat at the toes. Red points like a pennant, blue is square, so the
// outline alone is enough when the knight is tiny or the colours look alike.
function floor(c,team,x,y,s){
 const m=marks[team];if(!m)return false;
 const plate=()=>{c.beginPath();
  if(team==='red'){c.moveTo(0,-.78);c.lineTo(1,-.12);c.lineTo(.8,.62);c.lineTo(-.8,.62);c.lineTo(-1,-.12);}
  else{c.moveTo(-.92,-.6);c.lineTo(.92,-.6);c.lineTo(.92,.62);c.lineTo(-.92,.62);}
  c.closePath();};
 c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='butt';
 plate();c.strokeStyle=INK;c.lineWidth=.5;c.stroke();
 c.strokeStyle=CREAM;c.lineWidth=.26;c.stroke();c.fillStyle=m.cloth;c.fill();
 c.strokeStyle=CREAM;c.beginPath();
 if(team==='red'){c.lineWidth=.3;c.lineJoin='miter';c.moveTo(-.58,.3);c.lineTo(0,-.2);c.lineTo(.58,.3);}
 else{c.lineWidth=.32;for(const k of [-.32,.32]){c.moveTo(k,-.38);c.lineTo(k,.4);}}
 c.stroke();c.restore();return true;
}
dye();
return Object.freeze({marks,dye,teamKit,wear,dress,floor});
});
