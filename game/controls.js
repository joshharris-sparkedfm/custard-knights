(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKControls=api;})(globalThis,()=>{
 'use strict';
 const KEY='ck-controls-v1',VERSION=1;
 const keys=[...'ABCDEFGHIJKLMNOQRSTUVWXYZ'].map(k=>'Key'+k).concat(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','ControlLeft','ControlRight']);
 const buttons=[0,1,2,3,4,5,6,7,10,11],buttonNames={0:'A',1:'B',2:'X',3:'Y',4:'LB',5:'RB',6:'LT',7:'RT',10:'L3',11:'R3'};
 const defaults={solo:{up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],atk:['Space','KeyJ','KeyF'],heavy:['KeyQ','KeyU'],dash:['ShiftLeft','ShiftRight','KeyK','KeyG'],block:['KeyE','KeyL','KeyH']},kb1:{up:['KeyW'],down:['KeyS'],left:['KeyA'],right:['KeyD'],atk:['KeyF','Space'],heavy:['KeyQ'],dash:['KeyG','ShiftLeft','ShiftRight'],block:['KeyH','KeyE']},kb2:{up:['ArrowUp'],down:['ArrowDown'],left:['ArrowLeft'],right:['ArrowRight'],atk:['KeyJ'],heavy:['KeyU'],dash:['KeyK'],block:['KeyL']}};
 const padDefault={atk:[0,7],heavy:[5],dash:[1,4],block:[2,6],shout:[3]};
 const oldBlock=[2,5,6]; // Until Beta 149 RB was a third Block.
 const clone=v=>JSON.parse(JSON.stringify(v));
 function fresh(){return {version:VERSION,keyboard:clone(defaults),pads:Array.from({length:4},()=>clone(padDefault))};}
 function conflict(profile,other){const used=new Map();for(const [action,codes]of Object.entries(profile))for(const code of codes){if(used.has(code))return `${label(code)} is assigned to both ${used.get(code)} and ${action}.`;used.set(code,action);}if(other)for(const codes of Object.values(other))for(const code of codes)if(used.has(code))return `${label(code)} is already used by the other keyboard half.`;return '';}
 function validProfile(value,base,choices){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(base).every(k=>Array.isArray(value[k])&&value[k].length>0&&value[k].length<=base[k].length&&value[k].every(x=>choices.includes(x))&&new Set(value[k]).size===value[k].length)&&!conflict(Object.fromEntries(Object.keys(base).map(k=>[k,value[k]])));}
 // Asked for every player on every step, so the lists are copied by hand and not by way of JSON.
 const copyKeys=from=>{const p={};for(const k in from)p[k]=from[k].slice();return p;},sameKeys=(a,b)=>a.length===b.length&&a.every((code,i)=>code===b[i]);
 function keyboard(settings,name,shared=false){const p=copyKeys(settings.keyboard[name]);if(name==='kb1'&&shared)for(const k of ['atk','dash','block'])if(sameKeys(p[k],defaults.kb1[k]))p[k]=p[k].slice(0,1);return p;}
 // The big swing button came last, so it always gives way. Controls saved before it, or with its key
 // taken by something else, keep every key the player chose and it moves to a spare.
 function withHeavy(p,base,choices,taken=[]){
  if(!p||typeof p!=='object'||Array.isArray(p))return p;
  const lists=Object.keys(base).filter(k=>k!=='heavy').map(k=>p[k]);if(!lists.every(Array.isArray))return p;
  if(p.heavy===undefined&&choices===buttons&&sameKeys(p.block,oldBlock))return {...p,block:base.block.slice(),heavy:base.heavy.slice()};
  const used=new Set([...lists.flat(),...taken]),free=(Array.isArray(p.heavy)?p.heavy:base.heavy).filter(k=>!used.has(k)),spare=[...(choices===buttons?[5,11,10,4,6,7,3]:['KeyQ','KeyU','KeyR','KeyC','KeyV','KeyI','KeyO']),...choices].find(k=>!used.has(k));
  return {...p,heavy:free.length?free:spare===undefined?[]:[spare]};
 }
 function normalize(raw){const out=fresh();if(!raw||raw.version!==VERSION)return out;
  // Half 2 picks first. Half 1 then picks from what half 2 has left, so they never reach for the same spare.
  const kb=raw.keyboard||{},used=p=>Object.values(p||{}).flat(),half2=withHeavy(kb.kb2,defaults.kb2,keys,used(kb.kb1));
  raw={...raw,keyboard:{solo:withHeavy(kb.solo,defaults.solo,keys),kb1:withHeavy(kb.kb1,defaults.kb1,keys,used(half2)),kb2:half2},pads:Array.isArray(raw.pads)?raw.pads.map(p=>withHeavy(p,padDefault,buttons)):raw.pads};
  for(const name of Object.keys(defaults))if(validProfile(raw.keyboard?.[name],defaults[name],keys))out.keyboard[name]=Object.fromEntries(Object.keys(defaults[name]).map(k=>[k,[...raw.keyboard[name][k]]]));if(conflict(keyboard(out,'kb1',true),out.keyboard.kb2)){out.keyboard.kb1=clone(defaults.kb1);out.keyboard.kb2=clone(defaults.kb2);}for(let i=0;i<4;i++)if(validProfile(raw.pads?.[i],padDefault,buttons))out.pads[i]=Object.fromEntries(Object.keys(padDefault).map(k=>[k,[...raw.pads[i][k]]]));return out;}
 function label(code){if(typeof code==='number')return buttonNames[code]||'?';return code.startsWith('Key')?code.slice(3):({ArrowUp:'Up arrow',ArrowDown:'Down arrow',ArrowLeft:'Left arrow',ArrowRight:'Right arrow',Space:'Space',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl'}[code]||'?');}
 // A mount is cosmetic. A binding already used in any seat always wins.
 function rideBindings(settings){
  const taken=groups=>new Set(Object.values(groups).flatMap(profile=>Object.values(profile).flat()));
  const keyboard=taken(settings.keyboard),pads=taken(settings.pads);
  const key=['KeyR','KeyV','KeyB','KeyT','KeyM','KeyN','KeyZ','KeyX','KeyC','KeyU'].find(k=>!keyboard.has(k))||null;
  const button=[10,11].find(k=>!pads.has(k))??null;
  const help=[key&&label(key),button===10?'left stick click':button===11?'right stick click':null].filter(Boolean).join(' or ');
  return {key,button,help:help||'Settings → Ride Bramble'};
 }
 function keyInput(profile,held,taps){const on=k=>profile[k].some(code=>!!held[code]||!!taps?.has(code));return {mx:+on('right')-on('left'),my:+on('down')-on('up'),atk:on('atk'),dash:on('dash'),block:on('block'),heavy:!!profile.heavy&&on('heavy'),faceTo:null};}
 // Poll the mapped controls before hit-stop skips a simulation tick.
 // A tap belongs to one physical device AND one local seat. Its lifetime
 // is the same as a keyboard tap, including pauses and client sends.
 const combatButtons=['atk','heavy','dash','block'];
 const padToken=(index,seat,key)=>'pad/'+index+'/'+seat+'/'+key;
 function samplePad(pd,seat,taps,previous){
  for(const key of combatButtons)if(pd[key]&&!previous[key])taps.add(padToken(pd.index,seat,key));
  for(const key of combatButtons)previous[key]=!!pd[key];
 }
 function withPadTaps(pd,seat,taps){
  if(!taps.size)return pd;
  const out={...pd};
  for(const key of combatButtons)if(taps.has(padToken(pd.index,seat,key)))out[key]=true;
  return out;
 }
 function dropPad(index,taps){
  const prefix='pad/'+index+'/';
  for(const token of taps)if(token.startsWith(prefix))taps.delete(token);
 }
 function padInput(profile,pressed){return Object.fromEntries(Object.keys(padDefault).map(k=>[k,!!profile[k]&&profile[k].some(n=>!!pressed[n])]));}
 function names(profile,action){return profile[action].map(label).join(' / ');}
 function describe(profile,pad=false){return (pad?'Move: left stick / d-pad · Aim: right stick':`Move: ${names(profile,'up')}, ${names(profile,'left')}, ${names(profile,'down')}, ${names(profile,'right')}`)+` · Swing: ${names(profile,'atk')}`+(profile.heavy?` · Big swing: ${names(profile,'heavy')}`:'')+` · Dash: ${names(profile,'dash')} · Block: ${names(profile,'block')}`+(pad?` · Shout: ${names(profile,'shout')} · Menu: Start`:'');}
 // The first player brings the same solo keyboard profile and pad to every match.
 function battleBindings(settings){
  // The Front has its own sword and its own Q, so it never sees the big swing button. RB still blocks there.
  const {heavy:_,...kb}=settings.keyboard.solo,{heavy:rb,...pad}=settings.pads[0],ride=rideBindings(settings);
  if(sameKeys(rb||[],padDefault.heavy)&&sameKeys(pad.block,padDefault.block))pad.block=oldBlock.slice();
  const occupied=new Set(Object.values(kb).flat());
  const skill=['KeyQ','KeyC','KeyV','KeyZ','KeyB','KeyT','KeyU','KeyX','KeyY','ControlLeft','ControlRight',...keys].find(k=>!occupied.has(k)&&k!==ride.key);
  const codes=new Set([...occupied,skill]);
  const summary=(p,ability)=>names(p,'atk')+' swing · '+names(p,'dash')+' dash · '+names(p,'block')+' block · '+ability+' ability';
  return {kb,pad,skill,codes,keyboardHelp:summary(kb,label(skill)),padHelp:summary(pad,names(pad,'shout'))};
 }
 // Called only when the simulation or socket consumes a command. Holding
 // follows the opening cut through recovery. Release commits a heavy once.
 function swordInput(){
  let down=false,since=0,armed=false,cancelled=false;
  function reset(){down=armed=cancelled=false;since=0;}
  function sample(command,now,player){
   const pressed=!!command.attack;
   // A stun can outlast the shield. Keep the spent trigger until the
   // player releases it, even if they lower guard while still stunned.
   if(player?.alive&&player.stun>0&&pressed&&(cancelled||command.guard)){
    down=cancelled=true;armed=false;
    return {...command,attack:false,charging:false,heavy:false};
   }
   if(!player?.alive||player.stun>0){
    reset();return command;
   }
   // Once the sword is drawn, releasing Swing is the only combat edge.
   // A quick dash or skill tap must not start another opening cut.
   if(armed&&player.role!=='ranger'){
    if(!pressed)reset();
    return {...command,attack:false,guard:false,dash:false,ability:false,charging:pressed,heavy:!pressed};
   }
   if(!pressed){reset();return {...command,heavy:false};}
   if(command.guard){
    const bash=!down;
    reset();down=true;cancelled=true;since=now;
    return {...command,attack:bash,guard:true};
   }
   // As with a bow pickup, holding fire into a block never buys a bash.
   // Lowering the shield needs a fresh trigger before arrows can resume.
   if(cancelled)return {...command,attack:false};
   if(player.role==='ranger'){down=true;return command;}
   if(command.dash||command.ability){reset();return {...command,attack:!command.ability};}
   const first=!down;
   if(first)since=now;
   down=true;
   if(!first&&!player.attack&&now-since>=.55)armed=true;
   return {...command,attack:first,charging:armed};
  }
  // A local hold can be ahead of the host's opening cut. Keep sending
  // charge intent, but only invite a release once the simulation accepts it.
  const ready=p=>!!(armed&&p?.alive&&p.charge>0&&!p.attack&&!(p.stun>0)&&!p.dashing&&!p.guarding);
  return {sample,reset,charged:()=>armed,ready};
 }
 return Object.freeze({battleBindings,swordInput,KEY,VERSION,keys:Object.freeze(keys),buttons:Object.freeze(buttons),fresh,normalize,keyboard,conflict,label,rideBindings,keyInput,padInput,samplePad,withPadTaps,dropPad,names,describe});
});
