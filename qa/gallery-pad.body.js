async ()=>{
 const $=id=>document.getElementById(id),active=()=>document.activeElement.id||document.activeElement.tagName;
 const next=()=>new Promise(r=>requestAnimationFrame(r));
 const pad={index:0,id:'Gallery QA',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 const press=async index=>{
  Object.assign(pad.buttons[index],{value:1,pressed:true});await next();await next();
  Object.assign(pad.buttons[index],{value:0,pressed:false});await next();await next();
 };
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 CK.toMenu();CK.freeze(false);await next();
 $('tSettings').click();await next();$('sMusic').focus();
 await press(12);if(active()!=='mixMute')throw Error('Mute path '+active());
 await press(0);if($('mixMute').getAttribute('aria-pressed')!=='true')throw Error('Mute');
 await press(0);if($('mixMute').getAttribute('aria-pressed')!=='false')throw Error('Unmute');
 await press(13);
 const path=[active()];
 const start=$('sMusic').value;
 await press(15);const change=$('sMusic').value;await press(14);
 if(start===change||$('sMusic').value!==start)throw Error('Music adjustment');
 for(let i=0;i<20&&active()!=='SUMMARY';i++){await press(13);path.push(active())}
 if(!path.includes('controlsOpen')||!path.includes('scorePreview')||active()!=='SUMMARY')throw Error('Settings path '+path);
 await press(0);await press(13);
 if(active()!=='reportConsent'||$('reportConsent').checked)throw Error('Report focus '+active());
 await press(12);await press(0);if($('testing').open)throw Error('Report did not close');
 await press(12);await press(12);
 if(active()!=='controlsOpen')throw Error('Controls path '+active());
 await press(0);if($('controls').hidden)throw Error('Controls failed');
 await press(1);if(active()!=='controlsOpen')throw Error('Return focus '+active());
 await press(1);if($('menu').hidden)throw Error('Back failed');
 $('tHowto').click();await next();$('practiceStart').focus();await press(13);await press(0);
 const expanded=document.querySelectorAll('#howto details[open]').length;
 if(!expanded)throw Error('Help disclosure '+active());await press(0);
 await press(1);await next();$('tFriends').click();$('tParty').click();await next();
 if(!$('partyGo').disabled)throw Error('Empty party');
 await press(0);
 if($('partyGo').disabled||CK.partySeats()[0]?.dev!=='pad')throw Error('Pad join');
 await press(1);if(!$('partyGo').disabled)throw Error('Leave failed');if($('party').hidden)throw Error('B also left the menu '+active());
 await press(0);
 document.querySelector('#seats .leave').focus();await press(0);
 if(CK.partySeats().some(Boolean)||$('party').hidden)throw Error('Leave activated twice');
 const join=document.querySelector('[data-join=kb2]');join.click();await next();
 if(!join.disabled||CK.partySeats()[0]?.dev!=='kb2')throw Error('Second keyboard half '+JSON.stringify([join.disabled,CK.partySeats(),active()]));
 document.querySelector('#seats .leave').click();await next();
 if(join.disabled||!$('partyGo').disabled)throw Error('Release keyboard half');
 return {path,expanded,change,start,padJoined:true,clickJoin:true};
}