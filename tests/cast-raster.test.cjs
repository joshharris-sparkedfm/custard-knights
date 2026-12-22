const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
function boot(){
 const window={},last={},tiles=[],edges=[],events={},clock={now:()=>100},fault={fail:false};
 const context=vm.createContext({window,atob,Date:clock,document:{createElement:()=>({
   addEventListener:(name,fn)=>events[name]=fn,
   getContext:type=>type==='2d'?{
    clearRect(){},
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:({data})=>{
     if(fault.fail)throw Error('simulated surface fault');
     const w=Math.sqrt(data.length/4);
     let partial=0,border=0,visible=0;
     for(let i=3;i<data.length;i+=4)if(data[i]){
      const pixel=i>>2;
      if(data[i]<255)partial++;
      if(pixel<w||pixel>=w*(w-1)||pixel%w===0||pixel%w===w-1)border++;
      visible++;
     }
       edges.push({w,partial,border,visible});last.paint=data.slice();
     tiles.push({ink:data.filter((v,i)=>i%4===3&&v===255).length,hash:crypto.createHash('sha256').update(data).digest('hex')});
    }
   }:null
 })}});
 for(const src of ['armour-kit','cast-raster','armour']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../game/'+src+'.js'),'utf8'),context);
 }
 return {rig:window.CKArmour,last,tiles,edges,events,fault,clock};
}
test('missing WebGL uses live kit geometry and does not carry the previous rider into a prop',()=>{
 const {rig,tiles}=boot();
 const opts={mounted:e=>e.ride||'',winner:()=>false};
 function frame(actor){
  assert.ok(rig.prepare([actor],1,true,opts),rig.stats().cpuFault);
  assert.ok(rig.has(actor));assert.ok(tiles.at(-1).ink>140);return tiles.at(-1).hash;
 }
 const arrow=frame({scenery:'bow_shaft',angle:1.3});
 const e={id:1,face:.32,color:'#efb734',house:'custardia',kit:{helm:'great'},walk:1,vx:0,vy:0};
 const base=frame(e),helm=frame({...e,kit:{helm:'horned'}}),bow=frame({...e,campaignRole:'archer',nock:.8});
 const lifted=frame({...e,campaignRole:'archer',nock:.03});
 assert.equal(new Set([base,helm,bow,lifted,frame({...e,ride:'pony'}),frame({...e,ride:'steve'})]).size,6);
 assert.equal(frame({scenery:'bow_shaft',angle:1.3}),arrow);
 assert.equal(frame(e),base);
 assert.equal(rig.stats().cpuFault,'');assert.equal(rig.stats().draws,0);
});
test('temporary software surface failure is retried, and restoration discards fallback poses',()=>{
 const {rig,events,fault,clock}=boot();
 const e={scenery:'coopFront'},opts={mounted:()=>'',winner:()=>false};
 fault.fail=true;
 assert.equal(rig.prepare([e],1,true,opts),false);
 assert.equal(rig.liveRig(),false);
 fault.fail=false;clock.now=()=>3300;
 assert.ok(rig.liveRig());assert.ok(rig.prepare([e],1,true,opts));assert.ok(rig.has(e));
 events.webglcontextrestored();assert.equal(rig.has(e),false);assert.equal(rig.stats().renderer,'cold');
});
test('water clips submerged soles and reflected light follows the arena',()=>{
 const {rig,tiles}=boot(),actor={id:2,house:'rice',color:'#3cd2c0',face:.6,walk:.4,x:313,y:215};
 const shot=(scene,waterDepth,meleeLight=0)=>{
  assert.ok(rig.prepare([{...actor,waterDepth,meleeLight}],3,false,{scene,world:{width:960,height:540},mounted:()=>'',winner:()=>false}));
  return tiles.at(-1);
 };
 const dry=shot('bog',0),wet=shot('bog',1);
 assert.ok(wet.ink<dry.ink&&wet.ink>.5*dry.ink);
 assert.equal(new Set([dry.hash,wet.hash,shot('bog',1,.8).hash,shot('dungeon',0).hash]).size,4);
 assert.deepEqual(shot('bog',0),dry);
});
test('reused crowd poses never hide a player or a new splash',()=>{
 const {rig,tiles}=boot(),opts={scene:'bog',world:{width:800,height:500},mounted:()=>'',winner:()=>false};
 const crowd=Array.from({length:18},(_,i)=>({id:i,house:'rice',face:1,color:'#57a4db',x:i*41,y:153}));
 assert.ok(rig.prepare(crowd,1,false,opts));
 crowd[1].netId='guest';crowd[3].waterDepth=.93;crowd[5].meleeLight=.67;
 assert.ok(rig.prepare(crowd,1.01,false,opts));
 assert.equal(rig.stats().reuses,6);
 assert.equal(tiles.length,30);
});

test('the stage accepts the thrown spoon and pins the same mesh after impact',()=>{
 const {rig,tiles}=boot(),c={drawImage(){}};
 for(const angle of [1.12,-.26,-.26]){
  assert.equal(rig.stage(c,[{scenery:'lodged',x:342,y:407,scale:53,angle}]),true);
  assert.ok(tiles.at(-1).ink>90);
 }
 assert.notEqual(tiles[0].hash,tiles[1].hash);
 assert.equal(tiles[1].hash,tiles[2].hash);
});

test('software close-ups shade the rim without spreading coverage or enlarging the crowd atlas',()=>{
 const {rig,tiles,edges}=boot();
 const draw=(h,t)=>rig.visitor({drawImage(){}},240,420,h,{load:'spoon',turn:-.32,t,reach:.35});
 assert.ok(draw(381,2.4));assert.ok(draw(120,1.9));assert.ok(draw(381,2.4));
 assert.deepEqual(edges.map(e=>e.w),[512,336,512]);
 assert.equal(tiles[0].hash,tiles[2].hash);
 assert.ok(edges[0].partial>200&&edges[0].partial<edges[0].visible*.15);
 assert.equal(edges[0].border,0);
 const opts={mounted:()=>'',winner:()=>false};
 const actors=Array.from({length:18},(_,i)=>({id:i,house:'rice',face:1,color:'#57a4db',x:i*41,y:153}));
 assert.ok(rig.prepare(actors,1,false,opts));
 assert.ok(edges.slice(3).every(e=>e.w===100&&e.partial===0));
});

test('small fights keep four full detail seats across boss, portrait and army transitions',()=>{
 const {rig,tiles}=boot(),opts={scene:'bog',world:{width:1280,height:720},mounted:e=>e.ride||'',winner:()=>false};
 const actors=Array.from({length:18},(_,i)=>({id:i,human:i<4?i+1:0,face:.2*i,color:'#57a4db',
  house:['rice','custardia','angel'][i%3],x:i*41,y:153,ride:i===1?'pony':'',waterDepth:i===3?.7:0}));
 function check(list,detail,w,h){
  const start=tiles.length,boxes=[];
  assert.ok(rig.prepare(list,2,detail,opts),rig.stats().cpuFault);
  for(const e of list){
   assert.ok(rig.draw({drawImage(sheet,x,y,s,t){
    assert.deepEqual([sheet.width,sheet.height],[w,h]);
    assert.equal(s,t);assert.equal(s,detail?512:e.broodBoss?256:e.human?176:100);
    assert.ok(x>=0&&y>=0&&x+s<=w&&y+t<=h);
    for(const box of boxes)assert.ok(x+s<=box.x||box.x+box.s<=x||y+t<=box.y||box.y+box.s<=y);
    boxes.push({x,y,s});
   }},e,22,false));
  }
  assert.equal(boxes.length,list.length);
  return tiles.slice(start,start+4);
 }
 const small=actors.slice(0,17);
 const first=check(small,false,1000,384);
 assert.deepEqual(check(actors,false,1536,1440),first);
 check([actors[1]],true,1536,1440);
 assert.deepEqual(check([...actors.slice(0,4),{id:22,broodBoss:true,face:1,color:'#fdaa31'}],false,1536,1440),first);
 assert.deepEqual(check(small,false,1000,384),first);
});

test('a broken shield drops then settles without a stale crowd pose',()=>{
 const {rig,tiles}=boot(),crew=Array.from({length:22},(_,i)=>({id:i,face:.31,color:'#de9552',x:i*36,y:247,house:'custardia'}));
 const opts={mounted:()=>'',winner:()=>false,world:{width:900,height:520},scene:'ctf'};
 const p=crew[0];
 function shot(lock,t){
  p.guardLock=lock;
  const k=tiles.length;
  assert.ok(rig.prepare(crew,t,false,opts));
  assert.ok(tiles.length>k);
  return tiles[k].hash;
 }
 const raised=shot(0,1),recoil=shot(.8,1.01),low=shot(.47,1.02),release=shot(.13,1.03);
 assert.equal(new Set([raised,recoil,low,release]).size,4);
 assert.equal(shot(0,1),raised);
});
test('reduced movement fixes each shield spark shape as it fades',()=>{
 const {rig}=boot();
 function trace(kind,t,still){
  const points=[],c={save(){},restore(){},translate(){},beginPath(){},moveTo(){},lineTo(x,y){points.push([x,y,this.strokeStyle]);},stroke(){}};
  rig.shieldSparks(c,kind,0,0,t,51,still);
  return {points,alpha:c.globalAlpha};
 }
 for(const kind of ['block','parry','guardBreak']){
  const start=trace(kind,0,true),end=trace(kind,.21,true);
  assert.deepEqual(start.points,end.points);assert.ok(end.alpha<start.alpha);
  assert.notDeepEqual(trace(kind,.02,false).points,trace(kind,.07,false).points);
 }
 for(const [kind,sign] of [['parry',-1],['guardBreak',1]]){
  const sum=trace(kind,.08,false).points.reduce((n,p)=>n+p[1],0);
  assert.ok(sum*sign>0);
 }
});

test('a parried blade changes the steel alone, fades and leaves no stale software tint',()=>{
 const {rig,tiles}=boot(),actor={id:2,house:'rice',color:'#3cd2c0',face:.6,walk:.4,x:313,y:215};
 function draw(riposte){
  actor.riposte=riposte;
  assert.ok(rig.prepare([actor],3,false,{scene:'bog',world:{width:960,height:540},mounted:()=>'',winner:()=>false}));
  return tiles.at(-1);
 }
 const clean=draw(0),armed=draw(1.5),ending=draw(.06);
 assert.equal(clean.ink,armed.ink);assert.equal(new Set([clean.hash,armed.hash,ending.hash]).size,3);
 assert.deepEqual(draw(0),clean);
});
// The plume and the whipped pudding are the same stuff, so only the plume may turn.
test('a tuft colours the plume alone, in both renderers, and the ledger gives every rival theirs',()=>{
 const {rig,last}=boot(),opts={mounted:()=>'',winner:()=>false};
 const paint=(house,color,tuft)=>{assert.ok(rig.prepare([{id:1,hero:1,house,color,tuft,kit:{helm:'horned',plume:'flame',metal:'dark'},face:1.4,x:0,y:0}],0,true,opts));return last.paint};
 const mean=(px,at)=>[0,1,2].map(c=>at.reduce((n,i)=>n+px[i+c],0)/at.length),every=px=>{const at=[];for(let i=0;i<px.length;i+=4)if(px[i+3]===255)at.push(i);return at};
 for(const [house,own] of [['angel','#ff76a9'],['rice','#85d3ff'],['custardia','#2b2530']]){
  const usual=paint(house,'#2b2530'),black=paint(house,'#2b2530','#16101a'),green=paint(house,'#2b2530','#9BE564');
  assert.deepEqual(paint(house,'#2b2530',own),usual,house+' in a match is as it always was');
  const turned=every(green).filter(i=>usual[i]!==green[i]||usual[i+1]!==green[i+1]||usual[i+2]!==green[i+2]),w=Math.sqrt(usual.length/4),low=Math.max(...turned.map(i=>(i>>2)/w|0)),all=every(usual).map(i=>(i>>2)/w|0),top=Math.min(...all),foot=Math.max(...all);
  assert.ok(turned.length>150,house+' has a plume to see: '+turned.length);assert.ok(low<top+(foot-top)*.4,house+' and nothing below the crown moved, '+low);
  const [r,g,b]=mean(green,turned),dark=mean(black,turned);assert.ok(g>r&&g>b,house+' plume is green '+[r,g,b]);assert.ok(Math.max(...dark)<110,house+' plume is nearly black '+dark);
  if(house==='angel'){const pink=px=>every(px).filter(i=>px[i]>150&&px[i]>px[i+1]*1.35&&px[i+2]>px[i+1]).length;assert.ok(pink(black)>pink(usual)*.3,'and the pudding under it stays pink: '+pink(black)+' of '+pink(usual));}
 }
 const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8').replaceAll('\r',''),gl=read('game/armour.js'),page=read('index.html');
 assert.match(gl,/uniform vec3 tuft;/);assert.match(gl,/m==8\?\(link==9\?tuft:plumage\)/);assert.match(gl,/'plumage','tuft',/);assert.match(gl,/rgb\(locations\.tuft,e\.tuft\|\|plumage\)/);
 const from=page.indexOf('const COURT={'),cast=[],scope={window:{devicePixelRatio:1},NAMES:['Baron Von Bap','Lady Bug'],mkKnight:o=>o,stageCast:list=>cast.push(...list),liveCast:()=>true,ctx:null,drawKnight(){},document:{createElement:()=>({setAttribute(){},getContext:()=>({fillRect(){},setTransform(){},createRadialGradient:()=>({addColorStop(){}})})})}};
 vm.createContext(scope);vm.runInContext(page.slice(from,page.indexOf('\nfunction openLedger('))+';this.COURT=COURT',scope);scope.rivalFace(Object.keys(scope.COURT));
 assert.equal(cast.length,12);Object.values(scope.COURT).forEach((c,i)=>assert.equal(cast[i].tuft,c[5]));assert.ok(new Set(cast.map(k=>k.tuft)).size>=9,'and they are not all alike');
 // The drawn knights, for a browser with neither renderer, wear it too.
 const cols=new Function('G','shade',page.match(/function plumeCols\(e\)\{.*\}/)[0]+'return plumeCols')({},c=>c);assert.equal(cols({color:'#fff',tuft:'#16101a'})[0],'#16101a');assert.equal(cols({color:'#fff'})[0],'#fff');
});
