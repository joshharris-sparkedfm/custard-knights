/* The Great Pudding War: authored encounters, independent spoons and local saves. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CKCampaign=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const W=typeof module==='object'&&module.exports?require('./warnings.js'):globalThis.CKWarnings;
 const Channel=typeof module==='object'&&module.exports?require('./channel-support.js'):globalThis.CKChannelSupport;
 const difficulties={easy:{label:'Easy',pace:.8},medium:{label:'Medium',pace:1},hard:{label:'Hard',pace:1.18},steve:{label:'STEVE',pace:1.4}};
 const KEY='ck-campaign-v1';
 // Remember the defended station at victory, even if the player later revisits the supply room.
 const suppers=Object.freeze({
  'alf-kept':{dish:'orders',speaker:'Alf',text:'Your flour. Bran’s boy made the rolls.',result:'Alf kept the flour dry.',Alf:'I’ve taught Bran’s boy to bake. He made you something.',Pip:'He made twelve. Steve ate nine.'},
  'alf-lost':{dish:'soupDish',speaker:'Alf',text:'Pip stretched one onion to feed us all.',result:'Alf lost the flour.',Alf:'That last sack burst. Couldn’t see my hand in front of my face.',Pip:'I followed the white footprints. Found him under the table.'},
  'pip-kept':{dish:'custardDish',speaker:'Pip',text:'Your last bucket saved the custard. Taste.',result:'Pip saved the cooling water.',Alf:'Pip carried the last bucket on her own. Don’t tell her I saw.',Pip:'I put your bowl by the window. You like the skin, don’t you?'},
  'pip-lost':{dish:'soupDish',speaker:'Pip',text:'Bucket’s empty. Alf brought soup instead.',result:'Pip lost the cooling water.',Alf:'Pip went back for the bucket. I went back for Pip.',Pip:'I heard Alf shouting my name. I let go of the handle.'}
 });
 function supper(save){return Object.hasOwn(suppers,save.ovenMemory)?suppers[save.ovenMemory]:null;}
 const crossingGuard=Object.freeze({name:'Bran',role:'Rice crossing guard',shield:'cream diagonal stripe'});
 const nodes=[
  {id:'banquet',title:'The Uninvited Guest',region:'Custardia',map:'courtyard',at:[10,70],requires:[],objective:'Break the pantry barricade, escort the cooks and pull Pip free before the door shuts.',spoons:['Escape through the pantry','Finish without being bonked','Escape within 90 seconds'],tip:'Swing at the wooden barricade. Walk near each cook to lead them out; stay close. Hold the pantry. At Pip, release Swing, then hold it to put down your sword and pull.',bonked:'Guards lift their swords before they swing. Block, then Swing back.',dialogue:['Recruit: One night guarding the Spoon. Then I get my spurs.','Rice King: Six guests. Clear that seventh place.','Pip: Wait. There’s a hand under the cloth.'],outro:['Pip: You put your sword down.','Recruit: I needed both hands to pull you through.','Pip: I tore your sleeve.','Sir Stirling: The king struck your name off the list.','Recruit: Pip, look at me. I’d put it down again.'],limit:180},
  {id:'puddings',title:'The Last Oven',region:'Custardia',map:'courtyard',at:[25,52],requires:['banquet'],objective:'Bonk the raiders before they smash the puddings.',spoons:['Beat both waves with a pudding left','Keep all three puddings whole','Block three attacks'],tip:'Red “Save Alf” sign? Bonk that raider before the bar fills.',dialogue:['Mabel: That’s a Rice Pudding siege bowl. Pointed at my ovens.','Alf: We sent them thirty sacks of flour. I loaded the cart.','Pip: Then why did their children come here for breakfast?'],outro:['Alf: Rind signed for thirty sacks of flour. None reached the ovens.','Mabel: Find Bran at the cooling channel. He counted the carts.'],limit:210},
  {id:'guard',title:'The Borrowed Shield',region:'Rice border',map:'courtyard',at:[40,65],requires:['puddings'],objective:'Block Bran’s blows three times to fool the sentries, or defeat him to cross.',spoons:['Open the crossing','Fool the sentries or land a heavy or bash','Finish without being bonked'],tip:'Face Bran. Block as his spoon lifts, then let your guard refill. Three clashes fool the sentries. A heavy swing can break through instead.',dialogue:['Bran: Rind’s got my son. If I open the service crossing, he keeps him.','Recruit: That’s Mum’s baking tray. She sent me to find you.','Bran: His men are watching. Make it look like a fight.'],outro:['Bran: Mabel met me halfway with a loaf. I gave Rind half. Now he’s got thirty sacks and my boy.','Bran: I’ll take the winch. Cross the channel bridge. Biscuit practice is optional.'],limit:180},
  {id:'biscuit',title:'The Biscuit Test',region:'Optional training',map:'courtyard',at:[45,24],requires:['guard'],optional:true,objective:'Reflect three training arrows by facing the archer and blocking.',spoons:['Reflect three arrows','Reflect five arrows before leaving','Finish without being bonked'],tip:'Face the archer and release Block between shots so your guard refills. Reflections count on contact.',dialogue:['Biscuit Keeper: Optional lesson. I need three arrows back.','Recruit: Where did you lose them?','Biscuit Keeper: I haven’t fired them yet. Face me. Hold your shield up.','Recruit: That’s a biscuit!'],outro:['Biscuit Keeper: Take the big one for Bran’s boy. Tell him to eat round the pointy bits.'],limit:180},
  {id:'bridge',title:'Half a Bun',region:'Custardia',map:'frost',at:[56,53],requires:['guard'],objective:'Cross the cooling channel. Reach three dry landings, then hold the service approach for three seconds.',spoons:['Capture the far end','Cross without falling','Use a dash to cross a marked gap'],tip:'Dash straight over the water at a marked gap, or walk round the dry edge. Gold landings save your place. Stop at the north saucer to share a bun if you like.',dialogue:['Sir Stirling: Hear the birds? I’ve worked here thirty years. First time I’ve heard them.','Recruit: Rind’s chained the wheel. How do we get across?','Sir Stirling: See the flour on the dry boards? Follow those little feet.'],outro:['Sir Stirling: I saw you pull Pip out with your bare hands.','Recruit: She stitched my sleeve up. The stitches spell Pip.'],limit:210},
  {id:'stirling',title:'The Millers’ Price',region:'Custardia',map:'courtyard',at:[68,67],requires:['bridge'],objective:'Escort the cart. Block Captain Whisk three times to win her over, or beat her. Hold the tools.',spoons:['Open the service access','Parry at least one attack','Finish without being bonked'],tip:'Walk beside the cart and stay close to move it forward. Block three swings at the striped gate to show Whisk the tools, or fight. Keep the yard clear for eight seconds.',dialogue:['Sir Stirling: My millers are trapped. I’ll take the north lane.','Recruit: Our tool cart. Why’s your shield raider guarding it?','Sir Stirling: She thinks we cut the water. Hold the tools.'],outro:['Sir Stirling: Three knocks. That’s a miller’s distress call.','Steve: BAWK!','Recruit: That’s our breakfast call. Steve?'],limit:300},
  {id:'steve',title:'A Very Bad Horse',region:'Custardia',map:'courtyard',at:[80,44],requires:['stirling'],objective:'Free Steve, collect the golden egg, then ride three service gates to the siege-bowl winch.',spoons:['Release and ride Steve','Ride the route within 60 seconds of opening the cage','Finish without being bonked'],tip:'Break the cage and take the egg. Dash through a pair of bells to recharge your dash. Lost Steve? Look for the egg at the cage or follow the biscuit crumbs.',dialogue:['Recruit: Bakery scraps again? Steve, you saw him tie the string.','Steve: Bawk.','Sir Stirling: Break the lock. Take the egg. Three gates to the winch.','Recruit: Has anybody taught him to stop?'],outro:['Recruit: Bran’s striped shield! Bakery scraps by the winch.','Sir Stirling: Rind got to him first.'],limit:210},
  {id:'rind',title:'The Seventh Place',region:'Rice Pudding Kingdom',map:'courtyard',at:[91,65],requires:['steve'],objective:'Defeat Rind, free Bran, then clear the sluice jam and operate the winch to divert the bowl away from home.',spoons:['Defeat Rind and divert the siege bowl','Make Rind’s sweep strike one of his shield guards','Win without being bonked'],tip:'Dash out of the glowing cracks. Swing while his spoon is stuck. His wide sweep can hit his own guards.',dialogue:['Marshal Rind: Last winter I fed the town. I buried six soldiers.','Recruit: You locked up the flour. And Bran’s boy?','Marshal Rind: I let him go. His father fed my prisoners.','Recruit: He split his last loaf with you, Rind. Give me the keys. Mum’s kept your place.'],outro:['Mabel: The cooling channel is open. The ovens are safe!','Bran’s son: Dad! I brought two.','Bran: One for me. Who gets the other?','Bran’s son: Him. On the winch side.','Recruit: Come on, Rind. We all go home.'],limit:360}
 ];
 // One short line beside the counter, which already says what to press.
 // The whole plan stays in the chapter details.
 const starts=Object.freeze({
  banquet:'Get the cooks out!',guard:'Wait for his spoon to lift.',biscuit:'Face the archer.',bridge:'Hop the water, or walk round the edge.',
  stirling:'Stay close to keep it moving.',steve:'Somebody get that chicken out.',rind:'Swing when his spoon gets stuck.'
 });
 const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
 const factions=[{name:'Custard Knights',text:'You guard Custardia’s kitchens. Your first post is the supper table. Your family runs the bakery below it.'},{name:'Rice Pudding',text:'Marshal Rind locked the flour stores. Bran, his bridge guard, has a child on the wrong side of the gate.'},{name:'Angel Delight',text:'The cloud mills need the same water as your ovens. Their ambassador saved a seventh supper tray for the mill hands.'},{name:'Wobbling Court',text:'The Jelly Marshes have never taken a firm position.'},{name:'Crumble miners',text:'The topping is the important part.'},{name:'Lord Skin',text:'A creeping membrane from every pudding nobody stirred.'}];
 const count=n=>Number.isFinite(n)?Math.max(0,Math.min(100000,Math.floor(n))):0;
 const checkpointPhases=Object.freeze({stirling:Object.freeze([1,2]),rind:Object.freeze([1,2,3])});
 const checkpointLabel=cp=>cp?({stirling:{1:'Clear service access',2:'Hold the tools'},rind:{1:'Shield wall',2:'Soldier rescue',3:'Divert the siege bowl'}}[cp.id]||{})[cp.phase]||'Saved checkpoint':'';
 function normalize(raw){
  raw=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};const results={};
  for(const n of nodes){const r=raw.results&&raw.results[n.id];if(r&&typeof r==='object')results[n.id]={spoons:[0,1,2].map(i=>!!(Array.isArray(r.spoons)&&r.spoons[i]===true)),attempts:count(r.attempts),best:Number.isFinite(r.best)&&r.best>=0?Math.min(3600,r.best):null,assisted:r.assisted===true};}
  const checkpoint=raw.checkpoint&&Object.hasOwn(checkpointPhases,raw.checkpoint.id)&&checkpointPhases[raw.checkpoint.id].includes(raw.checkpoint.phase)?{id:raw.checkpoint.id,phase:raw.checkpoint.phase}:null;
  if(checkpoint?.id==='stirling'&&checkpoint.phase===2&&raw.checkpoint.persuaded===true)checkpoint.persuaded=true;
  return {version:1,results,...(results.stirling?.spoons[0]&&['joined','beaten'].includes(raw.whisk)?{whisk:raw.whisk}:{}),...(results.guard?.spoons[0]&&['staged','hurt'].includes(raw.bran)?{bran:raw.bran}:{}),...(results.puddings?.spoons[0]&&typeof raw.ovenMemory==='string'&&supper(raw)?{ovenMemory:raw.ovenMemory}:{}),...(results.banquet?.spoons[0]&&['alf','pip'].includes(raw.promise)?{promise:raw.promise}:{}),...(raw.sharedBun===true&&results.bridge?.spoons[0]?{sharedBun:true}:{}),selected:byId[raw.selected]?raw.selected:'banquet',assist:raw.assist===true,difficulty:Object.hasOwn(difficulties,raw.difficulty)?raw.difficulty:'medium',checkpoint,receipts:[...new Set((Array.isArray(raw.receipts)?raw.receipts:[]).filter(x=>typeof x==='string'&&x.length<=120))].slice(-128)};
 }
 function unlocked(save,id){const n=byId[id];return !!n&&n.requires.every(p=>save.results[p]&&save.results[p].spoons[0]);}
 function next(save){return nodes.find(n=>!n.optional&&unlocked(save,n.id)&&!(save.results[n.id]&&save.results[n.id].spoons[0]))||null;}
 const both=(x,y)=>({spoons:x.spoons.map((s,i)=>s||y.spoons[i]),attempts:Math.max(x.attempts,y.attempts),best:x.best===null?y.best:y.best===null?x.best:Math.min(x.best,y.best),assisted:x.assisted||y.assisted});
 function merge(rawA,rawB){const a=normalize(rawA),b=normalize(rawB),save=normalize(a);for(const n of nodes){const x=a.results[n.id],y=b.results[n.id];if(!y)continue;save.results[n.id]=x?both(x,y):y;}if(b.sharedBun)save.sharedBun=true;if(b.whisk&&(!save.whisk||b.whisk==='joined'))save.whisk=b.whisk;if(b.bran&&(!save.bran||b.bran==='staged'))save.bran=b.bran;if(!save.ovenMemory&&b.ovenMemory)save.ovenMemory=b.ovenMemory;if(!save.promise&&b.promise)save.promise=b.promise;save.receipts=[...new Set([...a.receipts,...b.receipts])].slice(-128);save.checkpoint=[a.checkpoint,b.checkpoint].find(cp=>cp&&unlocked(save,cp.id)&&!(save.results[cp.id]&&save.results[cp.id].spoons[0]))||null;save.selected=(next(save)||byId[a.selected]).id;return save;}
 function award(raw,id,run){const save=normalize(raw),n=byId[id];if(!n||!unlocked(save,id)||!run||typeof run.receipt!=='string'||!run.receipt||save.receipts.includes(run.receipt))return {save,added:[],applied:false};
  const prior=save.results[id]||{spoons:[false,false,false],attempts:0,best:null,assisted:false};const earned=Array.isArray(run.spoons)?run.spoons.map(x=>x===true):[];const added=[];
  const spoons=prior.spoons.map((s,i)=>{if(!s&&earned[i])added.push(i);return s||earned[i];});const won=earned[0]===true;
  save.results[id]={spoons,attempts:prior.attempts+1,best:won&&Number.isFinite(run.elapsed)?(prior.best===null?run.elapsed:Math.min(prior.best,run.elapsed)):prior.best,assisted:prior.assisted||(won&&run.assisted===true)};
  save.receipts.push(run.receipt);save.receipts=save.receipts.slice(-128);if(won){if(save.checkpoint&&save.checkpoint.id===id)save.checkpoint=null;save.selected=(next(save)||n).id;}return {save,added,applied:true};
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 // Score the same finite list every frame. A player crossing the centre
 // should not flip a readable instruction to the other side of the action.
 function cuePosition(o,w,actors,player,scene,covered){
  // Witnesses and delivery crews render in front of the field but deliberately
  // do not participate in physics. Reserve their silhouettes for text as well.
  if(scene?.rescue){
   const {rind,guard}=scene.rescue,cart=scene.finale?.tools;
   actors=[...actors,rind,guard];
   if(cart)actors.push(cart,...[80,140,200].map(dx=>({x:cart.x-dx,y:690})));
  }
  let best=Infinity,place;
  for(const side of [-1,1])for(const dy of [52,-47,100,-98]){
   const x=o.x+side*(w+84),y=o.y+dy;
   let score=Math.abs(dy-(player?.fx?.steve&&o.y>510?-47:52))*.001;
   if(x-w<53||x+w>1227||y<153||y>713)continue;
   if(covered?.(x,y,w))score+=50;
   for(const e of actors){
    // Your own ring reaches further down than your boots, and it is drawn over the words.
    if(!living(e)||Math.abs(x-e.x)>w+57||y<e.y-(e.fx?.steve?226:136)||y>e.y+(e===player?50:31))continue;
    score+=e===player?20:1;
   }
   if(score<best){best=score;place={x,y,side};}
  }
  return place||{x:640,y:690,side:o.x<640?1:-1};
 }
 const boundedDraw=seconds=>Math.min(1,Math.max(0,1-seconds/.69));
 const living=e=>e&&!e.dead&&!(e.falling>0);
 const noInput=()=>({mx:0,my:0,atk:false,dash:false,block:false,faceTo:null});
 function create(options={}){
  const storage=options.storage===undefined?(typeof localStorage!=='undefined'?localStorage:null):options.storage;
  let left=null; // What the store held when this copy of the game last read it or wrote it.
  const stored=()=>{try{return storage?storage.getItem(KEY):null;}catch{return left;}};
  const read=text=>{try{return normalize(JSON.parse(text||'{}'));}catch{return normalize({});}};
  let save=read(left=stored());
  let run=null,engine=null,serial=0,saveError=false;
  function persist(){try{if(storage){storage.setItem(KEY,JSON.stringify(save));left=stored();}saveError=!storage;}catch{saveError=true;}options.onSave&&options.onSave(save,saveError);}
  // Story may be open in another window too. Whatever that one has won goes in before this one adds to it, so a loss here
  // never wipes out a win there. The fight on this screen keeps its own checkpoint and settings. A wipe is a wipe.
  function others(){
   const now=stored();if(now===left)return;left=now;
   if(now===null){save=normalize({});if(run)run.banked=null;return;}
   const mine=save,here=run?.status==='playing';save=saveError?merge(read(now),mine):read(now);
   if(!here)return;
   save.assist=mine.assist;save.difficulty=mine.difficulty;
   if(mine.checkpoint?.id===run.node.id)save.checkpoint=mine.checkpoint;
  }
  function select(id){others();if(unlocked(save,id)){save.selected=id;persist();return true;}return false;}
  function assist(value){others();save.assist=!!value;persist();}
  // Assistance guards what the Last Oven puts at risk: its puddings. It grows
  // a step with each lost try, to four at most, and is nothing when it is off.
  // Until the first win the save already counts the tries.
  let ovenLosses=0;
  function ovenHelp(){
   if(!save.assist)return 0;
   const past=save.results.puddings;
   return 1+Math.min(3,past?.spoons[0]?ovenLosses:past?.attempts||0);
  }
  // Two raiders come at once. With help the second hangs back, and in the end
  // waits until the first is down.
  function raiders(first,second){
   first();const wait=[0,4,8][run.help]??Infinity;
   if(wait)run.reserve={at:run.elapsed+wait,send:second};else second();
  }
  function difficulty(value){others();save.difficulty=Object.hasOwn(difficulties,value)?value:'medium';persist();}
  function pace(){return difficulties[run.difficulty].pace;}
  // On a touch screen one thumb swings, blocks and dashes. It cannot block a guard and dash away from
  // Rind in the same moment. So by touch his guards take turns, they wait while he lifts the big
  // spoon, and every warning lasts a little longer.
  function oneThumb(){return run.node.id==='rind'&&run.phase===1&&!!engine.byTouch?.();}
  function mustWait(e,windup){
   const b=run.boss;
   return b.step==='warn'||b.step==='stalk'&&b.timer<windup+.05||
    run.g.ents.some(o=>o!==e&&o.campaignRole==='shield'&&living(o)&&(o.campaignTell||run.elapsed-o.windRelease<.6));
  }
  function checkpoint(phase){others();save.checkpoint={id:run.node.id,phase};
   if(run.node.id==='stirling'&&phase===2&&run.persuaded)save.checkpoint.persuaded=true;
   persist();}
  // A beginner needs the key as well as the word: "Dash (Shift) over the water".
  // Touch buttons already wear these names, so there the plain word is enough.
  function named(text){
   const seen=new Set();
   return !text||!engine?.controlLabel?text:text.replace(/\b(Swing|Dash|Block)\b/g,word=>{
    const key=seen.has(word)?'':engine.controlLabel({Swing:'atk',Dash:'dash',Block:'block'}[word]);
    seen.add(word);return key?word+' ('+key+')':word;
   });
  }
  function clearWarning(key){const full='campaign:'+run.node.id+':'+key;if(engine.clearBanner)engine.clearBanner(full);else if(run.g.banner?.key===full)run.g.banner=null;}
  function banner(title,sub,{kind='objective',key=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,60),duration=3,cue=kind==='hazard'?'alarm':null}={}){
   const b={title,sub:named(sub),col:'#FFD23F',t:duration,max:duration},full='campaign:'+run.node.id+':'+key;
   // A completed campaign phase makes its previous objective obsolete.
   if(kind==='objective'&&run.g.banner?.kind==='objective'&&run.g.banner.key.startsWith('campaign:'))clearWarning(run.g.banner.key.split(':').slice(2).join(':'));
   let shown;
   if(engine.showBanner)shown=engine.showBanner(b,kind,full,cue);else run.g.banner=W.offer(run.g.banner,{...b,kind,key:full}).banner;
   if(shown!==false)run.note={key:full,sub};
  }
  function spawn(role,x,y,hp=3,name){const g=run.g;const angel=run.node?.id==='stirling'||role==='stand-raider'&&run.wave===2;const e=engine.makeKnight({id:g.ents.length,house:angel?'angel':'rice',name:name||(angel?'Angel mill guard':'Rice raider'),human:0,team:'blue',x,y,color:angel?'#ff92b6':'#CFE6FF',plume:'#FFD23F',hp,campaignMaxHp:hp,campaignRole:role,springCd:0,portalCd:0,holdT:0,charge:0,dashAtkT:0,blockAge:99,bashCd:0,hitLock:0,guardLock:0,whiffT:0,spawnAt:g.clock,atkWas:false,comboT:-9,protect:1,inv:1,kit:{helm:'great',plume:'feather',metal:'steel'},ai:{parryOk:false},fx:{},lvl:{}});g.ents.push(e);return e;}
  function freshArena(g,node){
   const player=g.ents.find(e=>e.human&&!e.netId)||g.ents[0];player.human=1;player.house='custardia';player.team='red';player.netId=null;player.chick=false;player.hp=save.assist?5:3;player.campaignMaxHp=player.hp;player.x=180;player.y=440;player.face=0;player.fx={};player.lvl={};player.carry=null;player.protect=2;player.inv=2;
   g.ents=[player];g.mode='campaign';g.campaign=true;g.demo=false;g.over=false;g.campaignInterlude=false;g.campaignRescuePaused=false;g.time=node.limit;g.clock=0;g.chaos=0;g.chaosRate=1e12;g.tierShown=0;g.spawnT=1e12;g.mayhemAt=1e12;g.norrAt=1e12;g.steveDone=true;g.ev=null;g.mayhem=null;g.pickups=[];g.proj=[];g.pads=[];g.holes=[];g.bananas=[];g.mines=[];g.bees=[];g.bombs=[];g.flock=[];
  }
  function grid(g){g.grid=Array.from({length:18},(_,r)=>Array.from({length:32},(_,c)=>r===0||r===17||c===0||c===31?'#':'.'));g.crateHp={};g.floor=[];g.portals=[];g.flows.clear();g.spawns=[{x:180,y:440},{x:1100,y:440}];g.left=[g.spawns[0]];g.right=[g.spawns[1]];g.spawnCands=[];g.spawnUsed=new Map();}
  function rebuild(){const g=run.g;g.floor=[];for(let r=1;r<17;r++)for(let c=1;c<31;c++)if(g.grid[r][c]==='.')g.floor.push({x:c*40+20,y:80+r*40+20});engine.redraw&&engine.redraw();}
  function cage(c,r,label){const g=run.g;g.grid[r][c]='x';g.crateHp[r*32+c]=3;run.cage={c,r,x:c*40+20,y:80+r*40+20,label};rebuild();}
  function cancelStandAttack(e){if(e.standWarningKey)clearWarning(e.standWarningKey);e.standWarningKey=null;e.standTimer=0;e.standTarget=null;run.warnings=run.warnings.filter(w=>w.actor!==e.id);}
  function supportPhase(phase){
   const g=run.g;run.phase=phase;run.phaseT=0;g.ents=g.ents.slice(0,1);g.proj=[];run.warnings=[];run.contested=false;run.player.hp=run.player.campaignMaxHp;run.player.inv=1;run.player.vx=run.player.vy=0;run.hold=0;
   // Support actors are scripted scenery: never hostile entities or KO targets.
   run.support=run.support||{x:360,y:300,pursuerX:140,blocked:0,flash:0,covering:true};
   run.tools={x:phase===0?340:720,y:440,delivered:phase>0,waiting:true};
   run.accessClear=phase===2;run.serviceOpen=false;Channel.access(g,false);rebuild();
   if(phase===0){banner('BRING THE TOOLS','Walk beside the cart to move it.');}
   if(phase===1){
    run.clashes=0;
    run.whisk=spawn('shield',780,440,3,'Captain Whisk');
    run.whisk.kit.helm='crest';
    banner('CAPTAIN WHISK','Whisk: Let me see that cart. If there’s so much as a match in there…');checkpoint(1);
   }
   if(phase===2){run.zone={x:720,y:440,r:85,label:'Hold the tools'};spawn('raider',600,330,2,'Service pursuer');if(!run.persuaded)spawn('raider',600,550,2,'Service pursuer');
    banner(run.persuaded?'WHISK JOINS YOU':'HOLD THE TOOLS',run.persuaded?'Whisk: Spanners. You came to fix it. I’ll take the south gate.':'Stirling: The king ordered me to burn my mill. Here’s what I think of his order.');
    checkpoint(2);}
  }
  function supportTick(dt,enemies){
   const s=run.support;
   s.flash=Math.max(0,s.flash-dt);s.pursuerX+=dt*80;
   if(s.pursuerX>=s.x-48){
    // This scheduled pursuer is intercepted before joining the combat arena.
    // Stirling keeps the separate north entrance shut throughout all stages.
    if(s.covering){s.blocked++;s.flash=.7;}else spawn('raider',400,300,2,'North lane pursuer');
    s.pursuerX=140;
   }
   if(run.phase===0){
    run.tools.waiting=distance(run.player,run.tools)>105;
    if(!run.tools.waiting)run.tools.x=Math.min(720,run.tools.x+dt*90);
    if(run.tools.x>=720)supportPhase(1);
   }else if(run.phase===1&&(enemies.length===0||run.clashes>=3)){
    run.persuaded=!!(living(run.whisk)&&run.clashes>=3);
    supportPhase(2);
   }
   else if(run.phase===2){
    run.contested=enemies.some(e=>distance(e,run.zone)<110);
    run.hold=distance(run.player,run.zone)<run.zone.r&&!run.contested?Math.min(8,run.hold+dt):0;
    if(run.hold>=8){run.serviceOpen=true;Channel.access(run.g,true);rebuild();finish(true);}
   }
  }
  // A cook can interrupt a windup but never deals damage or earns a KO.
  function scatter(e,dx,dy,seconds){
   const d=Math.hypot(dx,dy)||1;
   clearTell(e);
   Object.assign(e,{swing:0,charge:0,holdT:0,atkBuf:0,atkWas:false,blocking:false,
    combatTimer:0,stun:Math.max(e.stun||0,seconds),vx:dx/d*300,vy:dy/d*300});
  }
  function spill(cook,x,y){
   run.spill={cook,x,y,at:run.elapsed};
  }
  function bossPhase(phase){
   clearWarning('boss-tell');run.phase=phase;run.boss.phase=phase;run.boss.step='stalk';
   run.boss.timer=2.4;run.boss.blocking=false;run.boss.target=null;
   if(phase!==1)return;
   spawn('shield',800,320,2,'Shield guard');
   const guard=spawn('shield',800,560,2,'Shield guard');
   // Use the defended station recorded at victory. Replaying the errand
   // can change the next promise without changing this result.
   const cook=save.ovenMemory==='pip-kept'?'Pip':save.ovenMemory==='alf-kept'?'Alf':null;
   if(cook)run.aid={cook,guard,start:run.elapsed,x:968,y:615};
   checkpoint(1);
   banner('THE SHIELD WALL',cook?cook+': You saved my '+(cook==='Pip'?'bucket':'flour')+'! Make Rind hit his other guard.':'Make his wide sweep hit his own guards.');
  }
  function aidTick(){
   const a=run.aid;
   if(!a||a.done||run.elapsed-a.start<1.35)return;
   a.done=true;
   const e=a.guard;
   if(!living(e))return;
   spill(a.cook,e.x,e.y);
   if(!(e.inv>0||e.protect>0||e.dashT>.06))scatter(e,e.x-a.x,e.y-a.y,1.6);
  }
  function clearRescueCombat(){
   const g=run.g;
   if(engine.clearBanner)engine.clearBanner();else g.banner=null;
   run.warnings=[];run.effects=[];run.aid=null;run.spill=null;
   for(const h of g.holes)if(h.open&&g.grid[h.r]?.[h.c]==='o')g.grid[h.r][h.c]='.';g.holes=[];g.flows.clear();
   for(const key of ['proj','bombs','mines','bees','flock','bananas','pickups'])g[key]=[];
   g.ev=null;g.mayhem=null;g.rareEvent=null;g.shake=0;g.punch=0;
   for(const e of g.ents){
    Object.assign(e,{swing:0,stun:0,slip:0,goo:0,falling:0,charge:0,holdT:0,atkBuf:0,dashBuf:0,dashT:0,dashAtkT:0,atkWas:false,blocking:false,hitSet:[],hitDone:true,crateHit:true,vx:0,vy:0,wpn:null,weaponLevels:{},fx:{},lvl:{},campaignTell:false,campaignWindup:0,target:null});
    if(!e.human){e.dead=true;e.falling=0;e.respawn=Infinity;}
   }
  }
  function rescue(reconstruct=false){
   const g=run.g;run.phase=2;run.phaseT=0;clearRescueCombat();run.boss.step='defeated';run.boss.timer=0;
   // Keep the encounter clock finite and held only in this safe phase. This
   // is not quietStory: movement and real sword hits still reach the membrane.
   g.campaignRescuePaused=true;
   // The defeated marshal is now a witness. Keep him clear of the live
   // player, the winch and the cuttable tile, even after a KO by the east wall.
   const clearSide=run.player.y>500?280:558;
   run.rescue={clock:g.time,freed:false,walkT:0,settled:false,guard:{x:900,y:420,name:crossingGuard.name},rind:{x:clearSide===280?767:1100,y:clearSide,name:'Marshal Rind',supporting:false}};
   run.player.hp=run.player.campaignMaxHp;run.player.inv=2;run.player.protect=2;
   if(reconstruct){run.player.x=720;run.player.y=520;}
   cage(22,8,'Old pudding skin · Bran trapped');checkpoint(2);
   banner('BRAN IS TRAPPED','Rind: I gave the order. Get Bran free and I’ll take his place.');
  }
  function rescueTick(dt){
   const s=run.rescue;if(!s.freed)return;s.walkT+=dt;
   const walk=(actor,x,y,speed)=>{const d=distance(actor,{x,y}),step=Math.min(d,dt*speed);if(d){actor.x+=(x-actor.x)/d*step;actor.y+=(y-actor.y)/d*step;}return d<=step;};
   const guardClear=walk(s.guard,980,520,100);
   // Rind watches Bran step away from the cut skin before joining his side.
   if(distance(s.guard,run.cage)>65){s.rind.supporting=walk(s.rind,1040,450,200);}
   if(guardClear&&s.rind.supporting&&s.walkT>=2.8){s.settled=true;finale();}
  }
  function finale(reconstruct=false){
   const g=run.g;clearRescueCombat();run.phase=3;run.phaseT=0;g.campaignRescuePaused=false;
   // Phase budget is independent from full-run elapsed, hit and sweep evidence.
   // Persist before starting the local phase, so a reload never replays rescue.
   checkpoint(3);g.time=120;
   if(reconstruct){run.player.hp=run.player.campaignMaxHp;run.player.x=800;run.player.y=600;}
   run.player.inv=2;run.player.protect=2;
   g.grid[8][22]='.';delete g.crateHp[8*32+22];
   run.rescue={freed:true,settled:true,guard:{x:1130,y:610,name:crossingGuard.name},rind:{x:1130,y:460,name:'Marshal Rind',supporting:true}};
   run.finale={jammed:true,toolsReady:reconstruct,tools:{x:reconstruct?850:700,y:690},winch:{x:970,y:600,r:60},hold:0,held:false,released:false,contested:false,diverting:false,bowlProgress:0,channelOpen:false,north:{x:640,y:300,pursuerX:390,blocked:0,flash:0,covering:true},east:{pursuerX:1220,blocked:0,flash:0,covering:true}};
   cage(24,10,'Sluice jam');run.finale.jam=run.cage;run.cage=null;
   // A saved act of kindness changes a real tile. Apply once per fresh
   // reconstruction, without crediting the player with a hit or a KO.
   const grateful=run.finale.cracked=save.sharedBun===true;
   if(grateful)g.crateHp[10*32+24]=2;
   // On a clean crossing Bran can intercept the defender before he reaches the winch.
   run.finale.whiskReady=save.whisk==='joined';
   if(run.finale.whiskReady){run.finale.tools.x=850;run.finale.toolsReady=true;}
   run.finale.branReady=save.bran==='staged';
   if(!run.finale.branReady)spawn('shield',950,590,3,'Sluice defender');
   else {run.finale.east.blocked++;run.finale.east.flash=.75;}
   rebuild();
   if(grateful)banner('A CRACK IN THE JAM','Pip: Our guest is back! He’s bracing the winch. You can let go to fight.');
   else if(run.finale.branReady)banner('THE BORROWED SHIELD','Bran: I’ve got the sluice guard. Go on, before he realises it’s a baking tray!');
   else banner('OPEN THE COOLING CHANNEL','The cooks are bringing the tools.');
  }
  function finaleTick(dt){
   const f=run.finale,g=run.g;
   if(f.diverting){f.bowlProgress=Math.min(1,f.bowlProgress+dt/2);if(f.bowlProgress>=1)finish(true);return;}
   f.tools.x=Math.min(850,f.tools.x+dt*50);f.toolsReady=f.tools.x>=850;
   // Marked reinforcements are intercepted before entering combat, not given
   // fictional KO credit. The one existing defender is the recruit's problem.
   for(const [side,end,start,speed] of [[f.north,600,390,90],[f.east,1170,1220,-35]]){
    side.flash=Math.max(0,side.flash-dt);side.pursuerX+=dt*speed;
    if(speed>0?side.pursuerX>=end:side.pursuerX<=end){if(side.covering){side.blocked++;side.flash=.5;}else spawn('raider',end,side===f.north?300:530,2,'Uncovered service pursuer');side.pursuerX=start;}
   }
   f.contested=g.ents.some(e=>!e.human&&living(e)&&distance(e,f.winch)<90);
   const eligible=!f.jammed&&f.toolsReady&&!f.contested&&distance(run.player,f.winch)<f.winch.r;
   f.hold=eligible&&f.held?Math.min(4,f.hold+dt):f.cracked?f.hold:0;
   if(!f.jammed&&!f.cracked)f.departure=Math.min(1,(f.departure||0)+dt*.85);
   if(f.hold>=4){f.diverting=true;f.channelOpen=true;f.held=false;clearRescueCombat();banner('CHANNEL OPEN','The winch turns. The bowl is diverting into the catch basin, clear of the bakery.');}
  }
  function banquet(){
   const g=run.g;
   // One real breakable tile seals a 40px doorway. The engine's 17.6px
   // movement radius fits it; the escort route centres every cook in it.
   for(let r=1;r<17;r++)g.grid[r][18]='#';
   cage(18,8,'Pantry barricade');run.barricadeOpen=false;
   run.staff=[{x:560,y:350,name:'Mabel',color:'#FF8FB1'},{x:540,y:420,name:'Alf',color:'#FFD23F'},{x:560,y:490,name:'Pip',color:'#2EC4B6'}].map(s=>({...s,following:false,rescued:false,route:0,walk:0}));
   run.escortRoute=[{x:700,y:420},{x:800,y:420},{x:1100,y:420}];
   run.zone={x:1100,y:420,r:70,label:'Kitchen staff exit'};
   run.defence={x:960,y:420,r:120,label:'Hold the pantry'};
   spawn('raider',350,300,2,'Banquet guard');spawn('raider',450,570,2,'Banquet guard');
  }
  function banquetTick(dt,enemies){
   if(run.phase===0){if(!run.barricadeOpen||enemies.length)return;run.phase=1;run.phaseT=0;banner('GET THE COOKS OUT','Walk near the cooks to lead them out.');}
   if(run.phase===1){
    for(const s of run.staff){
     s.renderSpeed=0;
     if(s.rescued)continue;
     const near=distance(s,run.player);if(near<150)s.following=true;
     s.waiting=!s.following||near>230;
     if(s.waiting)continue;
     // Fixed, unobstructed waypoints keep civilians out of combat physics
     // and prevent a following cook cutting a corner through the wall.
     const leader=run.staff[run.staff.indexOf(s)-1];
     let remaining=dt*100;if(leader&&!leader.rescued&&leader.following)remaining=Math.min(remaining,Math.max(0,distance(s,leader)-75));
     let travelled=0;while(remaining>0&&!s.rescued){const target=run.escortRoute[s.route],d=distance(s,target),step=Math.min(remaining,d);if(d>0){s.face=Math.atan2(target.y-s.y,target.x-s.x);s.x+=(target.x-s.x)/d*step;s.y+=(target.y-s.y)/d*step;s.walk+=step*.07;travelled+=step;}remaining-=step;if(d<=step){s.route++;if(s.route===run.escortRoute.length){s.rescued=true;s.waiting=false;[s.x,s.y]=[[923,342],[994,342],[1170,496]][run.staff.indexOf(s)];}}else break;}s.renderSpeed=s.rescued?0:dt>0?travelled/dt:0;
    }
    if(run.staff.every(s=>s.rescued)){run.phase=2;run.phaseT=0;run.hold=0;spawn('raider',820,250,2,'Pantry reinforcement');spawn('raider',820,590,2,'Pantry reinforcement');banner('HOLD THE PANTRY','Bonk the guards off the gold markers.');}
   }else if(run.phase===2){
    if(distance(run.player,run.defence)<run.defence.r)run.hold=Math.min(6,run.hold+dt);
    if(run.hold>=6&&enemies.length===0){
     run.phase=3;run.phaseT=0;run.hold=0;
     run.pull={released:false,held:false,grip:0};
     run.staff[2].y=496;
     banner('PIP IS CAUGHT','Pip: My apron! He’s wedged the door with the Spoon. I need both your hands!');
    }
   }else if(run.phase===3){
    const p=run.player,q=run.pull,near=besidePip(run);
    if(!near){q.held=false;q.grip=0;run.hold=0;}
    else if(q.held){
     p.vx=p.vy=0;
     // Ease into a shared mark so the two hands meet Pip even on a side approach.
     const settle=1-Math.exp(-dt*6);
     p.x+=(1090-p.x)*settle;p.y+=(436-p.y)*settle;
     p.face=.68;
     run.hold=Math.min(3,run.hold+dt);q.grip=Math.min(1,q.grip+dt*2.6);
    }else q.grip=Math.max(0,q.grip-dt*3);
    // Pip hangs on during a brief release. Walking away drops the grip.
    const gain=run.hold/3,tug=Math.sin(gain*Math.PI*5)*q.grip*3;
    const pip=run.staff[2];
    const closing=1-(1-gain)**2;
    pip.x=1170+(p.x+33-1170)*closing+tug;pip.y=496+(p.y+23-496)*closing;
    p.rescue=q.grip?{lay:q.grip,reach:Math.max(0,q.grip*2-1)*(.77+.23*Math.cos(gain*12))}:null;
    if(run.hold>=3-1e-7){p.rescue=null;finish(true);}
   }
  }
  // Quiet scenes do not call begin: no checkpoint, selection, or receipt mutation.
  function beginQuiet(g,api,kind){
   engine=api;freshArena(g,byId.banquet);grid(g);g.quietStory=true;g.time=0;g.banner=null;
   const B=typeof module==='object'&&module.exports?require('./bakery-opening.js'):globalThis.CKBakeryOpening;B.layout(g,kind);
   run={node:byId.banquet,g,player:g.ents[0],difficulty:save.difficulty,status:'playing',prelude:true,quietKind:kind,phase:0,phaseT:0,elapsed:0,hold:0,interactWas:kind==='homecoming',interactQueued:false,warnings:[],effects:[],tray:{state:kind==='opening'?'table':'supplies',x:605,y:505},mabel:{x:455,y:424,name:'Mabel',color:'#FF8FB1'},steve:{theft:0,stolen:false},supplyProgress:0,result:null};
   run.player.x=220;run.player.y=500;run.player.vx=run.player.vy=0;
   run.staff=kind!=='opening'?[run.mabel,{x:605,y:410,name:'Alf',color:'#FFD23F'},{x:750,y:440,name:'Pip',color:'#2EC4B6'}]:[];
   run.speech=kind==='homecoming'&&save.sharedBun?'Pip: Half a bun on the step! And something under your tray.':kind==='homecoming'?'Mabel: The ovens are warm again. Someone left a parcel under the tray. It’s addressed to you.':kind==='opening'?'Mabel: Six guests at the peace banquet, love. Set seven places.':'Mabel: No spurs, then? You saved Pip. One barricade left. Who needs it most?';
   if(kind==='homecoming'){run.homecoming={spoon:{x:610,y:510,name:'Covered tray'},bran:{x:690,y:610,name:crossingGuard.name},stirling:{x:830,y:555,name:'Sir Stirling'},rind:{x:1084,y:526,name:'Marshal Rind',invited:false,asked:false}};run.supplyProgress=1;run.tray.state='home';}
   rebuild();return run;
  }
  function beginPrelude(g,api){return beginQuiet(g,api,'opening');}
  function beginAftermath(g,api){if(!save.results.banquet?.spoons[0])throw Error('Rescue the cooks before returning to the bakery.');return beginQuiet(g,api,'aftermath');}
  function beginHomecoming(g,api){if(!save.results.rind?.spoons[0])throw Error('Complete the bowl diversion before visiting the saved bakery.');return beginQuiet(g,api,'homecoming');}
  // Pip is stuck in the doorway. Either side of them, or in front, will do.
  const pipCaught={x:1170,y:496};
  const besidePip=r=>distance(r.player,r.zone)<r.zone.r||distance(r.player,pipCaught)<92;
  function playerInput(input){
   if(run?.status==='playing'&&!run.prelude&&run.node.id==='banquet'&&run.phase===3){
    const q=run.pull,p=run.player;
    if(!input.atk)q.released=true;
    const near=besidePip(run);
    q.held=near&&q.released&&!!input.atk&&!(p.dashT>0||p.swing>0);
    if(near){
     p.charge=0;
     return {...input,mx:q.held?0:input.mx,my:q.held?0:input.my,atk:false,block:false,dash:false};
    }
    return input;
   }
   if(run?.status==='playing'&&run.node.id==='rind'&&run.phase===3){
    const f=run.finale;if(!f.jammed&&!input.atk)f.released=true;
    const operating=!f.jammed&&f.toolsReady&&!f.diverting&&!f.contested&&distance(run.player,f.winch)<f.winch.r;
    f.held=operating&&f.released&&!!input.atk;
    if(operating&&input.atk)return {...input,mx:0,my:0,atk:false,block:false,dash:false};
    return input;
   }
   if(!run?.prelude||run.status!=='playing')return input;
   if(input.atk&&!run.interactWas)run.interactQueued=true;
   run.interactWas=!!input.atk;return {...input,atk:false,block:false};
  }
  function quietTick(dt){
   const r=run,p=r.player;r.phaseT+=dt;
   if(r.quietKind==='opening'&&r.phase>=2){r.steve.theft=Math.min(2.4,r.steve.theft+dt);r.steve.stolen=r.steve.theft>=1.6;if(r.steve.stolen&&r.phaseT<3)r.speech='Mabel: Steve! That was Bran’s bun. Quick, to the banquet. I’ll fetch Pip.';}
   if(r.quietKind==='aftermath')r.supplyProgress=Math.min(1,r.supplyProgress+dt/3);
   if(r.homecoming){
    const h=r.homecoming;
    const m=h.rind;
    // Rind takes the path below Stirling. He never occupies a combat
    // slot or blocks the player on the way back to the bakery.
    if(m.invited){
     const u=Math.min(1,(r.phaseT-m.start)/3.2),v=Math.min(1,u*1.8);
     m.x=1084-284*u*u*(3-2*u);m.y=526+122*v*v*(3-2*v);
     m.walk=u<1?u*31:0;
    }
    h.near=[[m,77],[r.mabel,82],[h.spoon,70],[h.bran,76],[h.stirling,76],[r.staff[1],68],[r.staff[2],68]]
      .filter(([s,radius])=>distance(p,s)<=radius).sort(([a],[b])=>distance(p,a)-distance(p,b))[0]?.[0]||null;
   }
   const Road=typeof module==='object'&&module.exports?require('./bakery-opening.js'):globalThis.CKBakeryOpening;
   // Walking off the end of the road is the same as pressing the button there.
   const walkedOut=!r.homecoming&&Road.leaving(r)&&p.x>=1165&&p.y>330&&p.y<690&&(r.quietKind!=='opening'||r.steve.stolen);
   const interact=r.interactQueued||walkedOut;r.interactQueued=false;if(!interact)return;
   if(r.quietKind==='homecoming'){
    const home=r.homecoming;
    if(home.near===home.rind){
     const m=home.rind;
     if(m.invited)r.speech='Bran: You can sit here. The boy kept you a roll.';
     else if(!m.asked){
      m.asked=true;
      r.speech=save.bran==='hurt'?'Rind: Bran can’t lift a sack with that shoulder. Let me carry them.':
       save.bran==='staged'?'Rind: I thought you two were fighting. My sentries did too. Is Bran inside?':
       'Rind: I’ve brought the flour keys. I can leave them on the step.';
     }else{
      m.invited=true;m.start=r.phaseT;
      r.speech=save.sharedBun?'Recruit: Come in, Rind. Mind the half a bun on the step.':'Recruit: Come in, Rind. The boy’s waiting to see you try his roll.';
     }
     return;
    }
    if(home.near===r.staff[1]||home.near===r.staff[2]){
     const who=home.near.name;
     r.speech=who+': '+(supper(save)?.[who]||(who==='Alf'?'You got us home. Sit down. I’ll take the next watch.':'Mum’s kept your place all this time.'));
     return;
    }
    if(home.near===r.mabel){r.status='quiet-complete';r.g.over=true;options.onHomecoming?.();return;}
    // This dedication belongs to the performance. Replays can choose again.
    if(home.near===home.spoon){
     home.vow='spoon';
     r.speech=save.sharedBun?'Pip: Look at the wrapping. That’s the paper from your bun. Show Mum!':'Pip: It’s wrapped in a flour sack. There’s a little handprint. Show Mum!';
    }else if(home.near===home.bran){
     home.vow='bridge';
     r.speech=save.bran==='staged'?'Bran: My boy wants to hear our famous duel. Got a tray?':'Bran: My boy wants to walk bread across at dawn. Will you walk with him?';
    }else if(home.near===home.stirling){
     home.vow='tray';
     r.speech=save.whisk==='joined'?'Sir Stirling: Whisk’s mill is turning. She sent the first sack here. Smell that bread.':'Sir Stirling: The king wants his Spoon. The cooks want a knight. I know whose petition I’m signing.';
    }
    return;
   }
   // The same spot and the same distance as the INTERACT sign.
   if(!Road.inReach(r,Road.interactAt(r)))return;
   if(r.quietKind==='aftermath'&&r.phase===0){others();save.promise=p.x>620?'pip':'alf';r.promise=save.promise;persist();}
   if(r.quietKind==='opening'){
    if(r.phase===0){r.phase=1;r.phaseT=0;r.speech='Recruit: Mum, I’m guarding the Golden Spoon tonight. I get my spurs at dawn.';}
    else if(r.phase===1){r.phase=2;r.phaseT=0;r.tray.state='carried';p.carry='bakery-tray';r.speech='Mabel: Someone eats under that table. Take him a plate. Tell the king I can’t count.';}
    else if(r.steve.stolen){r.tray.state='delivered';p.carry=null;r.status='quiet-complete';r.g.over=true;options.onPrelude?.();}
    else r.speech='Mabel: One moment. Steve has his eye on those scraps.';
   }else if(r.phase===0){r.phase=1;r.phaseT=0;r.tray.state='supplied';r.speech=r.promise==='pip'?'Pip: I’ll rig the bucket over the boards. First one through gets a bath.':'Alf: Tie the sack to the boards. They’ll be sneezing flour till Christmas.';}
   else{r.status='quiet-complete';r.g.over=true;options.onAftermath?.();}
  }
  function begin(id,g,api,resume=false,finaleReplay=false){if(biscuitWon())stop();others();if(finaleReplay&&(id!=='rind'||!save.results.rind?.spoons[0]))throw Error('Complete Rind before replaying the finale.');if(!unlocked(save,id))throw Error('Campaign encounter is locked: '+id);engine=api;const n=byId[id];freshArena(g,n);g.quietStory=false;grid(g);
   const receipt=(g.roundId||'campaign')+':'+id+':'+(++serial);run={node:n,g,difficulty:save.difficulty,player:g.ents[0],receipt,elapsed:0,phase:0,phaseT:0,status:'playing',hits:0,falls:0,blocks:0,parries:0,reflects:0,heavies:0,dashes:0,hold:0,route:0,checkpoint:{x:180,y:440},wave:1,guardsHit:0,bonus:[false,false],warnings:[],effects:[],result:null};
   save.selected=id;const cp=finaleReplay?3:resume&&save.checkpoint&&save.checkpoint.id===id?save.checkpoint.phase:0;run.resumed=cp>0;if(!resume&&save.checkpoint&&save.checkpoint.id===id)save.checkpoint=null;persist();
   if(id==='banquet')banquet();
   if(id==='puddings'){
    const B=typeof module==='object'&&module.exports?require('./bakery-opening.js'):globalThis.CKBakeryOpening;B.layout(g,'siege');
    run.help=ovenHelp();const hp=4+run.help;
    run.stands=[{x:410,y:440,label:'Mabel · Vanilla'},{x:640,y:440,label:'Alf · Chocolate'},{x:460,y:620,label:'Pip · Strawberry'}].map(s=>({...s,hp,max:hp}));
    if(save.promise)run.stands[save.promise==='pip'?2:1].barricade=true;
   run.staff=run.stands.map((s,i)=>({x:s.x,y:s.y-58,name:['Mabel','Alf','Pip'][i],color:['#FF8FB1','#FFD23F','#2EC4B6'][i],station:i}));run.supplyProgress=1;
    raiders(()=>spawn('stand-raider',1100,520,2),()=>{
     const scout=spawn('stand-raider',1100,650,2);
     if(save.promise)scout.scoutTarget=run.stands[save.promise==='pip'?2:1];
    });
   }
   if(id==='guard'){run.guard=spawn('shield',720,440,5,crossingGuard.name);run.guard.crossingGuard=true;run.guard.color='#347983';run.guard.blade='spoon';run.guard.kit.helm='riceGuard';}
   if(id==='biscuit'){run.archer=spawn('archer',840,440,50,'Biscuit Keeper');run.archer.face=Math.PI;run.arrowT=1.5;run.exitT=null;}
   if(id==='bridge'){Channel.layout(g,id);run.bun={x:592,y:194,left:!!save.sharedBun,waiting:0};run.gates=[{x:440,y:440,r:65},{x:760,y:440,r:65},{x:1100,y:440,r:70}];run.zone={...run.gates[2],label:'Far end'};}
   if(id==='stirling'){Channel.layout(g,id);run.persuaded=cp===2&&save.checkpoint?.persuaded===true;supportPhase(Math.min(2,cp));}
   if(id==='steve'){
    run.crumbs=!!save.results.biscuit?.spoons[0];
    run.refunds=0;
    cage(9,8,'Steve’s cage');run.gates=[{x:580,y:300,r:65,label:'Shed exit'},{x:820,y:540,r:65,label:'Channel bend'},{x:1100,y:440,r:75,label:'Bowl winch'}];spawn('raider',680,420,2,'Cage guard');spawn('raider',980,530,2,'Cage guard');run.eggT=0;}
   if(id==='rind'&&cp===3){run.boss=null;finale(true);}else if(id==='rind'){run.boss=spawn('marshal',800,440,8,'Marshal Rind');run.boss.r=28;run.boss.marshal=true;run.boss.blade='spoon';run.boss.kit={helm:'crest',plume:'brush',metal:'steel'};run.boss.emblem='crown';if(cp===2)rescue(true);else if(cp){run.boss.hp=4;bossPhase(1);}else bossPhase(0);}
   rebuild();if(!(id==='rind'&&(cp>=2||run.aid)))banner(n.title,starts[id]||n.objective);return run;
  }
  // Three returned arrows win the Biscuit Test. The extra seconds can only add spoons.
  const biscuitWon=()=>run?.status==='playing'&&!run.prelude&&run.node.id==='biscuit'&&run.reflects>=3;
  // Three arrows back is a win, saved there and then so a closed tab keeps it.
  // The end of the run settles the same win again: it takes the early one back first, so it counts once.
  function settle(id,spoons){
   let also=null; // The other window has played this chapter since. What it added stays.
   if(run.banked){if(JSON.stringify(save.results[id])!==run.banked.as)also=save.results[id];if(run.banked.before)save.results[id]=run.banked.before;else delete save.results[id];save.receipts=save.receipts.filter(r=>r!==run.receipt);run.banked=null;}
   const got=award(save,id,{receipt:run.receipt,spoons,elapsed:run.elapsed,assisted:save.assist});
   if(also&&got.applied)got.save.results[id]=both(got.save.results[id],also);
   return got;
  }
  function bank(id,spoons){others();const before=save.results[id];save=settle(id,spoons).save;run.banked={before,as:JSON.stringify(save.results[id])};persist();}
  function finish(won,reason){won=won||biscuitWon();if(!run||run.status!=='playing'||run.prelude||won&&run.node.id==='rind'&&!(run.phase===3&&run.finale?.bowlProgress>=1))return null;others();const completed=run;completed.status=won?'won':'failed';completed.g.campaignRescuePaused=false;completed.g.over=true;if(engine.clearBanner)engine.clearBanner();else completed.g.banner=null;const id=completed.node.id;let bonus;
   if(id==='banquet')bonus=[completed.hits===0&&completed.falls===0,completed.elapsed<=90];
   if(id==='puddings')bonus=[completed.stands.every(s=>s.hp===s.max),completed.blocks>=3];
   if(id==='guard')bonus=[completed.staged||completed.heavies>0,completed.hits===0&&completed.falls===0];
   if(id==='biscuit')bonus=[completed.reflects>=5,completed.hits===0];
   if(id==='bridge')bonus=[completed.falls===0,completed.gapDash===true];
   if(id==='stirling')bonus=[completed.parries>0,!completed.resumed&&completed.hits===0&&completed.falls===0];
   if(id==='steve')bonus=[completed.eggOpened!==undefined&&completed.elapsed-completed.eggOpened<=60,completed.hits===0&&completed.falls===0];
   if(id==='rind')bonus=[completed.guardsHit>0,!completed.resumed&&completed.hits===0&&completed.falls===0];
   if(id==='puddings')ovenLosses=won?0:ovenLosses+1;
   const spoons=[won,won&&bonus[0],won&&bonus[1]];const reward=settle(id,spoons);save=reward.save;if(id==='bridge'&&won&&completed.bun?.left)save.sharedBun=true;
   if(id==='stirling'&&won&&reward.applied)save.whisk=completed.persuaded?'joined':'beaten';
   if(id==='guard'&&won&&reward.applied)save.bran=completed.staged?'staged':'hurt';
   if(id==='puddings'&&won&&reward.applied&&save.promise){
    const stand=completed.stands[save.promise==='pip'?2:1];
    save.ovenMemory=save.promise+(stand.hp>0?'-kept':'-lost');
   }
   const settledSave=normalize(save);
   completed.result={id,roundId:completed.g.roundId,receipt:completed.receipt,won,reason:reason||'',spoons,added:reward.added,elapsed:completed.elapsed,assisted:save.assist,help:completed.help||0,outro:won?[...completed.node.outro]:[completed.node.tip],next:(next(save)||{}).id||null,checkpoint:save.checkpoint&&save.checkpoint.id===id?{...save.checkpoint}:null};
   // Snapshot before any callback: a natural ending may boot a new quiet run.
   const result=completed.result;persist();
   if(reward.applied&&reward.added.length&&options.onReward)options.onReward(result,settledSave);if(options.onFinish)options.onFinish(result);return result;
  }
  function attackCircle(x,y,r,source,allies=false){const g=run.g;for(const e of g.ents){if(e===source||!living(e)||distance(e,{x,y})>r+e.r||e.dashT>.06||e.inv>0||e.protect>0||e.hitLock>0)continue;if(e.human||allies){const before=e.hp;engine.hurt(e,source,1,{src:'heavy',kb:allies?650:300,dx:e.x-x,dy:e.y-y});if(!e.human&&e.hp<before)run.guardsHit++;}}}
  function dropEgg(q){
   // Keep one physical pickup. The rider, camera and guide use that same spot.
   run.egg={x:q.x,y:q.y,kind:'steve',tier:4,t:0,rider:run.player.id};
   run.g.pickups.push(run.egg);
   run.eggT=run.route?2:0;
  }
  function rideTick(dt){
   const r=run,p=r.player;
   r.eggT-=dt;
   if(!p.fx.steve){
    if(r.g.pickups.some(q=>q.kind==='steve')||r.eggT>0)return;
    // One return per attempt, only after the rider actually crossed a gate.
    const last=r.crumbs&&r.gates[r.route-1];
    if(last){
     r.crumbs=false;
     r.trail={x:p.x,y:p.y,gate:last.label};
    }
    dropEgg(last||r.cage);
    return;
   }
   r.trail=null;
   r.egg=null;
   const gate=r.gates[r.route];
   if(!gate||distance(p,gate)>=gate.r)return;
   (r.crossed??=[])[r.route]=r.elapsed;
   r.route++;
   if(r.route===1)clearWarning('steve-is-free');
   const relay=r.route<3&&p.dashT>0&&p.dashCd>0;
   if(relay){
    // Leave time to finish this dash and turn towards the next gate.
    p.dashCd=Math.min(p.dashCd,p.dashT+.1);
    r.refunds++;
    r.relayAt=r.elapsed;
   }
   engine.gateBell?.(r.route,relay);
   if(r.route===3)finish(true);
  }
  // A notice stays up for seconds. If the player swaps keys for a pad meanwhile, it swaps too.
  function renameNote(){const b=run?.g.banner;if(b&&run.note?.key===b.key)b.sub=named(run.note.sub);}
  function tick(dt){if(!run||run.status!=='playing'||!Number.isFinite(dt)||dt<=0)return;renameNote();if(run.prelude){run.elapsed+=dt;quietTick(dt);return;}run.elapsed+=dt;run.phaseT+=dt;const g=run.g,p=run.player,id=run.node.id;run.warnings=run.warnings.filter(w=>(w.t-=dt)>0&&(w.actor===undefined||living(g.ents[w.actor])&&!(g.ents[w.actor].stun>0)));run.effects=run.effects.filter(f=>(f.t-=dt)>0);
   if(id==='rind'&&run.phase===2&&g.campaignRescuePaused)g.time=run.rescue.clock;else if(g.time<=0&&!run.finale?.diverting){finish(false,'Time ran out.');return;}
   if(!living(p))return;
   const enemies=g.ents.filter(e=>!e.human&&living(e));
   if(id==='banquet')banquetTick(dt,enemies);
   if(id==='puddings'){if(!run.stands.some(s=>s.hp>0)){finish(false,'All three puddings got smashed.');return;}if(run.reserve&&(!enemies.length||run.elapsed>=run.reserve.at)){const {send}=run.reserve;run.reserve=null;send();}else if(enemies.length===0){if(run.wave===1){run.wave=2;raiders(()=>{spawn('stand-raider',1100,520,3,'Captain Whisk').kit.helm='crest';},()=>spawn('stand-raider',1100,650,3));banner('CAPTAIN WHISK!','Captain Whisk: Where did you send our water?');}else finish(true);}}
   if(id==='guard'&&(!enemies.length||run.blocks>=3)){
    run.staged=living(run.guard)&&run.blocks>=3;
    if(run.staged){run.guard.swing=0;run.guard.blocking=false;clearTell(run.guard);}
    finish(true);
   }
   if(id==='biscuit'){run.archer.hp=50;run.archer.campaignMaxHp=50;run.archer.dead=false;run.arrowT-=dt;
    const a=run.archer,angle=Math.atan2(p.y-a.y,p.x-a.x);
    a.face=angle;a.nock=boundedDraw(run.arrowT);
    if(run.arrowT<=0){
     run.arrowT=(save.assist?2.5:2)/pace();
     const speed=save.assist?300:390,dx=Math.cos(angle),dy=Math.sin(angle);
     const at=Math.min(28,Math.hypot(p.x-a.x,p.y-a.y)*.5);
     a.fired='bow';a.firedAt=g.clock||0;a.nock=0;
     g.proj.push({k:'arrow',x:a.x+at*dx,y:a.y+at*dy,vx:dx*speed,vy:dy*speed,owner:a,life:4,r:6,hit:[]});
    }
    if(run.reflects>=3){if(run.exitT===null){run.exitT=run.elapsed+7;bank('biscuit',[true,run.reflects>=5,false]);banner('PRACTICE COMPLETE','Seven seconds to earn two extra reflections.');}if(run.elapsed>=run.exitT||run.reflects>=5)finish(true);}}
   if(id==='bridge'){
    const bun=run.bun;
    const gap=distance(p,bun);
    if(!bun.left){
     // Crossing the north lane or dashing past never spends the gift.
     // This optional stop consumes no combat button or checkpoint.
     const settled=gap<43&&living(p)&&!(p.dashT>0)&&!(p.stun>0)&&Math.hypot(p.vx||0,p.vy||0)<34;
     bun.waiting=settled?Math.min(.55,bun.waiting+dt):0;
     if(bun.waiting>=.55-1e-6){
      bun.left=true;bun.offered=run.elapsed;
      banner('FOR THE NIGHT SHIFT','Step away from the saucer. Someone is watching.');
     }
    }else if(bun.offered!=null&&bun.visit==null&&gap>92){
     // The visitor waits until the path to the dish is clear.
     bun.visit=run.elapsed;bun.side=p.x<bun.x?1:-1;
    }
    const gate=run.gates[run.route];if(gate&&distance(p,gate)<gate.r){run.checkpoint={x:gate.x,y:gate.y};(run.crossed??=[])[run.route]=run.elapsed;run.route++;banner('CHECKPOINT '+run.route,run.route<3?'On to the next gold landing.':'Stay here for three seconds.');}if(run.route>=3){run.hold=distance(p,run.zone)<run.zone.r?run.hold+dt:0;if(run.hold>=3)finish(true);}if(p.dashT>0&&p.y>=260&&p.y<=680){for(const c of [8,16,24]){const left=c*40,right=left+40;if(!run.dashGap&&Math.abs(p.x-(left+20))<65&&(p.x<left||p.x>right))run.dashGap={c,side:p.x<left?-1:1};if(run.dashGap&&run.dashGap.c===c&&((run.dashGap.side<0&&p.x>right)||(run.dashGap.side>0&&p.x<left)))run.gapDash=true;}}else run.dashGap=null;}
   if(id==='stirling')supportTick(dt,enemies);
   if(id==='steve'&&run.eggOpened!==undefined)rideTick(dt);
   if(id==='rind'&&run.phase<2){const b=run.boss;if(run.phase===1&&!b.dead)aidTick();if(b.dead){rescue();}else if(run.phase===0&&b.hp<=4)bossPhase(1);else{b.timer-=dt;if(b.timer<=0){if(b.step==='stalk'){b.step='warn';b.target={x:p.x,y:p.y};b.timer=((save.assist?1.5:1.15)+(oneThumb()?.25:0))/pace();b.warnMax=b.timer;banner(run.phase?'SPOON SWEEP':'SPOON SLAM','',{kind:'hazard',key:'boss-tell',duration:b.timer});}else if(b.step==='warn'){clearWarning('boss-tell');attackCircle(b.target.x,b.target.y,run.phase?170:105,b,run.phase===1);run.effects.push({...b.target,r:run.phase?170:105,t:.65,max:.65,kind:'slam'});b.step='exhausted';b.timer=(save.assist?3.8:2.8)/pace();b.recoveryMax=b.timer;b.blocking=false;b.guardLock=3;banner('SPOON STUCK','');}else{b.step='stalk';b.timer=2.4/pace();b.guardLock=0;b.guard=1.5;}}}}
   else if(id==='rind'&&run.phase===2)rescueTick(dt);
   else if(id==='rind'&&run.phase===3)finaleTick(dt);
  }
  // Commit to a full visible preparation before requesting one ordinary
  // Brawl attack. Re-entering reach late never inherits a half-finished tell.
  function clearTell(e){
   e.campaignTell=false;e.campaignWindup=0;e.windElapsed=0;
  }
  function readyCut(e,out,dt,canStart,inRange,duration){
   if(!inRange||e.stun>0||e.swing>0||e.atkCd>0||e.slip>0||e.dashT>0||e.falling>0){
    clearTell(e);return;
   }
   if(!e.campaignTell){
    if(!canStart||e.windLock>run.elapsed)return;
    e.windElapsed=0;
   }
   out.block=false;
   e.campaignTell=true;
   e.windElapsed=(e.windElapsed||0)+dt;
   e.campaignWindup=Math.min(1,e.windElapsed/duration);
   if(e.campaignWindup>=1){
    clearTell(e);
    e.windLock=run.elapsed+.6;
    e.windRelease=run.elapsed;
    out.atk=true;
   }
  }
  function input(e,dt){if(!run||!run.g.campaign||e.human)return null;const p=run.player,role=e.campaignRole;let out=noInput();if(run.status!=='playing'||!living(p)||!living(e)){clearTell(e);return out;}if(e.stun>0){cancelStandAttack(e);clearTell(e);return out;}const angle=Math.atan2(p.y-e.y,p.x-e.x),d=distance(p,e);out.faceTo=angle;
   if(role==='archer'){return out;}
   if(role==='marshal'){if(e.step==='warn'&&e.target)out.faceTo=Math.atan2(e.target.y-e.y,e.target.x-e.x);if(e.step==='stalk'){out.block=true;if(e.guardLock<=0)e.guard=1.5;if(d>160){out.mx=Math.cos(angle)*.5;out.my=Math.sin(angle)*.5;}}return out;}
   if(role==='stand-raider'){
    const calm=1+.35*(run.help||0);
    const s=e.scoutTarget?.barricade&&e.scoutTarget.hp>0?e.scoutTarget:
     run.stands.filter(q=>q.hp>0).sort((a,b)=>distance(e,a)-distance(e,b))[0];
    if(!s)return out;
    if(e.standTarget&&e.standTarget!==s)cancelStandAttack(e);
    if(distance(e,s)>60){
     cancelStandAttack(e);const v=engine.steer(e,s.x,s.y),speed=1-.1*(run.help||0);out.mx=v.x*speed;out.my=v.y*speed;
    }else{
     const name=run.staff[run.stands.indexOf(s)].name;
     if(!e.standTimer){
      e.standTimer=1.4/pace()*calm;e.standTarget=s;
      run.warnings.push({x:s.x,y:s.y,r:55,t:e.standTimer,max:e.standTimer,label:'Save '+name,actor:e.id});
      e.standWarningSerial=(e.standWarningSerial||0)+1;e.standWarningKey='stand:'+e.id+':'+e.standWarningSerial;
      banner('SAVE '+name.toUpperCase()+'’S PUDDING!','',{kind:'hazard',key:e.standWarningKey,duration:e.standTimer});
     }
     e.standTimer-=dt;
     if(e.standTimer<=0){
      cancelStandAttack(e);
      if(s.barricade){
       s.barricade=false;spill(name,s.x,s.y);
       // The first blow releases the trap once, including simultaneous
       // raiders. Clear their clocks so each needs a fresh warning.
       for(const q of run.g.ents)if(q.campaignRole==='stand-raider'&&living(q)&&distance(q,s)<=92){
        cancelStandAttack(q);scatter(q,q.x-s.x,q.y-s.y,1.1);
       }
       banner('THE BARRICADE HELD',name==='Pip'?'Pip: Get him while he’s dripping!':'Alf: Now! They can’t see a thing.');
       return out;
      }
      s.hp--;
      banner(s.hp>0?'BONK THAT RAIDER!':name.toUpperCase()+'’S PUDDING IS GONE','',{kind:'objective',key:'stand-hit:'+e.id});
     }
    }
    // The same calm covers his sword. A saved pudding is no use to a bonked knight.
    if(d<90)e.combatTimer=(e.combatTimer||0)+dt*pace()/calm;
    const cycle=(e.combatTimer||0)%2.4;
    readyCut(e,out,dt,cycle>1.1&&cycle<1.8,d<90,.7/pace()*calm);return out;
   }
   const defend=role==='examiner';const shield=role==='shield';const cycle=(run.elapsed*(defend?1:pace())+e.id*.35)%(defend?2.7:3.8);
   if(shield&&cycle<2.4&&e.guardLock<=0){out.block=true;e.guard=Math.min(1.5,e.guard+dt*3);}
   // A block shoves the two of you apart. Bran and Whisk step back in as they lift
   // the spoon, or the next swing falls short and a good block counts for nothing.
   const duel=e===run.guard||e===run.whisk;
   const spacing=defend?70:shield?duel&&e.campaignTell?62:85:68;if(d>spacing){const v=engine.steer(e,p.x,p.y);out.mx=v.x*(shield?.65:.8);out.my=v.y*(shield?.65:.8);}
   const thumb=shield&&oneThumb(),windup=(thumb?.8:.65)/(defend?1:pace());
   readyCut(e,out,dt,(defend?cycle>.85&&cycle<1.5:cycle>2.15&&cycle<2.8)&&!(thumb&&mustWait(e,windup)),d<105,windup);
   return out;
  }
  function event(k,data={}){if(!run||run.status!=='playing'||run.prelude)return;const p=run.player,g=run.g,id=run.node.id;
   if(k==='ko'){const e=g.ents.find(q=>q.id===data.v);if(e&&!e.human){e.respawn=Infinity;if(id==='rind'&&e===run.boss&&run.phase<2&&e.dead)rescue();if(e.campaignRole==='archer'||e.campaignRole==='examiner'){e.dead=false;e.hp=e.campaignMaxHp;e.inv=1;}return;}if(data.v===p.id){if(data.src==='pit')run.falls++;if(id==='bridge'&&run.falls<3){banner('BACK TO THE CHECKPOINT',run.gapDash?'Dash over the water, or walk round the edge.':'Hop the water, or walk round the edge.');}else finish(false,data.src==='pit'?'You fell from the route.':'You were bonked.');}}
   if(k==='respawn'&&data.id===p.id){p.x=run.checkpoint.x;p.y=run.checkpoint.y;p.hp=p.campaignMaxHp;p.vx=p.vy=0;}
   if(k==='block'&&data.id===p.id){run.blocks++;run.testBlocks=(run.testBlocks||0)+1;}
   if(k==='parry'&&data.id===p.id){run.blocks++;run.parries++;run.testBlocks=(run.testBlocks||0)+1;}
   if((k==='block'||k==='parry')&&data.id===p.id&&id==='guard'&&living(run.guard)){
    run.clashAt=run.elapsed;
    if(run.blocks===1)banner('ONE CLASH','Bran: Louder. Rind’s men are still looking.');
    if(run.blocks===2)banner('TWO CLASHES','Recruit: It’s Mum’s best tray. You tell her.');
   }
   if((k==='block'||k==='parry')&&data.id===p.id&&id==='stirling'&&run.phase===1&&living(run.whisk)){
    run.clashes++;
    if(run.clashes===1)banner('A CART OF TOOLS','Recruit: Open it. We brought spanners.');
    if(run.clashes===2)banner('ONE MORE BLOCK','Whisk: That’s exactly what you’d need to cut off the water.');
   }
   if(k==='reflect'&&data.id===p.id){run.reflects++;run.prizeAt=run.elapsed;}
   if(k==='hit'){if(data.v===p.id&&data.damage>0)run.hits++;if(data.a===p.id&&['heavy','bash'].includes(data.src))run.heavies++;}
   if(k==='crate'&&id==='rind'&&run.phase===3&&data.c===run.finale.jam.c&&data.r===run.finale.jam.r&&data.destroyed&&g.grid[data.r][data.c]==='.'&&run.finale.jammed){run.finale.jammed=false;run.finale.released=false;run.finale.held=false;g.pickups=[];banner('JAM CLEARED','Let go, then hold Swing at the winch.');}
   if(k==='crate'&&run.cage&&data.c===run.cage.c&&data.r===run.cage.r&&data.destroyed){if(id==='banquet'&&!run.barricadeOpen&&g.grid[data.r][data.c]==='.'){run.barricadeOpen=true;g.pickups=g.pickups.filter(q=>distance(q,run.cage)>45);banner('PANTRY OPEN',g.ents.some(e=>!e.human&&living(e))?'Bonk the guards so the cooks can move.':'Walk near the cooks to lead them out.');}if(id==='steve'&&run.eggOpened===undefined){run.eggOpened=run.elapsed;g.pickups=g.pickups.filter(q=>distance(q,run.cage)>45);dropEgg(run.cage);banner('STEVE IS FREE','Dash between the bells to recharge your dash.');}if(id==='rind'&&run.phase===2&&!run.rescue.freed&&g.grid[data.r][data.c]==='.'){run.rescue.freed=true;g.pickups=[];banner('BRAN IS FREE','Bran: You came back for me. Rind is taking the winch side.');}}
  }
  function objective(){return named(errand());}
  function errand(){if(!run)return '';if(run.homecoming?.near){
   const h=run.homecoming,s=h.near;
   if(s===h.rind)return s.invited?'Check on Rind':s.asked?'Invite Rind to supper':'Ask Rind about the keys';
   return s===run.mabel?'Open the parcel with Mabel':s===h.spoon?'Open the parcel':s===h.stirling?'Sign the cooks’ petition':s===h.bran?'Walk with Bran’s boy':'Talk to '+s.name;
  }if(run.prelude)return run.quietKind==='homecoming'?(run.homecoming.vow?'Home safe · '+(run.homecoming.vow==='spoon'?'Take the parcel':run.homecoming.vow==='bridge'?'Walk with Bran’s boy':'Stand with the cooks')+' · tell Mabel':run.homecoming.rind.invited?'Rind is in · Return to Mabel':'Talk to Mabel to finish · Rind is by the east gate'):run.quietKind==='opening'?['Talk to Mabel','Pick up tray','Follow the arrow to the banquet'][run.phase]:['Choose flour or water','Follow the arrow to the kitchen'][run.phase];const id=run.node.id,aliveEnemies=run.g.ents.filter(e=>!e.human&&living(e)).length;
   if(id==='banquet'){if(run.phase===0)return `1/4 · ${run.barricadeOpen?'Barricade open':'Swing at barricade: '+Math.max(0,run.g.crateHp[run.cage.r*32+run.cage.c])+'/3 hits left'} · ${2-aliveEnemies}/2 guards bonked`;if(run.phase===1)return `2/4 · ${run.staff.filter(s=>s.rescued).length}/3 cooks safe · Walk near each cook`;if(run.phase===2)return `3/4 · Hold pantry: ${run.hold.toFixed(1)}/6s · ${aliveEnemies} guard${aliveEnemies===1?'':'s'} left`;return distance(run.player,run.zone)>=run.zone.r?'4/4 · Reach Pip at the pantry door':!run.pull.released?'Release Swing first · Pip needs both hands':`4/4 · Hold Swing to pull Pip free · ${run.hold.toFixed(1)}/3s`;}
   if(id==='puddings'){const left=run.stands.filter(s=>s.hp>0).length;return `Wave ${run.wave} of 2 · ${left} pudding${left===1?'':'s'} left`;}
   if(id==='guard')return `Block ${Math.min(3,run.blocks)}/3 when his spoon lifts, or bonk Bran · ${run.guard.hp}/5`;
   if(id==='biscuit')return run.exitT!==null?`Extra spoon: ${run.reflects}/5 sent back · Block again`:`Block the arrows · ${run.reflects}/3 sent back`;
   if(id==='bridge')return run.route<3?`${run.gapDash?'':'Dash over the water · '}${run.route}/3 landings · ${3-run.falls} fall${run.falls===2?'':'s'} left`:`Far end: ${run.hold.toFixed(1)}/3s`;
   if(id==='stirling')return run.phase===0?`Walk beside the cart · ${Math.round((run.tools.x-340)/380*100)}% there`:run.phase===1?`Block ${run.clashes}/3 of her swings, or bonk Captain Whisk`:run.contested?`Tools contested · bonk the raiders · ${run.hold.toFixed(1)}/8s`:`Hold the tools: ${run.hold.toFixed(1)}/8s`;
   if(id==='steve'){
    if(run.eggOpened===undefined)return 'Swing at Steve’s cage → reach the bowl winch';
    if(run.route>=3)return 'Service route complete · Bowl winch reached';
    const left=run.player.fx.steve;
    if(!left)return run.trail?'Steve followed the crumbs · '+run.trail.gate:'Take golden egg at cage → ride to bowl winch';
    const leg=`Gate ${run.route+1}/3 · ${run.gates[run.route].label}`;
    if(left<=3)return leg+' · Ride ends in '+Math.ceil(left)+'s';
    if(run.relayAt!==undefined&&run.elapsed-run.relayAt<1.1&&run.player.dashCd<=0)return leg+' · Dash recharged';
    return leg+(run.route<2?' → bowl winch':'');
   }
   if(id==='rind'&&run.phase===3){const f=run.finale;return f.diverting?'Channel open · bowl diverting clear of the bakery':f.jammed?'Swing at sluice jam → open cooling channel':!f.toolsReady?'Cooks bringing tools → winch':f.contested?(f.cracked?'He’s holding the winch · clear the defender':'Winch contested · bonk the defender'):!f.released?'Let go of Swing, then hold it at the winch':`Hold Swing at winch: ${f.hold.toFixed(1)}/4s`; }
   if(id==='rind')return run.phase===2?(run.rescue.freed?'Bran is free · Rind is taking the winch side':'Swing at the pudding skin to free Bran'):`Marshal Rind: ${run.boss.hp}/8 · ${run.boss.step==='exhausted'?'Now! Swing at him!':run.boss.step==='warn'?'Dash out of the cracks!':'Spoon beats shield. Get ready to Dash!'}`;
   return run.node.objective;
  }
  function drawScenery(ctx){
   const id=run?.node.id,art=globalThis.CKTournamentArt;
   if(art?.model&&(id==='guard'||id==='biscuit')){
    const court=id==='guard';
    ctx.save();
    const stage=globalThis.CKChapterArt,baked=stage?.field?.(ctx,id);
    if(!baked){
    ctx.fillStyle=court?'#8e7582':'#8caa63';ctx.fillRect(40,120,1200,640);
    stage?.ground(ctx,id);
    ctx.fillStyle=court?'#236470':'#ca9760';ctx.fillRect(40,330,1200,220);
    for(const y of [336,539]){
     ctx.fillStyle='#ffe6a4';ctx.fillRect(40,y,1200,4);
     for(let x=65;x<1230;x+=48){
      ctx.save();ctx.translate(x,y+(y===336?15:-12));ctx.rotate(Math.PI/4);ctx.fillRect(-4,-4,8,8);ctx.restore();
     }
    }
    }
    if(court&&baked&&ctx.createLinearGradient){
     // Darken the rug below both weapons, leaving its gold border visible.
     const shade=ctx.createLinearGradient(0,313,0,560);
     shade.addColorStop(0,'rgba(26,16,39,0)');shade.addColorStop(.27,'rgba(26,16,39,.24)');
     shade.addColorStop(.66,'rgba(26,16,39,.32)');shade.addColorStop(1,'rgba(26,16,39,0)');
     ctx.fillStyle=shade;ctx.fillRect(40,313,1200,247);
    }
    if(court&&art.drawKnight){
     const t=stage?.stillTime?.(run.elapsed)??run.elapsed;
     // The watchers follow the duel from the gallery, outside the combat roster.
     for(const x of [406,690]){
      const y=308,flinch=Math.max(0,1-(run.elapsed-(run.clashAt??-2))*3);
      const point=run.blocks>=2?run.guard:run.player;
      ctx.save();
      if(distance(run.player,{x,y})<82||distance(run.guard,{x,y})<82)ctx.globalAlpha=.21;
      art.drawKnight(ctx,{x,y:y+flinch*3,scale:.83,role:'rice',stageTime:t,
       color:'#a7bacb',face:Math.atan2(point.y-y,point.x-x),glance:.21*Math.sin(t*1.3+x),block:flinch>.08});
      if(stage?.watchBox?.naturalWidth)ctx.drawImage(stage.watchBox,x-52,y-16,104,41.6);
      ctx.restore();
     }
    }
    if(court&&baked){
     for(const [x,y] of [[142,212],[343,212],[872,212],[1134,212],[75,672],[249,672],[910,672],[1176,672]])
      globalThis.CKChapterArt.light(ctx,x,y,74,.21+.045*Math.cos(globalThis.CKChapterArt.stillTime(run.elapsed)*3+x));
    }else if(court){
     for(const x of [160,480,800,1120]){
      art.tile?.(ctx,'factory',4,x,148,210,136);
      for(const d of [-116,116])stage?.prop(ctx,6,x+d,154,81,114);
     }
     for(const x of [70,1210])for(const y of [330,539]){
      stage?.prop(ctx,3,x,y,71,102);stage?.light(ctx,x,y,86);
     }
    }else{
     if(!baked)for(let i=0;i<11;i++)stage?.prop(ctx,i%3===2?8:9,62+i*116,151,129,111);
     if(!baked)for(let i=0;i<3;i++){
      const x=535+i*105;
      stage?.prop(ctx,13,x,671,89);
      if(i<run.reflects)art.piece?.(ctx,7,x,655,54);
     }
    }
    ctx.restore();
   }
   if(run&&['bridge','stirling','steve','rind'].includes(run.node.id))Channel.scenery(ctx,run);if(run&&(run.prelude||['banquet','puddings'].includes(run.node.id)))globalThis.CKBakeryOpening?.scenery(ctx,run);
   if(run)globalThis.CKChapterArt?.trim(ctx,run);
  }
  function drawForeground(ctx){
   if(run?.spill)globalThis.CKBakeryOpening?.counter?.(ctx,run,engine.reducedMotion?.());
   if(run?.prelude)globalThis.CKBakeryOpening?.foreground(ctx,run);else if(run?.node.id==='steve')Channel.draw(ctx,run);else if(run?.node.id==='guard'&&living(run.guard))globalThis.CKBakeryOpening?.crossingShield(ctx,run.guard,false,globalThis.CKArmour?.has?.(run.guard));else if(run?.node.id==='rind'&&run.phase===3){Channel.finaleForeground(ctx,run);globalThis.CKBakeryOpening?.crossingShield(ctx,run.rescue.guard,false,globalThis.CKTournamentArt?.hasTray?.());}else if(run?.node.id==='rind'&&run.phase===2){Channel.rescueForeground(ctx,run);globalThis.CKBakeryOpening?.crossingShield(ctx,run.rescue.guard,false,globalThis.CKTournamentArt?.hasTray?.());}}
  function draw(ctx){if(!run||!run.g.campaign)return;if(run.prelude){globalThis.CKBakeryOpening?.draw(ctx,run,engine.drawBakeryActor);return;}if(['bridge','stirling'].includes(run.node.id))Channel.draw(ctx,run);if(run.node.id==='puddings')globalThis.CKBakeryOpening?.siegeStaff(ctx,run);
   if(run.aid)globalThis.CKBakeryOpening?.relief?.(ctx,run,engine.reducedMotion?.());
   ctx.save();ctx.font='bold 16px Nunito, sans-serif';ctx.textAlign='center';ctx.lineWidth=4;
   const bounded=p=>Math.max(0,Math.min(1,p||0));
   function marker(o,color,label,progress,isDanger=false){
    const r=o.r||38;
    globalThis.CKChapterArt?.target(ctx,o.x,o.y,r,color,progress,isDanger);
    ctx.save();
    ctx.font='bold 15px Nunito, sans-serif';
    if(o.callout&&globalThis.CKChapterArt&&ctx.measureText){
     const w=Math.ceil(ctx.measureText(label).width/2)+15;
     const {x,y,side}=cuePosition(o,w,run.g.ents,run.player,run,engine.covered);
     ctx.beginPath();ctx.moveTo(o.x+side*18,o.y+Math.sign(y-o.y)*13);ctx.lineTo(o.x+side*56,y);ctx.lineTo(x,y);
     ctx.strokeStyle='#382120';ctx.lineWidth=4;ctx.stroke();
     ctx.strokeStyle='#ffd98d';ctx.lineWidth=1.5;ctx.stroke();
     ctx.fillStyle='#2b1821f5';ctx.fillRect(x-w,y-16,w*2,32);ctx.strokeRect(x-w,y-16,w*2,32);
     ctx.fillStyle='#ffe6ab';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y+1);
     ctx.restore();return;
    }
    const x=o.labelX||o.x,y=Math.max(143,o.y-(o.labelOffset||r+12));
    ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='#291737';ctx.fillStyle='#fff3d9';
    ctx.strokeText(label,x,y);ctx.fillText(label,x,y);ctx.restore();
   }
   function danger(o,label,progress){
    // A continuous floor warning still describes the exact damage footprint.
    const r=o.r||38,p=bounded(progress);
    ctx.save();ctx.beginPath();ctx.arc(o.x,o.y,r,0,Math.PI*2);ctx.clip();
    ctx.fillStyle='#b32c435c';ctx.fillRect(o.x-r,o.y-r,r*2,r*2);
    ctx.strokeStyle='#ffb47466';ctx.lineWidth=6;
    for(let x=-r*3;x<=r;x+=20){
     ctx.beginPath();ctx.moveTo(o.x+x,o.y+r);ctx.lineTo(o.x+x+r*2,o.y-r);ctx.stroke();
    }
    ctx.fillStyle='#ff473554';ctx.fillRect(o.x-r,o.y+r-2*r*p,r*2,r*2*p);
    ctx.restore();marker(o,'#ff7760',label,p,true);
   }
   // Heat the existing floor inside the actual blast. A bright break
   // at its outer limit marks safety. No painted target over a fighter.
   function fracture(o,r,p){
    const {x,y}=o;
    ctx.save();ctx.translate(x,y);
    const glow=ctx.createRadialGradient(0,0,0,0,0,r);
    glow.addColorStop(0,'rgba(252,124,46,.18)');
    glow.addColorStop(.66,'rgba(189,38,28,.43)');
    glow.addColorStop(.94,'rgba(249,64,30,.61)');
    glow.addColorStop(.982,'rgba(255,209,116,.97)');
    glow.addColorStop(1,'rgba(255,114,51,0)');
    ctx.fillStyle=glow;ctx.fillRect(-r,-r,r*2,r*2);
    // The cracks grow inward from the rim, with the brightest point
    // reaching the intended impact as the thrown spoon touches down.
    const count=r>125?19:13;
    for(let j=0;j<count;j++){
     const a=j*6.283185/count+.09*Math.sin(j*17);
     const reach=(.49+.43*Math.cos(j*31.23))*(.19+.78*p);
     ctx.save();ctx.rotate(a);
     ctx.beginPath();ctx.moveTo(r*.97,0);
     for(let i=1;i<=6;i++)ctx.lineTo(r*(.97-i*reach/6),Math.sin(i*8+j*18)*r*.052);
     ctx.strokeStyle='#612326';ctx.lineWidth=4;ctx.stroke();
     ctx.strokeStyle=p>.76?'#fff1aa':'#ffb054';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
    }
    const w=61,at=Math.max(135-y,-r-40);
    ctx.fillStyle='#381b21';ctx.fillRect(-w,at-15,w*2,27);
    ctx.fillStyle='#ffd781';ctx.fillText(run.phase?'SWEEP · DASH':'SLAM · DASH',0,at+3);
    ctx.fillStyle='#ff7150';ctx.fillRect(-w,at+9,w*2*p,4);
    ctx.restore();
   }
   function thrownSpoon(b){
    const p=b.step==='warn'?bounded(1-b.timer/.18):1;
    const t=b.step==='exhausted'?Math.max(0,b.recoveryMax-b.timer):0;
    const land=b.target;
    const x=b.x+(land.x-b.x)*p,y=b.y-61+(land.y-b.y+61)*p-69*Math.sin(Math.PI*p);
    const angle=-.26+1.67*(1-p)+.16*Math.sin(t*42)*Math.exp(-7*t);
    // The same mesh as in his hand. No second spoon while he winds up.
    if(p===1){
     const shadow=ctx.createRadialGradient(x,y,0,x,y,26);
     shadow.addColorStop(0,'#30111de0');shadow.addColorStop(1,'#32162100');
     ctx.fillStyle=shadow;ctx.fillRect(x-26,y-26,52,52);
    }
    if(globalThis.CKArmour?.stage?.(ctx,[{scenery:'lodged',x,y,scale:53,angle,storyPose:true}]))return;
    globalThis.CKTournamentArt?.inlay?.(ctx,0,x,y-33,94);
   }
   if(run.node.id==='banquet'){
    const t=globalThis.CKChapterArt?.stillTime?.(run.elapsed)??run.elapsed;
    const rescue=run.phase===3,gain=run.hold/3;
    const flight=rescue?Math.max(0,(gain-.52)/.48):0;
    const visitorX=1085-127*flight,visitorY=550+flight*166;
    if(run.phase>=2&&globalThis.CKChapterArt?.pantry?.naturalWidth){
     ctx.drawImage(globalThis.CKChapterArt.pantry,1062,264,218,218);
     globalThis.CKChapterArt.light(ctx,1152,455,115,.29+.04*Math.cos(t*4));
    }
    if(run.phase>=1){
     ctx.save();ctx.globalAlpha=1-Math.max(0,flight-.72)/.28;
     globalThis.CKTournamentArt?.visitor?.(ctx,visitorX,visitorY,82,{
      t,turn:flight?-.79:.77,load:'spoon',crouch:flight?0:.44+.10*Math.sin(t*4),
      reach:flight?0:.76,walk:flight?flight*21:0,look:rescue?-.26:.27});
     ctx.restore();
    }
    if(run.phase<2)marker({...run.zone,labelOffset:112},'#2EC4B6','Kitchen staff exit');
    if(rescue){
     const near=besidePip(run);
     if(!near)marker({...pipCaught,r:46,callout:true},'#ffcf8b','Reach Pip');
     else {
      const hint=run.pull.held?'Pull Pip free':!run.pull.released?'Release Swing':'Hold Swing for Pip';
      ctx.save();ctx.translate(914,495);
      ctx.fillStyle='#301827e8';ctx.fillRect(-91,-21,182,39);
      ctx.fillStyle='#e8b56f';ctx.fillRect(-90,14,180,1);
      ctx.fillStyle='#fff2c2';ctx.fillRect(-90,12,180*gain,5);
      ctx.font='bold 16px Nunito, sans-serif';ctx.textAlign='center';
      ctx.fillText(hint,0,2);ctx.restore();
     }
    }
    if(run.phase===2)marker({...run.defence,labelX:879,labelOffset:184},'#FFD23F','Protect the cooks',run.hold/6);
    if(run.phase===1){
     // Match the brass embroidery of the runner. Pulse in the direction
     // of the door without drawing a line through the cooks.
     const t=globalThis.CKChapterArt?.stillTime?.(run.elapsed)||0;
     ctx.save();
     for(let i=0;i<6;i++){
      const x=638+i*71;
      ctx.globalAlpha=.76+.2*Math.cos(i*1.15-t*4);
      for(const y of [378,464]){
       ctx.beginPath();ctx.moveTo(x-10,y-7);ctx.lineTo(x+7,y);ctx.lineTo(x-10,y+7);ctx.lineTo(x-5,y);ctx.closePath();
       ctx.strokeStyle='#64331e';ctx.lineWidth=2;ctx.stroke();
       ctx.fillStyle='#ffdd86';ctx.fill();
      }
     }
     ctx.restore();
    }
    // Kitchen staff are visible civilians, never enemy knights or damage targets.
    for(const s of run.staff){
     ctx.save();ctx.translate(s.x,s.y);const moving=s.following&&!s.waiting&&!s.rescued;
     ctx.beginPath();ctx.ellipse(0,3,18,7,0,0,Math.PI*2);ctx.fillStyle='#22173355';ctx.fill();
     if(!globalThis.CKTournamentArt?.cook(ctx,s.name,0,3,70,moving?s.walk:0,run.elapsed,{turn:rescue&&s.name==='Pip'?-1.12:moving?.72:s.rescued?.53:.16,cling:rescue&&s.name==='Pip'?run.pull.grip:0})){
     ctx.lineWidth=5;ctx.strokeStyle='#221733';ctx.beginPath();ctx.moveTo(-7,-4);ctx.lineTo(-9,3);ctx.moveTo(7,-4);ctx.lineTo(9,3);ctx.stroke();
     ctx.fillStyle=s.color;ctx.fillRect(-15,-32,30,27);ctx.strokeRect(-15,-32,30,27);ctx.fillStyle='#FFF7E0';ctx.fillRect(-9,-30,18,23);
     ctx.beginPath();ctx.arc(0,-40,11,0,Math.PI*2);ctx.fillStyle='#E9B889';ctx.fill();ctx.stroke();
     ctx.fillStyle='#FFF7E0';ctx.fillRect(-12,-58,24,13);ctx.strokeRect(-12,-58,24,13);ctx.beginPath();ctx.arc(-8,-59,8,0,Math.PI*2);ctx.arc(0,-63,9,0,Math.PI*2);ctx.arc(8,-59,8,0,Math.PI*2);ctx.fill();
     }
     ctx.restore();
    }
    const waiting=run.staff.filter(s=>!s.rescued&&(!run.phase||s.waiting));
    if(waiting.length){
     const cook=waiting[0],few=waiting.length>1;
     const words=!run.phase?'Mabel  ·  Break the lock!':few?cook.name+'  ·  Stay with us!':cook.name+'  ·  Wait for me!';
     const x=Math.min(1100,Math.max(160,cook.x)),y=Math.min(...waiting.map(s=>s.y))-94;
     ctx.save();ctx.translate(x,y);ctx.font='900 15px Nunito, sans-serif';ctx.textBaseline='middle';
     const w=Math.ceil(ctx.measureText(words).width/2)+14;
     ctx.fillStyle='#29151cf5';ctx.strokeStyle='#ffc777';ctx.lineWidth=1.4;ctx.lineJoin='round';
     ctx.beginPath();ctx.moveTo(-w,-16);ctx.lineTo(w,-16);ctx.lineTo(w,15);ctx.lineTo(6,15);ctx.lineTo(0,22);ctx.lineTo(-6,15);ctx.lineTo(-w,15);ctx.closePath();
     ctx.fill();ctx.stroke();ctx.fillStyle='#ffe5af';ctx.fillText(words,0,0);ctx.restore();
    }
   }
   if(run.node.id==='rind'&&run.phase===3){const f=run.finale;if(f.jammed)marker({...f.jam,r:30,callout:true},'#FFD23F',named((f.cracked?'Cracked! ':'')+'Swing at the jam'));const label=f.diverting?'CHANNEL OPEN':f.jammed?'WINCH · JAMMED':!f.toolsReady?'TOOLS COMING':f.contested?'CLEAR DEFENDER':!f.released?'Let go of Swing':f.hold>0?'HOLD · '+Math.ceil(4-f.hold)+'s':named('Hold Swing here');
    // The jam must break before the winch can be used.
    if(!f.jammed)marker({...f.winch,callout:true},f.contested?'#FFB020':f.jammed||!f.toolsReady?'#dac9e8':'#2EC4B6',label,f.hold/4);}
   if(run.zone&&run.node.id!=='banquet'&&!(run.node.id==='stirling'&&run.phase!==2)&&!(run.node.id==='bridge'&&run.route<3)){const max=run.node.id==='stirling'?8:run.node.id==='bridge'?3:1.5;marker({...run.zone,labelOffset:run.zone.r+34,callout:['bridge','stirling'].includes(run.node.id)},run.contested?'#FFB020':'#2EC4B6',run.contested?'Bonk the raiders off the tools':run.zone.label,run.hold/max);}
   if(run.gates){
    const riding=run.node.id==='steve',q=run.gates[run.route];
    if(riding&&!run.player.fx.steve){
     if(run.egg)marker({...run.egg,r:35,callout:true},'#FFD23F','Take the golden egg');
    }else if(q)marker({...q,callout:true},'#FFD23F',riding?(run.route+1)+' / 3  ·  '+q.label:run.node.id==='bridge'&&!run.gapDash?named('Dash over the water'):'Gate '+(run.route+1)+' of 3');
   }
   if(run.stands)run.stands.forEach((q,i)=>{
    if(globalThis.CKBakeryOpening?.stationName&&ctx.measureText){
     globalThis.CKBakeryOpening.stationName(ctx,run,q,i);return;
    }
    if(q.hp>0&&!globalThis.CKChapterArt?.prop(ctx,16+i,q.x,q.y-6,74))globalThis.CKTournamentArt?.feast?.(ctx,1,q.x,q.y-9,69);
    const hp=Math.max(0,q.hp),near=distance(run.player,q)<111;
    if(globalThis.CKChapterArt&&hp===q.max&&!near&&!q.barricade)return;
    marker({...q,r:35,labelOffset:-53},hp?run.staff[i].color:'#978494',q.label.split(' · ')[0]+' '+hp+'/'+q.max+(q.barricade?' · Covered':''));
   });
   if(run.cage&&run.g.grid[run.cage.r][run.cage.c]==='x'){
    if(run.node.id==='rind')marker({...run.cage,r:36,callout:true},'#FFD23F',named('Swing to free Bran'));
    else if(run.node.id==='steve')marker({...run.cage,r:36,callout:true},'#FFD23F',named('Swing to free Steve'));
    else marker({...run.cage,r:36,...(run.node.id==='banquet'?{labelX:847,labelOffset:67}:{})},'#FFD23F',run.node.id==='banquet'?named('Swing at the barricade'):run.cage.label);
   }
   for(const w of run.warnings)if(!(run.stands&&w.actor!==undefined&&globalThis.CKBakeryOpening?.stationName&&ctx.measureText))danger(w,w.label,1-w.t/w.max);
   if(run.boss&&run.phase<2&&run.boss.target){
    const b=run.boss;
    if(b.step==='warn')fracture(b.target,run.phase?170:105,bounded(1-b.timer/(b.warnMax||1.15)));
    if(b.step==='exhausted'||b.step==='warn'&&b.timer<=.18)thrownSpoon(b);
   }
   for(const effect of run.effects){const progress=bounded(1-effect.t/effect.max);ctx.save();ctx.globalAlpha=1-progress;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(effect.x+Math.cos(a)*20,effect.y+Math.sin(a)*20);ctx.lineTo(effect.x+Math.cos(a)*(35+progress*55),effect.y+Math.sin(a)*(35+progress*55));ctx.lineWidth=3;ctx.strokeStyle='#221733';ctx.stroke();}ctx.restore();}
   // The character rig and its overhead now own the sword warning.
   ctx.restore();
  }
  // The one place to reach next. A phone keeps it clear of the thumbs, or points to it.
  function goal(){
   const r=run,p=r?.player;if(!p||r.status!=='playing')return null;
   const near=list=>list.reduce((best,o)=>!best||distance(p,o)<distance(p,best)?o:best,null);
   const foe=()=>near(r.g.ents.filter(e=>!e.human&&living(e)));
   if(r.prelude)return r.quietKind==='homecoming'?r.mabel:r.quietKind==='opening'&&r.phase===0?r.mabel:r.phase<(r.quietKind==='opening'?2:1)?{x:605,y:505}:{x:1130,y:500};
   switch(r.node.id){
    case 'banquet':
     if(r.phase===0)return r.barricadeOpen?foe():r.cage;
     if(r.phase===1)return near(r.staff.filter(s=>!s.rescued&&(!s.following||s.waiting)))||r.zone;
     if(r.phase===2)return r.hold<6?r.defence:foe();
     return pipCaught;
    // The stand whose clock is nearest to running out comes first.
    case 'puddings':return r.warnings.filter(w=>w.actor!==undefined).sort((a,b)=>a.t-b.t)[0]||foe();
    case 'guard':return r.guard||null;
    case 'biscuit':return r.archer||null;
    case 'bridge':return r.gates?.[r.route]||r.zone||null;
    case 'stirling':return r.phase===0?r.tools:r.phase===1?r.whisk:r.zone;
    case 'steve':return p.fx.steve?r.gates?.[r.route]||null:r.egg||r.cage||null;
    case 'rind':return r.phase===2?(r.rescue?.freed?null:r.cage):r.phase===3?(r.finale.jammed?r.finale.jam:r.finale.winch):foe();
    default:return null;
   }
  }
  function stop(){if(biscuitWon()){others();save=settle('biscuit',[true,run.reflects>=5,false]).save;persist();}if(run){run.g.campaignInterlude=false;run.g.campaignRescuePaused=false;if(engine.clearBanner)engine.clearBanner();else run.g.banner=null;}run=null;others();}
  // quiet: only read what another tab saved. Writing it back could undo a wipe.
  function restore(raw,quiet){save=normalize(raw);ovenLosses=0;if(quiet)left=stored();else persist();return save;}
  return {begin,beginFinale:(g,api)=>begin('rind',g,api,false,true),beginHomecoming,beginPrelude,beginAftermath,playerInput,drawScenery,drawForeground,tick,input,event,draw,finish,stop,select,assist,difficulty,restore,objective,goal,named,get save(){return save;},get run(){return run;},get saveError(){return saveError;},
   // The one thing in this scene that only a swing can open.
   target(){const q=run&&(run.cage||run.finale?.jam);return q&&run.g.grid[q.r][q.c]==='x'?q:null;},unlocked:id=>unlocked(save,id),next:()=>next(save)};
 }
 // Choose from durable state on checkpoint resume and live choices in play.
 function score(r){
  if(!r)return null;
  if(r.prelude)return 'bakery';
  switch(r.node.id){
   case 'banquet':return 'custardia';
   case 'puddings':return 'thief';
   case 'guard':return 'rice';
   case 'bridge':return r.bun?.left?'half-bun':'frost';
   case 'stirling':return r.persuaded?'mills':'factory';
   case 'steve':return r.eggOpened!==undefined?'race':'thief';
   case 'rind':return r.phase===1?'marshal':r.phase===2?'half-bun':'winch';
   default:return r.node.map;
  }
 }
 return {KEY,score,cuePosition,supper,crossingGuard,checkpointPhases,difficulties,nodes,byId,factions,checkpointLabel,normalize,merge,unlocked,next,award,create};
});
