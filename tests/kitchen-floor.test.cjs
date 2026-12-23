const {test}=require('node:test'),assert=require('node:assert/strict'),K=require('../game/kitchen-floor.js'),fs=require('node:fs'),path=require('node:path');
function draw(feather){
 const calls=[],stack=[],state={globalAlpha:1};
 const c=new Proxy(state,{set:(o,k,v)=>(o[k]=v,true),get:(o,k)=>k in o?o[k]:k==='createRadialGradient'?()=>({addColorStop:(at,col)=>{assert.ok(at>=0&&at<=1);assert.match(col,/^#[0-9a-f]{8}$/i)}}):k==='createLinearGradient'?()=>({addColorStop:(at,col)=>{assert.ok(at>=0&&at<=1);assert.match(col,/^rgba\([\d.,e-]+\)$/)}}):(...a)=>{calls.push([k,o.globalAlpha,...a]);if(k==='save')stack.push(1);if(k==='restore')stack.pop()}});
 globalThis.document={createElement:()=>({getContext:()=>c})};
 try{K.paint(c,1280,800,feather)}finally{delete globalThis.document}
 return {calls,stack};
}
test('the kitchen floor is the same every night, quiet, and leaves the brush as it was',()=>{
 const art=()=>({width:60,height:30}),a=draw(art),b=draw(art);
 assert.deepEqual(a.calls.filter(x=>x[0]!=='drawImage'),b.calls.filter(x=>x[0]!=='drawImage'));
 assert.equal(a.stack.length,0);assert.ok(a.calls.length>800);
 // Numbers only, so no stroke can vanish or spread over the room.
 assert.ok(a.calls.every(x=>x.slice(1).every(v=>typeof v!=='number'||Number.isFinite(v))));
 assert.ok(draw(null).calls.length>800,'it still paints when no feather art is ready');
});
test('straw and claw prints follow the three lanes the hens really use',()=>{
 const watch=fs.readFileSync(path.join(__dirname,'../game/oven-watch.js'),'utf8');
 assert.deepEqual(K.LANES,JSON.parse(/const lanes=(\[[\d,]+\])/.exec(watch)[1]));
});
test('window light has the cross of a frame in it, wide enough to survive the blur',()=>{
 // The panes are the only shapes painted before the light is enlarged on to the floor.
 const calls=draw(null).calls,first=calls.findIndex(x=>x[0]==='drawImage'),points=calls.slice(0,first).filter(x=>x[0]==='moveTo'||x[0]==='lineTo').map(x=>x.slice(2));
 const blur=calls.slice(0,first).findLast(x=>x[0]==='scale'&&x[2]===x[3]&&x[2]<1),cell=1/blur[2],panes=[];
 for(let i=0;i<points.length;i+=4){const q=points.slice(i,i+4);panes.push({l:q[0][0],t:q[0][1],r:q[1][0],b:q[2][1]})}
 assert.equal(panes.length,6*4,'six windows of four panes');
 for(let i=0;i<panes.length;i+=4){const [a,b,c]=panes.slice(i,i+4);
  assert.ok(a.r-a.l>cell*4,'a pane, not a bar');assert.ok(b.t-a.b>cell*1.5,'a rail across');assert.ok(c.l-a.r>cell*1.5,'a post down the middle');}
});
