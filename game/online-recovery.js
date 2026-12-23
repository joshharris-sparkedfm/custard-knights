(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKOnlineRecovery=api;})(globalThis,()=>{
 'use strict';
 // One attempt owns its deadlines and callbacks, even before PeerJS loads.
 function create({schedule=setTimeout,unschedule=clearTimeout,onTimeout=()=>{}}={}){
  let sequence=0,current=null,deadline=null,watch=null;
  const clear=()=>{unschedule(deadline);unschedule(watch);deadline=watch=null;};
  function cancel(){clear();current=null;sequence++;}
  function begin(role,code='',delay=15000){cancel();const token=++sequence;current={token,role,code,pending:true};deadline=schedule(()=>{if(isCurrent(token)&&current.pending)onTimeout('admission',current);},delay);return token;}
  function isCurrent(token){return !!current&&current.token===token;}
  function admit(token){if(!isCurrent(token))return false;unschedule(deadline);deadline=null;current.pending=false;return true;}
  function stopWatch(){unschedule(watch);watch=null;}
  function touch(token,active=()=>true,delay=15000){if(!isCurrent(token))return;stopWatch();watch=schedule(()=>{watch=null;if(!isCurrent(token))return;if(!active()){touch(token,active,delay);return;}onTimeout('snapshots',current);},delay);}
  return {begin,isCurrent,admit,cancel,touch,stopWatch};
 }
 function peerOptions({ice,required=false}={}){
  const iceServers=required?[]:[{urls:'stun:stun.l.google.com:19302'}];
  if(ice){
   const urls=ice.url?.split(',').map(x=>x.trim());
   if(!urls?.length||urls.length>6||urls.some(x=>!/^turns?:(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]{1,5})?(?:\?transport=(?:tcp|udp))?$/i.test(x))||
    typeof ice.username!=='string'||!ice.username||typeof ice.credential!=='string'||!ice.credential)throw Error('Invalid relay configuration');
   iceServers.push({urls,username:ice.username,credential:ice.credential});
  }else if(required)throw Error('Relay unavailable');
  return {config:{iceServers,iceTransportPolicy:required?'relay':'all',sdpSemantics:'unified-plan'}};
 }
 async function pathLabel(connection){
  const stats=await connection.peerConnection.getStats();
  for(const transport of stats.values()){
   if(transport.type!=='transport'||!transport.selectedCandidatePairId)continue;
   const pair=stats.get(transport.selectedCandidatePairId);
   const a=stats.get(pair?.localCandidateId),b=stats.get(pair?.remoteCandidateId);
   if(!a||!b)continue;
   const type=[a,b].some(x=>x.candidateType==='relay')?'Relay':'Direct';
   const rtt=pair.currentRoundTripTime;
   return type+(Number.isFinite(rtt)?' · '+Math.round(1000*rtt)+' ms':'');
  }
  return '';
 }
 // The host's verdict at the whistle. Every screen shows this one, whatever its own
 // last picture of the match was, so nobody is told they lost a game they won.
 const round2=v=>Math.round((Number(v)||0)*100)/100;
 const sealBonk=b=>b?[round2(b.t),b.byId,b.victimId,b.verdict.title,b.verdict.line]:null;
 function readBonk(a){
  if(!Array.isArray(a)||!Number.isFinite(a[0])||!Number.isInteger(a[1])||!Number.isInteger(a[2])||[a[3],a[4]].some(s=>typeof s!=='string'||!s||s.length>90))return null;
  return {t:a[0],byId:a[1],victimId:a[2],title:a[3],line:a[4]};
 }
 function sealResult(ents,{order,winners,level,titles,bonk}){
  const ids=list=>(list||[]).map(e=>e.id);
  return {order:ids(order),winners:ids(winners),level:ids(level),
   rows:ents.map(e=>[e.score||0,e.deaths||0,e.lives||0,e.chick?1:0,e.laps||0,e.cp||0,round2(e.finished),round2(e.outAt)]),
   titles:[...(titles||[])].map(([id,t])=>[id,t.id,t.why]),bonk:sealBonk(bonk)};
 }
 // Anything out of place and the guest goes by its last picture instead, as it does with an older host.
 function readResult(raw,ents,names=[]){
  const n=ents.length,list=a=>Array.isArray(a)&&a.length<=n&&new Set(a).size===a.length&&a.every(id=>Number.isInteger(id)&&ents.some(e=>e.id===id));
  if(!raw||typeof raw!=='object'||!list(raw.order)||raw.order.length!==n||!list(raw.winners)||!list(raw.level)||!Array.isArray(raw.rows)||raw.rows.length!==n||!raw.rows.every(r=>Array.isArray(r)&&r.length>=8&&r.slice(0,8).every(Number.isFinite)))return null;
  const who=ids=>ids.map(id=>ents.find(e=>e.id===id)),known=new Map(names.map(t=>[t.id,t.name])),titles=new Map();
  for(const t of Array.isArray(raw.titles)?raw.titles:[])if(Array.isArray(t)&&known.has(t[1])&&typeof t[2]==='string')titles.set(t[0],{id:t[1],name:known.get(t[1]),why:t[2].slice(0,80)});
  return {order:who(raw.order),winners:who(raw.winners),level:raw.level.length?who(raw.level):null,
   rows:raw.rows.map(([score,deaths,lives,chick,laps,cp,finished,outAt])=>({score,deaths,lives,chick:!!chick,laps,cp,finished,outAt})),
   titles:ents.every(e=>titles.has(e.id))?titles:null,bonk:raw.bonk===null?null:readBonk(raw.bonk)||undefined};
 }
 return {create,peerOptions,pathLabel,sealBonk,readBonk,sealResult,readResult};
});
