'use strict';
// The prices and names on the floor of a Horde kitchen. This reads them the way a person does: a sign belongs to
// whatever it is nearest to, so it has to be nearest to its own plot, and it must not be printed over another one.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {wide,pen,kitchens,moment}=require('./kitchen-signs.cjs');
const ctx=kitchens(),H=ctx.CKHorde,W=ctx.CKWatch,IDS=[...ctx.CKKitchens.IDS];
const SIZES=[[844,390],[667,375],[932,430],[390,844],[1280,720],[1920,1080]],scale=([w,h])=>Math.min((w-32)/1280,(h-16)/800);
const PLOT=[-37,-33,37,18],HURT={wall:[-50,-60,50,22],trap:[-30,-35,30,22],cannon:[-39,-49,39,22]},NAMES={wall:'Barricade',trap:'Pie trap',cannon:'Custard cannon'};
// Where each thing is, as somebody looking at the screen sees it.
const things=(g,cards)=>{const s=g.horde,out=s.sites.filter(p=>!cards||!H.covered(s,p)).map(p=>({says:t=>t.replace('Fix ','').startsWith(NAMES[p.kind]+' · '),at:p,box:p.hp>0?HURT[p.kind]:PLOT}));
 out.push({says:t=>/^(Swing to start|Start · )/.test(t),at:s.bell,box:[-18,-63,18,3]},{says:t=>/^(Mabel’s oven|Fix Oven · |Oven · )/.test(t),at:s.oven,box:[-66,-93,66,21]});
 const logs=cards&&H.logs(s);if(logs)out.push({says:t=>t==='3 wood instead',at:logs,box:[-37,-19,37,22]});
 return out.map(o=>({...o,box:[o.at.x+o.box[0],o.at.y+o.box[1],o.at.x+o.box[2],o.at.y+o.box[3]]}));};
const written=(g,least,big)=>{const c=pen();W.paintOffers(c,g,least,g.clock,undefined,big);return c.said.map(r=>{const half=wide(r.text,r.size)/2,high=r.size*.5;return {...r,box:[r.x-half,r.y-high,r.x+half,r.y+high]};});};
const gap=(p,q)=>Math.hypot(Math.max(0,p[0]-q[2],q[0]-p[2]),Math.max(0,p[1]-q[3],q[1]-p[3])),mid=(r,b)=>Math.hypot(r.x-(b[0]+b[2])/2,r.y-(b[1]+b[3])/2);
const every=visit=>{for(const id of IDS)for(const size of SIZES)for(const big of [1,1.2])for(const cards of [false,true])for(const hp of [0,.6])for(const at of [[584,360],[640,560],[300,420],[900,300]]){
 const g=moment(ctx,id,{wave:cards?2:1,cards,hp,at}),name=[id,size.join('x'),big>1?'large text':'',cards?'with cards':'',hp?'damaged':'',at].join(' ');
 visit({id,size,big,cards,hp,g,least:11/scale(size)*big,name});
}};
test('a sign is always nearer its own plot than any other, and no two are printed over each other',()=>{
 let read=0;
 every(({g,cards,least,name,size,big})=>{
  // Held upright the letters are wider than the gaps between plots, so there only the middles are compared.
  const plots=things(g,cards),signs=written(g,least,big),taken=new Set(),measures=[p=>r=>mid(r,p.box),...(size[1]>size[0]?[]:[p=>r=>gap(r.box,p.box)])];
  for(const r of signs){
   read++;
   for(const how of measures){
    const near=plots.map(p=>[how(p)(r),p]).sort((x,y)=>x[0]-y[0]);
    a.ok(near[0][1].says(r.text),`"${r.text}" at ${Math.round(r.x)},${Math.round(r.y)} is nearest the wrong thing: ${name}`);
    a.ok(near[1][0]-near[0][0]>3,`"${r.text}" could belong to two things: ${name}`);
   }
   const own=plots.reduce((x,p)=>mid(r,p.box)<mid(r,x.box)?p:x);a.ok(!taken.has(own),'two signs on one plot: '+name);taken.add(own);
   a.ok(gap(r.box,own.box)<(size[1]>size[0]?30:12),`"${r.text}" has drifted ${Math.round(gap(r.box,own.box))} away: ${name}`);
   a.ok(r.box[0]>=40&&r.box[2]<=1240&&r.box[1]>=135&&r.box[3]<=758,`"${r.text}" is off the floor: ${name}`);
  }
  for(const [i,r] of signs.entries())for(const q of signs.slice(0,i))a.ok(r.box[0]>=q.box[2]||r.box[2]<=q.box[0]||r.box[1]>=q.box[3]||r.box[3]<=q.box[1],`"${r.text}" is printed over "${q.text}": ${name}`);
 });
 a.ok(read>2000,read+' signs read');
});
test('no sign is printed on a dish card, a gate board or another plot',()=>{
 every(({g,cards,least,name,size,big})=>{
  if(size[1]>size[0])return; // Held upright the letters are bigger than the plots.
  const s=g.horde,k=ctx.CKKitchens.of(s.kitchen),solid=[...H.recipes(s).map(r=>[r.x-r.w/2,r.y-r.h/2,r.x+r.w/2,r.y+r.h/2]),...k.gates.filter(q=>q.board&&!(q.quiet&&cards)).map(q=>[q.board[0]-79,q.board[1]-28,q.board[0]+79,q.board[1]+28])];
  for(const r of written(g,least,big)){
   for(const b of solid)a.ok(gap(r.box,b)>0,`"${r.text}" is on a card or a board: ${name}`);
   const plots=things(g,cards).filter(p=>gap(r.box,p.box)<1);a.ok(plots.length<2,`"${r.text}" is on somebody else's plot: ${name}`);
  }
 });
});
test('held sideways or on a PC every plot keeps its sign, and it stays put while you walk about',()=>{
 for(const id of IDS)for(const size of SIZES)for(const cards of [false,true])for(const hp of [0,.6]){
  if(size[1]>size[0])continue;
  const g=moment(ctx,id,{wave:cards?2:1,cards,hp}),least=11/scale(size),plots=things(g,cards),spots=()=>written(g,least).map(r=>[r.text,Math.round(r.x),Math.round(r.y)].join(' ')).join('|'),first=spots();
  a.equal(written(g,least).length,plots.length,id+' '+size+' has lost a sign');
  for(let x=80;x<1220;x+=110)for(let y=170;y<730;y+=90){Object.assign(g.ents[0],{x,y});Object.assign(g.ents[1],{x:1280-x,y:900-y});a.equal(spots(),first,id+' '+size+' moved when you stood at '+x+','+y);}
 }
});
test('when they cannot all fit, the plot you are nearest to keeps its sign',()=>{
 let short=0;
 for(const id of IDS)for(const cards of [false,true])for(const hp of [0,.6]){
  const g=moment(ctx,id,{wave:cards?2:1,cards,hp}),least=11/scale([390,844])*1.2,plots=things(g,cards);
  for(const p of plots)if(p.at.kind!=='logs'){
   Object.assign(g.ents[0],{x:p.at.x+5,y:p.at.y+8});const signs=written(g,least);if(signs.length<plots.length)short++;
   a.ok(signs.some(r=>p.says(r.text)&&plots.every(q=>q===p||mid(r,p.box)<mid(r,q.box))),`${id} ${cards} ${hp}: standing on the ${p.at.kind} and its sign is gone`);
  }
 }
 a.ok(short>10,'some had to give way: '+short);
});
test('a sign keeps clear of the first key card, and goes back when the card has gone',()=>{
 const g=moment(ctx,'bakehouse'),least=11/scale([844,390]),low=room=>{const c=pen();W.paintOffers(c,g,least,0,room);return Math.max(...c.said.map(r=>r.y+r.size*.5))};
 a.ok(low([154,740])>670);a.ok(low([154,664])<=679,'the signs go above their plots');a.ok(low([154,740])>670);
 const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 a.match(page,/CKWatch\.paintOffers\(ctx,G,[^;]*,signRoom\(\),bigText\(\)\)/);
});
test('no sign goes under a thumb, and every plot still has one',()=>{
 const {pads}=require('./phone-pads.cjs'),page=fs.readFileSync(path.join(process.env.CK_SIM_ROOT||path.join(__dirname,'..'),'index.html'),'utf8').replaceAll('\r','');
 const from=page.indexOf('function signRoom(){'),cut=page.slice(from,page.indexOf('\n}\n',from)+2),list=page.match(/const THUMB_PADS=[^\n]*/)[0];let near=0;
 for(const id of IDS)for(const [w,h] of [[844,390],[667,375],[932,430]])for(const big of [1,1.2])for(const cards of [false,true])for(const hp of [0,.6]){
  const g=moment(ctx,id,{wave:cards?2:1,cards,hp}),stW=w-32,stH=h-16,f=W.makeRoom(g.horde,{w:stW,h:stH,pads:pads(stW,stH)});
  const room=new Function('G','stW','stH','floorFit','thumbsOn',list+cut+'return signRoom()')({clock:9},stW,stH,()=>f,()=>true),c=pen(),name=[id,w,big,cards,hp].join(' ');
  const signs=W.signs(c,g,11/f.scale*big,room,big);a.equal(signs.length,things(g,cards).length,name+' lost a sign');
  for(const r of signs)for(const [x,y,q] of pads(stW,stH)){
   const X=f.x+f.scale*r.x,Y=f.y+f.scale*r.y,far=Math.hypot(Math.max(Math.abs(X-x)-r.half*f.scale,0),Math.max(Math.abs(Y-y)-r.h*f.scale,0));a.ok(far>=q-.5,`"${r.text}" is under a thumb: ${name}`);near+=far<q+30;
  }
 }
 a.ok(near>0,'some of them come close');
});
