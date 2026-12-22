// A square on the host's screen that a phone camera turns into "tap to join".
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKScanJoin=api;})(globalThis,()=>{
 'use strict';
 const QUIET=4;
 // Returns the dark squares, with the pale border every scanner needs.
 function grid(text,maker){
  const code=maker(0,'M');code.addData(text,'Byte');code.make();
  const n=code.getModuleCount(),size=n+QUIET*2,dark=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))dark.push([x+QUIET,y+QUIET]);
  return {size,dark};
 }
 function draw(canvas,text,maker,scale=6){
  const g=grid(text,maker),px=g.size*scale;canvas.width=canvas.height=px;
  const c=canvas.getContext('2d');c.fillStyle='#fff6dc';c.fillRect(0,0,px,px);c.fillStyle='#2a1026';
  for(const [x,y] of g.dark)c.fillRect(x*scale,y*scale,scale,scale);
  return g.size;
 }
 let loading=null;
 function library(root,doc){
  if(root.qrcode)return Promise.resolve(root.qrcode);
  return loading??=new Promise((done,fail)=>{const s=doc.createElement('script');s.src='vendor/qrcode.js';
   s.onload=()=>root.qrcode?done(root.qrcode):fail(Error('No code maker'));s.onerror=()=>{loading=null;s.remove();fail(Error('No code maker'))};doc.head.append(s)});
 }
 // The square is a bonus: if it cannot load, the room code and link still work.
 async function show(box,text){
  const doc=box.ownerDocument,root=doc.defaultView;
  if(!text){box.hidden=true;box.dataset.link='';return false}
  if(box.dataset.link===text)return true;
  box.dataset.link=text;
  try{const maker=await library(root,doc);if(box.dataset.link!==text)return false;draw(box.querySelector('canvas'),text,maker);box.hidden=false;return true}
  catch{box.hidden=true;box.dataset.link='';return false}
 }
 return {grid,draw,show};
});
