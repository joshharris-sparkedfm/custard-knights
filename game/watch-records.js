// The longest each size of crew has kept the oven lit, on this device.
// A record is only ever raised. Nothing expires and nothing is lost by a break.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKWatchRecords=api;})(globalThis,()=>{
 'use strict';
 const KEY='ck-oven-records-1',TOP=99;
 // One table for each heat. "best" is Mild, and holds every mark made before there was a choice.
 const HEATS=['best','hot','extra'];
 // The other kitchens keep a page of their own under a second key, so an older copy of the game never meets one.
 const MORE='ck-oven-records-2',KITCHENS=['hightea','shoulder'];
 // Ask for 'every' and each size of crew gets its best from whichever kitchen that was in.
 const rows=(table,spice,kitchen)=>kitchen==='every'?[0,1,2,3].map(i=>[undefined,...KITCHENS].map(k=>rows(table,spice,k)[i]).reduce((a,b)=>b.wave>a.wave||b.wave===a.wave&&b.foes>a.foes?b:a)):(!kitchen||kitchen==='bakehouse'?table:(table.more||others())[kitchen]||pages())[HEATS[spice]||'best'];
 const whole=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi?v:0;
 const pages=raw=>Object.fromEntries(HEATS.map(k=>[k,[0,0,0,0].map((_,i)=>{const r=raw?.[k]?.[i];return {wave:whole(r?.wave,TOP),foes:whole(r?.foes,1e6)};})]));
 const others=raw=>Object.fromEntries(KITCHENS.map(k=>[k,pages(raw?.[k])]));
 function normalize(raw){
  return {v:1,...pages(raw),...(raw?.more?{more:others(raw.more)}:{}),...(typeof raw?.run?.id==='string'&&raw.run.id.length<=100?{run:{id:raw.run.id,before:whole(raw.run.before,TOP),from:whole(raw.run.from,TOP)}}:{}),watches:whole(raw?.watches,1e6),nights:whole(raw?.nights,1e6),
   seen:(Array.isArray(raw?.seen)?raw.seen:[]).filter(x=>typeof x==='string'&&x.length<=100).slice(-40)};
 }
 function read(storage){
  const get=key=>{try{return JSON.parse(storage.getItem(key))}catch{return null}},table=normalize(get(KEY)),more=get(MORE);
  delete table.more;if(more&&typeof more==='object')table.more=others(more);
  return table;
 }
 // The furthest anybody has got here, in any kitchen, at any heat, with any crew.
 const furthest=table=>Math.max(...[undefined,...KITCHENS].flatMap(k=>HEATS.flatMap((_,i)=>rows(table,i,k).map(r=>r.wave))));
 const seatOf=players=>Math.min(4,Math.max(1,players|0))-1;
 // Every wave held goes on the page at once, so walking out after a boss still counts. "run" remembers what there was to beat
 // when this watch began, for the results. It outlives a break, because the same watch keeps its id.
 function hold(raw,{id,players,wave,foes,spice=0,kitchen}){
  const table=normalize(raw);if(KITCHENS.includes(kitchen))table.more??=others();
  const from=furthest(table),seat=seatOf(players),own=rows(table,spice,kitchen),was=own[seat],n=whole(wave,TOP);
  if(typeof id!=='string'||!id||!n||table.seen.includes(id))return {table,applied:false,from,to:from};
  if(table.run?.id!==id)table.run={id,before:was.wave,from};
  if(n>was.wave||n===was.wave&&foes>was.foes)own[seat]={wave:n,foes:whole(foes,1e6)};
  return {table,applied:true,from,to:furthest(table)};
 }
 // Returns the updated table, the mark to beat and whether this run beat it.
 function apply(raw,{id,players,wave,foes,night,spice=0,kitchen}){
  const table=normalize(raw);if(KITCHENS.includes(kitchen))table.more??=others();
  const own=rows(table,spice,kitchen),seat=seatOf(players),held=own[seat],run=table.run?.id===id&&table.run,from=run?run.from:furthest(table),before=run?run.before:held.wave;
  if(typeof id!=='string'||!id||table.seen.includes(id))return {table,before,beaten:false,applied:false,from,to:from};
  table.seen=[...table.seen,id].slice(-40);
  if(night)table.nights++;else table.watches++;
  delete table.run;
  const n=whole(wave,TOP),beaten=n>before;
  if(n>held.wave||wave===held.wave&&foes>held.foes)own[seat]={wave:whole(wave,TOP),foes:whole(foes,1e6)};
  return {table,before,beaten,applied:true,from,to:furthest(table)};
 }
 function write(storage,table){
  const {more,...first}=normalize(table);
  try{storage.setItem(KEY,JSON.stringify(first));if(more)storage.setItem(MORE,JSON.stringify({v:1,...more}));return true}catch{return false}
 }
 const crew=n=>['Solo','Two knights','Three knights','Four knights'][n-1];
 return {KEY,MORE,normalize,read,hold,apply,write,crew,rows,furthest};
});
