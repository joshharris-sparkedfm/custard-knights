'use strict';
// Preserve a press if a second packet arrives before the simulation samples it.
// Baselines belong to the actual input object so a neutral reset, leave or pause
// discards all pending actions, including those for a rejoining seat.
const pending=new WeakMap();
const actions=['attack','heavy','dash','ability'];
function queue(inputs,id,command){
 const old=pending.get(inputs.get(id));
 const pressed=old?.pressed||{};
 // A release and a second press can arrive together after jitter.
 if(command.attack&&old?.released)pressed.triggerRestarted=true;
 if(command.attack&&command.guard)pressed.guard=true;
 for(const key of actions)if(command[key])pressed[key]=true;
 pending.set(command,{pressed,released:!command.attack});
 inputs.set(id,command);
}
function consume(inputs){
 const tick=Object.fromEntries(inputs);
 for(const [id,command] of inputs){
  const entry=pending.get(command);
  if(!entry)continue;
  pending.delete(command);
  if(actions.some(key=>entry.pressed[key])){
   // An action packet is one sample. If the release is late, a stale
   // swing must not refill a buffer after the player has recovered.
   tick[id]={...command,...entry.pressed};
   // Distinguish an idle server tick from a physical release. This bit
   // can only suppress a fresh press. It can never start an attack.
   inputs.set(id,{...command,triggerDown:!!command.attack,attack:false,heavy:false,dash:false,ability:false});
  }
 }
 return tick;
}
module.exports={queue,consume};