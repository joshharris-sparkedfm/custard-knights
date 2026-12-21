// An isolated, single-sample inspection pass. Use the shipped meshes, joint
// transforms, wardrobe selectors and material shaders. Cache five depth layers
// per independent option, then depth-test every cross product on the GPU.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
module.exports=async({OUT,errors,run,save})=>{
 const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
 const sources={};
 for(const file of ['game/armour.js','game/armour-kit.js'])sources[file]=crypto.createHash('sha256').update(read(file)).digest('hex');
 let code=read('game/armour.js');
 function replace(a,b){assert.ok(code.includes(a),a);code=code.replace(a,b)}
 replace('root.CKArmour={','root.auditRig={gl:()=>gl,init:initialise,');
 replace('const limit=detail?4:mountedParty?56:100,edge=detail?720:mountedParty?182:144;', 'const limit=4096,edge=64;');
 replace('let side=edge,columns=detail?2:mountedParty?8:10,rows=detail?2:mountedParty?7:10;', 'const side=64,columns=64,rows=64;');
 replace('surface.width=1536;surface.height=1440;', 'surface.width=64;surface.height=64;');
 replace('surface.height-used','4096-used');
 // The audit uses uniform cells. Disable the game's variable player
 // sizes here only. --armour-budget covers the mixed live layout.
 replace('const party=!detail&&partyCells(actors,options,used,gpuSeat);','const party=null;');
 replace('return packed(arr);',`return packed(e.testGroup==null?arr:arr.filter(key=>{
   const group=/^(helm_|open_|dessert_|plume_|comb$|rice$|grains$|beads$|angel$)/.test(key)?0:
    key.startsWith('emb_')?2:/^(blade_|forged$|hilt$)/.test(key)?3:/^(bird_|rooster_saddle|pony)/.test(key)?4:1;
   return group===e.testGroup;
 }));`);
 // Fix the viewport to the origin for all component and reference draws.
 // Floating point screen coordinates otherwise differ across a 4096px atlas.
 replace('gl.viewport(x,surface.height-size-y,size,size);','gl.viewport(0,0,side,side);');
 replace('gl.scissor(x,surface.height-size-y,size,size);',`gl.bindFramebuffer(gl.FRAMEBUFFER,options.scratch);
   gl.scissor(0,0,side,side);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);`);
 replace('frames.set(e,{x,y,side:size,ride:',`gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,options.dest);
   gl.scissor(x,4096-side-y,side,side);
   gl.blitFramebuffer(0,0,side,side,x,4096-side-y,x+side,4096-y,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   frames.set(e,{x,y,side,ride:`);
 await run(code+';0');
 const grid=await run('CK.cosmeticGrid()');
 assert.deepEqual(['helm','visor','plume','metal','color','cape','blade','emblem'].map(k=>grid[k].length),[8,2,5,3,11,8,7,8]);
 await run('window.matrix=('+read('qa/wardrobe-matrix.body.js')+')();0');
 const rows=[],total=33*80*8*7*8;
 const flush=()=>save('matrix.json',{sources,grid,totalPerView:total,rows,errors});
 const uniforms=process.argv.includes('--uniform-audit');
 // Cross every custom melee loadout with the three pauldrons and four packs.
 // The active bow replaces the sword and is separately covered by --tabards.
 for(const role of uniforms?['vanguard','ranger','engineer','support']:[''])
 for(const mount of uniforms?['','pony']:['', 'pony','steve'])
 for(const skin of mount==='steve'?grid.chick:['hen'])
 for(const victory of mount||uniforms?[false]:[false,true])
 for(const house of ['custardia','rice','angel'])for(const reverse of [false,true]){
  const key=(role?role+'-':'')+[victory?'salute':mount==='steve'?'steve-'+skin:mount||'foot',house,reverse?'rear':'front'].join('-');
  const result=await run('matrix.build('+JSON.stringify({house,mount,reverse,skin,victory,role})+')');
  console.log(key,'direct comparison',result);
  // Compare the colour and coverage at every pixel with direct draws.
  assert.ok(result.diff===0&&result.max===0&&result.references===128,JSON.stringify(result));
  const row={key,...result,checked:0,minimum:Infinity,maximum:0,minLight:255,maxLight:0,missingHead:0,hiddenWeapon:0,cropped:0,invalid:0,examples:[]};
  for(let at=0;at<total;at+=32768){
   const n=Math.min(total-at,32768);
   const stats=await run('matrix.scan('+at+','+n+')');
   row.checked+=stats.checked;
   for(const k of ['minimum','minLight'])row[k]=Math.min(row[k],stats[k]);
   for(const k of ['maximum','maxLight'])row[k]=Math.max(row[k],stats[k]);
   for(const k of ['missingHead','hiddenWeapon','invalid','cropped'])row[k]+=stats[k];
   if(row.examples.length<10)row.examples.push(...stats.examples);
   if(process.argv.includes('--probe'))break;
  }
  rows.push(row);flush();console.log(key,JSON.stringify(row));
  if(process.argv.includes('--probe'))return;
  assert.equal(row.checked,total);assertVisible(row);
 }
 assert.deepEqual(errors,[]);
};
// A complete scan can still hide a blade behind a helmet or crop a plume.
// Keep the offending examples in matrix.json before failing the run.
function assertVisible(row){
 for(const field of ['invalid','missingHead','hiddenWeapon','cropped']){
  assert.equal(row[field],0,row.key+' '+field+' '+row[field]+' '+JSON.stringify(row.examples.slice(0,3)));
 }
}
if(require.main===module){
 const files=process.argv.slice(2);
 assert.ok(files.length,'Pass at least one matrix.json');
 for(const file of files){
  const {sources,totalPerView,rows,errors}=JSON.parse(fs.readFileSync(file,'utf8'));
  for(const [name,hash] of Object.entries(sources)){
   assert.ok(['game/armour.js','game/armour-kit.js'].includes(name));
   assert.equal(hash,crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',name))).digest('hex'),name+' was changed since capture');
  }
  assert.equal(Object.keys(sources).length,2);
  assert.deepEqual(errors,[]);assert.equal(totalPerView,1182720);
  assert.equal(rows.length,rows[0].key.startsWith('vanguard-')?48:54);
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
  for(const row of rows){
   assertVisible(row);assert.equal(row.checked,totalPerView);
   assert.equal(row.references,128);assert.equal(row.diff,0);assert.equal(row.max,0);
  }
  console.log('Visible',file,rows.length*totalPerView,'samples',rows.length*128,'direct matches');
 }
}