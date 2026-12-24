const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const battle=require('../game/mass-battle.js');
test('the host can bind any two distinct factions, with a stable legacy default',()=>{
 const ids=['custardia','rice','angel'];
 for(const a of ids)for(const b of ids){
  const [first,second]=battle.matchup(a,b);
  assert.equal(first,a);assert.notEqual(first,second);
  if(a!==b)assert.equal(second,b);
 }
 for(const bad of [false,undefined,{},'__proto__','constructor','unknown']){
  assert.deepEqual(battle.matchup(bad,bad),['custardia','rice']);
 }
});
test('the same combat simulation backs all six casual matchups',()=>{
 for(const house of Object.keys(battle.houses))for(const rival of Object.keys(battle.houses)){
  if(house===rival)continue;
  const state=battle.create({mode:'brawl',teamSize:4,seed:12});
  const local=battle.join(state,{id:'me',name:'test'});
  const other=battle.join(state,{id:'them',name:'other'});
  const pair=battle.matchup(house,rival);
  assert.equal(pair[local.team==='custardia'?0:1],house);
  assert.equal(pair[other.team==='custardia'?0:1],rival);
 }
});
test('the arrow tail meets the linen nock and string ends reach both horn tips',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/armour-kit.js'),'utf8'),context);
 const points=key=>{
  const bytes=Buffer.from(context.window.CKArmourKit.parts[key][0],'base64');
  return Array.from({length:bytes.length/12},(_,i)=>[0,2,4].map(j=>bytes.readInt16LE(12*i+j)/4096));
 };
 const rail=points('held_crossbow'),wire=points('bow_bridle'),bolt=points('bow_quarrel');
 const nearRail=(list,x,z)=>Math.min(...list.map(([a,b,c])=>Math.hypot(a-x,b-.12,c-z)));
 for(const side of [-1,1]){
  assert.ok(nearRail(wire,side*.823,.238)<.025);
  assert.ok(nearRail(rail,side*.823,.238)<.04);
 }
 assert.ok(nearRail(wire,0,.175)<.02);
 assert.ok(Math.abs(Math.min(...bolt.map(p=>p[2]))-.175)<.01);
 assert.ok(Math.abs(Math.max(...bolt.map(p=>p[2]))-1.438)<.012);
 const cord=points('bow_string'),shaft=points('bow_shaft'),limbs=points('held_bow');
 const nearest=(list,x,z)=>Math.min(...list.map(([a,b,c])=>Math.hypot(a-x,b,c-z)));
 assert.ok(nearest(cord,0,-.215)<.02);
 assert.ok(Math.abs(Math.min(...shaft.map(p=>p[2]))+.215)<.002);
 for(const side of [-1,1]){
  assert.ok(nearest(cord,side*.823,-.186)<.02);
  assert.ok(nearest(limbs,side*.823,-.186)<.04);
 }
});
test('rig export contains weighted mesh geometry, valid indices and attached helmet ornaments',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/armour-kit.js'),'utf8'),context);
 const kit=context.window.CKArmourKit;
 for(const part of ['body','edging','legL','legR','left','right','shield','pantryFrame','pantryDoor','seventhChair','forged','hilt','held_bow','held_crossbow','bow_bridle','bow_quarrel','bow_string','bow_shaft','blade_spoon','blade_goldenWhisk','pony','bird_base','bird_kindling','angel','grains','beads','bran','look','tray','roll0','roll1','roll2','winch','millwheel','crank','counter','plate','coronet']){
  assert.ok(kit.parts[part],part);
 }
 for(const helm of ['great','horned','sallet','barbute','crest','kettle'])for(const style of ['helm','open'])assert.ok(kit.parts[style+'_'+helm]);
 for(const [key,[v,i]] of Object.entries(kit.parts)){
  const bytes=Buffer.from(v,'base64'),indices=Buffer.from(i,'base64');
  assert.ok(bytes.length>0&&bytes.length%12===0,key);assert.ok(indices.length>0&&indices.length%6===0,key);
  for(let j=0;j<bytes.length;j+=12){
   const joint=bytes[j+7];
   const flock={bird_kindling:[10],bird_base:[10,11,12,13,14,17],bird_mother:[10,17,18],
    // A hen on foot has no rider, so her brows, pupils, bill and eyes move on his arm joints.
    bird_face:[1,2,3,4,5],bird_stare:[17],bird_crest:[17],bird_plate:[10],bird_scarf:[10],
    lite_base:[10,11,12,13,14,17],lite_face:[1,2,3,4,5],lite_tail:[18],lite_rtail:[18],lite_comb:[17],lite_crest:[17],lite_helm:[17],lite_plate:[10],
    // The six new Horde hens.
    lite_goggles:[10,17],lite_thief:[17],lite_sack:[10],lite_piper:[10,17],lite_overbaked:[10,17],lite_egg:[10,11,12],lite_egg_freckles:[10],lite_goose:[10,11,12,13,14,17,18],lite_goose_face:[17],
    bird_tail:[18],bird_rtail:[18],bird_helm:[17],bird_comb:[17],bird_custard:[17],sundayRoast:[0,1,2,3,4,5,6,7,10,11,12,13,14,17,18]};
   assert.ok(bytes[j+6]<kit.m.length&&(flock[key]?flock[key].includes(joint):joint<=14),key);
   if(key==='angel'||key==='grains'){
    assert.ok(Math.abs(bytes.readInt16LE(j))<4096&&Math.abs(bytes.readInt16LE(j+2))<1600);
    assert.ok(bytes.readInt16LE(j+4)>1.3*4096);
   }
  }
  for(let j=0;j<indices.length;j+=2)assert.ok(indices.readUInt16LE(j)<bytes.length/12,key);
 }
});

test('lost knight context releases old poses and restoration permits fresh buffers',()=>{
 const listeners={},window={CKArmourKit:{parts:{}}};
 let sized=0;const surface={addEventListener(key,fn){listeners[key]=fn;},get width(){return 1536;},set width(w){assert.equal(w,1536);sized++;}};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../game/armour.js'),'utf8'),{window,document:{createElement:()=>surface}});
 let prevented=false;
 listeners.webglcontextlost({preventDefault(){prevented=true;}});
 assert.ok(prevented);
 assert.equal(window.CKArmour.stats().renderer,'fallback');
 assert.equal(window.CKArmour.prepare([{}],0,false,{}),false);
 assert.equal(sized,0);listeners.webglcontextrestored();
 assert.equal(window.CKArmour.stats().renderer,'cold');
 assert.equal(window.CKArmour.stats().fault,'');
 // Chrome gives back a sheet that shows nothing, so every knight was invisible until the page was reloaded.
 assert.equal(sized,1,'the sheet is sized again');
 assert.match(fs.readFileSync(path.resolve(__dirname,'../game/gilded.js'),'utf8'),/'webglcontextrestored',\(\)=>\{[\s\S]{0,260}gpuCanvas\.width=gpuCanvas\.width;/);
});

test('the last witness directs a different five-second scene after the tray returns',()=>{
 const scenes=require('../game/story-scenes.js');
 const view=(vow,t)=>{
  const calls=[],noop=()=>{},gradient={addColorStop:noop};
  const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>o[k]||noop});
  const frame={width:1000,height:560,getContext:()=>ctx};
  scenes.render(frame,t,{id:'rind',phase:'homecoming',vow,drawKnight:(c,p)=>{calls.push(p);return true;}});
  return calls;
 };
 const previous=globalThis.CKTournamentArt,prior=globalThis.CKArmour;
 try{
  globalThis.CKArmour={};
  globalThis.CKTournamentArt={crossing:{naturalWidth:1600},bakehouse:{naturalWidth:1600},cook:()=>true};
  const bridge=view('bridge',21.5),tray=view('tray',21.5);
  assert.equal(bridge.filter(p=>p.boy&&p.serve===1).length,1);
  assert.equal(tray.filter(p=>p.boy).length,0);
  assert.ok(tray.some(p=>p.role==='recruit'&&p.kneel>.95));
  assert.ok(view('tray',24).some(p=>p.role==='recruit'&&p.kneel===0));
  assert.equal(scenes.captions('rind','homecoming',23,true,'bridge').speaker,'Recruit');
  assert.equal(scenes.captions('rind','homecoming',23,true,'tray').speaker,'Mabel');
 }finally{
  if(previous===undefined)delete globalThis.CKTournamentArt;else globalThis.CKTournamentArt=previous;
  if(prior===undefined)delete globalThis.CKArmour;else globalThis.CKArmour=prior;
 }
});

test('the rivals keep their own servings on every open and closed helm',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/armour-kit.js'),'utf8'),context);
 const kit=context.window.CKArmourKit;
 const surfaces=key=>{
  const bytes=Buffer.from(kit.parts[key][0],'base64'),names=new Set();
  for(let i=6;i<bytes.length;i+=12)names.add(kit.m[bytes[i]]);
  return names;
 };
 for(const shape of ['great','horned','sallet','barbute','crest','kettle']){
  for(const state of ['helm','open']){
   assert.ok(surfaces(state+'_'+shape).has('custard'));
   const plain=surfaces(state+'_plain_'+shape);
   assert.ok(plain.has('steel')&&!plain.has('custard')&&!plain.has('candyred'));
  }
 }
 for(const house of ['angel','rice']){
  const colours=surfaces('dessert_'+house);
  assert.ok(!colours.has('custard')&&colours.has('cream'));
  assert.ok(colours.has(house==='angel'?'plume':'candyred'));
 }
});

test('the Siege Coop ships four independent rolling wheels, a ram and jaw, both wings, flag and bell',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/armour-kit.js'),'utf8'),context);
 const [v,i]=context.window.CKArmourKit.parts.siegeCoop.map(s=>Buffer.from(s,'base64'));
 assert.equal(v.length%12,0);assert.equal(i.length%6,0);
 const joints=new Set();
 for(let k=0;k<i.length;k+=2){
  const index=i.readUInt16LE(k);
  assert.ok(index<v.length/12);
  joints.add(v[index*12+7]);
 }
 assert.deepEqual([...joints].sort((a,b)=>a-b),[0,1,2,3,4,5,7,10,11,12,13]);
});

test('collection cloth hardware and shield fittings share their moving supports',()=>{
 const context={window:{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/armour-kit.js'),'utf8'),context);
 const {m,parts}=context.window.CKArmourKit;
 for(const [name,materials,link] of [['shield',['wood','leather','gold'],5],['cape_peg',['bread','mail','candyred'],0],['cape_butter',['custard','glaze','wood'],0]]){
  const [v,i]=parts[name].map(s=>Buffer.from(s,'base64'));
  assert.ok(i.length>0&&i.length/6<2400,name);
  const seen=new Set();
  for(let j=0;j<v.length;j+=12){
   assert.equal(v[j+7],link,name);
   seen.add(m[v[j+6]]);
   if(!link){
    // Cape meshes inherit the cloth shader joint when loaded.
    assert.ok(v.readInt16LE(j+2)>0&&v.readInt16LE(j+4)>0,name);
   }
  }
  for(const mat of materials)assert.ok(seen.has(mat),name+' lacks '+mat);
 }
});
