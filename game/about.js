/* Credits, licences, Privacy and Wipe the slate, at the end of Options.
   Only when Options is opened from the main menu: starting again in the middle
   of a match would lose it, and throw friends out of a room.

   NOT LEGAL ADVICE, AND NOT CHECKED BY A LAWYER. The Privacy words below were
   written to match what the code does on 24th December 2026. A qualified person
   must read them before the game goes in a shop. If the code changes, change
   the words: a new server, a relay, a leaderboard or anything that sends a
   report all count.
   The Windows game will already use a relay if whoever starts it names one in
   CK_TURN_URL (desktop/assets.cjs). We ship none, so Privacy does not mention it.
   The day we do, it must. */
((root,factory)=>{const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else{root.CKAbout=api;root.addEventListener('DOMContentLoaded',api.build);}})(globalThis,root=>{
 'use strict';
 // The one place the public address lives. scripts/rights-check.cjs --store fails until it is filled in.
 const CONTACT='[contact address needed]';

 // Names exactly as the makers write them on Meshy's community pages. release/RIGHTS-LEDGER.json has the links.
 const MAKERS={
  scenery:['meishancui','bigbro2236','Zahra','sohaibblemka123','t-rexy','arq.thompson','ccg3793','hiperc','cocodesigns','Allen_Chan','HeumanAntunes','22906','OG_Games','zak.t.thorpe'],
  cooks:[['Mabel','wis.domzcd'],['Alf','beingwallflower'],['Pip','ivan.morev']],
  walk:'bryarey'
 };
 const and=list=>list.slice(0,-1).join(', ')+' and '+list.at(-1);
 // [heading, then paragraphs; a list is a set of points]
 const CREDITS=[
  ['The kitchen','Custard Knights is made by Sparked FM Ltd. The knights, hens, bosses and arenas are drawn in Blender by our own scripts.'],
  ['With thanks',
   'These people put their models on Meshy\u2019s community pages for anyone to use. We took them into Blender and got them very messy.',
   ['Carts, crates, trees and one chicken coop: '+and(MAKERS.scenery)+'.',
    'The cooks: '+and(MAKERS.cooks.map(([cook,maker])=>maker+' ('+cook+')'))+'.',
    'The way a knight walks: '+MAKERS.walk+'.']],
  ['Made with AI tools',
   'Some of this game was made in advance with AI tools, then picked, fixed and put together by us. Nothing is made by AI while you play.',
   ['Music: Suno.',
    'The Herald: a stock voice from ElevenLabs.',
    'Models: Meshy. That means the shared ones above, plus our bakery seal, baker\u2019s hat, golden spoon, supper bell and guild gate.',
    'Three short story films: Higgsfield, from our own pictures.',
    'The game\u2019s icon: OpenAI\u2019s image tool.',
    'The first knight\u2019s shape: two early AI sketches, then a lot of Blender.',
    'The code, the drawing scripts and many of the words: written with help from Claude and Codex.']],
  ['Letters and parts',
   'The big letters are Lilita One by Juan Montoreano. The small ones are Nunito by The Nunito Project Authors. PeerJS, by Michelle Bu and Eric Zhang, joins two machines together. Kazuhiko Arase wrote the square you scan to join a room.',
   'Press Licences for the small print in full.']
 ];
 const PRIVACY=[
  ['Very little','We know next to nothing about you, and we like it that way. You do not sign up for anything, and there are no adverts and no trackers in the game.'],
  ['On your own, or on one sofa','Your saves, settings, names and scores stay on this device. The game does not send them to us or to anyone else. Wipe the slate, in Options on the main menu, clears them.'],
  ['In an online room',
   'The others in the room get your knight\u2019s name, outfit, moves and score. To join your machines together, the game also uses your room code and your internet address.',
   'Machines in a room talk straight to each other. So somebody in it with the right tools could see your internet address. Only share a code with people you trust, and pick a name you would not mind them reading.',
   'Two other companies help. PeerJS introduces the machines, and says it forgets you about a minute after you stop. A Google server tells your machine what its own address looks like from outside. We could not find how long Google keeps that. They may be outside the UK.',
   'We do not run those servers, and we keep nothing from your room. A friend\u2019s game may remember your name, and who beat whom, in its King\u2019s Ledger. We cannot reach that. You would have to ask them nicely.'],
  ['On somebody\u2019s battle server','Faction Front has a box for the address of a battle server. If you use it, your name, outfit, moves and any access key go to whoever runs that server. Their rules apply, not ours.'],
  ['The play report','Off unless you turn it on in Options. It stays on this device and is never sent. Turning it off deletes it.'],
  ['Where the game came from','If you play in a browser, the game comes from GitHub, which keeps a note of the internet addresses that visit. Steam has its own privacy notice for your account and anything you buy there.'],
  ['Why we may do this','You asked to play online, and it cannot be done without the things above.'],
  ['Your rights',
   'You can ask what we hold about you, ask us to correct it or delete it, or object. Write to Sparked FM Ltd at '+CONTACT+'.',
   'Not happy with our answer? The Information Commissioner\u2019s Office is at ico.org.uk.',
   'Last changed on 24th December 2026.']
 ];

 // Everything this game keeps on a device, by name. The browser copy shares its address
 // with other pages, so nothing is ever cleared that is not on this list.
 const KEYS=[
  'ck-name','ck-name2','ck-name3','ck-name4','ck-profile','ck-profile2','ck-profile3','ck-profile4','ck-progress','ck-collection',
  'ck-campaign-v1','ck-ledger-1','ck.front.honours.1','ck-oven-watch-1','ck-oven-watch-2','ck-oven-watch-3','ck-oven-records-1','ck-oven-records-2','ck-oven-kitchen','ck-cookbook-1','ck-finds-1',
  'ck-settings','ck-cfg','ck-controls-v1','ck-ride','ck-hits','ck-played','ck-taught','ck-onboarding-v1','ck.product-events.v1','ck.product-events.v1.consent','ck.shell.seq','ck-wiped'
 ],PASSING=['ck-loop-fault','ck-display-fault'];
 const GOES=[
  'Your knights: their names, houses and outfits.','Your Custard Coins, everything you have unlocked, and your goals.','The story, and any place you saved in it.','Horde: any saved watch, and all your records.',
  'Faction Front: your rank, seals and pennants.','The King\u2019s Ledger, so every grudge is forgotten.','Your options, keys and buttons, and the play report.'
 ];

 // False means the Windows save file would not go, so nothing here has been touched.
 async function wipe(){
  let gone;try{gone=await root.CKShell?.wipe?.();}catch{gone=false;}
  if(gone===false)return false;
  for(const [store,keys] of [['localStorage',KEYS],['sessionStorage',PASSING]])for(const key of keys)try{root[store].removeItem(key);}catch{}
  // A second tab still remembers it all, so it has to start again as well.
  try{root.localStorage.setItem('ck-wiped','1');root.localStorage.removeItem('ck-wiped');}catch{}
  leave();return true;
 }
 // The page tidies up as it leaves, and would write some of it back.
 function leave(){root.Storage.prototype.setItem=()=>{};root.location.reload();}
 root.addEventListener?.('storage',e=>{if(e.key==='ck-wiped'&&e.newValue)leave();});

 const doc=root.document,$=id=>doc.getElementById(id);
 let open='',from='';
 function make(tag,props={},...inside){const el=doc.createElement(tag);Object.assign(el,props);el.append(...inside);return el;}
 const button=(id,text,go,back)=>{const b=make('button',{id,type:'button',className:'btn',textContent:text});b.addEventListener('click',go);if(back)b.setAttribute('data-back','');return b;};
 const words=parts=>parts.flatMap(([title,...body])=>[make('h3',{textContent:title}),...body.map(x=>Array.isArray(x)?make('ul',{},...x.map(textContent=>make('li',{textContent}))):make('p',{textContent:x}))]);
 // A screen laid over Options. The page's own menu keys and pads work on whatever says it is modal,
 // and its Back is whatever has data-back.
 function sheet(id,title,buttons,...body){
  const name=make('h2',{id:id+'Title',className:'logo sm',textContent:title}),box=make('div',{id,className:'overlay about',hidden:true},make('div',{className:'panel'},make('div',{className:'head'},name,...buttons),...body));
  for(const [k,v] of [['role','dialog'],['aria-modal','true'],['aria-labelledby',name.id]])box.setAttribute(k,v);
  $('settings').parentElement.append(box);
 }
 // Back is always the one already chosen, so pressing twice by accident wipes nothing.
 function show(id,chosen=id+'Back'){
  if(open)$(open).hidden=true;
  open=id;$(id).hidden=false;$('settings').inert=true;$(id).querySelector('.panel').scrollTop=0;$(chosen).focus({preventScroll:true}); // Long ones open at the first line, not at the button.
 }
 function shut(){
  if(!open)return;
  $(open).hidden=true;open='';$('settings').inert=false;$(from).focus();
 }
 const opener=(id,text,sheet)=>button(id,text,()=>{from=id;show(sheet);});
 async function licences(){
  const page=$('licenceText');show('aboutLicences');if(page.textContent)return;
  try{const got=await root.fetch('vendor/THIRD-PARTY-NOTICES.txt');if(!got.ok)throw Error(got.status);page.textContent=await got.text();}
  catch{page.textContent='';$('licenceMiss').hidden=false;return;}
  $('licenceMiss').hidden=true;
 }
 async function reallyWipe(){
  const both=[$('aboutSureGo'),$('aboutSureBack')];for(const b of both)b.disabled=true;$('aboutSureSaid').textContent='Wiping\u2026';
  if(await wipe())return;
  for(const b of both)b.disabled=false;both[1].focus();
  $('aboutSureSaid').textContent='The save file on this PC would not go, so all your progress is still here. Quit, start the game again and have another try.';
 }
 function build(){
  if(!$('settings')||$('about'))return;
  const part=make('section',{id:'about',hidden:true},make('h3',{textContent:'About'}),
   make('div',{className:'row'},opener('aboutCreditsOpen','Credits and licences','aboutCredits'),opener('aboutPrivacyOpen','Privacy','aboutPrivacy'),opener('aboutWipeOpen','Wipe the slate','aboutWipe')));
  $('settings').querySelector('.panel').append(part);
  sheet('aboutCredits','Credits',[button('aboutLicencesOpen','Licences',licences),button('aboutCreditsBack','Back',shut,true)],...words(CREDITS),make('p',{className:'note',textContent:'Thank you for playing. The chickens did all their own stunts.'}));
  sheet('aboutLicences','Licences',[button('aboutLicencesBack','Back',()=>show('aboutCredits','aboutLicencesOpen'),true)],make('p',{id:'licenceMiss',hidden:true,textContent:'The licences would not open. They are in the game\u2019s own files, at vendor/THIRD-PARTY-NOTICES.txt.'}),make('pre',{id:'licenceText'}));
  sheet('aboutPrivacy','Privacy',[button('aboutPrivacyBack','Back',shut,true)],...words(PRIVACY));
  const keep=(id,textContent)=>Object.assign(button(id,textContent,shut,true),{className:'btn big'}),shell=root.CKShell?.wipe;
  const told=make('p',{id:'aboutSureSaid',className:'note'});told.setAttribute('role','status');
  sheet('aboutWipe','Wipe the slate',[],
   make('p',{textContent:'This clears Custard Knights off this device and starts it again, as if you had only just walked in. All of this goes:'}),
   make('ul',{},...[...GOES,...shell?['The save file on this PC, and its spare copies.']:[]].map(textContent=>make('li',{textContent}))),
   make('p',{textContent:'What stays: any backup you have exported, '+(shell?'the crash notes, ':'')+'and your name in a friend\u2019s ledger. To keep your coins, outfits and story, press Export progress backup in the Wardrobe first.'}),
   make('div',{className:'row'},keep('aboutWipeBack','Keep everything'),button('aboutWipeGo','Wipe the slate',()=>{told.textContent='';show('aboutSure');})));
  sheet('aboutSure','Are you quite sure?',[],
   make('p',{textContent:'There is no undo. We never had a copy of any of it, so nobody can give it back.'}),
   make('div',{className:'row'},button('aboutSureGo','Yes, wipe everything',reallyWipe),keep('aboutSureBack','No, keep it all')),told);
  $('tSettings').addEventListener('click',()=>{part.hidden=false;});
  $('matchOptions').addEventListener('click',()=>{part.hidden=true;});
  // If the game shows something else, this goes with the Options it was opened from.
  new root.MutationObserver(()=>{if($('settings').hidden)shut();}).observe($('settings'),{attributes:true,attributeFilter:['hidden']});
 }
 return {CONTACT,MAKERS,CREDITS,PRIVACY,KEYS,PASSING,wipe,build};
});
