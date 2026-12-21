const {test}=require('node:test');
const assert=require('node:assert/strict');
const story=require('../game/story-scenes.js');
const spoken=(id,phase)=>story.scenes[id][phase].cues.map(c=>c.text).join(' ');
test('the short route carries the tray clue to the night shift and pays off the damaged Spoon',()=>{
 assert.match(spoken('banquet','disruption'),/pudding skin.*Golden Spoon/i);
 assert.match(spoken('guard','consequence'),/Mabel.*tray.*Rind.*winch/i);
 assert.match(spoken('steve','outro'),/striped shield.*winch/i);
 const ending=spoken('rind','homecoming');
 assert.match(ending,/Golden Spoon.*Bent.*holding it open.*seventh tray.*night shift/i);
});
test('the theatre has no silent gaps or overlapping speakers, including replay and short variants',()=>{
 for(const [id,phases] of Object.entries(story.scenes)) for(const [phase,scene] of Object.entries(phases)){
  let cursor=0;
  for(const cue of scene.cues){
   assert.equal(cursor,cue.start,id+' '+phase);
   assert.ok(cue.end>cue.start);
   assert.equal(story.captions(id,phase,cue.start),cue);
   cursor=cue.end;
  }
  assert.equal(cursor,story.duration(id,phase));
 }
});
