'use strict';
// Text size: Large reaches the Horde too: the ribbon, Mabel's words, the dish cards and the plot signs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r',''),page=read('index.html');
const {wide,pen,kitchens,moment}=require('./kitchen-signs.cjs'),BIG=Number(page.match(/const BIG_TEXT=([\d.]+)/)[1]);
const jobs=[],ctx=kitchens({CKPantry:require(path.join(root,'game/pantry-upgrades.js')),Path2D:class{},CKMatchRibbon:{band(){},board(c,name,list){jobs.length=0;jobs.push(...list)},words(){}}}),IDS=[...ctx.CKKitchens.IDS],W=ctx.CKWatch,H=ctx.CKHorde;
ctx.document={createElement:()=>{const ink=pen();return {getContext:()=>ink}}};
for(const f of ['pantry-powers','pantry-art'])vm.runInContext(read('game/'+f+'.js'),ctx);
const PHONE=11/.4675; // The smallest type a phone 844 wide is given, in court pixels.
const FLOORS=[1,.5175,.4675,.44875,.3994,.3949]; // A PC, then phones 932, 844 and 667 wide. The last two are the 667 with its floor drawn in.
test('the ribbon grows as far as each space lets it, and is untouched in Normal',()=>{
 const said=(g,big)=>{W.hud(pen(),g,{big});return jobs.filter(j=>j[0]===ctx.CKMatchRibbon.words).map(([,t,x,y,px,,,most])=>({t,x,y,px,most}))};let grew=0,all=0;
 for(const id of IDS)for(const phase of ['build','cards','attack','night']){
  const g=moment(ctx,id,{wave:phase==='night'?17:2,cards:phase==='cards'}),s=g.horde;if(phase==='attack')s.phase='attack';if(phase==='night')Object.assign(s,{night:true,best:21});
  const small=said(g,1),large=said(g,BIG),was=said(g,undefined);a.deepEqual(small,was);a.equal(small.length,large.length);a.ok(small.length>=6);
  large.forEach((r,i)=>{const n=small[i];a.equal(r.t,n.t);a.ok(r.px>=n.px,r.t+' got smaller');a.ok(r.px===n.px||wide(r.t,r.px)<=r.most+1,r.t+' does not fit');all++;grew+=r.px>=n.px*1.1;});
  const rows=[...new Set(large.map(r=>r.y))].sort((p,q)=>p-q);a.ok(rows[1]-rows[0]>=.5*(large[0].px+19*BIG)-1,'the two lines keep apart');
 }
 a.ok(grew>all*.75,grew+' of '+all+' lines grew');
});
test('the words on a dish card grow, and every dish still fits its card',()=>{
 const card=(id,big,least)=>{const g=moment(ctx,'bakehouse',{wave:2,cards:true}),r={...H.recipes(g.horde)[0],id};return {r,said:ctx.CKPantryArt.card(g.horde,r,2.5,least*big,big).getContext('2d').said}};let grew=0;
 const ids=ctx.CKPantry.LIST.map(d=>d.id);a.ok(ids.length>20);
 for(const scale of FLOORS)for(const id of ids){
  const n=card(id,1,11/scale),l=card(id,BIG,11/scale),body=x=>x.said.filter(t=>t.y>-x.r.h/2+121),foot=Math.max(...body(l).map(t=>t.y+t.size*.5));
  a.ok(foot<=l.r.h/2+1,id+' runs off its card');for(const t of l.said)a.ok(wide(t.text,t.size)<=l.r.w,id+': '+t.text);
  const step=body(l);for(let i=1;i<step.length;i++)a.ok(step[i].y-step[i-1].y>=step[i].size*.98,id+' lines overlap');
  a.ok(body(l)[0].size>=body(n)[0].size-.01,id+' got smaller at '+scale);if(scale<.4)continue;grew+=body(l)[0].size>=body(n)[0].size*1.08;
 }
 a.ok(grew>ids.length*4*.6,grew+' of '+ids.length*4+' cards grew');
});
test('plot signs and Mabel’s words grow too',()=>{
 for(const id of IDS){
  const g=moment(ctx,id),at=big=>{const c=pen(),rows=W.signs(c,g,PHONE*big,undefined,big);return rows.map(r=>r.size)},n=at(1),l=at(BIG);a.ok(n.length&&l.length);a.ok(Math.min(...l)>=Math.min(...n)*1.15,id);
  Object.assign(g.horde,{message:'Hello',show:3});const line=big=>{const c=pen();W.hud(c,g,{big});return c.said.find(t=>t.text==='Hello').size};a.equal(line(BIG),19*BIG);a.equal(line(1),19);
 }
});
test('the page hands the size to all four, and Back has its corner to itself',()=>{
 a.match(page,/const bigText=\(\)=>SET\.text==='large'\?BIG_TEXT:1;/);
 for(const call of [/CKWatch\.paintFloor\([^\n;]*11\/scale\*bigText\(\),bigText\(\)\)/,/CKWatch\.paintOffers\([^\n;]*11\/scale\*bigText\(\)[^\n;]*,bigText\(\)\)/,/CKWatch\.hud\(ctx,G,\{[^\n]*big:bigText\(\)/])a.match(page,call);
 a.match(read('game/kitchen-menu.css'),/#stage:has\(#kitchens:not\(\[hidden\]\)\) #muteBtn\{display:none\}/);
});
