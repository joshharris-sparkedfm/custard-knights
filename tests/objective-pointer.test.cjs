const test=require('node:test'),assert=require('node:assert/strict');
const {cuePosition}=require('../game/campaign.js');
test('the free Steve label is clear of your own ring as chapter 7 opens, on any screen',()=>{
 const cage={x:380,y:420},player={x:180,y:440,r:22},guard={x:604,y:457};
 for(const w of [84,96,112,128])for(const covered of [null,(x,y,h)=>x-h<250&&y>480]){
  const p=cuePosition(cage,w,[player,guard],player,null,covered);
  // The label is 34 tall. Your ring is drawn as far as 31 below your middle.
  const across=Math.abs(p.x-player.x)<w+player.r*1.5,down=p.y+17>player.y-100&&p.y-17<player.y+31;
  assert.ok(!(across&&down),w+' '+JSON.stringify(p));assert.ok(!covered?.(p.x,p.y,w));
 }
});
test('story pointers stay on screen at the actual gate, tray, jam and winch',()=>{
 for(const [x,y] of [[440,440],[760,440],[1100,440],[900,420],[980,500],[970,600],[720,440]]){
  for(const w of [54,91,128,167]){
   const p=cuePosition({x,y},w,[],null);
   assert.ok(p.x-w>=53&&p.x+w<=1227&&p.y>=153&&p.y<=713);
   assert.equal(Math.sign(p.x-x),p.side);
  }
 }
});
test('the winch instruction clears cooks and the tool cart after the rescue',()=>{
 const scene={rescue:{rind:{x:1130,y:460},guard:{x:1130,y:610}},finale:{tools:{x:830,y:690}}};
 const player={x:970,y:600};
 for(const width of [55,77,93,115]){
  const p=cuePosition(player,width,[player],player,scene);
  // Both sides are valid. Only the left side contains the delivery crew.
  for(const e of [player,scene.rescue.guard,scene.rescue.rind,scene.finale.tools,...[750,690,630].map(x=>({x,y:690}))]){
   assert.ok(Math.abs(p.x-e.x)>width+57||p.y<e.y-136||p.y>e.y+31);
  }
 }
});
test('the saddle and helmet take priority over the first gate label',()=>{
 const player={x:430,y:430,fx:{steve:9}};
 const q=cuePosition({x:580,y:300},82,[player],player);
 assert.equal(q.side,1);
});
test('a blocked pointer clears the player even with a defender on the other side',()=>{
 const at={x:720,y:440},player={x:555,y:505},guard={x:877,y:490};
 const p=cuePosition(at,80,[player,guard],player);
 assert.ok(Math.abs(p.x-player.x)>137||p.y>536||p.y<369);
 assert.deepEqual(cuePosition(at,80,[{...player,dead:true}],player),cuePosition(at,80,[],player));
});
