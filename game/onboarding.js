/* Optional learning uses observations from the arena, without storage or rewards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKOnboarding=api;})(globalThis,()=>{
 'use strict';
 const KEY='ck-onboarding-v1';
 const legacyKeys=['ck-played','ck-settings','ck-cfg','ck-progress','ck-collection','ck-profile','ck-profile2','ck-profile3','ck-profile4','ck-name','ck-taught','ck-hits','ck-campaign-v1'];
 function shouldOffer(storage){try{return ![KEY,...legacyKeys].some(k=>storage.getItem(k)!==null);}catch(_){return false;}}
 const stages=['move','swing','big','guard','dash','ranged','complete'];
 function create(x,y){
  let step=0;
  const state=()=>Object.freeze({stage:stages[step],completed:step===6});
  function move(px,py,input){if(step===0&&Math.hypot(input.mx||0,input.my||0)>.18&&Math.hypot(px-x,py-y)>=55)step=1;}
  // The first shot counts wherever it goes. Asking for a turn first made Fire look broken.
  function action(kind){if(kind===stages[step]&&step>0&&step<5)step++;else if(step===5&&kind==='fire')step=6;return state();}
  return Object.freeze({state,move,action});
 }
 return Object.freeze({KEY,shouldOffer,create});
});
