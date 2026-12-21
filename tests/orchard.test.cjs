'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../game/bakery-opening.js'),'utf8');
const community=require('../game/bakery-community.js');
function scene(){
 const calls=[],root={CKBakeryCommunity:{...community,
  scenery(){calls.push('fallback')},gardenTrees(){calls.push('double')}},
  CKChapterArt:{field:()=>true,light(){},target(){},detail:()=>true,framed:()=>true,stillTime:()=>0},
  CKTournamentArt:{cook:()=>true,piece:(c,...args)=>calls.push(args)}};
 vm.runInNewContext(source,root);
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:20})},
  {get:(obj,k)=>obj[k]||(()=>{})});
 const run={prelude:true,node:{id:'banquet'},quietKind:'opening',phase:2,phaseT:.95,elapsed:19,
  mabel:{x:403,y:410,name:'Mabel'},player:{x:440,y:510},steve:{theft:.95,stolen:false}};
 return {root,run,ctx,calls,B:root.CKBakeryOpening};
}
test('baked orchard and community fallback never paint two planters on top of one another',()=>{
 const {root,run,ctx,calls,B}=scene();
 assert.deepEqual(B.gardens.map(b=>[b.c*40,80+b.r*40,b.w*40,b.h*40]),[[600,280,80,40],[1160,680,80,80]]);
 B.scenery(ctx,run);assert.deepEqual(calls,[]);
 root.CKChapterArt.field=()=>false;
 B.scenery(ctx,run);assert.deepEqual(calls,['fallback']);
});
test('the stolen bun follows the moving beak socket and disappears after the swallow',()=>{
 const {root,run,ctx,calls,B}=scene();
 let beak={x:1010,y:309};
 root.CKTournamentArt.drawSteve=(c,x,y,t,k,running,action)=>{
  assert.equal(action.carry,run.steve.theft<2.1);assert.ok(action.peck>=0&&action.peck<=1);return beak;
 };
 const before=JSON.stringify(run);
 B.draw(ctx,run);assert.equal(JSON.stringify(run),before);
 beak={x:992,y:314};B.draw(ctx,run);
 const [a,b]=calls;
 assert.equal(a[0],7);assert.equal(b[1]-a[1],-18);assert.equal(b[2]-a[2],5);
 run.steve.theft=1.97;B.draw(ctx,run);assert.ok(calls[2][3]<a[3]);
 run.steve.theft=2.3;B.draw(ctx,run);assert.equal(calls.length,3);
});
