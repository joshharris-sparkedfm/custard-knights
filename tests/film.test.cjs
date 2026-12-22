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
 class Image extends EventTarget{
  complete=true;naturalHeight=2250;
  get naturalWidth(){decoded.push(this.src);return this.broken?0:3200;}
  decode(){throw Error('decode can hang in offscreen Electron');}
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
 a.winter.broken=true;
 decoded.length=0;
 await a.prepareFilm(a.halfway);
 assert.deepEqual(decoded.slice(1),['game/halfway0.webp','game/halfway1.webp','game/halfway2.webp']);
 env.CKStoryScenes.insert=()=>false;
 assert.ok(a.closeup(ctx,.5,a.halfway));
 assert.equal(flat,1);
});

test('an old film is only downloaded when its scene cannot be played live',async()=>{
 const asked=[];let live=true;
 class Image extends EventTarget{complete=true;naturalWidth=3200;naturalHeight=2250;set src(v){this.from=v;if(/\d\.webp$/.test(v))asked.push(v)}get src(){return this.from}}
 const env={Image,CKArmour:{liveRig:()=>live},CKStoryScenes:{insert:()=>live}};env.window=env;vm.runInNewContext(load(),env);
 const a=env.CKTournamentArt,ctx={drawImage(){}},films=['theft','halfway','return','supper'];
 for(const id of films){await a.prepareFilm(a[id]);assert.ok(a.closeup(ctx,.5,a[id]));}
 assert.deepEqual(asked,[],'nothing fetched while the live scenes play');
 live=false;assert.ok(a.closeup(ctx,.5,a.theft));assert.deepEqual(asked.splice(0),[0,1,2].map(i=>`game/theft${i}.webp`),'only the one on show');
 await a.prepareFilm(a.supper);assert.equal(asked.splice(0).length,3);
 a.closeup(ctx,.6,a.theft);await a.prepareFilm(a.supper);assert.deepEqual(asked,[],'and only once');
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

test('the player can open a completed film with a stalled decoder and observe late load failures',async()=>{
 class Image extends EventTarget{
  complete=false;naturalWidth=0;naturalHeight=0;
  decode(){return new Promise(()=>{});}
 }
 const env={Image};env.window=env;vm.runInNewContext(load(),env);
 const {filmImage}=env.CKTournamentArt,img=new Image();
 const after=filmImage(img);
 Object.assign(img,{complete:true,naturalWidth:1600,naturalHeight:896});
 img.dispatchEvent(new Event('load'));await after;
 await filmImage(img);
 const broken=new Image(),wait=filmImage(broken);
 broken.complete=true;broken.dispatchEvent(new Event('error'));
 await assert.rejects(wait,/unavailable/);await assert.rejects(filmImage(broken),/unavailable/);
});
