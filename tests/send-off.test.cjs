'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),S=require('../game/send-off.js');
const box={left:56,right:1224,top:120,bottom:744};
function fly(o,dt=1/60){const b=S.launch(o),news=[];let t=0;while(!b.done&&t<4){const n=S.step(b,dt,box);if(n)news.push(n);t+=dt}return {b,news,t}}
test('every knight comes down inside the arena before the respawn',()=>{
 for(let i=0;i<200;i++){
  const a=i*.7,v=(i*97)%2400,x=box.left+(i*131)%1168,y=box.top+(i*53)%624,{b,news,t}=fly({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v});
  assert.equal(news.at(-1),'land');assert.ok(t<1.7,'gone in '+t);assert.ok(b.x>=box.left&&b.x<=box.right&&b.y>=box.top&&b.y<=box.bottom);
 }
});
test('a knight thrown at a wall bounces back off it',()=>{
 const {b,news}=fly({x:1180,y:400,vx:900,vy:0});assert.ok(news.includes('wall'));assert.ok(b.x<1200);
});
test('a sky shot shrinks away to one twinkle',()=>{
 const {b,news,t}=fly({x:640,y:500,vx:700,vy:0,kind:'sky'});assert.deepEqual(news,['twinkle']);assert.ok(b.size<.1&&b.z>300&&t<1.4);
});
test('big weapons use the sky most and a plain sword only now and then',()=>{
 const share=src=>Array.from({length:100},(_,i)=>S.kind(src,500,i/100)).filter(k=>k==='sky').length;
 assert.ok(share('bombs')>=50);assert.ok(share('heavy')>=50);assert.ok(share('sword')>0&&share('sword')<12);
});
test('the calm setting keeps the hop and drops the spinning',()=>{
 for(const kind of ['tumble','sky']){const {b}=fly({x:640,y:400,vx:500,vy:0,kind,calm:true});assert.equal(b.rot,0)}
});
test('a tiny or missing push still sends the knight somewhere',()=>{
 for(const v of [{},{vx:0,vy:0},{vx:.01,vy:0}]){const {b,news}=fly({x:640,y:400,...v});assert.equal(news.at(-1),'land');assert.ok(Number.isFinite(b.x+b.y+b.rot))}
});
