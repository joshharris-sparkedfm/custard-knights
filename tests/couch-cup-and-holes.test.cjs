'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../game/cup.js');
const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replaceAll('\r','');
test('Hot Pie places the knight who lasted longest first, whatever their knockouts',()=>{
 const s=C.create('sofa',[1,2].map(i=>({key:'local:'+i,name:'P'+i,seat:i})));
 s.round=2;s.history=[0,1].map(i=>({id:'r'+i,mode:C.rounds[i].mode,map:C.rounds[i].maps[0],points:[],awards:[]}));
 a.ok(C.finish(s,'r2',[{key:'local:1',chick:true,lives:0,score:6,out:2.1},{key:'local:2',chick:true,lives:0,score:2,out:22.1}]));
 a.deepEqual(s.history[2].points.map(p=>p.key),['local:2','local:1']);
});
test('Change setup returns a couch party to the party screen and leaves other routes alone',()=>{
 const from=page.indexOf("$('setupBtn').onclick="),code=page.slice(from,page.indexOf('/* ---------- settings',from));
 const go=o=>{const calls=[],els={},c={NET:{role:null},G:{},SEATS:null,ADVENTURE:null,paused:true,$:id=>els[id]||(els[id]={}),
  toMenu:()=>calls.push('menu'),openParty:w=>calls.push(w?'horde party':'party'),showScreen:s=>calls.push(s),cancelCup(){},newGame(){},showTouch(){},menuMusic(){},buildSetup(){},...o};
  vm.createContext(c);vm.runInContext(code,c);els.setupBtn.onclick();return calls;};
 a.deepEqual(go({SEATS:[{dev:'kb1'},{dev:'kb2'},null,null]}),['menu','party']);
 a.deepEqual(go({SEATS:[{dev:'kb1'},null,null,null]}),['setup'],'a solo match with one seat still held');
 a.deepEqual(go({}),['setup']);a.deepEqual(go({G:{horde:{}},SEATS:[{dev:'kb1'}]}),['menu','horde party']);
 a.deepEqual(go({NET:{role:'host'},SEATS:[{dev:'kb1'}]}),['setup']);a.deepEqual(go({NET:{role:'client'}}),[]);
});
test('a pit warning jumps ahead of tips that are already waiting',()=>{
 const c={G:{tips:['Bow'],tipT:2,tipGap:6},NET:{role:null},TAUGHT:new Set(),taught:k=>c.TAUGHT.add(k)};vm.createContext(c);
 vm.runInContext(page.split('\n').find(l=>l.startsWith('function tip(')),c);
 c.tip('ice','Ice');c.tip('pit','Hole',true);c.tip('pit','Hole',true);
 a.deepEqual([...c.G.tips],['Hole','Bow','Ice']);a.equal(c.G.tipT+c.G.tipGap,0);
});
test('on a phone the knight you play is never under a thumb, and other screens keep the old view',()=>{
 const at=page.indexOf('function updateCamera(){'),code='function leanView(){}'+page.slice(at,page.indexOf('\n}\n',at)+3);
 const W=1280,H=800,see=(input,stW,stH,x,y)=>{
  const me={x,y,dead:false},fitS=Math.min(stW/W,stH/H);
  const c={W,H,stW,stH,fitS,fitX:0,fitY:0,scale:fitS,offX:0,offY:0,CAM_S:.8,INPUT:input,cam:{},practice:null,ADVENTURE:null,NET:{role:null},SET:{shake:true},isMine:()=>true,
   clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),G:{ents:[me],mode:'ffa',clock:9,roundId:'r'}};
  vm.createContext(c);vm.runInContext(code,c);for(let i=0;i<240;i++){c.G.clock+=1/60;vm.runInContext('updateCamera()',c)}
  return {x:c.offX+c.scale*x,y:c.offY+c.scale*(y-24),offX:c.offX,offY:c.offY};};
 // Button centres and radii from game/thumb-pad.css, at an 844 by 390 phone.
 const buttons=[['swing',844-61,390-67,47],['dash',844-152,390-46,34],['block',844-137,390-125,33],['shout',844-53,390-150,31],['stick knob',96,390-90,29]];
 for(let x=60;x<=1240;x+=59)for(let y=130;y<=720;y+=59){
  const p=see('touch',844,390,x,y);assertInside(p,844,390);
  for(const [name,bx,by,r] of buttons)a.ok(Math.hypot(p.x-bx,p.y-by)>r+4,name+' covers a knight at '+x+','+y);
 }
 for(const [x,y] of [[60,720],[1240,720]]){const p=see('kbm',844,390,x,y);a.ok(p.offY>=390-.8*H-1e-6&&p.offX>=844-.8*W-1e-6);}
 function assertInside(p,w,h){a.ok(p.x>0&&p.x<w&&p.y>0&&p.y<h)}
});
