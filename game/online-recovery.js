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
 return {create,peerOptions,pathLabel};
});
