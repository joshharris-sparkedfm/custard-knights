// A stick that appears under the left thumb and round buttons under the right.
// Faction Front reads it once a tick, next to its keyboard and controllers.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKThumbPad=api;})(globalThis,()=>{
 'use strict';
 const REACH=48,DEAD=.14;
 // Keep full speed at the rim and ignore a resting thumb in the middle.
 function vector(dx,dy,reach=REACH){
  const d=Math.hypot(dx,dy);if(!(d>0))return {x:0,y:0,px:0,py:0};
  const k=Math.min(1,d/reach),ux=dx/d,uy=dy/d,push=k<=DEAD?0:(k-DEAD)/(1-DEAD);
  return {x:ux*push,y:uy*push,px:ux*k*reach,py:uy*k*reach};
 }
 function create(doc,host,{buttons,onTap,onWake}={}){
  const el=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls;if(text)n.textContent=text;return n};
  const layer=el('div','ck-thumbs'),zone=el('div','ck-thumb-zone'),ring=el('div','ck-thumb-ring'),knob=el('div','ck-thumb-knob');
  layer.hidden=true;ring.append(knob);layer.append(zone,ring);
  let stick=null,move={x:0,y:0},active=false;const held=new Map(),nodes={};
  const rest=()=>{stick=null;move={x:0,y:0};knob.style.transform='';ring.style.left=ring.style.top='';ring.classList.remove('live')};
  const grab=(node,id)=>{try{node.setPointerCapture(id)}catch{}};
  const drag=e=>{
   const v=vector(e.clientX-stick.x,e.clientY-stick.y);move={x:v.x,y:v.y};
   knob.style.transform=`translate(${v.px}px,${v.py}px)`;
  };
  zone.addEventListener('pointerdown',e=>{
   if(stick)return;e.preventDefault();
   const box=layer.getBoundingClientRect();
   stick={id:e.pointerId,x:e.clientX,y:e.clientY};
   ring.style.left=e.clientX-box.left+'px';ring.style.top=e.clientY-box.top+'px';ring.classList.add('live');
   grab(zone,e.pointerId);drag(e);
  });
  zone.addEventListener('pointermove',e=>{if(stick?.id===e.pointerId)drag(e)});
  for(const t of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(t,e=>{if(stick?.id===e.pointerId)rest()});
  for(const [key,label] of Object.entries(buttons)){
   const b=nodes[key]=el('button','ck-thumb ck-thumb-'+key,label);b.type='button';b.tabIndex=-1;
   b.addEventListener('pointerdown',e=>{e.preventDefault();held.set(e.pointerId,key);grab(b,e.pointerId);b.classList.add('down');onTap?.(key)});
   for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,e=>{if(held.get(e.pointerId)===key)held.delete(e.pointerId);if(![...held.values()].includes(key))b.classList.remove('down')});
   layer.append(b);
  }
  // iPhones otherwise zoom, scroll or open a menu under a fast thumb.
  for(const t of ['touchstart','touchmove','touchend'])layer.addEventListener(t,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  layer.addEventListener('contextmenu',e=>e.preventDefault());
  host.append(layer);
  const wake=on=>{if(active===on)return;active=on;host.classList.toggle('thumbs',on);if(!on)reset();onWake?.(on)};
  const reset=()=>{rest();held.clear();for(const b of Object.values(nodes))b.classList.remove('down')};
  host.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')wake(true)},true);
  return {wake,reset,get active(){return active},
   show(on){const hide=!(on&&active);if(layer.hidden!==hide){layer.hidden=hide;if(hide)reset()}},
   label(key,text){if(nodes[key]&&nodes[key].textContent!==text)nodes[key].textContent=text},
   ready(key,on){nodes[key]?.classList.toggle('waiting',!on)},
   move:()=>move,down:key=>[...held.values()].includes(key)};
 }
 return {vector,create};
});
