'use strict';
// Two thumbs on a phone: nothing in a Horde kitchen that matters is ever under one, and whoever is under one can still be seen.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {kitchens,moment}=require('./kitchen-signs.cjs'),{pads,sizes,BUTTONS}=require('./phone-pads.cjs');
const root=process.env.CK_SIM_ROOT||path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('\r',''),css=fs.readFileSync(path.join(root,'game/thumb-pad.css'),'utf8').replaceAll('\r','');
const cut=(from,to='\n}\n')=>{const at=page.indexOf(from);return at<0?'':page.slice(at,page.indexOf(to,at)+to.length);};
const ctx=kitchens(),H=ctx.CKHorde,IDS=[...ctx.CKKitchens.IDS],PHONES=[[844,390],[667,375],[932,430]],names=[...BUTTONS,'stick'];
// The page's own view of the floor. The stage is the window less its frame.
function view(id,[w,h],input='touch'){
 const stW=w-32,stH=h-16,fitS=Math.min(stW/1280,stH/800),g=moment(ctx,id);
 const c={G:g,stW,stH,fitS,fitX:(stW-1280*fitS)/2,fitY:(stH-800*fitS)/2,INPUT:input,touchWanted:true,touchSeat:()=>1,CKWatch:ctx.CKWatch};
 vm.createContext(c);vm.runInContext(cut('function thumbsOn(){','}\n')+cut('const THUMB_PADS=',';\n')+cut('let floorAt=',';\n')+cut('function floorFit('),c);
 return {...vm.runInContext('floorFit()',c),fitS,fitX:c.fitX,fitY:c.fitY,stW,stH,c};
}
const under=(v,box)=>pads(v.stW,v.stH).flatMap(([x,y,r],i)=>{const X=Math.max(v.x+v.scale*box[0]-x,0,x-v.x-v.scale*box[2]),Y=Math.max(v.y+v.scale*box[1]-y,0,y-v.y-v.scale*box[3]);return Math.hypot(X,Y)<r?[names[i]]:[]});
test('no gate, board, bell, plot, oven or dish card is under a thumb in any kitchen',()=>{
 let looked=0;
 for(const id of IDS)for(const size of PHONES){
  const v=view(id,size);
  for(const cards of [false,true])for(const hp of [0,.6,1])for(const f of ctx.CKWatch.fixtures(moment(ctx,id,{wave:cards?2:1,cards,hp}))){
   if(f.kind==='cock'||f.kind==='ham')continue;looked++;
   a.deepEqual(under(v,f.box),[],`${f.kind} at ${f.x},${f.y} in ${id} at ${size.join('x')}`);
  }
 }
 a.ok(looked>500,looked+' looked at');
});
test('the floor never shrinks by more than an eighth to do it, and stays on the screen',()=>{
 for(const id of IDS)for(const size of PHONES){
  const v=view(id,size),name=id+' at '+size.join('x');
  a.ok(v.scale>=v.fitS*.87,name+' is '+(v.scale/v.fitS).toFixed(2));if(size[0]>800)a.equal(v.scale,v.fitS,name+' keeps its size');
  a.ok(v.x+v.scale*36>=0&&v.x+v.scale*1244<=v.stW&&v.y+v.scale*60>=0&&v.y+v.scale*774<=v.stH,name+' runs off the edge');
 }
});
test('a mouse, a pad and an upright phone see the kitchen exactly as before',()=>{
 for(const id of IDS)for(const [size,input] of [[[1280,720],'kbm'],[[1280,800],'pad'],[[844,390],'pad'],[[390,844],'touch']]){const v=view(id,size,input);a.deepEqual([v.scale,v.x,v.y],[v.fitS,v.fitX,v.fitY],id+' '+size+' '+input);}
 const v=view('hightea',[844,390]);v.c.G=null;a.equal(vm.runInContext('floorFit().scale',v.c),v.fitS,'and so does everything that is not Horde');
});
test('the places kept clear are the places the rules use',()=>{
 for(const id of IDS){
  const g=moment(ctx,id,{wave:2,cards:true}),s=g.horde,held=ctx.CKWatch.ground(s),at=(kind,x,y)=>held.some(f=>f.kind===kind&&f.x===x&&f.y===y);
  for(const r of H.recipes(s))a.ok(at('card',r.x,r.y),id+' card '+r.x);const l=H.logs(s);a.ok(at('logs',l.x,l.y));
  for(const p of [s.oven,s.bell,...s.sites])a.ok(at(p.kind,p.x,p.y),id+' '+p.kind);
 }
});
test('the page and the stylesheet agree on where the buttons are, and all of them are in reach of a thumb',()=>{
 const c={};vm.createContext(c);vm.runInContext(cut('const THUMB_PADS=',';\n')+cut('const THUMBS=',';\n')+';globalThis.P=THUMB_PADS;globalThis.T=THUMBS',c);
 const W=812,h=374,real=pads(W,h),all=c.P.map(([id,x,y,r])=>[id,x<0?-x:W-x,h-y,r]);
 for(const [i,[id,x,y,r]] of all.entries())for(const [n,v] of [[0,x],[1,y],[2,r]])a.ok(Math.abs(real[i][n]-v)<=.5,id+' is not where the page thinks: '+real[i]+' and '+[x,y,r]);
 const swing=real[0];
 for(const [i,id] of BUTTONS.entries()){
  const [x,y,r]=real[i];a.ok(r*2>=44,id+' is '+r*2+' across');a.ok(x+r<=W-4&&y+r<=h-4,id+' runs off the edge');
  a.ok(x-r>=W-c.T.right&&y-r>=h-c.T.high,id+' is outside the corner the view keeps clear');
  if(i)a.ok(Math.hypot(x-swing[0],y-swing[1])<(id==='bShout'?140:90),id+' is too far to roll to from Swing');
  for(const q of real.slice(0,i))a.ok(Math.hypot(x-q[0],y-q[1])>=r+q[2]+2,id+' touches another button');
 }
 const [x,y,r]=real[4];a.ok(x+r<=c.T.left&&y-r>=h-c.T.low&&x-r>=0&&y+r<=h);
});
// The part of the page that looks for people under the controls, with a pretend page around it.
function cover(ents,horde=null,joy={id:null}){
 const els={touch:{hidden:false}};for(const id of [...BUTTONS,'joy']){const on=new Set();els[id]={on,classList:{toggle:(k,v)=>v?on.add(k):on.delete(k)}}}
 const c={$:id=>els[id],G:{ents,horde},joy,last:1000,scale:.8,offX:-100,offY:-200,stW:812,stH:374,sizeMul:()=>1};vm.createContext(c);
 vm.runInContext(cut('const THUMB_PADS=',';\n')+cut('function seeThrough('),c);
 return {c,look(ms=16){c.last+=ms;vm.runInContext('seeThrough()',c);return [...BUTTONS,'joy'].filter(id=>els[id].on.has('under'));},put(o,x,y){o.x=(x-c.offX)/c.scale;o.y=(y-c.offY)/c.scale;}};
}
test('a control goes see-through while somebody is under it, and comes back when they have gone',()=>{
 const foe={hp:3},v=cover([foe]);v.put(foe,400,200);a.deepEqual(v.look(),[]);
 v.put(foe,758,350);a.ok(v.look().includes('bSwing'));v.put(foe,60,340);a.ok(v.look().includes('joy'));
 v.put(foe,400,200);a.ok(v.look(100).includes('joy'),'not the instant they step out');a.deepEqual(v.look(400),[]);
 foe.dead=true;v.put(foe,758,350);a.deepEqual(v.look(),[],'nobody is there');
});
test('hens and the boss count too, and so does a stick that has followed your thumb',()=>{
 const hen={hp:1},boss={hp:9},v=cover([],{hens:[hen],boss});v.put(hen,718,250);v.put(boss,300,200);a.ok(v.look().includes('bBlock'));hen.hp=0;a.deepEqual(v.look(400),[]);
 v.put(boss,758,360);a.ok(v.look().includes('bSwing'));
 const foe={hp:3},s=cover([foe],null,{id:4,x:260,y:180});s.put(foe,260,200);a.deepEqual(s.look(),['joy']);
});
test('see-through changes how a button looks and nothing else',()=>{
 const rule=css.match(/#touch \.under\{([^}]*)\}/)?.[1];a.match(rule,/^opacity:\.[2-5]\d?$/);
 a.match(page,/swingDial\(\);seeThrough\(\);/);a.match(page,/\(\{scale,x:offX,y:offY\}=floorFit\(\)\);/);
});
