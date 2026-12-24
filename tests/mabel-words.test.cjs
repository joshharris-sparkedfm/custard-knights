'use strict';
// What Mabel says in the Horde never sits on top of a dish card, at either text size.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r','');
const {pen,kitchens,moment}=require('./kitchen-signs.cjs'),{pads}=require('./phone-pads.cjs');
const ctx=kitchens({CKMatchRibbon:{band(){},board(){},words(){}}}),IDS=[...ctx.CKKitchens.IDS],W=ctx.CKWatch,H=ctx.CKHorde;
const SIZES=[[844,390],[667,375],[932,430],[1280,720],[1920,1080]],SAY='Mabel has the menu out. Pick a card. One pick feeds everybody.';
// The page's numbers for one screen: the floor, and the ribbon's own units.
function screen(g,[w,h]){
 const stW=w-32,stH=h-16,phone=h<520,fit=Math.min(stW/1280,stH/800),hudS=Math.min(stW/1280,stH/(phone?560:800)),high=phone?stH/hudS:800,hudX=(stW-1280*hudS)/2,hudY=(stH-high*hudS)/2;
 const floor=phone&&W.makeRoom(g.horde,{w:stW,h:stH,pads:pads(stW,stH)})||{scale:fit,x:(stW-1280*fit)/2,y:(stH-800*fit)/2};
 return {stW,stH,phone,hudS,hudX,hudY,floor,view:{k:floor.scale/hudS,y0:(floor.y-hudY)/hudS,high,bars:[]}};
}
function say(g,s,big,message=SAY){
 Object.assign(g.horde,{message,show:3});const c=pen(),boxes=[];c.roundRect=(x,y,w,h)=>boxes.push([x,y,x+w,y+h]);W.hud(c,g,{view:s.view,big});
 const line=c.said.find(r=>r.text===message),box=boxes.find(b=>b[0]<line.x&&b[2]>line.x&&b[1]<line.y&&b[3]>line.y);a.ok(box,'the words have a plate');
 return {px:[s.hudX+s.hudS*box[0],s.hudY+s.hudS*box[1],s.hudX+s.hudS*box[2],s.hudY+s.hudS*box[3]],box};
}
const over=(p,q)=>Math.min(p[2],q[2])-Math.max(p[0],q[0])>0&&Math.min(p[3],q[3])-Math.max(p[1],q[1])>0;
test('the words never cover a dish card or the ribbon on top of one, in any kitchen',()=>{
 let moved=0;
 for(const id of IDS)for(const size of SIZES)for(const big of [1,1.2]){
  const g=moment(ctx,id,{wave:2,cards:true}),s=screen(g,size),{px}=say(g,s,big),{scale:k,x,y}=s.floor,name=[id,size.join('x'),big].join(' ');
  for(const r of H.recipes(g.horde))a.ok(!over(px,[x+k*(r.x-r.w/2),y+k*(r.y-r.h/2-26),x+k*(r.x+r.w/2),y+k*(r.y+r.h/2)]),'on a card: '+name);
  a.ok(px[0]>=0&&px[2]<=s.stW&&px[3]<=s.stH&&px[1]>=s.hudY+s.hudS*75,'off the screen or on the ribbon: '+name);
  if(s.phone)for(const [bx,by,r] of pads(s.stW,s.stH))a.ok(Math.hypot(Math.max(px[0]-bx,0,bx-px[2]),Math.max(px[1]-by,0,by-px[3]))>=r,'under a thumb: '+name);
  moved+=px[1]>s.stH/2;
 }
 a.ok(moved>=12,moved+' had to move');
});
test('they step over a tip at the foot of the floor, and hang under the ribbon again when the cards have gone',()=>{
 for(const id of ['bakehouse','hightea'])for(const big of [1,1.2]){
  const g=moment(ctx,id,{wave:2,cards:true}),s=screen(g,[844,390]);s.view.bars=[[500,560]];const {box}=say(g,s,big);a.ok(box[3]<=495,id+' is on the tip: '+box);a.equal(W.wordsFoot,0,'nobody has to duck at the top');
  g.horde.picks[2]='wood';a.equal(say(g,s,big).box[1],82);a.equal(W.wordsFoot,85+33*big);
 }
 const g=moment(ctx,'shoulder',{wave:2,cards:true});a.equal(say(g,screen(g,[844,390]),1).box[1],82,'the cards are at the foot of the Cold Shoulder, so there the words stay put');
});
test('they never cover a price, whether the plots are bare, broken or whole',()=>{
 for(const id of IDS)for(const size of SIZES)for(const big of [1,1.2])for(const hp of [0,.6,1]){
  const g=moment(ctx,id,{wave:3,cards:true,hp}),s=screen(g,size),{px}=say(g,s,big),{scale:k,x,y}=s.floor;
  for(const r of W.signs(pen(),g,11/k*big,undefined,big))a.ok(!over(px,[x+k*(r.x-r.half),y+k*(r.y-r.h),x+k*(r.x+r.half),y+k*(r.y+r.h)]),`on "${r.text}": ${[id,size.join('x'),big,hp].join(' ')}`);
 }
});
test('the page tells the words where the floor and the tips are',()=>{
 a.match(page,/CKWatch\.hud\(ctx,G,\{[^\n]*view:\{k:scale\/hudS,y0:\(offY-hudY\)\/hudS,high:HUD_H,bars:[^\n]*G\.helpBar/);
 a.equal(page.match(/CKWatch\.wordsFoot/g).length>=5,true,'labels, life bars and shouts all ask where the words are');
});
