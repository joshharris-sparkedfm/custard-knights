const {test}=require('node:test'),assert=require('node:assert/strict'),K=require('../game/kitchen-floor.js'),fs=require('node:fs'),path=require('node:path');
function draw(feather){
 const calls=[],stack=[],state={globalAlpha:1};
 const c=new Proxy(state,{set:(o,k,v)=>(o[k]=v,true),get:(o,k)=>k in o?o[k]:k==='createRadialGradient'?()=>({addColorStop:(at,col)=>{assert.ok(at>=0&&at<=1);assert.match(col,/^#[0-9a-f]{8}$/i)}}):(...a)=>{calls.push([k,o.globalAlpha,...a]);if(k==='save')stack.push(1);if(k==='restore')stack.pop()}});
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
