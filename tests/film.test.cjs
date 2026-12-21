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
