const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const C=require('../game/campaign.js'),S=require('../game/story-scenes.js');
const window={};
for(const file of ['game/cinema.js','audio/soundtrack.js'])vm.runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),{window});
const {storyMusic}=window.CKCinema;

test('Mabel and every dedication preserve the reveal, guest invitation and reply',()=>{
 for(const vow of [undefined,'spoon','bridge','tray'])for(const shared of [false,true]){
  const line=t=>S.captions('rind','homecoming',t,shared,vow);
  assert.equal(line(3).text.includes('bun'),shared);
  assert.match(line(8.5).text,/Golden Spoon.*Bent/);
  assert.match(line(12).text,/holding it open/);
  assert.match(line(15).text,/daughter/);
  assert.match(line(27).text,/Nobody eats under the table/);
  assert.equal(line(30).speaker,'Guest');
  assert.match(line(34.9).text,/Save me half/);
  assert.equal(line(35),null);
 }
 assert.doesNotMatch(S.scenes.banquet.intro.cues.at(-1).text,/pry|holding it open/);
 assert.match(S.scenes.guard.consequence.cues[1].text,/Rind half/);
});
test('every chapter, replay and checkpoint resolves to an installed music track or an intentional rest',()=>{
 for(const [id,scene] of Object.entries(S.scenes)){
  for(const [phase,b] of Object.entries(scene))for(let i=0;i<b.duration;i+=.1){
   const cue=storyMusic(id,phase,i);
   if(cue===null){assert.equal(phase,'homecoming');assert.ok(i>=8&&i<9.5);}
   else assert.ok(window.CK_SOUNDTRACK[cue],id+' '+phase);
  }
  assert.ok(window.CK_SOUNDTRACK[C.score({node:C.byId[id]})],id);
 }
 assert.deepEqual([0,3,8,9.5,24.49,24.5,34,12,0].map(t=>storyMusic('rind','homecoming',t)),['bakery','half-bun',null,'bakery','bakery','credits','credits','bakery','bakery']);
 assert.equal(C.score({node:C.byId.stirling,phase:2,persuaded:true}),'mills');
 assert.equal(C.score({node:C.byId.bridge,bun:{left:true}}),'half-bun');
 assert.equal(C.score({node:C.byId.steve,eggOpened:0}),'race');
 assert.deepEqual([0,1,2,3].map(phase=>C.score({node:C.byId.rind,phase})),['winch','marshal','half-bun','winch']);
});
