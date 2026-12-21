const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const story=require('../game/story-scenes.js');
const load=()=>fs.readFileSync(path.resolve(__dirname,'../game/tournament-art.js'),'utf8');
test('film pages use the same 4 by 5 grid, including both end frames',()=>{
 class Image{naturalWidth=3200;naturalHeight=2250}
 const env={Image};env.window=env;vm.runInNewContext(load(),env);
 const {theft,supper,halfway,closeup}=env.CKTournamentArt;
 let last;const ctx={drawImage(...args){last=args}};
 for(const film of [theft,supper,halfway,env.CKTournamentArt.return]){
  for(let i=0;i<60;i++){
   assert.ok(closeup(ctx,(i+.1)/60,film));
   assert.deepEqual(last.slice(0,5),[film[Math.floor(i/20)],800*(i%4),450*Math.floor((i%20)/4),800,450]);
   assert.ok(fs.existsSync(path.resolve(__dirname,'..',last[0].src)));
  }
  assert.ok(closeup(ctx,1,film));
  assert.equal(last[0],film[2]);
  film[1].naturalWidth=0;
  assert.equal(closeup(ctx,0,film),false);
 }
});
test('the short and full openings show the theft and the ending gives the guest a place',()=>{
 const line=(id,phase,t)=>story.captions(id,phase,t).text;
 assert.match(line('banquet','intro',17),/pudding skin/);
 assert.match(line('banquet','disruption',4),/Golden Spoon/);
 assert.match(line('rind','homecoming',25),/thief/);
 assert.match(line('rind','homecoming',28),/under the table/);
});

test('theatre prefers one live close-up and falls back to its own film when unavailable',async()=>{
 const decoded=[],calls=[];
 class Image{
  naturalWidth=3200;naturalHeight=2250;
  async decode(){decoded.push(this.src);}
 }
 const env={Image,CKArmour:{liveRig:()=>true},CKStoryScenes:{insert:(c,id,t)=>{calls.push([id,t]);return true;}}};
 env.window=env;
 vm.runInNewContext(load(),env);
 const a=env.CKTournamentArt;
 let flat=0;
 const ctx={drawImage(){flat++}};
 for(const id of ['theft','halfway','return','supper']){
  const film=a[id];decoded.length=0;
  await a.prepareFilm(film);
  assert.ok(decoded.length>0&&decoded.length<=2);
  assert.equal(decoded.some(url=>/\d\.webp$/.test(url)),false);
  assert.ok(a.closeup(ctx,.2,film));
  assert.deepEqual(calls.at(-1),[id,1]);
  a.closeup(ctx,.1,film,true);
  const first=calls.at(-1);
  a.closeup(ctx,.88,film,true);
  assert.deepEqual(calls.at(-1),first);
 }
 assert.equal(flat,0);
 a.winter.decode=async()=>{throw Error('missing plate');};
 decoded.length=0;
 await a.prepareFilm(a.halfway);
 assert.deepEqual(decoded,['game/halfway0.webp','game/halfway1.webp','game/halfway2.webp']);
 env.CKStoryScenes.insert=()=>false;
 assert.ok(a.closeup(ctx,.5,a.halfway));
 assert.equal(flat,1);
});

test('all four inserted shots can render and seek without drawing their old film pages',()=>{
 const calls=[],record=p=>{calls.push(p);return true;};
 const plate={complete:true,naturalWidth:1600};
 const env={CKTournamentArt:{dais:plate,winter:plate,doorstep:plate,nightShift:plate,supperTable:plate,
   drawKnight:(c,p)=>record(p)},
  CKArmour:{liveRig:()=>true,stage:(c,items)=>record(items[0]),visitor:(c,x,y,h,p)=>record(p),cook:(c,name)=>record(name)}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/story-scenes.js'),'utf8'),env);
 let depth=0;
 const ctx=new Proxy({save(){depth++},restore(){depth--},createRadialGradient:()=>({addColorStop(){}})},
  {get:(o,key)=>o[key]||(()=>{})});
 const at=(shot,t)=>{
  calls.length=0;
  assert.ok(env.CKStoryScenes.insert(ctx,shot,t));
  assert.equal(depth,0);
  return JSON.parse(JSON.stringify(calls));
 };
 for(const name of ['theft','halfway','return','supper']){
  const early=at(name,.1);
  for(let i=0;i<=60;i++)assert.ok(at(name,i/12).length>=2);
  assert.deepEqual(at(name,.1),early);
 }
 const bran=t=>at('halfway',t).find(p=>p.guardName==='Bran');
 assert.equal(bran(2).rolls,1);
 assert.equal(bran(1).rollFrom.weight,1);
 assert.equal(bran(3).rollFrom.weight,0);
 assert.equal(at('return',2).filter(p=>p.load==='bun').length,1);
 assert.equal(at('return',3).filter(p=>p.scenery==='halfBun').length,1);
 env.CKArmour.liveRig=()=>false;
 assert.equal(env.CKStoryScenes.insert(ctx,'theft',0),false);
});
